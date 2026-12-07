import { appliquerForme, appliquerRessenti, ecartAvecPrecedente, enRetard, phraseApresSerie, phraseLenteur, reporterAvecProgression } from '@/lib/v2/seance/direct';

jest.mock('@/lib/i18n/tr', () => ({ traduire: (s: string) => s }));

const serie = (weight: number, extra: Record<string, unknown> = {}) => ({ weight, reps: 8, done: false, ...extra });

describe('séance en direct, le coach', () => {
  it('forme faible : 10 % de moins, arrondi au pas', () => {
    const r = appliquerForme([serie(50), serie(50)], 'faible');
    expect(r.map((s) => s.weight)).toEqual([45, 45]);
    expect(r[0].conseil).toBe(50);
  });

  it('en forme : un pas de plus à partir de la deuxième série, échauffement intact', () => {
    const r = appliquerForme([serie(20, { type: 'warmup' }), serie(50), serie(50), serie(50)], 'forme');
    expect(r.map((s) => s.weight)).toEqual([20, 50, 52.5, 52.5]);
  });

  it('retour à normal : la charge proposée revient', () => {
    const f = appliquerForme([serie(50), serie(50)], 'faible');
    expect(appliquerForme(f, 'normal').map((s) => s.weight)).toEqual([50, 50]);
  });

  it('les séries faites et en plaques ne bougent pas', () => {
    const r = appliquerForme([serie(50, { done: true }), serie(50, { plaques: 6 }), serie(50)], 'forme');
    expect(r.map((s) => s.weight)).toEqual([50, 50, 52.5]);
  });

  it('écart avec la série d’avant', () => {
    const l = [serie(20, { type: 'warmup' }), serie(50), serie(52.5)];
    expect(ecartAvecPrecedente(l, 1)).toBe(0);
    expect(ecartAvecPrecedente(l, 2)).toBe(2.5);
  });

  it('la progression suit ton changement de charge', () => {
    const l = appliquerForme([serie(50), serie(50), serie(50)], 'forme');
    const valide = l.map((s, i) => (i === 1 ? { ...s, weight: 55, done: true } : s));
    expect(reporterAvecProgression(valide, 1)?.map((s) => s.weight)).toEqual([50, 55, 55]);
    const sansChangement = l.map((s, i) => (i === 1 ? { ...s, done: true } : s));
    expect(reporterAvecProgression(sansChangement, 1)?.map((s) => s.weight)).toEqual([50, 52.5, 52.5]);
  });

  it('sans progression prévue : null, la règle habituelle s’applique', () => {
    expect(reporterAvecProgression([serie(50, { done: true }), serie(50)], 0)).toBeNull();
  });

  it('ressenti facile, correct, dur', () => {
    const l = [serie(50, { done: true }), serie(50)];
    expect(appliquerRessenti(l, 0, 'facile')[1].weight).toBe(52.5);
    expect(appliquerRessenti(l, 0, 'correct')[1].weight).toBe(50);
    expect(appliquerRessenti(l, 0, 'dur')[1].weight).toBe(50);
    const rate = [serie(50, { done: true, reps: 5 }), serie(50)];
    expect(appliquerRessenti(rate, 0, 'dur', { repsMin: 8 })[1].weight).toBe(47.5);
    expect(appliquerRessenti(l, 0, 'facile')[0].ressenti).toBe('facile');
  });

  it('phrases du coach, jamais « frérot »', () => {
    for (let i = 0; i < 6; i++) {
      expect(phraseApresSerie(i)).not.toMatch(/fr[ée]rot/i);
      expect(phraseLenteur(i)).not.toMatch(/fr[ée]rot/i);
    }
    expect(phraseLenteur(0)).toContain('sacrifices');
    expect(phraseApresSerie(1, { record: true })).toContain('record');
  });

  it('en retard : 2 minutes après le repos prévu', () => {
    expect(enRetard(null, 90, 1e6)).toBe(false);
    expect(enRetard(0 + 1, 90, 1 + 200_000)).toBe(false);
    expect(enRetard(1, 90, 1 + 211_000)).toBe(true);
  });
});

describe('bilan de série pendant le repos', () => {
  const { bilanSerie } = require('@/lib/v2/seance/direct');
  const kg = (x: number) => `${x} kg`;
  it('mieux, pareil, moins bien que la dernière fois', () => {
    expect(bilanSerie({ poids: 25, reps: 13, avantPoids: 22.5, avantReps: 13, charge: kg, restantes: 1 })[0]).toContain('Mieux');
    expect(bilanSerie({ poids: 25, reps: 13, avantPoids: 25, avantReps: 13, charge: kg, restantes: 0 })[0]).toContain('Comme');
    expect(bilanSerie({ poids: 25, reps: 10, avantPoids: 25, avantReps: 13, charge: kg, restantes: 0 })[0]).toContain('sous');
  });
  it('ce qui reste', () => {
    expect(bilanSerie({ poids: 20, reps: 12, charge: kg, restantes: 1 })).toEqual(['Encore une série sur cet exercice : donne tout, proprement.']);
    expect(bilanSerie({ poids: 20, reps: 12, charge: kg, restantes: 0 })).toEqual([]);
  });
});
