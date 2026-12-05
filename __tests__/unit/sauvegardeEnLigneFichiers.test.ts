/**
 * Sauvegarde en ligne chiffrée, les fichiers (5 décembre 2026) : lib/v2/sauvegarde/fichiersEnLigne.ts et enLigne.ts.
 *  1. les briques pures : quels fichiers partent, réécriture des adresses, objets orphelins ;
 *  2. aller retour complet entre deux téléphones de test, avec un faux serveur Supabase en mémoire :
 *     données, réglages, photos, vidéo et photo rangée hors du dossier Documents reviennent à leur place,
 *     une photo déjà envoyée n'est jamais renvoyée, et le serveur ne voit que des octets chiffrés.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { webcrypto } from 'crypto';
import { nouveauTelephone, utiliser } from '../helpers/telephone';
import { adressesExternes, cheminExterne, fichierASauvegarder, objetsOrphelins, reecrireChemins } from '@/lib/v2/sauvegarde/fichiersEnLigne';
import type { MoteurAes } from '@/lib/v2/sauvegarde/chiffrementEnLigne';

jest.mock('expo-sqlite', () => require('../helpers/expoSqliteNode.js'));
jest.mock('@/lib/security/logger', () => {
  const l = { info: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined };
  return { __esModule: true, default: l, logger: l };
});
jest.mock('@react-native-async-storage/async-storage', () => require('../helpers/telephone').mockAsyncStorage());
jest.mock('expo-secure-store', () => require('../helpers/telephone').mockSecureStore());
jest.mock('expo-file-system/legacy', () => {
  const m = require('../helpers/telephone').mockFileSystem();
  // téléchargement depuis le faux serveur
  m.downloadAsync = async (url: string, dest: string) => {
    const cle = url.replace('https://faux.supabase.co/', '');
    const b = (global as any).__serveur.objets.get(cle);
    if (!b) return { status: 404 };
    const p = decodeURIComponent(dest.replace(/^file:\/\//, ''));
    require('fs').mkdirSync(require('path').dirname(p), { recursive: true });
    require('fs').writeFileSync(p, b);
    return { status: 200 };
  };
  m.default.downloadAsync = m.downloadAsync;
  return m;
});
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '3.0.0', ios: { buildNumber: '38' } } }, ExecutionEnvironment: {} }));
jest.mock('expo-crypto', () => {
  const c = require('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_a: string, s: string) => c.createHash('sha256').update(s).digest('hex'),
    digest: async (_a: string, d: Uint8Array) => Uint8Array.from(c.createHash('sha256').update(Buffer.from(d)).digest()).buffer,
    getRandomBytes: (n: number) => Uint8Array.from(c.randomBytes(n)),
    getRandomBytesAsync: async (n: number) => Uint8Array.from(c.randomBytes(n)),
    randomUUID: () => c.randomUUID(),
  };
});
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => false, shareAsync: async () => undefined }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: async () => ({ canceled: true }) }));
jest.mock('@/utils/telemetry', () => ({ track: () => undefined }));
// les fenêtres de confirmation : on appuie sur le bouton qui n'annule pas
jest.mock('@/components/yoroi/v2/fenetre/api', () => ({
  appAlert: (_t: string, _m?: string, boutons?: { style?: string; onPress?: () => void }[]) => {
    const b = (boutons ?? []).find((x) => x.style !== 'cancel');
    b?.onPress?.();
  },
}));
jest.mock('@/lib/v2/social/supabase', () => ({
  serveurConfigure: () => true,
  lireInterrupteurSauvegarde: async () => true,
  ecrireInterrupteurSauvegarde: async () => undefined,
  lireInterrupteur: async () => false,
  deconnecterLocal: async () => undefined,
  idConnecteSauvegarde: async () => (global as any).__serveur.uid,
  obtenirClientSauvegarde: async () => (global as any).__serveur.client,
}));

const UID = '11111111-2222-4333-8444-555555555555';

/** Un faux Supabase : deux espaces de stockage, la table backups, les fonctions utilisées par l'app */
function fauxServeur() {
  const objets = new Map<string, Buffer>();
  const fiches: { object_name: string; created_at: string; size_bytes: number; app_version: string; format_version: number }[] = [];
  let horloge = Date.parse('2026-12-05T10:00:00Z');
  const cles: { code: string | null } = { code: null };
  const storage = {
    from: (espace: string) => ({
      upload: async (chemin: string, tampon: ArrayBuffer) => {
        const k = `${espace}/${chemin}`;
        if (objets.has(k)) return { error: { message: 'The resource already exists' } };
        objets.set(k, Buffer.from(new Uint8Array(tampon)));
        return { error: null };
      },
      list: async (dossier: string, o?: { limit?: number; offset?: number }) => {
        const pre = `${espace}/${dossier}/`;
        const noms = [...objets.keys()].filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/')).map((k) => k.slice(pre.length)).sort();
        const off = o?.offset ?? 0;
        return { data: noms.slice(off, off + (o?.limit ?? 100)).map((name) => ({ name })), error: null };
      },
      remove: async (chemins: string[]) => {
        for (const c of chemins) objets.delete(`${espace}/${c}`);
        return { data: [], error: null };
      },
      createSignedUrl: async (chemin: string) => ({ data: { signedUrl: `https://faux.supabase.co/${espace}/${chemin}` }, error: null }),
    }),
  };
  const rpc = async (nom: string, p: Record<string, unknown>) => {
    if (nom === 'register_backup') {
      horloge += 60000;
      fiches.push({ object_name: String(p.p_name), created_at: new Date(horloge).toISOString(), size_bytes: Number(p.p_size), app_version: String(p.p_app_version), format_version: Number(p.p_format_version) });
      fiches.sort((a, b) => b.created_at.localeCompare(a.created_at));
      const retirees = fiches.splice(3).map((f) => f.object_name);
      return { data: retirees, error: null };
    }
    if (nom === 'my_backup_usage') return { data: [{ sauvegardes: fiches.length, octets_sauvegardes: 1, fichiers: 0, octets_fichiers: 0 }], error: null };
    if (nom === 'delete_my_backups') {
      fiches.length = 0;
      return { data: 0, error: null };
    }
    return { data: null, error: { message: 'inconnue' } };
  };
  const client = {
    storage,
    rpc,
    from: (table: string) =>
      table === 'backup_keys'
        ? {
            // 6 décembre 2026 : le code de récupération gardé dans le compte
            upsert: async (ligne: { recovery_code: string }) => {
              cles.code = ligne.recovery_code;
              return { error: null };
            },
            select: () => ({ maybeSingle: async () => ({ data: cles.code ? { recovery_code: cles.code } : null, error: null }) }),
            delete: () => ({
              eq: async () => {
                cles.code = null;
                return { error: null };
              },
            }),
          }
        : { select: () => ({ order: () => ({ limit: async (n: number) => ({ data: fiches.slice(0, n), error: null }) }) }) },
    auth: { getSession: async () => ({ data: { session: { user: { id: UID } } } }) },
  };
  return { uid: UID, client, objets, fiches, cles };
}

