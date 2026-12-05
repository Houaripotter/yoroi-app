/**
 * Sauvegarde en ligne chiffrée (5 décembre 2026). FACULTATIVE, éteinte par défaut.
 *
 * Elle s'ajoute aux sauvegardes locales (fichier, iCloud, dossier relié) sans rien leur enlever.
 *  - Même contenu que la sauvegarde locale : construireDonneesSauvegarde() de lib/exportService.ts, sans les photos.
 *  - Chiffrée sur le téléphone avant l'envoi (lib/v2/sauvegarde/chiffrementEnLigne.ts) : le serveur ne peut pas la lire.
 *  - Même compte que les classements (Apple sur iPhone, Google sur Android), même session ; interrupteur à part.
 *  - Envoi dans l'espace privé « sauvegardes » de Supabase, dans le dossier {uid}/ du compte. Les 3 dernières sont gardées.
 *  - Automatique au plus une fois par jour (au lancement), en Wi Fi si le téléphone sait le dire ; ou à la demande.
 *  - Restauration : téléchargement, déchiffrement, puis le chemin de restauration existant (importDataFromJSON) :
 *    même fenêtre de confirmation, même copie de sécurité avant, même fusion sans rien effacer.
 *
 * Interrupteur éteint ou serveur non configuré : rien ne se charge, aucun réseau.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import {
  ecrireInterrupteurSauvegarde,
  idConnecteSauvegarde,
  lireInterrupteur,
  lireInterrupteurSauvegarde,
  obtenirClientSauvegarde,
  serveurConfigure,
  deconnecterLocal,
} from '@/lib/v2/social/supabase';
import { ErreurChiffrement, moteurExpo, octetsVersUtf8, ouvrirAvecCle, ouvrirAvecCode, sceller, utf8VersOctets, VERSION_FORMAT, depuisBase64, lireCode, formaterCode } from './chiffrementEnLigne';
import type { MoteurAes } from './chiffrementEnLigne';
import { ecrireSecrets, effacerSecrets, lireSecrets, nouveauxSecrets } from './cleEnLigne';

export const SAUVEGARDE_EN_LIGNE_CHANGED_EVENT = 'YOROI_SAUVEGARDE_EN_LIGNE_CHANGED';
export const BUCKET = 'sauvegardes';
/** Même limite que l'espace « sauvegardes » côté serveur (supabase/migrations/20261205130000_sauvegarde_en_ligne.sql) */
export const TAILLE_MAX = 50 * 1024 * 1024;
export const NOMBRE_GARDE = 3;
/** Une sauvegarde automatique au plus toutes les 20 heures */
const INTERVALLE_AUTO_MS = 20 * 60 * 60 * 1000;
/** Sans expo-network, le téléphone ne sait pas dire s'il est en Wi Fi : la sauvegarde automatique part quand même (sans photos, quelques Mo, une fois par jour) */
const AUTO_SI_RESEAU_INCONNU = true;
const CLE_ETAT = 'yoroi.sauvegardeEnLigne.etat';
const NOM_VALIDE = /^\d{8}T\d{9}Z\.yrsv$/;

export interface EtatLocal {
  derniere: string | null;
  taille: number | null;
  dernierEchec: string | null;
}

export interface SauvegardeServeur {
  object_name: string;
  created_at: string;
  size_bytes: number;
  app_version: string;
  format_version: number;
}

export type CodeErreurEnLigne =
  | 'eteinte'
  | 'non_configure'
  | 'non_connecte'
  | 'pas_de_cle'
  | 'vide'
  | 'trop_gros'
  | 'reseau'
  | 'aucune'
  | 'annule'
  | ErreurChiffrement['code'];

export class ErreurEnLigne extends Error {
  code: CodeErreurEnLigne;
  constructor(code: CodeErreurEnLigne) {
    super(code);
    this.code = code;
  }
}

let moteurInjecte: MoteurAes | null = null;
function moteur(): MoteurAes {
  if (!moteurInjecte) moteurInjecte = moteurExpo();
  return moteurInjecte;
}

function changer(): void {
  DeviceEventEmitter.emit(SAUVEGARDE_EN_LIGNE_CHANGED_EVENT);
}

