/**
 * 12 décembre 2026 (reprise de Hevy 3.5.0 : « Application Apple Watch repensée, avec désormais les records
 * personnels annuels ») : les records envoyés à la montre. Fonctions pures, testées dans
 * __tests__/unit/recordsMontre.test.ts.
 *  - recordExoMontre : le record d'un exercice de la séance en cours (ton historique ET les séries déjà faites
 *    aujourd'hui), même règle que la validation à l'écran (estRecord de lib/v2/seances/correctionSerie.ts).
 *    La montre fête la série qui le bat (vibration, doré) sans attendre l'iPhone.
 *  - recordsDeLAnnee : « Mes records de l'année » sur la montre, la plus lourde série de chaque exercice cette
 *    année (charge, puis répétitions à charge égale), du plus récent au plus ancien.
 * Les exercices comptés en plaques gardent leur règle à part (lib/v2/seances/plaquesSerie.ts) : jamais ici.
 */
import type { Training } from '@/lib/database';
import { cleExercice, epley } from '@/lib/v2/seance/history';
import { exercisesOf, workSetsOf } from '@/lib/v2/trainingWeek';
import { exerciceEnPlaques } from '@/lib/v2/seances/plaquesSerie';

/** Le record d'un exercice pour la montre : la charge la plus lourde et le meilleur max estimé (Epley), en kilos */
export type RecordExoMontre = { kg: number; e1rm: number };

/** Une ligne de « Mes records de l'année » */
export type RecordAnneeMontre = {
  /** nom affiché, déjà traduit */
  nom: string;
  /** charge la plus lourde de l'année, en kilos */
  kg: number;
  /** ses répétitions */
  reps: number;
  /** AAAA-MM-JJ, le jour de cette série */
  date: string;
  /** cette charge bat aussi tout ce que tu as fait les années d'avant (jamais vrai la première année d'un exercice) */
  absolu: boolean;
};

export type RecordsAnneeMontre = {
  annee: number;
  /** au plus `max` lignes, la plus récente d'abord */
  liste: RecordAnneeMontre[];
  /** nombre d'exercices qui ont un record cette année (la liste peut être coupée) */
  total: number;
};

type SerieDuJour = { done?: boolean; weight?: number; reps?: number; plaques?: number; type?: string };
type Meilleurs = { bestWeight: number; bestE1rm: number } | null | undefined;

const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Le record de l'exercice que la montre compare : ton historique, plus les séries faites aujourd'hui (une série qui
 * dépasse le record battu plus tôt dans la séance est à son tour un record, comme à l'écran). null sans historique
 * (la validation ne donne alors aucun record) ou pour un exercice compté en plaques.
 */
export function recordExoMontre(h: Meilleurs, sets: readonly SerieDuJour[] | null | undefined): RecordExoMontre | null {
  if (!h) return null;
  const liste = sets ?? [];
  if (liste.some((s) => typeof s?.plaques === 'number')) return null;
  const faites = liste.filter((s) => s && s.done && s.type !== 'warmup').map((s) => ({ w: Number(s.weight) || 0, r: Number(s.reps) || 0 }));
  const kg = Math.max(h.bestWeight || 0, ...faites.map((s) => s.w));
  const e1rm = Math.max(h.bestE1rm || 0, ...faites.map((s) => epley(s.w, s.r)));
  if (!(kg > 0) && !(e1rm > 0)) return null;
  return { kg: r2(kg), e1rm: r2(e1rm) };
}

/** Même règle que la montre et estRecord : plus lourd, ou meilleur max estimé */
export function batLeRecord(r: RecordExoMontre | null | undefined, kg: number, reps: number): boolean {
  if (!r || !(kg > 0)) return false;
  return kg > r.kg + 0.001 || epley(kg, reps) > r.e1rm + 0.01;
}

/**
 * Tes records de l'année `annee` : pour chaque exercice, la série la plus lourde de l'année (à charge égale, le plus
 * de répétitions ; à égalité, la première). Séries d'échauffement et poids du corps exclus. `nomAffiche` traduit
 * le nom enregistré (nomFr, traduire). Le même exercice sous son nom de bibliothèque ou son nom français ne fait
 * qu'une ligne (cleExercice, comme l'historique de la séance).
 */
export function recordsDeLAnnee(trainings: readonly Training[], annee: number, nomAffiche: (nom: string) => string = (n) => n, max = 20): RecordsAnneeMontre {
  const debut = `${annee}-01-01`;
  const fin = `${annee}-12-31`;
  const avant = new Map<string, number>();
  const cette = new Map<string, { nom: string; kg: number; reps: number; date: string }>();
  const tries = [...trainings]
    .filter((t) => t && typeof t.date === 'string' && t.date.slice(0, 10) <= fin)
    .sort((a, b) => (a.date.slice(0, 10) < b.date.slice(0, 10) ? -1 : a.date.slice(0, 10) > b.date.slice(0, 10) ? 1 : (a.start_time ?? '').localeCompare(b.start_time ?? '')));
  for (const t of tries) {
    const date = t.date.slice(0, 10);
    for (const ex of exercisesOf(t)) {
      const nom = typeof ex?.name === 'string' ? ex.name.trim() : '';
      if (!nom || exerciceEnPlaques(ex)) continue;
      let lourde: { kg: number; reps: number } | null = null;
      for (const s of workSetsOf(ex)) {
        if (!(s.weight > 0) || !(s.reps > 0)) continue;
        if (!lourde || s.weight > lourde.kg + 1e-9 || (Math.abs(s.weight - lourde.kg) <= 1e-9 && s.reps > lourde.reps)) lourde = { kg: s.weight, reps: s.reps };
      }
      if (!lourde) continue;
      const cle = cleExercice(nom);
      if (date < debut) {
        avant.set(cle, Math.max(avant.get(cle) ?? 0, lourde.kg));
        continue;
      }
      const deja = cette.get(cle);
      if (!deja || lourde.kg > deja.kg + 1e-9 || (Math.abs(lourde.kg - deja.kg) <= 1e-9 && lourde.reps > deja.reps)) {
        cette.set(cle, { nom, kg: lourde.kg, reps: lourde.reps, date });
      }
    }
  }
  const lignes: RecordAnneeMontre[] = [...cette.entries()].map(([cle, r]) => {
    const ancien = avant.get(cle) ?? 0;
    return { nom: nomAffiche(r.nom).slice(0, 40), kg: r2(r.kg), reps: Math.round(r.reps), date: r.date, absolu: ancien > 0 && r.kg > ancien + 0.001 };
  });
  lignes.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.kg - a.kg));
  return { annee, liste: lignes.slice(0, Math.max(0, max)), total: lignes.length };
}
