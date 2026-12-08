/**
 * Dates des sauvegardes, en clair (8 décembre 2026, retour de Houari).
 * « Quand une sauvegarde est restaurée, il faut mettre la date : dernière sauvegarde, c'est celle là,
 *  on t'a restauré la sauvegarde de telle date. »
 *
 * Cause du « Pas encore de sauvegarde en ligne » alors qu'une sauvegarde existait : la carte ne lisait que
 * l'état LOCAL (yoroi.sauvegardeEnLigne.etat), écrit seulement quand CE téléphone envoie une sauvegarde.
 * Sur un téléphone neuf, après une réinstallation ou après une sauvegarde faite depuis un autre appareil,
 * cet état est vide alors que le serveur a bien une sauvegarde. La carte lit maintenant aussi le serveur
 * (enLigne.etatAffiche) et prend la plus récente des deux.
 *
 * Ici : de la logique pure (testée dans __tests__/unit/datesSauvegarde.test.ts) et le rangement de
 * « Dernière restauration ». La clé commence par yoroi.sauvegardeEnLigne. : propre à ce téléphone,
 * jamais mise dans une sauvegarde (lib/v2/sauvegarde/fusion.ts).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { LOCALE, traduire } from '@/lib/i18n/tr';

export const CLE_RESTAURATION = 'yoroi.sauvegardeEnLigne.derniereRestauration';
export const RESTAURATION_CHANGED_EVENT = 'YOROI_RESTAURATION_CHANGED';

export type OrigineRestauration = 'ligne' | 'fichier';

export interface Restauration {
  /** quand la restauration a eu lieu (ISO) */
  date: string;
  origine: OrigineRestauration;
  /** la date de la sauvegarde restaurée (ISO), null si le fichier ne la donne pas */
  sauvegardeDu: string | null;
  /** le téléphone qui l'avait faite, si le fichier le dit */
  appareil: string | null;
  ajoutes: number;
  dejaLa: number;
}

