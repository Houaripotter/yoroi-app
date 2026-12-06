/**
 * lib/messenger/push.ts : les notifications des nouveaux messages
 *
 * 14 novembre 2026 (Houari) : il faut être prévenu d'un message même quand
 * YOROI est fermée. Le téléphone donne son adresse de notification (jeton Expo),
 * on la range dans la table appareils ; la base envoie la notification à chaque
 * message (migration 20261114110000). Toucher la notification ouvre la conversation.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { sb } from './client';
import { tOutsideReact } from '@/utils/i18n';

let dernierJeton: string | null = null;

/** Range le jeton de ce téléphone pour la personne connectée. Silencieux en cas d'échec. */
export async function enregistrerAppareil(membre: string): Promise<void> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  try {
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return;
    // 16 novembre 2026 : sur Android, c'est le canal qui décide du son. Le serveur envoie
    // vers « messenger_silencieux » quand on est en Occupé ou Au déchoc.
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('messenger', {
        name: tOutsideReact('Messages Yoroi Chat'),
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      });
      // 18 novembre 2026 : les appels sonnent plus fort que les messages
      await Notifications.setNotificationChannelAsync('appels', {
        name: tOutsideReact('Appels Yoroi Chat'),
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        vibrationPattern: [0, 600, 400, 600, 400, 600],
      });
      await Notifications.setNotificationChannelAsync('messenger_silencieux', {
        name: tOutsideReact('Yoroi Chat en silence'),
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: null,
        enableVibrate: false,
      });
    }
    // 18 novembre 2026 (Houari) : répondre directement depuis la notification, sans ouvrir l'app
    await Notifications.setNotificationCategoryAsync('messenger', [{
      identifier: 'repondre',
      buttonTitle: tOutsideReact('Répondre'),
      textInput: { submitButtonTitle: tOutsideReact('Envoyer'), placeholder: tOutsideReact('Ton message') },
      options: { opensAppToForeground: false },
    }]).catch(() => undefined);
    const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
    const { data: jeton } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    if (!jeton) return;
    dernierJeton = jeton;
    // 15 novembre 2026 : par le serveur, pour que le téléphone passe bien au compte connecté (avant, il restait au premier compte)
    const { error } = await sb().rpc('enregistrer_appareil', { p_jeton: jeton, p_plateforme: Platform.OS });
    if (error) await sb().from('appareils').upsert({ jeton, membre, plateforme: Platform.OS, maj_le: new Date().toISOString() });
  } catch {
    // pas de notification possible (simulateur, refus) : la messagerie marche quand même
  }
}

/** À la déconnexion : ce téléphone ne reçoit plus les messages de ce compte */
export async function oublierAppareil(): Promise<void> {
  if (!dernierJeton) return;
  try { await sb().from('appareils').delete().eq('jeton', dernierJeton); } catch { /* sans gravité */ }
  dernierJeton = null;
}

const reponsesFaites = new Set<string>();
function ouvrir(r: Notifications.NotificationResponse | null) {
  const d = r?.notification.request.content.data as { type?: string; conv?: string; appel?: string } | undefined;
  // 18 novembre 2026 : réponse écrite dans la notification, envoyée sans ouvrir la conversation
  if (r?.actionIdentifier === 'repondre') {
    const texte = (r.userText ?? '').trim();
    const cle = r.notification.request.identifier;
    if (texte && d?.conv && !reponsesFaites.has(cle)) {
      reponsesFaites.add(cle);
      const conv = String(d.conv);
      void import('./api').then((api) => api.envoyer(conv, 'texte', texte.slice(0, 2000)).then(() => api.marquerLu(conv))).catch(() => undefined);
    }
    return;
  }
  // 7 décembre 2026 : demande d'ami, j'aime, commentaire, abonnement (partie Amis de YOROI)
  if (d?.type === 'yoroi_social') {
    void import('@/lib/v2/social/notifications').then((x) => x.ouvrirNotifAmis(d as never)).catch(() => undefined);
    return;
  }
  // 18 novembre 2026 : « Appel de X » ouvre l'écran d'appel s'il sonne encore, sinon la conversation
  if (d?.type === 'appel' && d.appel) {
    void import('./appels/appel').then((x) => x.ouvrirDepuisNotification(String(d.appel))).catch(() => undefined);
    if (d.conv) router.push(`/messenger/conversation/${d.conv}` as never);
  }
  else if ((d?.type === 'messenger' || d?.type === 'appel_groupe') && d.conv) router.push(`/messenger/conversation/${d.conv}` as never);
  // 6 décembre 2026 : « X a réagi à ta carte », « X a posté une carte » ouvrent le fil de l'onglet Équipe
  else if (d?.type === 'fil') router.push('/fil' as never);
  // 14 novembre 2026 : « X vient de se connecter » ouvre la messagerie
  else if (d?.type === 'messenger_connexion') router.push('/messenger' as never);
}

/** Toucher une notification de message ouvre la bonne conversation, même app fermée */
export function useOuvertureNotifMessages(): void {
  useEffect(() => {
    try { ouvrir(Notifications.getLastNotificationResponse()); } catch { /* rien */ }
    const sub = Notifications.addNotificationResponseReceivedListener(ouvrir);
    return () => sub.remove();
  }, []);
}
