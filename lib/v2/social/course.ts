/**
 * 7 décembre 2026 (demande de Houari) : la course de la semaine entre amis.
 * Chacun choisit son véhicule (voiture, moto, trottinette...) et roule sur la piste DÉPART → ARRIVÉE
 * selon ses séances. La course se rejoue en boucle (soir : 4,5 s de course, 4 s de pause à l'arrivée).
 *
 * Fonctions PURES (aucun import) : la liste fermée des véhicules, la lecture tolérante d'une valeur,
 * le véhicule par défaut (stable, tiré de l'identifiant), les couloirs, les rangs et qui roule sur la piste.
 */

/** La liste fermée des véhicules, dans l'ordre de la grille de choix */
export const VEHICULES = ['voiture', 'moto', 'trottinette', 'velo', 'skate', 'kart', 'cheval', 'fusee'] as const;
export type Vehicule = (typeof VEHICULES)[number];

/**
 * 7 décembre 2026, soir (Houari) : la course se fait doucement en DUREE_COURSE_MS, reste PAUSE_ARRIVEE_MS à
 * l'arrivée (les rangs s'affichent), puis repart du départ. Un tour complet dure INTERVALLE_COURSE_MS.
 */
export const DUREE_COURSE_MS = 4500;
export const PAUSE_ARRIVEE_MS = 4000;
export const INTERVALLE_COURSE_MS = DUREE_COURSE_MS + PAUSE_ARRIVEE_MS;

/**
 * Lecture tolérante : accepte « moto », « Moto », «  moto  », « "moto" » (valeur JSON), « vélo », « fusée ».
 * Tout le reste (vide, nombre, objet, inconnu) donne null.
 */
export function vehiculePropre(v: unknown): Vehicule | null {
  if (typeof v !== 'string') return null;
  let s = v.trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1).trim();
  s = s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  return (VEHICULES as readonly string[]).includes(s) ? (s as Vehicule) : null;
}

/** Le véhicule par défaut d'une personne : tiré de son identifiant, toujours le même */
export function vehiculeParDefaut(id: string | null | undefined): Vehicule {
  const s = id ?? '';
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return VEHICULES[h % VEHICULES.length];
}

/** Le véhicule affiché : le choix (local pour toi, serveur pour un ami), sinon celui par défaut */
export function vehiculeDe(id: string, choix: unknown): Vehicule {
  return vehiculePropre(choix) ?? vehiculeParDefaut(id);
}

/** La part du chemin parcouru, entre 0 (départ) et 1 (arrivée). Le premier est toujours sur la ligne. */
export function fractionCourse(seances: number, max: number): number {
  if (!Number.isFinite(seances) || seances <= 0) return 0;
  const m = Number.isFinite(max) && max > 0 ? max : 1;
  return Math.min(1, seances / m);
}

/** La position horizontale du centre d'un coureur, en points, depuis le bord de départ */
export function positionX(seances: number, max: number, largeur: number, debut: number, fin: number): number {
  const utile = Math.max(0, largeur - debut - fin);
  return debut + fractionCourse(seances, max) * utile;
}

export interface Coureur {
  id: string;
  seances: number;
  moi: boolean;
}

export interface Place<T extends Coureur> {
  e: T;
  /** la position finale du centre, en points depuis le bord de départ */
  x: number;
  /** le couloir (0 = celui du haut) */
  couloir: number;
  /** décalage vertical du couloir depuis le premier couloir, en points */
  dy: number;
  fraction: number;
}

/**
 * La taille des coureurs et l'écart entre couloirs selon leur nombre (2 à 15 sur la piste) :
 * plus il y a de monde, plus les véhicules et les badges rapetissent, pour que chacun reste lisible.
 */
