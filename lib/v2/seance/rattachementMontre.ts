/**
 * 11 décembre 2026 (Houari : « je lance une marche dans YOROI, la montre l'enregistre, mais rien n'est relié ») :
 * l'entraînement de la montre (Apple Santé) rattaché à la séance YOROI faite au même moment.
 *
 * Deux cas :
 * 1. une séance de cardio YOROI (marche, course, vélo...) du même type, qui chevauche l'entraînement :
 *    elle reçoit la distance, la durée réelle, la FC moyenne et max, les kcal actives mesurées et l'identifiant
 *    Santé (la trace GPS et la courbe de FC suivent avec cet identifiant) ;
 * 2. une séance de musculation YOROI qui contient l'entraînement, avec un exercice cardio du même type
 *    (« Marche inclinée »...) : cet exercice reçoit la durée, la distance, la FC et les kcal.
 * Dans les deux cas, l'entraînement de la montre ne crée plus une deuxième séance à côté.
 *
 * Rien n'est estimé : seulement ce qu'Apple Santé renvoie. Données pures, testées dans
 * __tests__/unit/rattachementMontre.test.ts. Les écritures sont dans ./lierMontre.ts.
 */
import { activiteDe, lireEntrainement } from './montreCardio';
import type { SeanceSanteBrute } from './montreCardio';
import { champsKcalMesurees } from './sourceKcal';
import type { ChampsSourceKcal } from './sourceKcal';

/** Familles d'effort reconnues des deux côtés (sport YOROI, activité Apple, exercice cardio) */
export type Famille = 'marche' | 'course' | 'velo' | 'rameur' | 'elliptique' | 'escalier' | 'corde' | 'natation' | 'cardio';

/** Écart toléré entre les heures de la séance YOROI et celles de la montre */
export const TOLERANCE_MS = 10 * 60_000;
/** Un entraînement de moins d'une minute n'est jamais rattaché */
const DUREE_MIN_SEC = 60;

/** La famille d'un sport YOROI (identifiant de lib/sports.ts), null si ce n'est pas un cardio */
export function familleDuSport(sport: string | null | undefined): Famille | null {
  const s = String(sport ?? '').trim().toLowerCase();
  if (!s) return null;
  if (/elliptique/.test(s)) return 'elliptique';
  if (/^(marche|randonnee|walking|hiking|tapis_marche)/.test(s)) return 'marche';
  if (/^(running|course|trail|ultra_trail|jogging|tapis_course)/.test(s)) return 'course';
  if (/^(velo|cycling|vtt|spinning|biking|hand_cycling|bmx)/.test(s)) return 'velo';
  if (/^(rameur|aviron|rowing)/.test(s)) return 'rameur';
  if (/^(stairmaster|escalier|step_aerobic)/.test(s)) return 'escalier';
  if (/^corde/.test(s)) return 'corde';
  if (/^(natation|swim)/.test(s) && s !== 'natation_synchronisee') return 'natation';
  if (/^(cardio|hiit)/.test(s)) return 'cardio';
  return null;
}

/** La famille d'une activité d'Apple (numéro HKWorkoutActivityType ou nom), null si ce n'est pas un cardio */
export function familleApple(brut: unknown): Famille | null {
  const t = typeof brut === 'string' ? brut.trim().replace(/^HKWorkoutActivityType/i, '').toLowerCase() : brut;
  if (t === 46 || t === '46' || t === 'swimming') return 'natation';
  const a = activiteDe(brut);
  if (!a) return null;
  return a === 'randonnee' ? 'marche' : a;
}

/** Type de cardio d'un exercice de musculation enregistré -> famille ('tout' : « autre cardio ») */
const PAR_TYPE: Record<string, Famille | 'tout'> = {
  marche_inclinee: 'marche', tapis_course: 'course', velo: 'velo', rameur: 'rameur', elliptique: 'elliptique',
  escalier: 'escalier', corde: 'corde', autre: 'tout',
};

