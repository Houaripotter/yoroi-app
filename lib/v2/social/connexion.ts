/**
 * Classements entre amis, étape 1 : la connexion. Apple sur iPhone, Google sur Android (décision de Houari).
 *
 * AUCUN module natif n'est ajouté par ce fichier. Les deux modules sont cherchés au moment de l'appui :
 *  - iPhone : expo-apple-authentication (npx expo install expo-apple-authentication, capacité « Sign in with Apple »
 *    dans Xcode, puis nouveau build) ;
 *  - Android : @react-native-google-signin/google-signin (npx expo install @react-native-google-signin/google-signin,
 *    plugin dans app.json, puis nouveau build), avec EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (identifiant PUBLIC).
 * Tant qu'ils ne sont pas installés, connexionDisponible() renvoie null et l'écran le dit simplement.
 * Le require() est dans un try : Metro (Expo) accepte un module absent dans ce cas.
 *
 * Minimisation : on ne demande NI le nom NI l'adresse mail à Apple ou à Google. Supabase garde seulement
 * l'identifiant du compte (et l'adresse mail relais si Apple la fournit d'office).
 */
import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { logger } from '@/lib/security/logger';
import { obtenirClient, obtenirClientSauvegarde } from './supabase';

export type Fournisseur = 'apple' | 'google';

type ModuleApple = {
  isAvailableAsync: () => Promise<boolean>;
  signInAsync: (o: { requestedScopes?: number[]; nonce?: string }) => Promise<{ identityToken: string | null; authorizationCode?: string | null }>;
};

type ModuleGoogle = {
  GoogleSignin: {
    configure: (o: { webClientId?: string; scopes?: string[]; offlineAccess?: boolean }) => void;
    hasPlayServices: (o?: { showPlayServicesUpdateDialog?: boolean }) => Promise<boolean>;
    signIn: () => Promise<unknown>;
    signOut: () => Promise<unknown>;
  };
};

function moduleApple(): ModuleApple | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('expo-apple-authentication') as ModuleApple;
    return m && typeof m.signInAsync === 'function' ? m : null;
  } catch {
    return null;
  }
}

function moduleGoogle(): ModuleGoogle | null {
  if (Platform.OS !== 'android') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('@react-native-google-signin/google-signin') as ModuleGoogle;
    return m?.GoogleSignin ? m : null;
  } catch {
    return null;
  }
}

/** Le fournisseur utilisable sur ce téléphone, ou null s'il n'est pas encore installé dans cette version */
export async function connexionDisponible(): Promise<Fournisseur | null> {
  const apple = moduleApple();
  if (apple) {
    try {
      return (await apple.isAvailableAsync()) ? 'apple' : null;
    } catch {
      return null;
    }
  }
  const google = moduleGoogle();
  if (google && process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) return 'google';
  return null;
}

export type ResultatConnexion = { ok: true } | { ok: false; raison: 'annule' | 'indisponible' | 'echec' };

/** Le jeton Google, selon la version du module (v13 : { type, data: { idToken } }, avant : { idToken }) */
function jetonGoogle(r: unknown): string | null {
  if (!r || typeof r !== 'object') return null;
  const o = r as { type?: string; data?: { idToken?: string | null }; idToken?: string | null };
  if (o.type === 'cancelled') return null;
  return o.data?.idToken ?? o.idToken ?? null;
}

function annulation(e: unknown): boolean {
  const code = (e as { code?: string })?.code ?? '';
  return code === 'ERR_REQUEST_CANCELED' || code === 'ERR_CANCELED' || code === 'SIGN_IN_CANCELLED' || code === '12501';
}

/** Connexion avec le fournisseur du téléphone, puis ouverture de la session Supabase */
// 5 décembre 2026 : « sauvegarde » ouvre la même session pour la sauvegarde en ligne chiffrée, sans allumer les classements
export async function seConnecter(usage: 'classements' | 'sauvegarde' = 'classements'): Promise<ResultatConnexion> {
  const c = usage === 'sauvegarde' ? await obtenirClientSauvegarde() : await obtenirClient();
  if (!c) return { ok: false, raison: 'indisponible' };

  const apple = moduleApple();
  if (apple) {
    try {
      // nonce : Apple reçoit l'empreinte, Supabase le texte brut, et vérifie que les deux vont ensemble
      const brut = Crypto.randomUUID();
      const empreinte = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, brut);
      const cred = await apple.signInAsync({ requestedScopes: [], nonce: empreinte });
      if (!cred.identityToken) return { ok: false, raison: 'echec' };
      const { error } = await c.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: brut });
      if (error) {
        logger.warn('[classements] connexion Apple refusée par le serveur', error.message);
        return { ok: false, raison: 'echec' };
      }
      return { ok: true };
    } catch (e) {
      if (annulation(e)) return { ok: false, raison: 'annule' };
      logger.warn('[classements] connexion Apple', e);
      return { ok: false, raison: 'echec' };
    }
  }

  const google = moduleGoogle();
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (google && webClientId) {
    try {
      google.GoogleSignin.configure({ webClientId, scopes: [], offlineAccess: false });
      await google.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const jeton = jetonGoogle(await google.GoogleSignin.signIn());
      if (!jeton) return { ok: false, raison: 'annule' };
      const { error } = await c.auth.signInWithIdToken({ provider: 'google', token: jeton });
      if (error) {
        logger.warn('[classements] connexion Google refusée par le serveur', error.message);
        return { ok: false, raison: 'echec' };
      }
      return { ok: true };
    } catch (e) {
      if (annulation(e)) return { ok: false, raison: 'annule' };
      logger.warn('[classements] connexion Google', e);
      return { ok: false, raison: 'echec' };
    }
  }

  return { ok: false, raison: 'indisponible' };
}

/**
 * 5 décembre 2026 : un code Apple tout frais, demandé juste avant la suppression du compte.
 * Le serveur s'en sert pour révoquer la connexion « Se connecter avec Apple ». null sur Android ou si on annule.
 */
export async function codeAppleFrais(): Promise<string | null> {
  const apple = moduleApple();
  if (!apple) return null;
  try {
    const cred = await apple.signInAsync({ requestedScopes: [] });
    return cred.authorizationCode ?? null;
  } catch {
    return null;
  }
}

/** Oublie aussi le compte Google choisi sur le téléphone (rien à faire pour Apple) */
export async function oublierFournisseur(): Promise<void> {
  const google = moduleGoogle();
  if (!google) return;
  try {
    await google.GoogleSignin.signOut();
  } catch {
    // sans importance
  }
}
