import { aTraduire } from '@/lib/i18n/marqueur';
/**
 * 14 décembre 2026 (Houari : « Objectif : 8 à 12 répétitions, d'accord, mais pourquoi ? Dis le selon mon but »).
 * Le bandeau de l'objectif de répétitions dit pourquoi cette fourchette, selon ton but (profil et programme, le même
 * que le coach : lib/v2/coach/coachPartout.ts, objectifCoach), et la feuille montre les 4 buts, le tien en avant.
 * Les chiffres des 4 buts sont ceux validés par Houari. Les sources citées sont celles déjà vérifiées dans l'app
 * (lib/v2/programmes/sources.ts) ; un but sans étude dans l'app n'en cite aucune. Textes en français, traduits à
 * l'affichage. Données pures, testées dans __tests__/unit/butRepetitions.test.ts.
 */
export type ButReps = 'force' | 'muscle' | 'gras' | 'endurance';

export const ORDRE_BUTS: ButReps[] = ['force', 'muscle', 'gras', 'endurance'];

/** objectif du coach (perte, masse, force, recompo) vers le but affiché ; recomposition : prendre du muscle */
export function butDeObjectif(objectif: string | null | undefined): ButReps {
  if (objectif === 'force') return 'force';
  if (objectif === 'perte') return 'gras';
  return 'muscle';
}

export type FicheBut = { titre: string; reps: string; detail: string; repos: string | null; sources: string[] };

export const FICHES_BUTS: Record<ButReps, FicheBut> = {
  force: {
    titre: 'Force',
    reps: aTraduire('3 à 6 répétitions'),
    detail: aTraduire('Lourd. C’est la charge qui fait progresser la force.'),
    repos: aTraduire('Repos de 2 à 3 minutes'),
    sources: ['schoenfeld2017charges', 'acsm2026', 'acsm2009'],
  },
  muscle: {
    titre: aTraduire('Prendre du muscle'),
    reps: aTraduire('6 à 12 répétitions'),
    detail: aTraduire('Ça marche aussi jusqu’à 20 à 30 répétitions, à condition d’aller près de l’échec.'),
    repos: aTraduire('Repos de 1 min 30 à 2 min 30'),
    sources: ['schoenfeld2017charges', 'lopez2021', aTraduire('schoenfeld2016repos'), 'singer2024'],
  },
  gras: {
    titre: aTraduire('Être tracé, perdre du gras'),
    reps: aTraduire('6 à 12 répétitions'),
    detail: aTraduire('Garde des charges lourdes : c’est ce qui garde ton muscle. Le gras se perd surtout par l’alimentation et l’activité de la journée.'),
    repos: null,
    sources: ['helms2014'],
  },
  endurance: {
    titre: aTraduire('Endurance musculaire'),
    reps: aTraduire('15 à 25 répétitions'),
    detail: aTraduire('Plus léger, plus de répétitions.'),
    repos: aTraduire('Repos de 30 à 60 secondes'),
    sources: [],
  },
};

/** La règle commune à tous les buts, et ses sources */
export const REGLE_COMMUNE = aTraduire('Pour tous les buts : finis chaque série avec 1 ou 2 répétitions en réserve.');
export const SOURCES_REGLE = ['refalo2023', 'robinson2024'];

/** La zone de la fourchette du programme : force (6 au plus), endurance (15 et plus), sinon muscle */
export function zoneDeFourchette(repsMin: number, repsMax: number): ButReps {
  if (repsMax > 0 && repsMax <= 6) return 'force';
  if (repsMin >= 15) return 'endurance';
  return 'muscle';
}

/**
 * La phrase du bandeau : la fourchette et pourquoi, selon ton but. La fourchette vient du programme ; ton but dit
 * pourquoi elle te sert. `{0}` et `{1}` : le bas et le haut de la fourchette.
 */
export function phraseBandeau(but: ButReps, repsMin: number, repsMax: number): string {
  const zone = zoneDeFourchette(repsMin, repsMax);
  if (zone === 'force') return aTraduire('{0} à {1} répétitions, lourd : la zone qui construit la force.');
  if (zone === 'endurance') return aTraduire('{0} à {1} répétitions : la zone de l’endurance musculaire.');
  if (but === 'gras') return aTraduire('{0} à {1} répétitions, lourd : c’est ce qui garde ton muscle pendant que tu perds du gras.');
  if (but === 'force') return aTraduire('{0} à {1} répétitions : ici, on construit du muscle. La force, elle, se travaille plus lourd.');
  return aTraduire('{0} à {1} répétitions : la zone idéale pour prendre du muscle.');
}

/** La deuxième ligne du bandeau, la même pour tous */
export const LIGNE_RESERVE = aTraduire('Arrête toi quand il t’en reste 1 ou 2. Touche pour savoir pourquoi.');
