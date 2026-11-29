/**
 * Séance express (24 octobre 2026) : tu as 15, 20 ou 30 minutes, la séance du jour est raccourcie au lieu
 * d'être sautée. Les exercices gardent leur ordre (les gros mouvements sont en tête dans chaque programme),
 * chacun garde au moins 2 séries tant que le temps le permet, puis les séries reviennent du premier au
 * dernier. Ce qui ne rentre pas est reporté, et l'écran le dit : une séance raccourcie n'est pas présentée
 * comme une séance complète. Moins de séries reste utile, plus de séries reste mieux (Schoenfeld 2017).
 * Données pures, testées dans __tests__/unit/express.test.ts.
 */
import type { ExoProgramme } from './types';

export const DUREES_EXPRESS = [15, 20, 30] as const;

/** Effort moyen d'une série, en secondes (8 à 12 répétitions, environ 3 secondes chacune) */
const EFFORT_SEC = 40;
/** Repos plafonné en express : 2 minutes */
const REPOS_MAX_EXPRESS = 120;

/** Durée d'une série et de son repos, en secondes */
export function dureeSerie(e: ExoProgramme): number {
  const effort = e.secondes ? e.repsMax : EFFORT_SEC;
  return effort + Math.min(e.reposSec, REPOS_MAX_EXPRESS);
}

/** Durée estimée d'une liste d'exercices, en minutes arrondies */
export function dureeEstimee(exos: ExoProgramme[], express = false): number {
  const s = exos.reduce((t, e) => t + e.series * (e.secondes ? e.repsMax : EFFORT_SEC) + e.series * (express ? Math.min(e.reposSec, REPOS_MAX_EXPRESS) : e.reposSec), 0);
  return Math.round(s / 60);
}

export type Express<E extends ExoProgramme> = {
  exos: E[];
  /** exercices gardés avec moins de séries que prévu */
  reduits: string[];
  /** exercices qui ne rentrent pas, à faire une autre fois */
  reportes: string[];
};

/**
 * 30 novembre 2026 (coach) : en express, les exercices qui suivent le premier vont par deux en superset, quand ils
 * travaillent des muscles différents (pectoraux puis dos, biceps puis triceps). Une seule pause pour les deux :
 * plus de séries dans le même temps, pour le même résultat (iversen2021). Le premier exercice, le plus lourd,
 * reste seul. Rend pour chaque exercice l'index de son partenaire, ou -1.
 */
export function pairesSuperset(exos: ExoProgramme[]): number[] {
  const p = exos.map(() => -1);
  for (let i = 1; i + 1 < exos.length; i++) {
    const a = exos[i];
    const b = exos[i + 1];
    if (p[i] >= 0 || a.enchaine || b.enchaine || typeof a.minutes === 'number' || typeof b.minutes === 'number') continue;
    if (a.muscle === b.muscle) continue;
    p[i] = i + 1;
    p[i + 1] = i;
    i++;
  }
  return p;
}

export function seanceExpress<E extends ExoProgramme>(exos: E[], minutes: number, supersets = false): Express<E> {
  if (supersets) return expressEnSupersets(exos, minutes);
  // 3 minutes d'échauffement compris dans le temps
  let reste = Math.max(0, minutes * 60 - 180);
  const series = exos.map(() => 0);
  // 1. deux séries par exercice, dans l'ordre, tant que ça rentre
  for (let i = 0; i < exos.length; i++) {
    const base = Math.min(2, exos[i].series);
    const cout = base * dureeSerie(exos[i]);
    if (cout > reste) break;
    series[i] = base;
    reste -= cout;
  }
  // 2. les séries reviennent du premier au dernier exercice gardé
  let ajoute = true;
  while (ajoute) {
    ajoute = false;
    for (let i = 0; i < exos.length; i++) {
      if (series[i] === 0 || series[i] >= exos[i].series) continue;
      const cout = dureeSerie(exos[i]);
      if (cout > reste) continue;
      series[i] += 1;
      reste -= cout;
      ajoute = true;
    }
  }
  const garde: E[] = [];
  const reduits: string[] = [];
  const reportes: string[] = [];
  exos.forEach((e, i) => {
    if (series[i] === 0) return reportes.push(e.nom);
    if (series[i] < e.series) reduits.push(e.nom);
    garde.push({ ...e, series: series[i], reposSec: Math.min(e.reposSec, REPOS_MAX_EXPRESS) });
  });
  return { exos: garde, reduits, reportes };
}

/** La séance express avec les supersets de pairesSuperset : une série d'une paire coûte les deux efforts et une pause */
function expressEnSupersets<E extends ExoProgramme>(exos: E[], minutes: number): Express<E> {
  const p = pairesSuperset(exos);
  // les unités : un exercice seul, ou une paire (le premier des deux porte la paire)
  const unites: number[][] = [];
  exos.forEach((_, i) => {
    if (p[i] === -1) unites.push([i]);
    else if (p[i] > i) unites.push([i, p[i]]);
  });
  const effort = (e: ExoProgramme) => (e.secondes ? e.repsMax : EFFORT_SEC);
  const cout = (u: number[]) => u.reduce((t, i) => t + effort(exos[i]), 0) + Math.min(...u.map((i) => Math.min(exos[i].reposSec, REPOS_MAX_EXPRESS)));
  const maxSeries = (u: number[]) => Math.min(...u.map((i) => exos[i].series));
  let reste = Math.max(0, minutes * 60 - 180);
  const series = unites.map(() => 0);
  for (let k = 0; k < unites.length; k++) {
    const base = Math.min(2, maxSeries(unites[k]));
    if (base * cout(unites[k]) > reste) break;
    series[k] = base;
    reste -= base * cout(unites[k]);
  }
  let ajoute = true;
  while (ajoute) {
    ajoute = false;
    for (let k = 0; k < unites.length; k++) {
      if (series[k] === 0 || series[k] >= maxSeries(unites[k]) || cout(unites[k]) > reste) continue;
      series[k] += 1;
      reste -= cout(unites[k]);
      ajoute = true;
    }
  }
  const garde: E[] = [];
  const reduits: string[] = [];
  const reportes: string[] = [];
  unites.forEach((u, k) => {
    u.forEach((i, rang) => {
      const e = exos[i];
      if (series[k] === 0) return void reportes.push(e.nom);
      if (series[k] < e.series) reduits.push(e.nom);
      const { enchaine: _e, ...base } = e;
      const x = { ...base, series: series[k], reposSec: Math.min(e.reposSec, REPOS_MAX_EXPRESS) } as E;
      garde.push(u.length === 2 && rang === 0 ? ({ ...x, enchaine: true } as E) : x);
    });
  });
  return { exos: garde, reduits, reportes };
}
