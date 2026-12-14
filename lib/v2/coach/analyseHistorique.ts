/**
 * Analyse de ton historique de musculation (5 décembre 2026, agent coach de nuit).
 *
 * À partir des séances enregistrées dans l'app (type Training de lib/database.ts, pas d'un fichier importé), YOROI
 * calcule ce que tu as vraiment fait et en tire des conseils concrets, chiffrés, avec leurs sources :
 *  - chaque exercice : meilleure série, maximum estimé (Epley et Brzycki), séances sans progrès, baisse, nouveau,
 *    abandonné ;
 *  - séries par muscle et par semaine, en comptant les muscles secondaires pour moitié (méthode « fractionnaire »,
 *    celle qui colle le mieux aux données dans Pelland 2026) ;
 *  - jours par semaine où chaque muscle travaille ;
 *  - équilibres poussée et tirage, quadriceps et ischios, haut et bas du corps ;
 *  - régularité (séances par semaine, séance la plus souvent sautée) ;
 *  - conseils selon ton objectif : perte de poids, prise de masse, force, recomposition.
 *
 * Règles et seuils, chacun avec sa source vérifiée (SOURCES_ANALYSE plus bas). Ce qui n'est PAS prouvé est dit :
 *  - « 3 séances sans progrès » est une règle pratique de coach, pas un seuil tiré d'une étude ;
 *  - les rapports poussée/tirage ou quadriceps/ischios sont affichés comme des constats, sans cible prouvée.
 *
 * Code pur : aucune lecture de base, aucun stockage, aucun réseau. Les muscles de chaque exercice viennent d'une
 * fonction passée en option (musclesDe) : dans l'app, brancher musclesExercice de lib/v2/seances/musclesExercices.ts
 * avec adapterMusclesExercice (plus bas). Testé dans __tests__/unit/analyseHistorique.test.ts.
 *
 * TEXTES : les phrases sont écrites en français dans GABARITS. Elles ne passent pas encore par traduire() parce que
 * les dictionnaires des autres langues n'ont pas été remplis cette nuit (interdit de toucher lib/i18n/dict). Avant de
 * les afficher : remplacer chaque gabarit par un appel traduire('…') écrit en dur, puis lancer
 * python3 scripts/i18n/langues.py etat (voir scripts/i18n/LISEZMOI.md).
 */
import type { Training } from '@/lib/database';
import { pasDeCharge } from '@/lib/v2/programmes/progression';
import { aTraduire } from '@/lib/i18n/marqueur';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type Objectif = 'perte' | 'masse' | 'force' | 'recompo';

/** Ce qu'il faut d'une séance enregistrée */
export type SeanceLue = Pick<Training, 'date' | 'exercises'> & Partial<Pick<Training, 'id' | 'notes' | 'duration_minutes' | 'duration' | 'sport'>>;

/** Muscles d'un exercice : ids de lib/v2/seances/muscles.ts (pectoraux, dorsaux, ischio_jambiers...) */
export type MusclesDe = (nom: string, groupe?: string) => { principaux: string[]; secondaires: string[] } | null;

export type Pesee = { date: string; kg: number };

export type OptionsAnalyse = {
  objectif: Objectif;
  /** AAAA-MM-JJ */
  aujourdhui: string;
  musclesDe?: MusclesDe;
  /** tes pesées, pour le rythme de perte ou de prise */
  pesees?: readonly Pesee[];
};

export type SerieTravail = { kg: number; reps: number };

export type Tendance = 'progres' | 'stagne' | 'baisse' | 'nouveau' | 'abandonne' | 'stable';

export type ExoAnalyse = {
  cle: string;
  nom: string;
  seances: number;
  premiere: string;
  derniere: string;
  poidsDuCorps: boolean;
  /** la meilleure séance (charge la plus lourde, puis le plus de répétitions à cette charge) */
  meilleure: { kg: number; reps: number; date: string };
  /** la dernière séance : charge de travail, répétitions à cette charge (la plus haute), nombre de séries à cette charge */
  dernier: { kg: number; reps: number; seriesALaCharge: number; date: string };
  /** maximum estimé sur une répétition, meilleure série jusqu'à 12 répétitions ; 0 au poids du corps */
  max1Epley: number;
  /** Brzycki, seulement jusqu'à 10 répétitions (au delà, 0) */
  max1Brzycki: number;
  /** séances faites depuis le dernier progrès, sans le battre */
  seancesSansProgres: number;
  /** date du dernier progrès */
  dernierProgres: string;
  tendance: Tendance;
};

export type VolumeMuscle = {
  muscle: string;
  /** séries par semaine, secondaires comptés pour moitié (moyenne des semaines complètes regardées) */
  seriesFractionnaires: number;
  /** séries par semaine où ce muscle est principal */
  seriesDirectes: number;
  /** jours par semaine avec au moins 2 séries directes */
  joursParSemaine: number;
};

export type Equilibres = {
  /** séries directes de poussée / de tirage (haut du corps) */
  pousseeTirage: number | null;
  quadricepsIschios: number | null;
  hautBas: number | null;
};

export type Regularite = {
  semainesRegardees: number;
  seancesParSemaine: number;
  semainesSansSeance: number;
  /** séances nommées (première ligne des notes, comme l'import Hevy) : combien de fois chacune */
  parNom: { nom: string; fois: number }[];
  dureeMoyenneMin: number | null;
};

export type TypeConseil =
  | 'stagnation'
  | 'baisse'
  | 'volume_bas'
  | 'volume_haut'
  | 'frequence'
  | 'seance_sautee'
  | 'nouveau'
  | 'abandonne'
  | 'equilibre'
  | 'semaine_legere'
  | 'rythme_poids'
  | 'proteines';

export type Conseil = {
  type: TypeConseil;
  /** 1 = le plus important */
  priorite: 1 | 2 | 3;
  texte: string;
  /** ids de SOURCES_ANALYSE */
  sources: string[];
};

export type Analyse = {
  exercices: ExoAnalyse[];
  volume: VolumeMuscle[];
  equilibres: Equilibres;
  regularite: Regularite;
  conseils: Conseil[];
};

