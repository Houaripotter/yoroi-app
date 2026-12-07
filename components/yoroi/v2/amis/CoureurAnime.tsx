/**
 * 7 décembre 2026 : un coureur qui roule du départ jusqu'à sa place, avec un petit rebond et un léger tangage.
 * Chaque fois que « tour » change, il repart du départ (Animated, pilote natif : fluide même si l'écran calcule).
 * Si le téléphone demande de réduire les animations (reduit), il reste à sa place.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { EST_RTL } from '@/lib/v2/rtl';

/** Le rebond des roues (en points) et le tangage (en degrés), le long du trajet : vifs au départ, calmes à l'arrivée */
const PAS = [0, 0.08, 0.16, 0.24, 0.32, 0.42, 0.52, 0.64, 0.78, 1];
const REBOND = [0, -2.2, 0, -2, 0, -1.6, 0, -1, 0, 0];
const TANGAGE = ['0deg', '-5deg', '2deg', '-4deg', '1.5deg', '-2.5deg', '1deg', '-1deg', '0.5deg', '0deg'];

export function CoureurAnime({ distance, duree, tour, reduit, style, children }: { distance: number; duree: number; tour: number; reduit: boolean; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  // 1 = à sa place (au repos, et pour qui réduit les animations)
  const avance = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduit || tour <= 0 || distance <= 0.5) {
      avance.stopAnimation();
      avance.setValue(1);
      return;
    }
    avance.setValue(0);
    const anim = Animated.timing(avance, { toValue: 1, duration: duree, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [tour, reduit, distance, duree, avance]);

  // la position est en « left » (retourné tout seul en droite à gauche), le transform ne l'est pas : on inverse le sens
  const sens = EST_RTL ? 1 : -1;
  const translateX = avance.interpolate({ inputRange: [0, 1], outputRange: [sens * distance, 0] });
  const translateY = avance.interpolate({ inputRange: PAS, outputRange: REBOND });
  const rotate = avance.interpolate({ inputRange: PAS, outputRange: EST_RTL ? TANGAGE.map((d) => (d.startsWith('-') ? d.slice(1) : d === '0deg' ? d : '-' + d)) : TANGAGE });
  return <Animated.View style={[style, { transform: [{ translateX }, { translateY }, { rotate }] }]}>{children}</Animated.View>;
}