const subtle = webcrypto.subtle;
const copie = (b: Uint8Array) => Uint8Array.from(Buffer.from(b));
const moteurNode: MoteurAes = {
  aleatoire: (n) => copie(webcrypto.getRandomValues(new Uint8Array(n))),
  async chiffrer(cle, nonce, clair, aad) {
    const k = await subtle.importKey('raw', copie(cle), 'AES-GCM', false, ['encrypt']);
    return new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv: copie(nonce), additionalData: copie(aad), tagLength: 128 }, k, copie(clair)));
  },
  async dechiffrer(cle, nonce, chiffre, aad) {
    const k = await subtle.importKey('raw', copie(cle), 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: copie(nonce), additionalData: copie(aad), tagLength: 128 }, k, copie(chiffre)));
  },
};

describe('1. les briques', () => {
  it('ce qui part du dossier Documents, et ce qui n’en part pas', () => {
    for (const oui of ['photos/photo_12.jpg', 'profile_photo_1.jpg', 'sparring_photo_2.png', 'club_logo_3.png', 'carnet_videos/v.mp4', 'skill_videos/a.mov', 'video_1.mp4', 'photos_corbeille/p.jpg', 'fichiers_externes/x.jpg', 'notes.pdf']) {
      expect({ oui, part: fichierASauvegarder(oui) }).toEqual({ oui, part: true });
    }
    for (const non of ['SQLite/yoroi.db', 'yoroi_securite/copie/yoroi.db', 'yoroi_backup_2026-12-05_10h00.json', 'yoroi_copie_securite_x.json', 'yoroi_copie_a_remettre_x.json', 'yoroi_diagnostic_seances_2026.json', 'photos/a.jpg.tmp', '.DS_Store', 'yoroi_widgets_grands_v1.json', 'cache/x.jpg', 'yoroi_donnees_protegees.db']) {
      expect({ non, part: fichierASauvegarder(non) }).toEqual({ non, part: false });
    }
  });

  it('les adresses sont recollées sur le dossier du nouveau téléphone, même dans les textes JSON rangés dans les clés', () => {
    const ancien = 'file:///var/mobile/Containers/Data/Application/AAAAAAAA-0000-4000-8000-000000000001/Documents/';
    const autre = 'file:///var/mobile/Containers/Data/Application/BBBBBBBB-0000-4000-8000-000000000002/Documents/';
    const nouveau = 'file:///var/mobile/Containers/Data/Application/CCCCCCCC-0000-4000-8000-000000000003/Documents/';
    const donnees = { photos: [{ file_uri: `${ancien}photos/p.jpg` }], allStorage: { k: JSON.stringify([{ photoUri: `${autre}sparring_photo_1.jpg` }]) }, h: JSON.stringify(['file:///tmp/cache/ImagePicker/x.jpg']) };
    const t = reecrireChemins(JSON.stringify(donnees), ancien, nouveau, [{ adresse: 'file:///tmp/cache/ImagePicker/x.jpg', chemin: 'fichiers_externes/abc.jpg' }]);
    const r = JSON.parse(t);
    expect(r.photos[0].file_uri).toBe(`${nouveau}photos/p.jpg`);
    expect(JSON.parse(r.allStorage.k)[0].photoUri).toBe(`${nouveau}sparring_photo_1.jpg`);
    expect(JSON.parse(r.h)[0]).toBe(`${nouveau}fichiers_externes/abc.jpg`);
  });

  it('les fichiers cités hors du dossier Documents sont trouvés', () => {
    const doc = 'file:///app/Documents/';
    const texte = JSON.stringify({ a: 'file:///tmp/ImagePicker/1.jpg', b: JSON.stringify(['file:///tmp/ImagePicker/2.HEIC']), c: `${doc}photos/3.jpg`, d: 'file:///tmp/x.json' });
    expect(adressesExternes(texte, doc).sort()).toEqual(['file:///tmp/ImagePicker/1.jpg', 'file:///tmp/ImagePicker/2.HEIC']);
    expect(cheminExterne('0123456789abcdef0123456789abcdef.yrph', 'file:///tmp/2.HEIC')).toBe('fichiers_externes/0123456789abcdef0123456789abcdef.heic');
  });

  it('un objet n’est effacé que si aucune des sauvegardes gardées ne l’utilise', () => {
    const a = 'a'.repeat(32) + '.yrph';
    const b = 'b'.repeat(32) + '.yrph';
    const c = 'c'.repeat(32) + '.yrph';
    expect(objetsOrphelins([a, b, c, 'autre.txt'], [[a], [b]])).toEqual([c]);
  });
});