/** La famille d'un exercice enregistré (son résumé cardio, sinon son nom), null si ce n'est pas un cardio */
export function familleExercice(ex: unknown): Famille | 'tout' | null {
  if (!ex || typeof ex !== 'object') return null;
  const o = ex as { name?: unknown; cardio?: { type?: unknown } | null };
  const type = o.cardio && typeof o.cardio === 'object' ? o.cardio.type : undefined;
  if (typeof type === 'string' && PAR_TYPE[type]) return PAR_TYPE[type];
  const nom = ` ${String(o.name ?? '').toLowerCase()} `;
  if (!nom.trim()) return null;
  // des mots entiers seulement : « Développé » n'est pas un vélo, « Rowing barre » n'est pas un rameur
  const mot = (m: string) => new RegExp(`[\\s/(,.]${m}[\\s/),.]`).test(nom);
  if (mot('(elliptique|elliptical)')) return 'elliptique';
  if (mot('(marche|walk|walking|randonnée|randonnee)')) return 'marche';
  if (mot('(course|running|run|jogging|footing)')) return 'course';
  if (mot('(vélo|velo|bike|cycling|spinning|biking)')) return 'velo';
  if (mot('(rameur|rower)')) return 'rameur';
  if (mot('(escalier|escaliers|stairs|stairmaster)')) return 'escalier';
  if (mot('(corde à sauter|jump rope)')) return 'corde';
  return o.cardio && typeof o.cardio === 'object' ? 'tout' : null;
}

/** Un entraînement d'Apple Santé, lu pour le rattachement */
export type EntrainementLu = {
  id: string;
  famille: Famille | null;
  debutMs: number;
  finMs: number;
  /** début en ISO, pour lire la trace et la courbe de FC */
  debutIso: string;
  dureeSec: number;
  distanceKm?: number;
  fcMoy?: number;
  fcMax?: number;
  /** kcal actives mesurées (jamais tapées à la main dans Santé) */
  kcal?: number;
  kcalSource?: 'appareil' | 'sante';
  appareil: string | null;
};

/** Lit une séance de Santé (telle que mapRawWorkouts la rend) ; null si ses dates ou sa durée ne tiennent pas */
export function lireEntrainementSante(brut: (SeanceSanteBrute & { maxHeartRate?: number }) | null | undefined): EntrainementLu | null {
  const w = lireEntrainement(brut);
  if (!w || w.dureeSec < DUREE_MIN_SEC) return null;
  const out: EntrainementLu = {
    id: w.id,
    famille: familleApple(brut?.activityType),
    debutMs: w.debutMs,
    finMs: w.finMs,
    debutIso: new Date(w.debutMs).toISOString(),
    dureeSec: w.dureeSec,
    appareil: w.appareil,
  };
  if (w.distanceKm !== undefined) out.distanceKm = w.distanceKm;
  if (w.fcMoy !== undefined) out.fcMoy = w.fcMoy;
  const max = brut?.maxHeartRate;
  if (typeof max === 'number' && max >= 40 && max <= 240) out.fcMax = Math.round(max);
  if (w.kcal !== undefined && w.kcalSource) {
    out.kcal = w.kcal;
    out.kcalSource = w.kcalSource;
  }
  return out;
}

/** Ce que le rattachement lit d'une séance YOROI */
export type SeanceYoroi = {
  id: number;
  sport: string;
  date: string;
  start_time?: string | null;
  duration_minutes?: number | null;
  healthkit_uuid?: string | null;
  exercises?: unknown;
  calories?: number | null;
  distance?: number | null;
  heart_rate?: number | null;
  max_heart_rate?: number | null;
};

/** Début et fin de la séance (heure locale du téléphone), null sans heure de début */
export function fenetreSeance(t: Pick<SeanceYoroi, 'date' | 'start_time' | 'duration_minutes'>): { debutMs: number; finMs: number } | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t.date ?? ''));
  const h = /^(\d{1,2}):(\d{2})/.exec(String(t.start_time ?? ''));
  if (!d || !h) return null;
  const debutMs = new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(h[1]), Number(h[2]), 0, 0).getTime();
  if (!Number.isFinite(debutMs)) return null;
  const min = typeof t.duration_minutes === 'number' && t.duration_minutes > 0 ? t.duration_minutes : 1;
  return { debutMs, finMs: debutMs + min * 60_000 };
}

/**
 * Vrai si l'entraînement et la séance sont le même effort : départs à 10 minutes près, ou au moins la moitié du
 * plus court des deux en commun (tu as pu appuyer sur « Commencer » un peu avant ou après la montre).
 */
