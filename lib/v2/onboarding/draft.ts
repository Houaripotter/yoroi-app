/**
 * Brouillon de l'onboarding : chaque reponse est gardee des qu'elle est donnee,
 * pour reprendre au bon ecran si l'app est fermee. Efface a la fin.
 * Version 4 (vague 27, 17 ecrans) : un brouillon v3 en cours est repris tel quel,
 * son ecran est converti vers la nouvelle numerotation.
 * Vague 45 : version 5, un ecran « Ton univers » apres Toi (ecran 3) ; un brouillon v4 en cours est repris,
 * ses ecrans a partir de l'Objectif sont decales d'un cran.
 * 26 octobre 2026 : version 6, un ecran « Ta tranche d'âge » apres Toi (ecran 4) ; un brouillon v5 en cours est repris,
 * ses ecrans a partir de Ton univers sont decales d'un cran. Genre « autre » possible, avec genreRepere
 * (homme ou femme) pour les seuls calculs et reperes qui dependent du sexe (masse grasse, metabolisme, personnage).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isChoixUnivers, type ChoixUnivers } from '@/lib/v2/dojo/choisirUnivers';
import { CHOIX_RAPPELS_VIDE, type ChoixRappels } from '@/lib/v2/notifications/discipline';
import { isTrancheAge, type TrancheAge } from './trancheAge';
import { isSourceConnu, type SourceConnu } from './sourceConnu';

export const DRAFT_KEY = '@yoroi_onboarding_draft_v3';

/** Ce qui a freine l'utilisateur jusqu'ici (ecran Frein, choix multiples) */
export type Frein = 'regularite' | 'progres' | 'motivation' | 'blessures' | 'programme' | 'rien';

/** Moment habituel de la pesee (ecran Pesee) ; 'heure' : une heure precise (peseeHeure) */
export type PeseeMoment = 'reveil' | 'douche' | 'midi' | 'soir' | 'heure' | 'inconnu';

export type Goal = 'lose' | 'gain' | 'combat' | 'maintain';

export type WeighInDone = {
  /** jour de la pesee enregistree (AAAA-MM-JJ) */
  date: string;
  weight: number;
  origin: 'manual' | 'health';
  /** 18 octobre 2026 : une pesee existait deja ce jour-la, elle a ete gardee et rien n'a ete ecrit */
  conservee?: boolean;
};

export type RewardLine = { label: string; amount: number };

export type Reward = {
  lines: RewardLine[];
  total: number;
  /** plaques du palier en cours apres la pesee (0 a 3, decimal) */
  platesAfter: number;
  platesBefore: number;
  rankName: string;
};

/** Genre declare a l'ecran Toi (26 octobre 2026 : « autre » ajoute) */
export type GenreDeclare = 'homme' | 'femme' | 'autre';

