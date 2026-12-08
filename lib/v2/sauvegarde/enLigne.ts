/**
 * Sauvegarde en ligne chiffrée (5 décembre 2026). FACULTATIVE, éteinte par défaut.
 *
 * Elle s'ajoute aux sauvegardes locales (fichier, iCloud, dossier relié) sans rien leur enlever.
 *  - Même contenu que la sauvegarde locale : construireDonneesSauvegarde() de lib/exportService.ts (toutes les tables,
 *    toutes les clés de l'app, le coffre), avec les données d'Apple Santé.
 *  - Plus tous les fichiers de l'app (photos, vidéos...), si « Inclure mes photos » est allumé (allumé par défaut) :
 *    chacun chiffré et envoyé à part, une seule fois (lib/v2/sauvegarde/fichiersEnLigne.ts).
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
import { ErreurChiffrement, moteurExpo, octetsVersUtf8, ouvrirAvecCle, ouvrirAvecCode, sceller, utf8VersOctets, VERSION_FORMAT, depuisBase64, lireCode, formaterCode, hmacSha256, versBase64 } from './chiffrementEnLigne';
import { adressesExternes, cleCache, cheminExterne, DOSSIER_PHOTOS, fichierASauvegarder, NOM_OBJET, objetsOrphelins, reecrireChemins, TAILLE_MAX_FICHIER } from './fichiersEnLigne';
import type { FichierManifeste, Manifeste } from './fichiersEnLigne';
import type { Secrets } from './cleEnLigne';
import { choisirDerniereEnLigne } from './datesSauvegarde';
import type { DerniereEnLigne } from './datesSauvegarde';
import type { MoteurAes } from './chiffrementEnLigne';
import { ecrireSecrets, effacerSecrets, lireSecrets, nouveauxSecrets } from './cleEnLigne';

export const SAUVEGARDE_EN_LIGNE_CHANGED_EVENT = 'YOROI_SAUVEGARDE_EN_LIGNE_CHANGED';
export const BUCKET = 'sauvegardes';
/** Les fichiers (photos, vidéos), chiffrés un par un : supabase/migrations/20261205140000_sauvegarde_photos.sql */
export const BUCKET_PHOTOS = 'sauvegardes_photos';
/** Même limite que l'espace « sauvegardes » côté serveur (supabase/migrations/20261205130000_sauvegarde_en_ligne.sql) */
export const TAILLE_MAX = 50 * 1024 * 1024;
export const NOMBRE_GARDE = 3;
/** Une sauvegarde automatique au plus toutes les 20 heures */
const INTERVALLE_AUTO_MS = 20 * 60 * 60 * 1000;
/** Sans expo-network, le téléphone ne sait pas dire s'il est en Wi Fi : la sauvegarde automatique part quand même (sans photos, quelques Mo, une fois par jour) */
const AUTO_SI_RESEAU_INCONNU = true;
/** Réseau inconnu : au plus 20 Mo de photos nouvelles par sauvegarde automatique, le reste les jours suivants */
const BUDGET_AUTO_SANS_WIFI = 20 * 1024 * 1024;
const CLE_ETAT = 'yoroi.sauvegardeEnLigne.etat';
/** « Inclure mes photos » : allumé par défaut (absent = allumé) */
const CLE_PHOTOS = 'yoroi.sauvegardeEnLigne.photos';
/** chemin|taille|date → nom de l'objet, pour ne pas relire chaque photo chaque jour */
const CLE_EMPREINTES = 'yoroi.sauvegardeEnLigne.empreintes';
/** les objets utilisés par les 3 dernières sauvegardes envoyées par ce téléphone, la plus récente d'abord */
const CLE_HISTORIQUE = 'yoroi.sauvegardeEnLigne.historique';
const NOM_VALIDE = /^\d{8}T\d{9}Z\.yrsv$/;
/** 6 décembre 2026 : « 1 » quand le code de récupération de ce téléphone est bien déposé sur le serveur (table backup_keys) */
const CLE_CODE_DEPOSE = 'yoroi.sauvegardeEnLigne.codeDepose';