export function memeEffort(f: { debutMs: number; finMs: number }, w: Pick<EntrainementLu, 'debutMs' | 'finMs'>): boolean {
  const commun = Math.min(f.finMs, w.finMs) - Math.max(f.debutMs, w.debutMs);
  if (Math.abs(w.debutMs - f.debutMs) <= TOLERANCE_MS && commun > -TOLERANCE_MS) return true;
  const court = Math.min(f.finMs - f.debutMs, w.finMs - w.debutMs);
  return court > 0 && commun >= court / 2;
}

/** Vrai si l'entraînement tient dans la séance (10 minutes de marge de chaque côté) */
export function dansSeance(f: { debutMs: number; finMs: number }, w: Pick<EntrainementLu, 'debutMs' | 'finMs'>): boolean {
  return w.debutMs >= f.debutMs - TOLERANCE_MS && w.finMs <= f.finMs + TOLERANCE_MS;
}

const libre = (t: SeanceYoroi) => !t.healthkit_uuid || !String(t.healthkit_uuid).trim();

const exercicesDe = (t: Pick<SeanceYoroi, 'exercises'>): unknown[] => {
  const v = t.exercises;
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try {
      const a = JSON.parse(v);
      return Array.isArray(a) ? a : [];
    } catch {
      return [];
    }
  }
  return [];
};

const minutes = (sec: number) => Math.max(1, Math.round(sec / 60));

/** Les colonnes de la séance de cardio remplies avec l'entraînement (une valeur absente chez Apple garde la tienne) */
export type PatchSeance = {
  healthkit_uuid: string;
  duration_minutes: number;
  distance: number | null;
  heart_rate: number | null;
  max_heart_rate: number | null;
  calories: number | null;
} & Partial<ChampsSourceKcal>;

export function champsSeance(t: SeanceYoroi, w: EntrainementLu): PatchSeance {
  const p: PatchSeance = {
    healthkit_uuid: w.id,
    duration_minutes: minutes(w.dureeSec),
    distance: w.distanceKm ?? (t.distance && t.distance > 0 ? t.distance : null),
    heart_rate: w.fcMoy ?? (t.heart_rate && t.heart_rate > 0 ? t.heart_rate : null),
    max_heart_rate: w.fcMax ?? (t.max_heart_rate && t.max_heart_rate > 0 ? t.max_heart_rate : null),
    calories: t.calories && t.calories > 0 ? t.calories : null,
  };
  if (w.kcal !== undefined && w.kcalSource) {
    p.calories = w.kcal;
    Object.assign(p, champsKcalMesurees(w.kcal, w.kcalSource, w.appareil));
  }
  return p;
}

/**
 * Les exercices de la séance de musculation, avec le cardio rempli par l'entraînement.
 * 'deja' : un exercice porte déjà cet entraînement (repris pendant la séance). null : aucun exercice ne va avec.
 */
export function exercicesAvecMontre(exs: readonly unknown[], w: EntrainementLu): { exercises: unknown[]; index: number } | 'deja' | null {
  if (!w.famille) return null;
  let index = -1;
  for (let i = 0; i < exs.length; i++) {
    const e = exs[i] as { cardio?: { montre?: { id?: unknown } | null } | null };
    const f = familleExercice(e);
    if (!f || (f !== 'tout' && f !== w.famille)) continue;
    const m = e?.cardio?.montre;
    if (m && typeof m === 'object') {
      // repris pendant la séance (« Récupérer depuis ta montre ») : le même, ou un ancien sans identifiant
      if (m.id === w.id || m.id === undefined) return 'deja';
      continue;
    }
    if (index < 0 || (f !== 'tout' && familleExercice(exs[index]) === 'tout')) index = i;
  }
  if (index < 0) return null;
  const e = { ...(exs[index] as Record<string, unknown>) };
  const cardioAvant = (e.cardio && typeof e.cardio === 'object' ? e.cardio : {}) as Record<string, unknown>;
  const cardio: Record<string, unknown> = { ...cardioAvant };
  if (typeof cardio.type !== 'string') {
    const f = familleExercice(e);
    cardio.type = f === 'marche' ? 'marche_inclinee' : f === 'course' ? 'tapis_course' : f && f !== 'tout' && f !== 'natation' && f !== 'cardio' ? f : 'autre';
  }
  if (w.fcMoy !== undefined) cardio.fcMoy = w.fcMoy;
  cardio.montre = {
    id: w.id,
    appareil: w.appareil,
    ...(w.kcal !== undefined && w.kcalSource ? { kcal: w.kcal, kcalSource: w.kcalSource } : {}),
  };
  e.cardio = cardio;
  e.duration = minutes(w.dureeSec);
  if (w.distanceKm !== undefined) e.distance = w.distanceKm;
  const out = [...exs];
  out[index] = e;
  return { exercises: out, index };
}

