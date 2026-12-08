/**
 * 8 décembre 2026 (Houari : « quand je mets Passer, il faut que la page reparte directement à l'exercice que je suis
 * en train de faire ») : en liste, quand le repos se termine (Passer, fin du temps, repos annulé), la page revient
 * sur la carte de l'exercice en cours, posée en haut de l'écran sous l'en-tête. Si la carte est déjà bien visible,
 * la page ne bouge pas. Données pures, testées dans __tests__/unit/retourExoEnCours.test.ts.
 * Utilisé par app/seance/muscu.tsx (mêmes mesures que lib/v2/seances/defilementExo.ts : onLayout des cartes).
 */
import { MARGE_HAUT } from './defilementExo';

type SerieMin = { type?: string; done?: boolean };
type ExoMin = { id: string; cardio?: unknown; sets: readonly SerieMin[] };

/** un exercice de musculation dont toutes les séries de travail sont faites */
export function exoFini(e: ExoMin): boolean {
  return !e.cardio && e.sets.some((s) => s.type !== 'warmup') && e.sets.every((s) => s.type === 'warmup' || s.done);
}

/**
 * La carte « EN COURS » de la liste : l'exercice ouvert s'il n'est pas fini (en superset, c'est déjà l'exercice
 * suivant du groupe, lib/v2/seances/superset.ts), sinon le premier exercice pas fini. Null : tout est fait.
 */
export function exerciceEnCoursListe(exercises: readonly ExoMin[], currentId: string | null | undefined): string | null {
  const ouvert = exercises.find((e) => e.id === currentId) ?? exercises[0];
  if (ouvert && !exoFini(ouvert)) return ouvert.id;
  return exercises.find((e) => !exoFini(e))?.id ?? null;
}

export type MesuresRetour = {
  /** position actuelle du défilement */
  scrollY: number;
  /** hauteur visible de la liste */
  vueH: number;
  /** hauteur cachée en bas par la barre fixe */
  basMasque: number;
  /** haut de la carte, dans le contenu de la liste */
  carteY: number;
  /** hauteur de la carte */
  carteH: number;
  /** hauteur totale du contenu (pour ne jamais viser plus bas que le bout de la liste), si connue */
  contenuH?: number;
};

/** part de l'écran que le début de la carte doit occuper pour être « bien visible » */
const PART_VISIBLE = 0.6;

/** La position où défiler pour poser la carte en haut, ou null quand elle est déjà bien visible */
export function cibleRetourExo(m: MesuresRetour, marge = MARGE_HAUT): number | null {
  const visible = Math.max(0, m.vueH - m.basMasque);
  if (visible <= 0 || m.carteH <= 0) return null;
  const haut = m.carteY - marge;
  // bien visible : le haut de la carte n'est pas coupé, et son début (ou toute la carte si elle est petite) tient
  const debut = Math.min(m.carteH, visible * PART_VISIBLE);
  if (haut >= m.scrollY - 1 && m.carteY + debut <= m.scrollY + visible) return null;
  let cible = Math.max(0, haut);
  if (typeof m.contenuH === 'number' && m.contenuH > 0) cible = Math.min(cible, Math.max(0, m.contenuH - m.vueH));
  cible = Math.round(cible);
  return Math.abs(cible - m.scrollY) < 2 ? null : cible;
}

/** le repos vient il de se terminer (il était lancé, il ne l'est plus) */
export function reposVientDeFinir(avant: boolean, maintenant: boolean): boolean {
  return avant && !maintenant;
}
