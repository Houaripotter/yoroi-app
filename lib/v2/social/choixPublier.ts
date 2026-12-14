/**
 * 14 décembre 2026 (Houari a validé) : onglet Amis, un seul bouton « Publier » qui demande « Story ou Publication ? ».
 * Fonctions pures (testées) : où mène chaque choix.
 *  - Story : l'écran Story (24 heures). Sans les stories sur le serveur, la publication normale, avec un mot.
 *  - Publication : l'écran Publier (texte, photo).
 *  - Ma séance : l'écran Partager de ta dernière séance (ses cartes, puis Publier, Story ou ailleurs).
 */
export type ChoixPublier = 'story' | 'publication';

export const ROUTE_STORY = '/story';
export const ROUTE_PUBLIER = '/publier';
/** sans id : partage-seance ouvre ta dernière séance */
export const ROUTE_MA_SEANCE = '/partage-seance';

/** La route du choix. storiesDisponibles : false quand le serveur n'a pas les stories (null : pas encore su) */
export function routeDuChoix(choix: ChoixPublier, storiesDisponibles: boolean | null | undefined): { route: string; repli: boolean } {
  if (choix === 'story') {
    if (storiesDisponibles === false) return { route: ROUTE_PUBLIER, repli: true };
    return { route: ROUTE_STORY, repli: false };
  }
  return { route: ROUTE_PUBLIER, repli: false };
}
