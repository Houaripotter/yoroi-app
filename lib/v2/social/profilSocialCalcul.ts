/**
 * 8 décembre 2026 (Houari : « le fil, le classement, le profil, ce n'est pas pareil qu'INRO ») : les calculs PURS
 * de l'espace Amis repris d'INRO (palier de la semaine, chiffres du profil, ordre des ronds, « qui a aimé »).
 * Aucun appel réseau ici : tout est testé dans __tests__/unit/profilSocialCalcul.test.ts.
 */

/** Les paliers de la semaine, comme les paliers de la ligue d'INRO, mais comptés en séances */
export type IdPalier = 'depart' | 'bronze' | 'argent' | 'or' | 'diamant';

export interface Palier {
  id: IdPalier;
  /** séances de la période qu'il faut pour l'atteindre */
  min: number;
  couleur: string;
}

export const PALIERS: readonly Palier[] = [
  { id: 'depart', min: 0, couleur: '#9AA3B5' },
  { id: 'bronze', min: 1, couleur: '#C98B5A' },
  { id: 'argent', min: 3, couleur: '#8E99AD' },
  { id: 'or', min: 5, couleur: '#D4A72C' },
  { id: 'diamant', min: 7, couleur: '#3E9BD6' },
];

export interface EtatPalier {
  actuel: Palier;
  suivant: Palier | null;
  /** avancée vers le palier suivant, de 0 à 1 (1 au plus haut palier) */
  part: number;
  /** séances qui manquent pour le palier suivant (0 au plus haut palier) */
  manque: number;
}

/** Le palier atteint avec ce nombre de séances, et ce qu'il manque pour le suivant */
export function palierSeances(seances: number): EtatPalier {
  const n = Number.isFinite(seances) && seances > 0 ? Math.floor(seances) : 0;
  let i = 0;
  for (let k = 0; k < PALIERS.length; k += 1) if (n >= PALIERS[k].min) i = k;
  const actuel = PALIERS[i];
  const suivant = PALIERS[i + 1] ?? null;
  if (!suivant) return { actuel, suivant: null, part: 1, manque: 0 };
  const part = (n - actuel.min) / (suivant.min - actuel.min);
  return { actuel, suivant, part: Math.max(0, Math.min(1, part)), manque: suivant.min - n };
}

/** Une ligne de my_follows, réduite à ce qui sert au calcul */
export interface SuiviMin {
  direction: 'abonne' | 'abonnement';
  status: 'pending' | 'accepted';
}

/** Les chiffres du profil : abonnés et abonnements acceptés, demandes d'abonnement en attente */
export function chiffresSuivis(suivis: readonly SuiviMin[]): { abonnes: number; abonnements: number; demandes: number } {
  let abonnes = 0;
  let abonnements = 0;
  let demandes = 0;
  for (const s of suivis) {
    if (s.direction === 'abonne' && s.status === 'accepted') abonnes += 1;
    else if (s.direction === 'abonne' && s.status === 'pending') demandes += 1;
    else if (s.direction === 'abonnement' && s.status === 'accepted') abonnements += 1;
  }
  return { abonnes, abonnements, demandes };
}

/** Les ronds du haut du fil : toi d'abord, puis ceux qui se sont le plus entraînés, puis par pseudo */
export function trierRonds<T extends { moi: boolean; seances: number; pseudo: string }>(entrees: readonly T[]): T[] {
  return [...entrees].sort((a, b) => {
    if (a.moi !== b.moi) return a.moi ? -1 : 1;
    if (b.seances !== a.seances) return b.seances - a.seances;
    return a.pseudo.localeCompare(b.pseudo);
  });
}

/** Mes publications pour la grille du profil : les plus récentes d'abord, sans doublon */
export function publicationsDuProfil<T extends { id: string; created_at: string; is_mine?: boolean }>(pubs: readonly T[]): T[] {
  const vues = new Set<string>();
  const r: T[] = [];
  for (const p of pubs) {
    if (p.is_mine === false || vues.has(p.id)) continue;
    vues.add(p.id);
    r.push(p);
  }
  return r.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/**
 * « Qui a aimé » : on ne montre que les profils qu'on a le droit de voir (soi et ses amis, règle du serveur).
 * Les autres sont comptés, jamais nommés.
 */
export function partagerQuiAime(total: number, visibles: number): { autres: number } {
  const t = Math.max(0, Math.floor(total));
  return { autres: Math.max(0, t - Math.max(0, Math.floor(visibles))) };
}

/** Le côté d'une case de la grille du profil (3 colonnes, comme INRO) */
export function coteCase(largeurEcran: number, colonnes = 3, marges = 32, ecart = 4, maxi = 640): number {
  const utile = Math.min(largeurEcran, maxi) - marges - ecart * (colonnes - 1);
  return Math.max(60, Math.floor(utile / colonnes));
}