export interface EtatLocal {
  derniere: string | null;
  taille: number | null;
  dernierEchec: string | null;
  /** fichiers de la dernière sauvegarde : nombre, octets, et ceux restés sur le téléphone (plus de 10 Mo) */
  fichiers?: number | null;
  octetsFichiers?: number | null;
  tropGros?: number | null;
  /** des fichiers n'ont pas pu partir (place pleine, réseau) */
  fichiersIncomplets?: boolean;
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

/**
 * Modules lourds chargés à la demande (require, comme lib/v2/sauvegarde/declencheurs.ts) : rien n'est lu tant que
 * la sauvegarde en ligne ne sert pas, pas de boucle d'import, et testable dans Jest.
 */
function charger<T>(nom: 'exportService' | 'avantMiseAJour' | 'connexion'): T {
  /* eslint-disable @typescript-eslint/no-require-imports */
  if (nom === 'exportService') return require('@/lib/exportService') as T;
  if (nom === 'avantMiseAJour') return require('./avantMiseAJour') as T;
  return require('@/lib/v2/social/connexion') as T;
  /* eslint-enable @typescript-eslint/no-require-imports */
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
      fichiers: typeof v?.fichiers === 'number' ? v.fichiers : null,
      octetsFichiers: typeof v?.octetsFichiers === 'number' ? v.octetsFichiers : null,
      tropGros: typeof v?.tropGros === 'number' ? v.tropGros : null,
      fichiersIncomplets: v?.fichiersIncomplets === true,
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
export type Etape = 'non_configure' | 'eteinte' | 'connexion' | 'existe_ailleurs' | 'sans_cle' | 'prete' | 'hors_ligne';

export async function etapeActuelle(): Promise<Etape> {
  if (!serveurConfigure()) return 'non_configure';
  if (!(await lireInterrupteurSauvegarde())) return 'eteinte';
  if (!(await idConnecteSauvegarde())) return 'connexion';
  if (await lireSecrets()) return 'prete';
  // connecté sans clé : une sauvegarde existe déjà (nouveau téléphone) ou tout est à créer
  // 6 décembre 2026 (audit « casse ton app ») : si la liste ne se lit pas (réseau coupé, serveur en erreur), on ne
  // conclut JAMAIS « aucune sauvegarde » : l'écran créerait une nouvelle clé et rendrait illisibles les sauvegardes
  // d'un ancien téléphone. On attend le réseau.
  try {
    return (await listerEnLigne()).length > 0 ? 'existe_ailleurs' : 'sans_cle';
  } catch {
    return 'hors_ligne';
  }
}

/**
 * 8 décembre 2026 : ce que la carte « Dernière sauvegarde en ligne » montre. L'état local ne sait que ce que CE
 * téléphone a envoyé : sur un téléphone neuf ou après une réinstallation il est vide alors que le serveur a une
 * sauvegarde (cause du « Pas encore de sauvegarde en ligne »). On lit donc aussi le serveur, et on garde la plus récente.
 * Sans réseau, on montre l'état local sans rien conclure.
 */
export async function etatAffiche(local?: EtatLocal): Promise<DerniereEnLigne | null> {
  const l = local ?? (await lireEtatLocal());
  let serveur: { date: string | null; taille: number | null } | null = null;
  try {
    const premiere = (await listerEnLigne())[0];
    if (premiere) serveur = { date: premiere.created_at, taille: premiere.size_bytes ?? null };
  } catch {
    // pas de réseau : on garde ce que le téléphone sait
  }
  return choisirDerniereEnLigne({ derniere: l.derniere, taille: l.taille }, serveur);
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
  await AsyncStorage.removeItem(CLE_CODE_DEPOSE).catch(() => {});
  // 6 décembre 2026 : le code part tout de suite dans le compte ; s'il échoue, la prochaine sauvegarde réessaie
  await deposerCodeSiBesoin(s.code).catch(() => {});
  changer();
  return formaterCode(s.code);
}

// ---------------------------------------------------------------------------------------------
// 6 décembre 2026 (décision de Houari) : plus de code à taper. Le code de récupération est gardé dans le compte
// (table backup_keys, lisible seulement par ce compte, supabase/migrations/20261206010000_sauvegarde_sans_code.sql).
// Sur un nouveau téléphone, se connecter avec Apple ou Google suffit : l'app relit le code et ouvre la sauvegarde.
// ---------------------------------------------------------------------------------------------
async function deposerCodeSiBesoin(code: Uint8Array): Promise<void> {
  if ((await AsyncStorage.getItem(CLE_CODE_DEPOSE).catch(() => null)) === '1') return;
  const { c, uid } = await client();
  const { error } = await c.from('backup_keys').upsert({ user_id: uid, recovery_code: versBase64(code), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw erreurReseau(error);
  await AsyncStorage.setItem(CLE_CODE_DEPOSE, '1').catch(() => {});
}

/** Le code gardé dans le compte, ou null s'il n'y en a pas */
async function codeDuCompte(): Promise<Uint8Array | null> {
  const { c } = await client();
  const { data, error } = await c.from('backup_keys').select('recovery_code').maybeSingle();
  if (error) throw erreurReseau(error);
  const brut = (data as { recovery_code?: string } | null)?.recovery_code;
  if (!brut) return null;
  try {
    return depuisBase64(brut);
  } catch {
    return null;
  }
}

/** « Inclure mes photos » : allumé par défaut */
export async function photosIncluses(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(CLE_PHOTOS)) !== '0';
  } catch {
    return true;
  }
}

export async function inclurePhotos(oui: boolean): Promise<void> {
  await AsyncStorage.setItem(CLE_PHOTOS, oui ? '1' : '0').catch(() => {});
  changer();
}

export interface PlaceUtilisee {
  sauvegardes: number;
  octetsSauvegardes: number;
  fichiers: number;
  octetsFichiers: number;
}

/** La place utilisée en ligne par ce compte (fonction my_backup_usage du serveur) */
export async function placeUtilisee(): Promise<PlaceUtilisee | null> {
  try {
    const { c } = await client();
    const { data, error } = await c.rpc('my_backup_usage');
    if (error || !data) return null;
    const d = (Array.isArray(data) ? data[0] : data) as Record<string, unknown>;
    return {
      sauvegardes: Number(d.sauvegardes ?? 0),
      octetsSauvegardes: Number(d.octets_sauvegardes ?? 0),
      fichiers: Number(d.fichiers ?? 0),
      octetsFichiers: Number(d.octets_fichiers ?? 0),
    };
  } catch {
    return null;
  }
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
    const { installedVersion } = charger<typeof import('./avantMiseAJour')>('avantMiseAJour');
    return installedVersion().slice(0, 32) || 'inconnue';
  } catch {
    return 'inconnue';
  }
}

// ---------------------------------------------------------------------------------------------
// Les fichiers de l'app (photos, vidéos...) : chacun chiffré et envoyé à part, une seule fois
// ---------------------------------------------------------------------------------------------
type Client = Awaited<ReturnType<typeof client>>['c'];

function dossierDocuments(): string {
  const d = FileSystem.documentDirectory ?? '';
  return d.endsWith('/') ? d : `${d}/`;
}

/** Tous les fichiers du dossier Documents à sauvegarder (chemin relatif, taille, date) */
export async function inventaireFichiers(): Promise<{ chemin: string; taille: number; modifie: number }[]> {
  const racine = dossierDocuments();
  const out: { chemin: string; taille: number; modifie: number }[] = [];
  const parcourir = async (rel: string, profondeur: number): Promise<void> => {
    if (profondeur > 6) return;
    let noms: string[] = [];
    try {
      noms = await FileSystem.readDirectoryAsync(`${racine}${rel}`);
    } catch {
      return;
    }
    for (const nom of noms) {
      const chemin = `${rel}${nom}`;
      let info: FileSystem.FileInfo;
      try {
        info = await FileSystem.getInfoAsync(`${racine}${chemin}`);
      } catch {
        continue;
      }
      if (!info.exists) continue;
      if (info.isDirectory) {
        if (fichierASauvegarder(`${chemin}/x`)) await parcourir(`${chemin}/`, profondeur + 1);
        continue;
      }
      if (!fichierASauvegarder(chemin)) continue;
      out.push({ chemin, taille: info.size ?? 0, modifie: info.modificationTime ?? 0 });
    }
  };
  await parcourir('', 0);
  return out;
}

function hex(b: Uint8Array): string {
  let s = '';
  for (const x of b) s += x.toString(16).padStart(2, '0');
  return s;
}

/** Nom de l'objet en ligne : HMAC de l'empreinte SHA 256 du contenu, avec la clé. Rien de lisible pour le serveur. */
async function nomObjet(cle: Uint8Array, contenu: Uint8Array): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const C = require('expo-crypto') as typeof import('expo-crypto');
  const empreinte = new Uint8Array(await C.digest(C.CryptoDigestAlgorithm.SHA256, contenu as Uint8Array<ArrayBuffer>));
  return `${hex(hmacSha256(cle, empreinte)).slice(0, 32)}.yrph`;
}

