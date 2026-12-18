/**
 * Le genre des vidéos d'exercices (18 décembre 2026, Houari : « les vidéos femme, tu les montres aux femmes »).
 * Profil femme : la version femme de la vidéo quand elle existe (EXO_FEMME, videosArt.ts). Genre inconnu, autre ou
 * « je préfère ne pas le dire » : la vidéo homme, par défaut. Lu une fois au lancement dans les réglages (gender),
 * puis relu à chaque YOROI_PROFILE_CHANGED (émis par saveUserSettings quand le genre change).
 */
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';

export type GenreVideos = 'homme' | 'femme';

let genre: GenreVideos = 'homme';
let demarre = false;

/** Le genre des vidéos à montrer, homme par défaut */
export function genreVideos(): GenreVideos {
  return genre;
}

/** Le genre des vidéos d'après les réglages : femme seulement si le profil est femme, sans « autre » déclaré */
export function genreVideosDe(s: { gender?: string | null; genreDeclare?: string | null } | null | undefined): GenreVideos {
  return s?.gender === 'female' && s?.genreDeclare !== 'autre' ? 'femme' : 'homme';
}

/** Pour les tests, ou quand le genre vient d'être choisi */
export function definirGenreVideos(g: GenreVideos): void {
  genre = g;
}

async function charger(): Promise<void> {
  try {
    const { getUserSettings } = require('@/lib/storage') as typeof import('@/lib/storage');
    genre = genreVideosDe(await getUserSettings());
  } catch (e) {
    logger.warn('Genre des vidéos non lu', e);
  }
}

/** Au lancement de l'app : lit le genre, puis le relit quand le profil change */
export function demarrerGenreVideos(): void {
  if (demarre) return;
  demarre = true;
  void charger();
  DeviceEventEmitter.addListener('YOROI_PROFILE_CHANGED', () => void charger());
}
