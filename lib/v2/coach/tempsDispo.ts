/**
 * « Le temps que j'ai » (5 décembre 2026, assistant). Houari : un assistant qui fait gagner du temps. Au départ de la
 * séance du programme, tu choisis : complet, 45, 30 ou 20 minutes. La séance du jour est raccourcie pour CE jour
 * seulement : le programme enregistré ne change jamais (la fonction ne modifie rien, elle rend une copie).
 *
 * La règle, dans cet ordre, une série à la fois, jusqu'à ce que la séance tienne dans le temps :
 *  1. les exercices d'isolation descendent à 2 séries ;
 *  2. les gros mouvements (polyarticulaires) descendent à 3 séries ;
 *  3. les exercices d'isolation descendent à 1 série ;
 *  4. seulement alors, des exercices sont reportés : le cardio, puis les abdos, puis l'isolation, en partant de la fin ;
 *  5. les gros mouvements descendent à 2 séries ;
 *  6. en dernier, des gros mouvements sont reportés, en partant de la fin. Le premier exercice reste toujours.
 * Gros mouvement ou isolation : la même règle que l'ordre des exercices (niveauDe, lib/v2/programmes/ordre.ts).
 *
 * La durée : la même estimation que l'app (dureeEstimee de lib/v2/programmes/express.ts : 40 secondes d'effort par
 * série, ou le temps tenu, plus le repos prévu après chaque série), le cardio compté pour ses minutes, plus un
 * échauffement court de 3 minutes (au lieu de 5). Les repos ne sont pas raccourcis : ils protègent ta charge
 * (schoenfeld2016repos).
 *
 * Pourquoi c'est juste : plus de séries donne plus de muscle et de force, avec des gains qui ralentissent
 * (pelland2026) : les premières séries rapportent le plus, les dernières le moins. Garder les gros mouvements et
 * couper les séries en trop d'abord, c'est une règle de coach appuyée sur cette courbe, pas un protocole publié.
 * Code pur, testé sur les vrais programmes du catalogue dans __tests__/unit/assistantB.test.ts.
 */
import { niveauDe } from '@/lib/v2/programmes/ordre';
import type { ExoProgramme } from '@/lib/v2/programmes/types';

/** Les choix proposés, en minutes (en plus de « Complet ») */
export const DUREES_TEMPS = [45, 30, 20] as const;
/** L'échauffement court compté dans le temps, en minutes */
export const ECHAUFFEMENT_COURT_MIN = 3;
/** Effort moyen d'une série, en secondes (le même que express.ts) */
const EFFORT_SEC = 40;
/** Sources de la règle */
export const SOURCES_TEMPS = ['pelland2026', 'schoenfeld2016repos'] as const;

/** Durée d'un exercice en secondes : séries d'effort et repos, ou ses minutes de cardio */
export function secondesExo(e: ExoProgramme): number {
  if (typeof e.minutes === 'number' && e.minutes > 0) return e.minutes * 60;
  return e.series * ((e.secondes ? e.repsMax : EFFORT_SEC) + e.reposSec);
}

/** Durée estimée de la séance en minutes arrondies, sans échauffement (la même que dureeEstimee hors cardio) */
export function dureeSeanceMin(exos: readonly ExoProgramme[]): number {
  return Math.round(exos.reduce((t, e) => t + secondesExo(e), 0) / 60);
}

/** Les durées à proposer : seulement celles plus courtes que la séance complète */
export function tempsPossibles(exos: readonly ExoProgramme[]): number[] {
  const d = dureeSeanceMin(exos);
  return DUREES_TEMPS.filter((m) => m < d);
}

/** 0 gros mouvement, 1 isolation, 2 abdos et gainage, 3 cardio */
export function rangExo(e: ExoProgramme): 0 | 1 | 2 | 3 {
  if (typeof e.minutes === 'number' && e.minutes > 0) return 3;
  return niveauDe(e);
}

export type SeanceSelonTemps<E extends ExoProgramme> = {
  /** le temps choisi */
  minutes: number;
  exos: E[];
  /** exercices gardés avec moins de séries */
  reduits: { nom: string; avant: number; apres: number }[];
  /** exercices qui ne rentrent pas, à faire une autre fois */
  reportes: string[];
  /** durée estimée de la version courte, échauffement court compris */
  dureeMin: number;
  /** durée estimée de la séance complète, sans échauffement (comme ailleurs dans l'app) */
  dureeComplete: number;
  seriesAvant: number;
  seriesApres: number;
  /** la version courte tient dans le temps choisi */
  tient: boolean;
};

