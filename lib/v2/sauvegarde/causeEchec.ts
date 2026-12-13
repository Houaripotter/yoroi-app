/**
 * Pourquoi une sauvegarde n'a pas abouti, et quoi dire (13 décembre 2026).
 *
 * Avant : le bouton Sauvegarder des Réglages affichait toujours « La sauvegarde n'a pas abouti. Réessaie. »,
 * quelle que soit la cause (iPhone plein, dossier iCloud perdu, compte déconnecté...). Réessayer ne servait à rien.
 * Ici : l'erreur réelle est classée en une cause, et chaque cause a son message et, si utile, un bouton.
 *
 * Fonctions pures (aucun accès au téléphone), testées dans __tests__/unit/causeEchecSauvegarde.test.ts.
 * Le résumé technique ne garde que le code et le message de l'erreur, chemins de fichiers masqués :
 * jamais de données de l'utilisateur.
 */
import { traduire } from '@/lib/i18n/tr';
import { masquerChemins } from '@/utils/masquageChemins';
import type { CodeErreurEnLigne } from './enLigne';

export type CauseEchec =
  | 'espace' // plus assez de place sur le téléphone
  | 'memoire' // fichier trop lourd pour être préparé d'un coup
  | 'trop_gros' // sauvegarde en ligne au dessus de la limite
  | 'dossier_perdu' // dossier cloud choisi inaccessible, autorisation perdue
  | 'icloud_absent' // iCloud Drive désactivé ou pas de compte iCloud
  | 'non_connecte' // compte en ligne déconnecté ou session expirée
  | 'cle_absente' // clé de la sauvegarde en ligne absente du téléphone
  | 'vide' // lecture des données ratée : une copie vide ne remplace jamais une bonne
  | 'reseau'
  | 'inconnue';

/** Ce que le bouton de la fenêtre propose */
export type ActionEchec = 'rechoisir_dossier' | 'compte';

export type MessageEchec = { titre: string; texte: string; bouton?: { libelle: string; action: ActionEchec } };

function texteDe(e: unknown, profondeur = 0): string {
  if (e == null || profondeur > 3) return '';
  if (typeof e === 'string') return e;
  if (typeof e !== 'object') return String(e);
  const o = e as Record<string, unknown>;
  const morceaux: string[] = [];
  for (const k of ['code', 'name', 'domain', 'message', 'localizedDescription', 'reason']) {
    if (typeof o[k] === 'string' || typeof o[k] === 'number') morceaux.push(String(o[k]));
  }
  if (o.userInfo && typeof o.userInfo === 'object') morceaux.push(texteDe(o.userInfo, profondeur + 1));
  if (o.cause) morceaux.push(texteDe(o.cause, profondeur + 1));
  return morceaux.join(' ');
}

/** Sans accents, en minuscules : les messages iOS arrivent traduits dans la langue du téléphone */
function normaliser(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase();
}

