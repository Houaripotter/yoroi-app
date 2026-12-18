/**
 * Recherches d'exercice sans resultat (24 octobre 2026).
 * Quand quelqu'un cherche un exercice qui n'est pas dans la bibliotheque, on le garde ici pour l'ajouter
 * a la prochaine mise a jour. Seul le terme tape est garde : aucun identifiant, aucune donnee de sante.
 *
 * Stockage local : AsyncStorage, cle yoroi_recherches_introuvables_v1, 100 termes au plus avec leur compte
 * et la date de la derniere recherche.
 *
 * Envoi distant (15 decembre 2026, accord de Houari, politique de confidentialite mise a jour) : ALLUME.
 * Deux evenements anonymes, pour completer la bibliotheque :
 *  - recherche_exercice_introuvable { terme } : un terme cherche sans resultat ;
 *  - exercice_cree_nom { nom, equipement, muscle } : le nom d'un exercice cree (ecran Creer un exercice).
 * Jamais la photo, jamais d'identifiant de compte, jamais un nom qui ressemble a un e-mail, un site ou un numero
 * (lib/v2/seance/nomExoAnonyme.ts). L'envoi respecte l'interrupteur Reglages, Confidentialite (consentementActif
 * de utils/telemetry.ts), ne part jamais en developpement ni sur simulateur (HORS_PRODUCTION et le transport
 * de utils/telemetryTransport.ts), et une seule fois par nom et par appareil (cle yoroi_noms_exo_envoyes_v1).
 * Il passe directement par le transport, pas par track() : le nom tape n'entre ainsi jamais dans le fil
 * d'ariane des rapports de plantage (Sentry).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { identifiantCategorie, LONGUEUR_MAX, LONGUEUR_MIN, nettoyerTerme, ressembleDonneePerso } from './nomExoAnonyme';

export { LONGUEUR_MAX, LONGUEUR_MIN, nettoyerTerme, ressembleDonneePerso };

export const CLE_RECHERCHES_INTROUVABLES = 'yoroi_recherches_introuvables_v1';
export const MAX_ENTREES = 100;
/** Interrupteur de l'envoi distant : allume le 15 decembre 2026, apres mise a jour de la politique de confidentialite */
// 18 decembre 2026 : coupe en attendant les declarations Google Play (securite des donnees) et App Store (confidentialite). Remettre true apres.
export const ENVOI_DISTANT_AUTORISE = false;
/** Pour les tests seulement : verifier la logique d'envoi pendant que l'envoi reel est coupe. */
let envoiForcePourTests = false;
export function __forcerEnvoiPourTests(v: boolean): void {
  envoiForcePourTests = v;
}

/** Noms deja envoyes depuis ce telephone : un seul envoi par nom (evite le bruit) */
export const CLE_NOMS_ENVOYES = 'yoroi_noms_exo_envoyes_v1';
export const MAX_NOMS_ENVOYES = 500;

export type RechercheIntrouvable = { terme: string; compte: number; derniere: string };

/** Ajoute ou compte un terme ; les plus recents d'abord, 100 au plus (les plus anciens sortent) */
export function ajouterRecherche(liste: RechercheIntrouvable[], terme: string, date: string): RechercheIntrouvable[] {
  const avant = liste.find((e) => e.terme === terme);
  const autres = liste.filter((e) => e.terme !== terme);
  const entree = { terme, compte: (avant?.compte ?? 0) + 1, derniere: date };
  return [entree, ...autres].slice(0, MAX_ENTREES);
}

/** Lecture tolerante de ce qui est stocke */
export function lireListe(raw: string | null): RechercheIntrouvable[] {
  if (!raw) return [];
  try {
    const p = JSON.parse(raw);
    if (!Array.isArray(p)) return [];
    return p.filter((e) => e && typeof e.terme === 'string' && typeof e.compte === 'number' && typeof e.derniere === 'string').slice(0, MAX_ENTREES);
  } catch {
    return [];
  }
}

export async function lireRecherchesIntrouvables(): Promise<RechercheIntrouvable[]> {
  try {
    return lireListe(await AsyncStorage.getItem(CLE_RECHERCHES_INTROUVABLES));
  } catch {
    return [];
  }
}

export type EvenementsNomExo = {
  recherche_exercice_introuvable: { terme: string };
  exercice_cree_nom: { nom: string; equipement: string; muscle: string };
};
export type NomEvenementNomExo = keyof EvenementsNomExo;

