/**
 * lib/messenger/disposition.ts : Yoroi Chat sur iPad et Mac (20 novembre 2026, Houari)
 *
 * Sur un grand écran, la liste des contacts reste à gauche, comme une barre
 * latérale, et la conversation s'ouvre à droite. Sur téléphone, rien ne change.
 */
import { createContext, useContext } from 'react';
import { router, type Href } from 'expo-router';

/** Largeur à partir de laquelle la liste devient une barre latérale (iPad, iPad mini compris, et Mac) */
export const LARGEUR_BARRE_LATERALE = 700;

/** Vrai quand la liste est affichée en barre latérale à gauche */
export const ModeLarge = createContext(false);
export function useModeLarge(): boolean {
  return useContext(ModeLarge);
}

/** Vrai pour la liste dessinée dans la barre latérale elle-même */
export const DansBarreLaterale = createContext(false);

/**
 * Ouvre un écran depuis la barre latérale : on revient d'abord à la racine de la messagerie,
 * pour que les conversations ne s'empilent pas les unes sur les autres.
 */
export function ouvrirDepuisBarre(href: Href) {
  try { if (router.canDismiss()) router.dismissAll(); } catch { /* déjà à la racine */ }
  router.push(href);
}

/**
 * 21 novembre 2026 (Houari) : sur iPad et Mac, les écrans à lire ou à remplir (profil, ajouter,
 * réglages...) gardent une colonne confortable au milieu de la fenêtre, qui elle prend toute la place.
 * Sur téléphone, la colonne fait toute la largeur : rien ne change.
 */
export const COLONNE_LECTURE = { width: '100%', maxWidth: 720, alignSelf: 'center' } as const;
