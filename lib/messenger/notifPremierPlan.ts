/**
 * lib/messenger/notifPremierPlan.ts : que faire d'une notification reçue quand YOROI est ouverte
 *
 * 16 novembre 2026 (relecture indépendante) : avec l'app ouverte, un message de la
 * messagerie arrivait trois fois (bannière du système, petite fenêtre, son de l'app).
 * Les notifications de la messagerie ne s'affichent donc plus au premier plan :
 * la petite fenêtre de l'app fait déjà le travail, et respecte le mode ACR.
 * Les autres notifications de YOROI (rappels, oxygène) s'affichent comme avant.
 */
import type * as Notifications from 'expo-notifications';

export async function gererNotificationPremierPlan(n: Notifications.Notification): Promise<Notifications.NotificationBehavior> {
  const type = (n.request.content.data as { type?: unknown } | undefined)?.type;
  const messagerie = typeof type === 'string' && type.startsWith('messenger');
  return {
    shouldShowAlert: !messagerie,
    shouldPlaySound: !messagerie,
    shouldSetBadge: false,
    shouldShowBanner: !messagerie,
    shouldShowList: !messagerie,
  };
}
