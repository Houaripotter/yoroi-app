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
export type InfosMiseAJour = {
  build: string;
  miseAJour: string;
  canal: string;
  /** Date de création de la mise à jour en cours (Updates.createdAt), null si inconnue. */
  creeeLe: Date | null;
  /** true si expo-updates est disponible et que l'app tourne sur le code livré avec le build. */
  origine: boolean;
  /** false en développement, Expo Go, tests, web : expo-updates absent ou inactif. */
  disponible: boolean;
};

export function infosMiseAJour(): InfosMiseAJour {
  const c = Constants as unknown as { nativeBuildVersion?: string | null };
  const build = c.nativeBuildVersion ? String(c.nativeBuildVersion) : '';
  let miseAJour = '';
  let canal = '';
  let creeeLe: Date | null = null;
  let origine = false;
  let disponible = false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const U = require('expo-updates') as {
      isEmbeddedLaunch?: boolean;
      updateId?: string | null;
      channel?: string | null;
      createdAt?: Date | null;
      isEnabled?: boolean;
    };
    if (U) {
      disponible = U.isEnabled !== false;
      const d = U.createdAt instanceof Date && !isNaN(U.createdAt.getTime()) ? U.createdAt : null;
      origine = disponible && (U.isEmbeddedLaunch === true || !d);
      if (!U.isEmbeddedLaunch && U.updateId) miseAJour = String(U.updateId).slice(0, 8);
      if (!origine) creeeLe = d;
      if (U.channel) canal = String(U.channel);
    }
  } catch {
    // module absent (tests, web) : rien
  }
  return { build, miseAJour, canal, creeeLe, origine, disponible };
}

type Traducteur = (fr: string, ...args: Array<string | number>) => string;

/** Date courte et heure locale, selon la langue. En français : « 13 déc. 2026 » et « 14 h 32 ». */
export function dateHeureCourtes(d: Date, locale: string): { date: string; heure: string } {
  let date = '';
  let heure = '';
  try {
    date = d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    if (locale.toLowerCase().startsWith('fr')) {
      heure = String(d.getHours()) + ' h ' + String(d.getMinutes()).padStart(2, '0');
    } else {
      heure = d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
    }
  } catch {
    date = d.toISOString().slice(0, 10);
    heure = String(d.getHours()) + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  return { date, heure };
}

/**
 * Ligne « Build 71 · Mise à jour du 13 déc. 2026 à 14 h 32 ». Fonction pure : la traduction et la langue sont passées en paramètre.
 * Mise à jour reçue : date et heure. Code du build : « Version d'origine du build ». Expo-updates absent : seulement le build.
 * L'identifiant court est ajouté entre parenthèses, discret.
 */
export function ligneBuildMiseAJour(i: InfosMiseAJour, tr: Traducteur, locale: string): string {
  const morceaux: string[] = [];
  if (i.build) morceaux.push(tr('Build {0}', i.build));
  if (i.creeeLe) {
    const { date, heure } = dateHeureCourtes(i.creeeLe, locale);
    let t = tr('Mise à jour du {0} à {1}', date, heure);
    if (i.miseAJour) t += ' (' + i.miseAJour + ')';
    morceaux.push(t);
  } else if (i.origine) {
    morceaux.push(tr("Version d'origine du build"));
  } else if (i.miseAJour) {
    morceaux.push(tr('Mise à jour {0}', i.miseAJour));
  }
  return morceaux.join(' · ');
}
