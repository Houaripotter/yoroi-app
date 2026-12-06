/**
 * lib/messenger/favoris.ts : messages mis en favori (18 novembre 2026, Houari)
 *
 * Comme les messages étoilés de WhatsApp et les Messages enregistrés de Telegram.
 * Rangés seulement sur ce téléphone (rien ne part sur le serveur), par compte.
 * Une copie du texte est gardée : le favori reste lisible même quand le message a disparu de la conversation.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sb } from './client';
import type { Message } from './types';

export type Favori = { id: string; conv: string; auteur: string | null; type: Message['type']; corps: string; cree_le: string; garde_le: string };

const MAX = 500;
async function cle(): Promise<string | null> {
  const { data } = await sb().auth.getSession();
  const id = data.session?.user.id;
  return id ? `inro_chat_favoris_${id}` : null;
}

export async function lireFavoris(): Promise<Favori[]> {
  const k = await cle();
  if (!k) return [];
  try { return JSON.parse((await AsyncStorage.getItem(k)) ?? '[]') as Favori[]; } catch { return []; }
}

async function ecrire(l: Favori[]): Promise<void> {
  const k = await cle();
  if (k) await AsyncStorage.setItem(k, JSON.stringify(l.slice(0, MAX)));
}

export async function estFavori(id: string): Promise<boolean> {
  return (await lireFavoris()).some((f) => f.id === id);
}

export async function basculerFavori(m: Message): Promise<boolean> {
  const l = await lireFavoris();
  if (l.some((f) => f.id === m.id)) { await ecrire(l.filter((f) => f.id !== m.id)); return false; }
  await ecrire([{ id: m.id, conv: m.conversation_id, auteur: m.auteur, type: m.type, corps: m.corps, cree_le: m.cree_le, garde_le: new Date().toISOString() }, ...l]);
  return true;
}

export async function retirerFavori(id: string): Promise<void> {
  await ecrire((await lireFavoris()).filter((f) => f.id !== id));
}

/* ------------------------------------------------------------------ brouillons */
// Le texte pas encore envoyé reste dans la conversation quand on la quitte (sur ce téléphone seulement)
const cleBrouillon = (conv: string) => `inro_chat_brouillon_${conv}`;
export async function lireBrouillon(conv: string): Promise<string> {
  try { return (await AsyncStorage.getItem(cleBrouillon(conv))) ?? ''; } catch { return ''; }
}
export async function garderBrouillon(conv: string, texte: string): Promise<void> {
  try {
    if (texte.trim()) await AsyncStorage.setItem(cleBrouillon(conv), texte.slice(0, 2000));
    else await AsyncStorage.removeItem(cleBrouillon(conv));
  } catch { /* rien */ }
}
