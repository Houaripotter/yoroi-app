/**
 * 11 décembre 2026 (Houari, après sa séance : « je ne vois pas à quelle série j'en suis, ni combien je dois en
 * faire » ; « quand un exercice est fini, je suis perdu dans la liste »). Où tu en es dans un exercice : le
 * nombre de séries de travail (l'échauffement n'y est jamais), celles faites, le numéro de la série en cours, et
 * l'état de chaque pastille (faite, record, en cours, à faire). Données pures, testées dans
 * __tests__/unit/avancementSeries.test.ts.
 */
export type EtatPastille = 'fait' | 'record' | 'en_cours' | 'a_faire';

type SerieAv = { done: boolean; type?: string; record?: boolean };

export type Avancement = {
  total: number;
  faites: number;
  /** le numéro (à partir de 1) de la série en cours, ou null quand tout est fait */
  numeroEnCours: number | null;
  /** toutes les séries de travail sont faites */
  fini: boolean;
  pastilles: EtatPastille[];
};

export function avancementSeries(sets: readonly SerieAv[]): Avancement {
  const travail = sets.filter((s) => s.type !== 'warmup');
  const k = travail.findIndex((s) => !s.done);
  const faites = travail.filter((s) => s.done).length;
  return {
    total: travail.length,
    faites,
    numeroEnCours: k >= 0 ? k + 1 : null,
    fini: travail.length > 0 && faites === travail.length,
    pastilles: travail.map((s, i) => (s.done ? (s.record ? 'record' : 'fait') : i === k ? 'en_cours' : 'a_faire')),
  };
}
