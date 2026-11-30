/**
 * Pas de la pile d'une machine (30 novembre 2026, Houari, photo d'une pile en livres : 2,3, 4,5, 6,8, 9, 11,3 kg...).
 * Les piles en livres avancent de 5 lb, environ 2,25 kg par plaque, et les kilos écrits sur la machine sont arrondis
 * au dixième (6,75 devient 6,8). Avec ce pas, les boutons moins et plus suivent exactement les chiffres de la pile.
 * Le pas est gardé par exercice, sur le téléphone. Sans pas choisi : 1 kg et 0,5 kg comme avant.
 * Données pures, sauf la mémoire (AsyncStorage). Testé dans __tests__/unit/pasPile.test.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleExo } from './reglagesMachine';

export const CLE_PAS_PILE = 'yoroi_pas_pile_v1';

/** Les pas proposés, en kilos ; 2,25 : pile en livres (5 lb par plaque) */
export const PAS_PILE: readonly number[] = [2.25, 2.5, 4.5, 5];

export type PasPile = Record<string, number>;

/** La charge ramenée sur la pile : le cran le plus proche, arrondi au dixième comme sur la machine */
export function surLaPile(kg: number, pas: number): number {
  if (!Number.isFinite(kg) || kg <= 0 || !(pas > 0)) return Math.max(0, kg || 0);
  const n = Math.round(kg / pas);
  return Math.round(n * pas * 10 + 1e-6) / 10;
}

export function pasDe(p: PasPile, nom: string): number | null {
  const v = p[cleExo(nom)];
  return typeof v === 'number' && PAS_PILE.includes(v) ? v : null;
}

export async function chargerPasPile(): Promise<PasPile> {
  try {
    const raw = await AsyncStorage.getItem(CLE_PAS_PILE);
    const x = raw ? JSON.parse(raw) : {};
    const out: PasPile = {};
    for (const [k, v] of Object.entries(x ?? {})) if (typeof v === 'number' && PAS_PILE.includes(v)) out[k] = v;
    return out;
  } catch {
    return {};
  }
}

export async function enregistrerPasPile(nom: string, pas: number | null): Promise<PasPile> {
  const p = await chargerPasPile();
  const k = cleExo(nom);
  if (pas === null) delete p[k];
  else p[k] = pas;
  try {
    await AsyncStorage.setItem(CLE_PAS_PILE, JSON.stringify(p));
  } catch {
    // tant pis : le pas reste pour cette séance
  }
  return p;
}
