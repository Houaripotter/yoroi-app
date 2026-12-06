/**
 * Le coach scientifique branché partout dans l'app (5 décembre 2026, Houari : « une vraie plus value »).
 *
 * Quatre endroits, une seule logique, toujours la même règle de progression :
 *  1. pendant la séance, une ligne par exercice (« La dernière fois 20 kg × 10. Aujourd'hui, tente 22,5 kg ») ;
 *  2. sur la carte « Ta prochaine séance » de l'Accueil, le conseil principal du jour ;
 *  3. à la fin de la séance, ce qui a progressé et ce qu'il faut faire la prochaine fois (3 lignes au plus) ;
 *  4. dans Progrès, section Force, le bilan complet (stagnations, séries par muscle, équilibres, sources).
 *
 * Règles et sources (seulement lib/v2/programmes/sources.ts et SOURCES_ANALYSE de analyseHistorique.ts) :
 *  - double progression : la charge monte quand le haut de la fourchette est tenu sur toutes les séries de travail,
 *    sinon une répétition de plus (Plotkin 2022 : progresser en répétitions ou en charge donne autant de muscle) ;
 *  - le pas de charge suit le matériel (pasDeCharge) ou le pas de la pile réglé pour l'exercice (pasPile.ts) ;
 *    quand ce pas ferait plus de 10 % de la charge, la fourchette s'allonge de 2 répétitions d'abord (progression.ts) ;
 *  - séries par muscle : au moins 10 par semaine (Schoenfeld 2017, Pelland 2026), au delà de 20 pas de gain net
 *    démontré (Baz-Valle 2022) ;
 *  - équilibres pousser et tirer, quadriceps et ischios : des constats, AUCUNE étude ne fixe de rapport idéal ;
 *  - « 3 séances sans progrès », « 2 séances en baisse », historique d'au moins 2 séances : règles pratiques de coach,
 *    jamais présentées comme venant d'une étude (sources vides).
 *
 * Textes : chaque phrase passe par traduire(), avec un marquage **mot** pour les mots à colorer
 * (components/yoroi/v2/ui/TexteColore.tsx). Aucun tiret dans les phrases.
 * Code pur (aucune lecture de base, aucun stockage). Testé dans __tests__/unit/coachPartout.test.ts.
 */
import { traduire } from '@/lib/i18n/tr';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { fmtNum } from '@/lib/v2/seance/format';
import { KG_PAR_LB, type UnitePoids } from '@/lib/v2/unitePoids';
import { surLaPile } from '@/lib/v2/seances/pasPile';
import {
  chargeDeTravail,
  chargeSuivante,
  pasDeCharge,
  proposer,
  proposerLibre,
  seancesDeLExo,
  REPS_EN_PLUS,
  SAUT_MAX,
  type Proposition,
  type SerieFaite,
} from '@/lib/v2/programmes/progression';
import type { ExoProgramme } from '@/lib/v2/programmes/types';
import {
  analyserExercices,
  equilibres as calculerEquilibres,
  lundiDe,
  mieux,
  niveauSeance,
  seriesTravail,
  volumeParMuscle,
  MUSCLES_SUIVIS,
  NOMS_MUSCLES,
  VOLUME_MAX,
  VOLUME_MIN,
  type Equilibres,
  type ExoAnalyse,
  type MusclesDe,
  type Niveau,
  type Objectif,
  type SeanceLue,
} from './analyseHistorique';

// ─────────────────────────────────────────────────────────────────────────────
// Objectif
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Ton objectif pour le coach, d'après tes objectifs (profilCoach : 'perte', 'muscle', 'force'...) et l'objectif du
 * programme en cours ('force', 'muscle'...). Perdre et prendre du muscle à la fois : recomposition.
 * Sans rien de connu : prise de muscle (la règle de double progression de base).
 */
export function objectifCoach(o: { objectifs?: readonly string[] | null; programme?: string | null }): Objectif {
  const l = o.objectifs ?? [];
  const perte = l.includes('perte') || l.includes('seche') || l.includes('lose');
  const muscle = l.includes('muscle') || l.includes('masse') || l.includes('gain');
  if (o.programme === 'force' || (l.includes('force') && !perte)) return 'force';
  if (perte && muscle) return 'recompo';
  if (perte) return 'perte';
  return 'masse';
}

