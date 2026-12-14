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
import { epley } from '@/lib/v2/seance/history';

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

type ExoRec<T extends SerieRec> = { id: string; name: string; sets: readonly (T & { id: string; type?: string })[] };

/**
 * 11 décembre 2026 (Houari : « les records ne s'affichent plus ») : une série validée depuis la Dynamic Island ou
 * la montre n'était jamais comparée à ton record (lib/v2/seance/actionsIle.ts ne tamponne pas). Les séries qui
 * viennent d'être faites (pas faites dans `avant`, faites dans `apres`) sont comparées, dans l'ordre, à ton
 * historique et aux séries déjà faites avant elles. Les autres séries ne bougent pas. Les séries en plaques
 * gardent leur règle à part. Renvoie les exercices et les séries devenues des records.
 */
export function tamponnerRecords<T extends SerieRec, E extends ExoRec<T>>(avant: readonly E[], apres: readonly E[], meilleursDe: (nom: string) => Meilleurs): { exercises: E[]; records: string[] } {
  const records: string[] = [];
  const exercises = apres.map((e) => {
    const ancien = avant.find((x) => x.id === e.id);
    const dejaFaites = new Set((ancien?.sets ?? []).filter((s) => s.done).map((s) => s.id));
    const neuves = e.sets.filter((s) => s.done && !dejaFaites.has(s.id) && s.type !== 'warmup' && enKilos(s));
    if (!neuves.length) return e;
    const h = meilleursDe(e.name);
    if (!h) return e;
    const faites: SerieRec[] = [];
    let change = false;
    const sets = e.sets.map((s) => {
      if (!s.done) return s;
      let suite = s;
      if (neuves.includes(s)) {
        const rec = estRecord(s, faites, h);
        if (rec) records.push(s.id);
        if (rec !== !!s.record) {
          suite = { ...s, record: rec };
          change = true;
        }
      }
      faites.push(s);
      return suite;
    });
    return change ? ({ ...e, sets } as E) : e;
  });
  return { exercises, records };
}

/** La dernière série validée de la séance (`derniereValidee`), où qu'elle soit : son exercice et sa place */
export function serieDerniereValidee<S extends { id: string }, E extends { id: string; sets: readonly S[] }>(exercises: readonly E[], id: string | null | undefined): { ex: E; i: number } | null {
  if (!id) return null;
  for (const ex of exercises) {
    const i = ex.sets.findIndex((s) => s.id === id);
    if (i >= 0) return { ex, i };
  }
  return null;
}

/**
 * 14 décembre 2026 (Houari, sur « Développé Incliné (Haltères) », précédent 26 kg × 12, monté à 32 kg : « la case ne
 * passe pas en doré, et ma série validée reste verte »). Le record à battre d'un exercice, le même partout (case
 * dorée pendant la saisie, validation, correction, Dynamic Island, montre) :
 *  - ton historique sur cet exercice, quand il est connu ;
 *  - sinon, ce que la colonne « Précédent » affiche (la dernière fois, recopiée dans les séries à l'ouverture de la
 *    séance ou au changement d'exercice). Avant, sans historique trouvé pour l'exercice (historique pas encore lu ou
 *    illisible, séance reprise, exercice remplacé en route), plus rien ne passait jamais en or, même au dessus du
 *    précédent affiché ;
 *  - rien du tout : vraie première fois, pas de record.
 */
export function meilleursPourRecord(
  h: { bestWeight: number; bestE1rm: number } | null | undefined,
  sets: readonly { prevWeight?: number; prevReps?: number; plaques?: number; type?: string }[],
): Meilleurs {
  if (h) return { bestWeight: h.bestWeight, bestE1rm: h.bestE1rm };
  const prev = sets.filter((s) => typeof s.plaques !== 'number' && typeof s.prevWeight === 'number' && s.prevWeight > 0 && (s.prevReps ?? 0) > 0);
  if (!prev.length) return undefined;
  return {
    bestWeight: Math.max(...prev.map((s) => s.prevWeight as number)),
    bestE1rm: Math.max(...prev.map((s) => epley(s.prevWeight as number, s.prevReps as number))),
  };
}

/** Une correction (série déjà faite, modifiée ou recochée) vient de faire un record : doré et vibration, sans repos */
export function recordGagneParCorrection(avant: { record?: boolean } | undefined, apres: { record?: boolean; done?: boolean } | undefined): boolean {
  return !!apres?.done && !!apres.record && !avant?.record;
}
