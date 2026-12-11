/**
 * 11 décembre 2026 (Houari : « sur les cartes c'est mon prénom qui s'affiche, je veux pouvoir mettre un pseudo ») :
 * le nom écrit en bas des cartes partagées. Trois choix, retenus pour les fois suivantes : ton prénom, ton pseudo
 * (celui de ton compte Amis, table yoroi_profils), ou rien. Sans choix enregistré : le pseudo s'il existe, sinon le prénom.
 * Un pseudo choisi mais absent n'affiche rien (jamais le prénom à la place : tu as voulu le cacher).
 * Fonctions pures en haut, lecture et écriture du réglage en bas.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ChoixNomCarte = 'prenom' | 'pseudo' | 'rien';

export const CHOIX_NOM_CARTE: ChoixNomCarte[] = ['prenom', 'pseudo', 'rien'];
export const CLE_CHOIX_NOM_CARTE = 'yoroi.partage.nomCarte';
/** Le pseudo du compte Amis, gardé sur le téléphone pour l'afficher même hors ligne */
export const CLE_PSEUDO_SOCIAL = 'yoroi.partage.pseudoSocial';

/** Une valeur lue dans le stockage, ou null si elle n'est pas un des trois choix */
export function choixValide(x: unknown): ChoixNomCarte | null {
  return typeof x === 'string' && (CHOIX_NOM_CARTE as string[]).includes(x) ? (x as ChoixNomCarte) : null;
}

/** Le choix appliqué : celui enregistré, sinon le pseudo s'il existe, sinon le prénom */
export function choixEffectif(enregistre: ChoixNomCarte | null, pseudo: string | null | undefined): ChoixNomCarte {
  if (enregistre) return enregistre;
  return (pseudo ?? '').trim() ? 'pseudo' : 'prenom';
}

/** Le texte écrit sur la carte : « @pseudo », le prénom tel quel, ou une chaîne vide */
export function nomSurCarte(choix: ChoixNomCarte, prenom: string | null | undefined, pseudo: string | null | undefined): string {
  if (choix === 'rien') return '';
  if (choix === 'pseudo') {
    const p = (pseudo ?? '').trim().replace(/^@+/, '').replace(/\s+/g, '');
    return p ? `@${p}` : '';
  }
  return (prenom ?? '').trim().replace(/\s+/g, ' ');
}

export async function lireChoixNomCarte(): Promise<ChoixNomCarte | null> {
  return choixValide(await AsyncStorage.getItem(CLE_CHOIX_NOM_CARTE).catch(() => null));
}

export async function ecrireChoixNomCarte(c: ChoixNomCarte): Promise<void> {
  await AsyncStorage.setItem(CLE_CHOIX_NOM_CARTE, c).catch(() => undefined);
}

export async function lirePseudoGarde(): Promise<string | null> {
  const p = await AsyncStorage.getItem(CLE_PSEUDO_SOCIAL).catch(() => null);
  return p && p.trim() ? p.trim() : null;
}

/**
 * Le pseudo du compte Amis, lu sur le serveur quand c'est possible (puis gardé), sinon celui gardé.
 * Jamais d'erreur : hors ligne ou sans compte, on rend ce qu'on a.
 */
export async function chargerPseudoSocial(): Promise<string | null> {
  const garde = await lirePseudoGarde();
  try {
    const { lireMonProfil } = await import('@/lib/v2/social/compte');
    const p = await lireMonProfil();
    const pseudo = (p?.pseudo ?? '').trim();
    if (pseudo && pseudo !== garde) await AsyncStorage.setItem(CLE_PSEUDO_SOCIAL, pseudo).catch(() => undefined);
    return pseudo || garde;
  } catch {
    return garde;
  }
}
