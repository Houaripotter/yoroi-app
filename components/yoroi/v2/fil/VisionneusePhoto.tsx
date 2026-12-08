/**
 * 8 décembre 2026 (Houari : « toucher une photo du fil ne fait rien », comme Instagram) : la photo en plein écran.
 *  - fond noir, la photo ENTIÈRE (contain), jamais recadrée ;
 *  - pincer pour zoomer, double toucher pour zoomer (puis pour revenir), glisser pour se déplacer quand c'est zoomé ;
 *  - glisser vers le bas (photo non zoomée) ou la croix pour fermer ;
 *  - plusieurs photos : défilement horizontal, le compteur « 2 / 3 » en haut.
 * Composant séparé : il ne touche ni au cadre ni aux proportions de la photo dans le fil.
 * Sans nouvelle dépendance : react-native-gesture-handler et reanimated sont déjà dans l'app.
 */
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { traduire } from '@/lib/i18n/tr';
import { lienPhoto } from '@/lib/v2/social/fil';

const ZOOM_MAX = 5;
const ZOOM_DOUBLE = 2.5;

export type PhotoVisionneuse = {
  uri: string;
  /** clé de cache d'image (la même que dans le fil, la photo s'ouvre tout de suite) */
  cle?: string;
  label?: string;
};

function bornes(v: number, mini: number, maxi: number) {
  'worklet';
  return Math.min(maxi, Math.max(mini, v));
}

const PagePhoto = memo(function PagePhoto({
  photo,
  largeur,
  hauteur,
  active,
  duree,
  onZoom,
  onFermer,
}: {
  photo: PhotoVisionneuse;
  largeur: number;
  hauteur: number;
  active: boolean;
  duree: number;
  onZoom: (zoome: boolean) => void;
  onFermer: () => void;
}) {
  const echelle = useSharedValue(1);
  const echelleDepart = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const txDepart = useSharedValue(0);
  const tyDepart = useSharedValue(0);
  const glisse = useSharedValue(0);
  const [zoome, setZoome] = useState(false);

  const signaler = useCallback((z: boolean) => {
    setZoome(z);
    onZoom(z);
  }, [onZoom]);

  const revenir = useCallback(() => {
    'worklet';
    echelle.value = withTiming(1, { duration: duree, easing: Easing.out(Easing.quad) });
    tx.value = withTiming(0, { duration: duree });
    ty.value = withTiming(0, { duration: duree });
  }, [duree, echelle, tx, ty]);

  // en quittant la page, elle revient à sa taille normale
  useEffect(() => {
    if (!active) {
      echelle.value = 1;
      tx.value = 0;
      ty.value = 0;
      glisse.value = 0;
      setZoome(false);
    }
  }, [active, echelle, tx, ty, glisse]);

  const geste = useMemo(() => {
    const pincer = Gesture.Pinch()
      .onStart(() => {
        echelleDepart.value = echelle.value;
      })
      .onUpdate((e) => {
        echelle.value = bornes(echelleDepart.value * e.scale, 0.8, ZOOM_MAX);
      })
      .onEnd(() => {
        if (echelle.value < 1.05) {
          revenir();
          runOnJS(signaler)(false);
        } else {
          const lx = (largeur * (echelle.value - 1)) / 2;
          const ly = (hauteur * (echelle.value - 1)) / 2;
          tx.value = withTiming(bornes(tx.value, -lx, lx), { duration: duree });
          ty.value = withTiming(bornes(ty.value, -ly, ly), { duration: duree });
          runOnJS(signaler)(true);
        }
      });

    // zoomée : un doigt déplace la photo
    const deplacer = Gesture.Pan()
      .enabled(zoome)
      .minPointers(1)
      .maxPointers(2)
      .onStart(() => {
        txDepart.value = tx.value;
        tyDepart.value = ty.value;
      })
      .onUpdate((e) => {
        const lx = (largeur * (echelle.value - 1)) / 2;
        const ly = (hauteur * (echelle.value - 1)) / 2;
        tx.value = bornes(txDepart.value + e.translationX, -lx, lx);
        ty.value = bornes(tyDepart.value + e.translationY, -ly, ly);
      });

    // pas zoomée : glisser vers le bas (ou le haut) ferme ; le côté reste libre pour changer de photo
    const fermer = Gesture.Pan()
      .enabled(!zoome)
      .maxPointers(1)
      .activeOffsetY([-14, 14])
      .failOffsetX([-14, 14])
      .onUpdate((e) => {
        glisse.value = e.translationY;
      })
      .onEnd((e) => {
        if (Math.abs(e.translationY) > 120 || Math.abs(e.velocityY) > 900) {
          runOnJS(onFermer)();
        } else {
          glisse.value = withTiming(0, { duration: duree });
        }
      });

    const doubleToucher = Gesture.Tap()
      .numberOfTaps(2)
      .maxDuration(250)
      .onEnd((_e, ok) => {
        if (!ok) return;
        if (echelle.value > 1.05) {
          revenir();
          runOnJS(signaler)(false);
        } else {
          echelle.value = withTiming(ZOOM_DOUBLE, { duration: duree, easing: Easing.out(Easing.quad) });
          runOnJS(signaler)(true);
        }
      });

    return Gesture.Simultaneous(pincer, deplacer, fermer, doubleToucher);
  }, [zoome, largeur, hauteur, duree, signaler, onFermer, revenir, echelle, echelleDepart, tx, ty, txDepart, tyDepart, glisse]);

  const styleImage = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value + glisse.value }, { scale: echelle.value }],
  }));
  const styleFond = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(Math.abs(glisse.value) / 420, 1) * 0.75,
  }));

  return (
    <View style={{ width: largeur, height: hauteur }}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, styleFond]} />
      <GestureDetector gesture={geste}>
        <Animated.View style={[{ width: largeur, height: hauteur }, styleImage]}>
          <Image
            source={{ uri: photo.uri, cacheKey: photo.cle }}
            style={{ width: largeur, height: hauteur }}
            contentFit="contain"
            cachePolicy="memory-disk"
            accessibilityLabel={photo.label}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

