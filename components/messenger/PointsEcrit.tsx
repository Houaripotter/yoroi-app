/**
 * components/messenger/PointsEcrit.tsx : la bulle « … » quand l'autre écrit
 *
 * 15 novembre 2026 (Houari) : trois petits points qui sautent l'un après
 * l'autre, en bas de la conversation, avec le pseudo de celui qui écrit.
 */
import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { tOutsideReact as tr } from '@/utils/i18n';
import { M } from './ui';
import { H, vivants, P } from './habillage';

function Point({ retard }: { retard: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(retard, withRepeat(withSequence(
      withTiming(-5, { duration: 260, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: 360 }),
    ), -1));
  }, [retard, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[s.point, style]} />;
}

export function PointsEcrit({ pseudo }: { pseudo: string }) {
  return (
    <View style={s.ligne} accessibilityLabel={`${pseudo} : ${tr('en train d’écrire')}`}>
      <View style={s.bulle}>
        <Point retard={0} />
        <Point retard={150} />
        <Point retard={300} />
      </View>
      <AppText noTranslate style={s.txt} numberOfLines={1}>{pseudo} {tr('écrit…')}</AppText>
    </View>
  );
}

const s = vivants(() => ({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  bulle: {
    flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: H.bulles ? 18 : 8, backgroundColor: M.surface, borderWidth: 1, borderColor: M.bord,
  },
  point: { width: 8, height: 8, borderRadius: 4, backgroundColor: M.encre2 },
  txt: { ...P(), fontSize: 13, color: M.encre2, fontStyle: 'italic', flexShrink: 1 },
}));
