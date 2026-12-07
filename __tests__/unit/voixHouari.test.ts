import { clipLenteur, clipPendantSerie, clipsEntre, clipsSerieValidee } from '@/lib/v2/coachVocal/voixHouari';
import { fichierPhrase } from '@/lib/v2/coachVocal/sons';
import { comparerSerie, phraseApresSerie } from '@/lib/v2/seance/direct';

const s = (id: string, done: boolean, o: Partial<{ weight: number; reps: number; record: boolean; prevWeight: number; prevReps: number; type: 'warmup' }> = {}) => ({ id, done, weight: 60, reps: 8, ...o });

describe('voix de Houari après une série', () => {
  it('chaque clip a son fichier', () => {
    const ids = [
      ...[0, 1, 2, 3, 4].map((n) => clipsSerieValidee({ n, restantes: 0 })[0]),
      'hv_fr_record', 'hv_fr_derniere_exo', clipLenteur(0), clipLenteur(1), clipLenteur(2),
      'hv_fr_bilan_mieux', 'hv_fr_bilan_pareil', 'hv_fr_bilan_moins', 'hv_fr_reste_1', 'hv_fr_reste_2', 'hv_fr_reste_3',
    ];
    for (const id of ids) expect(fichierPhrase(id)).not.toBeNull();
    expect(new Set(ids).size).toBe(16);
  });

  it('la même phrase que la carte', () => {
    // la carte : phraseApresSerie(0) = « Série validée », le clip hv_fr_apres_serie_1
    expect(phraseApresSerie(0)).toContain('Série validée');
    expect(clipsSerieValidee({ n: 0, restantes: 0 })).toEqual(['hv_fr_apres_serie_1']);
    expect(clipsSerieValidee({ n: 6, restantes: 0 })).toEqual(['hv_fr_apres_serie_2']);
  });

  it('record, comparaison, puis ce qui reste', () => {
    expect(clipsSerieValidee({ n: 1, record: true, comparaison: 'mieux', restantes: 2 })).toEqual(['hv_fr_record', 'hv_fr_bilan_mieux', 'hv_fr_reste_2']);
    expect(clipsSerieValidee({ n: 1, derniereExo: true, comparaison: 'moins', restantes: 0 })).toEqual(['hv_fr_derniere_exo', 'hv_fr_bilan_moins']);
    expect(clipsSerieValidee({ n: 1, restantes: 5 })).toEqual(['hv_fr_apres_serie_2']);
  });

  it('lit la série cochée dans le brouillon', () => {
    const avant = { exercises: [{ sets: [s('e', true, { type: 'warmup' }), s('a', true), s('b', false, { prevWeight: 60, prevReps: 8 }), s('c', false)] }] };
    const apres = { exercises: [{ sets: [s('e', true, { type: 'warmup' }), s('a', true), s('b', true, { prevWeight: 60, prevReps: 8 }), s('c', false)] }] };
    expect(clipsEntre(avant, apres, comparerSerie)).toEqual(['hv_fr_apres_serie_3', 'hv_fr_bilan_pareil', 'hv_fr_reste_1']);
    // décochée, ou deux d'un coup : rien
    expect(clipsEntre(apres, avant, comparerSerie)).toEqual([]);
    const deux = { exercises: [{ sets: [s('e', true, { type: 'warmup' }), s('a', true), s('b', true), s('c', true)] }] };
    expect(clipsEntre(avant, deux, comparerSerie)).toEqual([]);
    // un échauffement coché : rien
    const ech = { exercises: [{ sets: [s('e', false, { type: 'warmup' }), s('a', false)] }] };
    const ech2 = { exercises: [{ sets: [s('e', true, { type: 'warmup' }), s('a', false)] }] };
    expect(clipsEntre(ech, ech2, comparerSerie)).toEqual([]);
  });

  it('pendant la série : champion ou championne', () => {
    const homme = [0, 1, 2, 3, 4, 5].map((n) => clipPendantSerie(n, false));
    const femme = [0, 1, 2, 3, 4, 5].map((n) => clipPendantSerie(n, true));
    expect(homme).toContain('hv_fr_pendant_focus_m');
    expect(homme).not.toContain('hv_fr_pendant_focus_f');
    expect(femme).toContain('hv_fr_pendant_termine_f');
    expect(femme).not.toContain('hv_fr_pendant_termine_m');
    for (const id of [...homme, ...femme]) expect(fichierPhrase(id)).not.toBeNull();
  });

  it('comparerSerie', () => {
    expect(comparerSerie(62.5, 6, 60, 8)).toBe('mieux');
    expect(comparerSerie(60, 9, 60, 8)).toBe('mieux');
    expect(comparerSerie(60, 8, 60, 8)).toBe('pareil');
    expect(comparerSerie(57.5, 10, 60, 8)).toBe('moins');
    expect(comparerSerie(60, 8)).toBeNull();
  });
});
