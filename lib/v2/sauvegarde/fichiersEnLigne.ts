/**
 * Sauvegarde en ligne chiffrée : les fichiers de l'app (5 décembre 2026, décision de Houari : photos comprises).
 *
 * Tout ce que l'app range dans son dossier Documents part, sauf ce qui n'est pas une donnée de l'utilisateur :
 * photos de progrès (photos/), photo de profil, photos des partenaires, logos de clubs, cadres, avatar, image
 * de routine, corbeille des photos, vidéos du carnet et des techniques, et tout autre fichier que l'app y range.
 *
 * Chaque fichier est chiffré à part (même clé, même format que la sauvegarde) et envoyé comme un objet à part,
 * dans l'espace « sauvegardes_photos », dossier {uid}/photos/. Son nom est une empreinte à clé (HMAC du contenu) :
 * un fichier déjà envoyé n'est jamais renvoyé, et le serveur ne peut rien déduire du nom.
 *
 * La sauvegarde principale porte la liste (chemin relatif, objet, taille) et le dossier d'origine. À la restauration,
 * chaque fichier revient au même chemin relatif, et les adresses rangées dans les données sont recollées sur le
 * dossier du nouveau téléphone (reecrireChemins).
 *
 * Les fonctions pures (classement, réécriture, nom) sont testées dans __tests__/unit/sauvegardeEnLigneFichiers.test.ts.
 */

/** 10 Mo par fichier au plus : même limite que l'espace « sauvegardes_photos » côté serveur */
export const TAILLE_MAX_FICHIER = 10 * 1024 * 1024;
export const NOM_OBJET = /^[0-9a-f]{32}\.yrph$/;
export const DOSSIER_PHOTOS = 'photos';

export interface FichierManifeste {
  /** chemin relatif au dossier Documents de l'app, par exemple photos/photo_12.jpg */
  chemin: string;
  /** nom de l'objet en ligne, par exemple 3f2a...e1.yrph */
  objet: string;
  taille: number;
}

export interface Manifeste {
  version: 1;
  /** le dossier Documents du téléphone d'origine, pour recoller les adresses */
  dossierOrigine: string;
  fichiers: FichierManifeste[];
  /** trop gros pour partir (plus de 10 Mo), gardés seulement sur le téléphone */
  tropGros: { chemin: string; taille: number }[];
  /**
   * Fichiers rangés HORS du dossier Documents mais cités par les données (par exemple une photo de cadre restée
   * dans le cache du sélecteur de photos). Ils reviennent dans Documents/fichiers_externes/, et leur ancienne
   * adresse est remplacée par la nouvelle dans les données.
   */
  externes?: { adresse: string; chemin: string }[];
}

export const DOSSIER_EXTERNES = 'fichiers_externes/';
const MEDIA = /file:\/\/[^"\\\s]+?\.(?:jpe?g|png|heic|heif|webp|gif|mp4|mov|m4v|pdf)(?=["\\\s]|$)/gi;

