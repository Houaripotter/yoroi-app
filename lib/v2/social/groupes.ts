/**
 * Groupes, étapes 3 et 4 (8 décembre 2026) : les appels au serveur commun (Chat et YOROI).
 * Étape 4 (20261208170000_groupes_etape4.sql) : la discussion du groupe (conversation du Chat, non lus).
 * Fonctions de supabase/migrations/20261208160000_groupes_etape3.sql : groupe_creer, groupe_apercu, groupe_rejoindre,
 * mes_groupes, groupe_detail, groupe_membres_liste, groupe_quitter, groupe_retirer, groupe_nommer_admin,
 * groupe_modifier, groupe_nouveau_code, groupe_desactiver_code, groupe_supprimer.
 *
 * Règles :
 *  - un compte Chat (18 ans et plus) et ton profil YOROI sont obligatoires : le serveur répond chat_requis ou profil_requis ;
 *  - tant que la migration n'est pas passée, chaque appel lève « indisponible » : l'écran dit que les groupes arrivent bientôt ;
 *  - la photo est recompressée sur le téléphone (la position GPS part avec) puis rangée dans l'espace privé groupe_photos.
 */
import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system/legacy';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { depuisBase64 } from '@/lib/v2/sauvegarde/chiffrementEnLigne';
import { obtenirClient } from './supabase';
import { erreurGroupe } from './groupesLogique';
import type { DureeCode, ErreurGroupe, GenreGroupe, RoleGroupe } from './groupesLogique';

const APP = 'yoroi' as const;
const ESPACE = 'groupe_photos';

/** Émis quand un groupe est créé, rejoint, quitté, modifié ou supprimé */
export const GROUPES_CHANGED_EVENT = 'YOROI_GROUPES_CHANGED';

export interface GroupeResume {
  id: string;
  nom: string;
  photo_path: string | null;
  genre: GenreGroupe;
  acces: 'ouvert' | 'sur_demande';
  membres: number;
  role: RoleGroupe;
}

export interface ApercuGroupe {
  id: string;
  nom: string;
  description: string;
  genre: GenreGroupe;
  photo_path: string | null;
  membres: number;
  deja_membre: boolean;
}

export interface DetailGroupe {
  id: string;
  nom: string;
  description: string;
  genre: GenreGroupe;
  acces: 'ouvert' | 'sur_demande';
  photo_path: string | null;
  membres: number;
  role: RoleGroupe;
  createur: boolean;
  code: string | null;
  code_expire_le: string | null;
  /** étape 4 : la conversation du Chat du groupe (bouton « Discussion ») ; absente avant la migration */
  conversation_id?: string | null;
}

export interface MembreGroupe {
  id: string;
  pseudo: string;
  avatar: string;
  role: RoleGroupe;
  moi: boolean;
}

/** Erreur des groupes : message = le mot du serveur (voir ErreurGroupe) */
export class ErreurGroupes extends Error {
  constructor(public readonly mot: ErreurGroupe) {
    super(mot);
  }
}

function changer(): void {
  DeviceEventEmitter.emit(GROUPES_CHANGED_EVENT);
}

async function client() {
  const c = await obtenirClient();
  if (!c) throw new ErreurGroupes('non_connecte');
  return c;
}

async function appel<T>(nom: string, params: Record<string, unknown>): Promise<T> {
  const c = await client();
  let r: { data: unknown; error: unknown };
  try {
    r = await c.rpc(nom, params);
  } catch (e) {
    throw new ErreurGroupes(erreurGroupe(e));
  }
  if (r.error) {
    const mot = erreurGroupe(r.error);
    if (mot === 'inconnu') logger.warn(`[groupes] ${nom}`, (r.error as { message?: string }).message);
    throw new ErreurGroupes(mot);
  }
  return r.data as T;
}

/** Le mot d'erreur de n'importe quelle exception (pour les écrans) */
export function motErreur(e: unknown): ErreurGroupe {
  return e instanceof ErreurGroupes ? e.mot : erreurGroupe(e);
}

/** Réponse en { ok, erreur } du serveur : l'erreur devient une exception */
function verifierOk<T extends { ok?: boolean; erreur?: string }>(r: T | null): T {
  if (!r || r.ok === false) throw new ErreurGroupes(erreurGroupe({ message: r?.erreur ?? 'inconnu' }));
  return r;
}

export async function mesGroupes(): Promise<GroupeResume[]> {
  const r = await appel<GroupeResume[] | null>('mes_groupes', { p_app: APP });
  return r ?? [];
}

export async function creerGroupe(p: { nom: string; genre: GenreGroupe; description: string }): Promise<{ id: string; code: string; expire_le: string }> {
  const r = await appel<{ id: string; code: string; expire_le: string }>('groupe_creer', {
    p_app: APP,
    p_nom: p.nom,
    p_genre: p.genre,
    p_description: p.description,
    p_acces: 'ouvert',
  });
  changer();
  return r;
}

export async function apercuGroupe(code: string): Promise<ApercuGroupe> {
  return verifierOk(await appel<ApercuGroupe & { ok?: boolean; erreur?: string }>('groupe_apercu', { p_code: code, p_app: APP }));
}

