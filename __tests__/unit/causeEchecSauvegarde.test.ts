/**
 * Sauvegarde qui n'aboutit pas (13 décembre 2026) : la vraie cause et un message utile,
 * au lieu de « La sauvegarde n'a pas abouti. Réessaie. » pour tout.
 */
import { causeDepuisCodeEnLigne, classerErreur, messageCopieCloudRatee, messageEchec, resumeTechnique } from '@/lib/v2/sauvegarde/causeEchec';
import { derniereEnLigne } from '@/lib/v2/sauvegarde/rappel';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@/components/yoroi/v2/fenetre/api', () => ({ appAlert: () => undefined }));
jest.mock('@/components/yoroi/v2/messages/illustrer', () => ({ illustrer: async () => null }));

const IOS = { ios: true, nuage: 'iCloud Drive' };

describe('classerErreur : iPhone plein', () => {
  it.each([
    new Error('ENOSPC: no space left on device, write'),
    new Error('Call to function \'ExponentFileSystem.writeAsStringAsync\' has been rejected. → Caused by: The file “yoroi_backup.json.tmp” couldn’t be saved because there isn’t enough space.'),
    { code: 'COPY_ERROR', message: 'Error Domain=NSCocoaErrorDomain Code=640 "out of space"' },
    { code: 'COPY_ERROR', message: 'Impossible d’enregistrer le fichier « yoroi.json », car il n’y a pas assez d’espace.' },
    new Error('database or disk is full (code 13 SQLITE_FULL)'),
    'NSFileWriteOutOfSpaceError',
  ])('%p', (e) => {
    expect(classerErreur(e)).toBe('espace');
  });
});

describe('classerErreur : autres causes', () => {
  it('mémoire : texte trop long à préparer', () => {
    expect(classerErreur(new RangeError('Invalid string length'))).toBe('memoire');
  });
  it('iCloud absent (module natif)', () => {
    expect(classerErreur({ code: 'NO_ICLOUD', message: 'iCloud indisponible' })).toBe('icloud_absent');
    expect(classerErreur('NO_ICLOUD')).toBe('icloud_absent');
  });
  it('dossier relié perdu : autorisation refusée, plus de dossier, signet périmé', () => {
    expect(classerErreur({ code: 'ACCESS_DENIED', message: 'Accès au dossier refusé' })).toBe('dossier_perdu');
    expect(classerErreur({ code: 'NO_FOLDER', message: 'Aucun dossier cloud connecté' })).toBe('dossier_perdu');
    expect(classerErreur(new Error('bookmark data is stale'))).toBe('dossier_perdu');
    expect(classerErreur({ code: 'COPY_ERROR', message: 'You don’t have permission to save the file in the folder “YOROI”.' })).toBe('dossier_perdu');
    expect(classerErreur({ code: 'COPY_ERROR', message: 'Error Domain=NSCocoaErrorDomain Code=513' })).toBe('dossier_perdu');
  });
  it('réseau et délai dépassé', () => {
    expect(classerErreur('timeout')).toBe('reseau');
    expect(classerErreur(new TypeError('Network request failed'))).toBe('reseau');
  });
  it('rien de reconnu, ou rien du tout', () => {
    expect(classerErreur(new Error('quelque chose d’autre'))).toBe('inconnue');
    expect(classerErreur(null)).toBe('inconnue');
    expect(classerErreur(undefined)).toBe('inconnue');
  });
  it('l’espace passe avant le reste (une copie refusée parce que l’iPhone est plein)', () => {
    expect(classerErreur({ code: 'COPY_ERROR', message: 'There isn’t enough space. You don’t have permission.' })).toBe('espace');
  });
  it('lit aussi la cause imbriquée', () => {
    expect(classerErreur({ message: 'Écriture impossible', cause: { message: 'No space left on device' } })).toBe('espace');
  });
});

describe('causeDepuisCodeEnLigne', () => {
  it('compte', () => {
    expect(causeDepuisCodeEnLigne('non_connecte')).toBe('non_connecte');
    expect(causeDepuisCodeEnLigne('non_configure')).toBe('non_connecte');
    expect(causeDepuisCodeEnLigne('pas_de_cle')).toBe('cle_absente');
    expect(causeDepuisCodeEnLigne('trop_gros')).toBe('trop_gros');
    expect(causeDepuisCodeEnLigne('vide')).toBe('vide');
    expect(causeDepuisCodeEnLigne('reseau')).toBe('reseau');
    expect(causeDepuisCodeEnLigne('altere')).toBe('inconnue');
  });
});

