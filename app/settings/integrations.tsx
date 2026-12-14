/**
 * Apps et appareils connectés (12 décembre 2026, comme Hevy 3.5.0 : « toutes les intégrations au même endroit »).
 * Une seule page dans les Réglages pour tout ce qui relie YOROI à autre chose : Apple Santé ou Health Connect,
 * la montre, la balance, les imports depuis une autre app, la copie iCloud Drive ou Google Drive, tes appareils
 * synchronisés, ton compte Amis et INRO. Chaque ligne : son sticker, son nom, son état (Connecté ou Non connecté)
 * et l'écran qui existait déjà. Les écrans eux mêmes ne changent pas.
 * Les états : lib/v2/reglages/integrations.ts (pur, testé). Lus au montage, relus quand une donnée change ou quand
 * l'app revient au premier plan (après les Réglages du téléphone), jamais à chaque retour sur la page.
 * Les marges de l'encoche et du bas (useSafeAreaInsets) sont gérées par EspaceScreen.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, DeviceEventEmitter, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Card, EspaceScreen } from '@/components/yoroi/v2/espace/ui';
import { ValueRow } from '@/components/yoroi/v2/espace/reglages/parts';
import { Groupe, TUILE } from '@/components/yoroi/v2/reglages/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { compterConnectees, etatIntegration } from '@/lib/v2/reglages/integrations';
import type { EtatIntegration, IdIntegration, LecturesIntegrations } from '@/lib/v2/reglages/integrations';
import { PROTECTION_CHANGED_EVENT, lireProtection, nomDuCloud } from '@/lib/v2/sauvegarde/copieAuto';
import { isPeerSyncAvailable, onSyncStatusChange } from '@/lib/peerSyncService';
import { aTraduire } from '@/lib/i18n/marqueur';

const IOS = Platform.OS === 'ios';
const IDS: IdIntegration[] = IOS
  ? ['sante', 'montre', 'balance', 'reprise', 'fichiers', 'cloud', 'synchro', 'amis', 'inro']
  : ['sante', 'balance', 'reprise', 'fichiers', 'cloud', 'synchro', 'amis', 'inro'];

/** Les lectures, chacune de son côté : une qui échoue n'empêche pas les autres */
async function lire(maj: (l: Partial<LecturesIntegrations>) => void): Promise<void> {
  const une = async (f: () => Promise<Partial<LecturesIntegrations>>) => {
    try {
      maj(await f());
    } catch (e) {
      logger.warn('[integrations] lecture', e);
    }
  };
  await Promise.all([
    une(async () => ({ santeMode: (await (await import('@/lib/v2/sante/data')).getSanteSource())?.mode ?? null })),
    IOS ? une(async () => ({ montre: await (await import('@/lib/v2/montre/pont')).etatMontre() })) : Promise.resolve(),
    une(async () => ({ repriseFaite: !!(await (await import('@/lib/v2/import/enregistrerReprise')).routineHevyExistante()) })),
    une(async () => {
      const p = await lireProtection();
      return { cloud: { dossier: p.connecte, succesICloud: p.succesICloud ?? 0 } };
    }),
    une(async () => {
      const compte = await (await import('@/lib/v2/social/supabase')).sessionOuverte();
      if (!compte) return { compte, inro: false };
      const inro = !!(await (await import('@/lib/v2/social/photoProfil')).lireProfilInro());
      return { compte, inro };
    }),
  ]);
}

