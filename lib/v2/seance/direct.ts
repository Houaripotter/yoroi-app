/**
 * 7 décembre 2026 (maquette de la séance en direct validée par Houari) : la logique du coach en direct.
 * Ta forme du jour (faible, normal, en forme) ajuste les charges des séries pas encore faites, le ressenti
 * après une série (facile, correct, dur) ajuste la suivante, et les phrases du coach (motivation, lenteur, record).
 * Rien ici ne touche à l'écran : des fonctions pures, testées dans __tests__/unit/seanceDirect.test.ts.
 */
import { traduire } from '@/lib/i18n/tr';

export type Forme = 'faible' | 'normal' | 'forme';
export type Ressenti = 'facile' | 'correct' | 'dur';

/** une série vue par le coach : les champs de LiveSet dont il a besoin */
export type SerieCoach = {
  weight: number;
  reps: number;
  done: boolean;
  type?: 'normal' | 'warmup' | 'dropset' | 'superset';
  plaques?: number;
  /** la charge proposée par le coach pour cette série, avant ta forme du jour */
  conseil?: number;
  /** la charge que le coach t'affiche pour cette série ; l'écart avec ce que tu valides se reporte sur la suite */
  prevu?: number;
  ressenti?: Ressenti;
};

/** le plus petit pas de charge : 2,5 kg, ou 5 lb (2,268 kg) */
export const pasDeCharge = (unite: 'kg' | 'lb') => (unite === 'lb' ? 2.268 : 2.5);

const arrondir = (kg: number, pas: number) => Math.max(0, Math.round(Math.round(kg / pas) * pas * 1000) / 1000);

/** une série de travail que le coach peut encore changer : pas faite, pas d'échauffement, en kilos, avec une charge */
const reglable = (s: SerieCoach) => !s.done && s.type !== 'warmup' && s.type !== 'dropset' && typeof s.plaques !== 'number' && (s.conseil ?? s.weight) > 0;

/**
 * Ta forme du jour sur les séries pas encore faites. La charge proposée reste gardée (conseil), on peut donc
 * changer d'avis : faible, 10 % de moins ; normal, la charge proposée ; en forme, un pas de plus à partir de
 * la deuxième série de travail.
 */
export function appliquerForme<S extends SerieCoach>(sets: readonly S[], forme: Forme, pas = 2.5): S[] {
  let rang = 0;
  return sets.map((s) => {
    if (s.type === 'warmup') return s;
    const r = rang;
    rang += 1;
    if (!reglable(s)) return s;
    const base = s.conseil ?? s.weight;
    const weight = forme === 'faible' ? Math.max(pas, arrondir(base * 0.9, pas)) : forme === 'forme' && r >= 1 ? arrondir(base + pas, pas) : base;
    return { ...s, conseil: base, prevu: weight, weight };
  });
}

/** l'écart de charge avec la série de travail d'avant, pour l'étiquette « +2,5 kg » ; 0 sans écart */
export function ecartAvecPrecedente(sets: readonly SerieCoach[], index: number): number {
  const s = sets[index];
  if (!s || s.type === 'warmup') return 0;
  for (let i = index - 1; i >= 0; i--) {
    const p = sets[i];
    if (p.type === 'warmup') continue;
    const d = Math.round((s.weight - p.weight) * 1000) / 1000;
    return p.weight > 0 && s.weight > 0 ? d : 0;
  }
  return 0;
}

/**
 * Après une série validée, avec une progression prévue par le coach : les séries suivantes gardent leur
 * progression et suivent ton changement (tu as mis 2,5 kg de plus, elles aussi). Sans progression prévue,
 * null : l'écran garde sa règle habituelle (les suivantes reprennent ta série).
 */
export function reporterAvecProgression<S extends SerieCoach>(sets: readonly S[], index: number, pas = 2.5): S[] | null {
  const ref = sets[index];
  if (!ref || ref.type === 'warmup' || ref.type === 'dropset' || typeof ref.prevu !== 'number') return null;
  const suivantes = sets.slice(index + 1).filter((s) => !s.done && s.type !== 'warmup' && s.type !== 'dropset');
  if (!suivantes.some((s) => typeof s.prevu === 'number')) return null;
  const delta = ref.weight - ref.prevu;
  if (Math.abs(delta) < 0.001) return [...sets];
  return sets.map((s, i) => {
    if (i <= index || s.done || s.type === 'warmup' || s.type === 'dropset' || typeof s.prevu !== 'number') return s;
    const weight = Math.max(0, arrondir(s.weight + delta, pas));
    return { ...s, weight, prevu: weight };
  });
}

/**
 * Ton ressenti sur la série que tu viens de valider, appliqué à la série de travail suivante :
 * facile, un pas de plus que ta série ; correct, rien ne change ; dur, pas plus lourd que ta série,
 * et un pas de moins si tu n'as pas atteint le bas de l'objectif.
 */