// ─────────────────────────────────────────────────────────────────────────────
// Charges
// ─────────────────────────────────────────────────────────────────────────────

/** « 22,5 kg » ou « 50 lb » (charge stockée en kilos) */
export function texteCharge(kg: number, unite: UnitePoids): string {
  return unite === 'lb' ? traduire('{0} lb', fmtNum(Math.round((kg / KG_PAR_LB) * 10) / 10, 1)) : traduire('{0} kg', fmtNum(kg, 2));
}

/**
 * La charge suivante, en kilos, sur ton matériel :
 *  - pas de pile réglé pour l'exercice : le cran suivant de la pile (jamais la même charge) ;
 *  - en livres : environ +5 %, au pas de 5 lb (10 lb pour une machine ou une poulie), pour tomber sur un chiffre réel ;
 *  - sinon : environ +5 % au pas du matériel (chargeSuivante de progression.ts).
 */
export function chargeSuivanteMateriel(kg: number, nom: string, unite: UnitePoids, pasPile?: number | null): number {
  const pas = pasPile && pasPile > 0 ? pasPile : pasDeCharge(nom);
  if (pasPile && pasPile > 0) {
    const s = surLaPile(chargeSuivante(kg, pasPile), pasPile);
    return s > kg ? s : surLaPile(kg + pasPile, pasPile);
  }
  if (unite === 'lb') {
    const lb = kg / KG_PAR_LB;
    const pasLb = Math.max(5, Math.round(pas / KG_PAR_LB / 5) * 5);
    const n = Math.max(Math.round((lb * 1.05) / pasLb) * pasLb, Math.round(lb / pasLb) * pasLb + pasLb);
    return n * KG_PAR_LB;
  }
  return chargeSuivante(kg, pas);
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Pendant la séance : une ligne par exercice
// ─────────────────────────────────────────────────────────────────────────────

/** Historique minimal pour parler : 2 séances (règle de coach, pas d'étude) */
export const SEANCES_MIN_CONSEIL = 2;

export type TypeConseilExo = 'monte' | 'reps' | 'doucement' | 'allege' | 'pdc' | 'depart';

export type ConseilExo = {
  type: TypeConseilExo;
  nom: string;
  /** ta meilleure série à ta charge de travail, la dernière fois */
  derniere: { kg: number; reps: number };
  /** la charge du jour, en kilos (0 au poids du corps) */
  charge: number;
  /** les répétitions visées (reps, pdc ; le haut de la fourchette pour depart) */
  reps?: number;
  /** depart : le bas de la fourchette de ton objectif */
  repsMin?: number;
  /** depart : ton objectif, pour le dire en clair */
  objectif?: Objectif;
  /** ids de lib/v2/programmes/sources.ts ; vide pour une règle de coach */
  sources: string[];
};

export type EntreeConseilExo = {
  nom: string;
  /** tes séances passées sur l'exercice, de la plus récente à la plus ancienne (seancesDeLExo) */
  dernieres: SerieFaite[][];
  unite: UnitePoids;
  /** le pas de la pile gardé pour cet exercice (pasPile.ts), en kilos */
  pasPile?: number | null;
  objectif?: Objectif;
  /** exercice du programme : la décision du programme (proposer), pour dire la même chose que les séries préremplies */
  programme?: Pick<Proposition, 'raison' | 'nouvelleCharge'> & { repsMax: number };
  /** hors programme : la fourchette conseillée pour ton objectif (repsConseillees) */
  fourchette?: { min: number; max: number } | null;
};

const travailDe = (s: SerieFaite[]) => {
  const w = chargeDeTravail(s);
  return s.filter((x) => (Number(x.weight) || 0) === w && (Number(x.reps) || 0) > 0);
};
const niveauDe = (s: SerieFaite[]): Niveau => niveauSeance(s.map((x) => ({ kg: Number(x.weight) || 0, reps: Math.round(Number(x.reps) || 0) })).filter((x) => x.reps > 0));

/** En baisse depuis 2 séances : les deux dernières sous la séance d'avant (règle de coach) */
export function enBaisseDeuxSeances(dernieres: SerieFaite[][]): boolean {
  const r = dernieres.filter((s) => s && s.length > 0);
  if (r.length < 3) return false;
  const [a, b, c] = r.map(niveauDe);
  return c.reps > 0 && mieux(c, a) && mieux(c, b);
}

/** Le conseil du jour pour un exercice, null si l'historique est trop court ou s'il n'y a rien d'utile à dire */
export function conseilExo(e: EntreeConseilExo): ConseilExo | null {
  const r = e.dernieres.filter((s) => s && s.length > 0);
  // 6 décembre 2026 (Houari : « le coach doit me dire quel poids et combien de répétitions, selon mon objectif ») :
  // première fois sur l'exercice, sans historique : la fourchette de ton objectif, et une charge qui te laisse
  // 2 répétitions en réserve (Refalo 2023, Steele 2017). Une seule séance : on attend la deuxième, comme avant.
  if (r.length === 0) {
    const max = e.fourchette?.max ?? e.programme?.repsMax ?? null;
    if (!max) return null;
    const min = e.fourchette?.min ?? Math.max(1, max - 2);
    return { type: 'depart', nom: e.nom, derniere: { kg: 0, reps: 0 }, charge: 0, reps: max, repsMin: min, objectif: e.objectif, sources: ['refalo2023', 'steele2017rir'] };
  }
  if (r.length < SEANCES_MIN_CONSEIL) return null;
  const derniere = r[0];
  const w = chargeDeTravail(derniere);
  const travail = travailDe(derniere);
  if (!travail.length) return null;
  const best = travail.reduce((m, s) => Math.max(m, Number(s.reps) || 0), 0);
  const der = { kg: w, reps: best };
  const base = { nom: e.nom, derniere: der };
  const baisse = enBaisseDeuxSeances(r);

  // programme : la décision du programme, telle quelle (les séries préremplies disent la même chose)
  if (e.programme) {
    const p = e.programme;
    if (p.raison === 'baisse' && p.nouvelleCharge) return { ...base, type: 'allege', charge: p.nouvelleCharge, sources: [] };
    if (baisse && (p.raison === 'garde' || p.raison === 'monte')) return { ...base, type: 'doucement', charge: w, sources: [] };
    if (p.raison === 'monte' && p.nouvelleCharge) return { ...base, type: 'monte', charge: p.nouvelleCharge, sources: ['plotkin2022'] };
    if (p.raison === 'garde') return { ...base, type: 'reps', charge: w, reps: Math.min(p.repsMax, Math.max(best + (best < p.repsMax ? 1 : 0), 1)), sources: ['plotkin2022'] };
    if (p.raison === 'poids_du_corps' && w === 0) return { ...base, type: 'pdc', charge: 0, reps: Math.min(p.repsMax, best + 1), sources: ['plotkin2022'] };
    return null;
  }

  // poids du corps : une répétition de plus
  if (w === 0) {
    if (baisse) return { ...base, type: 'doucement', charge: 0, sources: [] };
    return { ...base, type: 'pdc', charge: 0, reps: best + 1, sources: ['plotkin2022'] };
  }
  if (baisse) return { ...base, type: 'doucement', charge: w, sources: [] };

  // hors programme, sans fourchette connue : la règle de séance libre de progression.ts
  if (!e.fourchette) {
    const l = proposerLibre(r, e.nom);
    if (!l) return null;
    return l.raison === 'monte'
      ? { ...base, type: 'monte', charge: chargeSuivanteMateriel(w, e.nom, e.unite, e.pasPile), sources: ['plotkin2022'] }
      : { ...base, type: 'reps', charge: w, reps: l.reps, sources: ['plotkin2022'] };
  }

  // double progression sur la fourchette conseillée (Plotkin 2022)
  const suivante = chargeSuivanteMateriel(w, e.nom, e.unite, e.pasPile);
  const haut = (suivante - w) / w > SAUT_MAX ? e.fourchette.max + REPS_EN_PLUS : e.fourchette.max;
  const tenu = (s: SerieFaite[]) => {
    const t = travailDe(s);
    return t.length > 0 && t.every((x) => (Number(x.reps) || 0) >= haut);
  };
  // en perte de poids : garder sa charge est déjà une réussite, on ne monte qu'après deux séances au haut
  const monte = e.objectif === 'perte' ? tenu(derniere) && chargeDeTravail(r[1]) === w && tenu(r[1]) : tenu(derniere);
  if (monte) return { ...base, type: 'monte', charge: suivante, sources: ['plotkin2022'] };
  return { ...base, type: 'reps', charge: w, reps: Math.min(haut, Math.max(e.fourchette.min, best + (best < haut ? 1 : 0))), sources: ['plotkin2022'] };
}

/** La ligne affichée sous l'exercice, avec **mots** à colorer */
export function phraseConseilExo(c: ConseilExo, unite: UnitePoids): string {
  const dk = texteCharge(c.derniere.kg, unite);
  const ck = texteCharge(c.charge, unite);
  switch (c.type) {
    case 'depart': {
      const fourchette = c.repsMin && c.repsMin < (c.reps ?? 0) ? traduire('{0} à {1}', c.repsMin, c.reps ?? c.repsMin) : String(c.reps ?? '');
      const pour = c.objectif === 'perte' ? traduire('Pour sécher en gardant ton muscle : ') : c.objectif === 'force' ? traduire('Pour la force : ') : c.objectif === 'masse' ? traduire('Pour prendre du muscle : ') : '';
      return traduire('{0}vise **{1}** répétitions. Choisis une charge qui te laisse **2 répétitions** en réserve.', pour, fourchette);
    }
    case 'monte':
      return traduire('La dernière fois **{0} × {1}**. Aujourd’hui, tente **{2}**.', dk, c.derniere.reps, ck);
    case 'reps':
      return traduire('La dernière fois **{0} × {1}**. Reste à **{2}**, vise **{3}** répétitions.', dk, c.derniere.reps, ck, c.reps ?? c.derniere.reps);
    case 'allege':
      return traduire('Deux séances difficiles à **{0}**. On allège à **{1}** pour repartir propre.', dk, ck);
    case 'pdc':
      return traduire('La dernière fois **{0}** répétitions. Aujourd’hui, vise **{1}**.', c.derniere.reps, c.reps ?? c.derniere.reps + 1);
    case 'doucement':
    default:
      return c.charge > 0
        ? traduire('Les deux dernières fois, c’était un peu en dessous. Reste à **{0}**, sans forcer : ça revient.', ck)
        : traduire('Les deux dernières fois, c’était un peu en dessous. Garde **{0}** répétitions, sans forcer : ça revient.', c.derniere.reps);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Accueil : le conseil principal de ta prochaine séance
// ─────────────────────────────────────────────────────────────────────────────

type SeancesProgression = Parameters<typeof seancesDeLExo>[0];

/**
 * Le conseil principal de la prochaine séance du programme : une montée de charge d'abord, puis un exercice en
 * baisse (à prendre doucement), puis une répétition à aller chercher. null si l'historique est trop court partout.
 */
export function conseilProchaineSeance(
  exos: readonly ExoProgramme[],
  trainings: SeancesProgression,
  o: { unite: UnitePoids; pasPile?: (nom: string) => number | null },
): ConseilExo | null {
  const tous: ConseilExo[] = [];
  for (const e of exos) {
    if (e.minutes || e.secondes) continue;
    const dernieres = seancesDeLExo(trainings, e.nom, 4);
    const prop = proposer(e, dernieres);
    const c = conseilExo({ nom: e.nom, dernieres, unite: o.unite, pasPile: o.pasPile?.(e.nom) ?? null, programme: { raison: prop.raison, nouvelleCharge: prop.nouvelleCharge, repsMax: prop.repsMax ?? e.repsMax } });
    if (c) tous.push(c);
  }
  const ordre: TypeConseilExo[] = ['monte', 'doucement', 'allege', 'reps', 'pdc'];
  for (const t of ordre) {
    const c = tous.find((x) => x.type === t);
    if (c) return c;
  }
  return null;
}

/** « Coach : Squat Avant, tente 22,5 kg. » (nomAffiche : le nom traduit de l'exercice) */
export function phraseCoachAccueil(c: ConseilExo, nomAffiche: string, unite: UnitePoids): string {
  const ck = texteCharge(c.charge, unite);
  switch (c.type) {
    case 'monte':
      return traduire('Coach : **{0}**, tente **{1}**.', nomAffiche, ck);
    case 'doucement':
      return c.charge > 0 ? traduire('Coach : **{0}**, reste à **{1}** sans forcer.', nomAffiche, ck) : traduire('Coach : **{0}**, prends le sans forcer.', nomAffiche);
    case 'allege':
      return traduire('Coach : **{0}**, on allège à **{1}** pour repartir propre.', nomAffiche, ck);
    case 'pdc':
      return traduire('Coach : **{0}**, vise **{1}** répétitions.', nomAffiche, c.reps ?? c.derniere.reps + 1);
    case 'reps':
    default:
      return traduire('Coach : **{0}**, vise **{1}** répétitions à **{2}**.', nomAffiche, c.reps ?? c.derniere.reps, ck);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Fin de séance : ce qui a progressé, ce qu'il faut faire la prochaine fois
// ─────────────────────────────────────────────────────────────────────────────

export type LigneFin =
  | { type: 'record'; nom: string; kg: number; reps: number }
  | { type: 'reps_en_plus'; nom: string; kg: number; plus: number }
  | { type: 'prochaine'; conseil: ConseilExo };

/**
 * Bilan de fin de séance (3 lignes au plus) : un record ou des répétitions en plus (comparé à la dernière fois sur
 * l'exercice, à la même charge), puis le conseil pour la prochaine fois sur le premier exercice qui en a un.
 * `seance` : la séance terminée ; `avant` : toutes tes autres séances.
 */
export function bilanFinSeance(
  seance: SeanceLue,
  avant: readonly SeanceLue[],
  o: {
    unite: UnitePoids;
    objectif?: Objectif;
    fourchette?: (nom: string, muscle?: string) => { min: number; max: number } | null;
    pasPile?: (nom: string) => number | null;
    /** l'exercice dans ton programme en cours : la prochaine fois suit alors la règle du programme (proposer) */
    exoProgramme?: (nom: string) => ExoProgramme | null;
    max?: number;
  },
): LigneFin[] {
  const max = o.max ?? 3;
  const jour = String(seance.date ?? '').slice(0, 10);
  const anciennes = avant.filter((t) => t && t !== seance && String(t.date ?? '').slice(0, 10) <= jour && (t.id === undefined || t.id !== seance.id));
  const exos = lireExos(seance);
  const progres: LigneFin[] = [];
  const prochaines: LigneFin[] = [];
  for (const e of exos) {
    const series = seriesTravail(e);
    if (!series.length) continue;
    const auj = niveauSeance(series);
    const passees = seancesDeLExo(anciennes as SeancesProgression, e.name, 6);
    if (!passees.length) continue;
    const niveaux = passees.map(niveauDe);
    const record = niveaux.reduce((b, n) => (mieux(n, b) ? n : b), niveaux[0]);
    if (auj.kg > 0 && mieux(auj, record) && auj.kg >= record.kg) progres.push({ type: 'record', nom: e.name, kg: auj.kg, reps: auj.reps });
    else if (niveaux[0].kg === auj.kg && auj.total > niveaux[0].total) progres.push({ type: 'reps_en_plus', nom: e.name, kg: auj.kg, plus: auj.total - niveaux[0].total });
    const dernieres: SerieFaite[][] = [series.map((s) => ({ weight: s.kg, reps: s.reps })), ...passees];
    const ep = o.exoProgramme?.(e.name) ?? null;
    const prop = ep ? proposer(ep, dernieres) : null;
    const c = conseilExo({
      nom: e.name,
      dernieres,
      unite: o.unite,
      objectif: o.objectif,
      pasPile: o.pasPile?.(e.name) ?? null,
      ...(ep && prop ? { programme: { raison: prop.raison, nouvelleCharge: prop.nouvelleCharge, repsMax: prop.repsMax ?? ep.repsMax } } : { fourchette: o.fourchette?.(e.name, e.muscle_group) ?? null }),
    });
    if (c && (c.type === 'monte' || c.type === 'doucement')) prochaines.push({ type: 'prochaine', conseil: c });
  }
  // les records d'abord, puis les répétitions en plus ; une ligne pour la prochaine fois si elle existe
  progres.sort((a, b) => (a.type === b.type ? 0 : a.type === 'record' ? -1 : 1));
  const lignesProchaine = prochaines.sort((a, b) => ((a as { conseil: ConseilExo }).conseil.type === 'monte' ? -1 : 1) - ((b as { conseil: ConseilExo }).conseil.type === 'monte' ? -1 : 1)).slice(0, 1);
  return [...progres.slice(0, max - lignesProchaine.length), ...lignesProchaine].slice(0, max);
}

function lireExos(t: SeanceLue): { name: string; muscle_group?: string; setsData?: { weight?: number; reps?: number; type?: string }[]; sets?: number; reps?: number; weight?: number }[] {
  let l: unknown = t.exercises as unknown;
  if (typeof l === 'string') {
    try {
      l = JSON.parse(l);
    } catch {
      l = [];
    }
  }
  return Array.isArray(l) ? (l as { name?: unknown }[]).filter((e) => !!e && typeof e.name === 'string') as never[] : [];
}

export function phraseLigneFin(l: LigneFin, nomAffiche: (nom: string) => string, unite: UnitePoids): string {
  if (l.type === 'record') return traduire('Record sur **{0}** : **{1} × {2}**.', nomAffiche(l.nom), texteCharge(l.kg, unite), l.reps);
  if (l.type === 'reps_en_plus') return traduire('**{0}** : **{1}** répétitions de plus qu’à la dernière séance, à **{2}**.', nomAffiche(l.nom), l.plus, texteCharge(l.kg, unite));
  const c = l.conseil;
  if (c.type === 'monte') return traduire('La prochaine fois, **{0}** : tente **{1}**.', nomAffiche(c.nom), texteCharge(c.charge, unite));
  return traduire('La prochaine fois, **{0}** : garde ta charge, sans forcer.', nomAffiche(c.nom));
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Progrès, section Force : le bilan complet
// ─────────────────────────────────────────────────────────────────────────────

export type VerdictVolume = 'bas' | 'cible' | 'haut';

export type LigneMuscle = {
  muscle: string;
  /** séries cette semaine (lundi à aujourd'hui), secondaires pour moitié */
  semaine: number;
  /** moyenne des 4 dernières semaines complètes, secondaires pour moitié */
  moyenne: number;
  /** verdict sur la moyenne (une semaine en cours ne juge rien) */
  verdict: VerdictVolume;
};

/**
 * 5 décembre 2026 (assistant, « Pourquoi ? ») : `chiffres`, les vrais chiffres derrière le conseil, pour expliquer la
 * raison en 2 ou 3 phrases (lib/v2/coach/pourquoiCoach.ts, pourquoiConseilBilan).
 */
export type ChiffresBilan = {
  type: 'stagne' | 'baisse';
  nom: string;
  /** séances sans progrès (stagne) */
  seances: number;
  kg: number;
  reps: number;
  seriesALaCharge: number;
  poidsDuCorps: boolean;
  objectif: Objectif;
  /** la charge suivante proposée (stagne, avec au moins 2 séries à la charge) */
  suivante?: number;
};
export type ConseilBilan = { texte: string; sources: string[]; regleDeCoach?: boolean; chiffres?: ChiffresBilan };

export type BilanForce = {
  stagnations: ConseilBilan[];
  muscles: LigneMuscle[];
  equilibres: Equilibres;
  textesEquilibres: string[];
  /** assez de séances pour un bilan */
  pret: boolean;
};

/** Séries par muscle de la semaine en cours (lundi à aujourd'hui), secondaires comptés pour moitié */
export function seriesSemaineEnCours(seances: readonly SeanceLue[], aujourdhui: string, musclesDe: MusclesDe): Record<string, number> {
  const lundi = lundiDe(aujourdhui);
  const out: Record<string, number> = {};
  for (const t of seances) {
    const d = String(t?.date ?? '').slice(0, 10);
    if (d < lundi || d > aujourdhui) continue;
    for (const e of lireExos(t)) {
      const n = seriesTravail(e).length;
      if (!n) continue;
      const m = musclesDe(e.name, e.muscle_group);
      if (!m) continue;
      for (const id of new Set(m.principaux)) out[id] = (out[id] ?? 0) + n;
      for (const id of new Set(m.secondaires)) if (!m.principaux.includes(id)) out[id] = (out[id] ?? 0) + n / 2;
    }
  }
  return out;
}

export function verdictVolume(moyenne: number): VerdictVolume {
  return moyenne < VOLUME_MIN ? 'bas' : moyenne > VOLUME_MAX ? 'haut' : 'cible';
}

/** La consigne pour débloquer un exercice qui stagne, selon l'objectif (même règle que conseilStagnation) */
export function phraseStagnation(e: ExoAnalyse, objectif: Objectif, unite: UnitePoids, nomAffiche: string, pasPile?: number | null): ConseilBilan {
  const c = phraseStagnationSeule(e, objectif, unite, nomAffiche, pasPile);
  const suivante = !e.poidsDuCorps && objectif !== 'perte' && e.dernier.seriesALaCharge >= 2 ? chargeSuivanteMateriel(e.dernier.kg, e.nom, unite, pasPile) : undefined;
  return { ...c, chiffres: { type: 'stagne', nom: nomAffiche, seances: e.seancesSansProgres, kg: e.dernier.kg, reps: e.dernier.reps, seriesALaCharge: e.dernier.seriesALaCharge, poidsDuCorps: e.poidsDuCorps, objectif, ...(suivante ? { suivante } : {}) } };
}

function phraseStagnationSeule(e: ExoAnalyse, objectif: Objectif, unite: UnitePoids, nomAffiche: string, pasPile?: number | null): ConseilBilan {
  const n = e.seancesSansProgres;
  const { kg: w, reps, seriesALaCharge } = e.dernier;
  if (e.poidsDuCorps) {
    return { texte: traduire('**{0}** bloque depuis **{1}** séances à **{2}** répétitions. Ajoute une répétition par série, ou passe à une version plus dure.', nomAffiche, n, reps), sources: ['plotkin2022'], regleDeCoach: true };
  }
  const ck = texteCharge(w, unite);
  if (objectif === 'perte') {
    return { texte: traduire('**{0}** tient à **{1} × {2}** depuis **{3}** séances. En perte de poids, c’est déjà une réussite : garde ta charge et vise une répétition de plus.', nomAffiche, ck, reps, n), sources: ['helms2014', 'garthe2011'], regleDeCoach: true };
  }
  const suivante = chargeSuivanteMateriel(w, e.nom, unite, pasPile);
  if (seriesALaCharge >= 2) {
    return { texte: traduire('**{0}** bloque depuis **{1}** séances à **{2} × {3}**. Tu tiens tes répétitions : passe à **{4}**, ou fais d’abord **{5}** séries de **{6}** avant de monter.', nomAffiche, n, ck, reps, texteCharge(suivante, unite), Math.max(3, seriesALaCharge), reps + 2), sources: ['plotkin2022'], regleDeCoach: true };
  }
  return { texte: traduire('**{0}** bloque depuis **{1}** séances à **{2} × {3}**. Garde **{2}** et vise **{4}** répétitions sur chaque série, puis monte la charge.', nomAffiche, n, ck, reps, reps + 2), sources: ['plotkin2022'], regleDeCoach: true };
}

/** Le bilan complet de la section Force */
export function bilanForce(
  seances: readonly SeanceLue[],
  o: { objectif: Objectif; aujourdhui: string; musclesDe: MusclesDe; unite: UnitePoids; nomAffiche?: (nom: string) => string; pasPile?: (nom: string) => number | null; maxStagnations?: number },
): BilanForce {
  const nomA = (n: string) => sansTiret(o.nomAffiche ? o.nomAffiche(n) : n);
  const exos = analyserExercices(seances, o.aujourdhui);
  const stagnent = exos.filter((e) => e.tendance === 'stagne').sort((a, b) => b.seancesSansProgres - a.seancesSansProgres);
  const baissent = exos.filter((e) => e.tendance === 'baisse');
  const stagnations: ConseilBilan[] = [
    ...baissent.slice(0, 2).map((e) => ({
      texte: traduire('**{0}** est un peu en dessous depuis **2** séances. Pas de hausse pour l’instant : regarde ton sommeil et ta semaine, ça revient.', nomA(e.nom)),
      sources: [],
      regleDeCoach: true,
      chiffres: { type: 'baisse' as const, nom: nomA(e.nom), seances: 2, kg: e.dernier.kg, reps: e.dernier.reps, seriesALaCharge: e.dernier.seriesALaCharge, poidsDuCorps: e.poidsDuCorps, objectif: o.objectif },
    })),
    ...stagnent.slice(0, o.maxStagnations ?? 4).map((e) => phraseStagnation(e, o.objectif, o.unite, nomA(e.nom), o.pasPile?.(e.nom))),
  ];
  const vol = volumeParMuscle(seances, o.aujourdhui, o.musclesDe);
  const semaine = seriesSemaineEnCours(seances, o.aujourdhui, o.musclesDe);
  const muscles: LigneMuscle[] = (MUSCLES_SUIVIS as readonly string[]).map((m) => {
    const v = vol.find((x) => x.muscle === m);
    const moyenne = v?.seriesFractionnaires ?? 0;
    return { muscle: m, semaine: Math.round((semaine[m] ?? 0) * 10) / 10, moyenne, verdict: verdictVolume(moyenne) };
  });
  const eq = calculerEquilibres(vol);
  const textesEquilibres: string[] = [];
  if (eq.pousseeTirage !== null) textesEquilibres.push(phraseRapport('pousser', eq.pousseeTirage));
  if (eq.quadricepsIschios !== null) textesEquilibres.push(phraseRapport('quadri', eq.quadricepsIschios));
  const pret = exos.some((e) => e.seances >= 3);
  return { stagnations, muscles, equilibres: eq, textesEquilibres, pret };
}

/** Un rapport dit comme un constat (aucune étude ne fixe de rapport idéal) */
export function phraseRapport(quoi: 'pousser' | 'quadri', r: number): string {
  const v = fmtNum(r, 1);
  const proche = r >= 0.67 && r <= 1.5;
  if (quoi === 'pousser') {
    return proche
      ? traduire('Pousser et tirer : **{0}** pour 1. **Équilibré**.', v)
      : r > 1.5
        ? traduire('Pousser et tirer : **{0}** pour 1. Tu pousses **bien plus** que tu ne tires.', v)
        : traduire('Pousser et tirer : **{0}** pour 1. Tu tires **bien plus** que tu ne pousses.', v);
  }
  return proche
    ? traduire('Quadriceps et ischios : **{0}** pour 1. **Équilibré**.', v)
    : r > 1.5
      ? traduire('Quadriceps et ischios : **{0}** pour 1. Tes ischios travaillent **bien moins**.', v)
      : traduire('Quadriceps et ischios : **{0}** pour 1. Tes quadriceps travaillent **bien moins**.', v);
}

/** Nom du muscle à afficher */
export function nomMuscle(id: string): string {
  switch (id) {
    case 'pectoraux': return traduire('Pectoraux');
    case 'dorsaux': return traduire('Dos');
    case 'deltoide_ant': return traduire('Épaules');
    case 'deltoide_post': return traduire('Arrière d’épaules');
    case 'triceps': return traduire('Triceps');
    case 'biceps': return traduire('Biceps');
    case 'quadriceps': return traduire('Quadriceps');
    case 'ischio_jambiers': return traduire('Ischios');
    case 'fessiers': return traduire('Fessiers');
    case 'mollets': return traduire('Mollets');
    default: return NOMS_MUSCLES[id] ?? id;
  }
}

/** Sources de la section volume (séries par muscle) */
export const SOURCES_VOLUME = ['schoenfeld2017volume', 'pelland2026', 'bazvalle2022'] as const;
