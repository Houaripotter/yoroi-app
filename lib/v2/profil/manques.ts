/**
 * « Complète ton profil en 30 secondes » (5 décembre 2026, agent 4 de la nuit, ce que le coach doit savoir).
 * Houari : le coach doit pouvoir conseiller selon ton objectif dès le départ, et les utilisateurs déjà inscrits
 * doivent être questionnés à la prochaine ouverture s'il manque des infos.
 *
 * Logique pure, sans écran ni stockage, testée dans __tests__/unit/profilManques.test.ts :
 *  - manques() : les questions à poser, seulement celles qui manquent, dans l'ordre d'utilité pour le coach ;
 *  - carteVisible() : la carte de l'accueil se montre s'il manque quelque chose, jamais en démo, et après « Plus tard »
 *    au plus une relance tous les 3 jours ;
 *  - reponseObjectif(), tailleValide() : ce que chaque réponse écrit, là où l'app range déjà ces infos
 *    (l'écriture est dans components/yoroi/v2/profil/CompleterProfil.tsx).
 *
 * Volontairement absents (déjà demandés au bon endroit, une question rapide ici ferait moins bien) :
 *  - le poids : la carte Ton poids et la pesée le demandent déjà, avec l'unité kg ou lb ;
 *  - les blessures : l'infirmerie demande zone, côté et intensité, et le Guide du coach demande « Tu as mal quelque
 *    part en ce moment ? » à chaque programme.
 */

export type Question = 'objectif' | 'experience' | 'jours' | 'temps' | 'lieu' | 'sport' | 'sexe' | 'age' | 'taille';

/** Ordre de pose : d'abord ce qui change le programme, puis ce qui sert aux calculs (calories, IMC, masse grasse) */
export const ORDRE_QUESTIONS: readonly Question[] = ['objectif', 'experience', 'jours', 'temps', 'lieu', 'sport', 'sexe', 'age', 'taille'];

/** Ce qu'on sait déjà, lu dans l'espace, le profil SQLite, les réglages et le matériel */
export type EtatProfil = {
  /** espace.objectifs (lose, gain, combat, maintain) */
  objectifs?: readonly string[] | null;
  /** espace.objectifsCoach (force) */
  objectifsCoach?: readonly string[] | null;
  /** profile.weight_goal : un ancien utilisateur peut l'avoir sans espace.objectifs. Seul, il ne suffit pas
   *  (il vaut 'maintain' par défaut chez beaucoup), il compte s'il vaut 'lose' ou 'gain'. */
  weightGoal?: string | null;
  /** espace.experience */
  experience?: string | null;
  /** espace.objectifChoisi === true (nombre de séances choisi) */
  rythmeChoisi?: boolean;
  /** espace.joursSemaine */
  joursSemaine?: readonly number[] | null;
  /** espace.tempsSeance */
  tempsSeance?: number | null;
  /** un programme du coach est en cours (chargerProgrammeActif) : le Guide a déjà demandé ton expérience et ton temps
   *  avant le 5 décembre 2026, sans les garder. On ne les redemande pas (Houari : « ne pose pas deux fois la même question »). */
  programmeActif?: boolean;
  /** chargerMateriel() : null quand jamais renseigné */
  materiel?: readonly string[] | null;
  /** espace.sportsFavoris */
  sports?: readonly string[] | null;
  /** réglages gender (male, female, neutral) */
  genreReglages?: string | null;
  /** profile.avatar_gender (homme, femme) */
  genreProfil?: string | null;
  /** réglages trancheAge */
  trancheAge?: string | null;
  /** profile.birth_date */
  naissance?: string | null;
  /** profile.age */
  age?: number | null;
  /** profile.height_cm */
  tailleProfil?: number | null;
  /** réglages height */
  tailleReglages?: number | null;
};

const EXPERIENCES = ['jamais', 'longtemps', 'videos', 'regulier'];
const TEMPS = [30, 45, 60, 75];
const GENRES_REGLAGES = ['male', 'female', 'neutral'];
const GENRES_PROFIL = ['homme', 'femme'];

export const TAILLE_MIN = 120;
export const TAILLE_MAX = 230;
export const TAILLE_DEPART = 170;

export function tailleValide(cm: unknown): cm is number {
  return typeof cm === 'number' && Number.isFinite(cm) && cm >= TAILLE_MIN && cm <= TAILLE_MAX;
}

const nonVide = (l: readonly unknown[] | null | undefined) => Array.isArray(l) && l.length > 0;

