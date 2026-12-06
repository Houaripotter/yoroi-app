/**
 * lib/messenger/rappelInvite.ts : le rappel « Invite ton binôme » (20 novembre 2026, Houari)
 *
 * Les nouveaux arrivent sur une liste vide et ne reviennent pas. Une seule fois,
 * un jour après leur première visite, une notification locale leur propose
 * d'inviter un collègue. Elle est annulée dès qu'ils ont un vrai contact.
 * Rien ne part sur le serveur.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { tOutsideReact } from '@/utils/i18n';

const ID = 'inro_rappel_binome';
const CLE_FAIT = 'inro_rappel_binome_programme';
const UN_JOUR_S = 24 * 60 * 60;

/** À appeler quand la liste s'affiche : programme le rappel une seule fois, ou l'annule si on a déjà un collègue */
export async function suivreRappelInvite(aUnCollegue: boolean): Promise<void> {
  try {
    if (aUnCollegue) {
      await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
      await AsyncStorage.setItem(CLE_FAIT, '1');
      return;
    }
    if (await AsyncStorage.getItem(CLE_FAIT)) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: {
        title: tOutsideReact('Invite ton binôme'),
        body: tOutsideReact("Yoroi Chat, c'est mieux à plusieurs. Envoie-lui l'app et ton code en un geste."),
        data: { type: 'messenger_connexion' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: UN_JOUR_S, repeats: false },
    });
    await AsyncStorage.setItem(CLE_FAIT, '1');
  } catch {
    // pas de rappel cette fois, rien de grave
  }
}
