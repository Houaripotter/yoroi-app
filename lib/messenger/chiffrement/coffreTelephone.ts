/**
 * lib/messenger/chiffrement/coffreTelephone.ts : le vrai coffre du téléphone
 *
 * 17 novembre 2026 (Houari) : iPhone, trousseau réglé sur AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY
 * (jamais dans iCloud, lisible quand le téléphone a été déverrouillé une fois depuis l'allumage,
 * pour recevoir les messages en arrière plan). Android : Keystore, et le module exclut
 * déjà le coffre de la sauvegarde Google (réglage par défaut de expo-secure-store).
 * Le hasard vient d'expo-crypto. Jamais celui de @noble (plante sous Hermes, Sentry INRO-6).
 */
import * as SecureStore from 'expo-secure-store';
import * as ExpoCrypto from 'expo-crypto';
import { creerCoffre, type Stockage } from './coffre';
import type { Hasard } from './noyau';

const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export const hasardTelephone: Hasard = (n) => ExpoCrypto.getRandomBytes(n);

export const stockageTelephone: Stockage = {
  lire: (c) => SecureStore.getItemAsync(c, OPTIONS),
  ecrire: (c, v) => SecureStore.setItemAsync(c, v, OPTIONS),
  effacer: (c) => SecureStore.deleteItemAsync(c, OPTIONS),
};

export const coffreTelephone = (compte: string) => creerCoffre(compte, stockageTelephone, hasardTelephone);
