/**
 * La vidéo Gym visual d'un exercice (1er décembre 2026, Houari : « j'ai tellement envie d'utiliser mon app avec les
 * exercices déjà mis dedans »). Même recherche que les anciennes animations : nom sans prise, même mouvement.
 * Ordre : la vidéo rangée dans l'app, sinon la copie gardée sur le téléphone, sinon l'adresse en ligne.
 */
import { resoudreDemo } from './demos';
import { idVideoDeCle, videoLocale } from './videosArt';
import { urlVideo, videoGardee } from './videosEnLigne';

export type SourceVideo = number | { uri: string };

/** L'identifiant Gym visual de l'exercice, ou null */
export function idVideoExo(nom: string | null | undefined): string | null {
  if (!nom) return null;
  return resoudreDemo(nom, idVideoDeCle);
}

/** De quoi lire la vidéo de l'exercice tout de suite, ou null */
export function videoExoDe(nom: string | null | undefined): SourceVideo | null {
  const id = idVideoExo(nom);
  if (!id) return null;
  const locale = videoLocale(id);
  if (locale != null) return locale;
  const gardee = videoGardee(id);
  if (gardee) return { uri: gardee };
  const url = urlVideo(id);
  return url ? { uri: url } : null;
}
