/**
 * 11 décembre 2026 (Houari : « sur les cartes c'est mon prénom qui s'affiche, je veux pouvoir mettre un pseudo ») :
 * le nom écrit en bas des cartes partagées. Trois choix, retenus pour les fois suivantes : ton prénom, ton pseudo
 * (celui de ton compte Amis, table yoroi_profils), ou rien. Sans choix enregistré : le pseudo s'il existe, sinon le prénom.
 * Un pseudo choisi mais absent n'affiche rien (jamais le prénom à la place : tu as voulu le cacher).
 * 14 décembre 2026 (Houari : « je peux même pas mettre le pseudo que je veux ») : un quatrième choix, « libre » :
 * le nom ou pseudo que tu écris toi même (24 caractères au plus, sans @ obligatoire), retenu lui aussi.
 * Fonctions pures en haut, lecture et écriture du réglage en bas.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ChoixNomCarte = 'prenom' | 'pseudo' | 'libre' | 'rien';

export const CHOIX_NOM_CARTE: ChoixNomCarte[] = ['prenom', 'pseudo', 'libre', 'rien'];
export const CLE_CHOIX_NOM_CARTE = 'yoroi.partage.nomCarte';
/** Le pseudo du compte Amis, gardé sur le téléphone pour l'afficher même hors ligne */
export const CLE_PSEUDO_SOCIAL = 'yoroi.partage.pseudoSocial';
/** Le nom écrit à la main (choix « libre ») */
export const CLE_NOM_LIBRE = 'yoroi.partage.nomLibre';
/** 24 caractères au plus sur la carte */
export const LONGUEUR_NOM_LIBRE = 24;

/** Le nom écrit à la main, propre : sans retour à la ligne ni caractère invisible, espaces simples, 24 caractères au plus */
export function nettoyerNomLibre(x: string | null | undefined): string {
  const propre = String(x ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(propre).slice(0, LONGUEUR_NOM_LIBRE).join('').trim();
}

/** Une valeur lue dans le stockage, ou null si elle n'est pas un des trois choix */
export function choixValide(x: unknown): ChoixNomCarte | null {
  return typeof x === 'string' && (CHOIX_NOM_CARTE as string[]).includes(x) ? (x as ChoixNomCarte) : null;
}

/** Le choix appliqué : celui enregistré, sinon le pseudo s'il existe, sinon le prénom */
export function choixEffectif(enregistre: ChoixNomCarte | null, pseudo: string | null | undefined): ChoixNomCarte {
  if (enregistre) return enregistre;
  return (pseudo ?? '').trim() ? 'pseudo' : 'prenom';
}

/** Le texte écrit sur la carte : « @pseudo », le prénom tel quel, ton nom écrit à la main, ou une chaîne vide */
export function nomSurCarte(choix: ChoixNomCarte, prenom: string | null | undefined, pseudo: string | null | undefined, libre?: string | null): string {
  if (choix === 'rien') return '';
  if (choix === 'libre') return nettoyerNomLibre(libre);
  if (choix === 'pseudo') {
    const p = (pseudo ?? '').trim().replace(/^@+/, '').replace(/\s+/g, '');
    return p ? `@${p}` : '';
  }
  return (prenom ?? '').trim().replace(/\s+/g, ' ');
}

/**
 * 15 décembre 2026 (Houari, écran Partager : « je veux pouvoir écrire le nom que je veux, directement là ») :
 * ce que montre la puce du nom écrit à la main. Le nom lui même s'il existe, sinon vide (l'écran met alors
 * « Écrire mon nom »).
 */
export function etiquetteNomLibre(libre: string | null | undefined): string {
  return nettoyerNomLibre(libre);
}

/** Le texte proposé quand le champ s'ouvre : le nom écrit à la main, sinon le nom déjà sur les cartes */
export function nomDeDepart(libre: string | null | undefined, nomActuel: string | null | undefined): string {
  return nettoyerNomLibre(libre) || nettoyerNomLibre(nomActuel);
}

/**
 * Le choix après OK : un nom écrit choisit « libre » ; un champ vidé revient au choix par défaut
 * (le pseudo s'il existe, sinon le prénom), pour ne jamais laisser une carte sans nom par mégarde.
 */
export function choixApresNomLibre(propre: string, pseudo: string | null | undefined): ChoixNomCarte {
  return nettoyerNomLibre(propre) ? 'libre' : choixEffectif(null, pseudo);
}

/** Toucher une puce : la puce du nom libre déjà choisie, ou sans nom encore écrit, ouvre le champ */
export function ouvreLeChamp(ch: ChoixNomCarte, choixActuel: ChoixNomCarte, libre: string | null | undefined): boolean {
  if (ch !== 'libre') return false;
  return choixActuel === 'libre' || !nettoyerNomLibre(libre);
}

export async function lireChoixNomCarte(): Promise<ChoixNomCarte | null> {
  return choixValide(await AsyncStorage.getItem(CLE_CHOIX_NOM_CARTE).catch(() => null));
}

export async function ecrireChoixNomCarte(c: ChoixNomCarte): Promise<void> {
  await AsyncStorage.setItem(CLE_CHOIX_NOM_CARTE, c).catch(() => undefined);
}

export async function lireNomLibre(): Promise<string> {
  return nettoyerNomLibre(await AsyncStorage.getItem(CLE_NOM_LIBRE).catch(() => null));
}

/** Enregistre le nom écrit à la main et choisit « libre » (vide : revient au choix par défaut) */
export async function ecrireNomLibre(x: string): Promise<string> {
  const propre = nettoyerNomLibre(x);
  await AsyncStorage.setItem(CLE_NOM_LIBRE, propre).catch(() => undefined);
  return propre;
}

/**
 * OK dans le champ : enregistre le nom propre et le choix qui va avec (même stockage pour l'écran Partager et
 * sa feuille Personnaliser, lu par useCardIdentity). Rend le nom et le choix enregistrés.
 */
export async function validerNomLibre(x: string, pseudo: string | null | undefined): Promise<{ nom: string; choix: ChoixNomCarte }> {
  const nom = await ecrireNomLibre(x);
  const choix = choixApresNomLibre(nom, pseudo);
  await ecrireChoixNomCarte(choix);
  return { nom, choix };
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