/** Les noms des objets déjà en ligne, dans {uid}/photos/ */
async function objetsEnLigne(c: Client, uid: string): Promise<string[]> {
  const noms: string[] = [];
  for (let offset = 0; offset < 50000; offset += 1000) {
    const { data, error } = await c.storage.from(BUCKET_PHOTOS).list(`${uid}/${DOSSIER_PHOTOS}`, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw erreurReseau(error);
    const page = ((data ?? []) as { name: string }[]).map((f) => f.name).filter((n) => NOM_OBJET.test(n));
    noms.push(...page);
    if ((data ?? []).length < 1000) break;
  }
  return noms;
}

async function lireJson<T>(cle: string, defaut: T): Promise<T> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(cle)) ?? 'null');
    return v ?? defaut;
  } catch {
    return defaut;
  }
}

/**
 * Envoie les fichiers nouveaux et renvoie la liste complète (manifeste) à ranger dans la sauvegarde.
 * texte : la sauvegarde en JSON, pour trouver les fichiers cités hors du dossier Documents.
 * Un fichier qui ne part pas (place pleine, réseau, budget du jour) n'entre pas dans la liste : il repartira la fois suivante.
 */
async function envoyerFichiers(
  c: Client,
  uid: string,
  s: Secrets,
  texte: string,
  budget = Number.POSITIVE_INFINITY
): Promise<{ manifeste: Manifeste; deja: Set<string>; incomplet: boolean }> {
  const racine = dossierDocuments();
  const manifeste: Manifeste = { version: 1, dossierOrigine: racine, fichiers: [], tropGros: [], externes: [] };
  const deja = new Set(await objetsEnLigne(c, uid));
  const cache = await lireJson<Record<string, string>>(CLE_EMPREINTES, {});
  const cacheNeuf: Record<string, string> = {};
  let incomplet = false;
  let arret = false;
  let envoye = 0;

  /** Lit, nomme, chiffre et envoie un fichier si besoin. Renvoie le nom de l'objet, ou null s'il n'est pas parti. */
  const traiter = async (adresse: string, cleC: string, taille: number): Promise<string | null> => {
    let objet: string | undefined = cache[cleC];
    let contenu: Uint8Array | null = null;
    if (!objet || !NOM_OBJET.test(objet)) {
      contenu = depuisBase64(await FileSystem.readAsStringAsync(adresse, { encoding: FileSystem.EncodingType.Base64 }));
      objet = await nomObjet(s.cle, contenu);
    }
    cacheNeuf[cleC] = objet;
    if (deja.has(objet)) return objet;
    if (arret || envoye + taille > budget) {
      incomplet = true;
      return null;
    }
    if (!contenu) contenu = depuisBase64(await FileSystem.readAsStringAsync(adresse, { encoding: FileSystem.EncodingType.Base64 }));
    const chiffre = await sceller(moteur(), s.cle, s.code, contenu);
    const tampon = chiffre.buffer.slice(chiffre.byteOffset, chiffre.byteOffset + chiffre.byteLength) as ArrayBuffer;
    const r = await c.storage.from(BUCKET_PHOTOS).upload(`${uid}/${DOSSIER_PHOTOS}/${objet}`, tampon, { contentType: 'application/octet-stream', upsert: false, cacheControl: '0' });
    if (r.error && !/exists|duplicate/i.test(r.error.message ?? '')) {
      logger.warn('[sauvegarde en ligne] fichier non envoyé', r.error.message);
      incomplet = true;
      // place pleine ou règle refusée : on arrête d'envoyer des fichiers pour cette fois
      if (/quota|size|exceed|row-level|policy|payload/i.test(r.error.message ?? '')) arret = true;
      return null;
    }
    deja.add(objet);
    envoye += taille;
    return objet;
  };

  // 1. le dossier Documents de l'app
  for (const f of await inventaireFichiers()) {
    if (f.taille > TAILLE_MAX_FICHIER) {
      manifeste.tropGros.push({ chemin: f.chemin, taille: f.taille });
      continue;
    }
    if (f.taille <= 0) continue;
    try {
      const objet = await traiter(`${racine}${f.chemin}`, cleCache(f.chemin, f.taille, f.modifie), f.taille);
      if (objet) manifeste.fichiers.push({ chemin: f.chemin, objet, taille: f.taille });
    } catch (e) {
      logger.warn('[sauvegarde en ligne] fichier illisible', e);
      incomplet = true;
    }
  }

  // 2. les fichiers cités par les données mais rangés ailleurs (cache du sélecteur de photos...)
  for (const adresse of adressesExternes(texte, racine)) {
    try {
      const info = await FileSystem.getInfoAsync(adresse);
      if (!info.exists || info.isDirectory) continue;
      const taille = info.size ?? 0;
      if (taille <= 0) continue;
      if (taille > TAILLE_MAX_FICHIER) {
        manifeste.tropGros.push({ chemin: adresse, taille });
        continue;
      }
      const objet = await traiter(adresse, cleCache(adresse, taille, info.modificationTime), taille);
      if (!objet) continue;
      const chemin = cheminExterne(objet, adresse);
      manifeste.fichiers.push({ chemin, objet, taille });
      manifeste.externes?.push({ adresse, chemin });
    } catch (e) {
      logger.warn('[sauvegarde en ligne] fichier externe illisible', e);
      incomplet = true;
    }
  }

  await AsyncStorage.setItem(CLE_EMPREINTES, JSON.stringify(cacheNeuf)).catch(() => {});
  return { manifeste, deja, incomplet };
}

