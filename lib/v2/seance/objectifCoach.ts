/**
 * 8 décembre 2026 (Houari, en pleine séance de tractions : « le coach me dit rajoute 1 de plus, mais sur mon
 * tableau la série suivante affiche 10 répétitions, comme la précédente ») et son ajout du même jour (« il faut
 * qu'il me félicite quand j'ajoute, qu'il s'adapte si j'ajoute, si je réduis : il faut qu'il me coache »).
 *
 * La cause : après une série égale à la dernière fois, le bilan du repos (bilanSerie, direct.ts) et la voix
 * (hv_fr_bilan_pareil) disent « la prochaine, vise une répétition de plus ». Mais la série suivante recevait
 * simplement la copie de la série validée (reporterSerie, seriesSaisie.ts) : 10 répétitions, sans rien de plus.
 *
 * La règle, au moment où une série de travail est validée (jamais à chaque toucher de − ou +) :
 *  1. Le verdict : la série faite face à ce qui était visé (l'objectif du coach pour cette série, sinon la série
 *     de travail faite juste avant) : plus (plus lourd, ou autant avec plus de répétitions), pile, ou moins.
 *  2. La série suivante pas encore faite reçoit ce que le coach annonce, et le garde dans objectifCoach :
 *     - égale à la dernière fois (le coach vient de dire « vise une répétition de plus ») : une répétition de plus,
 *       même charge ;
 *     - moins que visé : on reprend ce que tu viens de faire (pas de reproche, on construit à partir de là) ;
 *     - sinon : la suite habituelle (ta série recopiée, ou la progression prévue par le coach).
 *  La charge n'est jamais changée ici : la monter reste l'affaire de la double progression (d'une séance à
 *  l'autre, progression.ts) et de ton ressenti (appliquerRessenti, direct.ts).
 *
 * Au dessus de la fourchette (11 pour un objectif de 6 à 10) : on garde la répétition de plus, c'est ce que le
 * coach vient de dire, et c'est justement ce qui fera monter la charge à la séance suivante (double progression).
 * Exercices en secondes (gainage) : jamais « une répétition de plus », une seconde n'a pas de sens.
 *
 * Données pures, testées dans __tests__/unit/objectifCoach.test.ts.
 */
import { traduire } from '@/lib/i18n/tr';
import type { Comparaison } from '@/lib/v2/seance/direct';

export type Verdict = 'plus' | 'pile' | 'moins';

/** ce que le coach annonce pour une série pas encore faite */
export type ObjectifCoach = {
  reps: number;
  /** la charge annoncée, en kilos */
  weight: number;
  /** l'écart avec la série que tu viens de valider (le badge « +1 ») */
  plusReps: number;
  /** une_de_plus : le coach t'a dit une répétition de plus ; reprend : on repart de ce que tu as fait ; garde : la suite habituelle */
  pourquoi: 'une_de_plus' | 'reprend' | 'garde';
};

export type SerieObjectif = {
  weight: number;
  reps: number;
  done: boolean;
  type?: 'normal' | 'warmup' | 'dropset' | 'superset';
  plaques?: number;
  objectifCoach?: ObjectifCoach;
  verdictCoach?: Verdict;
};

const travail = (s: { type?: string }) => s.type !== 'warmup' && s.type !== 'dropset';
/** en plaques, on compare les plaques ; sinon les kilos */
const chargeDe = (s: { weight: number; plaques?: number }) => (typeof s.plaques === 'number' ? s.plaques : Number(s.weight) || 0);

/** ta série face à ce qui était visé ; null sans rien de visé */
export function verdictSerie(fait: { weight: number; reps: number }, vise: { weight: number; reps: number } | null | undefined): Verdict | null {
  if (!vise || !(vise.reps > 0)) return null;
  if (fait.weight > vise.weight + 0.001) return 'plus';
  if (fait.weight < vise.weight - 0.001) return 'moins';
  if (fait.reps > vise.reps) return 'plus';
  return fait.reps === vise.reps ? 'pile' : 'moins';
}

/**
 * Ce qui était visé pour la série `index` : l'objectif annoncé par le coach (s'il n'a pas changé de série
 * depuis), sinon la dernière série de travail faite avant elle dans l'exercice. null pour la première série
 * sans objectif : rien à comparer, le bilan face à la dernière fois suffit.
 */
