/**
 * Classements entre amis, étape 1 : les appels au serveur (profil, code ami, amis, blocages, kilos, suppression)
 * et la lecture du classement. Toute écriture passe par une fonction du serveur (rpc) qui vérifie les valeurs ;
 * toute lecture est filtrée par la RLS (soi et ses amis non bloqués).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';
import { CLASSEMENTS_CHANGED_EVENT, deconnecterLocal, ecrireInterrupteur, idConnecte, lireInterrupteurSauvegarde, obtenirClient } from './supabase';
import { codeAppleFrais, oublierFournisseur } from './connexion';
import { classer, lundisDeLaPeriode } from './classement';
import { CLE_DERNIER_ENVOI, CLE_FILE, CLE_KILOS, CLE_POIDS, noterPartagePoids } from './envoi';
import type { EntreeClassement, LigneServeur, Metrique, Periode, ProfilAmi } from './classement';
import { CLE_PSEUDO_SOCIAL } from '@/lib/v2/partage/nomCarte';

export interface MonProfil {
  id: string;
  pseudo: string;
  avatar_key: string;
  /** consentement exprès au partage du poids en % */
  share_weight_pct: boolean;
  share_weight: boolean;
  /** étape 2 : apparaître dans les classements publics (éteint par défaut) */
  public_ranking?: boolean;
  /** étape 2 : la catégorie de poids choisie, verrouillée 30 jours */
  weight_class?: string | null;
  weight_class_locked_until?: string | null;
  /** étape 3 : compte privé (par défaut) ou public pour le fil */
  private_account?: boolean;
}

export interface Ami {
  id: string;
  pseudo: string;
  avatar_key: string;
}

/** Les avatars proposés : des stickers de l'app (components/yoroi/v2/stickers.ts), jamais une photo */
export const AVATARS = [
  'kabuto', 'oni', 'koi', 'sakura', 'bonsai', 'fuji', 'lanterne', 'katanas', 'gants', 'kimono',
  'couronne', 'flamme', 'enclume', 'eventail', 'gunbai', 'torii', 'erable', 'lune_lapin', 'poing', 'kettlebell',
] as const;
export type AvatarCle = (typeof AVATARS)[number];

export function avatarConnu(cle: string | null | undefined): AvatarCle {
  return (AVATARS as readonly string[]).includes(cle ?? '') ? (cle as AvatarCle) : 'kabuto';
}

export const PSEUDO_VALIDE = /^[A-Za-z0-9_.]{3,20}$/;

/** Les mots d'erreur du serveur, en phrase */
export function messageErreur(code: string | null | undefined): string {
  switch (code) {
    case 'non_connecte':
      return traduire('Ta connexion a expiré. Reconnecte toi.');
    case 'profil_absent':
      return traduire('Choisis d’abord ton pseudo.');
    case 'age_minimum':
      return traduire('Les classements sont ouverts à partir de 15 ans.');
    case 'pseudo_invalide':
      return traduire('Ton pseudo : 3 à 20 caractères, lettres sans accent, chiffres, point ou tiret bas.');
    case 'pseudo_pris':
      return traduire('Ce pseudo est déjà pris. Essaie une variante.');
    case 'trop_frequent':
      return traduire('Ta semaine vient d’être envoyée. La suivante partira dans une heure.');
    case 'semaine_fermee':
      return traduire('Cette semaine est fermée.');
    case 'code_inconnu':
      return traduire('Ce code ne marche pas. Vérifie les 8 caractères ou demande un nouveau code.');
    case 'code_personnel':
      return traduire('C’est ton propre code.');
    case 'trop_d_essais':
      return traduire('Trop d’essais. Réessaie dans une heure.');
    case 'trop_d_amis':
      return traduire('200 amis au maximum.');
    case 'trop_de_demandes':
      return traduire('Tu as déjà 50 demandes en attente. Attends qu’elles soient acceptées.');
    case 'consentement_poids':
      return traduire('Active d’abord le partage de ta variation de poids.');
    case 'reseau':
      return traduire('Pas de réseau. Réessaie plus tard.');
    case 'categorie_verrouillee':
      return traduire('Ta catégorie est verrouillée 30 jours après chaque choix.');
    case 'utilisateur_inconnu':
      return traduire('Cette personne n’est plus disponible.');
    case 'action_impossible':
      return traduire('Action impossible.');
    case 'donnees_invalides':
      return traduire('Quelque chose ne va pas dans ce que tu as écrit. Vérifie et réessaie.');
    case 'photo_absente':
      return traduire('La photo n’est pas arrivée. Réessaie.');
    case 'deja_publie':
      return traduire('C’est déjà publié.');
    case 'contenu_refuse':
      return traduire('Ce contenu ne respecte pas les règles de la communauté : nudité, violence ou haine. Il n’a pas été publié.');
    case 'filtre_indisponible':
      return traduire('La vérification de la photo ne répond pas. Réessaie dans un instant.');
    case 'moderation_requise':
      return traduire('La vérification n’a pas pu se faire. Réessaie.');
    case 'photo_trop_lourde':
      return traduire('Cette photo est trop lourde. Choisis en une autre.');
    default:
      return traduire('Une erreur est survenue. Réessaie plus tard.');
  }
}