// ─────────────────────────────────────────────────────────────────────────────
// Sources : chacune relue en ligne le 5 décembre 2026 (résumé ou texte), avec ce qu'elle dit VRAIMENT
// ─────────────────────────────────────────────────────────────────────────────

export type SourceAnalyse = { id: string; ref: string; lien: string; ceQuElleDit: string };

export const SOURCES_ANALYSE: SourceAnalyse[] = [
  {
    id: 'schoenfeld2017volume',
    ref: 'Schoenfeld BJ, Ogborn D, Krieger JW. Journal of Sports Sciences 2017;35(11):1073-1082',
    lien: 'https://doi.org/10.1080/02640414.2016.1210197',
    ceQuElleDit: 'Chaque série en plus par semaine donne un peu plus de muscle (environ 0,37 % par série). Les catégories moins de 5, 5 à 9, 10 et plus ne montrent qu’une tendance (p = 0,074), pas une preuve nette.',
  },
  {
    id: 'pelland2026',
    ref: 'Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC. Sports Medicine 2026;56(2):481-505',
    lien: 'https://doi.org/10.1007/s40279-025-02344-w',
    ceQuElleDit: '67 études, 2 058 personnes. Plus de séries, plus de muscle et de force, avec des gains qui ralentissent. Compter les séries indirectes pour moitié colle le mieux aux données. La fréquence aide la force, presque pas le muscle.',
  },
  {
    id: 'bazvalle2022',
    ref: 'Baz-Valle E, Balsalobre-Fernández C, Alix-Fages C, Santos-Concejero J. Journal of Human Kinetics 2022;81:199-210',
    lien: 'https://doi.org/10.2478/hukin-2022-0017',
    ceQuElleDit: 'Chez de jeunes hommes entraînés : 12 à 20 séries par muscle et par semaine. Au delà de 20, pas de gain net démontré, sauf pour les triceps (une seule étude, sur 7 dans la revue).',
  },
  {
    id: 'schoenfeld2016frequence',
    ref: 'Schoenfeld BJ, Ogborn D, Krieger JW. Sports Medicine 2016;46(11):1689-1697',
    lien: 'https://doi.org/10.1007/s40279-016-0543-8',
    ceQuElleDit: 'À volume égal, deux fois par semaine a donné plus de muscle qu’une fois. Trois fois contre deux : pas tranché.',
  },
  {
    id: 'refalo2023',
    ref: 'Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ. Sports Medicine 2023;53(3):649-665',
    lien: 'https://doi.org/10.1007/s40279-022-01784-y',
    ceQuElleDit: 'Aller jusqu’à l’échec ne fait pas plus de muscle que s’arrêter un peu avant.',
  },
  {
    id: 'robinson2024',
    ref: 'Robinson ZP, Pelland JC, Remmert JF, Refalo MC, Jukic I, Steele J, Zourdos MC. Sports Medicine 2024;54(9):2209-2231',
    lien: 'https://doi.org/10.1007/s40279-024-02069-2',
    ceQuElleDit: 'Plus la série finit près de l’échec, plus le muscle grossit ; pour la force, la proximité de l’échec change peu. Analyse exploratoire, répétitions en réserve estimées.',
  },
  {
    id: 'plotkin2022',
    ref: 'Plotkin D et al. PeerJ 2022;10:e14142',
    lien: 'https://doi.org/10.7717/peerj.14142',
    ceQuElleDit: '38 pratiquants entraînés, 8 semaines : ajouter des répétitions ou ajouter de la charge donne autant de muscle ; la charge donne un peu plus de force (environ 2 kg au squat).',
  },
  {
    id: 'bell2023',
    ref: 'Bell L, Strafford BW, Coleman M, Androulakis Korakakis P, Nolan D. Sports Medicine Open 2023;9:87',
    lien: 'https://doi.org/10.1186/s40798-023-00633-0',
    ceQuElleDit: 'Consensus d’entraîneurs (méthode Delphi), pas une expérience : une semaine plus légère se fait surtout en baissant le volume ; on la place souvent toutes les 4 à 6 semaines, selon la fatigue.',
  },
  {
    id: 'helms2014',
    ref: 'Helms ER, Aragon AA, Fitschen PJ. Journal of the International Society of Sports Nutrition 2014;11:20',
    lien: 'https://doi.org/10.1186/1550-2783-11-20',
    ceQuElleDit: 'Pour garder le muscle en sèche : perdre environ 0,5 à 1 % du poids par semaine. Protéines : 2,3 à 3,1 g par kilo de masse MAIGRE (pas de poids total).',
  },
  {
    id: 'garthe2011',
    ref: 'Garthe I, Raastad T, Refsnes PE, Koivisto A, Sundgot-Borgen J. International Journal of Sport Nutrition and Exercise Metabolism 2011;21(2):97-104',
    lien: 'https://doi.org/10.1123/ijsnem.21.2.97',
    ceQuElleDit: 'Athlètes en perte lente (0,7 % par semaine) : masse maigre +2,1 % et force en hausse. Perte plus rapide (1,0 % mesuré, 1,4 % visé) : masse maigre stable.',
  },
  {
    id: 'morton2018',
    ref: 'Morton RW, Murphy KT, McKellar SR et al. British Journal of Sports Medicine 2018;52(6):376-384',
    lien: 'https://doi.org/10.1136/bjsports-2017-097608',
    ceQuElleDit: 'Avec la musculation, le gain de muscle plafonne vers 1,62 g de protéines par kilo et par jour (intervalle 1,03 à 2,20) : d’où la fourchette 1,6 à 2,2 g.',
  },
  {
    id: 'iraki2019',
    ref: 'Iraki J, Fitschen P, Espinar S, Helms E. Sports 2019;7(7):154',
    lien: 'https://doi.org/10.3390/sports7070154',
    ceQuElleDit: 'Prise de masse : 10 à 20 % de calories en plus, prise de 0,25 à 0,5 % du poids par semaine (débutant, intermédiaire), 1,6 à 2,2 g de protéines par kilo.',
  },
  {
    id: 'barakat2020',
    ref: 'Barakat C, Pearson J, Escalante G, Campbell B, De Souza EO. Strength and Conditioning Journal 2020;42(5):7-21',
    lien: 'https://doi.org/10.1519/SSC.0000000000000584',
    ceQuElleDit: 'Revue : prendre du muscle et perdre du gras en même temps est documenté chez des pratiquants entraînés, avec une musculation progressive et assez de protéines.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Gabarits des phrases (français, {0} {1}... remplacés dans l'ordre)
// ─────────────────────────────────────────────────────────────────────────────

export const GABARITS = {
  stagneMonte: '{0} : {1} séances sans progrès à {2} × {3}. Tu tiens ces {3} répétitions : passe à {4}, ou fais d’abord {5} séries de {6} avant de monter.',
  stagneReps: '{0} : {1} séances sans progrès à {2} × {3}. Garde {2} et vise {4} répétitions sur chaque série, puis monte la charge.',
  stagnePoidsDuCorps: '{0} : {1} séances sans progrès à {2} répétitions. Ajoute une répétition par série, ou passe à une version plus dure (lest, tempo lent).',
  stagnePerte: '{0} : {1} séances au même niveau ({2} × {3}). En perte de poids, garder ta charge est déjà une réussite : garde-la, vise une répétition de plus, ne la baisse pas.',
  stagneForce: '{0} : {1} séances sans progrès à {2} × {3}. Pour la force, passe sur des séries plus lourdes de 5 à 8 répétitions ({4} environ), en gardant 1 à 2 répétitions en réserve.',
  baisse: '{0} : tes deux dernières séances sont sous ton niveau ({1} × {2} contre {3} × {4} le {5}). Fatigue, sommeil ou alimentation : regarde la semaine avant de forcer.',
  volumeBas: '{0} : {1} par semaine. La recherche conseille au moins 10 séries par semaine pour faire grossir un muscle : ajoute {2}, réparties sur 2 séances.',
  volumeHaut: '{0} : {1} par semaine. Au delà de 20, chaque série en plus rapporte de moins en moins : si tu manques de temps ou récupères mal, c’est ici que tu peux en enlever en premier.',
  frequence: '{0} : travaillé {1} fois par semaine en moyenne. Deux fois par semaine fait mieux qu’une à volume égal : répartis tes séries sur 2 jours.',
  seanceSautee: '{0} : faite {1} fois en {2} semaines, contre {3} pour {4}. C’est la séance qui saute le plus : si la semaine est chargée, garde-la en priorité.',
  nouveau: 'Nouveau : tu as commencé {0} il y a {1}. Note bien tes charges : la progression se juge sur 3 à 4 séances.',
  abandonne: '{0} : plus fait depuis {1} (dernière fois {2} × {3}). Si c’était voulu, rien à faire ; sinon, vérifie que le muscle a toujours assez de séries.',
  equilibrePoussee: 'Tu fais {0} fois plus de séries de poussée que de tirage. Aucune étude ne fixe de rapport idéal : c’est un constat, à garder en tête.',
  equilibreTirage: 'Tu fais {0} fois plus de séries de tirage que de poussée. Aucune étude ne fixe de rapport idéal : c’est un constat, à garder en tête.',
  equilibreJambes: 'Haut du corps : {0} séries par semaine, jambes : {1}. Tes jambes reçoivent {2} fois moins de travail que le haut.',
  semaineLegere: 'Tu t’entraînes depuis {0} semaines sans semaine légère{1}. Une semaine avec environ moitié moins de séries, mêmes charges, aide à récupérer : c’est un conseil d’entraîneurs, pas encore une preuve.',
  semaineLegereBaisse: ', et {0} exercices sont en baisse',
  rythmePerteVite: 'Tu perds {0} % de ton poids par semaine. Au delà de 1 %, tu risques de perdre du muscle : vise 0,5 à 1 % ({1} à {2} par semaine).',
  rythmePerteOk: 'Tu perds {0} % de ton poids par semaine : c’est le bon rythme pour garder ton muscle (0,5 à 1 %).',
  rythmePerteLent: 'Ton poids baisse de {0} % par semaine. Pour perdre sans fondre, vise 0,5 à 1 % ({1} à {2} par semaine).',
  rythmeMasseVite: 'Tu prends {0} % de ton poids par semaine. Au delà de 0,5 %, c’est surtout du gras : vise 0,25 à 0,5 % ({1} à {2} par semaine).',
  rythmeMasseOk: 'Tu prends {0} % de ton poids par semaine : c’est le bon rythme pour une prise de muscle propre (0,25 à 0,5 %).',
  rythmeMasseLent: 'Ton poids bouge de {0} % par semaine. Pour prendre du muscle, vise 0,25 à 0,5 % ({1} à {2} par semaine) : un léger surplus suffit.',
  proteines: 'Protéines : vise {0} à {1} g par jour (1,6 à 2,2 g par kilo).',
  proteinesRecompo: 'Recomposition : perdre du gras et prendre du muscle en même temps marche chez les pratiquants entraînés, avec une progression régulière et {0} à {1} g de protéines par jour.',
} as const;

export function formater(gabarit: string, ...params: (string | number)[]): string {
  return gabarit.replace(/\{(\d+)\}/g, (m, i) => (params[Number(i)] !== undefined ? String(params[Number(i)]) : m));
}

/** 47.5 → « 47,5 » */
export function nombre(v: number, decimales = 1): string {
  const r = Math.round(v * 10 ** decimales) / 10 ** decimales;
  return String(r).replace('.', ',');
}
export const kg = (v: number) => `${nombre(v)} kg`;
/** « 1 série », « 1,5 série », « 9 séries » */
export const texteSeries = (v: number) => `${nombre(v)} série${v >= 2 ? 's' : ''}`;

// ─────────────────────────────────────────────────────────────────────────────
// Outils
// ─────────────────────────────────────────────────────────────────────────────

export const plier = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const JOUR_MS = 86400000;
const jourMs = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
export const joursEntre = (a: string, b: string) => Math.round((jourMs(b) - jourMs(a)) / JOUR_MS);

/** Le lundi (AAAA-MM-JJ) de la semaine d'une date */
export function lundiDe(iso: string): string {
  const t = jourMs(iso);
  const jour = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - jour * JOUR_MS).toISOString().slice(0, 10);
}
const plusJours = (iso: string, n: number) => new Date(jourMs(iso) + n * JOUR_MS).toISOString().slice(0, 10);

