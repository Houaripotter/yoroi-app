/**
 * 7 décembre 2026 : le véhicule de course côté serveur (Supabase, table yoroi_profils).
 *
 * La colonne race_vehicle et la fonction yoroi_choisir_vehicule ne sont PAS encore sur le serveur :
 * Houari lance la migration supabase/migrations/20261207200000_vehicule_course.sql quand il veut.
 * Tant qu'elles n'existent pas, tout ici échoue en silence (une seule ligne de journal par session) et
 * chaque ami garde son véhicule par défaut (tiré de son identifiant, toujours le même).
 */
import { logger } from '@/lib/security/logger';
import { obtenirClient } from './supabase';
import { vehiculePropre } from './course';
import type { Vehicule } from './course';

/** Vrai dès qu'on a vu que la colonne manque : on ne redemande plus pendant la session */
let absentSurServeur = false;

export function serveurSansVehicule(): boolean {
  return absentSurServeur;
}

/** Colonne inconnue (42703), fonction inconnue (42883, PGRST202) ou colonne absente du cache (PGRST204) */
export function erreurAbsence(e: unknown): boolean {
  const x = (e ?? {}) as { code?: string; message?: string };
  if (x.code && ['42703', '42883', 'PGRST202', 'PGRST204'].includes(x.code)) return true;
  return /race_vehicle|yoroi_choisir_vehicule/.test(x.message ?? '') && /exist|find|schema cache/i.test(x.message ?? '');
}

function noterErreur(e: unknown): void {
  if (erreurAbsence(e)) {
    if (!absentSurServeur) logger.info('[course] véhicule pas encore sur le serveur');
    absentSurServeur = true;
  } else {
    logger.info('[course] serveur indisponible pour le véhicule');
  }
}

/**
 * Les véhicules choisis par ces personnes (RLS : toi et tes amis non bloqués).
 * ok faux si le serveur ne répond pas ou n'a pas encore la colonne.
 */
export async function lireVehiculesServeur(ids: readonly string[]): Promise<{ ok: boolean; vehicules: Record<string, Vehicule> }> {
  if (absentSurServeur || ids.length === 0) return { ok: false, vehicules: {} };
  try {
    const c = await obtenirClient();
    if (!c) return { ok: false, vehicules: {} };
    const { data, error } = await c.from('yoroi_profils').select('id, race_vehicle').in('id', [...ids]);
    if (error) {
      noterErreur(error);
      return { ok: false, vehicules: {} };
    }
    const vehicules: Record<string, Vehicule> = {};
    for (const l of (data ?? []) as { id: string; race_vehicle?: unknown }[]) {
      const v = vehiculePropre(l.race_vehicle);
      if (v) vehicules[l.id] = v;
    }
    return { ok: true, vehicules };
  } catch (e) {
    logger.info('[course] lecture des véhicules impossible');
    return { ok: false, vehicules: {} };
  }
}

/** Envoie ton choix au serveur. Sans effet si les classements sont éteints ou si la fonction manque. */
export async function envoyerMonVehicule(v: Vehicule): Promise<boolean> {
  if (absentSurServeur) return false;
  try {
    const c = await obtenirClient();
    if (!c) return false;
    const { error } = await c.rpc('yoroi_choisir_vehicule', { p_vehicule: v });
    if (error) {
      noterErreur(error);
      return false;
    }
    return true;
  } catch (e) {
    logger.info('[course] envoi du véhicule impossible');
    return false;
  }
}