/** La cle qui sert a n'envoyer qu'une fois : l'evenement et le nom nettoye */
function cleEnvoi(nom: NomEvenementNomExo, params: Record<string, string>): string {
  return `${nom === 'recherche_exercice_introuvable' ? 'r' : 'c'}:${params.terme ?? params.nom ?? ''}`;
}

/** Lecture tolerante de la liste des noms deja envoyes */
export function lireEnvoyes(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p.filter((e) => typeof e === 'string').slice(0, MAX_NOMS_ENVOYES) : [];
  } catch {
    return [];
  }
}

/**
 * Envoi anonyme. Ne fait rien si ENVOI_DISTANT_AUTORISE est faux, si la personne n'a pas dit oui a la mesure,
 * en developpement ou sur simulateur, ni si ce nom est deja parti de ce telephone. Les parametres sont recopies
 * un par un : aucun autre champ (photo, identifiant...) ne peut passer, meme si un appel futur en ajoutait.
 * Le transport verifie lui meme que le module natif est present avant tout require (lecon du 16 octobre).
 * Rend vrai si l'evenement est parti.
 */
export async function envoyerEvenement<N extends NomEvenementNomExo>(nom: N, params: EvenementsNomExo[N]): Promise<boolean> {
  if (!ENVOI_DISTANT_AUTORISE && !envoiForcePourTests) return false;
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { consentementActif } = require('@/utils/telemetry') as { consentementActif: () => boolean };
    if (!consentementActif()) return false;
    const { transport, HORS_PRODUCTION } = require('@/utils/telemetryTransport') as {
      transport: { evenement(n: string, p?: Record<string, string>): Promise<boolean> };
      HORS_PRODUCTION: boolean;
    };
    /* eslint-enable @typescript-eslint/no-require-imports */
    if (HORS_PRODUCTION) return false;
    const brut = params as Record<string, string>;
    let propres: Record<string, string>;
    if (nom === 'recherche_exercice_introuvable') {
      const terme = nettoyerTerme(brut.terme);
      if (!terme) return false;
      propres = { terme };
    } else {
      const n = nettoyerTerme(brut.nom);
      if (!n) return false;
      propres = { nom: n, equipement: identifiantCategorie(brut.equipement), muscle: identifiantCategorie(brut.muscle) };
    }
    const cle = cleEnvoi(nom, propres);
    const envoyes = lireEnvoyes(await AsyncStorage.getItem(CLE_NOMS_ENVOYES).catch(() => null));
    if (envoyes.includes(cle)) return false;
    const parti = await transport.evenement(nom, propres).catch(() => false);
    if (parti) {
      await AsyncStorage.setItem(CLE_NOMS_ENVOYES, JSON.stringify([cle, ...envoyes].slice(0, MAX_NOMS_ENVOYES))).catch(() => undefined);
    }
    return parti;
  } catch {
    // mesure absente : rien ne part
    return false;
  }
}

/**
 * Ecran Creer un exercice : le nom (nettoye), le materiel et le muscle principal. Jamais la photo.
 * Ne bloque jamais l'ecran : toute erreur est avalee.
 */
export function noterExerciceCree(nom: string, equipement: string | null | undefined, muscle: string): Promise<void> {
  return envoyerEvenement('exercice_cree_nom', { nom, equipement: equipement ?? 'aucun_choisi', muscle }).then(() => undefined, () => undefined);
}

let file: Promise<void> = Promise.resolve();

/**
 * A appeler avec le terme final (apres une pause) et le nombre de resultats.
 * Ne garde que les recherches d'au moins 3 caracteres sans aucun resultat.
 */
export function noterRecherche(q: string, nbResultats: number): Promise<void> {
  if (nbResultats > 0) return Promise.resolve();
  const terme = nettoyerTerme(q);
  if (!terme) return Promise.resolve();
  // ecritures a la suite, pour ne pas perdre un compte quand deux recherches se suivent
  file = file.then(async () => {
    try {
      const liste = await lireRecherchesIntrouvables();
      await AsyncStorage.setItem(CLE_RECHERCHES_INTROUVABLES, JSON.stringify(ajouterRecherche(liste, terme, new Date().toISOString())));
    } catch {
      // stockage indisponible : sans importance
    }
    await envoyerEvenement('recherche_exercice_introuvable', { terme });
  });
  return file;
}
