// ============================================
// YOROI - SERVICE HISTORIQUE DES NOTIFICATIONS
// ============================================
// Stocke, recupere et gere l'historique des notifications
// ============================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import logger from '@/lib/security/logger';
import type { Lang } from '@/lib/i18n/tr';
import { preparerEntree, type SourceTexte } from '@/lib/notificationLangue';

// ============================================
// TYPES
// ============================================

export interface NotificationHistoryItem {
  id: string;
  type: string; // training, hydration, streak, briefing, etc.
  title: string;
  body: string;
  timestamp: number; // Date.now()
  read: boolean;
  data?: Record<string, any>;
  /** Langue du titre et du texte au moment de la réception (absente sur les anciennes entrées). */
  lang?: Lang;
  /**
   * De quoi retraduire le titre et le texte dans la langue actuelle (facultatif) :
   * phrase française, valeurs {0}, pluriel. Voir lib/notificationLangue.ts.
   * Le titre et le texte ci-dessus restent la solution de secours.
   */
  src?: { titre?: SourceTexte; texte?: SourceTexte };
}

// ============================================
// CONSTANTES
// ============================================

const STORAGE_KEY = '@yoroi_notification_history';
const MAX_NOTIFICATIONS = 100;

// ============================================
// SERVICE
// ============================================

/**
 * Sauvegarde une notification dans l'historique.
 * data.__i18n (voir sourceNotif() dans lib/notificationLangue.ts) permet de la réafficher plus tard
 * dans une autre langue ; il est rangé dans src et retiré de data.
 */
/**
 * 7 décembre 2026 (Houari : « les notifications sont en double des fois ») : la même notification arrivait jusqu'à
 * trois fois dans la cloche (reçue app ouverte, touchée, puis relue au retour dans l'app). Maintenant : une entrée
 * par notification (son identifiant, __nativeId), et la même phrase dans la même minute n'est pas recopiée.
 * Les enregistrements passent l'un après l'autre (deux à la fois se marchaient dessus).
 */
const MEME_PHRASE_MS = 90_000;
let fileCloche: Promise<void> = Promise.resolve();

export function estDoublon(existantes: readonly Pick<NotificationHistoryItem, 'title' | 'body' | 'type' | 'timestamp' | 'data'>[], n: { title: string; body: string; type: string; data?: Record<string, any> }, maintenant = Date.now()): boolean {
  const natif = n.data?.__nativeId;
  if (natif && existantes.some((e) => (e.data as any)?.__nativeId === natif)) return true;
  return existantes.some((e) => e.title === n.title && e.body === n.body && e.type === n.type && Math.abs(maintenant - e.timestamp) < MEME_PHRASE_MS);
}

export function saveNotification(
  title: string,
  body: string,
  type: string = 'general',
  data?: Record<string, any>,
): Promise<void> {
  const tache = fileCloche.then(() => enregistrer(title, body, type, data));
  fileCloche = tache.catch(() => undefined);
  return tache;
}

async function enregistrer(title: string, body: string, type: string, data?: Record<string, any>): Promise<void> {
  try {
    const notifications = await getNotifications();
    if (estDoublon(notifications, { title, body, type, data })) return;
    const langue = preparerEntree(title, body, data);

    const item: NotificationHistoryItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      type,
      title,
      body,
      timestamp: Date.now(),
      read: false,
      data: langue.data,
      lang: langue.lang,
      ...(langue.src ? { src: langue.src } : {}),
    };

    notifications.unshift(item);

    // Purge si > MAX_NOTIFICATIONS
    if (notifications.length > MAX_NOTIFICATIONS) {
      notifications.length = MAX_NOTIFICATIONS;
    }

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  } catch (error) {
    logger.error('[NotificationHistory] Erreur sauvegarde:', error);
  }
}

/**
 * Retourne toutes les notifications triees par date desc
 */
export async function getNotifications(): Promise<NotificationHistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as NotificationHistoryItem[];
    return parsed.sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    logger.error('[NotificationHistory] Erreur lecture:', error);
    return [];
  }
}

/**
 * Marque une notification comme lue
 */
export async function markAsRead(id: string): Promise<void> {
  try {
    const notifications = await getNotifications();
    const index = notifications.findIndex(n => n.id === id);
    if (index !== -1) {
      notifications[index].read = true;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
    }
  } catch (error) {
    logger.error('[NotificationHistory] Erreur markAsRead:', error);
  }
}

/**
 * Marque toutes les notifications comme lues
 */
export async function markAllAsRead(): Promise<void> {
  try {
    const notifications = await getNotifications();
    for (const n of notifications) {
      n.read = true;
    }
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  } catch (error) {
    logger.error('[NotificationHistory] Erreur markAllAsRead:', error);
  }
}

/**
 * Supprime une notification
 */
export async function deleteNotification(id: string): Promise<void> {
  try {
    const notifications = await getNotifications();
    const filtered = notifications.filter(n => n.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    logger.error('[NotificationHistory] Erreur deleteNotification:', error);
  }
}

/**
 * Supprime tout l'historique
 */
export async function clearAll(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    logger.error('[NotificationHistory] Erreur clearAll:', error);
  }
}

/**
 * Retourne le nombre de notifications non lues
 */
export async function getUnreadCount(): Promise<number> {
  try {
    const notifications = await getNotifications();
    return notifications.filter(n => !n.read).length;
  } catch (error) {
    logger.error('[NotificationHistory] Erreur getUnreadCount:', error);
    return 0;
  }
}
