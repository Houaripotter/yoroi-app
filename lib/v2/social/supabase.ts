/**
 * Classements entre amis, étape 1 (5 décembre 2026) : le client Supabase, FACULTATIF.
 *
 * Règles (voir .cursor/rules/security.md, section « Backend facultatif : classements ») :
 *  - rien ne se charge tant que l'interrupteur « Classements et partage » est éteint (éteint par défaut) ;
 *  - rien ne se charge si EXPO_PUBLIC_SUPABASE_URL ou EXPO_PUBLIC_SUPABASE_ANON_KEY manque : l'app reste 100 % locale ;
 *  - seule la clé PUBLIQUE (anon ou publishable) est dans l'app. La clé service_role n'y va JAMAIS ;
 *  - toute la sécurité des données est dans la RLS du serveur (supabase/migrations/20261205120100_...) ;
 *  - la session est gardée sur le téléphone, dans expo-secure-store (Trousseau iOS, Keystore Android).
 *
 * @supabase/supabase-js est chargé par require() seulement quand on en a besoin : tant que l'interrupteur est
 * éteint, son code n'est même pas exécuté.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { DeviceEventEmitter } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/lib/security/logger';

/** L'interrupteur « Classements et partage », éteint par défaut */
export const CLE_INTERRUPTEUR = 'yoroi.classements.actif';
/** Émis quand l'interrupteur, la connexion, le profil ou les amis changent */
export const CLASSEMENTS_CHANGED_EVENT = 'YOROI_CLASSEMENTS_CHANGED';

// Accès LITTÉRAL obligatoire : Expo remplace process.env.EXPO_PUBLIC_... au moment de la construction.
const URL_PROJET = process.env.EXPO_PUBLIC_SUPABASE_URL;
const CLE_PUBLIQUE = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Vrai si les deux variables sont là et ont une forme plausible (https, clé non vide) */
export function serveurConfigure(): boolean {
  if (serveurCommun()) return true;
  if (!URL_PROJET || !CLE_PUBLIQUE) return false;
  if (!/^https:\/\/[A-Za-z0-9.-]+(:\d+)?\/?$/.test(URL_PROJET)) return false;
  // garde fou : une clé service_role ne doit jamais être dans l'app
  if (cleServiceRole(CLE_PUBLIQUE)) {
    logger.error('[classements] clé service_role détectée dans EXPO_PUBLIC_SUPABASE_ANON_KEY : client désactivé');
    return false;
  }
  return CLE_PUBLIQUE.length >= 20;
}

/** Vrai si le serveur commun (celui de Yoroi Chat et d'INRO) est branché */
function serveurCommun(): boolean {
  const url = process.env.EXPO_PUBLIC_YOROI_CHAT_URL ?? '';
  const cle = process.env.EXPO_PUBLIC_YOROI_CHAT_KEY ?? '';
  return /^https:\/\/.+/.test(url) && cle.length > 20 && !cleServiceRole(cle);
}

/** Détecte une clé secrète : nouvelle forme « sb_secret_ », ou ancien JWT dont le rôle est service_role */
export function cleServiceRole(cle: string): boolean {
  if (cle.startsWith('sb_secret_')) return true;
  const morceaux = cle.split('.');
  if (morceaux.length !== 3) return false;
  try {
    const b64 = morceaux[1].replace(/-/g, '+').replace(/_/g, '/');
    const brut = typeof atob === 'function' ? atob(b64 + '==='.slice((b64.length + 3) % 4)) : '';
    return /"role"\s*:\s*"service_role"/.test(brut);
  } catch {
    return false;
  }
}

let actifEnMemoire: boolean | null = null;

export async function lireInterrupteur(): Promise<boolean> {
  if (actifEnMemoire !== null) return actifEnMemoire;
  try {
    actifEnMemoire = (await AsyncStorage.getItem(CLE_INTERRUPTEUR)) === '1';
  } catch {
    actifEnMemoire = false;
  }
  return actifEnMemoire;
}

export async function ecrireInterrupteur(actif: boolean): Promise<void> {
  actifEnMemoire = actif;
  try {
    await AsyncStorage.setItem(CLE_INTERRUPTEUR, actif ? '1' : '0');
  } catch (e) {
    logger.error('[classements] interrupteur non enregistré', e);
  }
  DeviceEventEmitter.emit(CLASSEMENTS_CHANGED_EVENT);
}

// ---------------------------------------------------------------------------------------------
// Session sur le téléphone : expo-secure-store, découpée en morceaux (une valeur du Keystore Android
// est limitée à environ 2 Ko, une session Supabase peut dépasser).
// ---------------------------------------------------------------------------------------------
const TAILLE_MORCEAU = 1800;
const OPTIONS_STORE: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

