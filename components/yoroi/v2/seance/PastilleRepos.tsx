/**
 * 8 décembre 2026 (Houari, en séance : « quand le temps de repos est réduit, améliore son affichage dans un beau
 * design, et je dois toujours pouvoir le déplacer dans l'écran, mais avec un beau design ») : le repos réduit
 * devient une pastille flottante, au lieu de la barre beige collée en bas.
 * Un anneau de progression autour du sablier, le temps en chiffres à chasse fixe, les moins et plus 15 s groupés
 * dans une capsule, « Passer » et la flèche pour rouvrir la fenêtre. Couleurs selon l'état : mousse au repos,
 * or doux avec un léger pouls les 10 dernières secondes, bleu de l'effort quand ça repart.
 * Verre flouté en iOS (comme la barre d'onglets), fond presque plein en Android. Suit le mode clair ou sombre.
 * Elle se glisse n'importe où, reste dans les marges sûres, se colle au bord le plus proche au lâcher,
 * et garde sa place pour les repos suivants de la séance (lib/v2/seance/pastilleRepos.ts).
 * Glisser ne déclenche jamais un bouton : le doigt qui bouge de plus de 8 points prend la pastille.
 * « Réduire les animations » : ni pouls, ni ressort, la pastille se pose net.
 * 8 décembre 2026 : au repos d'un changement d'exercice, une ligne sous le minuteur propose « +30 s pour changer
 * les poids », puis affiche la mention une fois le temps ajouté (ChangementPoids.tsx).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { fmtClock } from '@/lib/v2/seance/format';
import { traduire } from '@/lib/i18n/tr';
import {
  aimanterPastille,
  bornerPastille,
  bornesPastille,
  couleursPastille,
  etatPastille,
  positionDepart,
  positionPastilleRetenue,
  retenirPositionPastille,
} from '@/lib/v2/seance/pastilleRepos';
import type { Cadre, Point, Taille } from '@/lib/v2/seance/pastilleRepos';
import type { ImageSourcePropType } from 'react-native';
import { PuceChangementPoids } from '@/components/yoroi/v2/seance/ChangementPoids';
import type { EtatChangementPoids } from '@/components/yoroi/v2/seance/ChangementPoids';

type Props = {
  left: number;
  total: number;
  /** distance du bas de l'écran pour la place de départ */
  bottom: number;
  silencieux: boolean;
  onAdd: (sec: number) => void;
  onSkip: () => void;
  /** rouvre la fenêtre de repos (absent : pas de fenêtre à rouvrir) */
  onAgrandir?: () => void;
  /** le sablier en sticker, si les illustrations sont actives */
  sablier?: ImageSourcePropType | null;
  /** 8 décembre 2026 : le temps pour changer les poids au changement d'exercice */
  changement?: EtatChangementPoids | null;
  onChangement?: () => void;
};

const FLOU = Platform.OS === 'ios';
const RAYON = 30;
const ANNEAU = 50;
const TRAIT = 4;
/** distance avant que le doigt prenne la pastille au lieu du bouton */
const SEUIL = 8;

