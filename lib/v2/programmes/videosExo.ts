/**
 * La vidéo Gym visual d'un exercice (1er décembre 2026, Houari : « j'ai tellement envie d'utiliser mon app avec les
 * exercices déjà mis dedans »). Même recherche que les anciennes animations : nom sans prise, même mouvement.
 * Les vidéos sont dans l'app (assets/exercices/videos), elles marchent hors ligne.
 */
import { resoudreDemo } from './demos';
import { videoDeCle } from './videosArt';

/** La vidéo de l'exercice (module require), ou null */
export function videoExoDe(nom: string | null | undefined): number | null {
  if (!nom) return null;
  return resoudreDemo(nom, videoDeCle);
}