/** Ce qui manque, dans l'ordre de pose. Rien d'inconnu ne compte comme répondu. */
export function manques(e: EtatProfil | null | undefined): Question[] {
  const s = e ?? {};
  const connu: Record<Question, boolean> = {
    objectif: nonVide(s.objectifs) || nonVide(s.objectifsCoach) || s.weightGoal === 'lose' || s.weightGoal === 'gain',
    experience: (typeof s.experience === 'string' && EXPERIENCES.includes(s.experience)) || s.programmeActif === true,
    jours: s.rythmeChoisi === true || nonVide(s.joursSemaine),
    temps: (typeof s.tempsSeance === 'number' && TEMPS.includes(s.tempsSeance)) || s.programmeActif === true,
    // une liste vide est une vraie réponse (« Sans matériel ») ; seul null veut dire jamais renseigné
    lieu: Array.isArray(s.materiel),
    sport: nonVide(s.sports),
    sexe: (typeof s.genreReglages === 'string' && GENRES_REGLAGES.includes(s.genreReglages)) || (typeof s.genreProfil === 'string' && GENRES_PROFIL.includes(s.genreProfil)),
    age: (typeof s.trancheAge === 'string' && s.trancheAge.length > 0) || (typeof s.naissance === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s.naissance)) || (typeof s.age === 'number' && s.age >= 5 && s.age <= 120),
    taille: tailleValide(s.tailleProfil) || tailleValide(s.tailleReglages),
  };
  return ORDRE_QUESTIONS.filter((q) => !connu[q]);
}

/* ---------------------------------- quand montrer la carte ---------------------------------- */

export const DELAI_RELANCE_JOURS = 3;
const JOUR_MS = 24 * 60 * 60 * 1000;

export type EtatCarte = {
  manques: readonly Question[];
  demo: boolean;
  /** date ISO du dernier « Plus tard », null si jamais */
  plusTardLe: string | null;
  maintenant: Date;
};

/** Visible s'il manque quelque chose, hors démo, et 3 jours au moins après le dernier « Plus tard » */
export function carteVisible(e: EtatCarte): boolean {
  if (e.demo || e.manques.length === 0) return false;
  if (!e.plusTardLe) return true;
  const t = Date.parse(e.plusTardLe);
  if (!Number.isFinite(t)) return true;
  return e.maintenant.getTime() - t >= DELAI_RELANCE_JOURS * JOUR_MS;
}

/* ---------------------------------- ce que les réponses écrivent ---------------------------------- */

export type ChoixObjectif = 'gras' | 'muscle' | 'recompo' | 'force' | 'combat' | 'sante';

/**
 * Un objectif choisi, vers les rangements existants :
 *  - espace.objectifs (lose, gain, combat, maintain : ce que lit le coach et l'accueil) ;
 *  - espace.objectifsCoach pour la force (aucune place dans les objectifs de l'onboarding) ;
 *  - weightGoal pour le profil et les réglages (sens du poids, même règle que l'onboarding : weightGoalDe),
 *    null pour la force et le combat seul, qui ne disent rien du poids : rien n'est écrit.
 */
export function reponseObjectif(c: ChoixObjectif): { objectifs: ('lose' | 'gain' | 'combat' | 'maintain')[]; objectifsCoach: string[]; weightGoal: 'lose' | 'gain' | 'maintain' | null } {
  switch (c) {
    case 'gras': return { objectifs: ['lose'], objectifsCoach: [], weightGoal: 'lose' };
    case 'muscle': return { objectifs: ['gain'], objectifsCoach: [], weightGoal: 'gain' };
    // recomposition : perdre du gras et prendre du muscle, le poids baisse lentement (lib/v2/onboarding/objectifs.ts)
    case 'recompo': return { objectifs: ['lose', 'gain'], objectifsCoach: [], weightGoal: 'lose' };
    case 'force': return { objectifs: [], objectifsCoach: ['force'], weightGoal: null };
    case 'combat': return { objectifs: ['combat'], objectifsCoach: [], weightGoal: null };
    case 'sante': return { objectifs: ['maintain'], objectifsCoach: [], weightGoal: 'maintain' };
    default: return { objectifs: [], objectifsCoach: [], weightGoal: null };
  }
}

/** Ton sexe pour les calculs, vers les réglages (mêmes valeurs que l'onboarding) */
export function genreVersReglages(g: 'homme' | 'femme' | 'neutre'): 'male' | 'female' | 'neutral' {
  return g === 'homme' ? 'male' : g === 'femme' ? 'female' : 'neutral';
}
