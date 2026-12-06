/**
 * lib/messenger/couleurFenetre.ts : la couleur des fenêtres de la messagerie (15 novembre 2026)
 *
 * Comme « Colorer ma fenêtre » d'époque : assortie à ma scène, une couleur
 * au choix, ou la couleur normale. Gardé dans le téléphone.
 */
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMessengerSiDispo } from './MessengerContext';

const CLE = 'inro_messenger_couleur_fenetre';
export type ChoixCouleur = 'normale' | 'scene' | string;

/** La couleur qui va avec chaque scène */
export const COULEUR_SCENE: Record<string, string> = {
  dunes: '#E89A35', montagnes: '#5E86C4', petales: '#E0508F', arabesques: '#596F8B',
  cerisier: '#E98AAE', bambous: '#5FA637', colline: '#3FA3D8', chocolat: '#7A5048',
};

/** Les couleurs au choix, claires et franches */
export const COULEURS_FENETRE = ['#3FA3D8', '#8A94A6', '#6C7FD8', '#3CC1B4', '#E05A5A', '#F08A3C', '#D29DAF', '#7DC75A', '#5E6678', '#788DA9', '#E0508F'];

let valeur: ChoixCouleur = 'normale';
let charge = false;
const abonnes = new Set<(v: ChoixCouleur) => void>();

export function reglerCouleurFenetre(v: ChoixCouleur) {
  valeur = v;
  abonnes.forEach((f) => f(v));
  void AsyncStorage.setItem(CLE, v).catch(() => undefined);
}

/** Mon choix (pour l'écran de réglage) */
export function useChoixCouleurFenetre(): ChoixCouleur {
  const [v, setV] = useState<ChoixCouleur>(valeur);
  useEffect(() => {
    abonnes.add(setV);
    if (!charge) {
      charge = true;
      AsyncStorage.getItem(CLE).then((x) => { if (x) { valeur = x; abonnes.forEach((f) => f(x)); } }).catch(() => undefined);
    } else setV(valeur);
    return () => { abonnes.delete(setV); };
  }, []);
  return v;
}

/** La couleur à poser sur les fenêtres, ou null pour la couleur normale */
export function useCouleurFenetre(): string | null {
  const choix = useChoixCouleurFenetre();
  const m = useMessengerSiDispo();
  if (choix === 'normale') return null;
  if (choix === 'scene') return (m?.moi?.scene && COULEUR_SCENE[m.moi.scene]) || null;
  return /^#[0-9A-F]{6}$/i.test(choix) ? choix : null;
}
