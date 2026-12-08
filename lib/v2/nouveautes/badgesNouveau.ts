/**
 * Badges « Nouveau » (8 décembre 2026, version 3.0.5) : une pastille sur chaque endroit qui a du nouveau.
 * Logique pure, testée (__tests__/unit/badgesNouveau.test.ts). Composant : components/yoroi/v2/BadgeNouveau.tsx.
 *
 * Règle : le badge s'affiche tant que la personne n'a pas utilisé l'endroit une fois, et au plus 14 jours
 * après la première fois qu'il a été montré. Une clé de stockage par endroit ET par version : à la prochaine
 * mise à jour, les endroits repartent à neuf sans rien nettoyer.
 */

/** Les endroits qui portent un badge (6 au plus en tout, jamais sur les groupes) */
export type EndroitNouveau = 'story_plus' | 'bulle_chat' | 'fil' | 'temps_poids' | 'stats_usage';

export const ENDROITS_NOUVEAU: EndroitNouveau[] = ['story_plus', 'bulle_chat', 'fil', 'temps_poids', 'stats_usage'];
export const MAX_BADGES_NOUVEAU = 6;

/** La version dont les badges sont en cours */
export const VERSION_BADGES = '3.0.5';
/** Durée maximale d'un badge après sa première apparition */
export const JOURS_BADGE = 14;
const MS_JOUR = 24 * 60 * 60 * 1000;

export function cleBadge(endroit: EndroitNouveau, version: string = VERSION_BADGES): string {
  return `@yoroi_badge_nouveau_${version}_${endroit}`;
}

export type EtatBadge = { debut: number; utilise: boolean };

/** Lit la valeur stockée : null si absente ou illisible */
export function lireEtatBadge(brut: string | null | undefined): EtatBadge | null {
  if (!brut) return null;
  try {
    const o = JSON.parse(brut) as Partial<EtatBadge>;
    if (typeof o.debut !== 'number' || !Number.isFinite(o.debut)) return null;
    return { debut: o.debut, utilise: o.utilise === true };
  } catch {
    return null;
  }
}

export type DecisionBadge = { montrer: boolean; ecrire?: EtatBadge };

/** Faut-il montrer le badge, et faut-il noter la première apparition ? */
export function decisionBadge(brut: string | null | undefined, maintenant: number): DecisionBadge {
  const etat = lireEtatBadge(brut);
  if (!etat) return { montrer: true, ecrire: { debut: maintenant, utilise: false } };
  if (etat.utilise) return { montrer: false };
  if (maintenant - etat.debut > JOURS_BADGE * MS_JOUR) return { montrer: false };
  return { montrer: true };
}

/** Nouvel état quand la personne utilise l'endroit (garde la date de départ) */
export function etatUtilise(brut: string | null | undefined, maintenant: number): EtatBadge {
  const etat = lireEtatBadge(brut);
  return { debut: etat?.debut ?? maintenant, utilise: true };
}

export type PortsBadge = {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
};

/** Lit et décide ; en cas d'erreur de stockage, on ne montre rien */
export async function chargerBadge(p: PortsBadge, endroit: EndroitNouveau, maintenant: number): Promise<boolean> {
  try {
    const brut = await p.getItem(cleBadge(endroit));
    const d = decisionBadge(brut, maintenant);
    if (d.ecrire) await p.setItem(cleBadge(endroit), JSON.stringify(d.ecrire));
    return d.montrer;
  } catch {
    return false;
  }
}

/** Note que la personne a utilisé l'endroit */
export async function marquerBadgeUtilise(p: PortsBadge, endroit: EndroitNouveau, maintenant: number): Promise<void> {
  try {
    const brut = await p.getItem(cleBadge(endroit));
    await p.setItem(cleBadge(endroit), JSON.stringify(etatUtilise(brut, maintenant)));
  } catch {
    // sans importance : au pire le badge reste un peu plus longtemps
  }
}
