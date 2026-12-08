/**
 * 7 décembre 2026 : les pastilles de la partie Amis : notifications non lues et demandes d'amis reçues.
 * Relu au montage, quand une notification Amis arrive app ouverte, et sur les événements des amis et des notifications.
 */
import { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { lireDemandes } from './amis';
import { NOTIFS_AMIS_CHANGED_EVENT, nombreNonLues } from './notifications';
import { CLASSEMENTS_CHANGED_EVENT } from './supabase';

export function useNotifsAmis(actif: boolean): { nonLues: number; demandesRecues: number; relire: () => void } {
  const [nonLues, setNonLues] = useState(0);
  const [demandesRecues, setDemandesRecues] = useState(0);

  const relire = useCallback(() => {
    if (!actif) return;
    nombreNonLues().then(setNonLues).catch(() => undefined);
    lireDemandes().then((d) => setDemandesRecues(d.filter((x) => x.sens === 'recue').length)).catch(() => undefined);
  }, [actif]);

  useEffect(() => {
    // 8 décembre 2026 : après « Se déconnecter », les pastilles repartent à zéro
    if (!actif) {
      setNonLues(0);
      setDemandesRecues(0);
      return;
    }
    relire();
    const a = DeviceEventEmitter.addListener(NOTIFS_AMIS_CHANGED_EVENT, relire);
    const b = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, relire);
    let c: { remove: () => void } | null = null;
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      c = Notifications.addNotificationReceivedListener((n) => {
        const d = n.request.content.data as { type?: string } | undefined;
        if (d?.type === 'yoroi_social') relire();
      });
    }
    return () => { a.remove(); b.remove(); c?.remove(); };
  }, [actif, relire]);

  return { nonLues, demandesRecues, relire };
}
