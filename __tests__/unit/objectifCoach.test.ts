/**
 * 8 décembre 2026 : le coach et le tableau disent la même chose (lib/v2/seance/objectifCoach.ts).
 * Retour de Houari aux tractions : série 1 à 10 répétitions comme la dernière fois, le coach dit « vise une
 * répétition de plus », la série 2 doit montrer 11, avec le badge « +1 ».
 */
import { a11yReps, badgeObjectif, coacherApresSerie, NB_PHRASES, phraseVerdict, verdictSerie, viseeDe, type SerieObjectif } from '@/lib/v2/seance/objectifCoach';
import { clipsEntre, clipsSerieValidee, clipVerdict, idAstuce } from '@/lib/v2/coachVocal/voixHouari';
import { comparerSerie } from '@/lib/v2/seance/direct';
import { reporterSerie } from '@/lib/v2/seances/seriesSaisie';

type S = SerieObjectif & { id: string; prevWeight?: number; prevReps?: number };
const s = (id: string, o: Partial<S> = {}): S => ({ id, weight: 0, reps: 10, done: false, ...o });

/** comme l'écran : coche, recopie, puis le coach */
function valider(sets: S[], index: number) {
  const marquees = sets.map((x, i) => (i === index ? { ...x, done: true } : x));
  const recopiees = reporterSerie(marquees, index);
  const x = marquees[index];
  return coacherApresSerie(recopiees, index, { comparaison: comparerSerie(x.weight, x.reps, x.prevWeight, x.prevReps), vise: viseeDe(sets, index) });
}

describe('objectif du coach', () => {
  it('tractions : comme la dernière fois, la série 2 passe à 11 avec le badge +1', () => {
    const sets = [s('a', { prevWeight: 0, prevReps: 10 }), s('b', { prevWeight: 0, prevReps: 10 }), s('c')];
    const r = valider(sets, 0);
    expect(r.sets[1].reps).toBe(11);
    expect(r.sets[1].objectifCoach).toEqual({ reps: 11, weight: 0, plusReps: 1, pourquoi: 'une_de_plus' });
    expect(badgeObjectif(r.sets[1])).toBe('+1');
    // seule la suivante : la série 3 garde la recopie
    expect(r.sets[2].reps).toBe(10);
    expect(r.sets[2].objectifCoach).toBeUndefined();
    expect(a11yReps(r.sets[1])).toBe('11 répétitions, objectif du coach');
  });

  it('au dessus de la fourchette : la répétition de plus reste (c’est ce qui fera monter la charge)', () => {
    const sets = [s('a', { weight: 60, reps: 10, prevWeight: 60, prevReps: 10 }), s('b', { weight: 60 })];
    expect(valider(sets, 0).sets[1].reps).toBe(11);
  });

  it('jamais « une seconde de plus » en gainage', () => {
    const sets = [s('a', { reps: 30, prevWeight: 0, prevReps: 30 }), s('b', { reps: 30 })];
    const m = sets.map((x, i) => (i === 0 ? { ...x, done: true } : x));
    const r = coacherApresSerie(reporterSerie(m, 0), 0, { comparaison: 'pareil', vise: null, secondes: true });
    expect(r.sets[1].reps).toBe(30);
  });

  it('objectif dépassé : félicitations, la suivante reprend ta série', () => {
    const sets = [s('a', { reps: 11, done: true }), s('b', { reps: 13, objectifCoach: { reps: 11, weight: 0, plusReps: 1, pourquoi: 'une_de_plus' } }), s('c', { reps: 11 })];
    const r = valider(sets, 1);
    expect(r.verdict).toBe('plus');
    expect(r.sets[1].verdictCoach).toBe('plus');
    expect(r.sets[2].reps).toBe(13);
    expect(r.sets[2].objectifCoach?.pourquoi).toBe('garde');
    expect(badgeObjectif(r.sets[2])).toBeNull();
  });

  it('pile l’objectif : une validation', () => {
    const sets = [s('a', { done: true, reps: 10 }), s('b', { reps: 11, objectifCoach: { reps: 11, weight: 0, plusReps: 1, pourquoi: 'une_de_plus' } }), s('c')];
    expect(valider(sets, 1).verdict).toBe('pile');
  });

  it('moins que visé : pas de reproche, la suivante repart de ce que tu as fait', () => {
    const sets = [s('a', { weight: 60, reps: 10, done: true }), s('b', { weight: 60, reps: 8 }), s('c', { weight: 60, reps: 10 })];
    const r = valider(sets, 1);
    expect(r.verdict).toBe('moins');
    expect(r.sets[2].reps).toBe(8);
    expect(r.sets[2].objectifCoach?.pourquoi).toBe('reprend');
  });

  it('charge baissée : moins ; charge montée : plus', () => {
    expect(verdictSerie({ weight: 57.5, reps: 12 }, { weight: 60, reps: 10 })).toBe('moins');
    expect(verdictSerie({ weight: 62.5, reps: 8 }, { weight: 60, reps: 10 })).toBe('plus');
    expect(verdictSerie({ weight: 60, reps: 10 }, null)).toBeNull();
  });

  it('première série sans objectif ni série avant : pas de verdict', () => {
    expect(valider([s('a'), s('b')], 0).verdict).toBeNull();
  });

  it('le badge part quand tu changes la valeur', () => {
    const o = { reps: 11, weight: 0, plusReps: 1, pourquoi: 'une_de_plus' as const };
    expect(badgeObjectif({ reps: 10, done: false, objectifCoach: o })).toBeNull();
    expect(badgeObjectif({ reps: 11, done: true, objectifCoach: o })).toBeNull();
    expect(a11yReps({ reps: 10, done: false, objectifCoach: o })).toBe('10 répétitions');
  });

  it('les phrases varient, sans tiret', () => {
    for (const v of ['plus', 'pile', 'moins'] as const) {
      const l = Array.from({ length: NB_PHRASES[v] }, (_, n) => phraseVerdict(v, n));
      expect(new Set(l).size).toBe(NB_PHRASES[v]);
      for (const p of l) expect(p).not.toMatch(/[-–—]/);
    }
    // moins : jamais de reproche
    for (let n = 0; n < 3; n++) expect(phraseVerdict('moins', n)).not.toMatch(/raté|nul|dommage/i);
  });
});

