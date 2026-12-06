/**
 * Les vibrations de YOROI, à un seul endroit (6 décembre 2026, règle 3 de la vidéo « app premium » : des vibrations
 * bien dosées, et un moyen de les couper).
 *
 * Même API qu'expo-haptics (impactAsync, notificationAsync, selectionAsync et les deux listes de styles) : tout le
 * code importe ce fichier au lieu d'expo-haptics, sans rien changer d'autre. Le réglage « Vibrations » (Réglages,
 * Préférences) les coupe partout d'un coup. Gardé dans AsyncStorage, clé yoroi.vibrations ('0' = coupées).
 * Une vibration ne fait jamais planter un écran : les erreurs sont avalées.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import * as H from 'expo-haptics';

export const ImpactFeedbackStyle = H.ImpactFeedbackStyle;
export type ImpactFeedbackStyle = H.ImpactFeedbackStyle;
export const NotificationFeedbackType = H.NotificationFeedbackType;
export type NotificationFeedbackType = H.NotificationFeedbackType;

export const CLE_VIBRATIONS = 'yoroi.vibrations';
export const EVENT_VIBRATIONS = 'YOROI_VIBRATIONS_CHANGED';

let actives = true;
let lu = false;

/** Lu une fois au démarrage (et à la première vibration si le démarrage ne l'a pas fait) */
export async function chargerVibrations(): Promise<boolean> {
  try {
    actives = (await AsyncStorage.getItem(CLE_VIBRATIONS)) !== '0';
  } catch {
    actives = true;
  }
  lu = true;
  return actives;
}

export function vibrationsActives(): boolean {
  return actives;
}

export async function changerVibrations(oui: boolean): Promise<void> {
  actives = oui;
  lu = true;
  DeviceEventEmitter.emit(EVENT_VIBRATIONS, oui);
  try {
    await AsyncStorage.setItem(CLE_VIBRATIONS, oui ? '1' : '0');
  } catch {
    // le choix reste valable jusqu'au prochain lancement
  }
  if (oui) void H.selectionAsync().catch(() => {});
}

async function permis(): Promise<boolean> {
  if (!lu) await chargerVibrations();
  return actives;
}

export async function impactAsync(style: H.ImpactFeedbackStyle = H.ImpactFeedbackStyle.Medium): Promise<void> {
  if (!(await permis())) return;
  try {
    await H.impactAsync(style);
  } catch {
    // appareil sans vibreur
  }
}

export async function notificationAsync(type: H.NotificationFeedbackType = H.NotificationFeedbackType.Success): Promise<void> {
  if (!(await permis())) return;
  try {
    await H.notificationAsync(type);
  } catch {
    // appareil sans vibreur
  }
}

export async function selectionAsync(): Promise<void> {
  if (!(await permis())) return;
  try {
    await H.selectionAsync();
  } catch {
    // appareil sans vibreur
  }
}
