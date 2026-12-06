/**
 * components/messenger/BoutonAccueilMessenger.tsx : Yoroi Chat sur l'accueil
 *
 * Une bulle bleue toujours visible en haut de l'accueil. Quand un message
 * ou une demande d'ajout attend, une pastille rouge avec le nombre s'allume
 * et un halo pulse autour de la bulle.
 */
import React, { useEffect } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@/components/IoniconsRTL';
import { AppText as Text } from '@/components/AppText';
import * as Haptics from '@/utils/haptics';
import { tOutsideReact } from '@/utils/i18n';
import { useBadgeMessenger } from '@/lib/messenger/useBadgeMessenger';

const VIOLET = '#2F6FD6'; // 14 novembre 2026 : bleu messagerie, plus de violet
const BLEU = '#5B8DEF';
const ROUGE = '#E5484D';

export function BoutonAccueilMessenger({ taille = 38 }: { taille?: number }) {
  const { nonLus, demandes } = useBadgeMessenger();
  const total = nonLus + demandes;
  const halo = useSharedValue(0);

  useEffect(() => {
    if (total > 0) {
      halo.value = 0;
      halo.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false);
    } else {
      cancelAnimation(halo);
      halo.value = 0;
    }
  }, [total, halo]);

  const styleHalo = useAnimatedStyle(() => ({
    opacity: total > 0 ? 0.55 * (1 - halo.value) : 0,
    transform: [{ scale: 1 + halo.value * 0.7 }],
  }));

  const label = total > 0
    ? tOutsideReact(`Yoroi Chat, ${total} nouveau${total > 1 ? 'x' : ''}`)
    : tOutsideReact('Yoroi Chat');

  return (
    <TouchableOpacity
      onPress={() => { void Haptics.selectionAsync(); router.push('/messenger'); }}
      activeOpacity={0.8}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: taille, height: taille }}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: taille / 2, backgroundColor: total > 0 ? ROUGE : VIOLET }, styleHalo]} />
      <LinearGradient colors={[VIOLET, BLEU]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.rond, { borderRadius: taille / 2 }]}>
        <Ionicons name="chatbubbles" size={Math.round(taille * 0.5)} color="#FFFFFF" />
      </LinearGradient>
      {total > 0 ? (
        <View style={s.pastille}>
          <Text noTranslate style={s.nombre}>{total > 9 ? '9+' : String(total)}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  rond: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  pastille: {
    position: 'absolute', top: -4, right: -5, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5,
    backgroundColor: ROUGE, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  nombre: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
});
