/**
 * Classements entre amis : âge minimum de 15 ans (recommandation CNIL pour un traitement fondé sur le consentement,
 * plan du 5 décembre 2026). Fonctions PURES.
 *
 * Sources, dans l'ordre : la date de naissance du profil local, sinon l'âge saisi dans le profil, sinon une année
 * de naissance déclarée sur l'écran des classements. Rien de tout cela ne part du téléphone : le serveur reçoit
 * seulement « 15 ans ou plus : oui ».
 */

export const AGE_MINIMUM = 15;

/** L'âge exact à une date, depuis 'AAAA-MM-JJ'. null si la date est illisible ou dans le futur. */
export function ageDepuisNaissance(naissance: string | null | undefined, aujourdhui: Date): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(naissance ?? '');
  if (!m) return null;
  const a = Number(m[1]);
  const mo = Number(m[2]);
  const j = Number(m[3]);
  if (a < 1900 || mo < 1 || mo > 12 || j < 1 || j > 31) return null;
  let age = aujourdhui.getFullYear() - a;
  const avantAnniversaire = aujourdhui.getMonth() + 1 < mo || (aujourdhui.getMonth() + 1 === mo && aujourdhui.getDate() < j);
  if (avantAnniversaire) age -= 1;
  return age >= 0 ? age : null;
}

/**
 * L'âge sûr avec la seule année de naissance : on suppose l'anniversaire au 31 décembre,
 * donc on ne surestime jamais l'âge.
 */
export function ageDepuisAnnee(annee: number | string | null | undefined, aujourdhui: Date): number | null {
  const a = Number(annee);
  if (!Number.isInteger(a) || a < 1900 || a > aujourdhui.getFullYear()) return null;
  return ageDepuisNaissance(`${a}-12-31`, aujourdhui);
}

/**
 * L'âge à retenir. null : inconnu, il faut demander l'année de naissance.
 */
export function ageConnu(
  profil: { birth_date?: string | null; age?: number | null } | null | undefined,
  anneeDeclaree: number | string | null | undefined,
  aujourdhui: Date,
): number | null {
  const parDate = ageDepuisNaissance(profil?.birth_date, aujourdhui);
  if (parDate !== null) return parDate;
  const parAge = Number(profil?.age);
  if (Number.isInteger(parAge) && parAge > 0 && parAge < 120) return parAge;
  return ageDepuisAnnee(anneeDeclaree, aujourdhui);
}

export function assezAge(age: number | null): boolean {
  return age !== null && age >= AGE_MINIMUM;
}