describe('messageEchec', () => {
  it('iPhone plein : le message demandé, sans bouton', () => {
    const m = messageEchec('espace', IOS);
    expect(m.titre).toBe('Plus assez de place');
    expect(m.texte).toBe('Il manque de la place sur ton iPhone pour créer la copie. Libère un peu d’espace puis réessaie.');
    expect(m.bouton).toBeUndefined();
  });
  it('Android : « ton téléphone »', () => {
    expect(messageEchec('espace', { ios: false, nuage: 'Google Drive' }).texte).toContain('ton téléphone');
  });
  it('dossier perdu : un bouton pour le rechoisir', () => {
    const m = messageEchec('dossier_perdu', IOS);
    expect(m.texte).toContain('iCloud Drive');
    expect(m.bouton).toEqual({ libelle: 'Choisir le dossier', action: 'rechoisir_dossier' });
  });
  it('compte déconnecté et clé absente : vers la page du compte', () => {
    expect(messageEchec('non_connecte', IOS).bouton?.action).toBe('compte');
    expect(messageEchec('cle_absente', IOS).bouton?.action).toBe('compte');
  });
  it('chaque cause a un texte, et seule « inconnue » garde le message générique', () => {
    const causes = ['espace', 'memoire', 'trop_gros', 'dossier_perdu', 'icloud_absent', 'non_connecte', 'cle_absente', 'vide', 'reseau'] as const;
    for (const c of causes) {
      const m = messageEchec(c, IOS);
      expect(m.titre.length).toBeGreaterThan(0);
      expect(m.texte).not.toBe('La sauvegarde n’a pas abouti. Réessaie.');
    }
    expect(messageEchec('inconnue', IOS).texte).toBe('La sauvegarde n’a pas abouti. Réessaie.');
  });
  it('aucun tiret dans les textes', () => {
    for (const c of ['espace', 'memoire', 'dossier_perdu', 'icloud_absent', 'vide'] as const) {
      expect(messageEchec(c, IOS).texte).not.toMatch(/[—–]| - /);
    }
  });
});

describe('messageCopieCloudRatee', () => {
  it('copie sur le téléphone mais pas dans le cloud : on le dit, avec la cause', () => {
    const m = messageCopieCloudRatee('dossier_perdu', IOS);
    expect(m?.titre).toBe('Copie faite sur ton téléphone seulement');
    expect(m?.texte).toContain('Elle n’est pas partie dans iCloud Drive.');
    expect(m?.bouton?.action).toBe('rechoisir_dossier');
    expect(messageCopieCloudRatee('icloud_absent', IOS)?.texte).toContain('iCloud Drive est désactivé');
  });
  it('réseau ou cause inconnue : pas de fenêtre, la copie automatique réessaie', () => {
    expect(messageCopieCloudRatee('reseau', IOS)).toBeNull();
    expect(messageCopieCloudRatee('inconnue', IOS)).toBeNull();
  });
});

describe('resumeTechnique', () => {
  it('garde le code et le message, masque les chemins, coupe à 200 caractères', () => {
    const r = resumeTechnique({ code: 'COPY_ERROR', message: 'cannot write file:///var/mobile/Containers/Data/Application/ABC/Documents/yoroi_backup.json' });
    expect(r).toContain('COPY_ERROR');
    expect(r).not.toContain('/var/mobile');
    expect(resumeTechnique('x'.repeat(500)).length).toBe(200);
    expect(resumeTechnique(null)).toBe('sans message');
  });
});

describe('derniereEnLigne (date « Dans ton cloud » avec le compte)', () => {
  it('lit la date de la dernière sauvegarde en ligne réussie', () => {
    expect(derniereEnLigne(JSON.stringify({ derniere: '2026-12-12T10:00:00.000Z', dernierEchec: null }))).toBe('2026-12-12T10:00:00.000Z');
    expect(derniereEnLigne(JSON.stringify({ derniere: null }))).toBeNull();
    expect(derniereEnLigne(null)).toBeNull();
    expect(derniereEnLigne('{abîmé')).toBeNull();
  });
});