/** Formule d'Epley, meilleure série jusqu'à 12 répétitions */
export function epley(kgv: number, reps: number): number {
  if (!(kgv > 0) || !(reps >= 1) || reps > 12) return 0;
  return reps === 1 ? kgv : kgv * (1 + reps / 30);
}
/** Formule de Brzycki, jusqu'à 10 répétitions */
export function brzycki(kgv: number, reps: number): number {
  if (!(kgv > 0) || !(reps >= 1) || reps > 10) return 0;
  return (kgv * 36) / (37 - reps);
}

function exercicesDe(t: SeanceLue): { name: string; muscle_group?: string; setsData?: { weight?: number; reps?: number; type?: string }[]; sets?: number; reps?: number; weight?: number }[] {
  const raw = t.exercises as unknown;
  let l: unknown = raw;
  if (typeof raw === 'string') {
    try {
      l = JSON.parse(raw);
    } catch {
      l = [];
    }
  }
  return Array.isArray(l) ? (l as never[]).filter((e: { name?: unknown }) => !!e && typeof e.name === 'string') : [];
}

/** Séries de travail : échauffements exclus, répétitions > 0 (une série en distance ou en durée ne compte pas) */
export function seriesTravail(e: ReturnType<typeof exercicesDe>[number]): SerieTravail[] {
  if (Array.isArray(e.setsData) && e.setsData.length) {
    return e.setsData
      .filter((s) => s && s.type !== 'warmup')
      .map((s) => ({ kg: Math.max(0, Number(s.weight) || 0), reps: Math.max(0, Math.round(Number(s.reps) || 0)) }))
      .filter((s) => s.reps > 0);
  }
  const n = Math.max(0, Math.floor(Number(e.sets) || 0));
  const reps = Math.max(0, Math.round(Number(e.reps) || 0));
  return reps > 0 ? Array.from({ length: n }, () => ({ kg: Math.max(0, Number(e.weight) || 0), reps })) : [];
}