/** Nom horodaté, trié dans l'ordre : 20261205T120000123Z.yrsv */
export function nomFichier(d: Date): string {
  return `${d.toISOString().replace(/[-:.]/g, '')}.yrsv`;
}

/** Les noms à effacer pour n'en garder que les plus récents (noms horodatés : l'ordre alphabétique est l'ordre du temps) */
export function nomsAEffacer(noms: readonly string[], garder = NOMBRE_GARDE): string[] {
  const valides = noms.filter((n) => NOM_VALIDE.test(n)).sort().reverse();
  return valides.slice(garder);
}

/** Une sauvegarde automatique est elle due ? Pur, testé. */
export function autoDue(maintenant: number, derniere: string | null, dernierEchec: string | null): boolean {
  const ok = derniere ? Date.parse(derniere) : 0;
  if (ok && maintenant - ok < INTERVALLE_AUTO_MS) return false;
  // après un échec, on attend une heure avant de réessayer
  const ko = dernierEchec ? Date.parse(dernierEchec) : 0;
  if (ko && maintenant - ko < 60 * 60 * 1000) return false;
  return true;
}

export async function lireEtatLocal(): Promise<EtatLocal> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(CLE_ETAT)) ?? 'null');
    return {
      derniere: typeof v?.derniere === 'string' ? v.derniere : null,
      taille: typeof v?.taille === 'number' ? v.taille : null,
      dernierEchec: typeof v?.dernierEchec === 'string' ? v.dernierEchec : null,
    };
  } catch {
    return { derniere: null, taille: null, dernierEchec: null };
  }
}

async function ecrireEtatLocal(e: Partial<EtatLocal>): Promise<void> {
  const avant = await lireEtatLocal();
  await AsyncStorage.setItem(CLE_ETAT, JSON.stringify({ ...avant, ...e })).catch(() => {});
}

// ---------------------------------------------------------------------------------------------
// L'état, pour l'écran
// ---------------------------------------------------------------------------------------------
export type Etape = 'non_configure' | 'eteinte' | 'connexion' | 'existe_ailleurs' | 'sans_cle' | 'prete';

export async function etapeActuelle(): Promise<Etape> {
  if (!serveurConfigure()) return 'non_configure';
  if (!(await lireInterrupteurSauvegarde())) return 'eteinte';
  if (!(await idConnecteSauvegarde())) return 'connexion';
  if (await lireSecrets()) return 'prete';
  // connecté sans clé : une sauvegarde existe déjà (nouveau téléphone) ou tout est à créer
  try {
    return (await listerEnLigne()).length > 0 ? 'existe_ailleurs' : 'sans_cle';
  } catch {
    return 'sans_cle';
  }
}

/** Allume l'interrupteur (la connexion se fait ensuite par seConnecter('sauvegarde')) */
export async function allumer(): Promise<void> {
  await ecrireInterrupteurSauvegarde(true);
  changer();
}

/** Crée la clé et le code sur ce téléphone. Renvoie le code à montrer une fois, à garder. */
export async function creerCle(): Promise<string> {
  const s = nouveauxSecrets(moteur());
  await ecrireSecrets(s);
  changer();
  return formaterCode(s.code);
}

// ---------------------------------------------------------------------------------------------
// Serveur
// ---------------------------------------------------------------------------------------------
async function client() {
  const c = await obtenirClientSauvegarde();
  if (!c) throw new ErreurEnLigne(serveurConfigure() ? 'eteinte' : 'non_configure');
  const uid = await idConnecteSauvegarde();
  if (!uid) throw new ErreurEnLigne('non_connecte');
  return { c, uid };
}

function erreurReseau(e: unknown): ErreurEnLigne {
  const m = (e as { message?: string })?.message ?? '';
  if (/jwt|auth|session/i.test(m)) return new ErreurEnLigne('non_connecte');
  return new ErreurEnLigne('reseau');
}

/** Les sauvegardes en ligne du compte, la plus récente d'abord (RLS : seulement les siennes) */
export async function listerEnLigne(): Promise<SauvegardeServeur[]> {
  const { c } = await client();
  const { data, error } = await c.from('backups').select('object_name, created_at, size_bytes, app_version, format_version').order('created_at', { ascending: false }).limit(NOMBRE_GARDE);
  if (error) throw erreurReseau(error);
  return (data ?? []) as SauvegardeServeur[];
}

