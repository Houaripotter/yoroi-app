/**
 * 7 décembre 2026 : « mon véhicule de course », le réglage local (une seule clé AsyncStorage).
 * Un changement est diffusé à tous les écrans ouverts (VEHICULE_CHANGED_EVENT), puis envoyé au serveur
 * pour que tes amis le voient (lib/v2/social/vehiculeServeur.ts, sans effet tant que la colonne n'existe pas).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { vehiculePropre } from './course';
import type { Vehicule } from './course';

export const CLE_VEHICULE = 'yoroi.classements.vehicule';
export const VEHICULE_CHANGED_EVENT = 'YOROI_VEHICULE_COURSE_CHANGED';

/** Ton véhicule choisi, ou null si tu n'as jamais choisi (ou si la valeur gardée est illisible) */
export async function lireMonVehicule(): Promise<Vehicule | null> {
  try {
    return vehiculePropre(await AsyncStorage.getItem(CLE_VEHICULE));
  } catch (e) {
    logger.warn('[course] lecture du véhicule', e);
    return null;
  }
}

/** Garde ton choix, prévient les écrans ouverts, puis l'envoie au serveur (en arrière plan) */
export async function ecrireMonVehicule(v: Vehicule): Promise<void> {
  const propre = vehiculePropre(v);
  if (!propre) return;
  DeviceEventEmitter.emit(VEHICULE_CHANGED_EVENT, propre);
  try {
    await AsyncStorage.setItem(CLE_VEHICULE, propre);
  } catch (e) {
    logger.warn('[course] écriture du véhicule', e);
  }
  try {
    const { envoyerMonVehicule } = await import('./vehiculeServeur');
    await envoyerMonVehicule(propre);
  } catch (e) {
    logger.info('[course] envoi du véhicule reporté');
  }
}
