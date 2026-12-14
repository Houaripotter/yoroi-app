/**
 * 14 décembre 2026 (Houari, écran Partager : « je veux partager ça me dit non, ça me perd dans des trucs de fou »).
 * « Où publier ? » : la petite feuille qui s'ouvre sous le bouton Publier de l'écran Partager.
 *  - YOROI : « Mes amis YOROI » ou « Tout YOROI ». Depuis le 14 décembre 2026 (posts.visibilite), c'est la visibilité de
 *    CETTE publication : ton compte ne change plus. Les anciennes publications gardent la règle de ton compte.
 *  - INRO : seulement avec un profil INRO sur le même compte. La copie INRO va à tes amis INRO (règle du serveur INRO).
 * Le choix est retenu pour la fois suivante. Chaque blocage a un message clair et un bouton qui débloque.
 * Fonctions pures en haut (testées), lecture et écriture du choix en bas.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { traduire } from '@/lib/i18n/tr';
import type { ResumePublication } from '@/lib/v2/social/fil';

export type CibleYoroi = 'amis' | 'public';
/** yoroi : null quand la case YOROI n'est pas cochée */
export type OuPublier = { yoroi: CibleYoroi | null; inro: boolean };

export const CLE_OU_PUBLIER = 'yoroi.partage.ouPublier';

/** Le choix retenu. cible : « Mes amis » ou « Tout YOROI » la dernière fois (absente dans les choix d'avant le 14 décembre) */
export type ChoixGarde = { yoroi: boolean; inro: boolean; cible?: CibleYoroi };

/** Un choix lu dans le stockage, ou null s'il est abîmé */
export function lireChoixBrut(brut: string | null | undefined): ChoixGarde | null {
  if (!brut) return null;
  try {
    const x = JSON.parse(brut) as { yoroi?: unknown; inro?: unknown; cible?: unknown };
    if (typeof x?.yoroi !== 'boolean' || typeof x?.inro !== 'boolean') return null;
    const g: ChoixGarde = { yoroi: x.yoroi, inro: x.inro };
    if (x.cible === 'amis' || x.cible === 'public') g.cible = x.cible;
    return g;
  } catch {
    return null;
  }
}

/**
 * Le choix de départ : celui de la dernière fois. Sans cible retenue, celle qui suit ton compte
 * (privé : tes amis ; public : tout YOROI). Première fois : YOROI coché, INRO non. Sans profil INRO, INRO n'est jamais coché.
 */
export function choixDeDepart(garde: ChoixGarde | null, comptePrive: boolean, aInro: boolean): OuPublier {
  const cible: CibleYoroi = garde?.cible ?? (comptePrive ? 'amis' : 'public');
  if (!garde) return { yoroi: cible, inro: false };
  const ou: OuPublier = { yoroi: garde.yoroi ? cible : null, inro: aInro && garde.inro };
  // jamais rien de coché au départ : YOROI revient
  if (!ou.yoroi && !ou.inro) ou.yoroi = cible;
  return ou;
}

/** Toucher « Mes amis YOROI » ou « Tout YOROI » : coche celle-ci, ou décoche si elle l'était déjà */
export function toucherYoroi(ou: OuPublier, cible: CibleYoroi): OuPublier {
  return { ...ou, yoroi: ou.yoroi === cible ? null : cible };
}

/** Vrai si au moins un endroit est coché (INRO compte seulement avec un profil INRO) */
export function peutPublier(ou: OuPublier, aInro: boolean): boolean {
  return !!ou.yoroi || (aInro && ou.inro);
}

/** La visibilité envoyée avec la publication YOROI (null : pas de publication YOROI). Le compte, lui, ne change jamais ici. */
export function visibiliteDe(ou: OuPublier): CibleYoroi | null {
  return ou.yoroi;
}

/** Le résumé sous les cases : qui verra la publication */
export function resumeOu(ou: OuPublier, aInro: boolean): { lignes: string[] } {
  const lignes: string[] = [];
  if (ou.yoroi === 'amis') lignes.push(traduire('Tes amis YOROI et les abonnés que tu as acceptés la verront dans leur fil.'));
  if (ou.yoroi === 'public') lignes.push(traduire('Tout YOROI pourra la voir, aussi dans Découvrir.'));
  if (aInro && ou.inro) lignes.push(traduire('Tes amis INRO la verront dans leur fil.'));
  if (!lignes.length) lignes.push(traduire('Coche au moins un endroit.'));
  return { lignes };
}