/** Le mot d'erreur d'une réponse Supabase (le message de raise exception), ou « reseau » */
export function codeErreur(e: unknown): string {
  const m = (e as { message?: string })?.message ?? '';
  if (/^[a-z_]+$/.test(m)) return m;
  if (/network|fetch|timeout|internet/i.test(m)) return 'reseau';
  return 'inconnu';
}

function changer(): void {
  DeviceEventEmitter.emit(CLASSEMENTS_CHANGED_EVENT);
}

/** Erreur lisible : on garde le mot du serveur dans message */
class ErreurClassement extends Error {}

async function client() {
  const c = await obtenirClient();
  if (!c) throw new ErreurClassement('indisponible');
  return c;
}

export async function rpc<T>(nom: string, params?: Record<string, unknown>): Promise<T> {
  const c = await client();
  const { data, error } = await c.rpc(nom, params ?? {});
  if (error) throw new ErreurClassement(codeErreur(error));
  return data as T;
}

/** Mon profil, ou null si je n'ai pas encore choisi de pseudo */
export async function lireMonProfil(): Promise<MonProfil | null> {
  const c = await client();
  const id = await idConnecte();
  if (!id) return null;
  const { data, error } = await c.from('yoroi_profils').select('id, pseudo, avatar_key, share_weight_pct, share_weight, public_ranking, weight_class, weight_class_locked_until, private_account').eq('id', id).maybeSingle();
  if (error) throw new ErreurClassement(codeErreur(error));
  const p = (data as MonProfil | null) ?? null;
  if (p) await noterPartagePoids({ poids: !!p.share_weight_pct, kilos: !!p.share_weight });
  return p;
}

export async function enregistrerProfil(pseudo: string, avatar: AvatarCle | string, quinzeAnsOuPlus: boolean): Promise<MonProfil> {
  const p = await rpc<MonProfil>('save_profile', { p_pseudo: pseudo.trim(), p_avatar_key: avatar, p_age_15_plus: quinzeAnsOuPlus });
  changer();
  // 11 décembre 2026 : le pseudo gardé pour les cartes partagées (« Nom sur tes cartes »), qui suivent tout de suite
  const garde = (p?.pseudo ?? pseudo).trim();
  if (garde) {
    await AsyncStorage.setItem(CLE_PSEUDO_SOCIAL, garde).catch(() => undefined);
    DeviceEventEmitter.emit('YOROI_PROFILE_CHANGED');
  }
  return p;
}

/** Consentement exprès au partage du poids en %. Le retirer efface tout chiffre de poids du serveur. */
export async function consentirPoids(actif: boolean, kilos: boolean): Promise<void> {
  await rpc<null>('set_weight_consent', { p_on: actif });
  await noterPartagePoids({ poids: actif, kilos: actif && kilos });
  changer();
}

/** « Afficher mes kilos à mes amis » : demande le consentement au poids */
export async function partagerKilos(actif: boolean): Promise<void> {
  await rpc<null>('set_share_weight', { p_on: actif });
  await noterPartagePoids({ poids: true, kilos: actif });
  changer();
}

export async function creerCodeAmi(): Promise<{ code: string; expire: string }> {
  const r = await rpc<{ code: string; expires_at: string }>('create_friend_code');
  return { code: r.code, expire: r.expires_at };
}

/** Mon code encore valable, s'il existe */
export async function lireMonCode(): Promise<{ code: string; expire: string } | null> {
  const c = await client();
  const { data, error } = await c.from('friend_codes').select('code, expires_at').gt('expires_at', new Date().toISOString()).maybeSingle();
  if (error) throw new ErreurClassement(codeErreur(error));
  const d = data as { code: string; expires_at: string } | null;
  return d ? { code: d.code, expire: d.expires_at } : null;
}

