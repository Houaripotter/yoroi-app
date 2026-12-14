/**
 * 14 décembre 2026 (Houari) : « Développé Incliné (Haltères) », qui a remplacé « Développé Incliné (Barre) » du
 * programme, précédent 26 kg × 12. Il monte à 32 kg avec le + : la case doit passer en or avant la validation, et la
 * série validée à 32 × 12 doit être un record (lib/v2/seance/recordsSeance.ts, meilleursPourRecord).
 */
import { buildExerciseHistory, normName } from '@/lib/v2/seance/history';
import { meilleursPourRecord, recordEnVue, recordGagneParCorrection, recalculerRecords } from '@/lib/v2/seance/recordsSeance';
import { estRecord } from '@/lib/v2/seances/correctionSerie';
import { changerDansSeance } from '@/lib/v2/seances/changerExo';
import { serieDerniereFois } from '@/lib/v2/seances/reperesExo';
import { changementsReglage } from '@/lib/v2/seance/selectionSerie';
import type { LiveExercise, LiveSet } from '@/lib/v2/seance/model';

const HALTERES = 'Développé Incliné (Haltères)';
const BARRE = 'Développé Incliné (Barre)';

const seances = [
  { id: 1, date: '2026-12-07', start_time: '18:00', sport: 'musculation', exercises: [{ name: HALTERES, setsData: [{ weight: 26, reps: 12 }, { weight: 26, reps: 10 }, { weight: 24, reps: 10 }] }] },
  { id: 2, date: '2026-11-30', start_time: '18:00', sport: 'musculation', exercises: [{ name: BARRE, setsData: [{ weight: 50, reps: 10 }, { weight: 50, reps: 8 }] }] },
];
const hist = buildExerciseHistory(seances as never);

/** La séance : la barre du programme, remplacée en route par les haltères (« Changer d'exercice ») */
function seanceRemplacee(): LiveExercise {
  const barre: LiveExercise = { id: 'b', name: BARRE, sets: [1, 2, 3].map((k) => ({ id: `b${k}`, weight: 50, reps: 10, done: false })) };
  const h = hist.map.get(normName(HALTERES));
  const r = changerDansSeance([barre], 'b', { nom: HALTERES, muscle: 'PECTORAUX' }, (l) => l.map((_, i) => {
    const last = serieDerniereFois(h, i);
    return { id: `h${i + 1}`, weight: last?.weight ?? 0, reps: last?.reps ?? 10, done: false, ...(last ? { prevWeight: last.weight, prevReps: last.reps } : {}) };
  }), 'n');
  return r!.exercises[0];
}

/** Le + jusqu'à 32 kg sur la série 1 (les suivantes à la même valeur suivent) */
function monterA(sets: LiveSet[], kg: number): LiveSet[] {
  const ch = changementsReglage(sets, 0, sets[0].id, 'weight', kg);
  return sets.map((s) => {
    const c = ch.find((x) => x.id === s.id);
    return c ? { ...s, ...(c.patch as Partial<LiveSet>) } : s;
  });
}

describe('le doré sur un exercice remplacé', () => {
  it('l’historique des haltères est bien trouvé, pas celui de la barre', () => {
    const ex = seanceRemplacee();
    expect(ex.name).toBe(HALTERES);
    expect(ex.sets[0]).toMatchObject({ weight: 26, reps: 12, prevWeight: 26, prevReps: 12 });
    expect(meilleursPourRecord(hist.map.get(normName(ex.name)), ex.sets)).toEqual({ bestWeight: 26, bestE1rm: 26 * (1 + 12 / 30) });
    expect(hist.map.get(normName(HALTERES))?.meilleureSerie).toEqual({ weight: 26, reps: 12 });
  });

  it('monté à 32 kg avec le + : la case passe en or avant la validation', () => {
    const ex = seanceRemplacee();
    const h = meilleursPourRecord(hist.map.get(normName(ex.name)), ex.sets);
    const sets = monterA(ex.sets, 32);
    expect(sets[0].weight).toBe(32);
    expect(recordEnVue(sets, 0, h)).toBe(true);
    // à 26, pas de doré : c'est ton record, pas plus
    expect(recordEnVue(ex.sets, 0, h)).toBe(false);
  });

  it('la série 1 validée à 32 × 12 est un record (dorée, pas verte)', () => {
    const ex = seanceRemplacee();
    const h = meilleursPourRecord(hist.map.get(normName(ex.name)), ex.sets);
    const sets = monterA(ex.sets, 32);
    expect(estRecord(sets[0], [], h)).toBe(true);
    const faites = recalculerRecords(sets.map((s, i) => (i === 0 ? { ...s, done: true } : s)), h);
    expect(faites[0].record).toBe(true);
  });

  it('sans historique trouvé pour l’exercice, le « Précédent » affiché sert de record à battre', () => {
    const ex = seanceRemplacee();
    const h = meilleursPourRecord(undefined, ex.sets);
    expect(h).toEqual({ bestWeight: 26, bestE1rm: 26 * (1 + 12 / 30) });
    expect(recordEnVue(monterA(ex.sets, 32), 0, h)).toBe(true);
    expect(recordEnVue(ex.sets, 0, h)).toBe(false);
  });

  it('vraie première fois (ni historique ni précédent) : pas de record', () => {
    const sets: LiveSet[] = [{ id: 'a', weight: 40, reps: 10, done: false }];
    expect(meilleursPourRecord(undefined, sets)).toBeUndefined();
    expect(recordEnVue(sets, 0, meilleursPourRecord(undefined, sets))).toBe(false);
  });

  it('une série en plaques ne sert jamais de précédent en kilos', () => {
    const sets: LiveSet[] = [{ id: 'a', weight: 40, reps: 10, done: false, plaques: 6, prevWeight: 40, prevReps: 10 }];
    expect(meilleursPourRecord(undefined, sets)).toBeUndefined();
  });

  it('une correction qui bat le record se fête une fois', () => {
    expect(recordGagneParCorrection({ record: false }, { done: true, record: true })).toBe(true);
    expect(recordGagneParCorrection({ record: true }, { done: true, record: true })).toBe(false);
    expect(recordGagneParCorrection({ record: false }, { done: false, record: true })).toBe(false);
  });
});
