/**
 * lib/messenger/programmes.ts : messages programmés pour plus tard (18 novembre 2026, Houari)
 *
 * Conversation ordinaire : le serveur l'envoie à l'heure, même téléphone éteint (table messages_programmes).
 * Conversation chiffrée de bout en bout : le serveur ne doit jamais voir le texte, donc le message attend
 * sur ce téléphone et part à l'heure si YOROI est ouverte, sinon dès la prochaine ouverture.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sb } from './client';
import * as Chiffre from './chiffrement/messagerie';

export type Programme = { id: string; conv: string; corps: string; donnees: Record<string, unknown>; envoyer_le: string; local: boolean };

async function moi(): Promise<string | null> {
  const { data } = await sb().auth.getSession();
  return data.session?.user.id ?? null;
}
const cle = (id: string) => `inro_chat_programmes_${id}`;
async function locaux(): Promise<Programme[]> {
  const id = await moi();
  if (!id) return [];
  try { return JSON.parse((await AsyncStorage.getItem(cle(id))) ?? '[]') as Programme[]; } catch { return []; }
}
async function ecrireLocaux(l: Programme[]): Promise<void> {
  const id = await moi();
  if (id) await AsyncStorage.setItem(cle(id), JSON.stringify(l.slice(0, 50)));
}

// Relecture du 18 novembre 2026 : une seule écriture à la fois, sinon un message programmé pendant
// un envoi pouvait être écrasé, ou un message annulé revenir
let verrou: Promise<unknown> = Promise.resolve();
function enFile<T>(f: () => Promise<T>): Promise<T> {
  const r = verrou.then(f, f);
  verrou = r.catch(() => undefined);
  return r;
}

export async function programmer(conv: string, corps: string, donnees: Record<string, unknown>, quand: Date): Promise<boolean> {
  const id = await moi();
  if (!id) throw new Error('non_connecte');
  if (await Chiffre.convChiffree(conv)) {
    await enFile(async () => {
      const l = await locaux();
      if (l.length >= 50) throw new Error('trop_de_programmes');
      l.push({ id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, conv, corps, donnees, envoyer_le: quand.toISOString(), local: true });
      await ecrireLocaux(l);
    });
    return true;
  }
  const { error } = await sb().from('messages_programmes').insert({ conversation_id: conv, auteur: id, corps, donnees, envoyer_le: quand.toISOString() });
  if (error) throw error;
  return false;
}

export async function programmesDe(conv: string): Promise<Programme[]> {
  const l = (await locaux()).filter((p) => p.conv === conv);
  try {
    const { data } = await sb().from('messages_programmes').select('id, conversation_id, corps, donnees, envoyer_le').eq('conversation_id', conv).order('envoyer_le');
    for (const r of (data as { id: string; conversation_id: string; corps: string; donnees: Record<string, unknown>; envoyer_le: string }[] | null) ?? []) {
      l.push({ id: r.id, conv: r.conversation_id, corps: r.corps, donnees: r.donnees, envoyer_le: r.envoyer_le, local: false });
    }
  } catch { /* hors ligne : les locaux suffisent */ }
  return l.sort((a, b) => a.envoyer_le.localeCompare(b.envoyer_le));
}

export async function annulerProgramme(p: Programme): Promise<void> {
  if (p.local) { await enFile(async () => { await ecrireLocaux((await locaux()).filter((x) => x.id !== p.id)); }); return; }
  const { error } = await sb().from('messages_programmes').delete().eq('id', p.id);
  if (error) throw error;
}

/** Envoie les messages chiffrés programmés dont l'heure est passée (appelé régulièrement quand YOROI est ouverte) */
let enCours = false;
export async function envoyerLocauxDus(envoyer: (conv: string, corps: string, donnees: Record<string, unknown>) => Promise<unknown>): Promise<void> {
  if (enCours) return;
  enCours = true;
  try {
    const dus = (await locaux()).filter((p) => Date.parse(p.envoyer_le) <= Date.now());
    for (const p of dus) {
      // Annulé entre temps ? On relit avant chaque envoi
      if (!(await locaux()).some((x) => x.id === p.id)) continue;
      try { await envoyer(p.conv, p.corps, { ...p.donnees, programme: true }); } catch { continue; }
      await enFile(async () => { await ecrireLocaux((await locaux()).filter((x) => x.id !== p.id)); });
    }
  } finally { enCours = false; }
}