/** Les adresses de fichiers (photos, vidéos) citées dans les données, hors du dossier Documents de l'app */
export function adressesExternes(texte: string, dossierDocuments: string): string[] {
  const d = dossierDocuments.endsWith('/') ? dossierDocuments : `${dossierDocuments}/`;
  const vues = new Set<string>();
  for (const m of texte.matchAll(MEDIA)) {
    const a = m[0];
    if (a.startsWith(d) || /\/Data\/Application\/[0-9A-Fa-f-]{8,}\/Documents\//.test(a)) continue;
    vues.add(a);
  }
  return [...vues];
}

/** Le chemin, dans Documents, où revient un fichier externe */
export function cheminExterne(objet: string, adresse: string): string {
  const ext = (adresse.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
  return `${DOSSIER_EXTERNES}${objet.replace(/\.yrph$/, '')}.${ext}`;
}

/**
 * Ce fichier du dossier Documents est il une donnée de l'utilisateur à sauvegarder ?
 * Non pour : la base (déjà dans la sauvegarde, table par table), les sauvegardes elles mêmes, les copies de
 * sécurité, les diagnostics, les fichiers en cours d'écriture, les caches et les dossiers d'Expo.
 */
export function fichierASauvegarder(chemin: string): boolean {
  const c = chemin.replace(/^\/+/, '');
  if (!c || c.endsWith('/')) return false;
  const nom = c.split('/').pop() ?? '';
  if (nom.startsWith('.')) return false;
  if (/^(SQLite|yoroi_securite|ExponentExperienceData|\.expo-internal|RCTAsyncLocalStorage[^/]*|Cache|cache|tmp)\//.test(c)) return false;
  if (/^yoroi_(backup|copie_securite|copie_a_remettre|diagnostic_seances|copie_icloud|restauration_en_ligne|en_ligne)_?/.test(nom)) return false;
  if (/\.(tmp|db|db-wal|db-shm|db-journal|sqlite)$/i.test(nom)) return false;
  // caches recalculés par l'app (grands widgets iPad et Mac)
  if (/^yoroi_widgets_grands_v\d+\.json$/.test(nom)) return false;
  return true;
}

/** Chemin relatif d'une adresse du dossier Documents, ou null si elle est ailleurs */
export function cheminRelatif(adresse: string, dossierDocuments: string): string | null {
  const d = dossierDocuments.endsWith('/') ? dossierDocuments : `${dossierDocuments}/`;
  return adresse.startsWith(d) ? adresse.slice(d.length) : null;
}

const ANCIEN_CONTENEUR_IOS = /file:\/\/\/[^"\\\s]*?\/Data\/Application\/[0-9A-Fa-f-]{8,}\/Documents\//g;

/**
 * Recolle les adresses rangées dans les données (texte JSON de la sauvegarde) sur le dossier de ce téléphone.
 * 1. le dossier d'origine connu (celui de la sauvegarde) ;
 * 2. tout ancien dossier d'app iPhone (…/Data/Application/<identifiant>/Documents/), changé par une mise à jour.
 * Les deux fonctionnent aussi dans les textes JSON rangés dans les clés de l'app (les « / » n'y sont pas échappés).
 */
export function reecrireChemins(
  texte: string,
  dossierOrigine: string | null | undefined,
  dossierActuel: string,
  externes: readonly { adresse: string; chemin: string }[] = []
): string {
  const actuel = dossierActuel.endsWith('/') ? dossierActuel : `${dossierActuel}/`;
  let t = texte;
  for (const e of externes) {
    if (e && typeof e.adresse === 'string' && e.adresse.startsWith('file://') && typeof e.chemin === 'string' && !e.chemin.includes('..')) {
      t = t.split(e.adresse).join(`${actuel}${e.chemin}`);
    }
  }
  if (dossierOrigine) {
    const origine = dossierOrigine.endsWith('/') ? dossierOrigine : `${dossierOrigine}/`;
    if (origine !== actuel) t = t.split(origine).join(actuel);
  }
  if (/\/Data\/Application\//.test(actuel)) {
    t = t.replace(ANCIEN_CONTENEUR_IOS, (m) => (m === actuel ? m : actuel));
  }
  return t;
}

/** Les objets en ligne qu'aucune des sauvegardes gardées n'utilise plus */
export function objetsOrphelins(enLigne: readonly string[], manifestesGardes: readonly (readonly string[])[]): string[] {
  const utiles = new Set(manifestesGardes.flat());
  return enLigne.filter((n) => NOM_OBJET.test(n) && !utiles.has(n));
}

/** Clé du cache d'empreintes : un fichier qui n'a changé ni de taille ni de date n'est pas relu */
export function cleCache(chemin: string, taille: number, modifie: number | undefined): string {
  return `${chemin}|${taille}|${Math.round(modifie ?? 0)}`;
}
