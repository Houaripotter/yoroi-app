/**
 * 6 décembre 2026 (Houari : « une photo de profil que mes amis voient ») : ta photo dans l'espace privé
 * avatar_photos ({toi}/avatar.jpg), lisible seulement par ceux qui peuvent te voir (même règle que les photos du fil).
 * Le profil la désigne par sa clé d'avatar « p_<ton id sans tirets>_<version> » : partout où un avatar s'affiche,
 * la photo apparaît pour tes amis, et l'avatar sticker pour les autres (supabase/migrations/20261206120000_photo_profil.sql).
 */
import * as FileSystem from 'expo-file-system/legacy';
import { logger } from '@/lib/security/logger';
import { depuisBase64 } from '@/lib/v2/sauvegarde/chiffrementEnLigne';
import { idConnecte, obtenirClient } from './supabase';

const ESPACE = 'avatar_photos';
const MOTIF = /^[pi]_([0-9a-f]{32})(?:_(\d{1,5}))?$/;
/** 6 décembre 2026 (compte commun) : « i_<ton id> » veut dire « ma photo d'INRO » (public.photo_inro) */
const MOTIF_INRO = /^i_([0-9a-f]{32})$/;

/** La clé « ma photo d'INRO » */
export function clePhotoInro(uid: string): string {
  return `i_${uid.replace(/-/g, '').toLowerCase()}`;
}

/** La clé désigne-t-elle la photo d'INRO ? */
export function estClePhotoInro(cle: string | null | undefined): boolean {
  return !!cle && MOTIF_INRO.test(cle);
}

/** Ton pseudo et ta photo d'INRO (compte commun), pour préremplir ton profil YOROI ; null sans profil INRO */
export async function lireProfilInro(): Promise<{ pseudo: string; photo: string | null } | null> {
  try {
    const c = await obtenirClient();
    if (!c) return null;
    const { data, error } = await c.rpc('mon_profil_inro');
    if (error || !data) return null;
    const d = data as { pseudo?: string | null; photo?: string | null };
    return d.pseudo ? { pseudo: d.pseudo, photo: d.photo ?? null } : null;
  } catch {
    return null;
  }
}

export function estClePhoto(cle: string | null | undefined): boolean {
  return !!cle && MOTIF.test(cle);
}

/** l'id (avec ses tirets) du propriétaire de la photo, lu dans la clé */
export function idDeClePhoto(cle: string): string | null {
  const m = MOTIF.exec(cle);
  if (!m) return null;
  const h = m[1];
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** la clé à enregistrer : la version change à chaque nouvelle photo (les téléphones de tes amis la rechargent) */
export function clePhoto(uid: string, version: number): string {
  return `p_${uid.replace(/-/g, '').toLowerCase()}_${Math.max(1, Math.floor(version)) % 100000}`;
}

const cache = new Map<string, { url: string | null; fin: number }>();

/** 8 décembre 2026 : à la déconnexion, les adresses de photos déjà lues sont oubliées */
export function viderCachePhotos(): void {
  cache.clear();
}

/** l'adresse temporaire de la photo (1 h), ou null si tu n'as pas le droit de la voir */
export async function urlPhotoProfil(cle: string): Promise<string | null> {
  const deja = cache.get(cle);
  if (deja && deja.fin > Date.now()) return deja.url;
  const id = idDeClePhoto(cle);
  if (!id) return null;
  try {
    const c = await obtenirClient();
    if (!c) return null;
    let url: string | null;
    if (estClePhotoInro(cle)) {
      // ta photo d'INRO, donnée seulement à qui a le droit de te voir
      const { data, error } = await c.rpc('photo_inro', { p_id: id });
      url = error || typeof data !== 'string' ? null : data;
    } else {
      const { data, error } = await c.storage.from(ESPACE).createSignedUrl(`${id}/avatar.jpg`, 3600);
      url = error ? null : data?.signedUrl ?? null;
    }
    // un refus est retenu 10 minutes, une adresse 50 minutes
    cache.set(cle, { url, fin: Date.now() + (url ? 50 : 10) * 60000 });
    return url;
  } catch {
    return null;
  }
}

/**
 * Prépare la photo choisie : 512 px de large, JPEG 0,8, sans les données EXIF. Toute photo passe (HEIC, PNG,
 * capture, panorama) : elle est toujours réécrite en JPEG. 6 décembre 2026 : plus de recadrage calculé à la main
 * (il échouait quand la taille annoncée ne correspondait pas à l'image) ; le rond de l'avatar fait le reste.
 */
export async function preparerPhotoProfil(uri: string, largeur?: number): Promise<string> {
  const M = await import('expo-image-manipulator');
  const actions = !largeur || largeur > 512 ? [{ resize: { width: 512 } }] : [];
  const r = await M.manipulateAsync(uri, actions, { compress: 0.8, format: M.SaveFormat.JPEG });
  return r.uri;
}

/** Envoie la photo (déjà préparée) et renvoie la nouvelle clé d'avatar à enregistrer dans le profil */
export async function envoyerPhotoProfil(uriPreparee: string): Promise<string> {
  const c = await obtenirClient();
  const uid = await idConnecte();
  if (!c || !uid) throw new Error('non_connecte');
  const octets = depuisBase64(await FileSystem.readAsStringAsync(uriPreparee, { encoding: FileSystem.EncodingType.Base64 }));
  if (octets.byteLength > 5 * 1024 * 1024) throw new Error('photo_trop_lourde');
  const envoi = await c.storage.from(ESPACE).upload(`${uid}/avatar.jpg`, octets, { contentType: 'image/jpeg', upsert: true });
  if (envoi.error) {
    logger.warn('[photo profil] envoi', envoi.error.message);
    throw new Error(`photo_absente: ${envoi.error.message}`);
  }
  const cle = clePhoto(uid, Date.now() % 100000);
  cache.delete(cle);
  return cle;
}

/** Retire ta photo du serveur (le profil repasse à un avatar sticker, enregistré par l'appelant) */
export async function retirerPhotoProfil(): Promise<void> {
  const c = await obtenirClient();
  const uid = await idConnecte();
  if (!c || !uid) return;
  // 6 décembre 2026 (audit) : une erreur remonte, pour que l'écran dise que la photo est encore sur le serveur
  const { error } = await c.storage.from(ESPACE).remove([`${uid}/avatar.jpg`]);
  if (error) throw error;
}