function cleSure(cle: string): string {
  return cle.replace(/[^A-Za-z0-9._-]/g, '_');
}

export const stockageSession = {
  async getItem(cle: string): Promise<string | null> {
    try {
      const k = cleSure(cle);
      const n = Number(await SecureStore.getItemAsync(`${k}.n`, OPTIONS_STORE));
      if (!Number.isInteger(n) || n <= 0) return null;
      let tout = '';
      for (let i = 0; i < n; i++) {
        const part = await SecureStore.getItemAsync(`${k}.${i}`, OPTIONS_STORE);
        if (part === null) return null;
        tout += part;
      }
      return tout;
    } catch (e) {
      logger.warn('[classements] lecture de session impossible', e);
      return null;
    }
  },
  async setItem(cle: string, valeur: string): Promise<void> {
    const k = cleSure(cle);
    const ancien = Number(await SecureStore.getItemAsync(`${k}.n`, OPTIONS_STORE).catch(() => null)) || 0;
    const n = Math.max(1, Math.ceil(valeur.length / TAILLE_MORCEAU));
    for (let i = 0; i < n; i++) {
      await SecureStore.setItemAsync(`${k}.${i}`, valeur.slice(i * TAILLE_MORCEAU, (i + 1) * TAILLE_MORCEAU), OPTIONS_STORE);
    }
    await SecureStore.setItemAsync(`${k}.n`, String(n), OPTIONS_STORE);
    for (let i = n; i < ancien; i++) {
      await SecureStore.deleteItemAsync(`${k}.${i}`, OPTIONS_STORE).catch(() => {});
    }
  },
  async removeItem(cle: string): Promise<void> {
    const k = cleSure(cle);
    const n = Number(await SecureStore.getItemAsync(`${k}.n`, OPTIONS_STORE).catch(() => null)) || 0;
    for (let i = 0; i < n; i++) {
      await SecureStore.deleteItemAsync(`${k}.${i}`, OPTIONS_STORE).catch(() => {});
    }
    await SecureStore.deleteItemAsync(`${k}.n`, OPTIONS_STORE).catch(() => {});
  },
};

let client: SupabaseClient | null = null;

/** Crée le client une seule fois. N'est appelé que si l'interrupteur est allumé et le serveur configuré. */
function creerClient(): SupabaseClient | null {
  if (client) return client;
  // 6 décembre 2026 : compte commun INRO et YOROI. Quand Yoroi Chat est branché, le fil, les classements et la
  // sauvegarde passent par le même serveur et la même session que la messagerie : un seul compte, une seule connexion.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const chat = require('@/lib/messenger/client') as typeof import('@/lib/messenger/client');
    if (chat.messagerieConfiguree) {
      client = chat.sb();
      return client;
    }
  } catch (e) {
    logger.warn('[classements] serveur commun indisponible, ancien serveur utilisé', e);
  }
  if (!serveurConfigure() || !URL_PROJET || !CLE_PUBLIQUE) return null;
  try {
    // chargement à la demande : rien n'est exécuté tant que les classements sont éteints
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createClient } = require('@supabase/supabase-js') as typeof import('@supabase/supabase-js');
    client = createClient(URL_PROJET, CLE_PUBLIQUE, {
      auth: {
        storage: stockageSession,
        storageKey: 'yoroi.classements.session',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
      global: { headers: { 'X-Client-Info': 'yoroi-app' } },
    });
    return client;
  } catch (e) {
    logger.error('[classements] client Supabase indisponible', e);
    return null;
  }
}

// ---------------------------------------------------------------------------------------------
// 5 décembre 2026 : la sauvegarde en ligne chiffrée (lib/v2/sauvegarde/enLigne.ts) a son propre interrupteur,
// éteint par défaut. Même compte, même session que les classements ; mais allumer l'une n'allume pas l'autre.
// ---------------------------------------------------------------------------------------------
export const CLE_INTERRUPTEUR_SAUVEGARDE = 'yoroi.sauvegardeEnLigne.actif';
let sauvegardeEnMemoire: boolean | null = null;

export async function lireInterrupteurSauvegarde(): Promise<boolean> {
  if (sauvegardeEnMemoire !== null) return sauvegardeEnMemoire;
  try {
    sauvegardeEnMemoire = (await AsyncStorage.getItem(CLE_INTERRUPTEUR_SAUVEGARDE)) === '1';
  } catch {
    sauvegardeEnMemoire = false;
  }
  return sauvegardeEnMemoire;
}