function dateValide(iso: unknown): Date | null {
  if (typeof iso !== 'string' || !iso) return null;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

/** « mardi 8 décembre 2026 à 14 h 32 », chaîne vide si la date est illisible */
export function dateLongue(iso: string | null | undefined, locale: string = LOCALE): string {
  const d = dateValide(iso);
  if (!d) return '';
  const jour = d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return traduire('{0} à {1} h {2}', jour, d.getHours(), String(d.getMinutes()).padStart(2, '0'));
}

/** Titre de la fenêtre d'import : la date de la sauvegarde, et le téléphone d'origine si connu */
export function enteteImport(exportDate: unknown, appareil: unknown): string {
  const date = dateLongue(typeof exportDate === 'string' ? exportDate : null);
  const nom = typeof appareil === 'string' ? appareil.trim().slice(0, 60) : '';
  if (date && nom) return traduire('Sauvegarde du {0}, faite sur {1}.', date, nom);
  if (date) return traduire('Sauvegarde du {0}.', date);
  return '';
}

export interface DerniereEnLigne {
  date: string;
  taille: number | null;
  /** « serveur » : lue sur le serveur ; « ce_telephone » : envoyée depuis ce téléphone */
  source: 'serveur' | 'ce_telephone';
  /** vrai quand la sauvegarde du serveur n'a pas été envoyée par ce téléphone (autre téléphone, réinstallation) */
  autreTelephone: boolean;
}

/** Marge pour dire « c'est la même » entre l'heure locale et l'heure du serveur */
const MARGE_MS = 2 * 60 * 1000;

/**
 * La dernière sauvegarde en ligne à montrer : la plus récente entre l'état local et le serveur.
 * null seulement si ni l'un ni l'autre n'en connaît.
 */
export function choisirDerniereEnLigne(
  local: { derniere: string | null; taille: number | null } | null,
  serveur: { date: string | null; taille: number | null } | null
): DerniereEnLigne | null {
  const l = dateValide(local?.derniere ?? null);
  const s = dateValide(serveur?.date ?? null);
  if (!l && !s) return null;
  if (l && (!s || l.getTime() >= s.getTime() - MARGE_MS)) {
    return { date: l.toISOString(), taille: local?.taille ?? serveur?.taille ?? null, source: 'ce_telephone', autreTelephone: false };
  }
  // le serveur est plus récent que ce que ce téléphone sait avoir envoyé
  return { date: s!.toISOString(), taille: serveur?.taille ?? null, source: 'serveur', autreTelephone: true };
}

/** La ligne sous « Dernière sauvegarde en ligne » */
export function phraseDerniereEnLigne(d: DerniereEnLigne | null, taille: (o: number | null) => string): string {
  if (!d) return traduire('Pas encore de sauvegarde en ligne.');
  const t = d.taille ? ` · ${taille(d.taille)}` : '';
  return `${dateLongue(d.date)}${t}`;
}

/** « On a restauré ta sauvegarde du mardi 8 décembre 2026 à 14 h 32. » */
export function phraseRestauration(r: Restauration | null): string {
  if (!r) return '';
  const du = dateLongue(r.sauvegardeDu);
  if (du) return traduire('On a restauré ta sauvegarde du {0}.', du);
  return traduire('On a restauré ta sauvegarde le {0}.', dateLongue(r.date));
}

/** Sous le titre « Dernière restauration » : quand, et de quelle sauvegarde */
export function ligneDerniereRestauration(r: Restauration | null): string {
  if (!r) return traduire('Aucune restauration pour l’instant.');
  const quand = dateLongue(r.date);
  const du = dateLongue(r.sauvegardeDu);
  return du ? traduire('{0}, sauvegarde du {1}', quand, du) : quand;
}

/** Valide ce qui est lu dans le stockage : jamais d'erreur, null si ce n'est pas une restauration */
export function normaliserRestauration(v: unknown): Restauration | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (!dateValide(o.date)) return null;
  const nombre = (x: unknown): number => (typeof x === 'number' && isFinite(x) && x >= 0 ? Math.floor(x) : 0);
  return {
    date: o.date as string,
    origine: o.origine === 'fichier' ? 'fichier' : 'ligne',
    sauvegardeDu: dateValide(o.sauvegardeDu) ? (o.sauvegardeDu as string) : null,
    appareil: typeof o.appareil === 'string' && o.appareil.trim() ? o.appareil.trim().slice(0, 60) : null,
    ajoutes: nombre(o.ajoutes),
    dejaLa: nombre(o.dejaLa),
  };
}

export async function lireRestauration(): Promise<Restauration | null> {
  try {
    return normaliserRestauration(JSON.parse((await AsyncStorage.getItem(CLE_RESTAURATION)) ?? 'null'));
  } catch {
    return null;
  }
}

/** Range « Dernière restauration » et prévient les écrans (DeviceEventEmitter, comme le reste de l'app) */
export async function noterRestauration(r: Restauration): Promise<void> {
  await AsyncStorage.setItem(CLE_RESTAURATION, JSON.stringify(r)).catch(() => undefined);
  DeviceEventEmitter.emit(RESTAURATION_CHANGED_EVENT);
}

/** La plus récente de plusieurs dates en millisecondes (0 ou vide = inconnue), en ISO, null si aucune */
export function plusRecenteIso(...ms: (number | null | undefined)[]): string | null {
  const m = Math.max(0, ...ms.map((x) => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0)));
  return m > 0 ? new Date(m).toISOString() : null;
}

/** Le nom du téléphone qui fait la sauvegarde (« iPhone 15 »), null si inconnu. Rien d'autre ne part. */
export function nomAppareil(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = (require('expo-device') as { modelName?: string | null }).modelName;
    return typeof m === 'string' && m.trim() ? m.trim().slice(0, 60) : null;
  } catch {
    return null;
  }
}
