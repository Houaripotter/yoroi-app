/**
 * lib/messenger/medias.ts : photos, fichiers et messages vocaux
 *
 * Le fichier part dans l'espace de stockage privé « messenger », rangé dans le
 * dossier de la conversation : seuls ses membres peuvent le lire (règles de la
 * base, migration 20261113170000). Le message porte seulement le chemin.
 * Pour l'afficher, on demande un lien signé valable une heure.
 */
import * as FileSystem from 'expo-file-system/legacy';
import { File } from 'expo-file-system';
import { SaveFormat, manipulateAsync } from 'expo-image-manipulator';
import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import * as ExpoCrypto from 'expo-crypto';
import { sb } from './client';
import { captureException } from '@/utils/sentry';
import { envoyer } from './api';
import * as Chiffre from './chiffrement/messagerie';
import { deB64, versB64 } from './chiffrement/noyau';
import type { TypeMessage } from './types';

const BUCKET = 'messenger';
const MAX = 10 * 1024 * 1024;

/** Décode du base64 en octets, sans dépendre de atob */
function octets(b64: string): Uint8Array {
  const t = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const s = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const n = Math.floor((s.length * 3) / 4);
  const out = new Uint8Array(n);
  let j = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = t.indexOf(s[i]), b = t.indexOf(s[i + 1]), c = t.indexOf(s[i + 2] ?? 'A'), d = t.indexOf(s[i + 3] ?? 'A');
    const v = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
    if (j < n) out[j++] = (v >> 16) & 255;
    if (j < n && i + 2 < s.length) out[j++] = (v >> 8) & 255;
    if (j < n && i + 3 < s.length) out[j++] = v & 255;
  }
  return out.slice(0, j);
}

/**
 * 14 novembre 2026 (Houari) : une photo est réduite sur le téléphone avant de partir.
 * Plus rapide à envoyer, plus rapide à afficher. Si la réduction échoue, on envoie l'originale.
 */
async function alleger(uri: string, largeur: number, qualite: number): Promise<string> {
  try {
    const r = await manipulateAsync(uri, [{ resize: { width: largeur } }], { compress: qualite, format: SaveFormat.JPEG });
    return r.uri;
  } catch {
    return uri;
  }
}

/** 16 novembre 2026 : une photo qui fait partie d'un diaporama (plusieurs photos envoyées d'un coup) */
export type Album = { id: string; n: number; total: number };
export type Media = {
  chemin: string; nom: string; mime: string; taille: number; duree?: number; l?: number; h?: number; album?: Album;
  /** 17 novembre 2026 : fichier fermé sur le téléphone. La clé ne voyage que dans le message chiffré. */
  cle?: string; nonce?: string;
};

