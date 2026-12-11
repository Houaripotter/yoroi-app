/**
 * 11 décembre 2026 (Houari : « je ne vois pas à quelle série j'en suis, ni combien je dois en faire ») :
 * « Série 2 sur 4 » et les pastilles de l'exercice (lib/v2/seance/avancementSeries.ts).
 */
import { avancementSeries } from '@/lib/v2/seance/avancementSeries';

describe('avancement des séries', () => {
  it('série 2 sur 4 : une faite, une en cours, deux à faire', () => {
    const av = avancementSeries([
      { done: true },
      { done: false },
      { done: false },
      { done: false },
    ]);
    expect(av).toEqual({ total: 4, faites: 1, numeroEnCours: 2, fini: false, pastilles: ['fait', 'en_cours', 'a_faire', 'a_faire'] });
  });

  it("l'échauffement ne compte jamais", () => {
    const av = avancementSeries([
      { done: true, type: 'warmup' },
      { done: false, type: 'warmup' },
      { done: false },
      { done: false },
    ]);
    expect(av.total).toBe(2);
    expect(av.numeroEnCours).toBe(1);
  });

  it('un record se voit en or dans les pastilles', () => {
    const av = avancementSeries([{ done: true, record: true }, { done: true }, { done: false }]);
    expect(av.pastilles).toEqual(['record', 'fait', 'en_cours']);
  });

  it('toutes faites : fini, plus de série en cours', () => {
    const av = avancementSeries([{ done: true }, { done: true, record: true }]);
    expect(av.fini).toBe(true);
    expect(av.numeroEnCours).toBeNull();
  });

  it("une série décochée pour être corrigée redevient la série en cours", () => {
    const av = avancementSeries([{ done: false }, { done: true }, { done: false }]);
    expect(av.numeroEnCours).toBe(1);
    expect(av.pastilles).toEqual(['en_cours', 'fait', 'a_faire']);
  });

  it('sans série de travail : rien à montrer, pas fini', () => {
    const av = avancementSeries([{ done: true, type: 'warmup' }]);
    expect(av.total).toBe(0);
    expect(av.fini).toBe(false);
  });
});
