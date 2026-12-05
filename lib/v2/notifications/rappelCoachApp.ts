/**
 * Rappel de séance du coach (5 décembre 2026) : lecture et programmation. Logique pure dans ./rappelCoach.ts.
 * Appelé par notificationService à la fin de chaque reprogrammation des rappels de séance (lancement, retour dans
 * l'app, après chaque séance, réglage changé) : un seul rappel programmé à la fois, identifiant fixe.
 * Aucun doublon : le jour où le coach rappelle, le rappel d'entraînement classique de ce jour là est retiré.
 * Ne demande jamais l'autorisation et ne jette jamais.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { logger } from '@/lib/security/logger';
import { getTrainings } from '@/lib/database';
import { traduire } from '@/lib/i18n/tr';
import { uniteDepuisReglage } from '@/lib/v2/unitePoids';
import { chargerProgrammeActif } from '@/lib/v2/programmes/suivi';
import { programmeParId } from '@/lib/v2/programmes/catalogue';
import { joursPrevus, nomSeance } from '@/lib/v2/programmes/prochainesSeances';
import { estExoCardio } from '@/lib/v2/programmes/briques';
import { dureeEstimee } from '@/lib/v2/programmes/express';
import type { JourProgramme } from '@/lib/v2/programmes/types';
import { conseilProchaineSeance } from '@/lib/v2/coach/coachPartout';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { contenuNotificationSur } from './contenuSur';
import { ID_RAPPEL_COACH, TYPE_RAPPEL_COACH, decisionRappelCoach, isoLocal, texteRappelCoach } from './rappelCoach';

/** Le jour (AAAA-MM-JJ local) où une notification programmée doit sonner, si on sait le lire */
function jourDuDeclencheur(n: Notifications.NotificationRequest): string | null {
  const t = n.trigger as unknown as { value?: unknown; date?: unknown; timestamp?: unknown } | null;
  const v = t?.value ?? t?.date ?? t?.timestamp;
  const ms = typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : v instanceof Date ? v.getTime() : NaN;
  return Number.isFinite(ms) ? isoLocal(new Date(ms)) : null;
}

export async function planifierRappelCoach(reglages: { enabled?: boolean; rappelCoach?: { enabled?: boolean } }): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(ID_RAPPEL_COACH).catch(() => undefined);
    if (!reglages.rappelCoach?.enabled || reglages.enabled === false) return;
    const { status } = await Notifications.getPermissionsAsync();
    const actif = await chargerProgrammeActif().catch(() => null);
    const p = actif ? programmeParId(actif.id) : undefined;
    if (!actif || !p) return;
    const now = new Date();
    const trainings = (await getTrainings(120).catch(() => [])) ?? [];
    const jours = joursPrevus(actif, p, 2, now, trainings, 0);
    const d = decisionRappelCoach({ actif: true, notificationsYoroi: true, autorise: status === 'granted', jours, seances: trainings, now });
    if (!d.envoyer) return;
    const jour = d.jour.jour as JourProgramme;
    const exos = (jour.exos ?? []).filter((e) => !(e as { fin?: true }).fin && !estExoCardio(e));
    const reglage = await AsyncStorage.getItem('@yoroi_settings').catch(() => null);
    let unite = uniteDepuisReglage(null);
    try {
      unite = uniteDepuisReglage(reglage ? JSON.parse(reglage)?.weight_unit : null);
    } catch {
      // kilos par défaut
    }
    const conseil = conseilProchaineSeance(exos, trainings as unknown as Parameters<typeof conseilProchaineSeance>[1], { unite });
    const minutes = exos.length ? dureeEstimee(exos) : p.dureeMin;
    const texte = texteRappelCoach({ nom: sansTiret(nomSeance(jour, traduire)), minutes, conseil, nomExo: (n) => sansTiret(traduire(nomFr(n))), unite });

    // un seul rappel de séance ce jour là : le rappel classique du même jour laisse sa place au coach
    const jourRappel = isoLocal(d.quand);
    const prevues = await Notifications.getAllScheduledNotificationsAsync().catch(() => [] as Notifications.NotificationRequest[]);
    await Promise.all(
      prevues
        .filter((n) => ['training', 'programme_du_jour'].includes(String((n.content?.data as { type?: unknown } | undefined)?.type ?? '')) && jourDuDeclencheur(n) === jourRappel)
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => undefined)),
    );

    await Notifications.scheduleNotificationAsync({
      identifier: ID_RAPPEL_COACH,
      content: contenuNotificationSur({ title: texte.title, body: texte.body, sound: true, data: { type: TYPE_RAPPEL_COACH, screen: 'programmes' } }, Platform.OS),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d.quand } as Notifications.DateTriggerInput,
    });
  } catch (e) {
    logger.warn('[Rappel coach] non programmé', e);
  }
}
