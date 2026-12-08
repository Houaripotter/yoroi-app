/**
 * 8 décembre 2026 (passe « premium ») : deux petites finitions de l'espace Amis.
 *  - StickerActualise : pendant « tirer pour actualiser », le sticker YOROI qui tourne doucement en haut du fil,
 *    avec « Mise à jour ». Immobile si « Réduire les animations ».
 *  - Apparition : la partie ouverte (Fil, Classement, Messages, Mes amis) arrive en fondu court au lieu de sauter.
 *    Rien si « Réduire les animations ».
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { traduire } from '@/lib/i18n/tr';

export function StickerActualise({ actif }: { actif: boolean }) {
  const { theme } = useYoroiTheme();
  const reduit = useMouvementReduit();
  const tour = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    tour.setValue(0);
    if (!actif || reduit !== false) return;
    const boucle = Animated.loop(Animated.timing(tour, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }));
    boucle.start();
    return () => boucle.stop();
  }, [actif, reduit, tour]);
  const anim = { transform: [{ rotate: tour.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] };
  if (!actif) return null;
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44 }}
      accessibilityLiveRegion="polite"
      accessibilityLabel={traduire('Mise à jour')}
    >
      <Animated.View style={anim}>
        <StickerSinon nom="refresh" taille={30}>
          <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: theme.colors.accent, borderTopColor: 'transparent' }} />
        </StickerSinon>
      </Animated.View>
      <Ink size={13.5} weight="extraBold" color={theme.colors.textSecondary}>
        {traduire('Mise à jour')}
      </Ink>
    </View>
  );
}

/** La partie ouverte, en fondu court à chaque changement (cle = la partie) */
export function Apparition({ cle, children }: { cle: string; children: React.ReactNode }) {
  const reduit = useMouvementReduit();
  const v = useRef(new Animated.Value(1)).current;
  const derniere = useRef(cle);
  useEffect(() => {
    // la première partie s'affiche telle quelle ; ensuite, fondu court à chaque changement de partie
    if (derniere.current === cle) return;
    derniere.current = cle;
    if (reduit !== false) {
      v.setValue(1);
      return;
    }
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return <Animated.View style={{ gap: 12, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>{children}</Animated.View>;
}