describe('2. aller retour entre deux téléphones', () => {
  const externe = fs.mkdtempSync(path.join(os.tmpdir(), 'yoroi-externe-'));

  it('tout revient : données, réglages, photos, vidéo, photo hors Documents ; rien n’est renvoyé deux fois', async () => {
    (global as any).__serveur = fauxServeur();
    const serveur = (global as any).__serveur as ReturnType<typeof fauxServeur>;

    // ---------- téléphone A ----------
    const a = nouveauTelephone('a');
    utiliser(a);
    const dbA = require('@/lib/database');
    await dbA.initDatabase();
    await dbA.addWeight({ weight: 82.4, date: '2026-12-01', source: 'manual' });
    fs.mkdirSync(path.join(a.docDir, 'photos'), { recursive: true });
    fs.mkdirSync(path.join(a.docDir, 'carnet_videos'), { recursive: true });
    const photo = Buffer.from('PHOTO_DE_FORME_JPEG_'.repeat(500));
    const video = Buffer.from('VIDEO_MP4_'.repeat(3000));
    const cadre = Buffer.from('CADRE_PNG_'.repeat(200));
    fs.writeFileSync(path.join(a.docDir, 'photos', 'photo_1.jpg'), photo);
    fs.writeFileSync(path.join(a.docDir, 'carnet_videos', 'technique.mp4'), video);
    fs.writeFileSync(path.join(externe, 'cadre.png'), cadre);
    const AS = require('@react-native-async-storage/async-storage').default;
    await AS.setItem('@yoroi_photos_v2', JSON.stringify([{ id: 'p1', date: '2026-12-01', file_uri: `${a.docUri}photos/photo_1.jpg`, weight: 82.4 }]));
    await AS.setItem('@yoroi_photo_history', JSON.stringify([`file://${externe}/cadre.png`]));
    await AS.setItem('@yoroi_steps_goal', '9000');
    await AS.setItem('yoroi_programme_actif_v1', JSON.stringify({ id: 'ppl', semaine: 3 }));

    const enLigneA = require('@/lib/v2/sauvegarde/enLigne');
    enLigneA.__moteurPourTests(moteurNode);
    const code = await enLigneA.creerCle();
    const r1 = await enLigneA.sauvegarderMaintenant('bouton');
    expect(r1.ok).toBe(true);
    const photosEnLigne = () => [...serveur.objets.keys()].filter((k) => k.startsWith(`sauvegardes_photos/${UID}/photos/`));
    expect(photosEnLigne()).toHaveLength(3);
    // le serveur ne voit que des octets chiffrés, sous des noms qui ne disent rien
    for (const [k, v] of serveur.objets) {
      expect(v.includes(Buffer.from('PHOTO_DE_FORME'))).toBe(false);
      expect(v.includes(Buffer.from('VIDEO_MP4'))).toBe(false);
      expect(v.includes(Buffer.from('9000'))).toBe(false);
      expect(k).not.toMatch(/photo_1|technique|cadre/);
    }
    const etat = await enLigneA.lireEtatLocal();
    expect(etat.fichiers).toBe(3);

    // deuxième sauvegarde : aucune photo renvoyée
    const avant = photosEnLigne().length;
    expect((await enLigneA.sauvegarderMaintenant('bouton')).ok).toBe(true);
    expect(photosEnLigne()).toHaveLength(avant);
    expect([...serveur.objets.keys()].filter((k) => k.startsWith(`sauvegardes/${UID}/`))).toHaveLength(2);

    // ---------- téléphone B, neuf ----------
    const b = nouveauTelephone('b');
    utiliser(b);
    await require('@/lib/database').initDatabase();
    const enLigneB = require('@/lib/v2/sauvegarde/enLigne');
    enLigneB.__moteurPourTests(moteurNode);
    const rr = await enLigneB.restaurer({ code });
    expect(rr).toEqual({ ok: true, fichiersManquants: 0 });

    // les fichiers sont revenus, octet pour octet
    expect(fs.readFileSync(path.join(b.docDir, 'photos', 'photo_1.jpg')).equals(photo)).toBe(true);
    expect(fs.readFileSync(path.join(b.docDir, 'carnet_videos', 'technique.mp4')).equals(video)).toBe(true);
    const ASb = require('@react-native-async-storage/async-storage').default;
    const historique = JSON.parse((await ASb.getItem('@yoroi_photo_history')) ?? '[]');
    expect(historique).toHaveLength(1);
    expect(historique[0].startsWith(`${b.docUri}fichiers_externes/`)).toBe(true);
    expect(fs.readFileSync(decodeURIComponent(historique[0].replace('file://', ''))).equals(cadre)).toBe(true);
    // la base et les réglages pointent vers les bons fichiers
    const photosB = JSON.parse((await ASb.getItem('@yoroi_photos_v2')) ?? '[]');
    expect(photosB.map((p: { file_uri: string }) => p.file_uri)).toEqual([`${b.docUri}photos/photo_1.jpg`]);
    expect(await ASb.getItem('@yoroi_steps_goal')).toBe('9000');
    expect(JSON.parse((await ASb.getItem('yoroi_programme_actif_v1')) ?? 'null')).toEqual({ id: 'ppl', semaine: 3 });
    expect((await require('@/lib/database').getWeights()).map((w: { weight: number }) => w.weight)).toEqual([82.4]);
    // la clé est maintenant sur B : la sauvegarde suivante de B ne renvoie aucune photo
    const avantB = photosEnLigne().length;
    expect((await enLigneB.sauvegarderMaintenant('bouton')).ok).toBe(true);
    expect(photosEnLigne()).toHaveLength(avantB);

    // ---------- téléphone C, neuf, SANS code (6 décembre 2026) : se connecter suffit ----------
    expect(serveur.cles.code).toBeTruthy();
    const t = nouveauTelephone('c');
    utiliser(t);
    await require('@/lib/database').initDatabase();
    const enLigneC = require('@/lib/v2/sauvegarde/enLigne');
    enLigneC.__moteurPourTests(moteurNode);
    expect(await enLigneC.restaurer()).toEqual({ ok: true, fichiersManquants: 0 });
    expect(fs.readFileSync(path.join(t.docDir, 'photos', 'photo_1.jpg')).equals(photo)).toBe(true);
    expect((await require('@/lib/database').getWeights()).map((w: { weight: number }) => w.weight)).toEqual([82.4]);
  });

  it('« Inclure mes photos » éteint : la sauvegarde part sans fichier', async () => {
    (global as any).__serveur = fauxServeur();
    const serveur = (global as any).__serveur as ReturnType<typeof fauxServeur>;
    const a = nouveauTelephone('c');
    utiliser(a);
    await require('@/lib/database').initDatabase();
    fs.mkdirSync(path.join(a.docDir, 'photos'), { recursive: true });
    fs.writeFileSync(path.join(a.docDir, 'photos', 'photo_1.jpg'), Buffer.from('X'.repeat(1000)));
    const enLigne = require('@/lib/v2/sauvegarde/enLigne');
    enLigne.__moteurPourTests(moteurNode);
    expect(await enLigne.photosIncluses()).toBe(true);
    await enLigne.inclurePhotos(false);
    await enLigne.creerCle();
    expect((await enLigne.sauvegarderMaintenant('bouton')).ok).toBe(true);
    expect([...serveur.objets.keys()].filter((k) => k.startsWith('sauvegardes_photos/'))).toHaveLength(0);
  });
});
