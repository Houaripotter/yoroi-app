/**
 * Un écran ou une liste vide qui a un visage (6 décembre 2026, règle 6 de la vidéo « app premium » : la
 * personnalité). Au lieu d'une ligne grise « Aucun… », un sticker qui respire doucement, un titre, une phrase qui
 * dit quoi faire et, si on le donne, le bouton pour le faire.
 * Le sticker par défaut est Kabu, la mascotte de YOROI, qui attend avec son thé (kabu_cherche pour une recherche vide). Il respire (léger va et vient) sauf si « Réduire les animations »
 * est activé sur le téléphone.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import type { NomSticker } from '@/components/yoroi/v2/stickers';

export type EtatVideProps = {
  titre: string;
  texte?: string;
  sticker?: NomSticker;
  action?: { libelle: string; onPress: () => void };
  /** compact : dans une liste, sous des filtres ; sinon au milieu d'un écran */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function EtatVide({ titre, texte, sticker = 'kabu_attend', action, compact, style }: EtatVideProps) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const souffle = useRef(new Animated.Value(0)).current;
  const [calme, setCalme] = useState(false);

  useEffect(() => {
    let vivant = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((r) => { if (vivant) setCalme(r); })
      .catch(() => {});
    return () => { vivant = false; };
  }, []);

  useEffect(() => {
    if (calme) return;
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(souffle, { toValue: 1, duration: 1600, useNativeDriver: true }),
        Animated.timing(souffle, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [calme, souffle]);

  const taille = compact ? 64 : 96;
  return (
    <View accessible accessibilityLabel={texte ? `${titre}. ${texte}` : titre} style={[{ alignItems: 'center', gap: compact ? 6 : 10, paddingVertical: compact ? 16 : 28, paddingHorizontal: 20 }, style]}>
      <Animated.View style={{ transform: [{ translateY: souffle.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }, { scale: souffle.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }}>
        <StickerSinon nom={sticker} taille={taille} />
      </Animated.View>
      <Ink size={compact ? 16 : 19} weight="black" tight style={{ textAlign: 'center' }}>{titre}</Ink>
      {texte ? <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20, maxWidth: 340 }}>{texte}</Ink> : null}
      {action ? (
        <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
          <BoutonPrincipal label={action.libelle} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}