/** Niveau d'une séance sur un exercice : charge la plus lourde, puis répétitions max à cette charge, puis total à cette charge */
export type Niveau = { kg: number; reps: number; total: number; series: number };
export function niveauSeance(series: SerieTravail[]): Niveau {
  const w = series.reduce((m, s) => Math.max(m, s.kg), 0);
  const aLaCharge = series.filter((s) => s.kg === w);
  return { kg: w, reps: aLaCharge.reduce((m, s) => Math.max(m, s.reps), 0), total: aLaCharge.reduce((a, s) => a + s.reps, 0), series: aLaCharge.length };
}
/** a fait mieux que b */
export function mieux(a: Niveau, b: Niveau): boolean {
  if (a.kg !== b.kg) return a.kg > b.kg;
  if (a.reps !== b.reps) return a.reps > b.reps;
  return a.total > b.total;
}

// ─────────────────────────────────────────────────────────────────────────────
// Réglages (règles pratiques, voir les sources pour ce qui est prouvé)
// ─────────────────────────────────────────────────────────────────────────────

/** stagnation : au moins 3 séances après le dernier progrès sans le battre (règle de coach, pas d'étude) */
export const SEANCES_STAGNATION = 3;
/** fenêtre où l'on cherche le dernier progrès (une vieille performance oubliée ne bloque pas) */
export const JOURS_FENETRE_PROGRES = 84;
/** baisse : les 2 dernières séances sous 95 % de la médiane des 3 séances d'avant (même seuil que fatigue.ts) */
export const SEUIL_BAISSE = 0.95;
/** abandonné : fait au moins 3 fois, plus fait depuis 21 jours alors que tu t'entraînes encore */
export const JOURS_ABANDON = 21;
/** nouveau : première fois il y a moins de 28 jours */
export const JOURS_NOUVEAU = 28;
/** semaines complètes regardées pour le volume */
export const SEMAINES_VOLUME = 4;
/** seuils de séries fractionnaires par muscle et par semaine */
export const VOLUME_MIN = 10;
export const VOLUME_MAX = 20;
/** muscles suivis pour le volume (ids de lib/v2/seances/muscles.ts) */
export const MUSCLES_SUIVIS = ['pectoraux', 'dorsaux', 'deltoide_ant', 'deltoide_post', 'triceps', 'biceps', 'quadriceps', 'ischio_jambiers', 'fessiers', 'mollets'] as const;
export const NOMS_MUSCLES: Record<string, string> = {
  pectoraux: 'Pectoraux', dorsaux: 'Dos', deltoide_ant: 'Épaules', deltoide_post: 'Arrière d’épaules', triceps: 'Triceps',
  biceps: 'Biceps', quadriceps: 'Quadriceps', ischio_jambiers: 'Ischios', fessiers: 'Fessiers', mollets: 'Mollets',
  trapeze: 'Trapèzes', lombaires: 'Lombaires', abdominaux: 'Abdos', obliques: 'Obliques', avant_bras: 'Avant bras',
};
const POUSSEE = new Set(['pectoraux', 'deltoide_ant', 'triceps']);
const TIRAGE = new Set(['dorsaux', 'deltoide_post', 'biceps', 'trapeze']);
const HAUT = new Set([...POUSSEE, ...TIRAGE, 'avant_bras']);
const BAS = new Set(['quadriceps', 'ischio_jambiers', 'fessiers', 'mollets']);

// ─────────────────────────────────────────────────────────────────────────────
// 1. Exercices
// ─────────────────────────────────────────────────────────────────────────────

export type Passage = { date: string; series: SerieTravail[]; niveau: Niveau };

