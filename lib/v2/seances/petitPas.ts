/**
 * Le petit pas des kilos, par exercice (6 décembre 2026, Houari : « au lieu d'une fenêtre, tu le transformes
 * en 1, ou 0,2 si la machine fait 0,2 »). Il remplace le choix de la pile (pasPile.ts) dans l'écran de séance :
 * la personne écrit elle même le chiffre des petits boutons moins et plus, avec une virgule si besoin.
 * Sans réglage : 0,5 kg comme avant. Gardé sur le téléphone, par exercice.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleExo } from './reglagesMachine';

export const CLE_PETIT_PAS = 'yoroi_petit_pas_v1';
export const PETIT_PAS_DEFAUT = 0.5;
export type PetitsPas = Record<string, number>;

/** Lit ce que la personne tape : « 0,2 », « 1 », « 2.5 ». Renvoie null si ce n'est pas un pas possible (0,01 à 20 kg). */
export function lirePetitPas(saisie: string): number | null {
  const n = Number(saisie.replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0.01 || n > 20) return null;
  return Math.round(n * 100) / 100;
}

export function petitPasDe(p: PetitsPas, nom: string): number | null {
  const v = p[cleExo(nom)];
  return typeof v === 'number' && v >= 0.01 && v <= 20 ? v : null;
}

export async function chargerPetitsPas(): Promise<PetitsPas> {
  try {
    const x = JSON.parse((await AsyncStorage.getItem(CLE_PETIT_PAS)) ?? '{}') as Record<string, unknown>;
    const out: PetitsPas = {};
    for (const [k, v] of Object.entries(x ?? {})) if (typeof v === 'number' && v >= 0.01 && v <= 20) out[k] = v;
    return out;
  } catch {
    return {};
  }
}

export async function enregistrerPetitPas(nom: string, pas: number | null): Promise<PetitsPas> {
  const p = await chargerPetitsPas();
  const k = cleExo(nom);
  if (pas === null || pas === PETIT_PAS_DEFAUT) delete p[k];
  else p[k] = pas;
  await AsyncStorage.setItem(CLE_PETIT_PAS, JSON.stringify(p)).catch(() => {});
  return p;
}
