/**
 * « Garder l'écran allumé » pendant la séance (7 décembre 2026) : le réglage seul, sorti du bouton soleil
 * (components/yoroi/v2/seance/EcranAllume.tsx) pour être aussi modifiable depuis Réglages, Séances.
 * Après chaque changement : l'événement YOROI_ECRAN_ALLUME_CHANGED, écouté par le bouton soleil.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';

export const CLE_ECRAN_ALLUME = 'yoroi.seance.ecranAllume';
export const ECRAN_ALLUME_EVENT = 'YOROI_ECRAN_ALLUME_CHANGED';

/** Coupé par défaut */
export async function chargerEcranAllume(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(CLE_ECRAN_ALLUME)) === '1';
  } catch {
    return false;
  }
}

export async function enregistrerEcranAllume(on: boolean): Promise<void> {
  DeviceEventEmitter.emit(ECRAN_ALLUME_EVENT, on);
  try {
    await AsyncStorage.setItem(CLE_ECRAN_ALLUME, on ? '1' : '0');
  } catch {
    // le choix reste pour cette séance
  }
}
