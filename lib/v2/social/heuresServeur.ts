/**
 * 7 décembre 2026, soir : les heures des séances pour la course entre amis (le jour, et les vrais dépassements).
 *
 * Le serveur ne garde aujourd'hui que les totaux de la semaine (weekly_stats). Les fonctions
 * race_session_times (lire) et submit_session_times (envoyer) ne sont PAS encore sur le serveur :
 * Houari lance la migration supabase/migrations/20261208000000_course_heures_seances.sql quand il veut.
 * Tant qu'elles manquent, tout ici échoue en silence (une ligne de journal par session) et la course reste simple.
 * Ce qui part : seulement l'heure de début de chaque séance des 8 derniers jours, rien d'autre.
 */
import { logger } from '@/lib/security/logger';
import { obtenirClient } from './supabase';

let absentSurServeur = false;
let dernierEnvoi = 0;
let dernierEnvoye = '';

export function serveurSansHeures(): boolean {
  return absentSurServeur;
}

/** Fonction ou table inconnue : la migration n'est pas encore passée */
export function erreurAbsenceHeures(e: unknown): boolean {
  const x = (e ?? {}) as { code?: string; message?: string };
  if (x.code && ['42883', '42P01', 'PGRST202', 'PGRST205'].includes(x.code)) return true;
  return /race_session_times|submit_session_times|session_times/.test(x.message ?? '') && /exist|find|schema cache/i.test(x.message ?? '');
}

function noter(e: unknown): void {
  if (erreurAbsenceHeures(e)) {
    if (!absentSurServeur) logger.info('[course] heures des séances pas encore sur le serveur');
    absentSurServeur = true;
  } else {
    logger.info('[course] serveur indisponible pour les heures des séances');
  }
}

export interface HeuresServeur {
  ok: boolean;
  /** les heures de chacun, triées */
  temps: Record<string, number[]>;
  /** ceux qui envoient leurs heures (une app à jour) : pour les autres, on ne sait pas, on n'invente rien */
  connus: string[];
}

const VIDE: HeuresServeur = { ok: false, temps: {}, connus: [] };

/**
 * Les heures des séances de toi et de tes amis entre deux instants (ms). ok faux si le serveur ne les a pas.
 * Le serveur renvoie aussi une ligne sans heure pour chaque personne qui envoie ses heures, même sans séance.
 */
export async function lireHeuresServeur(depuis: number, jusqua: number): Promise<HeuresServeur> {
  if (absentSurServeur) return VIDE;
  try {
    const c = await obtenirClient();
    if (!c) return VIDE;
    const { data, error } = await c.rpc('race_session_times', { p_since: new Date(depuis).toISOString(), p_until: new Date(jusqua).toISOString() });
    if (error) {
      noter(error);
      return VIDE;
    }
    return lireLignesHeures(data);
  } catch {
    logger.info('[course] lecture des heures impossible');
    return VIDE;
  }
}

/** Envoie l'heure de début de tes séances des 8 derniers jours (au plus une fois toutes les 10 minutes si rien n'a changé) */
export async function envoyerMesHeures(temps: readonly number[], maintenant = Date.now()): Promise<boolean> {
  if (absentSurServeur) return false;
  const liste = temps.filter((t) => t > maintenant - 8 * 86400000 && t <= maintenant + 3600000).map((t) => new Date(t).toISOString());
  const empreinte = liste.join(',');
  if (empreinte === dernierEnvoye && maintenant - dernierEnvoi < 600000) return true;
  try {
    const c = await obtenirClient();
    if (!c) return false;
    const { error } = await c.rpc('submit_session_times', { p_times: liste });
    if (error) {
      noter(error);
      return false;
    }
    dernierEnvoi = maintenant;
    dernierEnvoye = empreinte;
    return true;
  } catch {
    logger.info('[course] envoi des heures impossible');
    return false;
  }
}

/** Lecture tolérante des lignes de race_session_times (user_id, started_at éventuellement vide) */
export function lireLignesHeures(data: unknown): HeuresServeur {
  const temps: Record<string, number[]> = {};
  const connus = new Set<string>();
  for (const l of (Array.isArray(data) ? data : []) as { user_id?: unknown; started_at?: unknown }[]) {
    if (!l || typeof l.user_id !== 'string' || !l.user_id) continue;
    connus.add(l.user_id);
    const t = typeof l.started_at === 'string' ? Date.parse(l.started_at) : NaN;
    if (Number.isFinite(t)) (temps[l.user_id] ??= []).push(t);
  }
  for (const id of Object.keys(temps)) temps[id].sort((a, b) => a - b);
  return { ok: true, temps, connus: [...connus] };
}
