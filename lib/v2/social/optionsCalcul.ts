/**
 * 8 décembre 2026 (Houari : « les mêmes fonctions qu'INRO, chacune avec son style ») : la feuille « Plus d'options »
 * d'une publication, d'un commentaire ou d'un profil. Calculs purs, sans React : quelles lignes montrer,
 * quelles raisons proposer. Testés dans __tests__/unit/optionsSociales.test.ts.
 *
 * Tout passe par des fonctions qui existent déjà sur le serveur :
 *  - signaler : report_content (cibles post, comment, profile) ;
 *  - masquer : hide_post ;
 *  - ne plus suivre : unfollow_user ;
 *  - bloquer : block_user ;
 *  - supprimer : delete_post, delete_comment.
 * 8 décembre 2026 (stories) : report_content accepte la cible « story » (migration du 8 décembre). Une story se
 * signale toute seule : le profil de son auteur n'est plus visé.
 */
import type { RaisonSignalement } from './compte';

export type GenreOptions = 'publication' | 'commentaire' | 'profil' | 'story';

export interface CibleOptions {
  genre: GenreOptions;
  /** l'identifiant du contenu (publication, commentaire) ou du profil */
  id: string;
  auteurId: string;
  pseudo: string;
  /** c'est à moi (ma publication, mon commentaire, mon profil) */
  aMoi?: boolean;
  /** je peux le supprimer sans en être l'auteur (un commentaire sous ma publication) */
  peutSupprimer?: boolean;
  /** je suis cette personne (abonnement) sans être son ami : « Ne plus suivre » */
  suivi?: boolean;
}

export type ActionOptions = 'signaler' | 'masquer' | 'ne_plus_suivre' | 'bloquer' | 'supprimer';

/** Les lignes de la feuille, dans l'ordre. Le sien : seulement Supprimer (pas de signalement de soi). */
export function actionsOptions(c: CibleOptions): ActionOptions[] {
  if (c.aMoi) return c.genre === 'profil' ? [] : ['supprimer'];
  const l: ActionOptions[] = ['signaler'];
  if (c.genre === 'publication') l.push('masquer');
  if (c.suivi) l.push('ne_plus_suivre');
  // un commentaire d'un autre sous ma publication : je peux aussi l'enlever
  if (c.peutSupprimer && c.genre === 'commentaire') l.push('supprimer');
  l.push('bloquer');
  return l;
}

/** Le type de cible attendu par report_content */
export function typeSignalement(g: GenreOptions): 'post' | 'comment' | 'profile' | 'story' {
  return g === 'publication' ? 'post' : g === 'commentaire' ? 'comment' : g === 'story' ? 'story' : 'profile';
}

/** Ce qu'on envoie à report_content : la cible et son identifiant */
export function cibleSignalement(c: Pick<CibleOptions, 'genre' | 'id' | 'auteurId'>): { type: 'post' | 'comment' | 'profile' | 'story'; id: string; details?: string } {
  return { type: typeSignalement(c.genre), id: c.id };
}

/**
 * Les raisons simples, une seule touche suffit. Les clés sont celles acceptées par le serveur (reports.reason).
 * Un profil peut aussi se faire passer pour quelqu'un ou sembler trop jeune.
 */
export function raisonsOptions(g: GenreOptions): RaisonSignalement[] {
  const base: RaisonSignalement[] = ['insulte', 'contenu_choquant', 'triche', 'spam'];
  if (g === 'profil') base.push('usurpation', 'mineur');
  base.push('autre');
  return base;
}