/** Les passages de chaque exercice, du plus ancien au plus récent (lu aussi par lib/v2/coach/bulleCoach.ts) */
export function passagesParExo(seances: readonly SeanceLue[]): Map<string, { nom: string; groupe?: string; passages: Passage[] }> {
  const map = new Map<string, { nom: string; groupe?: string; passages: Passage[] }>();
  const triees = [...seances].filter((t) => typeof t?.date === 'string' && t.date.length >= 10).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const t of triees) {
    const date = t.date.slice(0, 10);
    for (const e of exercicesDe(t)) {
      const series = seriesTravail(e);
      if (!series.length) continue;
      const cle = plier(e.name);
      const entree = map.get(cle) ?? { nom: e.name.trim(), groupe: e.muscle_group, passages: [] };
      // deux fois le même exercice dans la journée : une seule séance, séries ajoutées
      const dernier = entree.passages[entree.passages.length - 1];
      if (dernier && dernier.date === date) {
        dernier.series.push(...series);
        dernier.niveau = niveauSeance(dernier.series);
      } else entree.passages.push({ date, series: [...series], niveau: niveauSeance(series) });
      entree.nom = e.name.trim();
      map.set(cle, entree);
    }
  }
  return map;
}

const maxEstimeSeance = (series: SerieTravail[], f: (k: number, r: number) => number) => series.reduce((m, s) => Math.max(m, f(s.kg, s.reps)), 0);