/** Efface en ligne les fichiers qu'aucune des sauvegardes gardées n'utilise plus */
async function nettoyerFichiers(c: Client, uid: string, enLigne: Set<string>, courant: string[]): Promise<void> {
  try {
    const historique = [courant, ...(await lireJson<string[][]>(CLE_HISTORIQUE, []))].slice(0, NOMBRE_GARDE);
    await AsyncStorage.setItem(CLE_HISTORIQUE, JSON.stringify(historique)).catch(() => {});
    // on n'efface que si ce téléphone connaît la liste de chacune des sauvegardes gardées en ligne
    const gardees = (await listerEnLigne().catch(() => [])).length;
    if (historique.length < gardees) return;
    const orphelins = objetsOrphelins([...enLigne], historique);
    for (let i = 0; i < orphelins.length; i += 100) {
      await c.storage.from(BUCKET_PHOTOS).remove(orphelins.slice(i, i + 100).map((n) => `${uid}/${DOSSIER_PHOTOS}/${n}`));
    }
  } catch (e) {
    logger.warn('[sauvegarde en ligne] nettoyage des fichiers', e);
  }
}

/** Remet les fichiers de la sauvegarde à leur place. Renvoie le nombre de fichiers qui n'ont pas pu revenir. */
async function restaurerFichiers(manifeste: Manifeste, cle: Uint8Array, progression?: (fait: number, total: number) => void): Promise<number> {
  const { c, uid } = await client();
  const racine = dossierDocuments();
  let echecs = 0;
  const total = manifeste.fichiers.length;
  for (let i = 0; i < total; i++) {
    const f: FichierManifeste = manifeste.fichiers[i];
    progression?.(i, total);
    try {
      if (!f || typeof f.chemin !== 'string' || f.chemin.includes('..') || !NOM_OBJET.test(f.objet) || !fichierASauvegarder(f.chemin)) continue;
      const cible = `${racine}${f.chemin}`;
      const info = await FileSystem.getInfoAsync(cible);
      if (info.exists && !info.isDirectory && info.size === f.taille) continue;
      const clair = await ouvrirAvecCle(moteur(), cle, await telecharger(BUCKET_PHOTOS, `${uid}/${DOSSIER_PHOTOS}/${f.objet}`, c));
      const parent = cible.slice(0, cible.lastIndexOf('/') + 1);
      if (parent !== racine) await FileSystem.makeDirectoryAsync(parent, { intermediates: true }).catch(() => {});
      await FileSystem.writeAsStringAsync(cible, versBase64(clair), { encoding: FileSystem.EncodingType.Base64 });
    } catch (e) {
      echecs++;
      logger.warn('[sauvegarde en ligne] fichier non restauré', e);
    }
  }
  progression?.(total, total);
  return echecs;
}