export type Draft = {
  v: 6;
  page: number;
  name: string;
  gender: GenreDeclare | null;
  /** 26 octobre 2026 : si gender vaut 'autre', le repere choisi pour les calculs lies au sexe (sinon ignore) */
  /** 28 octobre 2026 : 'neutre', « Je préfère ne pas le dire » : aucun repere genre (genreDeCalcul vaut null) */
  genreRepere: 'homme' | 'femme' | 'neutre' | null;
  /** 23 novembre 2026 : la teinte du personnage choisie a l'ecran Toi (null : dessin d'origine) */
  teinte?: 'origine' | 'peau_foncee' | 'peau_mate' | 'asie' | null;
  /** 26 octobre 2026 : tranche d'age (ecran facultatif), jamais l'age exact */
  trancheAge: TrancheAge | null;
  /** objectif principal, deduit de goals (lib/v2/onboarding/objectifs.ts) pour les appelants qui n'en lisent qu'un */
  goal: Goal | null;
  /** vague 29 : tous les objectifs choisis (choix multiples avec compatibilites) */
  goals: Goal[];
  sports: string[];
  category: string | null;
  weight: number | null;
  weightOrigin: 'manual' | 'health';
  /** jour de la pesee reprise d'Apple Sante ou de Health Connect */
  healthDate: string | null;
  target: number | null;
  height: number | null;
  sessions: number | null;
  /** vague 28 : jours d'entrainement choisis, 0 = lundi a 6 = dimanche (sessions = leur nombre) */
  jours: number[];
  weighIn: WeighInDone | null;
  reward: Reward | null;
  freins: Frein[];
  peseeMoment: PeseeMoment | null;
  /** vague 28 : jours de pesee, 0 = lundi a 6 = dimanche */
  peseeJours: number[];
  /** vague 28 : heure precise de la pesee (HH:MM) quand peseeMoment vaut 'heure' */
  peseeHeure: string | null;
  /** vague 45 : univers choisi (Japon par defaut), enregistre a la fin avec le reste */
  univers: ChoixUnivers;
  /** 14 octobre 2026 : rappels de discipline choisis a l'ecran 7 (rien d'allume par defaut), appliques a la fin */
  rappels: ChoixRappels;
  /** 27 octobre 2026 : la scene de ton accueil choisie juste apres Ton univers (null : celle de l'univers) */
  scene?: string | null;
  /** 31 octobre 2026 : ou tu as entendu parler de YOROI (ecran facultatif, liste fermee, lib/v2/onboarding/sourceConnu.ts) */
  source?: SourceConnu | null;
  /** 22 novembre 2026 : « Autre » choisi a la source, ce que la personne a tape (3 lettres au moins) */
  sourceAutre?: string | null;
  /** 18 novembre 2026 : arrive avec ses donnees de Hevy (RepriseHevy) : l'onboarding ne repose que l'essentiel */
  viaHevy?: boolean;
  /**
   * 22 novembre 2026 : ce que la reprise a vraiment lu (FinReprise) : seances, exercices differents, app d'origine
   * (hevy, strong, fitnotes, ou null pour un tableur quelconque). Sert a la confirmation chiffree et au paywall.
   */
  reprise?: { seances: number; exercices: number | null; app: 'hevy' | 'strong' | 'fitnotes' | null } | null;
  /**
   * 22 novembre 2026 : la reponse a « Tu utilises déjà une app pour tes séances ? » (nouvel onboarding) : l'app
   * choisie (hevy, strong, fitnotes, autre pour un fichier CSV) ou aucune. Liste fermee, mesuree telle quelle.
   */
  ancienneApp?: AncienneApp | null;
  /** 22 novembre 2026 : « Une autre app » choisie, le nom que la personne a tape (facultatif) */
  ancienneAppNom?: string | null;
  /** 21 novembre 2026 : l'ecran du nouvel onboarding (components/yoroi/v2/onboarding-neuf/parcours.ts), pour la reprise */
  etapeNeuf?: string | null;
};

export const EMPTY_DRAFT: Draft = {
  v: 6,
  page: 0,
  name: '',
  gender: null,
  genreRepere: null,
  trancheAge: null,
  goal: null,
  goals: [],
  sports: [],
  category: null,
  weight: null,
  weightOrigin: 'manual',
  healthDate: null,
  target: null,
  height: null,
  sessions: null,
  jours: [],
  weighIn: null,
  reward: null,
  freins: [],
  peseeMoment: null,
  peseeJours: [],
  peseeHeure: null,
  univers: 'japon',
  rappels: CHOIX_RAPPELS_VIDE,
  source: null,
};

/** Ecrans de la version 3 (0 a 10) vers ceux de la version 4 (0 a 16) */
const PAGE_V3_TO_V4 = [0, 1, 2, 3, 6, 7, 9, 10, 10, 10, 10];
/** Vague 45 : ecran de la version 4 vers la version 5 (Ton univers insere en 3) */
const PAGE_V4_TO_V5 = (p: number) => (p >= 3 ? p + 1 : p);
/** 26 octobre 2026 : ecran de la version 5 vers la version 6 (Ta tranche d'âge inseree en 3) */
const PAGE_V5_TO_V6 = (p: number) => (p >= 3 ? p + 1 : p);

/**
 * Le genre a utiliser pour tout ce qui depend du sexe (masse grasse, metabolisme, categories, personnage) :
 * homme ou femme tels quels, « autre » suit son repere. Null si rien n'est choisi (les appelants gardent leur defaut).
 */
export function genreDeCalcul(d: Pick<Draft, 'gender' | 'genreRepere'>): 'homme' | 'femme' | null {
  if (d.gender === 'homme' || d.gender === 'femme') return d.gender;
  if (d.gender === 'autre') return d.genreRepere === 'femme' || d.genreRepere === 'homme' ? d.genreRepere : null;
  return null;
}

/** Brouillon d'avant le 14 octobre 2026, ou abime : aucun rappel */
function rappelsValides(r: unknown): ChoixRappels {
  const x = r as Partial<ChoixRappels> | null | undefined;
  if (!x || typeof x !== 'object' || !x.seance || !x.pesee || !x.eau || !x.bilan) return CHOIX_RAPPELS_VIDE;
  return {
    seance: { ...CHOIX_RAPPELS_VIDE.seance, ...x.seance, actif: x.seance.actif === true },
    pesee: { ...CHOIX_RAPPELS_VIDE.pesee, ...x.pesee, actif: x.pesee.actif === true },
    eau: { actif: x.eau.actif === true },
    bilan: { actif: x.bilan.actif === true },
  };
}

