/**
 * Sauvegarde en ligne chiffrée (5 décembre 2026) : la clé et le code de récupération, gardés sur ce téléphone.
 *
 * Rangés dans expo-secure-store (Trousseau iOS, Keystore Android), avec AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY :
 * ils ne partent ni dans le trousseau iCloud, ni dans une sauvegarde de l'iPhone, ni dans les sauvegardes de YOROI
 * (lib/v2/sauvegarde/fusion.ts ne lit que la liste SECURE_DATA_KEYS).
 * Le code est gardé aussi, pour pouvoir le revoir dans les Réglages : il n'ouvre rien de plus que la clé déjà là.
 */
import * as SecureStore from 'expo-secure-store';
import { logger } from '@/lib/security/logger';
import { depuisBase64, formaterCode, TAILLE_CLE, TAILLE_CODE, versBase64 } from './chiffrementEnLigne';
import type { MoteurAes } from './chiffrementEnLigne';

const CLE_CLE = 'yoroi.sauvegardeEnLigne.cle';
const CLE_CODE = 'yoroi.sauvegardeEnLigne.code';
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export interface Secrets {
  cle: Uint8Array;
  code: Uint8Array;
}

export async function lireSecrets(): Promise<Secrets | null> {
  try {
    const [c, r] = await Promise.all([SecureStore.getItemAsync(CLE_CLE, OPTIONS), SecureStore.getItemAsync(CLE_CODE, OPTIONS)]);
    if (!c || !r) return null;
    const cle = depuisBase64(c);
    const code = depuisBase64(r);
    if (cle.length !== TAILLE_CLE || code.length !== TAILLE_CODE) return null;
    return { cle, code };
  } catch (e) {
    logger.warn('[sauvegarde en ligne] clé illisible', e);
    return null;
  }
}

export async function ecrireSecrets(s: Secrets): Promise<void> {
  await SecureStore.setItemAsync(CLE_CLE, versBase64(s.cle), OPTIONS);
  await SecureStore.setItemAsync(CLE_CODE, versBase64(s.code), OPTIONS);
}

export async function effacerSecrets(): Promise<void> {
  await SecureStore.deleteItemAsync(CLE_CLE, OPTIONS).catch(() => {});
  await SecureStore.deleteItemAsync(CLE_CODE, OPTIONS).catch(() => {});
}

/** Une nouvelle clé et un nouveau code, tirés au hasard sur le téléphone */
export function nouveauxSecrets(m: MoteurAes): Secrets {
  return { cle: m.aleatoire(TAILLE_CLE), code: m.aleatoire(TAILLE_CODE) };
}

/** Le code à afficher : 8 groupes de 4 caractères */
export async function codeAffichable(): Promise<string | null> {
  const s = await lireSecrets();
  return s ? formaterCode(s.code) : null;
}
