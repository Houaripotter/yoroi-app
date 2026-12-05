/**
 * La dernière phrase du moment montrée (5 décembre 2026, lib/v2/coach/assistant.ts) : sa clé et son jour, gardés sur
 * le téléphone, pour qu'elle ne revienne pas tous les jours. Aucune donnée ne quitte le téléphone.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '@/lib/security/logger';
import type { DerniereMotivation } from './assistant';

const CLE = '@yoroi_motivation_derniere_v1';

export async function lireDerniereMotivation(): Promise<DerniereMotivation> {
  try {
    const brut = await AsyncStorage.getItem(CLE);
    const v = brut ? JSON.parse(brut) : null;
    return v && typeof v.cle === 'string' && typeof v.jour === 'string' ? { cle: v.cle, jour: v.jour } : null;
  } catch {
    return null;
  }
}

export async function retenirMotivation(cle: string, jour: string): Promise<void> {
  try {
    await AsyncStorage.setItem(CLE, JSON.stringify({ cle, jour }));
  } catch (e) {
    logger.warn('[Motivation] dernière phrase non gardée', e);
  }
}
