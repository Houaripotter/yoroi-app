/**
 * onboarding-neuf/PlanPaywall.tsx : ton plan, sur le premier ecran du paywall (8 decembre 2026, demande de Houari).
 *
 * Les vraies donnees de l'ecran « Ton plan » de l'onboarding, avec la meme fonction de calcul
 * (lib/v2/pesee/estimation.ts, estimerArrivee) : « Cap sur 77 kg », l'arrivee prevue (la fourchette de dates), la
 * courbe et ses trois paliers (CheminPaliers, les memes kilos qu'a l'accueil) et le nombre de seances. Rien n'est ecrit
 * en dur : tout vient de tes reponses.
 * Dessous, « Avec YOROI » et « Sans YOROI » : une comparaison de ce que fait l'app, en mots. Aucun chiffre ni courbe
 * pour « sans YOROI » (aucune donnee ne les soutient). La mention « Une estimation, pas une promesse. » reste.
 * Sans plan (pas de poids de depart, pas de cap, ou garder son poids), le composant ne montre rien : le paywall
 * garde son design sans plan.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { ToriiImage } from '@/components/yoroi/v2/charts/ToriiImage';
import { Ionicons } from '@expo/vector-icons';
import { CheminPaliers, couleurPalier } from '@/components/yoroi/v2/onboarding/CheminPaliers';
import { PiedArrivee } from '@/components/yoroi/v2/premium/TonPlan';
import { kg } from '@/components/yoroi/v2/onboarding/ui';
import { PAS_UNE_PROMESSE } from '@/lib/v2/pesee/estimation';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { Txt } from './kit';
import { listesComparaison, type PlanVue } from './planCalcul';
import { FONT, useNuit } from './theme';

export function PlanPaywall({ plan }: { plan: PlanVue }) {
  const T = useNuit();
  const { width } = useWindowDimensions();
  const largeur = Math.max(200, width - 48 - 32);
  const { avec, sans } = listesComparaison();
  return (
    <View style={[st.carte, { backgroundColor: T.card, borderColor: T.line }]} accessible={false}>
      <Txt style={[st.sur, { color: T.acc }]}>{traduire('TON PLAN')}</Txt>
      <Txt style={[st.cap, { color: T.ink }]}>{traduire('Cap sur {0} kg', kg(plan.target))}</Txt>
      {plan.arrivee ? <PiedArrivee arrivee={plan.arrivee} compact style={st.pied} /> : null}
      <CheminPaliers start={plan.start} target={plan.versChemin} width={largeur} endLabel={plan.fin} />
      {/* 8 decembre 2026 (Houari) : deux paliers, puis ton objectif avec le torii (un dernier palier sous le cap ne donnait pas envie) */}
      <View style={st.paliers}>
        {plan.paliers.slice(0, 2).map((p, k) => (
          <View key={k} style={[st.palier, { borderColor: couleurPalier(k).rond, backgroundColor: T.bg }]}>
            <Txt style={[st.palierNom, { color: couleurPalier(k).texte }]}>{traduire('PALIER {0}', k + 1)}</Txt>
            <Txt style={[st.palierKg, { color: T.ink }]}>{`${kg(p)} kg`}</Txt>
          </View>
        ))}
        <View style={[st.palier, st.objectif, { borderColor: '#C7362F', backgroundColor: T.bg }]}>
          <View style={st.objectifTete}>
            <ToriiImage width={16} />
            <Txt style={[st.palierNom, { color: '#C7362F' }]}>{traduire('OBJECTIF')}</Txt>
          </View>
          <Txt style={[st.palierKg, { color: T.ink }]}>{`${kg(plan.target)} kg`}</Txt>
        </View>
      </View>
      {plan.sessions ? (
        <Txt style={[st.seances, { color: T.sub }]}>
          {traduirePluriel(plan.sessions, plan.sessions > 1, '{0} séance par semaine', '{0} séances par semaine', plan.sessions)}
        </Txt>
      ) : null}
      <CourbesComparees largeur={largeur} />
      <View style={st.duo}>
        <View style={[st.col, { backgroundColor: T.bg, borderColor: T.acc }]}>
          <Txt style={[st.colTitre, { color: T.acc }]}>{traduire('Avec YOROI')}</Txt>
          {avec.map((l, i) => (
            <LigneValidee key={l} rang={i} texte={l} couleur={T.acc} encre={T.ink} />
          ))}
        </View>
        <View style={[st.col, { backgroundColor: T.bg, borderColor: T.line }]}>
          <Txt style={[st.colTitre, { color: T.sub }]}>{traduire('Sans YOROI')}</Txt>
          {sans.map((l) => (
            <View key={l} style={st.item}>
              <Ionicons name="remove-circle-outline" size={16} color={T.sub} />
              <Txt style={[st.itemTxt, { color: T.sub }]}>{l}</Txt>
            </View>
          ))}
        </View>
      </View>
      <Txt style={[st.mention, { color: T.sub }]}>
        {traduire('Ton chemin, estimé d’après tes réponses.')} {PAS_UNE_PROMESSE}
      </Txt>
    </View>
  );
}

