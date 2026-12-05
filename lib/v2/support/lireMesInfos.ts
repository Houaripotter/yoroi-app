/**
 * « Mes infos » : lecture des vraies valeurs (5 decembre 2026). La mise en forme est dans ./mesInfos.ts (pure, testee).
 * Tout est lu en lecture seule, chaque info a part : une info qui manque ou qui echoue n'a pas de ligne,
 * rien n'est jamais invente. Les lectures qui passent par le reseau (RevenueCat, pseudo des classements)
 * ont un delai maximum : hors ligne, l'ecran s'affiche quand meme avec ce qui est sur le telephone.
 * Aucune donnee de sante, de poids ni de seance n'est lue ici.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { logger } from '@/lib/security/logger';
import { LANG, LANGUES_INFO } from '@/lib/i18n/tr';
import { PREMIUM_ENTITLEMENT_ID } from '@/constants/premium';
import { uniteDepuisReglage } from '@/lib/v2/unitePoids';
import { lireDateInstallation } from '@/lib/v2/installation';
import type { InfosBrutes, TypeAbonnement } from './mesInfos';

/** Ce que PremiumContext sait deja (usePremium) */
export type EtatPremium = {
  appUserId: string | null;
  isPremium: boolean;
  hasActiveSubscription: boolean;
  simulateFreeUser: boolean;
  isStoreReady: boolean;
};

const DELAI_RESEAU_MS = 4000;

/** La promesse, ou null apres ms (et null si elle echoue) */
function avecDelai<T>(p: Promise<T>, ms = DELAI_RESEAU_MS): Promise<T | null> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(null), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      () => { clearTimeout(t); resolve(null); },
    );
  });
}

type ModulePurchases = { getAppUserID?: () => Promise<string> | string; getCustomerInfo?: () => Promise<any> };

/** RevenueCat seulement s'il est deja configure par PremiumContext (jamais dans Expo Go ni sur le web) */
function purchases(etat: EtatPremium): ModulePurchases | null {
  if (!etat.isStoreReady) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-purchases');
    return (mod.default ?? mod) as ModulePurchases;
  } catch {
    return null;
  }
}

const ms = (v: unknown): number | null => {
  if (v instanceof Date) return Number.isFinite(v.getTime()) ? v.getTime() : null;
  if (typeof v === 'string' && v) {
    const t = Date.parse(v);
    return Number.isFinite(t) ? t : null;
  }
  return null;
};

async function lireIdentifiant(etat: EtatPremium, P: ModulePurchases | null): Promise<string | null> {
  if (etat.appUserId) return etat.appUserId;
  if (!P?.getAppUserID) return null;
  const id = await avecDelai(Promise.resolve(P.getAppUserID()));
  return typeof id === 'string' ? id : null;
}

async function lireAbonnement(etat: EtatPremium, P: ModulePurchases | null): Promise<Pick<InfosBrutes, 'abonnement' | 'finAbonnement' | 'renouvellement'>> {
  // vue gratuite du Studio : l'app se comporte en gratuit, on dit ce que la personne voit
  if (etat.simulateFreeUser) return { abonnement: 'gratuit' };
  if (P?.getCustomerInfo) {
    const info = await avecDelai(P.getCustomerInfo());
    if (info) {
      const ent = info?.entitlements?.active?.[PREMIUM_ENTITLEMENT_ID];
      if (ent) {
        // un Premium accorde depuis le tableau RevenueCat porte le store PROMOTIONAL
        const offert = String(ent.store ?? '').toUpperCase() === 'PROMOTIONAL';
        return {
          abonnement: offert ? 'offert' : 'premium',
          finAbonnement: ms(ent.expirationDate),
          renouvellement: typeof ent.willRenew === 'boolean' ? ent.willRenew : null,
        };
      }
    }
  }
  // sans reponse de RevenueCat : l'etat deja connu de l'app (cache), sans date
  const type: TypeAbonnement = etat.hasActiveSubscription ? 'premium' : etat.isPremium ? 'offert' : 'gratuit';
  return { abonnement: type };
}

async function lirePseudo(): Promise<string | null> {
  try {
    // charges a la demande : rien du serveur des classements n'est ouvert si les classements sont eteints
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sb = require('@/lib/v2/social/supabase') as typeof import('@/lib/v2/social/supabase');
    if (!sb.serveurConfigure() || !(await sb.lireInterrupteur())) return null;
    if (!(await avecDelai(sb.idConnecte()))) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const compte = require('@/lib/v2/social/compte') as typeof import('@/lib/v2/social/compte');
    const p = await avecDelai(compte.lireMonProfil());
    return p?.pseudo ?? null;
  } catch {
    return null;
  }
}