export async function rejoindreGroupe(code: string): Promise<string> {
  const r = verifierOk(await appel<{ ok?: boolean; erreur?: string; id: string }>('groupe_rejoindre', { p_code: code, p_app: APP }));
  changer();
  return r.id;
}

export async function detailGroupe(id: string): Promise<DetailGroupe> {
  return appel<DetailGroupe>('groupe_detail', { p_groupe: id });
}

export async function membresGroupe(id: string): Promise<MembreGroupe[]> {
  return (await appel<MembreGroupe[] | null>('groupe_membres_liste', { p_groupe: id })) ?? [];
}

export async function quitterGroupe(id: string, successeur?: string | null): Promise<void> {
  await appel('groupe_quitter', { p_groupe: id, p_successeur: successeur ?? null });
  changer();
}

export async function retirerMembre(id: string, membre: string, interdire: boolean): Promise<void> {
  await appel('groupe_retirer', { p_groupe: id, p_membre: membre, p_interdire: interdire });
  changer();
}

export async function nommerAdmin(id: string, membre: string): Promise<void> {
  await appel('groupe_nommer_admin', { p_groupe: id, p_membre: membre });
  changer();
}

export async function modifierGroupe(id: string, p: { nom?: string; description?: string; photo_path?: string }): Promise<void> {
  await appel('groupe_modifier', { p_groupe: id, p_nom: p.nom ?? null, p_description: p.description ?? null, p_photo_path: p.photo_path ?? null });
  changer();
}

export async function nouveauCode(id: string, jours: DureeCode): Promise<{ code: string; expire_le: string }> {
  const r = await appel<{ code: string; expire_le: string }>('groupe_nouveau_code', { p_groupe: id, p_jours: jours });
  changer();
  return r;
}

export async function desactiverCode(id: string): Promise<void> {
  await appel('groupe_desactiver_code', { p_groupe: id });
  changer();
}

export async function supprimerGroupe(id: string, photo: string | null): Promise<void> {
  // la photo d'abord : après la suppression, plus personne n'a le droit de l'effacer
  if (photo) await retirerPhotoGroupe(photo).catch(() => undefined);
  await appel('groupe_supprimer', { p_groupe: id });
  changer();
}

/** Signaler un groupe : l'équipe YOROI le voit, le groupe n'est pas prévenu */
export async function signalerGroupe(id: string, raison: 'insulte' | 'contenu_choquant' | 'spam' | 'usurpation' | 'autre'): Promise<void> {
  await appel('report_content', { p_target_type: 'groupe', p_target_id: id, p_reason: raison, p_details: null });
}

// ---------------------------------------------------------------------------------------------
// La photo du groupe
// ---------------------------------------------------------------------------------------------

const cache = new Map<string, { url: string | null; fin: number }>();

/** L'adresse temporaire de la photo (1 h), ou null si elle n'est pas visible */
export async function urlPhotoGroupe(chemin: string | null | undefined): Promise<string | null> {
  if (!chemin) return null;
  const deja = cache.get(chemin);
  if (deja && deja.fin > Date.now()) return deja.url;
  try {
    const c = await client();
    const { data, error } = await c.storage.from(ESPACE).createSignedUrl(chemin, 3600);
    const url = error ? null : data?.signedUrl ?? null;
    cache.set(chemin, { url, fin: Date.now() + (url ? 50 : 5) * 60000 });
    return url;
  } catch {
    return null;
  }
}

/** Prépare puis envoie la photo choisie ; rend son chemin, à enregistrer avec modifierGroupe */
export async function envoyerPhotoGroupe(groupe: string, uri: string): Promise<string> {
  const c = await client();
  const M = await import('expo-image-manipulator');
  const r = await M.manipulateAsync(uri, [{ resize: { width: 640 } }], { compress: 0.8, format: M.SaveFormat.JPEG });
  const octets = depuisBase64(await FileSystem.readAsStringAsync(r.uri, { encoding: FileSystem.EncodingType.Base64 }));
  if (octets.byteLength > 5 * 1024 * 1024) throw new Error('photo_trop_lourde');
  const chemin = `${groupe}/${Crypto.randomUUID().toLowerCase()}.jpg`;
  const envoi = await c.storage.from(ESPACE).upload(chemin, octets, { contentType: 'image/jpeg', upsert: false });
  if (envoi.error) {
    logger.warn('[groupes] envoi de la photo', envoi.error.message);
    throw new Error('photo_absente');
  }
  return chemin;
}

export async function retirerPhotoGroupe(chemin: string): Promise<void> {
  const c = await client();
  cache.delete(chemin);
  const { error } = await c.storage.from(ESPACE).remove([chemin]);
  if (error) throw error;
}

// ---------------------------------------------------------------------------------------------
// Étape 4 : la discussion du groupe
// ---------------------------------------------------------------------------------------------

/** Les messages non lus de la discussion du groupe (0 si le Chat ne répond pas) */
export async function nonLusDiscussion(conversation: string | null | undefined): Promise<number> {
  if (!conversation) return 0;
  try {
    const { nonLusConversation } = await import('@/lib/messenger/api');
    return await nonLusConversation(conversation);
  } catch {
    return 0;
  }
}
