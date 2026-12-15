/**
 * Nettoyage d'un nom d'exercice avant envoi anonyme (15 decembre 2026, accord de Houari).
 * Fonctions pures, sans stockage ni reseau : utilisees par lib/v2/seance/recherchesIntrouvables.ts (ce qui part)
 * et par utils/telemetryPostHog.ts (liste blanche, dernier filet avant PostHog).
 *
 * Ce qui peut partir : le nom tape d'un exercice cree ou cherche sans resultat, en minuscules, espaces resserres,
 * 40 caracteres au plus. Jamais s'il ressemble a un e-mail, une adresse web ou un numero (6 chiffres ou plus).
 */

export const LONGUEUR_MAX = 40;
export const LONGUEUR_MIN = 3;

/** Un e-mail, un numero de telephone ou une adresse web : jamais garde, jamais envoye */
export function ressembleDonneePerso(brut: string): boolean {
  const s = String(brut ?? '');
  if (/@/.test(s)) return true;
  if (/(https?:|www\.)/i.test(s)) return true;
  const chiffres = s.replace(/\D/g, '');
  if (chiffres.length >= 6) return true;
  return false;
}

/**
 * Terme pret a etre garde ou envoye : minuscules, espaces resserres, 40 caracteres au plus.
 * Null s'il est trop court ou s'il ressemble a une donnee personnelle.
 */
export function nettoyerTerme(brut: string): string | null {
  const s = String(brut ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  if (s.length < LONGUEUR_MIN) return null;
  if (ressembleDonneePerso(s)) return null;
  const coupe = s.slice(0, LONGUEUR_MAX).trim();
  return coupe.length >= LONGUEUR_MIN ? coupe : null;
}

/** Vrai si la valeur est deja un terme nettoye (sert de liste blanche cote PostHog) */
export function estTermePropre(v: unknown): boolean {
  return typeof v === 'string' && v.length > 0 && nettoyerTerme(v) === v;
}

/**
 * Identifiant de liste fermee (muscle de la bibliotheque, materiel) : sans accent, minuscules, tirets bas.
 * « ÉPAULES » donne epaules, « AVANT-BRAS » donne avant_bras. Autre chose qu'un mot court donne autre.
 */
export function identifiantCategorie(brut: string | null | undefined): string {
  const s = String(brut ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return /^[a-z_]{2,30}$/.test(s) ? s : 'autre';
}