/** 8 decembre 2026 (Houari) : « Avec YOROI » se valide ligne par ligne, une coche qui arrive avec une petite vibration */
function LigneValidee({ rang, texte, couleur, encre }: { rang: number; texte: string; couleur: string; encre: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setTimeout(() => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      Animated.timing(v, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, 700 + rang * 550);
    return () => clearTimeout(t);
  }, [v, rang]);
  return (
    <View style={st.item}>
      <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] }}>
        <Ionicons name="checkmark-circle" size={16} color={couleur} />
      </Animated.View>
      <Animated.View style={{ flex: 1, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }), transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }] }}>
        <Txt style={[st.itemTxt, { color: encre }]}>{texte}</Txt>
      </Animated.View>
    </View>
  );
}

/**
 * 8 decembre 2026 (Houari) : les deux chemins en image, sans aucun chiffre. Avec YOROI, une descente reguliere jusqu'au
 * torii ; sans YOROI, des hauts et des bas qui reviennent au depart. Une illustration, pas une mesure.
 */
function CourbesComparees({ largeur }: { largeur: number }) {
  const T = useNuit();
  const h = 96;
  const w = largeur;
  const trace = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(trace, { toValue: 1, duration: 1400, delay: 300, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [trace]);
  const avec = `M 8 14 C ${w * 0.35} 22, ${w * 0.55} ${h - 20}, ${w - 22} ${h - 16}`;
  const sans = `M 8 14 C ${w * 0.12} 40, ${w * 0.2} 52, ${w * 0.3} 30 S ${w * 0.45} 10, ${w * 0.55} 40 S ${w * 0.72} 54, ${w * 0.82} 24 S ${w - 30} 18, ${w - 22} 26`;
  return (
    <View style={[st.courbes, { backgroundColor: T.bg, borderColor: T.line }]}>
      <Animated.View style={{ width: trace.interpolate({ inputRange: [0, 1], outputRange: [0, w] }), height: h, overflow: 'hidden' }}>
        <Svg width={w} height={h}>
          <Path d={sans} stroke={T.sub} strokeWidth={3} strokeDasharray="6 6" fill="none" strokeLinecap="round" />
          <Path d={avec} stroke={T.acc} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Circle cx={8} cy={14} r={5} fill={T.ink} />
        </Svg>
      </Animated.View>
      <View style={[st.toriiFin, { left: w - 36, top: h - 44 }]}>
        <ToriiImage width={26} />
      </View>
      <View style={st.legende}>
        <View style={st.legendeItem}>
          <View style={[st.trait, { backgroundColor: T.acc }]} />
          <Txt style={[st.legendeTxt, { color: T.ink }]}>{traduire('Avec YOROI')}</Txt>
        </View>
        <View style={st.legendeItem}>
          <View style={[st.trait, { backgroundColor: T.sub, opacity: 0.6 }]} />
          <Txt style={[st.legendeTxt, { color: T.sub }]}>{traduire('Sans YOROI')}</Txt>
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  objectif: { borderWidth: 2.5 },
  objectifTete: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  courbes: { borderRadius: 16, borderWidth: 1, paddingTop: 10, paddingBottom: 8, alignItems: 'flex-start', overflow: 'hidden' },
  toriiFin: { position: 'absolute' },
  legende: { flexDirection: 'row', gap: 16, alignSelf: 'center', marginTop: 4 },
  legendeItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trait: { width: 18, height: 4, borderRadius: 2 },
  legendeTxt: { fontFamily: FONT.texteSemi, fontSize: 12 },
  carte: { marginTop: 18, borderRadius: 24, borderWidth: 1, padding: 16, gap: 10 },
  sur: { fontFamily: FONT.texteSemi, fontSize: 11.5, letterSpacing: 1.3 },
  cap: { fontFamily: FONT.titre, fontSize: 24, lineHeight: 29, letterSpacing: -0.5 },
  pied: { borderRadius: 16, borderWidth: 1, borderColor: '#EFE4C8', overflow: 'hidden' },
  paliers: { flexDirection: 'row', gap: 6 },
  palier: { flex: 1, borderRadius: 14, borderWidth: 2, paddingVertical: 7, alignItems: 'center', gap: 1 },
  palierNom: { fontFamily: FONT.texteSemi, fontSize: 10, letterSpacing: 0.8 },
  palierKg: { fontFamily: FONT.titreBold, fontSize: 15 },
  seances: { fontFamily: FONT.texteSemi, fontSize: 13.5, textAlign: 'center' },
  duo: { flexDirection: 'row', gap: 8, marginTop: 2 },
  col: { flex: 1, borderRadius: 16, borderWidth: 1.5, padding: 10, gap: 8 },
  colTitre: { fontFamily: FONT.titreBold, fontSize: 14.5 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  itemTxt: { flex: 1, fontFamily: FONT.texte, fontSize: 12.5, lineHeight: 16 },
  mention: { fontFamily: FONT.texte, fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 2 },
});