/**
 * La visionneuse. `debut` = l'index de la photo touchée ; `null` = fermée.
 */
export function VisionneusePhoto({ photos, debut, onFermer }: { photos: PhotoVisionneuse[]; debut: number | null; onFermer: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduit = useReducedMotion();
  const duree = reduit ? 0 : 220;
  const [courante, setCourante] = useState(debut ?? 0);
  const [zoome, setZoome] = useState(false);
  const liste = useRef<FlatList<PhotoVisionneuse>>(null);
  const ouverte = debut !== null && photos.length > 0;

  useEffect(() => {
    if (debut !== null) {
      setCourante(debut);
      setZoome(false);
    }
  }, [debut]);

  const finDefilement = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setCourante(Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1)));
  }, [width]);

  const rendre = useCallback(({ item, index }: { item: PhotoVisionneuse; index: number }) => (
    <PagePhoto photo={item} largeur={width} hauteur={height} active={index === courante} duree={duree} onZoom={setZoome} onFermer={onFermer} />
  ), [width, height, courante, duree, onFermer]);

  if (!ouverte) return null;
  return (
    <Modal visible transparent animationType={reduit ? 'none' : 'fade'} statusBarTranslucent onRequestClose={onFermer}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000000' }}>
        <FlatList
          ref={liste}
          data={photos}
          keyExtractor={(p, i) => `${i}_${p.cle ?? p.uri}`}
          renderItem={rendre}
          extraData={courante}
          horizontal
          pagingEnabled
          scrollEnabled={!zoome && photos.length > 1}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(debut ?? 0, photos.length - 1)}
          getItemLayout={(_d, i) => ({ length: width, offset: width * i, index: i })}
          onMomentumScrollEnd={finDefilement}
          windowSize={3}
        />
        {photos.length > 1 ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + 14, left: 0, right: 0, alignItems: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, overflow: 'hidden' }}>
              {`${courante + 1} / ${photos.length}`}
            </Text>
          </View>
        ) : null}
        <Pressable
          onPress={onFermer}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={traduire('Fermer')}
          style={{ position: 'absolute', top: insets.top + 8, right: 14, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}
        >
          <X size={24} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  );
}

/**
 * Pour les photos du fil : on donne les chemins du serveur, les liens signés sont lus à l'ouverture.
 */
export function VisionneuseChemins({ chemins, label, debut, onFermer }: { chemins: string[]; label?: string; debut: number | null; onFermer: () => void }) {
  const [photos, setPhotos] = useState<PhotoVisionneuse[]>([]);
  const cle = chemins.join('|');
  useEffect(() => {
    if (debut === null) return;
    let vivant = true;
    void Promise.all(chemins.map((c) => lienPhoto(c))).then((urls) => {
      if (!vivant) return;
      setPhotos(urls.flatMap((u, i) => (u ? [{ uri: u, cle: `post_${chemins[i]}`, label }] : [])));
    });
    return () => {
      vivant = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debut === null, cle]);
  return <VisionneusePhoto photos={photos} debut={debut} onFermer={onFermer} />;
}
