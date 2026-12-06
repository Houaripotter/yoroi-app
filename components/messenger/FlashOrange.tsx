/**
 * components/messenger/FlashOrange.tsx : la lumière orange des messages pas lus
 *
 * 15 novembre 2026 (Houari) : comme le bouton de la barre des tâches à
 * l'époque. Un message arrive : la case clignote en orange quelques fois,
 * puis reste allumée en orange tant que le message n'est pas lu.
 * Se pose derrière une icône ou une carte (position absolue, sans toucher aux clics).
 */
import React, { useEffect } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

export const ORANGE_HAUT = '#FFD68A';
export const ORANGE = '#FFB347';
export const ORANGE_BAS = '#F28C1B';

/** `cle` : change à chaque nouveau message, pour relancer le clignotement */
export function FlashOrange({ actif, cle, rayon = 12, style }: { actif: boolean; cle?: number | string; rayon?: number; style?: ViewStyle }) {
  const a = useSharedValue(0);
  const reduit = useReducedMotion();

  useEffect(() => {
    cancelAnimation(a);
    if (!actif) { a.value = withTiming(0, { duration: 180 }); return; }
    if (reduit) { a.value = 1; return; }
    a.value = 0;
    // six clignotements, puis la case reste orange
    a.value = withSequence(
      withRepeat(withSequence(
        withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }),
        withTiming(0.15, { duration: 320, easing: Easing.in(Easing.quad) }),
      ), 6, false),
      withTiming(1, { duration: 320 }),
    );
  }, [actif, cle, reduit, a]);

  const st = useAnimatedStyle(() => ({ opacity: a.value }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: rayon, overflow: 'hidden' }, style, st]}>
      <LinearGradient colors={[ORANGE_HAUT, ORANGE, ORANGE_BAS]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}