export type ResultatSauvegarde = { ok: true; taille: number; date: string } | { ok: false; erreur: CodeErreurEnLigne };

let enCours: Promise<ResultatSauvegarde> | null = null;

/** Construit, chiffre et envoie une sauvegarde. Une seule à la fois. */
export function sauvegarderMaintenant(raison: 'auto' | 'bouton' = 'bouton', budgetFichiers?: number): Promise<ResultatSauvegarde> {
  if (!enCours) {
    enCours = sauvegarder(raison, budgetFichiers).finally(() => {
      enCours = null;
    });
  }
  return enCours;
}

async function sauvegarder(raison: 'auto' | 'bouton', budgetFichiers?: number): Promise<ResultatSauvegarde> {
  try {
    const { c, uid } = await client();
    const secrets = await lireSecrets();
    if (!secrets) throw new ErreurEnLigne('pas_de_cle');
    // sans le code dans le compte, la sauvegarde ne pourrait pas revenir sur un nouveau téléphone : on ne l'envoie pas
    await deposerCodeSiBesoin(secrets.code);

    // même contenu que la sauvegarde locale, sans les photos (elles ne quittent pas le téléphone)
    const { construireDonneesSauvegarde } = charger<typeof import('@/lib/exportService')>('exportService');
    const construit = await construireDonneesSauvegarde({ includePhotos: false, silent: raison === 'auto' });
    if (!construit) throw new ErreurEnLigne('vide');

    // les fichiers de l'app (photos, vidéos...), chiffrés et envoyés un par un, seulement les nouveaux
    const avecFichiers = await photosIncluses();
    let manifeste: Manifeste = { version: 1, dossierOrigine: dossierDocuments(), fichiers: [], tropGros: [] };
    let objetsServeur = new Set<string>();
    let incomplet = false;
    if (avecFichiers) {
      const r = await envoyerFichiers(c, uid, secrets, JSON.stringify(construit.exportData), budgetFichiers);
      manifeste = r.manifeste;
      objetsServeur = r.deja;
      incomplet = r.incomplet;
    }
    construit.exportData.fichiersEnLigne = manifeste;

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
    if (avecFichiers) await nettoyerFichiers(c, uid, objetsServeur, manifeste.fichiers.map((f) => f.objet));

    const date = maintenant.toISOString();
    await ecrireEtatLocal({
      derniere: date,
      taille: fichier.length,
      dernierEchec: null,
      fichiers: manifeste.fichiers.length,
      octetsFichiers: manifeste.fichiers.reduce((s, f) => s + f.taille, 0),
      tropGros: manifeste.tropGros.length,
      fichiersIncomplets: incomplet,
    });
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
    // 8 décembre 2026 : déconnecté (bouton « Se déconnecter ») : rien ne part, aucune erreur ; reprend à la reconnexion
    if (!(await idConnecteSauvegarde())) return 'rien';
    const e = await lireEtatLocal();
    if (!autoDue(maintenant, e.derniere, e.dernierEchec)) return 'rien';
    const wifi = await enWifi();
    if (wifi === false || (wifi === null && !AUTO_SI_RESEAU_INCONNU)) return 'rien';
    // réseau inconnu (pas d'expo-network) : au plus 20 Mo de fichiers nouveaux par jour, pour ménager les données mobiles
    const r = await sauvegarderMaintenant('auto', wifi === true ? undefined : BUDGET_AUTO_SANS_WIFI);
    return r.ok ? 'envoyee' : 'echec';
  } catch (err) {
    logger.warn('[sauvegarde en ligne] automatique', err);
    return 'echec';
  }
}

