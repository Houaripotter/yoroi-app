/**
 * Reglages, Confidentialite : interrupteur de la mesure d'audience et des rapports de plantage, et compteur local
 * des evenements notes (13 octobre 2026). Le compteur ne quitte jamais le telephone.
 * 8 decembre 2026 (RGPD, accord de Houari) : deux interrupteurs. Les statistiques d'usage sont coupees tant que
 * la personne n'a pas dit oui (demande a l'accueil, components/yoroi/v2/accueil/DemandeMesure.tsx) ; les rapports
 * de plantage, sans donnee personnelle, restent allumes par defaut. Chacun se change a tout moment.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BadgeNouveauLie, utiliserBadge } from '@/components/yoroi/v2/BadgeNouveau';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Card, SectionTitle, ToggleRow } from '@/components/yoroi/v2/espace/ui';
import { consentementActif, lireCompteurLocal, mesureDisponible, plantagesActifs, setConsentement, setPlantages } from '@/utils/telemetry';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';

export function MesureConfidentialite() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [actif, setActif] = useState(consentementActif());
  const [plantages, setPlantagesR] = useState(plantagesActifs());
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    lireCompteurLocal().then((x) => setTotal(x.total)).catch(() => setTotal(0));
  }, []);

  const changer = (v: boolean) => {
    utiliserBadge('stats_usage');
    setActif(v);
    void setConsentement(v);
  };
  const changerPlantages = (v: boolean) => {
    setPlantagesR(v);
    void setPlantages(v);
  };

  return (
    <>
      <SectionTitle title={traduire("Mesure de l’app")} sub={traduire("Pour savoir ce qui sert et corriger les bugs")} />
      <Card style={{ padding: 16, gap: 10 }}>
        <View style={{ alignItems: 'flex-start' }}><BadgeNouveauLie endroit="stats_usage" /></View>
        <ToggleRow first icon="eye" label={traduire("Statistiques d’usage")} sub={actif ? traduire('Activé') : traduire('Coupé')} value={actif} onChange={changer} />
        <ToggleRow icon="shield" label={traduire("Rapports de plantage")} sub={plantages ? traduire('Activé') : traduire('Coupé')} value={plantages} onChange={changerPlantages} />
        <Ink size={13} color={c.textSecondary}>
          {traduire("Ce qui part : des faits, sans valeur. Par exemple « une pesée a été saisie » ou « l’écran Progrès a été ouvert ».")}</Ink>
        <Ink size={13} color={c.textSecondary}>
          {traduire("Et, si tu les as donnés à l’accueil : ton genre et ta tranche d’âge. Jamais ton âge exact ni ta date de naissance.")}</Ink>
        <Ink size={13} color={c.textSecondary}>
          {traduire("Ce qui ne part jamais : ton poids, tes mensurations, tes calories, ta fréquence cardiaque, tes séances en détail, tes données Apple Santé ou Health Connect, tes photos, ce que tu écris.")}</Ink>
        <Ink size={13} color={c.textSecondary}>
          {traduire("Seule exception : les noms d’exercices que tu crées, ou que tu cherches sans résultat, nous sont envoyés de façon anonyme pour compléter la bibliothèque. Jamais tes photos, jamais ton compte.")}</Ink>
        <Ink size={13} color={c.textSecondary}>
          {traduire("Les statistiques d’usage ne partent qu’avec ton accord. Les rapports de plantage disent seulement où l’app a planté, sans rien sur toi.")}</Ink>
        <Ink size={13} color={c.textSecondary}>
          {traduire("Chaque interrupteur agit tout de suite.")}</Ink>
        <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: 10 }}>
          <Ink size={13} weight="bold" color={c.textMuted}>
            {total == null
              ? traduire('Compteur local : lecture en cours')
              : traduirePluriel(total, total > 1, "Compteur local : {0} événement noté sur ce téléphone{1}", "Compteur local : {0} événements notés sur ce téléphone{1}", total, mesureDisponible() ? '' : traduire(', rien n’est encore envoyé'))}
          </Ink>
        </View>
      </Card>
    </>
  );
}