/** Ce qui est retenu pour la fois suivante, avec « Mes amis » ou « Tout YOROI » */
export function choixAGarder(ou: OuPublier, cibleAvant?: CibleYoroi): string {
  const cible = ou.yoroi ?? cibleAvant;
  return JSON.stringify(cible ? { yoroi: !!ou.yoroi, inro: ou.inro, cible } : { yoroi: !!ou.yoroi, inro: ou.inro });
}

/**
 * Le résumé de séance joint à la publication. « Cacher mes charges » : ni tonnage ni record de charge,
 * comme sur la carte. Un résumé vide n'est pas joint.
 */
export function resumeJoint(r: ResumePublication | null | undefined, cacher: boolean): ResumePublication | null {
  if (!r) return null;
  const x: ResumePublication = { ...r };
  if (cacher) {
    delete x.tonnage_kg;
    delete x.records;
    delete x.record;
  }
  return Object.keys(x).length ? x : null;
}

/** Ce qui débloque, en un toucher */
export type ActionDeblocage = 'connecter' | 'regles' | 'reessayer' | 'changer_texte' | 'partager_ailleurs';
export type Blocage = { message: string; action: ActionDeblocage };

/**
 * Le message clair d'un échec de publication, et le bouton qui débloque. Jamais d'impasse :
 * même la limite du jour propose de partager ailleurs.
 * avecTexte : un petit mot a été écrit (un refus du filtre vient alors souvent de lui).
 */
export function blocageDe(code: string | null | undefined, avecTexte = false): Blocage {
  switch (code) {
    case 'non_connecte':
      return { message: traduire('Ta connexion a expiré. Reconnecte toi pour publier.'), action: 'connecter' };
    case 'profil_absent':
    case 'pas_pret':
      return { message: traduire('Pour publier, connecte toi et choisis ton pseudo. Ça prend une minute.'), action: 'connecter' };
    case 'regles':
      return { message: traduire('Pour publier, accepte d’abord les règles de la communauté.'), action: 'regles' };
    case 'contenu_refuse':
      return avecTexte
        ? { message: traduire('Le filtre a refusé ce texte ou cette image. Change ton petit mot et réessaie.'), action: 'changer_texte' }
        : { message: traduire('Le filtre a refusé cette image. Choisis une autre carte, ou partage la ailleurs.'), action: 'partager_ailleurs' };
    case 'trop_frequent':
      return { message: traduire('Tu as déjà publié 20 fois aujourd’hui. Tu peux encore la partager ailleurs.'), action: 'partager_ailleurs' };
    case 'reseau':
      return { message: traduire('Pas de réseau pour l’instant. Ta carte est prête, réessaie dès que tu as du réseau.'), action: 'reessayer' };
    case 'filtre_indisponible':
    case 'moderation_requise':
      return { message: traduire('La vérification de la publication n’a pas répondu. Réessaie dans un instant.'), action: 'reessayer' };
    case 'carte_pas_prete':
      return { message: traduire('La carte n’a pas pu se dessiner. Réessaie.'), action: 'reessayer' };
    case 'photo_trop_lourde':
    case 'photo_absente':
      return { message: traduire('L’image de la carte n’est pas partie. Réessaie.'), action: 'reessayer' };
    case 'inro':
      return { message: traduire('INRO n’a pas reçu la publication. Réessaie.'), action: 'reessayer' };
    case 'inro_apres_yoroi':
      return { message: traduire('C’est publié dans YOROI, mais INRO n’a pas suivi. Réessaie pour INRO.'), action: 'reessayer' };
    default:
      return { message: traduire('La publication n’est pas partie. Réessaie.'), action: 'reessayer' };
  }
}

export async function lireOuPublier(): Promise<ChoixGarde | null> {
  return lireChoixBrut(await AsyncStorage.getItem(CLE_OU_PUBLIER).catch(() => null));
}

export async function ecrireOuPublier(ou: OuPublier): Promise<void> {
  // YOROI décoché : on garde « Mes amis » ou « Tout YOROI » de la dernière fois
  const avant = ou.yoroi ? undefined : (await lireOuPublier())?.cible;
  await AsyncStorage.setItem(CLE_OU_PUBLIER, choixAGarder(ou, avant)).catch(() => undefined);
}
