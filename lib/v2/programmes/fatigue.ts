/**
 * 29 novembre 2026 (audit du coach) : la semaine légère déclenchée par tes performances, pas seulement par le calendrier.
 *
 * Une baisse de performance qui dure malgré l'entraînement est le premier signe d'une fatigue qui s'accumule
 * (meeusen2013). On regarde tes exercices des six dernières semaines : si sur plusieurs exercices tes deux
 * dernières séances sont nettement sous ton meilleur niveau récent, YOROI te propose de lever le pied.
 *
 * Le niveau d'une séance est estimé à partir de la meilleure série (charge et répétitions, formule d'Epley).
 * C'est une estimation pour comparer tes séances entre elles, pas un vrai maximum.
 */
import { seancesDeLExo } from './progression';

type Seances = Parameters<typeof seancesDeLExo>[0];

/** fenêtre regardée */
export const JOURS_FENETRE = 42;
/** sous ce rapport au meilleur niveau récent, la séance compte comme en baisse */
export const SEUIL_BAISSE = 0.95;

/** estimation du niveau d'une série, comparable entre séances (reps 1 à 12 seulement) */
export function niveauSerie(weight: number, reps: number): number {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r < 1 || r > 12) return 0;
  return w * (1 + r / 30);
}

function jourIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** les exercices dont les deux dernières séances sont sous 95 % du meilleur niveau des séances d'avant */
export function exercicesEnBaisse(trainings: Seances, aujourdhui = new Date()): { suivis: number; enBaisse: string[] } {
  const debut = new Date(aujourdhui);
  debut.setDate(debut.getDate() - JOURS_FENETRE);
  const depuis = jourIso(debut);
  const recentes = trainings.filter((t) => t && typeof t.date === 'string' && t.date.slice(0, 10) >= depuis);
  const noms = new Map<string, string>();
  for (const t of recentes) {
    for (const e of t.exercises ?? []) {
      if (!e?.name) continue;
      const cle = e.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
      if (!noms.has(cle)) noms.set(cle, e.name);
    }
  }
  let suivis = 0;
  const enBaisse: string[] = [];
  for (const nom of noms.values()) {
    const seances = seancesDeLExo(recentes, nom, 12)
      .map((s) => s.reduce((m, x) => Math.max(m, niveauSerie(x.weight, x.reps)), 0))
      .filter((n) => n > 0);
    // il faut au moins deux séances récentes et une d'avant pour comparer
    if (seances.length < 3) continue;
    suivis += 1;
    const [derniere, avantDerniere, ...avant] = seances;
    const meilleur = Math.max(...avant);
    if (derniere < meilleur * SEUIL_BAISSE && avantDerniere < meilleur * SEUIL_BAISSE) enBaisse.push(nom);
  }
  return { suivis, enBaisse };
}

/** fatigue probable : au moins deux exercices en baisse, et au moins un tiers de ceux qu'on peut suivre */
export function fatigueProbable(trainings: Seances, aujourdhui = new Date()): string[] {
  const { suivis, enBaisse } = exercicesEnBaisse(trainings, aujourdhui);
  if (enBaisse.length >= 2 && enBaisse.length * 3 >= suivis) return enBaisse;
  return [];
}
