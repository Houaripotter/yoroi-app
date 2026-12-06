/**
 * lib/messenger/sons.ts : les sons de la messagerie (sons originaux, validés le 11 novembre 2026)
 *
 * Jamais les sons de l'ancienne messagerie de Microsoft : ceux-ci ont été
 * faits pour YOROI. Ils respectent le bouton silencieux de l'iPhone et se
 * mélangent à la musique des autres apps. Coupables dans le profil.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const FICHIERS = {
  wizz: require('@/assets/messenger/snd/wizz.mp3'),
  message: require('@/assets/messenger/snd/message.mp3'),
  connexion: require('@/assets/messenger/snd/connexion.mp3'),
  envoi: require('@/assets/messenger/snd/envoi.mp3'),
  alerte: require('@/assets/messenger/snd/alerte.mp3'),
  invitation: require('@/assets/messenger/snd/invitation.mp3'),
  // 15 novembre 2026 : la phrase du clin d'œil « Gros fatigué » (voix créée par Houari sur ElevenLabs)
  grosfatigue: require('@/assets/messenger/snd/grosfatigue.mp3'),
  toctoc: require('@/assets/messenger/snd/toctoc.mp3'),
} as const;

export type Son = keyof typeof FICHIERS;

const CLE = 'messenger_sons_actifs';
let actifs = true;
let pret = false;
const lecteurs: Partial<Record<Son, AudioPlayer>> = {};

async function preparer() {
  if (pret) return;
  pret = true;
  try {
    actifs = (await AsyncStorage.getItem(CLE)) !== 'non';
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
  } catch {}
}

export async function jouer(son: Son): Promise<void> {
  await preparer();
  if (!actifs) return;
  try {
    let p = lecteurs[son];
    if (!p) {
      p = createAudioPlayer(FICHIERS[son]);
      lecteurs[son] = p;
    }
    p.volume = 0.8;
    await p.seekTo(0);
    p.play();
  } catch {}
}

export async function sonsActifs(): Promise<boolean> {
  await preparer();
  return actifs;
}

export async function reglerSons(oui: boolean): Promise<void> {
  actifs = oui;
  try { await AsyncStorage.setItem(CLE, oui ? 'oui' : 'non'); } catch {}
}

/* ------------------------------------------------------------------ un son par contact (16 novembre 2026, maquette v9) */

/** Les sons qu'on peut donner à un contact, avec leur nom affiché */
export const SONS_CONTACT: { son: Son; nom: string }[] = [
  { son: 'message', nom: 'Classique' },
  { son: 'invitation', nom: 'Invitation' },
  { son: 'connexion', nom: 'Connexion' },
  { son: 'toctoc', nom: 'Toc toc' },
  { son: 'envoi', nom: 'Envoi' },
];

const CLE_CONTACTS = 'messenger_sons_contacts';
let parContact: Record<string, Son> | null = null;

async function lireSonsContacts(): Promise<Record<string, Son>> {
  if (parContact) return parContact;
  try { parContact = JSON.parse((await AsyncStorage.getItem(CLE_CONTACTS)) ?? '{}') as Record<string, Son>; }
  catch { parContact = {}; }
  return parContact;
}

/** Le son choisi pour un contact (« message » par défaut) */
export async function sonDe(contact: string): Promise<Son> {
  const l = await lireSonsContacts();
  const s = l[contact];
  return s && s in FICHIERS ? s : 'message';
}

export async function choisirSonContact(contact: string, son: Son): Promise<void> {
  const l = { ...(await lireSonsContacts()) };
  if (son === 'message') delete l[contact]; else l[contact] = son;
  parContact = l;
  try { await AsyncStorage.setItem(CLE_CONTACTS, JSON.stringify(l)); } catch { /* sans gravité */ }
}

