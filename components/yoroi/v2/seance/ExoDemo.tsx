/**
 * Animation legere d'un exercice (24 octobre 2026) : la position de depart et la position d'arrivee
 * s'enchainent en fondu, en boucle, comme dans les applis de musculation. Rien ne s'affiche tant que
 * l'exercice n'a pas ses deux images (GIF Gym visual de test, lib/v2/programmes/demosTest.ts).
 * Carré par défaut (taille) ; avec largeur et hauteur, un bandeau large : le dessin reste carré, centré
 * sur le même fond papier que l'image, donc sans bord visible.
 */
import React, { useEffect } from 'react';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { VideoExo, aUneVideo } from '@/components/yoroi/v2/programmes/VideoExo';
import { Image, View } from 'react-native';
import { Image as ImageAnimee } from 'expo-image';
import type { ImageSourcePropType } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi';
import { traduire } from '@/lib/i18n/tr';

const FONDU = 450;
const POSE = 700;
export const FOND_DEMO = '#F2F1EC';

export function ExoDemo({ nom, taille = 96, arrondi = 18, largeur, hauteur, bordure = true }: { nom: string; taille?: number; arrondi?: number; largeur?: number; hauteur?: number; bordure?: boolean }) {
  // 1er décembre 2026 : les anciennes animations sont retirées, seule la vidéo Gym visual s'affiche (VideoExo)
  void bordure;
  if (!aUneVideo(nom)) return null;
  const w = largeur ?? taille;
  const h = hauteur ?? taille;
  // petite vignette dans une liste : image fixe (fluide) ; grande : la vidéo qui tourne
  if (Math.max(w, h) < 110) return <VignetteExo nom={nom} taille={Math.max(w, h)} arrondi={arrondi} />;
  return <VideoExo nom={nom} hauteur={h} arrondi={arrondi} style={{ width: w }} />;
}

/** Deux images (depart, arrivee) en fondu et en boucle ; une seule image reste fixe */
export function DemoPaire({ images, label, taille = 96, arrondi = 18, largeur, hauteur, bordure = true, contenir = false, fond = FOND_DEMO }: {
  images: readonly ImageSourcePropType[];
  label: string;
  taille?: number;
  arrondi?: number;
  largeur?: number;
  hauteur?: number;
  bordure?: boolean;
  contenir?: boolean;
  fond?: string;
}) {
  const { theme } = useYoroiTheme();
  const b = useSharedValue(0);
  const deux = images.length > 1;

  useEffect(() => {
    if (!deux) return;
    // depart (pose), fondu vers l'arrivee, pose, fondu retour : un aller-retour d'environ 2,3 s
    b.value = withRepeat(
      withSequence(
        withDelay(POSE, withTiming(1, { duration: FONDU, easing: Easing.inOut(Easing.quad) })),
        withDelay(POSE, withTiming(0, { duration: FONDU, easing: Easing.inOut(Easing.quad) })),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(b);
  }, [deux, b]);

  const styleB = useAnimatedStyle(() => ({ opacity: b.value }));

  if (!images.length) return null;
  const h = hauteur ?? taille;
  const w = largeur ?? h;
  const cote = Math.min(w, h);
  const img = { position: 'absolute' as const, left: (w - cote) / 2, top: (h - cote) / 2, width: cote, height: cote };
  const mode = contenir ? 'contain' : 'cover';
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ width: w, height: h, borderRadius: arrondi, overflow: 'hidden', backgroundColor: fond, borderWidth: bordure ? 1 : 0, borderColor: theme.colors.divider }}
    >
      {deux ? (
        <>
          <Image source={images[0]} style={img} resizeMode={mode} />
          <Animated.Image source={images[1]} style={[img, styleB]} resizeMode={mode} />
        </>
      ) : (
        // une seule image : WebP ou GIF deja anime, lu par expo-image (iOS et Android)
        <ImageAnimee source={images[0] as never} style={img} contentFit={mode} autoplay cachePolicy="disk" />
      )}
    </View>
  );
}