export function geometriePiste(n: number): { largeur: number; pas: number; avatar: number; badge: number } {
  const k = Math.max(1, Math.floor(Number.isFinite(n) ? n : 1));
  if (k <= 2) return { largeur: 60, pas: 26, avatar: 22, badge: 11 };
  if (k <= 4) return { largeur: 56, pas: 22, avatar: 21, badge: 11 };
  if (k <= 6) return { largeur: 52, pas: 19, avatar: 20, badge: 10.5 };
  if (k <= 9) return { largeur: 46, pas: 16, avatar: 18, badge: 10 };
  if (k <= 12) return { largeur: 42, pas: 14, avatar: 16, badge: 9.5 };
  return { largeur: 38, pas: 13, avatar: 15, badge: 9 };
}

/**
 * Place tout le monde sur la piste. 7 décembre 2026, soir : chacun a SON couloir (au départ, tout le monde est
 * sur la même ligne : sans couloir à soi, le 4e recouvrait le 1er). Couloirs dans l'ordre du classement final
 * (le premier en haut), à égalité par identifiant pour rester stable. Le résultat est dans l'ordre des couloirs,
 * du haut vers le bas : dessinés dans cet ordre, ceux du bas passent devant et chacun garde sa tête visible.
 */
export function placerCoureurs<T extends Coureur>(entrees: readonly T[], largeur: number, debut: number, fin: number, pas = geometriePiste(entrees.length).pas): Place<T>[] {
  if (!largeur || largeur <= 0) return [];
  const score = (e: T) => (Number.isFinite(e.seances) ? Math.max(0, e.seances) : 0);
  const max = Math.max(1, ...entrees.map(score));
  const tries = [...entrees].sort((a, b) => score(b) - score(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return tries.map((e, i) => ({ e, x: positionX(score(e), max, largeur, debut, fin), couloir: i, dy: i * pas, fraction: fractionCourse(score(e), max) }));
}

/** Les rangs, ex aequo au même rang (1, 1, 3) */
export function rangsAvecEgalite(items: readonly { id: string; score: number }[]): Record<string, number> {
  const val = (x: number) => (Number.isFinite(x) ? x : 0);
  const tries = [...items].sort((a, b) => val(b.score) - val(a.score));
  const res: Record<string, number> = {};
  let rang = 0;
  let prec: number | null = null;
  tries.forEach((it, i) => {
    if (prec === null || val(it.score) !== prec) rang = i + 1;
    res[it.id] = rang;
    prec = val(it.score);
  });
  return res;
}

/** Le nombre de coureurs sur la piste : au choix 3, 5, 8, 10 ou 15 */
export const MAXIS_PISTE = [3, 5, 8, 10, 15] as const;
export type MaxiPiste = (typeof MAXIS_PISTE)[number];
export const MAXI_PISTE_DEFAUT: MaxiPiste = 8;

export function maxiPropre(v: unknown): MaxiPiste {
  const n = typeof v === 'string' ? Number(v.trim()) : v;
  return (MAXIS_PISTE as readonly unknown[]).includes(n) ? (n as MaxiPiste) : MAXI_PISTE_DEFAUT;
}

/**
 * Qui roule sur la piste quand il y a trop de monde : toujours toi, puis les mieux classés.
 * Si tu es loin derrière : le haut du classement, puis toi (loin = vrai : la piste montre un « … » et ton vrai rang).
 * Entrée : le classement complet, déjà trié (meilleur d'abord).
 */
export function choisirCoureurs<T extends Coureur>(classement: readonly T[], maxi: number): { coureurs: T[]; loin: boolean } {
  const m = Math.max(1, Math.floor(maxi));
  if (classement.length <= m) return { coureurs: [...classement], loin: false };
  const i = classement.findIndex((e) => e.moi);
  if (i < 0 || i < m) return { coureurs: classement.slice(0, m), loin: false };
  // « … » seulement si quelqu'un de caché a un autre score que toi (à égalité, tu es au même rang qu'eux)
  const moi = classement[i];
  const loin = classement.slice(m - 1, i).some((e) => e.seances !== moi.seances);
  return { coureurs: [...classement.slice(0, m - 1), moi], loin };
}
