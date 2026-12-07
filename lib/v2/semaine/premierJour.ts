/**
 * Premier jour de la semaine (7 décembre 2026, Houari, d'après Hevy) : lundi (par défaut) ou dimanche.
 * Une seule règle pour les calendriers et pour « cette semaine » :
 *  - rangDansSemaine : la place d'un jour dans la semaine affichée (0 = le premier jour choisi) ;
 *  - debutSemaineIso : le premier jour de la semaine d'une date ;
 *  - lettresSemaine : les noms ou lettres des jours (donnés du lundi au dimanche) dans l'ordre affiché ;
 *  - ordreLundi : pour chaque colonne affichée, l'index « 0 = lundi » du jour (les jours choisis, le planning et
 *    les programmes restent enregistrés avec 0 = lundi : seul l'affichage change, aucune donnée n'est touchée).
 * Le réglage se change dans Réglages, L'app. Après un changement : l'événement YOROI_PREMIER_JOUR_CHANGED.
 * Partie pure testée dans __tests__/unit/premierJour.test.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { useEffect, useState } from 'react';
import { logger } from '@/lib/security/logger';

export type PremierJour = 'lundi' | 'dimanche';
export const PREMIER_JOUR_DEFAUT: PremierJour = 'lundi';
export const CLE_PREMIER_JOUR = 'yoroi_premier_jour_semaine_v1';
export const PREMIER_JOUR_EVENT = 'YOROI_PREMIER_JOUR_CHANGED';

export function lirePremierJour(raw: string | null | undefined): PremierJour {
  return raw === 'dimanche' ? 'dimanche' : 'lundi';
}

// ─── Partie pure ───

/** 0 pour le premier jour de la semaine choisie, 6 pour le dernier */
export function rangDansSemaine(d: Date, p: PremierJour = premierJour()): number {
  return p === 'dimanche' ? d.getDay() : (d.getDay() + 6) % 7;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Le premier jour de la semaine de cette date (« 2026-12-06 »), à midi pour éviter les changements d'heure */
export function debutSemaineIso(iso: string, p: PremierJour = premierJour()): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  d.setDate(d.getDate() - rangDansSemaine(d, p));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Pour chaque colonne affichée, l'index du jour avec 0 = lundi */
export function ordreLundi(p: PremierJour = premierJour()): number[] {
  return p === 'dimanche' ? [6, 0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
}

/** Les jours (donnés du lundi au dimanche) dans l'ordre affiché */
export function lettresSemaine<T>(duLundi: readonly T[], p: PremierJour = premierJour()): T[] {
  return ordreLundi(p).map((i) => duLundi[i]);
}

/** Cases vides avant le 1er du mois dans un calendrier */
export function casesAvantLe1er(y: number, mo: number, p: PremierJour = premierJour()): number {
  return rangDansSemaine(new Date(y, mo, 1, 12), p);
}

// ─── Le réglage ───

let cache: PremierJour | undefined;
let lecture: Promise<PremierJour> | null = null;

export function chargerPremierJour(): Promise<PremierJour> {
  if (cache) return Promise.resolve(cache);
  if (!lecture) {
    lecture = (async () => {
      try {
        const raw = await AsyncStorage.getItem(CLE_PREMIER_JOUR);
        if (!cache) cache = lirePremierJour(raw);
      } catch (e) {
        logger.warn('[premier jour] lecture', e);
        if (!cache) cache = PREMIER_JOUR_DEFAUT;
      }
      return cache as PremierJour;
    })();
  }
  return lecture;
}

/** Lecture immédiate : lundi tant que le réglage n'est pas lu */
export function premierJour(): PremierJour {
  if (!cache) void chargerPremierJour();
  return cache ?? PREMIER_JOUR_DEFAUT;
}

export async function enregistrerPremierJour(p: PremierJour): Promise<void> {
  const n = lirePremierJour(p);
  cache = n;
  DeviceEventEmitter.emit(PREMIER_JOUR_EVENT, n);
  try {
    await AsyncStorage.setItem(CLE_PREMIER_JOUR, n);
  } catch (e) {
    logger.warn('[premier jour] écriture', e);
  }
}

/** Pour les tests : oublie ce qui est en mémoire */
export function _oublierPremierJour(): void {
  cache = undefined;
  lecture = null;
}

/** Le réglage, à jour dès qu'il change (les calendriers se redessinent) */
export function usePremierJour(): PremierJour {
  const [p, setP] = useState<PremierJour>(cache ?? PREMIER_JOUR_DEFAUT);
  useEffect(() => {
    let vivant = true;
    chargerPremierJour().then((v) => vivant && setP(v), () => {});
    const sub = DeviceEventEmitter.addListener(PREMIER_JOUR_EVENT, (v: PremierJour) => setP(lirePremierJour(v)));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  return p;
}

// lu dès le chargement du module, pour que « cette semaine » suive ton choix dès le premier écran
void chargerPremierJour();