export type Rattachement =
  | { type: 'seance'; id: number; patch: PatchSeance }
  | { type: 'exercice'; id: number; exercises: unknown[]; calories?: { calories: number } & ChampsSourceKcal }
  | { type: 'deja'; id: number };

/**
 * La séance YOROI à qui rattacher cet entraînement, parmi les séances du jour sans identifiant Santé :
 * d'abord une séance de cardio du même type (départ le plus proche), puis une séance qui le contient avec un
 * exercice cardio du même type. null : c'est un vrai entraînement à part (il est importé comme avant).
 */
export function rattachementPour(w: EntrainementLu, seances: readonly SeanceYoroi[]): Rattachement | null {
  if (!w.famille) return null;
  const libres = seances.filter(libre);
  let meilleure: { t: SeanceYoroi; ecart: number } | null = null;
  for (const t of libres) {
    const f = fenetreSeance(t);
    if (!f || familleDuSport(t.sport) !== w.famille || !memeEffort(f, w)) continue;
    const ecart = Math.abs(f.debutMs - w.debutMs);
    if (!meilleure || ecart < meilleure.ecart) meilleure = { t, ecart };
  }
  if (meilleure) return { type: 'seance', id: meilleure.t.id, patch: champsSeance(meilleure.t, w) };
  for (const t of libres) {
    const f = fenetreSeance(t);
    if (!f || familleDuSport(t.sport) || !dansSeance(f, w)) continue;
    const r = exercicesAvecMontre(exercicesDe(t), w);
    if (r === 'deja') return { type: 'deja', id: t.id };
    if (!r) continue;
    const out: Rattachement = { type: 'exercice', id: t.id, exercises: r.exercises };
    if (!(t.calories && t.calories > 0) && w.kcal !== undefined && w.kcalSource) {
      const champs = champsKcalMesurees(w.kcal, w.kcalSource, w.appareil);
      if (champs.calories_source) out.calories = { calories: w.kcal, ...champs };
    }
    return out;
  }
  return null;
}

/**
 * Après une séance en direct : l'entraînement de la montre qui va avec elle (pas déjà relié à une autre séance),
 * avec le même rattachement que ci-dessus. null : rien pour l'instant (la montre peut finir plus tard).
 */
export function rattachementApresSeance(t: SeanceYoroi, liste: readonly EntrainementLu[], pris: ReadonlySet<string>): { w: EntrainementLu; r: Rattachement } | null {
  if (!libre(t)) return null;
  const candidats = liste
    .filter((w) => !pris.has(w.id))
    .map((w) => ({ w, r: rattachementPour(w, [t]) }))
    .filter((x): x is { w: EntrainementLu; r: Rattachement } => !!x.r && x.r.type !== 'deja');
  if (!candidats.length) return null;
  const f = fenetreSeance(t);
  candidats.sort((a, b) => (f ? Math.abs(a.w.debutMs - f.debutMs) - Math.abs(b.w.debutMs - f.debutMs) : 0));
  return candidats[0];
}

/** Champs qu'une personne ajoute à une séance (jamais l'import Santé) : une copie importée qui en a reste en base */
const AJOUTS = ['session_rating', 'session_mood', 'technique_rating', 'what_worked', 'what_didnt_work', 'game_plan', 'combat_rounds', 'exercises', 'technical_theme', 'session_types', 'club_id', 'score_for', 'score_against'] as const;
const vide = (v: unknown) => v == null || v === '' || v === '[]' || v === '{}' || v === 'null';

/** Sources écrites par YOROI lui même (séance en direct, saisie, montre YOROI) : jamais effacées ici */
const SOURCES_YOROI = new Set(['manual', 'yoroi', 'yoroi_montre']);

/**
 * Vrai si la séance est la copie importée de l'entraînement, sans rien d'ajouté à la main : elle peut partir
 * (à la corbeille) quand l'entraînement est rattaché à ta séance YOROI.
 */
export function copieImporteeSansAjout(row: Record<string, unknown> | null | undefined): boolean {
  if (!row || vide(row.healthkit_uuid)) return false;
  if (typeof row.source === 'string' && SOURCES_YOROI.has(row.source)) return false;
  return AJOUTS.every((k) => vide(row[k]));
}