async function lireSauvegardeEnLigne(): Promise<number | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('@/lib/v2/sauvegarde/enLigne') as typeof import('@/lib/v2/sauvegarde/enLigne');
    return ms((await m.lireEtatLocal()).derniere);
  } catch {
    return null;
  }
}

async function lireSauvegardeLocale(): Promise<number | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('@/lib/autoBackupService') as typeof import('@/lib/autoBackupService');
    return ms(await m.getLastAutoBackupDate());
  } catch {
    return null;
  }
}

async function lireCopieCloud(): Promise<number | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('@/lib/v2/sauvegarde/rappel') as typeof import('@/lib/v2/sauvegarde/rappel');
    return ms(await m.getLastOffPhoneBackupDate());
  } catch {
    return null;
  }
}

async function lireUnitePoids(): Promise<'kg' | 'lb' | null> {
  try {
    const raw = await AsyncStorage.getItem('@yoroi_settings');
    const s = raw ? JSON.parse(raw) : {};
    // sans reglage, l'app affiche des kilos : c'est l'unite reelle, pas une valeur inventee
    return uniteDepuisReglage(typeof s?.weight_unit === 'string' ? s.weight_unit : null);
  } catch {
    return null;
  }
}

function lireFuseau(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getCalendars } = require('expo-localization') as typeof import('expo-localization');
    const tz = getCalendars()?.[0]?.timeZone;
    if (tz) return tz;
  } catch {
    // module absent
  }
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

async function lireSante(): Promise<InfosBrutes['sante']> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('@/lib/v2/sante/data') as typeof import('@/lib/v2/sante/data');
    const s = await avecDelai(m.getSanteSource());
    if (!s) return null;
    if (s.mode === 'live') return { nom: s.provider, etat: 'connecte' };
    if (s.mode === 'off') return { nom: s.provider, etat: 'non_connecte' };
    if (s.mode === 'indisponible') return { nom: s.provider, etat: 'indisponible' };
    // web et Expo Go : pas de statut a donner
    return null;
  } catch {
    return null;
  }
}

function lireVersion(): { version: string | null; build: string | null } {
  const cfg = Constants.expoConfig;
  const version = cfg?.version ?? null;
  const build = Platform.OS === 'ios' ? cfg?.ios?.buildNumber ?? null : Platform.OS === 'android' && cfg?.android?.versionCode != null ? String(cfg.android.versionCode) : null;
  return { version, build };
}

function lireSysteme(): { systeme: string | null; versionSysteme: string | null } {
  const nom = Device.osName ?? (Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : null);
  const v = Device.osVersion ?? (Platform.Version != null ? String(Platform.Version) : null);
  return { systeme: nom, versionSysteme: v };
}

/** Toutes les infos de l'ecran « Mes infos », lues sur le telephone (et RevenueCat, si dispo) */
export async function lireMesInfos(etat: EtatPremium): Promise<InfosBrutes> {
  const P = purchases(etat);
  const [identifiant, abonnement, pseudo, sauvegardeEnLigne, sauvegardeLocale, copieCloud, unitePoids, sante, installation] = await Promise.all([
    lireIdentifiant(etat, P).catch(() => null),
    lireAbonnement(etat, P).catch(() => ({})),
    lirePseudo(),
    lireSauvegardeEnLigne(),
    lireSauvegardeLocale(),
    lireCopieCloud(),
    lireUnitePoids(),
    lireSante(),
    lireDateInstallation().catch(() => null),
  ]);
  let langue: string | null = null;
  try {
    langue = LANGUES_INFO[LANG]?.nom ?? null;
  } catch {
    langue = null;
  }
  const infos: InfosBrutes = {
    identifiant,
    ...abonnement,
    ...lireVersion(),
    telephone: Device.modelName ?? null,
    ...lireSysteme(),
    langue,
    pseudo,
    sauvegardeEnLigne,
    sauvegardeLocale,
    copieCloud,
    unitePoids,
    fuseau: lireFuseau(),
    sante,
    premierLancement: installation?.date ?? null,
    premierLancementEstime: installation ? installation.statut === 'estimee' : null,
  };
  logger.info('[MesInfos] infos lues');
  return infos;
}
