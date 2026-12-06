/**
 * Donnees et sauvegardes (13 octobre, soir) : le groupe Tes donnees de la page Reglages, sorti pour la raccourcir.
 * Memes lignes qu'avant : Sauvegarde (avec le bouton Sauvegarder), Copies de securite automatiques,
 * Mes donnees (exporter, effacer), Coffre photos. Le bouton Sauvegarder reste aussi sur la page Reglages.
 * Les marges de l'encoche et du bas (useSafeAreaInsets) sont gerees par EspaceScreen.
 * 7 novembre 2026 : en haut, la ligne d'etat de la sauvegarde automatique (components/yoroi/v2/reglages/LigneSauvegarde.tsx),
 * puis « Retrouver une sauvegarde » (app/settings/retrouver.tsx), le chemin principal pour remettre une copie.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Platform } from 'react-native';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useFocusEffect, useRouter } from 'expo-router';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Card, EspaceScreen } from '@/components/yoroi/v2/espace/ui';
import { MiniAction, ValueRow } from '@/components/yoroi/v2/espace/reglages/parts';
import { TUILE } from '@/components/yoroi/v2/reglages/kit';
import { LigneSauvegarde } from '@/components/yoroi/v2/reglages/LigneSauvegarde';
import { backupAgeDays, backupWhen, useEspaceStatus } from '@/components/yoroi/v2/espace/reglages/useEspaceStatus';
import { useCustomPopup } from '@/components/CustomPopup';
import { exportDataToJSON } from '@/lib/exportService';
import { logger } from '@/lib/security/logger';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { lireEtatLocal, SAUVEGARDE_EN_LIGNE_CHANGED_EVENT } from '@/lib/v2/sauvegarde/enLigne';
import { lireInterrupteurSauvegarde } from '@/lib/v2/social/supabase';

export default function DonneesEtSauvegardes() {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const { showPopup, PopupComponent } = useCustomPopup();
  const { status, reload } = useEspaceStatus();
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  // 5 décembre 2026 : la sauvegarde en ligne chiffrée, facultative (app/settings/sauvegarde-en-ligne.tsx)
  const [enLigne, setEnLigne] = useState<{ actif: boolean; derniere: string | null } | null>(null);
  useEffect(() => {
    const lire = () => {
      Promise.all([lireInterrupteurSauvegarde(), lireEtatLocal()])
        .then(([actif, e]) => setEnLigne({ actif, derniere: e.derniere }))
        .catch(() => setEnLigne({ actif: false, derniere: null }));
    };
    lire();
    const sub = DeviceEventEmitter.addListener(SAUVEGARDE_EN_LIGNE_CHANGED_EVENT, lire);
    return () => sub.remove();
  }, []);

  const backupNow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await exportDataToJSON();
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
      reload();
    } catch (e) {
      logger.error('[Reglages] sauvegarde', e);
      showPopup(traduire('Oups'), traduire('La sauvegarde n’a pas abouti. Réessaie.'));
    } finally {
      setBusy(false);
    }
  };

  const go = (href: string) => router.push(href as any);
  const age = backupAgeDays(status.lastBackup);
  const backupLate = status.lastBackup !== undefined && (age === null || age >= 14);
  const backupSub = status.lastBackup === undefined ? traduire('Une copie de tes données') : status.lastBackup ? traduire("Dans ton cloud : {0}", backupWhen(status.lastBackup)) : traduire('Aucune copie dans ton cloud');
  const nbPhotos = status.counts?.photos;
  const enLigneSub = !enLigne?.actif
    ? traduire('Facultative, en plus de ta sauvegarde locale')
    : enLigne.derniere
      ? traduire('Dernière : {0}', backupWhen(new Date(enLigne.derniere)))
      : traduire('Activée, pas encore de sauvegarde');

  return (
    <EspaceScreen title={traduire("Données et sauvegardes")} subtitle={traduire("Pas de compte : tout reste sur ton téléphone")} gap={14}>
      {/* 7 novembre 2026 : l'etat de la sauvegarde automatique (iCloud, ou dossier relie sur Android), en une ligne */}
      <LigneSauvegarde />
      {/* 5 décembre 2026, règle Apple 5.1.3 : la copie iCloud part sans les données d'Apple Santé (lib/v2/sauvegarde/sansSante.ts) */}
      {Platform.OS === 'ios' ? (
        <Ink size={13} weight="medium" color={c.textSecondary} style={{ paddingHorizontal: 6, lineHeight: 19 }}>
          {traduire('Tes données Apple Santé ne vont pas dans la copie iCloud : sur un nouveau téléphone, elles reviennent d’Apple Santé.')}
        </Ink>
      ) : null}
      {/* 7 novembre 2026 : remettre une copie sans fouiller les dossiers (la liste de tes sauvegardes, dans l'app) */}
      <Card>
        <ValueRow first tint={TUILE.indigo} sticker="coffre_ouvert" icon="archive" label={traduire("Retrouver une sauvegarde")} sub={traduire("Tes copies, sans chercher de fichier")} onPress={() => go('/settings/retrouver')} />
      </Card>
      <Card>
        <ValueRow first tint={TUILE.mousse} sticker="sauvegarde" icon="save" label={traduire("Sauvegarde")} sub={backupSub} valueColor={backupLate ? c.accent : undefined} onPress={() => go('/backup-history')} action={<MiniAction label={traduire("Sauvegarder")} onPress={backupNow} busy={busy} />} />
        {/* les copies faites seules avant chaque mise a jour, a voir, partager et remettre */}
        <ValueRow tint={TUILE.ardoise} sticker="coffre_ferme" icon="archive" label={traduire("Copies de sécurité automatiques")} sub={traduire("Faites avant chaque mise à jour")} onPress={() => go('/settings/copies-securite')} />
        <ValueRow tint={TUILE.indigo} sticker="donnees" icon="shield" label={traduire("Mes données")} value={traduire("Exporter, effacer")} onPress={() => go('/settings/donnees')} />
        <ValueRow tint={TUILE.or} sticker="appareil_photo" icon="camera" label={traduire("Coffre photos")} value={nbPhotos ? traduirePluriel(nbPhotos, nbPhotos > 1, "{0} photo", "{0} photos", nbPhotos) : undefined} onPress={() => go('/photos')} />
      </Card>
      {/* 5 décembre 2026 : en plus de la sauvegarde locale, jamais à sa place */}
      <Card>
        <ValueRow first tint={TUILE.indigo} sticker="cadenas" icon="shield" label={traduire("Sauvegarde en ligne chiffrée")} sub={enLigneSub} onPress={() => go('/settings/sauvegarde-en-ligne')} />
      </Card>
      <PopupComponent />
    </EspaceScreen>
  );
}
