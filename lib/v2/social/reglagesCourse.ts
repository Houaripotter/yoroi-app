/**
 * 7 décembre 2026, soir (Houari) : les deux réglages de la course entre amis, gardés sur le téléphone.
 *  - la période : « Aujourd'hui » (depuis minuit) ou « Cette semaine » ;
 *  - le nombre de coureurs sur la piste : 3, 5, 8 (par défaut), 10 ou 15.
 * Un changement est diffusé à tous les écrans ouverts (la carte du défi, les Réglages des classements).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { MAXI_PISTE_DEFAUT, maxiPropre } from './course';
import type { MaxiPiste } from './course';
import type { PeriodeCourse } from './courseTemps';

export const CLE_PERIODE_COURSE = 'yoroi.classements.periodeCourse';
export const CLE_MAXI_PISTE = 'yoroi.classements.maxiPiste';
export const PERIODE_COURSE_EVENT = 'YOROI_PERIODE_COURSE_CHANGED';
export const MAXI_PISTE_EVENT = 'YOROI_MAXI_PISTE_CHANGED';

export function periodePropre(v: unknown): PeriodeCourse {
  return v === 'jour' ? 'jour' : 'semaine';
}

let periodeCache: PeriodeCourse | undefined;
let maxiCache: MaxiPiste | undefined;

export async function lirePeriodeCourse(): Promise<PeriodeCourse> {
  if (periodeCache) return periodeCache;
  try {
    periodeCache = periodePropre(await AsyncStorage.getItem(CLE_PERIODE_COURSE));
  } catch (e) {
    logger.warn('[course] lecture de la période', e);
    return 'semaine';
  }
  return periodeCache;
}

export async function ecrirePeriodeCourse(p: PeriodeCourse): Promise<void> {
  const v = periodePropre(p);
  periodeCache = v;
  DeviceEventEmitter.emit(PERIODE_COURSE_EVENT, v);
  try {
    await AsyncStorage.setItem(CLE_PERIODE_COURSE, v);
  } catch (e) {
    logger.warn('[course] écriture de la période', e);
  }
}

export async function lireMaxiPiste(): Promise<MaxiPiste> {
  if (maxiCache) return maxiCache;
  try {
    maxiCache = maxiPropre(await AsyncStorage.getItem(CLE_MAXI_PISTE));
  } catch (e) {
    logger.warn('[course] lecture du nombre de coureurs', e);
    return MAXI_PISTE_DEFAUT;
  }
  return maxiCache;
}

export async function ecrireMaxiPiste(m: MaxiPiste): Promise<void> {
  const v = maxiPropre(m);
  maxiCache = v;
  DeviceEventEmitter.emit(MAXI_PISTE_EVENT, v);
  try {
    await AsyncStorage.setItem(CLE_MAXI_PISTE, String(v));
  } catch (e) {
    logger.warn('[course] écriture du nombre de coureurs', e);
  }
}

/** Pour les tests : oublie ce qui est en mémoire */
export function _oublierReglagesCourse(): void {
  periodeCache = undefined;
  maxiCache = undefined;
}

/** La période choisie, à jour dès qu'elle change */
export function usePeriodeCourse(): { periode: PeriodeCourse; choisir: (p: PeriodeCourse) => void } {
  const [periode, setPeriode] = useState<PeriodeCourse>(periodeCache ?? 'semaine');
  useEffect(() => {
    let vivant = true;
    void lirePeriodeCourse().then((p) => vivant && setPeriode(p));
    const sub = DeviceEventEmitter.addListener(PERIODE_COURSE_EVENT, (p: unknown) => setPeriode(periodePropre(p)));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  const choisir = useCallback((p: PeriodeCourse) => {
    setPeriode(p);
    void ecrirePeriodeCourse(p);
  }, []);
  return { periode, choisir };
}

/** Le nombre de coureurs sur la piste, à jour dès qu'il change */
export function useMaxiPiste(): { maxi: MaxiPiste; choisir: (m: MaxiPiste) => void } {
  const [maxi, setMaxi] = useState<MaxiPiste>(maxiCache ?? MAXI_PISTE_DEFAUT);
  useEffect(() => {
    let vivant = true;
    void lireMaxiPiste().then((m) => vivant && setMaxi(m));
    const sub = DeviceEventEmitter.addListener(MAXI_PISTE_EVENT, (m: unknown) => setMaxi(maxiPropre(m)));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  const choisir = useCallback((m: MaxiPiste) => {
    setMaxi(m);
    void ecrireMaxiPiste(m);
  }, []);
  return { maxi, choisir };
}