/** Un compte lu dans le brouillon : un entier positif, sinon rien (jamais de nombre invente) */
const compte = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null);
/** 22 novembre 2026 : les reponses possibles a la question de l'ancienne app */
export type AncienneApp = 'hevy' | 'strong' | 'fitnotes' | 'autre' | 'aucune';
export const ANCIENNES_APPS: readonly AncienneApp[] = ['hevy', 'strong', 'fitnotes', 'autre', 'aucune'];
const ancienneAppValide = (v: unknown): AncienneApp | null => (ANCIENNES_APPS as readonly unknown[]).includes(v) ? (v as AncienneApp) : null;

function repriseValide(r: unknown): Draft['reprise'] {
  if (!r || typeof r !== 'object') return null;
  const x = r as Record<string, unknown>;
  const seances = compte(x.seances);
  if (seances === null) return null;
  const app = x.app === 'hevy' || x.app === 'strong' || x.app === 'fitnotes' ? x.app : null;
  return { seances, exercices: compte(x.exercices), app };
}

export async function loadDraft(): Promise<Draft | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Omit<Draft, 'v'>> & { v?: number };
    if (!d || (d.v !== 3 && d.v !== 4 && d.v !== 5 && d.v !== 6)) return null;
    const pageV4 = d.v === 3 ? PAGE_V3_TO_V4[Math.max(0, Math.min(10, Number(d.page) || 0))] : Number(d.page) || 0;
    const pageV5 = d.v === 5 || d.v === 6 ? pageV4 : PAGE_V4_TO_V5(pageV4);
    const page = d.v === 6 ? pageV5 : PAGE_V5_TO_V6(pageV5);
    return {
      ...EMPTY_DRAFT,
      ...d,
      v: 6,
      page,
      gender: d.gender === 'homme' || d.gender === 'femme' || d.gender === 'autre' ? d.gender : null,
      genreRepere: d.genreRepere === 'homme' || d.genreRepere === 'femme' || d.genreRepere === 'neutre' ? d.genreRepere : null,
      teinte: d.teinte === 'origine' || d.teinte === 'peau_foncee' || d.teinte === 'peau_mate' || d.teinte === 'asie' ? d.teinte : null,
      trancheAge: isTrancheAge(d.trancheAge) ? d.trancheAge : null,
      univers: isChoixUnivers(d.univers) ? d.univers : 'japon',
      sports: Array.isArray(d.sports) ? d.sports : [],
      // vague 29 : un brouillon d'avant n'a qu'un objectif
      goals: Array.isArray(d.goals) ? d.goals.filter((g): g is Goal => ['lose', 'gain', 'combat', 'maintain'].includes(g as string)) : d.goal ? [d.goal] : [],
      freins: Array.isArray(d.freins) ? d.freins : [],
      peseeMoment: d.peseeMoment ?? null,
      jours: Array.isArray(d.jours) ? d.jours.filter((j) => Number.isInteger(j) && j >= 0 && j <= 6) : [],
      peseeJours: Array.isArray(d.peseeJours) ? d.peseeJours.filter((j) => Number.isInteger(j) && j >= 0 && j <= 6) : [],
      peseeHeure: typeof d.peseeHeure === 'string' ? d.peseeHeure : null,
      rappels: rappelsValides(d.rappels),
      scene: typeof d.scene === 'string' ? d.scene : null,
      source: isSourceConnu(d.source) ? d.source : null,
      sourceAutre: typeof d.sourceAutre === 'string' ? d.sourceAutre.slice(0, 40) : null,
      ...(d.viaHevy === true ? { viaHevy: true } : { viaHevy: undefined }),
      reprise: repriseValide(d.reprise),
      ancienneApp: ancienneAppValide(d.ancienneApp),
      ancienneAppNom: typeof d.ancienneAppNom === 'string' ? d.ancienneAppNom.slice(0, 40) : null,
      etapeNeuf: typeof d.etapeNeuf === 'string' ? d.etapeNeuf : null,
    };
  } catch {
    return null;
  }
}

export async function saveDraft(d: Draft): Promise<void> {
  try {
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    // stockage indisponible : l'onboarding continue en memoire
  }
}

export async function clearDraft(): Promise<void> {
  try {
    await AsyncStorage.removeItem(DRAFT_KEY);
  } catch {
    // sans importance
  }
}
