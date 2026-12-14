/**
 * 7 décembre 2026 (Houari : « les notifications, il n'y en a pas pour un j'aime, un commentaire, une demande d'ajout,
 * un chat, tout ») : les notifications de la partie Amis.
 *
 * Le serveur range chaque évènement dans yoroi_notifications (la liste dans l'app) et prévient le téléphone
 * par le service Expo (migration 20261207010000). Ici : donner le jeton du téléphone, lire la liste, la marquer lue,
 * régler ce qu'on reçoit, et ouvrir le bon écran quand on touche une notification.
 * Les messages du chat ont déjà leurs notifications (lib/messenger/push.ts).
 */
import { DeviceEventEmitter, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { LANG, traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { lireMonProfil, rpc } from './compte';
import { clientDuCompte, idConnecte, lireInterrupteur, serveurConfigure } from './supabase';
import { paramsPublication } from '@/lib/v2/social/cibleCommentaire';
import { aTraduire } from '@/lib/i18n/marqueur';

export const NOTIFS_AMIS_CHANGED_EVENT = 'YOROI_NOTIFS_AMIS_CHANGED';

export type TypeNotif = 'demande_ami' | 'ami_accepte' | 'jaime' | 'commentaire' | 'abonne' | 'demande_abonnement';

export const TYPES_NOTIF: { type: TypeNotif; titre: string }[] = [
  { type: 'demande_ami', titre: aTraduire('Demandes d’amis') },
  { type: 'ami_accepte', titre: aTraduire('Demande acceptée') },
  { type: 'jaime', titre: aTraduire('J’aime sur mes publications') },
  { type: 'commentaire', titre: 'Commentaires' },
  { type: 'abonne', titre: aTraduire('Nouveaux abonnés') },
  { type: 'demande_abonnement', titre: aTraduire('Demandes d’abonnement') },
];

export interface NotifAmi {
  id: number;
  type: TypeNotif;
  acteur: string | null;
  pseudo: string;
  avatar: string;
  post: string | null;
  /** 12 décembre 2026 : le commentaire visé, quand le serveur le donne (colonne commentaire_id) */
  commentaire: string | null;
  extrait: string | null;
  lu: boolean;
  date: string;
  /** pour une demande d'ami : encore en attente (les boutons Accepter / Refuser restent) */
  enAttente: boolean;
}

/** La phrase d'une notification, dans la langue de l'app */
export function texteNotif(n: Pick<NotifAmi, 'type' | 'pseudo' | 'extrait'>): string {
  switch (n.type) {
    case 'demande_ami':
      return traduire('{0} veut t’ajouter en ami', n.pseudo);
    case 'ami_accepte':
      return traduire('{0} a accepté ta demande d’ami', n.pseudo);
    case 'jaime':
      return traduire('{0} aime ta publication', n.pseudo);
    case 'commentaire':
      return n.extrait ? traduire('{0} a commenté : « {1} »', n.pseudo, n.extrait) : traduire('{0} a commenté ta publication', n.pseudo);
    case 'abonne':
      return traduire('{0} s’est abonné à toi', n.pseudo);
    default:
      return traduire('{0} demande à te suivre', n.pseudo);
  }
}

function changer(): void {
  DeviceEventEmitter.emit(NOTIFS_AMIS_CHANGED_EVENT);
}

export async function lireNotifications(): Promise<NotifAmi[]> {
  const r = await rpc<{ id: number; type: TypeNotif; acteur: string | null; pseudo: string | null; avatar_key: string | null; post_id: string | null; extrait: string | null; lu: boolean; cree_le: string; demande_en_attente: boolean; commentaire_id?: string | null }[]>('yoroi_mes_notifications', { p_limite: 80 });
  return (r ?? []).map((x) => ({
    id: x.id,
    type: x.type,
    acteur: x.acteur,
    pseudo: x.pseudo ?? 'YOROI',
    avatar: x.avatar_key ?? 'kabuto',
    post: x.post_id,
    commentaire: x.commentaire_id ?? null,
    extrait: x.extrait,
    lu: x.lu,
    date: x.cree_le,
    enAttente: !!x.demande_en_attente,
  }));
}

export async function nombreNonLues(): Promise<number> {
  return (await rpc<number>('yoroi_notifications_non_lues')) ?? 0;
}

export async function marquerLues(): Promise<void> {
  await rpc<null>('yoroi_marquer_notifications_lues');
  changer();
}

/** Les types coupés (pas de notification sur le téléphone, la liste dans l'app les garde) */
export async function lireTypesCoupes(): Promise<TypeNotif[]> {
  return ((await rpc<string[]>('yoroi_mes_reglages_notifications')) ?? []) as TypeNotif[];
}

export async function reglerType(type: TypeNotif, actif: boolean): Promise<TypeNotif[]> {
  return ((await rpc<string[]>('yoroi_regler_notification', { p_type: type, p_actif: actif })) ?? []) as TypeNotif[];
}

let dejaEnregistre: string | null = null;

/**
 * Donne au serveur l'adresse de notification de ce téléphone, si la personne a un profil Amis.
 * Demande l'autorisation une fois. Silencieux en cas d'échec (simulateur, refus, pas de réseau).
 */
export async function enregistrerTelephoneAmis(): Promise<void> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  try {
    if (!serveurConfigure() || !(await lireInterrupteur())) return;
    const uid = await idConnecte();
    if (!uid || dejaEnregistre === uid) return;
    // pas encore de pseudo : rien à recevoir (on réessaie quand le profil est créé)
    if (!(await lireMonProfil().catch(() => null))) return;
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('social', {
        name: traduire('Amis : demandes, j’aime, commentaires'),
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      });
    }
    const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
    const { data: jeton } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    if (!jeton) return;
    await rpc<null>('yoroi_enregistrer_appareil', { p_jeton: jeton, p_plateforme: Platform.OS, p_langue: String(LANG).slice(0, 2) });
    dejaEnregistre = uid;
  } catch (e) {
    logger.warn('[amis] notifications du téléphone', e);
  }
}

/**
 * 8 décembre 2026 : à la déconnexion, ce téléphone ne reçoit plus les notifications Amis de ce compte.
 * Appelé AVANT la fermeture de la session (le serveur doit savoir qui demande). Silencieux en cas d'échec.
 */
export async function oublierTelephoneAmis(): Promise<void> {
  dejaEnregistre = null;
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  try {
    const c = clientDuCompte();
    if (!c) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
    const { data: jeton } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    if (!jeton) return;
    const { error } = await c.rpc('yoroi_oublier_appareil', { p_jeton: jeton });
    if (error) logger.warn('[amis] oubli du téléphone', error.message);
  } catch (e) {
    logger.warn('[amis] oubli du téléphone', e);
  }
}

/** Toucher une notification Amis ouvre le bon écran. Renvoie vrai si c'en était une. */
export function ouvrirNotifAmis(data: { type?: string; quoi?: string; post?: string | null; commentaire?: string | null; acteur?: string | null } | undefined): boolean {
  if (data?.type !== 'yoroi_social') return false;
  changer();
  // 12 décembre 2026 (Hevy 3.5.0) : un commentaire ouvre sa publication, défile jusqu'à lui et le surligne
  const cible = (data.quoi === 'jaime' || data.quoi === 'commentaire') ? paramsPublication(data) : null;
  if (cible) {
    router.push({ pathname: '/publication/[id]', params: data.quoi === 'commentaire' ? cible : { id: cible.id } });
  } else if (data.quoi === 'abonne' || data.quoi === 'demande_abonnement') {
    router.push('/abonnes' as never);
  } else {
    router.push('/notifications-amis' as never);
  }
  return true;
}
