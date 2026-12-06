/**
 * lib/messenger/gardeNuit.ts : le mode garde de nuit de la messagerie (maquette v9)
 *
 * 16 novembre 2026 (Houari) : la nuit, l'écran de la messagerie s'assombrit et
 * passe dans une teinte chaude, pour ne pas éblouir dans une chambre ou un poste
 * de soins éteint. Trois choix : Non, Oui, ou Automatique (de 21 h à 7 h).
 * Rangé dans le téléphone.
 */
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ModeGardeNuit = 'non' | 'oui' | 'auto';

const CLE = 'messenger_garde_nuit';
let mode: ModeGardeNuit = 'non';
let charge = false;
const abonnes = new Set<(m: ModeGardeNuit) => void>();

async function charger(): Promise<ModeGardeNuit> {
  if (!charge) {
    charge = true;
    try {
      const v = await AsyncStorage.getItem(CLE);
      if (v === 'oui' || v === 'auto' || v === 'non') mode = v;
    } catch { /* non par défaut */ }
  }
  return mode;
}

export async function reglerGardeNuit(m: ModeGardeNuit): Promise<void> {
  mode = m;
  abonnes.forEach((f) => f(m));
  try { await AsyncStorage.setItem(CLE, m); } catch { /* sans gravité */ }
}

function nuitMaintenant(): boolean {
  const h = new Date().getHours();
  return h >= 21 || h < 7;
}

/** Le réglage choisi */
export function useModeGardeNuit(): ModeGardeNuit {
  const [m, setM] = useState<ModeGardeNuit>(mode);
  useEffect(() => {
    void charger().then(setM);
    abonnes.add(setM);
    return () => { abonnes.delete(setM); };
  }, []);
  return m;
}

/** Vrai quand l'écran doit être assombri en ce moment (vérifié chaque minute en mode automatique) */
export function useGardeNuitActive(): boolean {
  const m = useModeGardeNuit();
  const [, setTic] = useState(0);
  useEffect(() => {
    if (m !== 'auto') return;
    const t = setInterval(() => setTic((x) => x + 1), 60 * 1000);
    return () => clearInterval(t);
  }, [m]);
  return m === 'oui' || (m === 'auto' && nuitMaintenant());
}
