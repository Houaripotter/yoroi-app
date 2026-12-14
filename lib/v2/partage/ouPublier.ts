/**
 * 14 décembre 2026 (Houari, écran Partager : « je veux partager ça me dit non, ça me perd dans des trucs de fou »).
 * « Où publier ? » : la petite feuille qui s'ouvre sous le bouton Publier de l'écran Partager.
 *  - YOROI : « Mes amis YOROI » ou « Tout YOROI ». Le serveur ne règle pas la visibilité publication par publication :
 *    c'est ton compte, privé (amis et abonnés acceptés) ou public (tout le monde, aussi dans Découvrir), qui décide.
 *    Choisir l'autre option change donc ton compte, et la feuille le dit en clair avant de publier.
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

/** Un choix lu dans le stockage, ou null s'il est abîmé */
export function lireChoixBrut(brut: string | null | undefined): { yoroi: boolean; inro: boolean } | null {
  if (!brut) return null;
  try {
    const x = JSON.parse(brut) as { yoroi?: unknown; inro?: unknown };
    if (typeof x?.yoroi !== 'boolean' || typeof x?.inro !== 'boolean') return null;
    return { yoroi: x.yoroi, inro: x.inro };
  } catch {
    return null;
  }
}

/**
 * Le choix de départ : celui de la dernière fois, avec la vraie visibilité de ton compte (le serveur a le dernier mot).
 * Première fois : YOROI coché, INRO non. Sans profil INRO, INRO n'est jamais coché.
 */
export function choixDeDepart(garde: { yoroi: boolean; inro: boolean } | null, comptePrive: boolean, aInro: boolean): OuPublier {
  const cible: CibleYoroi = comptePrive ? 'amis' : 'public';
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

/** Le compte doit-il changer de visibilité avant de publier ? (null : non) */
export function changementCompte(ou: OuPublier, comptePrive: boolean): 'prive' | 'public' | null {
  if (ou.yoroi === 'public' && comptePrive) return 'public';
  if (ou.yoroi === 'amis' && !comptePrive) return 'prive';
  return null;
}

/** Le résumé sous les cases : qui verra la publication, et ce qui change dans ton compte */
export function resumeOu(ou: OuPublier, comptePrive: boolean, aInro: boolean): { lignes: string[]; alerte: string | null } {
  const lignes: string[] = [];
  if (ou.yoroi === 'amis') lignes.push(traduire('Tes amis YOROI et les abonnés que tu as acceptés la verront dans leur fil.'));
  if (ou.yoroi === 'public') lignes.push(traduire('Tout YOROI pourra la voir, aussi dans Découvrir.'));
  if (aInro && ou.inro) lignes.push(traduire('Tes amis INRO la verront dans leur fil.'));
  if (!lignes.length) lignes.push(traduire('Coche au moins un endroit.'));
  const ch = changementCompte(ou, comptePrive);
  const alerte =
    ch === 'public'
      ? traduire('Ton compte YOROI passe en public : tes autres publications deviennent visibles de tous aussi.')
      : ch === 'prive'
      ? traduire('Ton compte YOROI passe en privé : seuls tes amis et tes abonnés acceptés verront tes publications.')
      : null;
  return { lignes, alerte };
}

/** Ce qui est retenu pour la fois suivante (la visibilité, elle, vit dans ton compte) */
export function choixAGarder(ou: OuPublier): string {
  return JSON.stringify({ yoroi: !!ou.yoroi, inro: ou.inro });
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

export async function lireOuPublier(): Promise<{ yoroi: boolean; inro: boolean } | null> {
  return lireChoixBrut(await AsyncStorage.getItem(CLE_OU_PUBLIER).catch(() => null));
}

export async function ecrireOuPublier(ou: OuPublier): Promise<void> {
  await AsyncStorage.setItem(CLE_OU_PUBLIER, choixAGarder(ou)).catch(() => undefined);
}
