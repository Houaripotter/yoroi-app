/**
 * onboarding-neuf/planCalcul.ts : le calcul du plan montre sur le paywall, sans aucun ecran (testable).
 * Meme calcul que l'ecran « Ton plan » de l'onboarding (lib/v2/pesee/estimation.ts, lib/v2/accueil/lignePaliers.ts).
 */

import { estimerArrivee, fourchetteDates, sansDateTexte } from '@/lib/v2/pesee/estimation';
import { etatsLignePaliers } from '@/lib/v2/accueil/lignePaliers';
import type { Sens } from '@/lib/v2/onboarding/objectifs';
import { traduire } from '@/lib/i18n/tr';

export type EntreePlan = {
  start: number | null;
  target: number | null;
  sessions: number | null;
  heightCm?: number | null;
  sens: Sens;
};

export type PlanVue = {
  start: number;
  target: number;
  /** la fin de la courbe : le cap, ou le cap propose si le tien est trop loin */
  versChemin: number;
  /** « du 25 janv. au 14 mars », seulement si l'estimation donne des dates */
  arrivee: string | null;
  /** le libelle de la fin de la courbe (les dates) */
  fin: string | null;
  paliers: number[];
  sessions: number | null;
};

/** Le plan de l'onboarding (meme calcul que Resultat.tsx), ou null s'il n'y a pas de plan a montrer */
export function planDuPaywall(p: EntreePlan, today?: string): PlanVue | null {
  const { start, target } = p;
  if (start == null || target == null) return null;
  if (p.sens === 'stable' || p.sens === 'aucun') return null;
  const e = estimerArrivee({ start, target, sessions: p.sessions, heightCm: p.heightCm ?? null, recompo: p.sens === 'recompo' && target < start, today });
  // la meme regle que arriveeVue (onboarding/Cap.tsx) : la courbe va vers le cap, ou vers le cap propose si le tien est trop loin
  const sans = e.kind === 'ok' || e.kind === 'deja' ? null : e;
  const s = sans ? sansDateTexte(sans, target) : null;
  const versChemin = e.kind === 'ok' ? target : s ? s.cap ?? start : target;
  const fin = e.kind === 'ok' ? fourchetteDates(e.earliest, e.latest, today) : s && sans?.capRange ? fourchetteDates(sans.capRange.earliest, sans.capRange.latest, today) : null;
  if (Math.abs(versChemin - start) < 1) return null;
  const arrivee = e.kind === 'ok' ? fourchetteDates(e.earliest, e.latest, today).replace(/(\d) /g, '$1 ') : null;
  return {
    start,
    target,
    versChemin,
    arrivee,
    fin,
    paliers: etatsLignePaliers(start, versChemin, start, 0, false).paliers.slice(0, 3).map((x) => x.kg),
    sessions: p.sessions != null && p.sessions > 0 ? p.sessions : null,
  };
}

/** Ce que fait YOROI pour toi, et ce qui manque sans lui : des phrases, jamais des chiffres */
export function listesComparaison(): { avec: string[]; sans: string[] } {
  return {
    avec: [traduire('Des paliers à franchir'), traduire('Ton suivi, jour après jour'), traduire('Des rappels pour t’y tenir'), traduire('Ton plan ajusté à tes pesées')],
    sans: [traduire('Seul face au chiffre'), traduire('Sans repères entre deux pesées'), traduire('Rien pour te relancer'), traduire('Un plan qui ne bouge pas')],
  };
}

