/**
 * 8 décembre 2026 (Houari : « une story comme dans Insta », sur le modèle d'INRO) : les appels au serveur.
 * Fonctions de la migration supabase/migrations/20261208130000_stories_yoroi.sql :
 *  yoroi_publier_story, yoroi_stories_amis, yoroi_marquer_story_vue, yoroi_qui_a_vu_story, yoroi_supprimer_story.
 *
 * Règles, les mêmes que le fil :
 *  - la photo est recompressée sur le téléphone (preparerPhoto, ce qui retire la position GPS),
 *    envoyée dans l'espace privé post_photos, dans le dossier de l'auteur ;
 *  - le texte et la photo passent par le filtre « moderer » avant de publier ;
 *  - tant que la migration n'est pas passée, StoriesAbsentes est levée : l'app se replie sur la publication normale.
 */
import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system/legacy';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { depuisBase64 } from '@/lib/v2/sauvegarde/chiffrementEnLigne';
import { codeErreur } from './compte';
import { idConnecte, obtenirClient } from './supabase';
import { estFonctionAbsente } from './storiesCalcul';
import type { Story } from './storiesCalcul';

export type { Story, GroupeStories } from './storiesCalcul';

/** Émis quand une story est publiée ou supprimée (le même événement que le fil, règle du projet) */
export const STORIES_EVENT = 'YOROI_FIL_CHANGED';
/** Charge utile de l'événement, pour que le fil ne se relise pas pour rien */
export const STORIES_CHARGE = { type: 'stories' } as const;

const ESPACE_PHOTOS = 'post_photos';
export const LONGUEUR_STORY = 200;

/** Erreur lisible : le mot du serveur dans message */
export class ErreurStory extends Error {}

/** Vrai si l'erreur dit que les stories ne sont pas encore sur le serveur */
export function storiesAbsentes(e: unknown): boolean {
  return e instanceof ErreurStory && e.message === 'stories_absentes';
}

/** Vrai si l'événement du fil vient des stories */
export function estEvenementStories(ev: unknown): boolean {
  return !!ev && typeof ev === 'object' && (ev as { type?: string }).type === 'stories';
}

function changer(): void {
  DeviceEventEmitter.emit(STORIES_EVENT, STORIES_CHARGE);
}

async function client() {
  const c = await obtenirClient();
  if (!c) throw new ErreurStory('indisponible');
  return c;
}

async function rpc<T>(nom: string, params?: Record<string, unknown>): Promise<T> {
  const c = await client();
  const { data, error } = await c.rpc(nom, params ?? {});
  if (error) {
    if (estFonctionAbsente(error)) throw new ErreurStory('stories_absentes');
    throw new ErreurStory(codeErreur(error));
  }
  return data as T;
}

/** Les stories en ligne de mes amis, des gens que je suis, et les miennes */
export async function lireStories(): Promise<Story[]> {
  const r = await rpc<Story[] | null>('yoroi_stories_amis');
  return r ?? [];
}

/** Le filtre du serveur (fonction Edge « moderer »), comme pour une publication */
async function verifier(id: string, texte: string, photo: string | null): Promise<void> {
  const c = await client();
  const { data, error } = await c.functions.invoke('moderer', { body: { type: 'publication', id, texte, photo } });
  if (error) {
    logger.warn('[stories] filtre indisponible', error.message);
    throw new ErreurStory('moderation_requise');
  }
  const r = data as { ok?: boolean; raison?: string } | null;
  if (!r?.ok) throw new ErreurStory(r?.raison === 'filtre_indisponible' ? 'filtre_indisponible' : 'contenu_refuse');
}

/** Publier une story : un petit texte et/ou une photo (déjà préparée par preparerPhoto) */
export async function publierStory(p: { texte?: string; photoUri?: string | null; fond?: string }): Promise<string> {
  const c = await client();
  const uid = await idConnecte();
  if (!uid) throw new ErreurStory('non_connecte');
  const id = Crypto.randomUUID();
  const texte = (p.texte ?? '').trim().slice(0, LONGUEUR_STORY);
  let chemin: string | null = null;
  if (!texte && !p.photoUri) throw new ErreurStory('donnees_invalides');

  if (p.photoUri) {
    chemin = `${uid}/${id}.jpg`;
    const octets = depuisBase64(await FileSystem.readAsStringAsync(p.photoUri, { encoding: FileSystem.EncodingType.Base64 }));
    if (octets.byteLength > 2 * 1024 * 1024) throw new ErreurStory('photo_trop_lourde');
    const envoi = await c.storage.from(ESPACE_PHOTOS).upload(chemin, octets, { contentType: 'image/jpeg', upsert: false });
    if (envoi.error) {
      logger.warn('[stories] envoi de la photo', envoi.error.message);
      throw new ErreurStory('photo_absente');
    }
  }

  try {
    await verifier(id, texte, chemin);
    await rpc<string>('yoroi_publier_story', { p_id: id, p_body: texte || null, p_photo_path: chemin, p_fond: p.fond ?? 'yoroi' });
  } catch (e) {
    // refusée : la photo envoyée ne reste pas sur le serveur
    if (chemin) await c.storage.from(ESPACE_PHOTOS).remove([chemin]).catch(() => {});
    throw e;
  }
  changer();
  return id;
}

/** J'ai vu cette story (sans effet sur les miennes) */
export async function marquerStoryVue(id: string): Promise<void> {
  await rpc<null>('yoroi_marquer_story_vue', { p_story: id });
}

export interface VuPar {
  id: string;
  pseudo: string;
  avatar_key: string;
  seen_at: string;
}

/** Qui a vu ma story (seulement l'auteur peut le lire) */
export async function quiAVuStory(id: string): Promise<VuPar[]> {
  const r = await rpc<VuPar[] | null>('yoroi_qui_a_vu_story', { p_story: id });
  return r ?? [];
}

/** Supprimer ma story et sa photo */
export async function supprimerStory(s: Pick<Story, 'id' | 'photo_path'>): Promise<void> {
  const c = await client();
  await rpc<null>('yoroi_supprimer_story', { p_story: s.id });
  if (s.photo_path) await c.storage.from(ESPACE_PHOTOS).remove([s.photo_path]).catch(() => {});
  changer();
}
