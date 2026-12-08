/**
 * 8 décembre 2026 (passe « premium » de l'espace Amis) : petits calculs purs du fil, testés à part.
 *  - les liens signés des photos sont gardés 50 minutes (ils valent une heure) : pas de nouvel appel au serveur
 *    à chaque fois qu'une carte réapparaît ;
 *  - les proportions d'une photo sont bornées (ni trop haute, ni trop large).
 */

export const DUREE_LIEN_MS = 50 * 60 * 1000;

export type CacheLiens = Map<string, { url: string; expire: number }>;

/** Le lien encore valable pour ce chemin, ou null */
export function lienEnCache(cache: CacheLiens, chemin: string, maintenant: number): string | null {
  const e = cache.get(chemin);
  if (!e) return null;
  if (e.expire <= maintenant) {
    cache.delete(chemin);
    return null;
  }
  return e.url;
}

/** Garde un lien ; le cache ne grossit pas sans fin (300 liens au plus, les plus anciens sortent) */
export function garderLien(cache: CacheLiens, chemin: string, url: string, maintenant: number, max = 300): void {
  cache.delete(chemin);
  cache.set(chemin, { url, expire: maintenant + DUREE_LIEN_MS });
  while (cache.size > max) {
    const premier = cache.keys().next().value;
    if (premier === undefined) break;
    cache.delete(premier);
  }
}

/** Largeur sur hauteur, entre 0,6 (portrait) et 1,6 (paysage) ; null si inconnu */
export function borneRatio(largeur: number, hauteur: number): number | null {
  if (!(largeur > 0) || !(hauteur > 0)) return null;
  return Math.max(0.6, Math.min(1.6, largeur / hauteur));
}

/**
 * 8 décembre 2026, soir : les proportions d'une photo montrée en entier (jamais recadrée), de 0,5 à 1,6.
 * Une carte en Story (9:16, 0,5625) garde son cadre exact : sa barre du bas n'est plus coupée.
 */
export function borneRatioEntier(largeur: number, hauteur: number): number | null {
  if (!(largeur > 0) || !(hauteur > 0)) return null;
  return Math.max(0.5, Math.min(1.6, largeur / hauteur));
}
