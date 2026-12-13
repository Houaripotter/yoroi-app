/**
 * Le bouton rapide « Sauvegarder » de Réglages, Tes données (13 décembre 2026).
 *
 * Avant : le bouton était toujours « Sauvegarder », et si le compte n'était pas connecté ou si rien n'était
 * configuré, l'échec n'arrivait qu'après l'appui. Ici le bouton dit l'état réel AVANT l'appui.
 * Fonction pure (aucun accès au téléphone), testée dans __tests__/unit/boutonRapideSauvegarde.test.ts.
 *
 *  1. prête : « Sauvegarder » (compte connecté si la sauvegarde en ligne est allumée, ou dossier cloud accessible) ;
 *  2. sauvegarde en ligne allumée mais compte déconnecté : « Me connecter », puis la sauvegarde part toute seule ;
 *  3. rien de configuré : « Activer », ouvre l'écran des sauvegardes ;
 *  4. dossier cloud choisi mais autorisation perdue : « Choisir le dossier ».
 */
import { traduire } from '@/lib/i18n/tr';

export type EntreeBoutonRapide = {
  /** l'interrupteur de la sauvegarde en ligne est allumé */
  enLigneAllumee: boolean;
  /** un compte est connecté (session ouverte) pour la sauvegarde en ligne */
  compteConnecte: boolean;
  /** un dossier cloud est relié (Android) ou iCloud Drive est disponible (iPhone) */
  dossierRelie: boolean;
  /** le dossier cloud est choisi mais l'autorisation d'y écrire est perdue */
  dossierPerdu: boolean;
};

export type ActionBoutonRapide = 'sauvegarder' | 'connecter' | 'activer' | 'choisir_dossier';

export type EtatBoutonRapide = {
  action: ActionBoutonRapide;
  libelle: string;
  /** phrase d'état en clair (orange doux) ; null : tout est prêt, on garde la date de la dernière sauvegarde */
  sousTitre: string | null;
};

export function etatBoutonRapide(e: EntreeBoutonRapide): EtatBoutonRapide {
  const enLigneOk = e.enLigneAllumee && e.compteConnecte;
  // 2. en ligne allumée mais compte déconnecté ou session expirée : se connecter d'abord
  if (e.enLigneAllumee && !e.compteConnecte) {
    return { action: 'connecter', libelle: traduire('Me connecter'), sousTitre: traduire('Connecte toi pour sauvegarder en ligne') };
  }
  // 4. dossier choisi mais autorisation perdue (sauf si la sauvegarde en ligne suffit)
  if (e.dossierPerdu && !enLigneOk) {
    return { action: 'choisir_dossier', libelle: traduire('Choisir le dossier'), sousTitre: traduire('Ton dossier cloud n’est plus accessible') };
  }
  // 3. aucun moyen configuré
  if (!enLigneOk && !e.dossierRelie) {
    return { action: 'activer', libelle: traduire('Activer'), sousTitre: traduire('Pas encore activée') };
  }
  // 1. prête
  return { action: 'sauvegarder', libelle: traduire('Sauvegarder'), sousTitre: null };
}

/** Par défaut, tant que l'état se lit : le bouton habituel, sans phrase d'alerte */
export const ETAT_BOUTON_PAR_DEFAUT: EtatBoutonRapide = { action: 'sauvegarder', libelle: traduire('Sauvegarder'), sousTitre: null };
