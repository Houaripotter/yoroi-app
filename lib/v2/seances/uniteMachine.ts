/**
 * 6 décembre 2026 (Houari : « un bouton KG ou LB pour chaque machine ») : certaines machines de salle sont
 * graduées en livres. Chaque exercice peut garder sa propre unité ; sans choix, c'est l'unité de l'app.
 * Les charges restent enregistrées en kilos : seule la saisie et l'affichage changent. Gardé sur le téléphone.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleExo } from './reglagesMachine';

export type Unite = 'kg' | 'lb';
export const CLE_UNITES_MACHINES = 'yoroi_unite_machine_v1';
export type UnitesMachines = Record<string, Unite>;

export function uniteDe(u: UnitesMachines, nom: string | null | undefined, defaut: Unite): Unite {
  if (!nom) return defaut;
  const v = u[cleExo(nom)];
  return v === 'kg' || v === 'lb' ? v : defaut;
}

export async function chargerUnitesMachines(): Promise<UnitesMachines> {
  try {
    const x = JSON.parse((await AsyncStorage.getItem(CLE_UNITES_MACHINES)) ?? '{}') as Record<string, unknown>;
    const out: UnitesMachines = {};
    for (const [k, v] of Object.entries(x ?? {})) if (v === 'kg' || v === 'lb') out[k] = v;
    return out;
  } catch {
    return {};
  }
}

/** Enregistre l'unité d'un exercice ; la même que l'app : le choix est retiré */
export async function enregistrerUniteMachine(nom: string, unite: Unite, defaut: Unite): Promise<UnitesMachines> {
  const u = await chargerUnitesMachines();
  const k = cleExo(nom);
  if (unite === defaut) delete u[k];
  else u[k] = unite;
  await AsyncStorage.setItem(CLE_UNITES_MACHINES, JSON.stringify(u)).catch(() => undefined);
  return u;
}
