/**
 * 8 décembre 2026 : le réglage « Cacher le début et la fin de mes parcours » (0, 200, 300 ou 500 m, 300 par défaut).
 * Gardé sur le téléphone seulement. Voir lib/v2/cartes/parcoursPrive.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cacherValide, CACHER_DEFAUT } from './parcoursPrive';
import { logger } from '@/lib/security/logger';

const CLE = 'yoroi_parcours_cacher_m';

export async function lireCacherParcoursM(): Promise<number> {
  try {
    return cacherValide(await AsyncStorage.getItem(CLE));
  } catch (e) {
    logger.warn('[parcours] lecture du réglage', e);
    return CACHER_DEFAUT;
  }
}

export async function ecrireCacherParcoursM(m: number): Promise<void> {
  try {
    await AsyncStorage.setItem(CLE, String(cacherValide(m)));
  } catch (e) {
    logger.warn('[parcours] écriture du réglage', e);
  }
}
