/**
 * Réglages, Confidentialité (7 décembre 2026, Houari, d'après Hevy) : visible au premier niveau des Réglages.
 * Avant, l'interrupteur de la mesure n'était que dans Mes données (app/privacy-data.tsx) : il y reste, c'est le même
 * composant (components/yoroi/v2/reglages/MesureConfidentialite.tsx) et le même réglage, rien n'est dupliqué.
 * La valeur par défaut de la mesure n'est pas touchée ici : c'est une décision de Houari.
 */
import React from 'react';
import { router } from 'expo-router';
import { Card, EspaceScreen } from '@/components/yoroi/v2/espace/ui';
import { ValueRow } from '@/components/yoroi/v2/espace/reglages/parts';
import { TUILE } from '@/components/yoroi/v2/reglages/kit';
import { CacherParcours } from '@/components/yoroi/v2/reglages/CacherParcours';
import { MesureConfidentialite } from '@/components/yoroi/v2/reglages/MesureConfidentialite';
import { traduire } from '@/lib/i18n/tr';

export default function ReglagesConfidentialite() {
  const go = (href: string) => router.push(href as never);
  return (
    <EspaceScreen title={traduire('Confidentialité')} subtitle={traduire('Ce qui quitte ton téléphone, et ce qui n’en sort jamais.')} gap={14}>
      <CacherParcours />
      <MesureConfidentialite />
      <Card>
        <ValueRow first tint={TUILE.ardoise} icon="shield" sticker="donnees" label={traduire('Mes données')} sub={traduire('Ce qui est gardé, et l’exporter')} onPress={() => go('/privacy-data')} />
        <ValueRow tint={TUILE.ardoise} icon="doc" sticker="conditions" label={traduire('Conditions et confidentialité')} onPress={() => go('/settings/legal')} />
      </Card>
    </EspaceScreen>
  );
}