/**
 * 6 décembre 2026 (Houari : « simple : ceux qui ont mis leur compte ont leur sauvegarde, automatiquement ») :
 * en plus de la sauvegarde du jour au lancement, une sauvegarde part après un changement (séance, pesée, profil…),
 * au plus une fois par heure, quand tu quittes l'app ou que tu y reviens. Comme les applis qui synchronisent toutes
 * seules : rien à faire, rien ne s'affiche. lib/v2/sauvegarde/autoEnLigne.ts écoute les changements.
 */
export const CLE_DERNIER_CHANGEMENT = 'yoroi.sauvegardeEnLigne.dernierChangement';
const ECART_APRES_CHANGEMENT_MS = 60 * 60 * 1000;

/** Pur, testé : une sauvegarde après changement est-elle due ? */
export function apresChangementDue(maintenant: number, derniere: string | null, dernierEchec: string | null, dernierChangement: string | null): boolean {
  const ch = dernierChangement ? Date.parse(dernierChangement) : 0;
  if (!ch) return false;
  const ok = derniere ? Date.parse(derniere) : 0;
  // rien de neuf depuis la dernière sauvegarde réussie
  if (ok && ch <= ok) return false;
  if (ok && maintenant - ok < ECART_APRES_CHANGEMENT_MS) return false;
  const ko = dernierEchec ? Date.parse(dernierEchec) : 0;
  if (ko && maintenant - ko < ECART_APRES_CHANGEMENT_MS) return false;
  return true;
}