/**
 * 7 décembre 2026 (Houari) : un code, un lien ou un QR envoie une DEMANDE. L'autre accepte ou refuse.
 * statut : 'envoyee' (en attente), 'acceptee' (il t'avait déjà demandé, vous êtes amis), 'deja_amis'.
 */
export type StatutDemande = 'envoyee' | 'acceptee' | 'deja_amis';

export async function utiliserCodeAmi(code: string): Promise<{ ok: true; ami: Ami; statut: StatutDemande } | { ok: false; erreur: string }> {
  const r = await rpc<{ ok: boolean; erreur?: string; id?: string; pseudo?: string; avatar_key?: string; statut?: StatutDemande }>('use_friend_code', { p_code: code });
  if (!r?.ok) return { ok: false, erreur: r?.erreur ?? 'inconnu' };
  changer();
  return { ok: true, ami: { id: r.id ?? '', pseudo: r.pseudo ?? '', avatar_key: r.avatar_key ?? 'kabuto' }, statut: r.statut ?? 'envoyee' };
}

/** La phrase à montrer après une demande d'ami */
export function texteDemande(pseudo: string, statut: StatutDemande): string {
  if (statut === 'acceptee') return traduire('{0} est maintenant dans tes amis.', pseudo);
  if (statut === 'deja_amis') return traduire('{0} est déjà dans tes amis.', pseudo);
  return traduire('Demande envoyée à {0}. Vous serez amis dès qu’il accepte.', pseudo);
}

/** Mes amis acceptés (RLS : seulement mes amitiés, et seulement les profils de mes amis non bloqués) */
export async function lireAmis(): Promise<Ami[]> {
  const c = await client();
  const moi = await idConnecte();
  if (!moi) return [];
  const { data: liens, error } = await c.from('friendships').select('requester, addressee, status').eq('status', 'accepted');
  if (error) throw new ErreurClassement(codeErreur(error));
  const ids = [...new Set(((liens ?? []) as { requester: string; addressee: string }[]).map((l) => (l.requester === moi ? l.addressee : l.requester)))];
  if (ids.length === 0) return [];
  const { data: profils, error: e2 } = await c.from('yoroi_profils').select('id, pseudo, avatar_key').in('id', ids);
  if (e2) throw new ErreurClassement(codeErreur(e2));
  return ((profils ?? []) as Ami[]).sort((a, b) => a.pseudo.localeCompare(b.pseudo));
}

export async function retirerAmi(id: string): Promise<void> {
  await rpc<null>('remove_friend', { p_other: id });
  changer();
}

export async function bloquer(id: string): Promise<void> {
  await rpc<null>('block_user', { p_other: id });
  changer();
}

export async function debloquer(id: string): Promise<void> {
  await rpc<null>('unblock_user', { p_other: id });
  changer();
}

export async function lireBloques(): Promise<Ami[]> {
  const r = await rpc<{ user_id: string; pseudo: string; avatar_key: string }[]>('my_blocked_users');
  return (r ?? []).map((b) => ({ id: b.user_id, pseudo: b.pseudo, avatar_key: b.avatar_key }));
}

/** Le classement de la semaine ou du mois entre amis */
export async function lireClassement(lundi: string, periode: Periode, metrique: Metrique, moi: MonProfil, amis: readonly Ami[]): Promise<EntreeClassement[]> {
  const c = await client();
  const lundis = lundisDeLaPeriode(lundi, periode);
  const ids = [moi.id, ...amis.map((a) => a.id)];
  const { data, error } = await c
    .from('weekly_stats')
    .select('user_id, week_start, sport, sessions, minutes, sessions_from_device, rounds, wins, losses, draws, streak_days, weight_change_pct, weight_change_kg, weight_from_scale')
    .eq('sport', 'tous')
    .in('week_start', lundis)
    .in('user_id', ids);
  if (error) throw new ErreurClassement(codeErreur(error));
  const profils: ProfilAmi[] = [{ id: moi.id, pseudo: moi.pseudo, avatar_key: moi.avatar_key }, ...amis];
  return classer((data ?? []) as LigneServeur[], profils, moi.id, metrique);
}

