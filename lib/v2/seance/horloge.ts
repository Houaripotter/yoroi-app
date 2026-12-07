/**
 * Le temps pendant la séance (7 décembre 2026, Houari, d'après Hevy) :
 *  1. le chronomètre d'une série tenue (gainage, chaise, suspension...) : 3 secondes de décompte, puis il compte ;
 *     un bip quand la durée visée est atteinte, s'il y en a une ; à l'arrêt, la durée remplit la série ;
 *  2. l'« Horloge » libre de la séance : un minuteur (moins ou plus 15 s) et un chronomètre.
 * Tout est compté à partir d'horodatages : juste à la seconde près, même après un passage en arrière plan.
 * Le minuteur de repos de la séance (RestBar.tsx, restEndsAt) est à part et n'est jamais touché ici.
 * Le moteur de app/timer.tsx n'est pas repris : il est fait pour des suites de phases (rounds, Tabata), avec
 * notifications et Live Activity ; ici, deux compteurs simples suffisent.
 * Fonctions pures testées dans __tests__/unit/horloge.test.ts.
 */

import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { nomBibliotheque } from '@/lib/v2/seance/rechercheExo';

// ─── Chronomètre d'une série tenue ───

/**
 * La série se note en durée : l'objectif du programme est en secondes, ou l'exercice de la bibliothèque se compte
 * en temps (gainage, chaise, suspension, tenue...). Les machines de cardio ont leur propre chrono : jamais ici.
 */
export function serieEnDuree(nom: string, cible?: { secondes?: boolean } | null): boolean {
  if (cible?.secondes) return true;
  const n = nomBibliotheque(nom) || nom;
  const e = EXERCISE_LIBRARY.find((x) => x.name === n || x.name === nom);
  return !!e && e.unit === 'time' && e.category !== 'cardio';
}

export const DECOMPTE_SEC = 3;
/** au delà, la saisie n'a plus de sens (une heure) */
export const DUREE_SERIE_MAX = 3600;

export type PhaseChrono = { phase: 'decompte'; reste: number } | { phase: 'tenue'; ecoule: number };

/** Où en est le chronomètre lancé à `departMs` : 3, 2, 1, puis les secondes tenues */
export function phaseChronoSerie(departMs: number, maintenant: number, decompte = DECOMPTE_SEC): PhaseChrono {
  const ms = Math.max(0, maintenant - departMs);
  const dec = decompte * 1000;
  if (ms < dec) return { phase: 'decompte', reste: Math.max(1, Math.ceil((dec - ms) / 1000)) };
  return { phase: 'tenue', ecoule: Math.floor((ms - dec) / 1000) };
}

/**
 * La durée visée pour la série : le bas de l'objectif du programme (« tenir 30 à 45 s » : 30), sinon la durée
 * prévue dans la série (ta dernière fois). Rien de connu : pas de bip de fin.
 */
export function dureeCibleSerie(o: { cible?: { secondes?: boolean; repsMin?: number } | null; prevu?: number | null }): number | null {
  if (o.cible?.secondes && typeof o.cible.repsMin === 'number' && o.cible.repsMin > 0) return Math.round(o.cible.repsMin);
  if (typeof o.prevu === 'number' && o.prevu > 0) return Math.round(o.prevu);
  return null;
}

/** Vrai au moment précis où la durée visée est atteinte (une seule fois) */
export function cibleAtteinte(avant: number, apres: number, cible: number | null): boolean {
  return cible !== null && cible > 0 && avant < cible && apres >= cible;
}

/** La durée écrite dans la série à l'arrêt : en secondes entières, au moins 1 */
export function dureeNotee(ecouleSec: number): number {
  if (!Number.isFinite(ecouleSec)) return 1;
  return Math.min(DUREE_SERIE_MAX, Math.max(1, Math.round(ecouleSec)));
}

// ─── Minuteur libre ───

export const MINUTEUR_MAX = 99 * 60;
export const MINUTEUR_PAS = 15;

