/**
 * 8 décembre 2026 (Houari, en séance : « quand le temps de repos est réduit, améliore son affichage dans un beau
 * design, et je dois toujours pouvoir le déplacer dans l'écran ») : la logique de la pastille de repos réduite
 * (components/yoroi/v2/seance/RestBar.tsx), sans React pour être testée seule.
 * 1. son état : repos, alerte (10 dernières secondes) ou fini (« Ça repart ») ;
 * 2. ses couleurs, en clair et en sombre ;
 * 3. où elle peut aller : dans les marges sûres (encoche, barre du bas), collée doucement au bord le plus proche ;
 * 4. la place où tu l'as posée, retenue pour la suite de la séance.
 */

export type EtatPastille = 'repos' | 'alerte' | 'fini';

/** Les dix dernières secondes passent en alerte douce, zéro est « Ça repart » */
export function etatPastille(resteSec: number): EtatPastille {
  if (resteSec <= 0) return 'fini';
  if (resteSec <= 10) return 'alerte';
  return 'repos';
}

export type CouleursPastille = {
  /** fond de la pastille (posé sur le flou en iOS) */
  fond: string;
  /** l'anneau de progression et les détails */
  vif: string;
  /** le libellé et le bouton Passer */
  profond: string;
  /** le temps */
  chiffres: string;
  /** le fond de l'anneau, la piste vide */
  piste: string;
  /** les pastilles − et + */
  bouton: string;
  boutonAppui: string;
  /** le liseré qui détache la pastille du fond */
  bord: string;
};

// Clair : mousse du repos, or doux de l'alerte, bleu de l'effort quand ça repart (mêmes teintes que les chronos)
const CLAIR: Record<EtatPastille, Pick<CouleursPastille, 'fond' | 'vif' | 'profond'>> = {
  repos: { fond: 'rgba(238,243,228,0.86)', vif: '#6E8C3A', profond: '#4F6B28' },
  alerte: { fond: 'rgba(248,239,218,0.88)', vif: '#C59D45', profond: '#8A6A22' },
  fini: { fond: 'rgba(236,240,255,0.88)', vif: '#4C6EF5', profond: '#23358F' },
};
// Sombre : les tuiles de la palette nuit (livePalette P_SOMBRE), couleurs éclaircies lisibles (AA)
const SOMBRE: Record<EtatPastille, Pick<CouleursPastille, 'fond' | 'vif' | 'profond'>> = {
  repos: { fond: 'rgba(31,39,29,0.88)', vif: '#93B562', profond: '#A8C77A' },
  alerte: { fond: 'rgba(40,36,28,0.90)', vif: '#D8B562', profond: '#E8C66A' },
  fini: { fond: 'rgba(30,37,55,0.90)', vif: '#8FA8DE', profond: '#DCE3FF' },
};

export function couleursPastille(etat: EtatPastille, sombre: boolean): CouleursPastille {
  const c = (sombre ? SOMBRE : CLAIR)[etat];
  return sombre
    ? { ...c, chiffres: '#ECEAE3', piste: 'rgba(255,255,255,0.10)', bouton: 'rgba(255,255,255,0.08)', boutonAppui: 'rgba(255,255,255,0.16)', bord: 'rgba(255,255,255,0.08)' }
    : { ...c, chiffres: '#1D2029', piste: 'rgba(29,32,41,0.08)', bouton: 'rgba(255,255,255,0.78)', boutonAppui: 'rgba(255,255,255,0.5)', bord: 'rgba(255,255,255,0.9)' };
}

export type Point = { x: number; y: number };
/** L'écran et ses marges sûres */
export type Cadre = { largeur: number; hauteur: number; hautSur: number; basSur: number; marge: number };
export type Taille = { l: number; h: number };
export type Bornes = { minX: number; maxX: number; minY: number; maxY: number };

/** Où le coin haut gauche de la pastille peut aller sans passer sous l'encoche ni sous la barre du bas */
export function bornesPastille(cadre: Cadre, taille: Taille): Bornes {
  const minX = cadre.marge;
  const maxX = Math.max(minX, cadre.largeur - cadre.marge - taille.l);
  const minY = cadre.hautSur + cadre.marge;
  const maxY = Math.max(minY, cadre.hauteur - cadre.basSur - cadre.marge - taille.h);
  return { minX, maxX, minY, maxY };
}

export function bornerPastille(p: Point, b: Bornes): Point {
  return { x: Math.min(b.maxX, Math.max(b.minX, p.x)), y: Math.min(b.maxY, Math.max(b.minY, p.y)) };
}

/**
 * Au lâcher : la pastille reste dans les marges et se colle au bord le plus proche (gauche, droite, haut ou bas).
 * L'autre direction garde l'endroit où tu l'as posée : tu peux la mettre n'importe où le long du bord.
 */
export function aimanterPastille(p: Point, b: Bornes): Point {
  const q = bornerPastille(p, b);
  const d = [
    { bord: 'gauche', dist: q.x - b.minX },
    { bord: 'droite', dist: b.maxX - q.x },
    { bord: 'haut', dist: q.y - b.minY },
    { bord: 'bas', dist: b.maxY - q.y },
  ].sort((a, z) => a.dist - z.dist)[0];
  if (d.bord === 'gauche') return { ...q, x: b.minX };
  if (d.bord === 'droite') return { ...q, x: b.maxX };
  if (d.bord === 'haut') return { ...q, y: b.minY };
  return { ...q, y: b.maxY };
}

/** Place de départ : centrée, au-dessus du bas (comme l'ancienne barre) */
export function positionDepart(cadre: Cadre, taille: Taille, bas: number): Point {
  const b = bornesPastille(cadre, taille);
  return bornerPastille({ x: (cadre.largeur - taille.l) / 2, y: cadre.hauteur - bas - taille.h }, b);
}

// La place choisie, gardée en mémoire le temps de la séance (un repos suivant la reprend).
// Au-delà de 3 heures sans repos, c'est une autre séance : retour à la place de départ.
const OUBLI_MS = 3 * 60 * 60 * 1000;
let memoire: { p: Point; quand: number } | null = null;

export function retenirPositionPastille(p: Point, maintenant: number = Date.now()): void {
  memoire = { p, quand: maintenant };
}

export function positionPastilleRetenue(maintenant: number = Date.now()): Point | null {
  if (!memoire) return null;
  if (maintenant - memoire.quand > OUBLI_MS) {
    memoire = null;
    return null;
  }
  // chaque repos qui la reprend prolonge la séance
  memoire.quand = maintenant;
  return memoire.p;
}

export function oublierPositionPastille(): void {
  memoire = null;
}
