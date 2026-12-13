/**
 * Version de l'app lue dynamiquement : d'abord expo-constants (app.json embarque),
 * sinon app.json directement. Jamais de numero ecrit en dur.
 */
import Constants from 'expo-constants';

export function appVersion(): string {
  const anyC = Constants as unknown as { manifest?: { version?: string }; manifest2?: { extra?: { expoClient?: { version?: string } } } };
  const v = Constants.expoConfig?.version ?? anyC.manifest2?.extra?.expoClient?.version ?? anyC.manifest?.version;
  if (v) return v;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const json = require('../../../../../app.json') as { expo?: { version?: string } };
    return json.expo?.version ?? '';
  } catch {
    return '';
  }
}

export const APP_VERSION = appVersion();

/**
 * 13 décembre 2026 (3.0.6, expo-updates) : le build natif et la mise à jour en direct en cours,
 * pour vérifier d'un coup d'œil qu'une mise à jour envoyée par « eas update » est bien arrivée.
 * build : numéro du build natif (CFBundleVersion ou versionCode), vide si inconnu.
 * miseAJour : 8 premiers caractères de l'identifiant de la mise à jour, vide si l'app tourne
 * sur le code livré avec le build (pas encore de mise à jour reçue) ou en développement.
 */
export type InfosMiseAJour = { build: string; miseAJour: string; canal: string };

export function infosMiseAJour(): InfosMiseAJour {
  const c = Constants as unknown as { nativeBuildVersion?: string | null };
  const build = c.nativeBuildVersion ? String(c.nativeBuildVersion) : '';
  let miseAJour = '';
  let canal = '';
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const U = require('expo-updates') as { isEmbeddedLaunch?: boolean; updateId?: string | null; channel?: string | null };
    if (U && !U.isEmbeddedLaunch && U.updateId) miseAJour = String(U.updateId).slice(0, 8);
    if (U && U.channel) canal = String(U.channel);
  } catch {
    // module absent (tests, web) : rien
  }
  return { build, miseAJour, canal };
}
