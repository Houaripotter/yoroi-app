/**
 * Badge « Nouveau » (8 décembre 2026, 3.0.5) : pastille arrondie en dégradé doux de la couleur d'accent,
 * petite brillance qui passe de temps en temps. Avec « Réduire les animations », elle reste immobile.
 * Règles d'affichage (jusqu'à la première utilisation, 14 jours au plus) : lib/v2/nouveautes/badgesNouveau.ts.
 * Usage : const b = useBadgeNouveau('fil'); ... {b.visible ? <BadgeNouveau .../> : null} et b.utilise() au toucher.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { traduire } from '@/lib/i18n/tr';
import { chargerBadge, marquerBadgeUtilise, type EndroitNouveau } from '@/lib/v2/nouveautes/badgesNouveau';

const ports = { getItem: (k: string) => AsyncStorage.getItem(k), setItem: (k: string, v: string) => AsyncStorage.setItem(k, v) };

/** Ce qui est déjà marqué utilisé dans cette session : le badge disparaît tout de suite, sans relire le stockage */
const utilises = new Set<EndroitNouveau>();
const ecouteurs = new Set<() => void>();

/** À appeler quand la personne touche ou utilise l'endroit : le badge s'efface partout, pour de bon */
export function utiliserBadge(endroit: EndroitNouveau): void {
  if (utilises.has(endroit)) return;
  utilises.add(endroit);
  ecouteurs.forEach((f) => f());
  void marquerBadgeUtilise(ports, endroit, Date.now());
}

/** Le badge est-il à montrer ? `utilise()` à appeler quand la personne touche l'endroit */
export function useBadgeNouveau(endroit: EndroitNouveau): { visible: boolean; utilise: () => void } {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let vivant = true;
    const maj = () => { if (vivant && utilises.has(endroit)) setVisible(false); };
    ecouteurs.add(maj);
    if (!utilises.has(endroit)) void chargerBadge(ports, endroit, Date.now()).then((v) => { if (vivant) setVisible(v && !utilises.has(endroit)); });
    return () => { vivant = false; ecouteurs.delete(maj); };
  }, [endroit]);
  const utilise = useCallback(() => utiliserBadge(endroit), [endroit]);
  return { visible, utilise };
}

/** Badge relié à un endroit : se montre ou se cache tout seul */
export function BadgeNouveauLie({ endroit, style, petit }: { endroit: EndroitNouveau; style?: StyleProp<ViewStyle>; petit?: boolean }) {
  const { visible } = useBadgeNouveau(endroit);
  return visible ? <BadgeNouveau style={style} petit={petit} /> : null;
}

export function BadgeNouveau({ style, petit = false }: { style?: StyleProp<ViewStyle>; petit?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const reduit = useReducedMotion();
  const brillance = useSharedValue(0);
  useEffect(() => {
    if (reduit) return;
    brillance.value = withRepeat(withSequence(withDelay(1800, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) })), withTiming(0, { duration: 0 })), -1, false);
  }, [reduit, brillance]);
  const styleBrillance = useAnimatedStyle(() => ({ opacity: reduit ? 0 : 0.5 * Math.sin(Math.PI * brillance.value), transform: [{ translateX: -30 + 80 * brillance.value }, { rotate: '20deg' }] }));
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[{ borderRadius: 999, overflow: 'hidden', borderWidth: 1.5, borderColor: c.background }, style]}>
      <LinearGradient colors={[c.accent, '#FF8A5B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: petit ? 6 : 8, paddingVertical: petit ? 2 : 3 }}>
        <Ink size={petit ? 9 : 10.5} weight="black" color="#FFFFFF" numberOfLines={1}>{traduire('Nouveau')}</Ink>
        <Animated.View style={[{ position: 'absolute', top: -6, bottom: -6, width: 10, backgroundColor: '#FFFFFF' }, styleBrillance]} />
      </LinearGradient>
    </View>
  );
}

export default BadgeNouveau;