export async function noterChangement(maintenant: number = Date.now()): Promise<void> {
  await AsyncStorage.setItem(CLE_DERNIER_CHANGEMENT, new Date(maintenant).toISOString()).catch(() => undefined);
}

export async function sauvegardeApresChangement(maintenant: number = Date.now()): Promise<'envoyee' | 'rien' | 'echec'> {
  try {
    if (!serveurConfigure() || !(await lireInterrupteurSauvegarde())) return 'rien';
    if (!(await lireSecrets())) return 'rien';
    // 8 décembre 2026 : déconnecté (bouton « Se déconnecter ») : rien ne part, aucune erreur ; reprend à la reconnexion
    if (!(await idConnecteSauvegarde())) return 'rien';
    const e = await lireEtatLocal();
    const ch = await AsyncStorage.getItem(CLE_DERNIER_CHANGEMENT).catch(() => null);
    if (!apresChangementDue(maintenant, e.derniere, e.dernierEchec, ch)) return 'rien';
    const wifi = await enWifi();
    if (wifi === false && !AUTO_SI_RESEAU_INCONNU) return 'rien';
    // hors Wi Fi : seulement les données (petites), au plus 20 Mo de fichiers nouveaux
    const r = await sauvegarderMaintenant('auto', wifi === true ? undefined : BUDGET_AUTO_SANS_WIFI);
    return r.ok ? 'envoyee' : 'echec';
  } catch (err) {
    logger.warn('[sauvegarde en ligne] après changement', err);
    return 'echec';
  }
}