/** Efface du dossier tout ce qui dépasse les 3 plus récentes (et les fichiers orphelins d'un envoi raté) */
async function nettoyer(c: Awaited<ReturnType<typeof client>>['c'], uid: string, enPlus: readonly string[]): Promise<void> {
  try {
    const { data } = await c.storage.from(BUCKET).list(uid, { limit: 100, sortBy: { column: 'name', order: 'desc' } });
    const noms = ((data ?? []) as { name: string }[]).map((f) => f.name);
    const aEffacer = [...new Set([...nomsAEffacer(noms), ...enPlus.filter((n) => NOM_VALIDE.test(n))])];
    if (aEffacer.length) await c.storage.from(BUCKET).remove(aEffacer.map((n) => `${uid}/${n}`));
  } catch (e) {
    logger.warn('[sauvegarde en ligne] nettoyage', e);
  }
}

async function versionApp(): Promise<string> {
  try {
    const { installedVersion } = await import('./avantMiseAJour');
    return installedVersion().slice(0, 32) || 'inconnue';
  } catch {
    return 'inconnue';
  }
}

export type ResultatSauvegarde = { ok: true; taille: number; date: string } | { ok: false; erreur: CodeErreurEnLigne };

let enCours: Promise<ResultatSauvegarde> | null = null;

/** Construit, chiffre et envoie une sauvegarde. Une seule à la fois. */
export function sauvegarderMaintenant(raison: 'auto' | 'bouton' = 'bouton'): Promise<ResultatSauvegarde> {
  if (!enCours) {
    enCours = sauvegarder(raison).finally(() => {
      enCours = null;
    });
  }
  return enCours;
}

async function sauvegarder(raison: 'auto' | 'bouton'): Promise<ResultatSauvegarde> {
  try {
    const { c, uid } = await client();
    const secrets = await lireSecrets();
    if (!secrets) throw new ErreurEnLigne('pas_de_cle');

    // même contenu que la sauvegarde locale, sans les photos (elles ne quittent pas le téléphone)
    const { construireDonneesSauvegarde } = await import('@/lib/exportService');
    const construit = await construireDonneesSauvegarde({ includePhotos: false, silent: raison === 'auto' });
    if (!construit) throw new ErreurEnLigne('vide');

    const debut = Date.now();
    const clair = utf8VersOctets(JSON.stringify(construit.exportData));
    const fichier = await sceller(moteur(), secrets.cle, secrets.code, clair);
    logger.info(`[sauvegarde en ligne] ${Math.round(fichier.length / 1024)} Ko chiffrés en ${Date.now() - debut} ms`);
    if (fichier.length > TAILLE_MAX) throw new ErreurEnLigne('trop_gros');

    const maintenant = new Date();
    const nom = nomFichier(maintenant);
    const tampon = fichier.buffer.slice(fichier.byteOffset, fichier.byteOffset + fichier.byteLength) as ArrayBuffer;
    const envoi = await c.storage.from(BUCKET).upload(`${uid}/${nom}`, tampon, { contentType: 'application/octet-stream', upsert: false, cacheControl: '0' });
    if (envoi.error) throw erreurReseau(envoi.error);

    const { data: anciens, error } = await c.rpc('register_backup', {
      p_name: nom,
      p_size: fichier.length,
      p_app_version: await versionApp(),
      p_format_version: VERSION_FORMAT,
    });
    if (error) {
      // le fichier est là mais pas noté : on le retire pour ne pas laisser d'orphelin
      await c.storage.from(BUCKET).remove([`${uid}/${nom}`]).catch(() => {});
      throw erreurReseau(error);
    }
    await nettoyer(c, uid, Array.isArray(anciens) ? (anciens as string[]) : []);

    const date = maintenant.toISOString();
    await ecrireEtatLocal({ derniere: date, taille: fichier.length, dernierEchec: null });
    changer();
    return { ok: true, taille: fichier.length, date };
  } catch (e) {
    const code: CodeErreurEnLigne = e instanceof ErreurEnLigne ? e.code : e instanceof ErreurChiffrement ? e.code : 'reseau';
    if (!(e instanceof ErreurEnLigne)) logger.warn('[sauvegarde en ligne] envoi', e);
    await ecrireEtatLocal({ dernierEchec: new Date().toISOString() });
    changer();
    return { ok: false, erreur: code };
  }
}