/** Les clés locales des classements, effacées à la suppression du compte ou à l'arrêt */
export const CLES_LOCALES = [CLE_FILE, CLE_DERNIER_ENVOI, CLE_KILOS, CLE_POIDS] as const;

/**
 * Supprimer mon compte : tout est effacé côté serveur (cascade depuis auth.users),
 * puis la session locale et la file d'envoi, et l'interrupteur repasse à éteint.
 */
export async function supprimerMonCompte(): Promise<void> {
  // 5 décembre 2026 : les fichiers de la sauvegarde en ligne ne suivent pas la cascade de auth.users.
  // On les efface d'abord par l'API Storage (le compte est encore connecté), puis on éteint la sauvegarde en ligne.
  try {
    const { avantSuppressionCompte } = await import('@/lib/v2/sauvegarde/enLigne');
    await avantSuppressionCompte();
  } catch (e) {
    logger.warn('[classements] effacement de la sauvegarde en ligne avant suppression', e);
  }
  // La fonction serveur supprimer-compte efface aussi les photos du fil et révoque la connexion Apple
  // (règle App Store 5.1.1 v). Sur iPhone, Apple redemande une confirmation pour fournir un code frais.
  let fait = false;
  try {
    const c = await client();
    const code = await codeAppleFrais();
    const { data, error } = await c.functions.invoke('supprimer-compte', { body: code ? { apple_code: code } : {} });
    fait = !error && !!(data as { ok?: boolean } | null)?.ok;
    if (error) logger.warn('[classements] fonction supprimer-compte', error.message);
  } catch (e) {
    logger.warn('[classements] fonction supprimer-compte', e);
  }
  // filet : si la fonction n'a pas répondu, la suppression par la base (sans les photos du fil, purgées la nuit)
  if (!fait) await rpc<null>('delete_my_account');
  await terminerLocalement();
}

// ---------------------------------------------------------------------------------------------
// 5 décembre 2026 : Signaler (étapes 1 à 3)
// ---------------------------------------------------------------------------------------------

export type RaisonSignalement = 'triche' | 'insulte' | 'contenu_choquant' | 'spam' | 'usurpation' | 'mineur' | 'autre';
export type CibleSignalement = { type: 'profile' | 'ranking' | 'post' | 'comment' | 'story'; id: string };

/** Envoie un signalement. Il n'est lisible que par l'équipe YOROI, jamais par la personne signalée. */
export async function signaler(cible: CibleSignalement, raison: RaisonSignalement, details?: string): Promise<void> {
  await rpc<null>('report_content', {
    p_target_type: cible.type,
    p_target_id: cible.id,
    p_reason: raison,
    p_details: (details ?? '').trim().slice(0, 500) || null,
  });
}

// ---------------------------------------------------------------------------------------------
// 5 décembre 2026 : étape 2, les classements publics par sport et catégorie de poids
// ---------------------------------------------------------------------------------------------

export async function apparaitreEnPublic(actif: boolean): Promise<void> {
  await rpc<null>('set_public_ranking', { p_on: actif });
  changer();
}

export async function choisirCategorie(categorie: string): Promise<{ weight_class: string; locked_until: string | null }> {
  const r = await rpc<{ weight_class: string; locked_until: string | null }>('set_weight_class', { p_class: categorie });
  changer();
  return r;
}

export interface LignePublique {
  user_id: string;
  pseudo: string;
  avatar_key: string;
  rank: number;
  score: number;
  days: number;
  sessions: number;
  sessions_from_device: number;
  is_me: boolean;
  updated_at: string;
}

/** Le classement public du mois : les 100 premiers, plus sa propre ligne */
export async function lireClassementPublic(sport: string, categorie: string): Promise<LignePublique[]> {
  const r = await rpc<LignePublique[]>('public_ranking_page', { p_sport: sport, p_weight_class: categorie, p_limit: 100 });
  return r ?? [];
}

/** Éteindre sans supprimer le compte : déconnexion et oubli local. Le compte reste, il peut être supprimé plus tard. */
export async function terminerLocalement(): Promise<void> {
  // 5 décembre 2026 : si la sauvegarde en ligne reste allumée, on garde la session (même compte)
  if (!(await lireInterrupteurSauvegarde())) {
    await oublierFournisseur();
    await deconnecterLocal();
  }
  await AsyncStorage.multiRemove([...CLES_LOCALES]).catch((e) => logger.warn('[classements] nettoyage local', e));
  await ecrireInterrupteur(false);
}

export { ErreurClassement };