// ---------------------------------------------------------------------------------------------
// Restauration
// ---------------------------------------------------------------------------------------------
async function telecharger(espace: string, chemin: string, deja?: Client): Promise<Uint8Array> {
  const c = deja ?? (await client()).c;
  const { data, error } = await c.storage.from(espace).createSignedUrl(chemin, 120);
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
export async function restaurer(
  opts: { code?: string; nom?: string; progression?: (fait: number, total: number) => void } = {}
): Promise<ResultatRestauration & { fichiersManquants?: number }> {
  const temporaire = `${FileSystem.cacheDirectory}yoroi_restauration_en_ligne.json`;
  try {
    let nom = opts.nom;
    // 8 décembre 2026 : la date de la sauvegarde vient du serveur, c'est elle qu'on montre avant et après
    let sauvegardeDu: string | null = null;
    if (!nom) {
      const liste = await listerEnLigne();
      if (!liste.length) throw new ErreurEnLigne('aucune');
      nom = liste[0].object_name;
      sauvegardeDu = liste[0].created_at ?? null;
    }
    const { uid } = await client();
    const fichier = await telecharger(BUCKET, `${uid}/${nom}`);

    let clair: Uint8Array;
    let cle: Uint8Array;
    if (opts.code !== undefined) {
      const code = lireCode(opts.code);
      if (!code) throw new ErreurEnLigne('mauvais_code');
      const r = await ouvrirAvecCode(moteur(), code, fichier);
      // la bonne clé : gardée sur ce téléphone, les prochaines sauvegardes s'ouvriront avec le même code
      await ecrireSecrets({ cle: r.cle, code });
      await AsyncStorage.removeItem(CLE_CODE_DEPOSE).catch(() => {});
      await deposerCodeSiBesoin(code).catch(() => {});
      changer();
      clair = r.clair;
      cle = r.cle;
    } else {
      const s = await lireSecrets();
      if (s) {
        clair = await ouvrirAvecCle(moteur(), s.cle, fichier);
        cle = s.cle;
      } else {
        // nouveau téléphone : le code gardé dans le compte ouvre la sauvegarde, puis la clé reste ici
        const code = await codeDuCompte();
        if (!code) throw new ErreurEnLigne('pas_de_cle');
        const r = await ouvrirAvecCode(moteur(), code, fichier);
        await ecrireSecrets({ cle: r.cle, code });
        await AsyncStorage.setItem(CLE_CODE_DEPOSE, '1').catch(() => {});
        changer();
        clair = r.clair;
        cle = r.cle;
      }
    }

    // la liste des fichiers sort des données ; les adresses sont recollées sur le dossier de ce téléphone.
    // Le bloc integrity part aussi : il ne correspondrait plus, et le chiffrement authentifié a déjà tout vérifié.
    const donnees = JSON.parse(octetsVersUtf8(clair)) as Record<string, unknown>;
    const manifeste = (donnees.fichiersEnLigne ?? null) as Manifeste | null;
    delete donnees.fichiersEnLigne;
    delete donnees.integrity;
    const texte = reecrireChemins(JSON.stringify(donnees), manifeste?.dossierOrigine, dossierDocuments(), Array.isArray(manifeste?.externes) ? manifeste.externes : []);
    await FileSystem.writeAsStringAsync(temporaire, texte, { encoding: FileSystem.EncodingType.UTF8 });
    const { importDataFromJSON } = charger<typeof import('@/lib/exportService')>('exportService');
    const fait = await importDataFromJSON(temporaire, { source: 'ligne', sauvegardeDu });
    if (!fait) return { ok: false, erreur: 'annule' };
    // les fichiers reviennent après l'accord de l'utilisateur, à leur chemin d'origine
    const manquants = manifeste && Array.isArray(manifeste.fichiers) && manifeste.fichiers.length ? await restaurerFichiers(manifeste, cle, opts.progression) : 0;
    if (manquants === 0 && manifeste?.fichiers?.length) DeviceEventEmitter.emit('YOROI_DATA_CHANGED');
    return { ok: true, fichiersManquants: manquants };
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
  // les fichiers (photos, vidéos), par pages
  const objets = await objetsEnLigne(c, uid);
  for (let i = 0; i < objets.length; i += 100) {
    const r = await c.storage.from(BUCKET_PHOTOS).remove(objets.slice(i, i + 100).map((n) => `${uid}/${DOSSIER_PHOTOS}/${n}`));
    if (r.error) throw erreurReseau(r.error);
  }
  await AsyncStorage.multiRemove([CLE_HISTORIQUE, CLE_EMPREINTES]).catch(() => {});
  const { error: e2 } = await c.rpc('delete_my_backups');
  if (e2) throw erreurReseau(e2);
  const { error: e3 } = await c.from('backup_keys').delete().eq('user_id', uid);
  if (e3) throw erreurReseau(e3);
  await AsyncStorage.removeItem(CLE_CODE_DEPOSE).catch(() => {});
}

async function oublierLocalement(): Promise<void> {
  await effacerSecrets();
  await AsyncStorage.multiRemove([CLE_ETAT, CLE_CODE_DEPOSE]).catch(() => {});
  await ecrireInterrupteurSauvegarde(false);
  // les classements éteints aussi : plus besoin de la session
  if (!(await lireInterrupteur())) {
    try {
      const { oublierFournisseur } = charger<typeof import('@/lib/v2/social/connexion')>('connexion');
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