export function analyserExercices(seances: readonly SeanceLue[], aujourdhui: string): ExoAnalyse[] {
  const derniereSeance = seances.reduce((m, t) => (t?.date && t.date.slice(0, 10) > m ? t.date.slice(0, 10) : m), '');
  const out: ExoAnalyse[] = [];
  passagesParExo(seances).forEach((v, cle) => {
    const P = v.passages;
    const poidsDuCorps = P.every((p) => p.niveau.kg === 0);
    // meilleure séance de tous les temps
    const meilleure = P.reduce((b, p) => (mieux(p.niveau, b.niveau) ? p : b), P[0]);
    // dernier progrès, dans la fenêtre
    const fenetre = P.filter((p) => joursEntre(p.date, aujourdhui) <= JOURS_FENETRE_PROGRES);
    let ref = fenetre[0];
    let sans = 0;
    for (let i = 1; i < fenetre.length; i++) {
      if (mieux(fenetre[i].niveau, ref.niveau)) {
        ref = fenetre[i];
        sans = 0;
      } else sans += 1;
    }
    const der = P[P.length - 1];
    // baisse : les deux dernières séances sous 95 % de ton niveau HABITUEL juste avant (médiane des 3 séances
    // d'avant), maximum estimé ou répétitions au poids du corps. Pas le meilleur jour : une séance exceptionnelle
    // (pyramide plus lourde un jour) ne doit pas faire croire à une baisse.
    const valeur = (p: Passage) => (poidsDuCorps ? p.niveau.reps : maxEstimeSeance(p.series, epley));
    const avant = fenetre.slice(-5, -2).map(valeur).sort((a, b) => a - b);
    const habituel = avant.length === 3 ? avant[1] : 0;
    const deuxDernieres = fenetre.slice(-2);
    const enBaisse = habituel > 0 && deuxDernieres.length === 2 && deuxDernieres.every((p) => valeur(p) > 0 && valeur(p) < habituel * SEUIL_BAISSE);
    let tendance: Tendance = 'stable';
    if (joursEntre(P[0].date, aujourdhui) < JOURS_NOUVEAU) tendance = 'nouveau';
    else if (P.length >= 3 && derniereSeance && joursEntre(der.date, derniereSeance) >= JOURS_ABANDON) tendance = 'abandonne';
    else if (enBaisse) tendance = 'baisse';
    else if (fenetre.length >= SEANCES_STAGNATION + 1 && sans >= SEANCES_STAGNATION) tendance = 'stagne';
    else if (fenetre.length >= 2 && mieux(ref.niveau, fenetre[0].niveau)) tendance = 'progres';
    out.push({
      cle,
      nom: v.nom,
      seances: P.length,
      premiere: P[0].date,
      derniere: der.date,
      poidsDuCorps,
      meilleure: { kg: meilleure.niveau.kg, reps: meilleure.niveau.reps, date: meilleure.date },
      dernier: { kg: der.niveau.kg, reps: der.niveau.reps, seriesALaCharge: der.niveau.series, date: der.date },
      max1Epley: Math.round(Math.max(...P.map((p) => maxEstimeSeance(p.series, epley))) * 10) / 10,
      max1Brzycki: Math.round(Math.max(...P.map((p) => maxEstimeSeance(p.series, brzycki))) * 10) / 10,
      seancesSansProgres: sans,
      dernierProgres: ref?.date ?? P[0].date,
      tendance,
    });
  });
  return out.sort((a, b) => b.seances - a.seances || (a.derniere < b.derniere ? 1 : -1));
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Volume et fréquence par muscle
// ─────────────────────────────────────────────────────────────────────────────

/** Les n dernières semaines COMPLÈTES (lundis), avant la semaine d'aujourd'hui */
export function semainesCompletes(aujourdhui: string, n: number): string[] {
  const lundi = lundiDe(aujourdhui);
  return Array.from({ length: n }, (_, i) => plusJours(lundi, -7 * (n - i)));
}

export function volumeParMuscle(seances: readonly SeanceLue[], aujourdhui: string, musclesDe: MusclesDe, semaines = SEMAINES_VOLUME): VolumeMuscle[] {
  const lundis = semainesCompletes(aujourdhui, semaines);
  const debut = lundis[0];
  const fin = plusJours(lundis[lundis.length - 1], 6);
  const frac: Record<string, number> = {};
  const dir: Record<string, number> = {};
  const parJour: Record<string, Record<string, number>> = {};
  for (const t of seances) {
    const d = (t?.date ?? '').slice(0, 10);
    if (d < debut || d > fin) continue;
    for (const e of exercicesDe(t)) {
      const n = seriesTravail(e).length;
      if (!n) continue;
      const m = musclesDe(e.name, e.muscle_group);
      if (!m) continue;
      for (const id of new Set(m.principaux)) {
        frac[id] = (frac[id] ?? 0) + n;
        dir[id] = (dir[id] ?? 0) + n;
        parJour[id] = parJour[id] ?? {};
        parJour[id][d] = (parJour[id][d] ?? 0) + n;
      }
      for (const id of new Set(m.secondaires)) if (!m.principaux.includes(id)) frac[id] = (frac[id] ?? 0) + n / 2;
    }
  }
  const ids = new Set<string>([...MUSCLES_SUIVIS, ...Object.keys(frac)]);
  return Array.from(ids).map((muscle) => ({
    muscle,
    seriesFractionnaires: Math.round(((frac[muscle] ?? 0) / semaines) * 10) / 10,
    seriesDirectes: Math.round(((dir[muscle] ?? 0) / semaines) * 10) / 10,
    joursParSemaine: Math.round((Object.values(parJour[muscle] ?? {}).filter((s) => s >= 2).length / semaines) * 10) / 10,
  }));
}

export function equilibres(volume: readonly VolumeMuscle[]): Equilibres {
  const somme = (s: Set<string>) => volume.filter((v) => s.has(v.muscle)).reduce((a, v) => a + v.seriesDirectes, 0);
  const rapport = (a: number, b: number) => (a > 0 && b > 0 ? Math.round((a / b) * 100) / 100 : null);
  const v = (id: string) => volume.find((x) => x.muscle === id)?.seriesDirectes ?? 0;
  return { pousseeTirage: rapport(somme(POUSSEE), somme(TIRAGE)), quadricepsIschios: rapport(v('quadriceps'), v('ischio_jambiers')), hautBas: rapport(somme(HAUT), somme(BAS)) };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Régularité
// ─────────────────────────────────────────────────────────────────────────────

/** Le nom de la séance : la première ligne des notes (l'import Hevy y met le titre), si elle est courte */
export function nomDeSeance(t: SeanceLue): string | null {
  const l = String(t.notes ?? '').split('\n')[0].trim();
  return l && l.length <= 60 ? l : null;
}

export function regularite(seances: readonly SeanceLue[], aujourdhui: string, semaines = 8): Regularite {
  const lundis = semainesCompletes(aujourdhui, semaines);
  const parSemaine = new Map(lundis.map((l) => [l, 0]));
  const noms = new Map<string, number>();
  const durees: number[] = [];
  const muscu = seances.filter((t) => exercicesDe(t).some((e) => seriesTravail(e).length > 0));
  // semaines regardées pour les noms : depuis la première séance de musculation, au plus 26 semaines
  for (const t of muscu) {
    const d = t.date.slice(0, 10);
    const l = lundiDe(d);
    if (parSemaine.has(l)) parSemaine.set(l, (parSemaine.get(l) ?? 0) + 1);
    if (joursEntre(d, aujourdhui) <= 26 * 7) {
      const n = nomDeSeance(t);
      if (n) noms.set(n, (noms.get(n) ?? 0) + 1);
    }
    const duree = Number(t.duration_minutes ?? t.duration) || 0;
    if (duree > 0 && parSemaine.has(l)) durees.push(duree);
  }
  const valeurs = Array.from(parSemaine.values());
  return {
    semainesRegardees: semaines,
    seancesParSemaine: Math.round((valeurs.reduce((a, b) => a + b, 0) / semaines) * 10) / 10,
    semainesSansSeance: valeurs.filter((v) => v === 0).length,
    parNom: Array.from(noms.entries()).map(([nom, fois]) => ({ nom, fois })).sort((a, b) => b.fois - a.fois),
    dureeMoyenneMin: durees.length ? Math.round(durees.reduce((a, b) => a + b, 0) / durees.length) : null,
  };
}

/** Semaines d'affilée (jusqu'à la dernière complète) avec au moins une séance et sans semaine allégée (moins de 60 % des séries habituelles) */
export function semainesSansAllegement(seances: readonly SeanceLue[], aujourdhui: string): number {
  const lundis = semainesCompletes(aujourdhui, 26);
  const series = new Map(lundis.map((l) => [l, 0]));
  for (const t of seances) {
    const l = lundiDe((t?.date ?? '').slice(0, 10) || aujourdhui);
    if (series.has(l)) series.set(l, (series.get(l) ?? 0) + exercicesDe(t).reduce((a, e) => a + seriesTravail(e).length, 0));
  }
  const v = lundis.map((l) => series.get(l) ?? 0);
  const actives = v.filter((x) => x > 0).sort((a, b) => a - b);
  if (!actives.length) return 0;
  const mediane = actives[Math.floor(actives.length / 2)];
  let n = 0;
  for (let i = v.length - 1; i >= 0; i--) {
    if (v[i] === 0 || v[i] < mediane * 0.6) break;
    n += 1;
  }
  return n;
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Poids
// ─────────────────────────────────────────────────────────────────────────────

/** Variation du poids en % par semaine sur les 28 derniers jours (pente des moindres carrés), null s'il manque des pesées */
export function rythmePoids(pesees: readonly Pesee[] | undefined, aujourdhui: string): { pctSemaine: number; poids: number } | null {
  const pts = (pesees ?? []).filter((p) => p && p.kg > 0 && joursEntre(p.date.slice(0, 10), aujourdhui) <= 28 && joursEntre(p.date.slice(0, 10), aujourdhui) >= 0);
  if (pts.length < 3) return null;
  const xs = pts.map((p) => -joursEntre(p.date.slice(0, 10), aujourdhui));
  if (Math.max(...xs) - Math.min(...xs) < 14) return null;
  const n = pts.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = pts.reduce((a, p) => a + p.kg, 0) / n;
  let num = 0;
  let den = 0;
  pts.forEach((p, i) => {
    num += (xs[i] - mx) * (p.kg - my);
    den += (xs[i] - mx) ** 2;
  });
  if (den === 0) return null;
  const pente = num / den; // kg par jour
  return { pctSemaine: Math.round(((pente * 7) / my) * 1000) / 10, poids: Math.round(my * 10) / 10 };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Conseils
// ─────────────────────────────────────────────────────────────────────────────

const dureeTexte = (jours: number) => (jours < 7 ? `${jours} jours` : jours < 14 ? '1 semaine' : `${Math.floor(jours / 7)} semaines`);
const dateCourte = (iso: string) => {
  const mois = ['janv.', aTraduire('févr.'), 'mars', 'avr.', 'mai', 'juin', 'juil.', aTraduire('août'), 'sept.', 'oct.', 'nov.', aTraduire('déc.')];
  return `${Number(iso.slice(8, 10))} ${mois[Number(iso.slice(5, 7)) - 1]}`;
};

/** Le conseil pour un exercice qui stagne, selon l'objectif (double progression : répétitions d'abord, puis charge) */
export function conseilStagnation(e: ExoAnalyse, objectif: Objectif): Conseil {
  const { kg: w, reps, seriesALaCharge } = e.dernier;
  const n = e.seancesSansProgres;
  if (e.poidsDuCorps) {
    return { type: 'stagnation', priorite: 2, texte: formater(GABARITS.stagnePoidsDuCorps, e.nom, n, reps), sources: ['plotkin2022'] };
  }
  if (objectif === 'perte') {
    return { type: 'stagnation', priorite: 3, texte: formater(GABARITS.stagnePerte, e.nom, n, kg(w), reps), sources: ['helms2014', 'garthe2011'] };
  }
  const pas = pasDeCharge(e.nom);
  if (objectif === 'force') {
    // charge pour 6 répétitions à partir du maximum estimé de la dernière série (Epley inversé), arrondie au pas
    const m1 = epley(w, Math.min(reps, 12)) || w;
    const charge6 = Math.max(w + pas, Math.round(m1 / (1 + 6 / 30) / pas) * pas);
    return { type: 'stagnation', priorite: 2, texte: formater(GABARITS.stagneForce, e.nom, n, kg(w), reps, kg(charge6)), sources: ['pelland2026', 'robinson2024'] };
  }
  // masse ou recomposition : double progression
  const toutesAuHaut = seriesALaCharge >= 2;
  if (toutesAuHaut) {
    const nbSeries = Math.max(3, seriesALaCharge);
    return {
      type: 'stagnation',
      priorite: 2,
      texte: formater(GABARITS.stagneMonte, e.nom, n, kg(w), reps, kg(w + pas), nbSeries, reps + 2),
      sources: ['plotkin2022', 'robinson2024'],
    };
  }
  return { type: 'stagnation', priorite: 2, texte: formater(GABARITS.stagneReps, e.nom, n, kg(w), reps, reps + 2), sources: ['plotkin2022'] };
}

export function analyserHistorique(seances: readonly SeanceLue[], o: OptionsAnalyse): Analyse {
  const exercices = analyserExercices(seances, o.aujourdhui);
  const volume = o.musclesDe ? volumeParMuscle(seances, o.aujourdhui, o.musclesDe) : [];
  const eq = equilibres(volume);
  const reg = regularite(seances, o.aujourdhui);
  const conseils: Conseil[] = [];

  // stagnations et baisses
  for (const e of exercices) {
    if (e.tendance === 'stagne') conseils.push(conseilStagnation(e, o.objectif));
    if (e.tendance === 'nouveau') conseils.push({ type: 'nouveau', priorite: 3, texte: formater(GABARITS.nouveau, e.nom, dureeTexte(joursEntre(e.premiere, o.aujourdhui))), sources: [] });
    if (e.tendance === 'abandonne') conseils.push({ type: 'abandonne', priorite: 3, texte: formater(GABARITS.abandonne, e.nom, dateCourte(e.derniere), e.poidsDuCorps ? aTraduire('poids du corps') : kg(e.dernier.kg), e.dernier.reps), sources: [] });
    if (e.tendance === 'baisse') {
      conseils.push({
        type: 'baisse',
        priorite: 1,
        texte: formater(GABARITS.baisse, e.nom, e.poidsDuCorps ? aTraduire('poids du corps') : kg(e.dernier.kg), e.dernier.reps, e.poidsDuCorps ? aTraduire('poids du corps') : kg(e.meilleure.kg), e.meilleure.reps, dateCourte(e.meilleure.date)),
        sources: [],
      });
    }
  }

  // volume par muscle (seulement si l'objectif est le muscle ou la force, et si tu fais de la musculation régulière)
  if (volume.length && reg.seancesParSemaine >= 1) {
    for (const v of volume) {
      if (!(MUSCLES_SUIVIS as readonly string[]).includes(v.muscle)) continue;
      const nom = NOMS_MUSCLES[v.muscle] ?? v.muscle;
      // à une série près, on ne dérange pas (9,4 séries : rien à dire)
      if (v.seriesFractionnaires <= VOLUME_MIN - 1 && o.objectif !== 'perte') {
        const manque = Math.ceil(VOLUME_MIN - v.seriesFractionnaires);
        conseils.push({ type: 'volume_bas', priorite: v.seriesFractionnaires < 6 ? 1 : 2, texte: formater(GABARITS.volumeBas, nom, texteSeries(v.seriesFractionnaires), texteSeries(manque)), sources: ['schoenfeld2017volume', 'pelland2026'] });
      } else if (v.seriesFractionnaires < VOLUME_MIN && o.objectif === 'perte' && v.seriesFractionnaires < 6) {
        // en perte : le but est de garder le muscle ; on ne signale que les muscles presque oubliés
        conseils.push({ type: 'volume_bas', priorite: 2, texte: formater(GABARITS.volumeBas, nom, texteSeries(v.seriesFractionnaires), texteSeries(Math.ceil(VOLUME_MIN - v.seriesFractionnaires))), sources: ['schoenfeld2017volume', 'pelland2026'] });
      }
      if (v.seriesDirectes > VOLUME_MAX && v.muscle !== 'triceps') {
        conseils.push({ type: 'volume_haut', priorite: 3, texte: formater(GABARITS.volumeHaut, nom, texteSeries(v.seriesDirectes)), sources: ['bazvalle2022', 'pelland2026'] });
      }
      if (v.seriesDirectes >= 4 && v.joursParSemaine < 1.5 && (o.objectif === 'masse' || o.objectif === 'recompo' || o.objectif === 'force')) {
        conseils.push({ type: 'frequence', priorite: 2, texte: formater(GABARITS.frequence, nom, nombre(v.joursParSemaine)), sources: o.objectif === 'force' ? ['pelland2026', 'schoenfeld2016frequence'] : ['schoenfeld2016frequence', 'pelland2026'] });
      }
    }
  }

  // équilibres (constats sans cible prouvée)
  if (eq.pousseeTirage !== null && eq.pousseeTirage >= 1.5) conseils.push({ type: 'equilibre', priorite: 3, texte: formater(GABARITS.equilibrePoussee, nombre(eq.pousseeTirage)), sources: [] });
  if (eq.pousseeTirage !== null && eq.pousseeTirage <= 0.67) conseils.push({ type: 'equilibre', priorite: 3, texte: formater(GABARITS.equilibreTirage, nombre(1 / eq.pousseeTirage)), sources: [] });
  if (eq.hautBas !== null && eq.hautBas >= 2) {
    const haut = volume.filter((v) => HAUT.has(v.muscle)).reduce((a, v) => a + v.seriesDirectes, 0);
    const bas = volume.filter((v) => BAS.has(v.muscle)).reduce((a, v) => a + v.seriesDirectes, 0);
    conseils.push({ type: 'equilibre', priorite: 2, texte: formater(GABARITS.equilibreJambes, nombre(haut, 0), nombre(bas, 0), nombre(eq.hautBas)), sources: [] });
  }

  // séance la plus sautée (séances nommées, au moins 3 noms différents)
  if (reg.parNom.length >= 3) {
    const plus = reg.parNom[0];
    const moins = reg.parNom[reg.parNom.length - 1];
    if (moins.fois <= plus.fois * 0.6) {
      const premiere = seances.reduce((m, t) => (t?.date && (!m || t.date.slice(0, 10) < m) ? t.date.slice(0, 10) : m), '');
      const sem = Math.max(1, Math.min(26, Math.ceil((joursEntre(premiere, o.aujourdhui) + 1) / 7)));
      conseils.push({ type: 'seance_sautee', priorite: 1, texte: formater(GABARITS.seanceSautee, moins.nom, moins.fois, sem, plus.fois, plus.nom), sources: [] });
    }
  }

  // semaine légère
  const enBaisse = exercices.filter((e) => e.tendance === 'baisse').length;
  const affilee = semainesSansAllegement(seances, o.aujourdhui);
  if (affilee >= 6 || (enBaisse >= 2 && affilee >= 3)) {
    conseils.push({
      type: 'semaine_legere',
      priorite: enBaisse >= 2 ? 1 : 2,
      texte: formater(GABARITS.semaineLegere, affilee, enBaisse >= 2 ? formater(GABARITS.semaineLegereBaisse, enBaisse) : ''),
      sources: ['bell2023'],
    });
  }

  // rythme du poids et protéines
  const r = rythmePoids(o.pesees, o.aujourdhui);
  if (r) {
    const p = r.pctSemaine;
    const fourchette = (a: number, b: number) => [kg((r.poids * a) / 100), kg((r.poids * b) / 100)];
    if (o.objectif === 'perte') {
      const [a, b] = fourchette(0.5, 1);
      if (p <= -1.05) conseils.push({ type: 'rythme_poids', priorite: 1, texte: formater(GABARITS.rythmePerteVite, nombre(-p), a, b), sources: ['helms2014', 'garthe2011'] });
      else if (p <= -0.45) conseils.push({ type: 'rythme_poids', priorite: 3, texte: formater(GABARITS.rythmePerteOk, nombre(-p)), sources: ['helms2014', 'garthe2011'] });
      else conseils.push({ type: 'rythme_poids', priorite: 2, texte: formater(GABARITS.rythmePerteLent, nombre(-p), a, b), sources: ['helms2014'] });
    } else if (o.objectif === 'masse') {
      const [a, b] = fourchette(0.25, 0.5);
      if (p > 0.55) conseils.push({ type: 'rythme_poids', priorite: 1, texte: formater(GABARITS.rythmeMasseVite, nombre(p), a, b), sources: ['iraki2019'] });
      else if (p >= 0.2) conseils.push({ type: 'rythme_poids', priorite: 3, texte: formater(GABARITS.rythmeMasseOk, nombre(p)), sources: ['iraki2019'] });
      else conseils.push({ type: 'rythme_poids', priorite: 2, texte: formater(GABARITS.rythmeMasseLent, nombre(p), a, b), sources: ['iraki2019'] });
    }
  }
  const poids = r?.poids ?? (o.pesees && o.pesees.length ? [...o.pesees].sort((a, b) => (a.date < b.date ? 1 : -1))[0].kg : null);
  if (poids && poids > 0) {
    const a = Math.round(poids * 1.6);
    const b = Math.round(poids * 2.2);
    if (o.objectif === 'recompo') conseils.push({ type: 'proteines', priorite: 2, texte: formater(GABARITS.proteinesRecompo, a, b), sources: ['barakat2020', 'morton2018'] });
    else conseils.push({ type: 'proteines', priorite: 3, texte: formater(GABARITS.proteines, a, b), sources: o.objectif === 'perte' ? ['morton2018', 'helms2014'] : ['morton2018', 'iraki2019'] });
  }

  conseils.sort((x, y) => x.priorite - y.priorite);
  return { exercices, volume, equilibres: eq, regularite: reg, conseils };
}

/** Adaptateur pour l'app : musclesExercice (lib/v2/seances/musclesExercices.ts) vers MusclesDe */
export function adapterMusclesExercice(
  f: (e: { name?: string; muscle_group?: string }) => { principaux: { id: string }[]; secondaires: { id: string }[] } | null,
): MusclesDe {
  return (nom, groupe) => {
    const m = f({ name: nom, muscle_group: groupe });
    return m ? { principaux: m.principaux.map((x) => x.id), secondaires: m.secondaires.map((x) => x.id) } : null;
  };
}
