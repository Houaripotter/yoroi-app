/**
 * Repos par défaut (7 décembre 2026, Houari, d'après les réglages de Hevy) : « Conseillé par YOROI » (le repos
 * conseillé par exercice, lib/v2/seances/reposConseille.ts, comportement d'avant et choix par défaut) ou une durée
 * fixe, de 15 s à 5 min, par pas de 15 s.
 * Avec une durée fixe, elle remplace le conseil pour chaque exercice dont tu n'as pas réglé le repos à la main.
 * Ton repos réglé à la main sur un exercice garde la priorité, et le repos prévu par un programme aussi.
 * Un seul stockage, modifié depuis la feuille « Réglages de la séance » (app/seance/muscu.tsx) comme depuis
 * Réglages, Séances (app/settings/seance.tsx). Après chaque changement : l'événement YOROI_REPOS_DEFAUT_CHANGED.
 * Partie pure testée dans __tests__/unit/reposDefaut.test.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { useEffect, useState } from 'react';
import { logger } from '@/lib/security/logger';

export const CLE_REPOS_DEFAUT = 'yoroi_repos_defaut_v1';
export const REPOS_DEFAUT_EVENT = 'YOROI_REPOS_DEFAUT_CHANGED';

/** 'conseille' : le conseil de YOROI ; un nombre : la durée fixe en secondes */
export type ReposDefaut = 'conseille' | number;

export const REPOS_DEFAUT_MIN = 15;
export const REPOS_DEFAUT_MAX = 300;
export const REPOS_DEFAUT_PAS = 15;
/** la durée proposée quand tu passes en durée fixe */
export const REPOS_DEFAUT_PROPOSE = 90;

/** Une durée ramenée dans les bornes, au pas de 15 s ; rien de lisible : null */
export function dureeDefautValide(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  const pas = Math.round(n / REPOS_DEFAUT_PAS) * REPOS_DEFAUT_PAS;
  return Math.min(REPOS_DEFAUT_MAX, Math.max(REPOS_DEFAUT_MIN, pas));
}

/** Le réglage relu depuis le stockage ; illisible : le conseil de YOROI */
export function lireReposDefaut(raw: string | null | undefined): ReposDefaut {
  if (!raw || raw === 'conseille') return 'conseille';
  return dureeDefautValide(raw) ?? 'conseille';
}

/** La durée fixe à passer au calcul du repos (reposConseille), ou null avec le conseil de YOROI */
export function dureeFixe(r: ReposDefaut): number | null {
  return r === 'conseille' ? null : dureeDefautValide(r);
}

/** Moins ou plus 15 s, sans sortir des bornes */
export function pasReposDefaut(r: ReposDefaut, delta: number): number {
  const base = dureeFixe(r) ?? REPOS_DEFAUT_PROPOSE;
  return dureeDefautValide(base + delta) ?? REPOS_DEFAUT_PROPOSE;
}

let cache: ReposDefaut | undefined;
let lecture: Promise<ReposDefaut> | null = null;

export function chargerReposDefaut(): Promise<ReposDefaut> {
  if (cache !== undefined) return Promise.resolve(cache);
  if (!lecture) {
    lecture = (async () => {
      try {
        const raw = await AsyncStorage.getItem(CLE_REPOS_DEFAUT);
        if (cache === undefined) cache = lireReposDefaut(raw);
      } catch (e) {
        logger.warn('[repos par défaut] lecture', e);
        if (cache === undefined) cache = 'conseille';
      }
      return cache as ReposDefaut;
    })();
  }
  return lecture;
}

export async function enregistrerReposDefaut(r: ReposDefaut): Promise<ReposDefaut> {
  const n: ReposDefaut = r === 'conseille' ? 'conseille' : dureeDefautValide(r) ?? 'conseille';
  cache = n;
  DeviceEventEmitter.emit(REPOS_DEFAUT_EVENT, n);
  try {
    await AsyncStorage.setItem(CLE_REPOS_DEFAUT, String(n));
  } catch (e) {
    logger.warn('[repos par défaut] écriture', e);
  }
  return n;
}

/** Pour les tests : oublie ce qui est en mémoire */
export function _oublierReposDefaut(): void {
  cache = undefined;
  lecture = null;
}

/** Le réglage, à jour dès qu'il change ailleurs. null tant qu'il n'est pas lu. */
export function useReposDefaut(): [ReposDefaut | null, (r: ReposDefaut) => void] {
  const [r, setR] = useState<ReposDefaut | null>(cache ?? null);
  useEffect(() => {
    let vivant = true;
    chargerReposDefaut().then((v) => vivant && setR(v), () => vivant && setR('conseille'));
    const sub = DeviceEventEmitter.addListener(REPOS_DEFAUT_EVENT, (v: ReposDefaut) => setR(v));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  const changer = (v: ReposDefaut) => {
    setR(v);
    void enregistrerReposDefaut(v);
  };
  return [r, changer];
}