export async function ecrireInterrupteurSauvegarde(actif: boolean): Promise<void> {
  sauvegardeEnMemoire = actif;
  try {
    await AsyncStorage.setItem(CLE_INTERRUPTEUR_SAUVEGARDE, actif ? '1' : '0');
  } catch (e) {
    logger.error('[sauvegarde en ligne] interrupteur non enregistré', e);
  }
}

/** Le client pour la sauvegarde en ligne, ou null si elle est éteinte ou le serveur non configuré */
export async function obtenirClientSauvegarde(): Promise<SupabaseClient | null> {
  if (!serveurConfigure()) return null;
  if (!(await lireInterrupteurSauvegarde())) return null;
  return creerClient();
}

/** L'identifiant du compte connecté, vu par la sauvegarde en ligne, ou null */
export async function idConnecteSauvegarde(): Promise<string | null> {
  const c = await obtenirClientSauvegarde();
  if (!c) return null;
  try {
    const { data } = await c.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch (e) {
    logger.warn('[sauvegarde en ligne] session illisible', e);
    return null;
  }
}

/**
 * Le client, ou null si les classements sont éteints, non configurés, ou le paquet absent.
 * Tout appel réseau des classements passe par ici.
 */
export async function obtenirClient(): Promise<SupabaseClient | null> {
  if (!serveurConfigure()) return null;
  if (!(await lireInterrupteur())) return null;
  return creerClient();
}

/**
 * 8 décembre 2026 (Houari : « Crée ton compte Amis » sur sa carte alors qu'il a un compte) : l'interrupteur des
 * classements est un réglage du téléphone, pas le compte. Une session ouverte par la sauvegarde en ligne ou par
 * Yoroi Chat (même serveur, même compte) le laissait sans valeur : l'app croyait qu'il n'y avait pas de compte.
 * Quand l'interrupteur n'a jamais été choisi, qu'une session est ouverte et que ton profil YOROI existe, il est
 * rallumé. Éteint exprès (« 0 », Tout éteindre), il reste éteint. Vrai si les classements sont allumés au retour.
 */
export async function reprendreCompteExistant(): Promise<boolean> {
  if (!serveurConfigure()) return false;
  if (await lireInterrupteur()) return true;
  try {
    if ((await AsyncStorage.getItem(CLE_INTERRUPTEUR)) === '0') return false;
    const c = creerClient();
    if (!c) return false;
    const { data } = await c.auth.getSession();
    const id = data.session?.user?.id;
    if (!id) return false;
    const { data: profil, error } = await c.from('yoroi_profils').select('id').eq('id', id).maybeSingle();
    if (error || !profil) return false;
    await ecrireInterrupteur(true);
    return true;
  } catch (e) {
    logger.warn('[classements] reprise du compte', e);
    return false;
  }
}

/** L'identifiant du compte connecté, ou null */
export async function idConnecte(): Promise<string | null> {
  const c = await obtenirClient();
  if (!c) return null;
  try {
    const { data } = await c.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch (e) {
    logger.warn('[classements] session illisible', e);
    return null;
  }
}

/**
 * 8 décembre 2026 (Houari : « on ne peut pas se déconnecter facilement ») : le client du compte, sans regarder
 * les interrupteurs, pour la déconnexion (lib/v2/social/deconnexion.ts). null si aucun serveur n'est branché.
 */
export function clientDuCompte(): SupabaseClient | null {
  if (!serveurConfigure()) return null;
  return creerClient();
}

/**
 * Vrai si une session est ouverte sur ce téléphone (Amis, sauvegarde en ligne ou Yoroi Chat : même compte).
 * Ne charge rien si aucun serveur n'est branché, ni, sur l'ancien serveur, si tout est éteint.
 */
export async function sessionOuverte(): Promise<boolean> {
  if (!serveurConfigure()) return false;
  try {
    if (!client && !serveurCommun() && !(await lireInterrupteur()) && !(await lireInterrupteurSauvegarde())) return false;
    const c = creerClient();
    if (!c) return false;
    const { data } = await c.auth.getSession();
    return !!data.session?.user?.id;
  } catch (e) {
    logger.warn('[compte] session illisible', e);
    return false;
  }
}

/** Déconnexion locale (le compte reste sur le serveur), puis oubli du client */
export async function deconnecterLocal(): Promise<void> {
  const c = client;
  if (c) {
    try {
      await c.auth.signOut({ scope: 'local' });
    } catch (e) {
      logger.warn('[classements] déconnexion', e);
    }
  }
  await stockageSession.removeItem('yoroi.classements.session').catch(() => {});
  client = null;
  DeviceEventEmitter.emit(CLASSEMENTS_CHANGED_EVENT);
}
