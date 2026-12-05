/**
 * 6 décembre 2026 (Houari : « je galère à quitter, mets une croix et le glisser du haut vers le bas ») :
 * pour les feuilles qui montent du bas (fiche d'exercice, vidéos).
 *  - useGlisserPourFermer : la feuille suit le doigt quand on tire la barre du haut vers le bas, et se ferme
 *    au-delà de 90 points ou d'un geste rapide ; sinon elle revient. Plus `finDeDefilement`, à donner au
 *    ScrollView : tirer le contenu vers le bas quand on est déjà tout en haut ferme aussi (rebond iPhone).
 *  - CroixFermer : un rond avec une croix, 40 points, zone de toucher de 48.
 */
import React, { useMemo, useRef } from 'react';
import { Animated, PanResponder, Pressable } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useYoroiTheme } from '@/components/yoroi';
import { traduire } from '@/lib/i18n/tr';

const SEUIL = 90;

export function useGlisserPourFermer(onClose: () => void) {
  const y = useRef(new Animated.Value(0)).current;
  const fermer = useRef(onClose);
  fermer.current = onClose;

  const gestes = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_e, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_e, g) => {
          if (g.dy > SEUIL || g.vy > 1.1) {
            Animated.timing(y, { toValue: 900, duration: 180, useNativeDriver: true }).start(() => {
              y.setValue(0);
              fermer.current();
            });
          } else Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(),
      }),
    [y],
  );

  const finDeDefilement = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (e.nativeEvent.contentOffset.y < -70) fermer.current();
  };

  return { style: { transform: [{ translateY: y }] }, poignee: gestes.panHandlers, finDeDefilement };
}

export function CroixFermer({ onPress, label }: { onPress: () => void; label?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label ?? traduire('Fermer')}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
    >
      <MaterialCommunityIcons name="close" size={22} color={c.ink} />
    </Pressable>
  );
}