export function PastilleRepos({ left, total, bottom, silencieux, onAdd, onSkip, onAgrandir, sablier, changement, onChangement }: Props) {
  const { isDark } = useYoroiTheme();
  const mouvementReduit = useMouvementReduit();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  const etat = etatPastille(left);
  const c = couleursPastille(etat, isDark);
  const frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const libelle = silencieux ? traduire('Sonne sur ta montre') : etat === 'fini' ? traduire('Ça repart') : etat === 'alerte' ? traduire('Prêt ? Ça repart') : traduire('Repos');
  // lecteur d'écran : « Repos, 6 secondes »
  const dit = traduire('Repos, {0}', left > 1 && left < 60 ? traduire('{0} secondes', left) : fmtClock(left));

  // ── place à l'écran ──
  const largeur = Math.min(W - 24, 400);
  const [hauteur, setHauteur] = useState(66);
  const cadre: Cadre = { largeur: W, hauteur: H, hautSur: insets.top, basSur: insets.bottom, marge: 12 };
  const taille: Taille = { l: largeur, h: hauteur };
  const bornes = bornesPastille(cadre, taille);
  const bornesRef = useRef(bornes);
  bornesRef.current = bornes;
  const reduitRef = useRef(mouvementReduit);
  reduitRef.current = mouvementReduit;

  const pos = useRef<Point>(positionPastilleRetenue() ?? positionDepart(cadre, taille, bottom));
  const pan = useRef(new Animated.ValueXY(pos.current)).current;
  const [prise, setPrise] = useState(false);
  const priseAnim = useRef(new Animated.Value(0)).current;

  // l'écran tourne ou la pastille change de hauteur : elle reste dans les marges
  useEffect(() => {
    const p = bornerPastille(pos.current, bornes);
    if (p.x !== pos.current.x || p.y !== pos.current.y) {
      pos.current = p;
      pan.setValue(p);
    }
  }, [bornes.minX, bornes.maxX, bornes.minY, bornes.maxY, pan]); // eslint-disable-line react-hooks/exhaustive-deps

  const glisser = useMemo(() => {
    let depart: Point = { x: 0, y: 0 };
    const lacher = (dx: number, dy: number) => {
      const cible = aimanterPastille({ x: depart.x + dx, y: depart.y + dy }, bornesRef.current);
      pos.current = cible;
      retenirPositionPastille(cible);
      setPrise(false);
      if (reduitRef.current !== false) {
        pan.setValue(cible);
        priseAnim.setValue(0);
        return;
      }
      // 12 décembre 2026 (fluidité 120 Hz) : l'aimant et le grossissement tournent sur le fil natif
      Animated.spring(pan, { toValue: cible, damping: 20, stiffness: 240, mass: 0.8, useNativeDriver: true }).start();
      Animated.timing(priseAnim, { toValue: 0, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      // le doigt qui bouge prend la pastille, même parti d'un bouton : le bouton est annulé, jamais touché
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > SEUIL || Math.abs(g.dy) > SEUIL,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > SEUIL || Math.abs(g.dy) > SEUIL,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        pan.stopAnimation();
        depart = pos.current;
        setPrise(true);
        impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
        if (reduitRef.current !== false) priseAnim.setValue(1);
        else Animated.timing(priseAnim, { toValue: 1, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      },
      onPanResponderMove: (_, g) => {
        pan.setValue(bornerPastille({ x: depart.x + g.dx, y: depart.y + g.dy }, bornesRef.current));
      },
      onPanResponderRelease: (_, g) => lacher(g.dx, g.dy),
      onPanResponderTerminate: (_, g) => lacher(g.dx, g.dy),
    });
  }, [pan, priseAnim]);

  // ── pouls des 10 dernières secondes : un halo qui s'ouvre autour de l'anneau ──
  const pouls = useRef(new Animated.Value(0)).current;
  const poulsOn = etat === 'alerte' && mouvementReduit === false;
  useEffect(() => {
    if (!poulsOn) {
      pouls.setValue(0);
      return;
    }
    const boucle = Animated.loop(Animated.timing(pouls, { toValue: 1, duration: 1000, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    boucle.start();
    return () => boucle.stop();
  }, [poulsOn, pouls]);

  const R = (ANNEAU - TRAIT) / 2;
  const tour = 2 * Math.PI * R;
  const echellePrise = priseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });
  // l'ombre suit la prise (une ombre ne s'anime pas sur le fil natif ; l'écart est trop court pour se voir)
  const ombre = prise ? 0.24 : 0.14;

  const onLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 0 && Math.abs(h - hauteur) > 1) setHauteur(h);
  };

  const pastille = (signe: 'moins' | 'plus') => (
    <Pressable
      onPress={() => onAdd(signe === 'plus' ? 15 : -15)}
      accessibilityRole="button"
      accessibilityLabel={signe === 'plus' ? traduire('Ajouter 15 secondes de repos') : traduire('Enlever 15 secondes de repos')}
      style={({ pressed }) => [styles.pastille, { backgroundColor: pressed ? c.boutonAppui : 'transparent' }]}
    >
      <Svg width={9} height={9} viewBox="0 0 24 24">
        <Path d={signe === 'plus' ? 'M12 4v16M4 12h16' : 'M4 12h16'} stroke={c.chiffres} strokeWidth={3.6} strokeLinecap="round" />
      </Svg>
      <Ink size={13} weight="extraBold" color={c.chiffres} style={styles.chiffres}>15</Ink>
    </Pressable>
  );

  return (
    <Animated.View
      onLayout={onLayout}
      {...glisser.panHandlers}
      style={[
        styles.cadre,
        {
          width: largeur,
          shadowOpacity: ombre,
          transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale: echellePrise }],
        },
      ]}
    >
      <View style={[StyleSheet.absoluteFill, styles.verre, { borderColor: c.bord }]} pointerEvents="none">
        {FLOU ? <BlurView intensity={isDark ? 50 : 40} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} /> : null}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: FLOU ? c.fond : c.fond.replace(/[\d.]+\)$/, '0.97)') }]} />
      </View>
      {/* la poignée : on voit qu'elle se déplace */}
      <View pointerEvents="none" style={[styles.poignee, { backgroundColor: c.chiffres, opacity: prise ? 0.32 : 0.14 }]} />

      <View style={styles.ligne}>
        {/* l'anneau et le temps : un seul élément pour le lecteur d'écran */}
        <View style={styles.temps} accessible accessibilityRole="timer" accessibilityLabel={dit} accessibilityLiveRegion="polite">
          <View style={styles.anneau}>
            {poulsOn ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.halo,
                  {
                    borderColor: c.vif,
                    opacity: pouls.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
                    transform: [{ scale: pouls.interpolate({ inputRange: [0, 1], outputRange: [1, 1.28] }) }],
                  },
                ]}
              />
            ) : null}
            <Svg width={ANNEAU} height={ANNEAU} viewBox={`0 0 ${ANNEAU} ${ANNEAU}`} style={StyleSheet.absoluteFill}>
              <Circle cx={ANNEAU / 2} cy={ANNEAU / 2} r={R} stroke={c.piste} strokeWidth={TRAIT} fill="none" />
              <Circle
                cx={ANNEAU / 2}
                cy={ANNEAU / 2}
                r={R}
                stroke={c.vif}
                strokeWidth={TRAIT}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${tour} ${tour}`}
                strokeDashoffset={tour * (1 - (etat === 'fini' ? 1 : frac))}
                transform={`rotate(-90 ${ANNEAU / 2} ${ANNEAU / 2})`}
              />
            </Svg>
            {sablier ? (
              <Image source={sablier} style={styles.sablier} resizeMode="contain" accessibilityIgnoresInvertColors />
            ) : (
              <Svg width={20} height={20} viewBox="0 0 24 24">
                <Path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" stroke={c.profond} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
            )}
          </View>
          <View style={styles.texte}>
            <Ink size={11} weight="extraBold" color={c.profond} numberOfLines={1} style={styles.libelle}>{libelle}</Ink>
            <Ink size={26} weight="black" color={etat === 'repos' ? c.chiffres : c.profond} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.chiffres, styles.temps26]}>
              {fmtClock(left)}
            </Ink>
          </View>
        </View>

        {/* moins et plus 15 s, groupés dans une capsule */}
        <View style={[styles.capsule, { backgroundColor: c.bouton }]}>
          {pastille('moins')}
          <View style={[styles.filet, { backgroundColor: c.piste }]} />
          {pastille('plus')}
        </View>

        <Pressable
          onPress={onSkip}
          accessibilityRole="button"
          accessibilityLabel={traduire('Passer le repos')}
          style={({ pressed }) => [styles.passer, { backgroundColor: pressed ? c.vif : c.profond }]}
        >
          <Ink size={13} weight="extraBold" color={isDark ? '#10131B' : '#FFFFFF'} numberOfLines={1}>{traduire('Passer')}</Ink>
        </Pressable>

        {onAgrandir ? (
          <Pressable
            onPress={() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); onAgrandir(); }}
            accessibilityRole="button"
            accessibilityLabel={traduire('Agrandir le repos')}
            style={({ pressed }) => [styles.fleche, { backgroundColor: pressed ? c.boutonAppui : c.bouton }]}
          >
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="M6 15l6-6 6 6" stroke={c.chiffres} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Pressable>
        ) : null}
      </View>
      {changement && onChangement ? (
        <View style={styles.changement}>
          <PuceChangementPoids etat={changement} onAjouter={onChangement} couleurs={{ texte: c.chiffres, fond: c.bouton, appui: c.boutonAppui, ok: c.profond }} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cadre: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: RAYON,
    shadowColor: '#11131A',
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  verre: { borderRadius: RAYON, overflow: 'hidden', borderWidth: 1 },
  poignee: { position: 'absolute', top: 5, alignSelf: 'center', width: 26, height: 3, borderRadius: 2 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 8, paddingRight: 8, paddingTop: 8, paddingBottom: 8 },
  temps: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  anneau: { width: ANNEAU, height: ANNEAU, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: ANNEAU, height: ANNEAU, borderRadius: ANNEAU / 2, borderWidth: 2 },
  sablier: { width: 28, height: 28 },
  texte: { flex: 1, minWidth: 0 },
  libelle: { letterSpacing: 0.3 },
  chiffres: { fontVariant: ['tabular-nums'] },
  temps26: { lineHeight: 30, letterSpacing: -0.5 },
  capsule: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, height: 44, overflow: 'hidden' },
  pastille: { minWidth: 44, height: 44, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  filet: { width: StyleSheet.hairlineWidth * 2, height: 20 },
  passer: { height: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  changement: { paddingHorizontal: 8, paddingBottom: 8, marginTop: -2 },
  fleche: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