/**
 * finA : l'heure de fin quand il tourne ; resteSec : le temps restant quand il est arrêté.
 * regleSec (7 décembre 2026, relecture) : la dernière durée réglée, gardée à part. Après la sonnerie, le minuteur
 * revient sur elle, et « Lancer » repart dessus (avant, il restait à 0 et Lancer ne faisait plus rien).
 */
export type Minuteur = { finA: number | null; resteSec: number; regleSec?: number };

export const MINUTEUR_DEPART: Minuteur = { finA: null, resteSec: 60 };

/** La durée réglée gardée telle quelle (absente si rien n'a encore été réglé) */
const avecRegle = (regleSec: number | undefined) => (typeof regleSec === 'number' && regleSec > 0 ? { regleSec } : {});

export function minuteurReste(m: Minuteur, maintenant: number): number {
  if (m.finA === null) return Math.max(0, m.resteSec);
  return Math.max(0, Math.ceil((m.finA - maintenant) / 1000));
}

export function minuteurTourne(m: Minuteur, maintenant: number): boolean {
  return m.finA !== null && m.finA > maintenant;
}

/** Lance (ou reprend) ; à zéro, repart sur la dernière durée réglée s'il y en a une */
export function minuteurLancer(m: Minuteur, maintenant: number): Minuteur {
  let r = minuteurReste(m, maintenant);
  if (r <= 0) {
    if (!(typeof m.regleSec === 'number' && m.regleSec > 0)) return m;
    r = m.regleSec;
  }
  // au premier lancement, la durée affichée devient la durée réglée ; une reprise après pause la garde
  return { finA: maintenant + r * 1000, resteSec: r, ...avecRegle(m.regleSec ?? r) };
}

export function minuteurPause(m: Minuteur, maintenant: number): Minuteur {
  return { finA: null, resteSec: minuteurReste(m, maintenant), ...avecRegle(m.regleSec) };
}

/** À la sonnerie : arrêté, de retour sur la dernière durée réglée (la minute de départ si rien n'a été réglé) */
export function minuteurFini(m: Minuteur): Minuteur {
  const r = typeof m.regleSec === 'number' && m.regleSec > 0 ? m.regleSec : MINUTEUR_DEPART.resteSec;
  return { finA: null, resteSec: r, regleSec: r };
}

/**
 * Moins ou plus 15 s, en marche comme à l'arrêt, sans passer sous zéro. À l'arrêt, la nouvelle durée devient la
 * durée réglée ; en marche, la durée réglée ne change pas (on ajuste ce tour seulement).
 */
export function minuteurAjuster(m: Minuteur, deltaSec: number, maintenant: number): Minuteur {
  const r = Math.min(MINUTEUR_MAX, Math.max(0, minuteurReste(m, maintenant) + deltaSec));
  if (m.finA === null) return { finA: null, resteSec: r, ...avecRegle(r > 0 ? r : m.regleSec) };
  if (r === 0) return { finA: null, resteSec: 0, ...avecRegle(m.regleSec) };
  return { finA: maintenant + r * 1000, resteSec: r, ...avecRegle(m.regleSec) };
}

// ─── Chronomètre libre ───

/** departA : l'heure de départ quand il tourne ; cumulMs : le temps déjà compté avant la dernière pause */
export type Chronometre = { departA: number | null; cumulMs: number };

export const CHRONO_ZERO: Chronometre = { departA: null, cumulMs: 0 };

export function chronoEcoule(c: Chronometre, maintenant: number): number {
  const ms = c.cumulMs + (c.departA === null ? 0 : Math.max(0, maintenant - c.departA));
  return Math.floor(ms / 1000);
}

export function chronoLancer(c: Chronometre, maintenant: number): Chronometre {
  return c.departA === null ? { departA: maintenant, cumulMs: c.cumulMs } : c;
}

export function chronoPause(c: Chronometre, maintenant: number): Chronometre {
  return c.departA === null ? c : { departA: null, cumulMs: c.cumulMs + Math.max(0, maintenant - c.departA) };
}

/** « 0:45 », « 12:05 », « 1:02:03 » */
export function fmtHorloge(sec: number): string {
  const v = Math.max(0, Math.floor(sec));
  const h = Math.floor(v / 3600);
  const m = Math.floor((v % 3600) / 60);
  const s = String(v % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
