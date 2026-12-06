/**
 * lib/messenger/reglagesAlertes.ts : ce que la messagerie a le droit de faire pour me prévenir
 *
 * 15 novembre 2026 (Houari) : dans le profil, on peut couper séparément
 * la vibration du téléphone, l'écran qui tremble au wizz, et les petites fenêtres.
 * Les sons ont déjà leur propre réglage (lib/messenger/sons.ts).
 * Rangé dans le téléphone, tout est activé par défaut.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Alerte = 'vibration' | 'secousse' | 'fenetres';

const CLE = 'messenger_reglages_alertes';
let valeurs: Record<Alerte, boolean> = { vibration: true, secousse: true, fenetres: true };
let charge = false;

/** À appeler une fois au démarrage de la messagerie */
export async function chargerReglagesAlertes(): Promise<Record<Alerte, boolean>> {
  if (!charge) {
    charge = true;
    try {
      const v = JSON.parse((await AsyncStorage.getItem(CLE)) ?? '{}') as Partial<Record<Alerte, boolean>>;
      valeurs = { ...valeurs, ...v };
    } catch { /* valeurs par défaut */ }
  }
  return { ...valeurs };
}

/** Lecture immédiate (après chargerReglagesAlertes) */
export function alerteActive(a: Alerte): boolean {
  return valeurs[a] !== false;
}

export async function reglerAlerte(a: Alerte, actif: boolean): Promise<void> {
  valeurs = { ...valeurs, [a]: actif };
  try { await AsyncStorage.setItem(CLE, JSON.stringify(valeurs)); } catch { /* sans gravité */ }
}
