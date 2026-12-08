/**
 * 8 décembre 2026 (Houari : « faire mieux qu'Instagram et TikTok ») : les squelettes de chargement de l'espace Amis.
 * À la place d'un rond qui tourne, la forme de ce qui arrive (avatar, lignes, photo), en gris doux qui respire.
 * Avec « Réduire les animations », les formes restent immobiles.
 * Les squelettes ne disent rien au lecteur d'écran sauf « Chargement » une seule fois.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import type { DimensionValue, StyleProp, ViewStyle } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { useCarteA } from '@/components/yoroi/v2/seances/kitA';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { traduire } from '@/lib/i18n/tr';

/** Un bloc gris qui respire doucement (opacité 0,5 à 1, 900 ms) */
export function BlocGris({ largeur = '100%', hauteur, rayon = 10, style }: { largeur?: DimensionValue; hauteur?: number; rayon?: number; style?: StyleProp<ViewStyle> }) {
  const { theme } = useYoroiTheme();
  const reduit = useMouvementReduit();
  const v = useRef(new Animated.Value(0.75)).current;
  useEffect(() => {
    if (reduit !== false) {
      v.setValue(0.75);
      return;
    }
    v.setValue(0.5);
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0.5, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [reduit, v]);
  return <Animated.View style={[{ width: largeur, ...(hauteur !== undefined ? { height: hauteur } : null), borderRadius: rayon, backgroundColor: theme.colors.fillSoft, opacity: v }, style]} />;
}

/** La forme d'une publication : avatar et pseudo, deux lignes de texte, la photo réservée, les boutons */
export function SquelettePublication({ photo = true }: { photo?: boolean }) {
  const carte = useCarteA();
  return (
    <View style={[carte, { padding: 14, gap: 12 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <BlocGris largeur={44} hauteur={44} rayon={22} />
        <View style={{ flex: 1, gap: 6 }}>
          <BlocGris largeur="45%" hauteur={14} />
          <BlocGris largeur="25%" hauteur={11} />
        </View>
      </View>
      <BlocGris largeur="85%" hauteur={13} />
      {photo ? <BlocGris rayon={18} style={{ aspectRatio: 4 / 5 }} /> : <BlocGris hauteur={124} rayon={20} />}
      <View style={{ flexDirection: 'row', gap: 18 }}>
        <BlocGris largeur={28} hauteur={26} rayon={13} />
        <BlocGris largeur={28} hauteur={26} rayon={13} />
      </View>
    </View>
  );
}

/** Le fil en chargement : deux publications fantômes (la première sans photo, pour varier) */
export function SqueletteFil({ nombre = 2 }: { nombre?: number }) {
  return (
    <View style={{ gap: 14 }} accessible accessibilityLabel={traduire('Chargement')} accessibilityRole="progressbar">
      {Array.from({ length: nombre }, (_, i) => (
        <SquelettePublication key={i} photo={i > 0} />
      ))}
    </View>
  );
}

/** La grille du profil en chargement : six cases */
export function SqueletteGrille({ cote }: { cote: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }} accessible accessibilityLabel={traduire('Chargement')} accessibilityRole="progressbar">
      {Array.from({ length: 6 }, (_, i) => (
        <BlocGris key={i} largeur={cote} hauteur={cote} rayon={14} />
      ))}
    </View>
  );
}

/** La carte du profil en chargement : photo ronde, pseudo, quatre chiffres */
export function SqueletteProfil() {
  const carte = useCarteA();
  return (
    <View style={[carte, { alignItems: 'center', gap: 10, padding: 18 }]} accessible accessibilityLabel={traduire('Chargement')} accessibilityRole="progressbar">
      <BlocGris largeur={94} hauteur={94} rayon={47} />
      <BlocGris largeur="40%" hauteur={18} />
      <BlocGris largeur="30%" hauteur={24} rayon={12} />
      <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 6 }}>
        {[0, 1, 2, 3].map((i) => (
          <BlocGris key={i} largeur={0} hauteur={54} rayon={16} style={{ flexGrow: 1 }} />
        ))}
      </View>
    </View>
  );
}