export default function Integrations() {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [l, setL] = useState<LecturesIntegrations>({});
  const go = (href: string) => router.push(href as never);

  const relire = useCallback(() => {
    void lire((x) => setL((avant) => ({ ...avant, ...x })));
  }, []);

  useEffect(() => {
    relire();
    const evts = ['YOROI_DATA_CHANGED', 'YOROI_PROFILE_CHANGED', 'YOROI_PROGRAMME_CHANGED', PROTECTION_CHANGED_EVENT].map((n) => DeviceEventEmitter.addListener(n, relire));
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') relire(); });
    // les appareils synchronisés arrivent par le service de synchro (jamais démarré d'ici)
    const finSynchro = isPeerSyncAvailable()
      ? onSyncStatusChange((s) => setL((avant) => ({ ...avant, synchroNb: Math.max(s.paires?.length ?? 0, s.connectedPeers.length) })))
      : (setL((avant) => ({ ...avant, synchroNb: 0 })), undefined);
    return () => {
      evts.forEach((e) => e.remove());
      app.remove();
      finSynchro?.();
    };
  }, [relire]);

  /** Le texte et la couleur de l'état, à droite de la ligne */
  const etat = (id: IdIntegration, autre?: string): { value?: string; valueColor?: string } => {
    const e: EtatIntegration = etatIntegration(id, l);
    if (e === 'connecte') return { value: traduire('Connecté'), valueColor: c.successText };
    if (e === 'non_connecte') return { value: traduire('Non connecté'), valueColor: c.textMuted };
    return autre ? { value: autre, valueColor: c.textSecondary } : {};
  };

  const { connectees, total } = compterConnectees(IDS, l);
  const sousTitre = traduirePluriel(connectees, connectees > 1, aTraduire('{0} connectée sur {1}'), aTraduire('{0} connectées sur {1}'), connectees, total);
  const cloud = nomDuCloud();

  return (
    <EspaceScreen title={traduire('Apps et appareils connectés')} subtitle={sousTitre} gap={14}>
      <Groupe title={traduire('Santé et appareils')} />
      <Card>
        <ValueRow first tint={TUILE.mousse} sticker="sante_appareils" icon="heart" label={IOS ? traduire('Apple Santé') : traduire('Health Connect')} sub={traduire('Poids, pas, cœur, sommeil et séances')} {...etat('sante')} onPress={() => go('/health-connect')} />
        {IOS ? (
          <ValueRow tint={TUILE.indigo} sticker="chrono" icon="watch" label={traduire('Apple Watch')} sub={traduire('Tes séances lancées au poignet')} {...etat('montre')} onPress={() => go('/sante/montre')} />
        ) : null}
        <ValueRow tint={TUILE.bleu} sticker="balance" icon="scale" label={traduire('Balance connectée')} sub={traduire('Xiaomi en Bluetooth, ou une photo de ta balance')} {...etat('balance', traduire('Bluetooth'))} onPress={() => go('/balance-xiaomi')} />
        <ValueRow tint={TUILE.ardoise} sticker="telephone" icon="watch" label={traduire('Autres montres et balances')} sub={traduire('Garmin, Fitbit, Withings... ce qu’elles envoient à YOROI')} onPress={() => go('/sante/montre')} />
      </Card>

      <Groupe title={traduire('Depuis une autre app')} />
      <Card>
        <ValueRow first tint={TUILE.indigo} sticker="musculation" icon="dumbbell" label={traduire('Hevy, Strong et les autres')} sub={traduire('Tes séances, ta routine et tes exercices, tout reprendre')} {...etat('reprise', traduire('Importer'))} onPress={() => go('/reprise-hevy')} />
        <ValueRow tint={TUILE.mousse} sticker="course" icon="upload" label={traduire('Strava, Garmin (GPX, TCX)')} sub={traduire('Un fichier de parcours, course ou vélo')} onPress={() => go('/import-workouts')} />
        <ValueRow tint={TUILE.ardoise} sticker="carnet_papier" icon="doc" label={traduire('Tes notes')} sub={traduire('Tes séances écrites dans tes notes ou un message')} onPress={() => go('/importer-carnet')} />
      </Card>

      <Groupe title={traduire('Sauvegarde et synchro')} />
      <Card>
        <ValueRow first tint={TUILE.bleu} sticker="sauvegarde" icon="save" label={cloud} sub={traduire('Une copie automatique de tes données chaque jour')} {...etat('cloud')} onPress={() => go('/settings/sauvegardes')} />
        <ValueRow tint={TUILE.bleu} sticker="trois_apps" icon="sync" label={traduire('Tes appareils')} sub={traduire('iPhone, iPad et Mac synchronisés, sans internet')} {...etat('synchro')} onPress={() => go('/sync-devices')} />
      </Card>

      <Groupe title={traduire('Comptes')} />
      <Card>
        <ValueRow first tint={TUILE.indigo} sticker="groupe" icon="share" label={traduire('Compte Amis')} sub={traduire('Ton pseudo, tes amis, le fil et les classements')} {...etat('amis')} onPress={() => go('/classements')} />
        <ValueRow tint={TUILE.or} sticker="partager" icon="share" label="INRO" sub={traduire('Partage ta séance dans INRO à la fin de chaque séance')} {...etat('inro')} onPress={() => go(l.compte ? '/(tabs)/amis' : '/classements')} />
      </Card>

      <Ink size={12.5} weight="medium" color={c.textMuted} style={{ textAlign: 'center', paddingHorizontal: 18, lineHeight: 18 }}>
        {traduire('Rien ne part ailleurs sans ton accord : chaque lien se coupe depuis son écran.')}
      </Ink>
    </EspaceScreen>
  );
}
