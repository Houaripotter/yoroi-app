// ============================================
// STREAK AT RISK : Notification proactive
// ============================================
// Quand un user a une streak d'entraînements consécutifs,
// on le notifie le soir (20h) s'il n'a pas encore enregistré
// de séance aujourd'hui et que son streak est ≥ 3 jours.
// ============================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getTrainings } from './database';
import logger from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';
import { jourDe, jourLocalIso } from '@/lib/v2/dateLocale';
import { sourceNotif, src } from '@/lib/notificationLangue';

const LAST_CHECK_KEY = '@yoroi_streak_risk_last_check';
const LAST_SENT_KEY = '@yoroi_streak_risk_last_sent';
const ENABLED_KEY = '@yoroi_streak_risk_enabled'; // default: true

/**
 * Calcule le streak actuel (jours consécutifs avec au moins une séance).
 */
const computeCurrentStreak = (dates: string[]): number => {
  if (dates.length === 0) return 0;
  // Ensemble des jours YYYY-MM-DD avec séance
  const daysWithActivity = new Set<string>();
  for (const d of dates) {
    try {
      daysWithActivity.add(jourDe(d));
    } catch {}
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // 30 octobre 2026 : jours locaux (minuit local converti en UTC donnait la veille en France)
  const todayStr = jourLocalIso(today);
  const yesterdayStr = jourLocalIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));

  // Commencer à compter depuis aujourd'hui si séance aujourd'hui, sinon hier
  let cursor: Date;
  if (daysWithActivity.has(todayStr)) {
    cursor = new Date(today);
  } else if (daysWithActivity.has(yesterdayStr)) {
    cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  } else {
    return 0;
  }

  let streak = 0;
  while (daysWithActivity.has(jourLocalIso(cursor))) {
    streak++;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return streak;
};

/**
 * Vérifie si la streak est en danger et envoie une notif si besoin.
 * À appeler automatiquement :
 *  - au démarrage de l'app si > 20h
 *  - à chaque foreground si > 20h et < 23h
 *  - programmé quotidiennement à 20h via notification planifiée
 */
let verificationEnCours = false;

export async function checkAndNotifyStreakAtRisk(): Promise<void> {
  // 7 décembre 2026 : démarrage et retour dans l'app au même moment envoyaient deux fois la notification
  if (verificationEnCours) return;
  verificationEnCours = true;
  try {
    await verifier();
  } finally {
    verificationEnCours = false;
  }
}

async function verifier(): Promise<void> {
  try {
    // 1. Vérifier que la feature est activée
    const enabled = await AsyncStorage.getItem(ENABLED_KEY);
    if (enabled === 'false') return;

    // 2. N'envoyer qu'une fois par jour max
    const todayStr = jourLocalIso();
    const lastSent = await AsyncStorage.getItem(LAST_SENT_KEY);
    if (lastSent === todayStr) return;

    // 3. Créneau horaire : entre 19h et 22h
    const hour = new Date().getHours();
    if (hour < 19 || hour >= 22) return;

    // 4. Charger les trainings + calculer le streak
    const trainings = await getTrainings(1000).catch(() => []);
    const streak = computeCurrentStreak(trainings.map(t => t.date));

    // Streak < 3 → pas digne d'une notif
    if (streak < 3) return;

    // 5. Vérifier si l'utilisateur a déjà fait une séance aujourd'hui
    const daysWithActivity = new Set<string>();
    for (const t of trainings) {
      try {
        daysWithActivity.add(jourDe(t.date));
      } catch {}
    }
    if (daysWithActivity.has(todayStr)) {
      // Le user a déjà fait une séance → streak pas en danger
      return;
    }

    // 6. Streak ≥ 3 + pas de séance aujourd'hui → notifier
    const messages = streak >= 20
      ? {
          title: traduire("Ta série de {0} jours t’attend", streak),
          body: traduire(`Pas encore de séance notée aujourd’hui. Quinze minutes suffisent pour la garder.`),
          // de quoi réafficher l'historique dans une autre langue
          src: sourceNotif(src("Ta série de {0} jours t’attend", streak)),
        }
      : streak >= 10
      ? {
          title: traduire("{0} jours d’affilée", streak),
          body: traduire(`Il te reste deux heures pour noter ta séance du jour.`),
          src: sourceNotif(src("{0} jours d’affilée", streak)),
        }
      : {
          title: traduire("{0} jours d’affilée", streak),
          body: traduire(`Ta séance du jour prolonge ta série. Tu as encore le temps.`),
          src: sourceNotif(src("{0} jours d’affilée", streak)),
        };

    // Pas de demande d'autorisation surprise : on n'envoie que si déjà autorisé
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    // 7 décembre 2026 : « Protège ta série » est programmé chaque jour : il prévient déjà, pas une deuxième fois
    const prevu = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
    if (prevu.some((n) => (n.content?.data as Record<string, unknown> | undefined)?.type === 'streak')) return;
    await AsyncStorage.setItem(LAST_SENT_KEY, todayStr);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: messages.title,
        body: messages.body,
        sound: 'default',
        categoryIdentifier: 'yoroi.streak.risk',
        data: { type: 'streak_at_risk', streak, ...messages.src },
      },
      trigger: null, // envoi immédiat
    });

    await AsyncStorage.setItem(LAST_SENT_KEY, todayStr);
    await AsyncStorage.setItem(LAST_CHECK_KEY, new Date().toISOString());

    logger.info(`[StreakAtRisk] Notif envoyée : streak ${streak} jours`);
  } catch (e) {
    logger.warn('[StreakAtRisk] erreur vérification:', e);
  }
}

/**
 * Active ou désactive les notifications de streak en danger.
 * Utilisé par le toggle dans les Réglages.
 */
export async function setStreakRiskEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(ENABLED_KEY, enabled ? 'true' : 'false');
}

export async function isStreakRiskEnabled(): Promise<boolean> {
  const v = await AsyncStorage.getItem(ENABLED_KEY);
  return v !== 'false'; // activé par défaut
}
