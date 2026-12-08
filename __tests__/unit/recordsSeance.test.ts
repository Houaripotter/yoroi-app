/**
 * 8 décembre 2026 (Houari : « je monte à 80 kg, je fais plus que mon record le même jour, et ça ne me dit pas que
 * je bats mon record une deuxième fois ») : le record de la séance, série après série.
 */
import { encoreUnRecord, recalculerRecords, recordEnVue } from '@/lib/v2/seance/recordsSeance';
import { phraseApresSerie } from '@/lib/v2/seance/direct';
import { clipsSerieValidee, CLIP_RECORD_ENCORE } from '@/lib/v2/coachVocal/voixHouari';

const H = { bestWeight: 55, bestE1rm: 55 * (1 + 10 / 30) };

describe('record de la séance', () => {
  it('la série 3 à 80 kg est un record en vue : elle dépasse le record battu en série 1', () => {
    const sets = [
      { weight: 60, reps: 10, done: true, record: true },
      { weight: 60, reps: 10, done: true },
      { weight: 80, reps: 10, done: false },
    ];
    expect(recordEnVue(sets, 2, H)).toBe(true);
  });

  it('pas de record en vue à la même charge que le record du jour', () => {
    const sets = [
      { weight: 60, reps: 10, done: true, record: true },
      { weight: 60, reps: 10, done: false },
    ];
    expect(recordEnVue(sets, 1, H)).toBe(false);
  });

  it('les badges se recalculent série après série : chaque nouveau sommet du jour est un record', () => {
    const sets = [
      { weight: 60, reps: 10, done: true },
      { weight: 60, reps: 10, done: true },
      { weight: 80, reps: 10, done: true },
      { weight: 70, reps: 10, done: true },
    ];
    expect(recalculerRecords(sets, H).map((s) => !!s.record)).toEqual([true, false, true, false]);
  });

  it('une série corrigée à la baisse perd son badge, la suivante le reprend', () => {
    const sets = [
      { weight: 50, reps: 10, done: true, record: true },
      { weight: 60, reps: 10, done: true, record: false },
    ];
    expect(recalculerRecords(sets, H).map((s) => !!s.record)).toEqual([false, true]);
  });

  it('sans historique, rien ne change ; les séries en plaques gardent leur badge', () => {
    const sets = [{ weight: 60, reps: 10, done: true, record: true }];
    expect(recalculerRecords(sets, null)).toEqual(sets);
    const pl = [{ weight: 0, reps: 10, done: true, record: true, plaques: 6 }];
    expect(recalculerRecords(pl, H)[0].record).toBe(true);
  });

  it('un deuxième record du jour : « Encore un record ! » sur la carte de repos', () => {
    const sets = [
      { weight: 60, reps: 10, done: true, record: true },
      { weight: 80, reps: 10, done: true, record: true },
    ];
    expect(encoreUnRecord(sets, 1)).toBe(true);
    expect(encoreUnRecord(sets.slice(1), 0)).toBe(false);
    expect(phraseApresSerie(2, { record: true, encore: true })).toMatch(/^Encore un record !/);
    expect(phraseApresSerie(2, { record: true })).toMatch(/^Nouveau record/);
  });

  it('la voix dit « Encore un record » seulement si le clip existe, sinon le clip du record', () => {
    expect(clipsSerieValidee({ n: 2, record: true, encore: true, restantes: 0, dispo: () => true })[0]).toBe(CLIP_RECORD_ENCORE);
    expect(clipsSerieValidee({ n: 2, record: true, encore: true, restantes: 0, dispo: (id) => id !== CLIP_RECORD_ENCORE })[0]).toBe('hv_fr_record');
  });
});
