/**
 * lib/messenger/transcription.ts : écrire en texte un message vocal (18 novembre 2026, Houari)
 *
 * Sur iPhone, la transcription se fait SUR LE TÉLÉPHONE (reconnaissance vocale d'Apple, sans envoyer
 * le son à un serveur), pour que rien d'un message de soignant ne sorte de l'appareil.
 * Si le téléphone ne sait pas le faire hors ligne dans cette langue, on le dit plutôt que d'envoyer le son ailleurs.
 * Le texte obtenu reste sur ce téléphone (mémoire de l'app), il n'est jamais renvoyé.
 */
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { getLocales } from 'expo-localization';
import { lienMediaOuvert, type Media } from './medias';

/* eslint-disable @typescript-eslint/no-require-imports */
type Module = {
  requestSpeechRecognizerPermissionsAsync(): Promise<{ granted: boolean }>;
  supportsOnDeviceRecognition(): boolean;
  start(o: Record<string, unknown>): void;
  abort(): void;
  addListener(e: string, f: (x: { results?: { transcript: string }[]; isFinal?: boolean; error?: string; message?: string }) => void): { remove(): void };
};
const SR = (): Module | null => {
  try { return (require('expo-speech-recognition') as { ExpoSpeechRecognitionModule: Module }).ExpoSpeechRecognitionModule; } catch { return null; }
};

export const transcriptionPossible = () => Platform.OS === 'ios' && !!SR();

const deja = new Map<string, string>();
let occupe = false;

export async function transcrire(media: Media): Promise<string> {
  const cle = media.chemin;
  const vu = deja.get(cle);
  if (vu !== undefined) return vu;
  const sr = SR();
  if (!sr || Platform.OS !== 'ios') throw new Error('transcription_impossible');
  if (occupe) throw new Error('transcription_occupee');
  const perm = await sr.requestSpeechRecognizerPermissionsAsync();
  if (!perm.granted) throw new Error('transcription_refusee');
  if (!sr.supportsOnDeviceRecognition()) throw new Error('transcription_hors_ligne_impossible');
  let uri = await lienMediaOuvert(media);
  if (!uri) throw new Error('transcription_impossible');
  // Un message vocal ordinaire est en ligne : on le copie d'abord sur le téléphone
  if (/^https?:/i.test(uri)) {
    const dest = `${FileSystem.cacheDirectory}vocal_${Date.now()}.m4a`;
    uri = (await FileSystem.downloadAsync(uri, dest)).uri;
  }
  const langue = getLocales()[0]?.languageTag ?? 'fr-FR';
  occupe = true;
  try {
    const texte = await new Promise<string>((resolve, reject) => {
      let dernier = '';
      const subs = [
        sr.addListener('result', (e) => { dernier = e.results?.[0]?.transcript ?? dernier; }),
        sr.addListener('error', (e) => { fin(); reject(new Error(e.error === 'no-speech' ? 'transcription_vide' : 'transcription_impossible')); }),
        sr.addListener('end', () => { fin(); resolve(dernier.trim()); }),
      ];
      const minuteur = setTimeout(() => { try { sr.abort(); } catch { /* rien */ } }, 120000);
      function fin() { clearTimeout(minuteur); subs.forEach((x) => x.remove()); }
      sr.start({ lang: langue, interimResults: false, requiresOnDeviceRecognition: true, addsPunctuation: true, audioSource: { uri } });
    });
    deja.set(cle, texte);
    return texte;
  } finally { occupe = false; }
}

export function raisonTranscription(e: unknown): string {
  const m = (e as Error)?.message ?? '';
  if (m === 'transcription_refusee') return 'Autorise la reconnaissance vocale dans les réglages pour transcrire les messages vocaux.';
  if (m === 'transcription_hors_ligne_impossible') return 'Ton iPhone ne sait pas transcrire sans internet dans cette langue. Pour protéger les messages, YOROI n’envoie jamais le son ailleurs.';
  if (m === 'transcription_vide') return 'Aucune parole reconnue dans ce message.';
  if (m === 'transcription_occupee') return 'Une transcription est déjà en cours.';
  return 'La transcription n’a pas marché.';
}