export function viseeDe(sets: readonly SerieObjectif[], index: number): { weight: number; reps: number } | null {
  const s = sets[index];
  if (!s || !travail(s)) return null;
  if (s.objectifCoach) {
    const o = s.objectifCoach;
    return { weight: typeof s.plaques === 'number' ? chargeDe(s) : o.weight, reps: o.reps };
  }
  for (let i = index - 1; i >= 0; i--) {
    const p = sets[i];
    if (p.done && travail(p)) return { weight: chargeDe(p), reps: p.reps };
  }
  return null;
}

/**
 * Après la validation de la série `index` (sets : déjà recopiés par reporterSerie ou reporterAvecProgression,
 * la série validée marquée faite). comparaison : la série face à la dernière fois (comparerSerie), celle que
 * le bilan et la voix viennent de dire.
 */
export function coacherApresSerie<S extends SerieObjectif>(
  sets: readonly S[],
  index: number,
  o: { comparaison: Comparaison | null; vise: { weight: number; reps: number } | null; secondes?: boolean },
): { sets: S[]; verdict: Verdict | null } {
  const ref = sets[index];
  if (!ref || !travail(ref)) return { sets: [...sets], verdict: null };
  const verdict = verdictSerie({ weight: chargeDe(ref), reps: ref.reps }, o.vise);
  const out = sets.map((s, i) => (i === index ? { ...s, ...(verdict ? { verdictCoach: verdict } : {}) } : s));
  const j = out.findIndex((s, i) => i > index && !s.done && travail(s));
  if (j < 0 || !(ref.reps > 0)) return { sets: out, verdict };
  const n = out[j];
  let reps = n.reps;
  let pourquoi: ObjectifCoach['pourquoi'] = 'garde';
  if (o.comparaison === 'pareil' && !o.secondes) {
    reps = ref.reps + 1;
    pourquoi = 'une_de_plus';
  } else if (verdict === 'moins') {
    reps = ref.reps;
    pourquoi = 'reprend';
  }
  out[j] = { ...n, reps, objectifCoach: { reps, weight: n.weight, plusReps: reps - ref.reps, pourquoi } };
  return { sets: out, verdict };
}

/** le badge à côté du nombre : « +1 » quand le coach t'en demande plus et que la case montre encore sa valeur */
export function badgeObjectif(s: { reps: number; done: boolean; objectifCoach?: ObjectifCoach }): string | null {
  const o = s.objectifCoach;
  if (!o || s.done || o.plusReps <= 0 || s.reps !== o.reps) return null;
  return `+${o.plusReps}`;
}

/** ce que le lecteur d'écran dit de la case des répétitions : « 11 répétitions, objectif du coach » */
export function a11yReps(s: { reps: number; done: boolean; objectifCoach?: ObjectifCoach }, secondes = false): string {
  const base = secondes ? traduire('{0} secondes', s.reps) : traduire('{0} répétitions', s.reps);
  return s.objectifCoach && !s.done && s.reps === s.objectifCoach.reps ? traduire('{0}, objectif du coach', base) : base;
}

/**
 * La phrase du coach juste après la série, selon le verdict. n : le nombre de séries faites, pour varier.
 * Plus : il te félicite ; pile : une validation courte ; moins : jamais de reproche, et l'adaptation se lit
 * sur la série suivante (« Objectif du coach : 10 »), pas dans la phrase : elle reste vraie dans tous les cas.
 * Les voix de Houari suivent ces textes mot pour mot (voixHouari.ts, clipVerdict) : une phrase changée ici,
 * un clip à refaire.
 */
export function phraseVerdict(v: Verdict, n: number): string {
  const l = PHRASES[v]();
  return l[Math.abs(n) % l.length];
}

const PHRASES: Record<Verdict, () => string[]> = {
  plus: () => [
    traduire('Tu en as mis plus que prévu. Bravo, c’est comme ça qu’on progresse.'),
    traduire('Au dessus de l’objectif. Énorme, garde cette énergie.'),
    traduire('Plus que demandé. Tu repousses tes limites, continue.'),
  ],
  pile: () => [
    traduire('Objectif atteint, pile. Propre.'),
    traduire('Contrat rempli. Exactement ce qu’il fallait.'),
  ],
  moins: () => [
    traduire('Pas grave, on s’adapte. Chaque répétition compte.'),
    traduire('Rien de perdu. Respire, on repart de là.'),
    traduire('Pas de souci. Garde une technique propre, la suivante arrive.'),
  ],
};

/** nombre de phrases par verdict (les clips de voix suivent le même rang) */
export const NB_PHRASES: Record<Verdict, number> = { plus: 3, pile: 2, moins: 3 };
