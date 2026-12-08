/**
 * 8 décembre 2026 (Houari : « je monte à 80 kg, je fais plus que mon record sur le même exercice le même jour, et
 * ça ne me dit pas que je suis en train de battre mon record une deuxième fois ») : le record de la séance.
 * Le record de référence, c'est ton historique ET les séries déjà faites aujourd'hui sur cet exercice : une série
 * qui dépasse le record battu plus tôt dans la séance est à son tour un record (les deux gardent leur badge).
 * Avant la validation, la série en cours qui le battrait annonce « Nouveau record en vue ».
 * Les séries comptées en plaques gardent leur propre règle (lib/v2/seances/plaquesSerie.ts) : on ne touche pas
 * à leur badge ici. Données pures, testées dans __tests__/unit/recordsSeance.test.ts.
 */
import { estRecord, type Meilleurs } from '@/lib/v2/seances/correctionSerie';

type SerieRec = { done: boolean; weight: number; reps: number; plaques?: number; record?: boolean };

const enKilos = (s: SerieRec) => typeof s.plaques !== 'number';

/**
 * Les badges « Record battu » de l'exercice recalculés série après série, dans l'ordre : chacune contre ton
 * historique et les séries faites avant elle. Sert après une correction, pour que les badges restent justes.
 * Sans historique, rien ne change (la validation ne donne alors aucun record).
 */
export function recalculerRecords<T extends SerieRec>(sets: readonly T[], h: Meilleurs): T[] {
  if (!h) return [...sets];
  const avant: SerieRec[] = [];
  return sets.map((s) => {
    if (!s.done) return s;
    const suite = enKilos(s) ? { ...s, record: estRecord(s, avant, h) } : s;
    avant.push(s);
    return suite.record === s.record ? s : suite;
  });
}

/**
 * La série `index`, pas encore faite, battrait ton record (historique et séries déjà faites aujourd'hui) avec les
 * valeurs saisies : le petit signal « Nouveau record en vue » avant de la valider.
 */
export function recordEnVue(sets: readonly SerieRec[], index: number, h: Meilleurs): boolean {
  const s = sets[index];
  if (!s || s.done || s.reps <= 0 || !enKilos(s)) return false;
  return estRecord(s, sets.filter((x, j) => x.done && j !== index), h);
}

/** La série `index` est un record, et une autre série de l'exercice en était déjà un aujourd'hui : « Encore un record ! » */
export function encoreUnRecord(sets: readonly SerieRec[], index: number): boolean {
  const s = sets[index];
  return !!s?.record && sets.some((x, j) => j !== index && x.done && !!x.record);
}
