/**
 * Sauvegarde : la page unique des Réglages (8 décembre 2026, retour de Houari : « une seule page, claire »).
 * Deux blocs en haut, un par endroit où vit ta sauvegarde, chacun expliqué en une phrase :
 *  1. Sur ton compte (chiffrée) : dernière sauvegarde, Sauvegarder maintenant, Restaurer, automatique.
 *  2. Sur ton téléphone ou ton cloud : dernière copie, Créer une copie, Restaurer depuis un fichier, copie automatique.
 * Code des blocs : components/yoroi/v2/sauvegarde/BlocsSauvegarde.tsx. Les dates : lib/v2/sauvegarde/datesSauvegarde.ts.
 * Dessous, le reste, inchangé : copies de sécurité avant mise à jour, Mes données, Coffre photos.
 * Les marges de l'encoche et du bas (useSafeAreaInsets) sont gérées par EspaceScreen.
 */
import React, { useCallback } from 'react';
import { Platform } from 'react-native';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useFocusEffect, useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Card, EspaceScreen } from '@/components/yoroi/v2/espace/ui';
import { ValueRow } from '@/components/yoroi/v2/espace/reglages/parts';
import { TUILE } from '@/components/yoroi/v2/reglages/kit';
import { useEspaceStatus } from '@/components/yoroi/v2/espace/reglages/useEspaceStatus';
import { BlocCompte, BlocTelephone } from '@/components/yoroi/v2/sauvegarde/BlocsSauvegarde';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';

export default function DonneesEtSauvegardes() {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const { status, reload } = useEspaceStatus();
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  const go = (href: string) => router.push(href as any);
  const nbPhotos = status.counts?.photos;

  return (
    <EspaceScreen title={traduire("Sauvegarde")} subtitle={traduire("Deux endroits pour garder tes données")} gap={14}>
      <BlocCompte />
      <BlocTelephone />
      {/* 5 décembre 2026, règle Apple 5.1.3 : la copie iCloud part sans les données d'Apple Santé (lib/v2/sauvegarde/sansSante.ts) */}
      {Platform.OS === 'ios' ? (
        <Ink size={13} weight="medium" color={c.textSecondary} style={{ paddingHorizontal: 6, lineHeight: 19 }}>
          {traduire('Tes données Apple Santé ne vont pas dans la copie iCloud : sur un nouveau téléphone, elles reviennent d’Apple Santé.')}
        </Ink>
      ) : null}
      <Card>
        <ValueRow first tint={TUILE.ardoise} sticker="coffre_ferme" icon="archive" label={traduire("Copies de sécurité automatiques")} sub={traduire("Faites avant chaque mise à jour")} onPress={() => go('/settings/copies-securite')} />
        <ValueRow tint={TUILE.indigo} sticker="donnees" icon="shield" label={traduire("Mes données")} value={traduire("Exporter, effacer")} onPress={() => go('/settings/donnees')} />
        <ValueRow tint={TUILE.or} sticker="appareil_photo" icon="camera" label={traduire("Coffre photos")} value={nbPhotos ? traduirePluriel(nbPhotos, nbPhotos > 1, "{0} photo", "{0} photos", nbPhotos) : undefined} onPress={() => go('/photos')} />
      </Card>
    </EspaceScreen>
  );
}