/** La séance du jour raccourcie pour tenir dans `minutes`. Ne modifie jamais `exos`. */
export function seanceSelonTemps<E extends ExoProgramme>(exos: readonly E[], minutes: number): SeanceSelonTemps<E> {
  const series = exos.map((e) => (typeof e.minutes === 'number' && e.minutes > 0 ? 1 : e.series));
  const garde = exos.map(() => true);
  const rang = exos.map((e, i) => (i === 0 ? 0 : rangExo(e)));
  const budget = Math.max(0, minutes - ECHAUFFEMENT_COURT_MIN) * 60;
  const total = () =>
    exos.reduce((t, e, i) => (garde[i] ? t + (rang[i] === 3 ? secondesExo(e) : secondesExo({ ...e, series: series[i] })) : t), 0);
  const tient = () => total() <= budget;

  // une série de moins : l'exercice qui en a le plus, à égalité le plus loin dans la séance (le premier en dernier)
  const enleverSerie = (filtre: (i: number) => boolean, plancher: number): boolean => {
    let choisi = -1;
    for (let i = exos.length - 1; i >= 0; i--) {
      if (!garde[i] || !filtre(i) || series[i] <= plancher) continue;
      if (choisi === -1 || series[i] > series[choisi]) choisi = i;
    }
    if (choisi === -1) return false;
    series[choisi] -= 1;
    return true;
  };
  // un exercice reporté : le dernier du rang demandé (jamais le premier exercice)
  const reporter = (r: number): boolean => {
    for (let i = exos.length - 1; i >= 1; i--) {
      if (garde[i] && rang[i] === r) {
        garde[i] = false;
        return true;
      }
    }
    return false;
  };
  const iso = (i: number) => rang[i] === 1 || rang[i] === 2;
  const poly = (i: number) => rang[i] === 0;
  const etapes: (() => boolean)[] = [
    () => enleverSerie(iso, 2),
    () => enleverSerie(poly, 3),
    () => enleverSerie(iso, 1),
    () => reporter(3),
    () => reporter(2),
    () => reporter(1),
    () => enleverSerie(poly, 2),
    () => reporter(0),
  ];
  while (!tient()) {
    if (!etapes.some((f) => f())) break;
  }

  const gardes: E[] = [];
  const reduits: SeanceSelonTemps<E>['reduits'] = [];
  const reportes: string[] = [];
  exos.forEach((e, i) => {
    if (!garde[i]) return void reportes.push(e.nom);
    const cardio = rang[i] === 3;
    if (!cardio && series[i] < e.series) reduits.push({ nom: e.nom, avant: e.series, apres: series[i] });
    // un superset garde son lien seulement si son partenaire suit toujours
    const lie = !!e.enchaine && i + 1 < exos.length && garde[i + 1];
    const { enchaine: _lien, ...reste } = e;
    gardes.push({ ...(reste as E), ...(cardio ? {} : { series: series[i] }), ...(lie ? { enchaine: true } : {}) });
  });
  if (gardes.length && gardes[gardes.length - 1].enchaine) {
    const { enchaine: _fin, ...dernier } = gardes[gardes.length - 1];
    gardes[gardes.length - 1] = dernier as E;
  }
  const seriesDe = (l: readonly ExoProgramme[]) => l.reduce((n, e) => n + (typeof e.minutes === 'number' && e.minutes > 0 ? 0 : e.series), 0);
  return {
    minutes,
    exos: gardes,
    reduits,
    reportes,
    dureeMin: Math.round(total() / 60) + ECHAUFFEMENT_COURT_MIN,
    dureeComplete: dureeSeanceMin(exos),
    seriesAvant: seriesDe(exos),
    seriesApres: seriesDe(gardes),
    tient: tient(),
  };
}

/** L'échauffement court : au plus 2 séries de montée en charge, la plus légère et la plus lourde */
export function monteeCourte<T>(series: readonly T[]): T[] {
  return series.length > 2 ? [series[0], series[series.length - 1]] : [...series];
}