export function appliquerRessenti<S extends SerieCoach>(sets: readonly S[], index: number, ressenti: Ressenti, opts: { pas?: number; repsMin?: number } = {}): S[] {
  const pas = opts.pas ?? 2.5;
  const ref = sets[index];
  if (!ref) return [...sets];
  const out = sets.map((s, i) => (i === index ? { ...s, ressenti } : s));
  const j = out.findIndex((s, i) => i > index && !s.done && s.type !== 'warmup' && s.type !== 'dropset');
  if (j < 0 || ressenti === 'correct' || typeof ref.plaques === 'number' || !(ref.weight > 0)) return out;
  const n = out[j];
  if (typeof n.plaques === 'number') return out;
  let weight = n.weight;
  if (ressenti === 'facile') weight = arrondir(Math.max(n.weight, ref.weight + pas), pas);
  else {
    weight = Math.min(n.weight, ref.weight);
    if (opts.repsMin && ref.reps < opts.repsMin) weight = Math.max(pas, arrondir(ref.weight - pas, pas));
  }
  out[j] = { ...n, weight, prevu: weight };
  return out;
}

/**
 * la phrase du coach juste après une série validée ; n : le nombre de séries faites, pour varier.
 * 8 décembre 2026 : `encore`, un deuxième record (ou plus) sur cet exercice aujourd'hui (lib/v2/seance/recordsSeance.ts)
 */
export function phraseApresSerie(n: number, opts: { record?: boolean; derniere?: boolean; encore?: boolean } = {}): string {
  if (opts.record && opts.encore) return traduire('Encore un record ! Tu repousses ta limite du jour.');
  if (opts.record) return traduire('Nouveau record. Tes efforts paient, garde ce cap.');
  if (opts.derniere) return traduire('Dernière série de l’exercice faite. Bien joué, on enchaîne.');
  const l = [
    traduire('Série validée. Propre, continue comme ça.'),
    traduire('Bien tenu. Respire, la suivante arrive.'),
    traduire('Chaque série compte. Tu construis quelque chose.'),
    traduire('C’est ça, la régularité. On garde le rythme.'),
    traduire('Solide. Reste concentré sur ta technique.'),
  ];
  return l[Math.abs(n) % l.length];
}

/** la phrase quand tu traînes entre deux séries, jamais de « frérot » (Houari, 7 décembre 2026) */
export function phraseLenteur(n: number): string {
  const l = [
    traduire('Allez, ne relâche pas. N’oublie pas tes efforts et tes sacrifices.'),
    traduire('Le repos est fini depuis un moment. On y retourne.'),
    traduire('Tu es venu pour ça. Une série de plus, maintenant.'),
  ];
  return l[Math.abs(n) % l.length];
}

/** tu traînes : aucun repos en cours, et plus de 2 minutes après la fin du repos prévu depuis ta dernière série */
export function enRetard(derniereSerie: number | null | undefined, reposSec: number, maintenant: number): boolean {
  if (!derniereSerie) return false;
  return maintenant - derniereSerie > (Math.max(0, reposSec) + 120) * 1000;
}

/** ta série face à la dernière fois : mieux (plus lourd, ou autant avec plus de répétitions), pareil, ou moins */
export type Comparaison = 'mieux' | 'pareil' | 'moins';
export function comparerSerie(poids: number, reps: number, avantPoids?: number, avantReps?: number): Comparaison | null {
  if (typeof avantPoids !== 'number' || typeof avantReps !== 'number' || !(avantPoids > 0 || avantReps > 0)) return null;
  if (poids > avantPoids + 0.001 || (Math.abs(poids - avantPoids) < 0.001 && reps > avantReps)) return 'mieux';
  if (Math.abs(poids - avantPoids) < 0.001 && reps === avantReps) return 'pareil';
  return 'moins';
}


/**
 * 7 décembre 2026 (Houari : « je veux que le coach me dise un peu plus de choses, c'est super important ») :
 * ce que le coach te dit pendant le repos, en plus de sa phrase : ta série face à la dernière fois, et ce qui reste.
 * charge : la charge déjà mise en forme (« 25 kg »), ou null au poids du corps.
 */
export function bilanSerie(o: {
  poids: number;
  reps: number;
  avantPoids?: number;
  avantReps?: number;
  charge: (kg: number) => string;
  restantes: number;
}): string[] {
  const out: string[] = [];
  const { poids, reps, avantPoids, avantReps, charge } = o;
  const comp = comparerSerie(poids, reps, avantPoids, avantReps);
  if (comp) {
    const avant = (avantPoids ?? 0) > 0 ? `${charge(avantPoids ?? 0)} × ${avantReps}` : traduire('{0} répétitions', avantReps ?? 0);
    if (comp === 'mieux') out.push(traduire('Mieux que la dernière fois ({0}). Tu progresses.', avant));
    else if (comp === 'pareil') out.push(traduire('Comme la dernière fois ({0}). La prochaine, vise une répétition de plus.', avant));
    else out.push(traduire('Un peu sous la dernière fois ({0}). Ça arrive, garde une technique propre.', avant));
  }
  if (o.restantes === 1) out.push(traduire('Encore une série sur cet exercice : donne tout, proprement.'));
  else if (o.restantes > 1) out.push(traduire('Encore {0} séries sur cet exercice.', o.restantes));
  return out;
}
