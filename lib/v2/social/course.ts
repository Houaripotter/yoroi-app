/**
 * 7 décembre 2026 (demande de Houari) : la course de la semaine entre amis.
 * Chacun choisit son véhicule (voiture, moto, trottinette...) et roule sur la piste DÉPART → ARRIVÉE
 * selon ses séances. Toutes les 5 secondes la course se rejoue depuis le départ.
 *
 * Fonctions PURES (aucun import) : la liste fermée des véhicules, la lecture tolérante d'une valeur,
 * le véhicule par défaut (stable, tiré de l'identifiant), les places sur la piste et la durée du trajet.
 */

/** La liste fermée des véhicules, dans l'ordre de la grille de choix */
export const VEHICULES = ['voiture', 'moto', 'trottinette', 'velo', 'skate', 'kart', 'cheval', 'fusee'] as const;
export type Vehicule = (typeof VEHICULES)[number];

/** Toutes les 5 secondes, la course repart du départ */
export const INTERVALLE_COURSE_MS = 5000;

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
  x: number;
  /** décalage vertical, quand deux coureurs se touchent : l'un monte, l'autre descend */
  dy: number;
  fraction: number;
}

/** Les couloirs quand deux coureurs se touchent : sur la piste, un peu au dessus, un peu en dessous */
export const COULOIRS = [0, -14, 12] as const;

/**
 * Place tout le monde sur la piste, du dernier au premier. Quand un coureur touche le précédent
 * (moins de ecartMin points), il prend le couloir suivant. Toi dessiné en dernier, au dessus des autres.
 */
export function placerCoureurs<T extends Coureur>(entrees: readonly T[], largeur: number, debut: number, fin: number, ecartMin = 34): Place<T>[] {
  if (!largeur || largeur <= 0) return [];
  const max = Math.max(1, ...entrees.map((e) => (Number.isFinite(e.seances) ? e.seances : 0)));
  const tries = [...entrees].sort((a, b) => a.seances - b.seances || (a.moi === b.moi ? a.id.localeCompare(b.id) : a.moi ? 1 : -1));
  const res: Place<T>[] = [];
  let precedent = -Infinity;
  let couloir = 0;
  for (const e of tries) {
    const x = positionX(e.seances, max, largeur, debut, fin);
    couloir = x - precedent < ecartMin ? (couloir + 1) % COULOIRS.length : 0;
    res.push({ e, x, dy: COULOIRS[couloir], fraction: fractionCourse(e.seances, max) });
    precedent = x;
  }
  return [...res.filter((p) => !p.e.moi), ...res.filter((p) => p.e.moi)];
}

/**
 * La durée du trajet depuis le départ : environ 1,6 s, un peu plus court pour qui va loin,
 * pour que celui qui mène passe la ligne en premier. Entre 1250 et 1600 ms.
 */
export function dureeTrajet(fraction: number): number {
  const f = Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0));
  return Math.round(1600 - 350 * f);
}