/** Le téléphone est il en Wi Fi ? null si on ne sait pas (expo-network absent de cette version) */
async function enWifi(): Promise<boolean | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const N = require('expo-network') as { getNetworkStateAsync?: () => Promise<{ type?: string; isInternetReachable?: boolean | null }> };
    if (!N?.getNetworkStateAsync) return null;
    const s = await N.getNetworkStateAsync();
    return s.type === 'WIFI' || s.type === 'ETHERNET';
  } catch {
    return null;
  }
}

/** Au lancement de l'app (app/_layout.tsx) : au plus une fois par jour, en Wi Fi si on peut le savoir */
export async function sauvegardeAutoSiBesoin(maintenant: number = Date.now()): Promise<'envoyee' | 'rien' | 'echec'> {
  try {
    if (!serveurConfigure() || !(await lireInterrupteurSauvegarde())) return 'rien';
    if (!(await lireSecrets())) return 'rien';
    const e = await lireEtatLocal();
    if (!autoDue(maintenant, e.derniere, e.dernierEchec)) return 'rien';
    const wifi = await enWifi();
    if (wifi === false || (wifi === null && !AUTO_SI_RESEAU_INCONNU)) return 'rien';
    const r = await sauvegarderMaintenant('auto');
    return r.ok ? 'envoyee' : 'echec';
  } catch (err) {
    logger.warn('[sauvegarde en ligne] automatique', err);
    return 'echec';
  }
}

// ---------------------------------------------------------------------------------------------
// Restauration
// ---------------------------------------------------------------------------------------------
async function telecharger(nom: string): Promise<Uint8Array> {
  const { c, uid } = await client();
  const { data, error } = await c.storage.from(BUCKET).createSignedUrl(`${uid}/${nom}`, 120);
  if (error || !data?.signedUrl) throw erreurReseau(error);
  const dest = `${FileSystem.cacheDirectory}yoroi_en_ligne_${Date.now()}.yrsv`;
  try {
    const r = await FileSystem.downloadAsync(data.signedUrl, dest);
    if (r.status !== 200) throw new ErreurEnLigne('reseau');
    return depuisBase64(await FileSystem.readAsStringAsync(dest, { encoding: FileSystem.EncodingType.Base64 }));
  } finally {
    await FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
  }
}

export type ResultatRestauration = { ok: true } | { ok: false; erreur: CodeErreurEnLigne };

/**
 * Restaure la plus récente (ou celle nommée). Avec un code : nouveau téléphone, la clé est retrouvée puis gardée ici.
 * La remise elle même est celle des sauvegardes locales (importDataFromJSON) : elle demande confirmation,
 * fait une copie de sécurité avant, ajoute sans rien effacer, et affiche le bilan.
 */
export async function restaurer(opts: { code?: string; nom?: string } = {}): Promise<ResultatRestauration> {
  const temporaire = `${FileSystem.cacheDirectory}yoroi_restauration_en_ligne.json`;
  try {
    let nom = opts.nom;
    if (!nom) {
      const liste = await listerEnLigne();
      if (!liste.length) throw new ErreurEnLigne('aucune');
      nom = liste[0].object_name;
    }
    const fichier = await telecharger(nom);

    let clair: Uint8Array;
    if (opts.code !== undefined) {
      const code = lireCode(opts.code);
      if (!code) throw new ErreurEnLigne('mauvais_code');
      const r = await ouvrirAvecCode(moteur(), code, fichier);
      // la bonne clé : gardée sur ce téléphone, les prochaines sauvegardes s'ouvriront avec le même code
      await ecrireSecrets({ cle: r.cle, code });
      changer();
      clair = r.clair;
    } else {
      const s = await lireSecrets();
      if (!s) throw new ErreurEnLigne('pas_de_cle');
      clair = await ouvrirAvecCle(moteur(), s.cle, fichier);
    }

    await FileSystem.writeAsStringAsync(temporaire, octetsVersUtf8(clair), { encoding: FileSystem.EncodingType.UTF8 });
    const { importDataFromJSON } = await import('@/lib/exportService');
    const fait = await importDataFromJSON(temporaire);
    return fait ? { ok: true } : { ok: false, erreur: 'annule' };
  } catch (e) {
    const code: CodeErreurEnLigne = e instanceof ErreurEnLigne ? e.code : e instanceof ErreurChiffrement ? e.code : 'reseau';
    if (!(e instanceof ErreurEnLigne) && !(e instanceof ErreurChiffrement)) logger.warn('[sauvegarde en ligne] restauration', e);
    return { ok: false, erreur: code };
  } finally {
    await FileSystem.deleteAsync(temporaire, { idempotent: true }).catch(() => {});
  }
}