const ESPACE = [
  /enospc/,
  /no space left/,
  /(not|n't) enough (free )?(disk )?(space|storage)/,
  /out of (disk )?space/,
  /insufficient (disk )?(space|storage)/,
  /disk (is )?full/,
  /database or disk is full/,
  /sqlite_full/,
  /quota ?exceeded/,
  /nsfilewriteoutofspaceerror/,
  /cocoaerrordomain.{0,20}640/,
  /code[=: ]+640\b/,
  /(pas|plus) assez d'espace/,
  /espace (disque |de stockage )?insuffisant/,
  /stockage (est )?(plein|sature)/,
  /espace (libre )?insuffisant/,
];
const MEMOIRE = [/out of memory/, /invalid string length/, /invalid array length/, /allocation failed/, /cannot allocate/, /\boom\b/, /memoire insuffisante/];
const ICLOUD = [/\bno_icloud\b/, /icloud (indisponible|unavailable|not available|n'est pas disponible)/, /not signed in to icloud/, /ubiquity/, /nsubiquitous/];
const DOSSIER = [
  /\bno_folder\b/,
  /\baccess_denied\b/,
  /aucun dossier cloud/,
  /acces au dossier refuse/,
  /bookmark/,
  /\bstale\b/,
  /security.?scoped/,
  /permission denied/,
  /operation not permitted/,
  /\beacces\b/,
  /\beperm\b/,
  /don't have permission/,
  /n'avez pas l'autorisation/,
  /cocoaerrordomain.{0,20}(257|513)\b/,
  /code[=: ]+(257|513)\b/,
];
const RESEAU = [/network/, /timed? ?out/, /fetch failed/, /internet/, /offline/, /hors ligne/, /reseau/, /socket/];

/** Classe une erreur (exception JS, rejet d'un module natif, message iOS traduit) en une cause */
export function classerErreur(e: unknown): CauseEchec {
  const t = normaliser(texteDe(e));
  if (!t.trim()) return 'inconnue';
  if (ESPACE.some((r) => r.test(t))) return 'espace';
  if (MEMOIRE.some((r) => r.test(t))) return 'memoire';
  if (ICLOUD.some((r) => r.test(t))) return 'icloud_absent';
  if (DOSSIER.some((r) => r.test(t))) return 'dossier_perdu';
  if (RESEAU.some((r) => r.test(t))) return 'reseau';
  return 'inconnue';
}

/** La cause d'un échec de la sauvegarde en ligne (codes de lib/v2/sauvegarde/enLigne.ts) */
export function causeDepuisCodeEnLigne(code: CodeErreurEnLigne): CauseEchec {
  switch (code) {
    case 'non_connecte':
    case 'eteinte':
    case 'non_configure':
      return 'non_connecte';
    case 'pas_de_cle':
    case 'mauvaise_cle':
    case 'mauvais_code':
      return 'cle_absente';
    case 'vide':
      return 'vide';
    case 'trop_gros':
      return 'trop_gros';
    case 'reseau':
      return 'reseau';
    default:
      return 'inconnue';
  }
}

/** Code et message de l'erreur, chemins masqués, 200 caractères au plus : pour le journal et Sentry */
export function resumeTechnique(e: unknown): string {
  const brut = texteDe(e).replace(/\s+/g, ' ').trim();
  return masquerChemins(brut).slice(0, 200) || 'sans message';
}

/** La fenêtre montrée quand la sauvegarde n'a pas abouti */
export function messageEchec(cause: CauseEchec, o: { ios: boolean; nuage: string }): MessageEchec {
  const oups = traduire('Oups');
  switch (cause) {
    case 'espace':
      return {
        titre: traduire('Plus assez de place'),
        texte: o.ios
          ? traduire('Il manque de la place sur ton iPhone pour créer la copie. Libère un peu d’espace puis réessaie.')
          : traduire('Il manque de la place sur ton téléphone pour créer la copie. Libère un peu d’espace puis réessaie.'),
      };
    case 'memoire':
      return { titre: oups, texte: traduire('Ta sauvegarde est trop lourde pour être préparée d’un coup. Ferme les autres apps, puis réessaie.') };
    case 'trop_gros':
      return { titre: oups, texte: traduire('Ta sauvegarde dépasse 50 Mo. Elle reste sur ton téléphone.') };
    case 'dossier_perdu':
      return {
        titre: traduire('Dossier de sauvegarde inaccessible'),
        texte: traduire('YOROI n’a plus accès au dossier choisi dans {0}. Choisis le de nouveau, puis la copie repart.', o.nuage),
        bouton: { libelle: traduire('Choisir le dossier'), action: 'rechoisir_dossier' },
      };
    case 'icloud_absent':
      return {
        titre: traduire('iCloud Drive indisponible'),
        texte: traduire('iCloud Drive est désactivé, ou tu n’es pas connecté à iCloud sur ce téléphone. Active le dans les Réglages de l’iPhone (ton nom, iCloud, iCloud Drive), puis réessaie.'),
      };
    case 'non_connecte':
      return {
        titre: oups,
        texte: traduire('Ta connexion a expiré. Reconnecte toi.'),
        bouton: { libelle: traduire('Me reconnecter'), action: 'compte' },
      };
    case 'cle_absente':
      return {
        titre: oups,
        texte: traduire('La clé de ta sauvegarde n’est pas sur ce téléphone. Entre ton code de récupération.'),
        bouton: { libelle: traduire('Entrer mon code'), action: 'compte' },
      };
    case 'vide':
      return {
        titre: oups,
        texte: traduire('YOROI n’a pas réussi à lire tes données, alors rien n’a été écrit : une copie vide ne remplace jamais une bonne. Ferme YOROI, ouvre le de nouveau, puis réessaie.'),
      };
    case 'reseau':
      return { titre: oups, texte: traduire('Pas de réseau ou serveur indisponible. Réessaie plus tard.') };
    default:
      return { titre: oups, texte: traduire('La sauvegarde n’a pas abouti. Réessaie.') };
  }
}

/**
 * La copie est faite sur le téléphone, mais pas dans le cloud : on le dit, avec la cause.
 * null si la cause ne mérite pas de fenêtre à part (réseau, inconnue : la prochaine copie automatique réessaie).
 */
export function messageCopieCloudRatee(cause: CauseEchec, o: { ios: boolean; nuage: string }): MessageEchec | null {
  if (cause !== 'espace' && cause !== 'dossier_perdu' && cause !== 'icloud_absent') return null;
  const m = messageEchec(cause, o);
  return {
    titre: traduire('Copie faite sur ton téléphone seulement'),
    texte: `${traduire('Elle n’est pas partie dans {0}.', o.nuage)} ${m.texte}`,
    bouton: m.bouton,
  };
}