/** Envoie un fichier du téléphone dans la conversation, puis le message qui le montre */
export async function envoyerMedia(conv: string, type: Extract<TypeMessage, 'photo' | 'fichier' | 'vocal'>, uri: string, mime: string, nom: string, extra: Partial<Media> = {}): Promise<void> {
  if (type === 'photo') {
    uri = await alleger(uri, 1600, 0.75);
    mime = 'image/jpeg';
    nom = nom.replace(/\.[a-z0-9]+$/i, '') + '.jpg';
  }
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) throw new Error('fichier_introuvable');
  if ('size' in info && info.size && info.size > MAX) throw new Error('fichier_trop_gros');
  // 14 novembre 2026 : lecture directe des octets par le téléphone (le base64 en JS prenait 40 secondes)
  let data: Uint8Array;
  try {
    data = await new File(uri).bytes();
  } catch {
    data = octets(await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 }));
  }
  // 17 novembre 2026 : conversation chiffrée, le fichier part fermé, sans nom ni type visibles
  if (await Chiffre.convChiffree(conv)) {
    const cle = ExpoCrypto.getRandomBytes(32);
    const nonce = ExpoCrypto.getRandomBytes(24);
    const ferme = xchacha20poly1305(cle, nonce).encrypt(data);
    const hasard = Array.from(ExpoCrypto.getRandomBytes(16), (x) => x.toString(16).padStart(2, '0')).join('');
    const chemin = `${conv}/${hasard}.bin`;
    const { error } = await sb().storage.from(BUCKET).upload(chemin, ferme, { contentType: 'application/octet-stream', upsert: false });
    if (error) throw error;
    const donnees: Media = { chemin, nom: nom.slice(0, 80), mime, taille: data.byteLength, ...extra, cle: versB64(cle), nonce: versB64(nonce) };
    cle.fill(0);
    await envoyer(conv, type, '', donnees as unknown as Record<string, unknown>);
    return;
  }
  const ext = (nom.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
  const chemin = `${conv}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb().storage.from(BUCKET).upload(chemin, data, { contentType: mime, upsert: false });
  if (error) throw error;
  const donnees: Media = { chemin, nom: nom.slice(0, 80), mime, taille: data.byteLength, ...extra };
  await envoyer(conv, type, '', donnees as unknown as Record<string, unknown>);
}

const liens: Record<string, { url: string; jusqua: number }> = {};

/** Un lien de lecture, valable une heure, gardé en mémoire 50 minutes */
export async function lienMedia(chemin: string): Promise<string | null> {
  const c = liens[chemin];
  if (c && c.jusqua > Date.now()) return c.url;
  const { data, error } = await sb().storage.from(BUCKET).createSignedUrl(chemin, 3600);
  if (error || !data?.signedUrl) return null;
  liens[chemin] = { url: data.signedUrl, jusqua: Date.now() + 50 * 60 * 1000 };
  return data.signedUrl;
}

/**
 * 17 novembre 2026 : un fichier fermé. On le télécharge, on l'ouvre sur le téléphone,
 * et on le garde dans le cache de l'app (privé à YOROI) pour ne pas le retélécharger.
 */
const DOSSIER_OUVERTS = `${FileSystem.cacheDirectory ?? ''}inro_chat_medias/`;
const enCours: Record<string, Promise<string | null>> = {};
export function lienMediaOuvert(m: Media): Promise<string | null> {
  if (!m.cle || !m.nonce) return lienMedia(m.chemin);
  const ext = m.mime.startsWith('image/') ? 'jpg' : m.mime.includes('pdf') ? 'pdf' : m.mime.startsWith('audio/') ? 'm4a' : 'bin';
  const nom = m.chemin.split('/').pop()?.replace(/\.bin$/, '') ?? 'x';
  const dest = `${DOSSIER_OUVERTS}${nom}.${ext}`;
  if (dest in enCours) return enCours[dest];
  enCours[dest] = (async () => {
    try {
      if ((await FileSystem.getInfoAsync(dest)).exists) return dest;
      const url = await lienMedia(m.chemin);
      if (!url) return null;
      await FileSystem.makeDirectoryAsync(DOSSIER_OUVERTS, { intermediates: true }).catch(() => undefined);
      const tmp = `${DOSSIER_OUVERTS}${nom}.tmp`;
      await FileSystem.downloadAsync(url, tmp);
      const ferme = await new File(tmp).bytes();
      const clair = xchacha20poly1305(deB64(m.cle!), deB64(m.nonce!)).decrypt(ferme);
      new File(dest).write(clair);
      await FileSystem.deleteAsync(tmp, { idempotent: true });
      return dest;
    } catch {
      delete enCours[dest];
      return null;
    }
  })();
  return enCours[dest];
}

/** Relecture du 17 novembre 2026 : les fichiers ouverts ne restent pas plus longtemps que les messages (7 jours au plus) */
export async function purgerMediasOuverts(ageMs = 7 * 24 * 3600 * 1000): Promise<void> {
  try {
    const noms = await FileSystem.readDirectoryAsync(DOSSIER_OUVERTS);
    const limite = Date.now() - ageMs;
    for (const n of noms) {
      const info = await FileSystem.getInfoAsync(DOSSIER_OUVERTS + n);
      const quand = info.exists && 'modificationTime' in info && info.modificationTime ? info.modificationTime * 1000 : 0;
      if (quand < limite) await FileSystem.deleteAsync(DOSSIER_OUVERTS + n, { idempotent: true });
    }
  } catch { /* pas encore de dossier : rien à faire */ }
}

/** Supprimer le compte : les fichiers ouverts sur ce téléphone partent aussi */
export async function effacerMediasOuverts(): Promise<void> {
  await FileSystem.deleteAsync(DOSSIER_OUVERTS, { idempotent: true }).catch(() => undefined);
}

export function lireMedia(donnees: Record<string, unknown> | undefined): Media | null {
  const d = donnees as Partial<Media> | undefined;
  if (!d || typeof d.chemin !== 'string') return null;
  const al = d.album as Partial<Album> | undefined;
  const album = al && typeof al.id === 'string' && typeof al.n === 'number' && typeof al.total === 'number' ? { id: al.id, n: al.n, total: al.total } : undefined;
  const cle = typeof d.cle === 'string' && typeof d.nonce === 'string' ? { cle: d.cle, nonce: d.nonce } : {};
  return { chemin: d.chemin, nom: String(d.nom ?? ''), mime: String(d.mime ?? ''), taille: Number(d.taille ?? 0), duree: d.duree, l: d.l, h: d.h, album, ...cle };
}

/**
 * 14 novembre 2026 : photo de profil de la messagerie. Elle part dans l'espace
 * public « avatars », dans le dossier de la personne (migration 20261114100000),
 * et le profil garde son adresse complète.
 */
export async function envoyerPhotoProfil(uri: string, _mime = 'image/jpeg'): Promise<string> {
  const { data: u } = await sb().auth.getUser();
  const id = u.user?.id;
  if (!id) throw new Error('non_connecte');
  // 18 novembre 2026 (Houari) : toutes les photos, quel que soit leur format (HEIC de l'iPhone, PNG,
  // WebP, captures, photos géantes) sont redessinées en JPEG de 512 points sur le téléphone avant de partir.
  // Si la première conversion échoue, on réessaie plus petit ; l'original n'est jamais envoyé tel quel.
  let jpeg: string | null = null;
  for (const [largeur, qualite] of [[512, 0.85], [400, 0.7], [256, 0.6]] as const) {
    try {
      const r = await manipulateAsync(uri, [{ resize: { width: largeur } }], { compress: qualite, format: SaveFormat.JPEG });
      jpeg = r.uri;
      break;
    } catch (e) { captureException(e); }
  }
  if (!jpeg) throw new Error('photo_illisible');
  let data: Uint8Array;
  try {
    data = await new File(jpeg).bytes();
  } catch {
    data = octets(await FileSystem.readAsStringAsync(jpeg, { encoding: FileSystem.EncodingType.Base64 }));
  }
  if (data.length > 5 * 1024 * 1024) throw new Error('photo_trop_lourde');
  const chemin = `${id}/${Date.now()}.jpg`;
  // 4 décembre 2026 : upsert retiré (Sentry INRO-14). Le nom du fichier est unique (date), il n'y a rien à écraser,
  // et un upsert demande en plus le droit de lire dans Storage.
  const { error } = await sb().storage.from('avatars').upload(chemin, data, { contentType: 'image/jpeg', upsert: false });
  if (error) { captureException(new Error(`photo_profil_envoi : ${error.message}`)); throw error; }
  return sb().storage.from('avatars').getPublicUrl(chemin).data.publicUrl;
}