describe('voix du verdict', () => {
  it('la voix suit la carte : verdict à la place de la phrase habituelle', () => {
    expect(clipVerdict('plus', 0)).toBe('hv_fr_verdict_plus_1');
    expect(clipVerdict('pile', 3)).toBe('hv_fr_verdict_pile_2');
    expect(clipsSerieValidee({ n: 1, verdict: 'plus', comparaison: 'mieux', restantes: 1 })).toEqual(['hv_fr_verdict_plus_2', 'hv_fr_bilan_mieux', 'hv_fr_reste_1']);
    // record et dernière série gardent leur phrase
    expect(clipsSerieValidee({ n: 1, verdict: 'plus', record: true, restantes: 1 })[0]).toBe('hv_fr_record');
  });

  it('sans fichier du verdict : la phrase habituelle', () => {
    expect(clipsSerieValidee({ n: 0, verdict: 'moins', restantes: 0, dispo: () => false })).toEqual(['hv_fr_apres_serie_1']);
  });

  it('astuce : une seule fois, après le message, si l’appelant la donne', () => {
    const avant = { exercises: [{ id: 'e', name: 'Traction', sets: [{ id: '1', done: false, weight: 0, reps: 10 }, { id: '2', done: false, weight: 0, reps: 10 }] }] };
    const apres = { exercises: [{ id: 'e', name: 'Traction', sets: [{ id: '1', done: true, weight: 0, reps: 10 }, { id: '2', done: false, weight: 0, reps: 10 }] }] };
    const clips = clipsEntre(avant, apres, comparerSerie, undefined, (ex, n) => idAstuce(ex.name ?? '', n));
    expect(clips[clips.length - 1]).toBe('hv_fr_astuce_traction_2');
    expect(idAstuce('Développé Couché (Barre)', 0)).toBe('hv_fr_astuce_developpe_couche_barre_1');
  });
});