// ---------------------------------------------------------------------------------------------
// Arrêt
// ---------------------------------------------------------------------------------------------
/** Efface tous les fichiers du dossier et leurs fiches. Lève une erreur si le serveur ne répond pas. */
async function effacerEnLigne(): Promise<void> {
  const { c, uid } = await client();
  const { data, error } = await c.storage.from(BUCKET).list(uid, { limit: 100 });
  if (error) throw erreurReseau(error);
  const noms = ((data ?? []) as { name: string }[]).map((f) => `${uid}/${f.name}`);
  if (noms.length) {
    const r = await c.storage.from(BUCKET).remove(noms);
    if (r.error) throw erreurReseau(r.error);
  }
  const { error: e2 } = await c.rpc('delete_my_backups');
  if (e2) throw erreurReseau(e2);
}

async function oublierLocalement(): Promise<void> {
  await effacerSecrets();
  await AsyncStorage.removeItem(CLE_ETAT).catch(() => {});
  await ecrireInterrupteurSauvegarde(false);
  // les classements éteints aussi : plus besoin de la session
  if (!(await lireInterrupteur())) {
    try {
      const { oublierFournisseur } = await import('@/lib/v2/social/connexion');
      await oublierFournisseur();
    } catch {
      // sans importance
    }
    await deconnecterLocal();
  }
  changer();
}

/** « Désactiver et effacer en ligne » : les fichiers en ligne, puis la clé de ce téléphone. Les sauvegardes locales ne bougent pas. */
export async function desactiverEtEffacer(): Promise<{ ok: true } | { ok: false; erreur: CodeErreurEnLigne }> {
  try {
    if ((await lireInterrupteurSauvegarde()) && (await idConnecteSauvegarde())) await effacerEnLigne();
    await oublierLocalement();
    return { ok: true };
  } catch (e) {
    const code: CodeErreurEnLigne = e instanceof ErreurEnLigne ? e.code : 'reseau';
    logger.warn('[sauvegarde en ligne] effacement', e);
    return { ok: false, erreur: code };
  }
}

/** Sur un nouveau téléphone, « Repartir de zéro » : on efface les anciennes (illisibles sans leur code) et on crée une clé neuve */
export async function repartirDeZero(): Promise<string> {
  await effacerEnLigne();
  return creerCle();
}

/** Appelé par supprimerMonCompte (lib/v2/social/compte.ts) avant delete_my_account : le stockage ne suit pas la cascade */
export async function avantSuppressionCompte(): Promise<void> {
  try {
    // le compte est connecté, même si la sauvegarde est éteinte : on allume le temps d'effacer
    const etaitAllumee = await lireInterrupteurSauvegarde();
    if (!etaitAllumee) await ecrireInterrupteurSauvegarde(true);
    try {
      if (await idConnecteSauvegarde()) await effacerEnLigne();
    } finally {
      await effacerSecrets();
      await AsyncStorage.removeItem(CLE_ETAT).catch(() => {});
      await ecrireInterrupteurSauvegarde(false);
      changer();
    }
  } catch (e) {
    logger.warn('[sauvegarde en ligne] avant suppression du compte', e);
  }
}

/** Pour les tests : un autre moteur AES (WebCrypto de Node) */
export function __moteurPourTests(m: MoteurAes | null): void {
  moteurInjecte = m;
}
