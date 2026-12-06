/**
 * Barre de navigation v2 : 4 onglets (Accueil, Seances, Progres, Dojo) et le bouton +.
 *
 * 14 novembre 2026 (Houari : « je vois des choses entre les boutons, ça fait moche ») : verre presque opaque, voile 0,9 et flou plus fort.
 * 13 novembre 2026, barre en verre (maquette mixte.html validee par Houari) :
 * 1. Au repos : une pilule de verre (flou, blanc translucide, bordure blanche fine, ombre douce) de 14 du bord gauche
 *    a 86 du bord droit, 70 de haut ; les 4 onglets avec leur sticker (ou l'icone au trait en Encre japonaise) et le
 *    nom dessous en petit ; l'onglet ouvert en pastel (#DCE3FF) avec icone et nom bleu nuit, les autres en gris.
 *    Le + est un rond de verre separe de 62, a droite. Le point d'or du coffre reste sur Dojo.
 *    Sur Android (pas de flou fiable), un blanc a 92 %. En sombre, les memes roles avec theme.colors.
 * 2. Le + ouvre l'eventail : vibration, l'ecran se voile et se floute, la barre s'efface, le + devient bleu nuit et
 *    tourne en ×. 5 bulles sortent en arc regulier (Pesee, Muscu, Combat, Chrono, et Tout qui ouvre /ajouter).
 *    14 novembre 2026 (Houari) : l'appui simple ouvre l'eventail (avant : la page Enregistrer) ; tu touches une bulle,
 *    ou le voile ou le × pour fermer. L'appui long marche toujours : tu glisses le doigt, la bulle grossit avec une
 *    petite vibration, tu lâches dessus et c'est lance ; ailleurs, ca se ferme. Pendant la visite guidee, le + ouvre
 *    la page Enregistrer, comme la visite le raconte. Les places et les ecrans : lib/v2/nav/raccourcisPlus.ts.
 * 3. Au defilement d'une page d'onglet : la barre se replie en petite pilule de 52 (icones seules) avec un rond + de
 *    52 a cote ; elle se redeploie quand tu remontes, en haut de page, ou quand tu touches une icone.
 *    L'etat : lib/v2/nav/barreDefilement.ts. Pendant la visite guidee, la barre reste deployee.
 * Ancienne barre (pilule blanche, + au centre) : _archive_ancien_design_2026-10-09/barre_avant_verre_2026-11-13.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Image, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { selectionAsync, impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useYoroiTheme } from '../YoroiThemeProvider';
import { Ink } from './Ink';
import { TourAnchor } from '@/components/yoroi/v2/tour/TourAnchor';
import { useVisiteEnCours } from '@/components/yoroi/v2/tour/VisiteGuidee';
import { traduire } from '@/lib/i18n/tr';
import { useIllustrations, type NomSticker } from '@/components/yoroi/v2/stickers';
import { useCoffrePret } from '@/components/yoroi/v2/dojo/useCoffrePret';
import { changementDOnglet, deplierBarre, useBarreRepliee } from '@/lib/v2/nav/barreDefilement';
import { FeuillePlus } from '@/components/yoroi/v2/plus/FeuillePlus';
import { TAILLE_BULLE, bulleSousLeDoigt, positionsBulles, routeRaccourci, type IdRaccourci } from '@/lib/v2/nav/raccourcisPlus';
import { getEspace } from '@/lib/v2/espace';

/*
 * 6 décembre 2026 (règle 4 de la vidéo « app premium », Houari : « regarde les packs gratuits sur heroicons.com ») :
 * un seul style. Au repos, l'icône au trait ; l'onglet où tu es, la même icône PLEINE : tu sais où tu es sans lire.
 * Accueil, Progrès et Amis viennent de Heroicons v2 (licence MIT, home, chart-bar, user-group) ; Séances (haltère) et
 * Dojo (torii) sont dessinés dans le même esprit (grille 24, bouts arrondis), Heroicons n'en a pas.
 */
type IconeOnglet = { label: string; d: string[]; plein: string[]; join?: boolean; sticker: NomSticker };
const ICONS: Record<string, IconeOnglet> = {
  index: {
    label: traduire('Accueil'),
    d: ['m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25'],
    plein: ['M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z', 'm12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z'],
    join: true,
    sticker: 'torii',
  },
  seances: {
    label: traduire('Séances'),
    d: ['M5.5 6.5h1.25c.55 0 1 .45 1 1v9c0 .55-.45 1-1 1H5.5c-.55 0-1-.45-1-1v-9c0-.55.45-1 1-1ZM17.25 6.5h1.25c.55 0 1 .45 1 1v9c0 .55-.45 1-1 1h-1.25c-.55 0-1-.45-1-1v-9c0-.55.45-1 1-1ZM7.75 12h8.5M4.5 9.5H3.25v5H4.5M19.5 9.5h1.25v5H19.5'],
    plein: ['M5.5 6h1.5a1.25 1.25 0 0 1 1.25 1.25v9.5A1.25 1.25 0 0 1 7 18H5.5a1.25 1.25 0 0 1-1.25-1.25v-9.5A1.25 1.25 0 0 1 5.5 6Z', 'M17 6h1.5a1.25 1.25 0 0 1 1.25 1.25v9.5A1.25 1.25 0 0 1 18.5 18H17a1.25 1.25 0 0 1-1.25-1.25v-9.5A1.25 1.25 0 0 1 17 6Z', 'M2.75 9h.75a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-.75.75h-.75A.75.75 0 0 1 2 14.25v-4.5A.75.75 0 0 1 2.75 9Z', 'M20.5 9h.75a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-.75.75h-.75a.75.75 0 0 1-.75-.75v-4.5A.75.75 0 0 1 20.5 9Z', 'M8.25 11h7.5v2h-7.5Z'],
    join: true,
    sticker: 'musculation',
  },
  progres: {
    label: traduire('Progrès'),
    d: ['M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z'],
    plein: ['M18.375 2.25c-1.035 0-1.875.84-1.875 1.875v15.75c0 1.035.84 1.875 1.875 1.875h.75c1.035 0 1.875-.84 1.875-1.875V4.125c0-1.036-.84-1.875-1.875-1.875h-.75ZM9.75 8.625c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v11.25c0 1.035-.84 1.875-1.875 1.875h-.75a1.875 1.875 0 0 1-1.875-1.875V8.625ZM3 13.125c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v6.75c0 1.035-.84 1.875-1.875 1.875h-.75A1.875 1.875 0 0 1 3 19.875v-6.75Z'],
    join: true,
    sticker: 'bilan',
  },
  amis: {
    label: traduire('Amis'),
    d: ['M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z'],
    plein: ['M8.25 6.75a3.75 3.75 0 1 1 7.5 0 3.75 3.75 0 0 1-7.5 0ZM15.75 9.75a3 3 0 1 1 6 0 3 3 0 0 1-6 0ZM2.25 9.75a3 3 0 1 1 6 0 3 3 0 0 1-6 0ZM6.31 15.117A6.745 6.745 0 0 1 12 12a6.745 6.745 0 0 1 6.709 7.498.75.75 0 0 1-.372.568A12.696 12.696 0 0 1 12 21.75c-2.305 0-4.47-.612-6.337-1.684a.75.75 0 0 1-.372-.568 6.787 6.787 0 0 1 1.019-4.38Z', 'M5.082 14.254a8.287 8.287 0 0 0-1.308 5.135 9.687 9.687 0 0 1-1.764-.44l-.115-.04a.563.563 0 0 1-.373-.487l-.01-.121a3.75 3.75 0 0 1 3.57-4.047ZM20.226 19.389a8.287 8.287 0 0 0-1.308-5.135 3.75 3.75 0 0 1 3.57 4.047l-.01.121a.563.563 0 0 1-.373.486l-.115.04c-.567.2-1.156.349-1.764.441Z'],
    join: true,
    sticker: 'groupe',
  },
  dojo: {
    label: traduire('Dojo'),
    d: ['M3.5 4.75h17M5.25 9.25h13.5M7.25 4.75V20.5M16.75 4.75V20.5'],
    plein: ['M3.5 3.75h17a1.5 1.5 0 0 1 0 3h-17a1.5 1.5 0 0 1 0-3Z', 'M5 8.5h14a.875.875 0 0 1 0 1.75H5A.875.875 0 0 1 5 8.5Z', 'M6.25 6.75h2v13.5a1 1 0 0 1-2 0Z', 'M15.75 6.75h2v13.5a1 1 0 0 1-2 0Z'],
    join: true,
    sticker: 'kabuto',
  },
};
/** Un nom d'onglet long (plus de 9 lettres) s'ecrit un peu plus petit */
export function libelleLong(l: string): boolean {
  return l.length > 9;
}
const ONGLETS = ['index', 'seances', 'progres', 'amis', 'dojo'];

/** Les bulles du + : sticker et nom (mots deja traduits) */
const BULLES: Record<IdRaccourci, { sticker: NomSticker; nom: () => string; a11y: () => string }> = {
  pesee: { sticker: 'balance', nom: () => traduire('Pesée'), a11y: () => traduire('Ta pesée du jour') },
  muscu: { sticker: 'musculation', nom: () => traduire('Muscu'), a11y: () => traduire('Musculation') },
  combat: { sticker: 'gants', nom: () => traduire('Combat'), a11y: () => traduire('Démarrer une séance de combat') },
  chrono: { sticker: 'chrono', nom: () => traduire('Chrono'), a11y: () => traduire('Rounds de combat') },
  tout: { sticker: 'etincelles', nom: () => traduire('Tout'), a11y: () => traduire("Enregistrer une séance, une pesée ou une mesure") },
};

// Mesures de la maquette
// 7 décembre 2026 (Houari : « comme INRO, avec la vague, et l'agrandir ») : 70 devient 78
const HAUT = 78;
// 6 décembre 2026 (Houari : « le + plus gros, en bleu, qu'on le voie bien ») : 66 au lieu de 62, bleu plein
const ROND = 66;
/** 7 décembre 2026 : des bouts moins ronds, pour que la bosse des onglets du bord se pose à plat (comme INRO) */
const RAYON_BARRE = 26;
const BORD = 14;
const DROITE_PILULE = 90;
const MINI_HAUT = 52;
const MINI_ICONE = 42;
const MINI_ECART = 4;
const MINI_LARGEUR = ONGLETS.length * MINI_ICONE + (ONGLETS.length - 1) * MINI_ECART + 2 * 6 + 2;
const MINI_ESPACE = 10;
const MINI_GROUPE = MINI_LARGEUR + MINI_ESPACE + MINI_HAUT;
/** Appui long sur le + */
const APPUI_LONG = 300;

export const INK_TAB_BAR_SPACE = HAUT + 22 + 20;

/** Le flou du verre : iOS (et le rendu web) ; Android garde un blanc presque opaque */
const FLOU = Platform.OS === 'ios' || Platform.OS === 'web';

/** Une couleur #RRGGBB avec une opacite */
function opacite(hex: string, a: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

type Props = BottomTabBarProps & { onPressAdd: () => void };

/** Le fond de verre d'une forme : flou et voile blanc, ou blanc a 92 % sans flou */
function Verre({ rayon, sombre, surface, voile = 0.9 }: { rayon: number; sombre: boolean; surface: string; voile?: number }) {
  if (!FLOU) return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: rayon, backgroundColor: opacite(surface, 0.92) }]} />;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: rayon, overflow: 'hidden' }]}>
      <BlurView intensity={sombre ? 60 : 50} tint={sombre ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: opacite(surface, sombre ? Math.min(voile + 0.06, 0.96) : voile) }]} />
    </View>
  );
}

/*
 * 7 décembre 2026 (Houari : « fais-moi comme INRO, avec la vague quand un onglet est sélectionné, et agrandis-la »).
 * Repris de la barre d'INRO (components/BarreBpm.tsx) : plus de pastille sous l'onglet ouvert. Le bord de la barre
 * se soulève en une bosse douce au-dessus de lui, de la même couleur, avec le même contour ; son icône pleine, en
 * couleur, grossit et monte dans la bosse ; son nom passe en couleur. Les autres restent au trait, en gris.
 * Avec « Réduire les animations », tout se pose d'un coup, sans glisser.
 */
const BOSSE_L = 64;
const BOSSE_H = 18;
const BOSSE_PIED = 4;
const BOSSE_COURBE = `C 14 ${BOSSE_H} 12 0 ${BOSSE_L / 2} 0 C ${BOSSE_L - 12} 0 ${BOSSE_L - 14} ${BOSSE_H} ${BOSSE_L} ${BOSSE_H}`;
/** L'écart entre le haut de la barre et le haut de la zone d'un onglet (la zone fait HAUT - 12, centrée) */
const ECART_HAUT = 6;

function Bosse({ actif, fond, trait }: { actif: boolean; fond: string; trait: string }) {
  const reduit = useReducedMotion();
  const v = useSharedValue(actif ? 1 : 0);
  useEffect(() => {
    v.value = reduit ? (actif ? 1 : 0) : withTiming(actif ? 1 : 0, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [actif, reduit, v]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(v.value, [0, 1], [BOSSE_H + BOSSE_PIED, 0]) }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -(ECART_HAUT + BOSSE_H + 1), left: '50%', marginLeft: -BOSSE_L / 2, width: BOSSE_L, height: BOSSE_H + BOSSE_PIED, overflow: 'hidden' }}>
      <Animated.View style={st}>
        <Svg width={BOSSE_L} height={BOSSE_H + BOSSE_PIED}>
          <Path d={`M 0 ${BOSSE_H} ${BOSSE_COURBE} L ${BOSSE_L} ${BOSSE_H + BOSSE_PIED} L 0 ${BOSSE_H + BOSSE_PIED} Z`} fill={fond} />
          <Path d={`M 0 ${BOSSE_H + 0.5} ${BOSSE_COURBE}`} stroke={trait} strokeWidth={1} fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** L'icône de l'onglet ouvert grossit et monte dans la bosse, en douceur, sans rebond */
function Grossit({ actif, children }: { actif: boolean; children: React.ReactNode }) {
  const reduit = useReducedMotion();
  const v = useSharedValue(actif ? 1 : 0);
  useEffect(() => {
    v.value = reduit ? (actif ? 1 : 0) : withTiming(actif ? 1 : 0, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [actif, reduit, v]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(v.value, [0, 1], [0, -12]) }, { scale: interpolate(v.value, [0, 1], [1, 1.5]) }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

export function InkTabBar({ state, navigation, onPressAdd }: Props) {
  const { theme, isDark } = useYoroiTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: W, height: Hfenetre } = useWindowDimensions();
  // 5 décembre 2026 (Houari) : la barre descend un peu vers le bas de l'écran
  const bottom = Math.max(insets.bottom - 22, 0) + 10;
  const illus = useIllustrations();
  // 2 novembre 2026 : un point d'or sur l'onglet Dojo quand le coffre du jour attend (aucun chiffre)
  const coffrePret = useCoffrePret();
  const reduit = useReducedMotion();
  const visite = useVisiteEnCours();
  const replieDemande = useBarreRepliee();
  // pendant la visite guidee, la barre reste deployee (ses ancres doivent rester en place)
  const repliee = replieDemande && !visite;

  // ====== l'eventail du + ======
  const [ouvert, setOuvert] = useState(false);
  const [voile, setVoile] = useState(false);
  const [survol, setSurvol] = useState<IdRaccourci | null>(null);
  const ouvertRef = useRef(false);
  const survolRef = useRef<IdRaccourci | null>(null);
  const favorisRef = useRef<string[]>([]);
  const [H, setH] = useState(Hfenetre);

  const repli = useSharedValue(repliee ? 1 : 0);
  const eventail = useSharedValue(0);
  const appui = useSharedValue(0);

  // un autre onglet : la barre se redeploie
  useEffect(() => {
    changementDOnglet();
  }, [state.index]);

  useEffect(() => {
    repli.value = withTiming(repliee ? 1 : 0, { duration: reduit ? 120 : 280, easing: Easing.out(Easing.cubic) });
  }, [repliee, reduit, repli]);

  // le centre de l'eventail : le + a sa place au repos (depuis le bord gauche, et depuis le bas). Ouvrir l'eventail
  // redeploie la barre : le + y revient, l'arc tient toujours dans l'ecran
  const plusX = W - BORD - ROND / 2;
  const plusBas = bottom + HAUT / 2;
  const positions = useMemo(() => positionsBulles(W), [W]);
  const decaleX = W / 2 - MINI_GROUPE / 2 + MINI_LARGEUR + MINI_ESPACE + MINI_HAUT / 2 - (W - BORD - ROND / 2);
  const decaleY = HAUT / 2 - (2 + MINI_HAUT / 2);

  const ouvrir = useCallback(() => {
    if (ouvertRef.current) return;
    ouvertRef.current = true;
    survolRef.current = null;
    setSurvol(null);
    setOuvert(true);
    setVoile(true);
    deplierBarre();
    impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
    eventail.value = withTiming(1, { duration: reduit ? 120 : 200 });
    getEspace()
      .then((e) => {
        favorisRef.current = e?.sportsFavoris ?? [];
      })
      .catch(() => {});
  }, [eventail, reduit]);

  const fermer = useCallback(() => {
    if (!ouvertRef.current) return;
    ouvertRef.current = false;
    survolRef.current = null;
    setSurvol(null);
    setOuvert(false);
    eventail.value = withTiming(0, { duration: reduit ? 100 : 180 });
    setTimeout(() => setVoile(false), reduit ? 110 : 200);
  }, [eventail, reduit]);

  const lancer = useCallback(
    (id: IdRaccourci) => {
      impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
      fermer();
      // Tout : la page Ajouter, comme le + d'avant
      if (id === 'tout') return onPressAdd();
      const r = routeRaccourci(id, favorisRef.current);
      router.push((r.params ? { pathname: r.pathname, params: r.params } : r.pathname) as any);
    },
    [fermer, router, onPressAdd],
  );

  // retour Android : ferme l'eventail
  useEffect(() => {
    if (!ouvert) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      fermer();
      return true;
    });
    return () => sub.remove();
  }, [ouvert, fermer]);

  const suivreDoigt = useCallback(
    (x: number, y: number) => {
      if (!ouvertRef.current) return;
      const id = bulleSousLeDoigt(x - plusX, y - (H - plusBas), W);
      if (id !== survolRef.current) {
        survolRef.current = id;
        setSurvol(id);
        if (id) selectionAsync().catch(() => {});
      }
    },
    [plusX, plusBas, H, W],
  );

  // l'appui simple : l'eventail s'ouvre, ou se ferme (le ×) ; pendant la visite guidee, la page Enregistrer
  const appuiSimple = useCallback(() => {
    if (visite) {
      impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
      onPressAdd();
    } else if (ouvertRef.current) {
      selectionAsync().catch(() => {});
      fermer();
    } else ouvrir();
  }, [visite, onPressAdd, fermer, ouvrir]);
  const glisseActif = useRef(false);

  const geste = useMemo(() => {
    const tap = Gesture.Tap()
      .runOnJS(true)
      .maxDuration(APPUI_LONG)
      .onBegin(() => {
        appui.value = withTiming(1, { duration: 90 });
      })
      .onEnd((_e, ok) => {
        if (ok) appuiSimple();
      })
      .onFinalize(() => {
        appui.value = withTiming(0, { duration: 140 });
      });
    const glisse = Gesture.Pan()
      .runOnJS(true)
      // 6 décembre 2026 : plus d'éventail à glisser, la feuille s'ouvre d'un toucher
      .enabled(false)
      .activateAfterLongPress(APPUI_LONG)
      .onStart((e) => {
        glisseActif.current = true;
        ouvrir();
        suivreDoigt(e.absoluteX, e.absoluteY);
      })
      .onUpdate((e) => suivreDoigt(e.absoluteX, e.absoluteY))
      .onFinalize(() => {
        appui.value = withTiming(0, { duration: 140 });
        // un appui court n'active pas le glissement : c'est l'appui simple qui decide
        if (!glisseActif.current) return;
        glisseActif.current = false;
        if (!ouvertRef.current) return;
        const id = survolRef.current;
        if (id) lancer(id);
        else fermer();
      });
    return Gesture.Race(glisse, tap);
  }, [appui, appuiSimple, visite, ouvrir, suivreDoigt, lancer, fermer]);

  // ====== styles animes ======
  const styleBarre = useAnimatedStyle(() => ({
    opacity: (1 - repli.value) * (1 - eventail.value),
    transform: [{ translateY: interpolate(repli.value, [0, 1], [0, 10]) }, { scale: interpolate(repli.value, [0, 1], [1, 0.92]) }],
  }));
  const styleMini = useAnimatedStyle(() => ({
    opacity: repli.value * (1 - eventail.value),
    transform: [{ translateY: interpolate(repli.value, [0, 1], [8, 0]) }, { scale: interpolate(repli.value, [0, 1], [0.9, 1]) }],
  }));
  const stylePlus = useAnimatedStyle(() => ({
    transform: [
      { translateX: repli.value * decaleX },
      { translateY: repli.value * decaleY },
      { scale: interpolate(repli.value, [0, 1], [1, MINI_HAUT / ROND]) * (1 - appui.value * 0.06) },
    ],
  }));
  // 6 décembre 2026 : le + reste bleu plein, ouvert ou fermé
  const styleNuit = useAnimatedStyle(() => ({ opacity: 1 }));
  const styleCroix = useAnimatedStyle(() => ({ transform: [{ rotate: `${eventail.value * 45}deg` }] }));
  const stylePlusClair = useAnimatedStyle(() => ({ opacity: 1 - eventail.value }));
  const styleVoile = useAnimatedStyle(() => ({ opacity: eventail.value }));

  const onPressOnglet = (index: number) => {
    const route = state.routes[index];
    const focused = state.index === index;
    selectionAsync().catch(() => {});
    deplierBarre();
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
  };

  const icone = (name: string, focused: boolean, taille: number) => {
    const icon = ICONS[name];
    // 4 décembre 2026, Houari : « enlève les stickers sur les boutons de la barre, fais un truc simple ».
    // Toujours l'icône au trait, comme en Encre japonaise ; les stickers restent dans les bulles du +.
    return (
      <Svg width={taille * 0.66} height={taille * 0.66} viewBox="0 0 24 24" fill="none">
        {focused
          ? icon.plein.map((d) => <Path key={d} d={d} fill={couleurActive} fillRule="evenodd" clipRule="evenodd" />)
          : icon.d.map((d) => (
              <Path key={d} d={d} stroke={c.textSecondary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin={icon.join ? 'round' : undefined} />
            ))}
      </Svg>
    );
  };

  const pastel = opacite(c.primary, 0.9);
  // l'onglet ouvert, en couleur (bleu de la marque en clair, bleu pâle en sombre)
  const couleurActive = isDark ? '#A9BBFF' : c.accent;
  const traitBarre = isDark ? c.border : opacite(c.accent, 0.16);
  const bordVerre = isDark ? c.border : 'rgba(255,255,255,0.85)';
  const ombre = isDark ? c.shadow : c.accent;

  const renderTab = (name: string) => {
    const index = state.routes.findIndex((r) => r.name === name);
    if (index < 0) return null;
    const focused = state.index === index;
    const icon = ICONS[name];
    const point = name === 'dojo' && coffrePret && !focused;
    const nom = traduire(icon.label);
    return (
      <TourAnchor key={name} id={`onglet.${name}`} rayon={24} style={styles.ancre}>
        <Pressable
          onPress={() => onPressOnglet(index)}
          accessibilityRole="tab"
          accessibilityLabel={point ? traduire('Dojo, ton coffre est prêt') : nom}
          accessibilityState={{ selected: focused }}
          style={styles.tabZone}
          hitSlop={4}
        >
          {/* 7 décembre 2026 (Houari, comme INRO) : la bosse de la barre au-dessus de l'onglet ouvert */}
          <Bosse actif={focused && !repliee} fond={c.surface} trait={traitBarre} />
          <View style={styles.tab}>
            <Grossit actif={focused}>
              {icone(name, focused, 40)}
              {point ? <View pointerEvents="none" style={[styles.point, { backgroundColor: c.gold, borderColor: c.surface }]} /> : null}
            </Grossit>
            {/* le nom toujours en entier, dans toutes les langues : un nom long s'ecrit plus petit, et peut encore se reduire */}
            <Ink size={libelleLong(nom) ? 10.5 : 12.5} weight="black" color={focused ? couleurActive : c.textSecondary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.nom}>
              {nom}
            </Ink>
          </View>
        </Pressable>
      </TourAnchor>
    );
  };

  const renderMini = (name: string) => {
    const index = state.routes.findIndex((r) => r.name === name);
    if (index < 0) return null;
    const focused = state.index === index;
    const point = name === 'dojo' && coffrePret && !focused;
    return (
      <Pressable
        key={name}
        onPress={() => onPressOnglet(index)}
        accessibilityRole="tab"
        accessibilityLabel={point ? traduire('Dojo, ton coffre est prêt') : traduire(ICONS[name].label)}
        accessibilityState={{ selected: focused }}
        style={[styles.miniIcone, focused ? { backgroundColor: pastel } : null]}
        hitSlop={3}
      >
        {icone(name, focused, 28)}
        {point ? <View pointerEvents="none" style={[styles.pointMini, { backgroundColor: c.gold, borderColor: c.surface }]} /> : null}
      </Pressable>
    );
  };

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill} onLayout={(e) => setH(e.nativeEvent.layout.height || Hfenetre)}>
      {/* 2. le voile de l'eventail : l'ecran se floute ; le toucher ferme */}
      {voile ? (
        <Animated.View style={[StyleSheet.absoluteFill, styleVoile]} pointerEvents={ouvert ? 'auto' : 'none'}>
          {FLOU ? <BlurView intensity={14} tint="dark" style={StyleSheet.absoluteFill} /> : null}
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: FLOU ? 'rgba(27,31,59,0.30)' : 'rgba(27,31,59,0.55)' }]} onPress={fermer} accessibilityRole="button" accessibilityLabel={traduire('Fermer')} />
        </Animated.View>
      ) : null}

      {/* 1. la barre de verre, au repos */}
      <Animated.View pointerEvents={repliee || ouvert ? 'none' : 'box-none'} style={[styles.barre, { bottom, left: BORD, right: DROITE_PILULE }, styleBarre]}>
        <View style={[styles.ombre, { shadowColor: ombre, borderRadius: RAYON_BARRE }]}>
          <TourAnchor id="onglet.barre" rayon="rond" style={[styles.pilule, { borderColor: traitBarre }]}>
            <Verre rayon={RAYON_BARRE} sombre={isDark} surface={c.surface} />
            {ONGLETS.map(renderTab)}
          </TourAnchor>
        </View>
      </Animated.View>

      {/* 3. la barre repliee, au defilement */}
      <Animated.View
        pointerEvents={repliee && !ouvert ? 'box-none' : 'none'}
        accessibilityElementsHidden={!repliee}
        importantForAccessibility={repliee ? 'auto' : 'no-hide-descendants'}
        style={[styles.mini, { bottom: bottom + 2, left: W / 2 - MINI_GROUPE / 2, width: MINI_LARGEUR }, styleMini]}
      >
        <View style={[styles.ombre, { shadowColor: ombre, borderRadius: MINI_HAUT / 2 }]}>
          <View style={[styles.miniPilule, { borderColor: bordVerre }]}>
            <Verre rayon={MINI_HAUT / 2} sombre={isDark} surface={c.surface} />
            {ONGLETS.map(renderMini)}
          </View>
        </View>
      </Animated.View>

      {/* 2. les bulles de l'eventail */}
      {/* 6 décembre 2026 (maquette 10A) : la feuille « Qu'est-ce que tu fais ? » remplace l'éventail de bulles */}
      {ouvert ? (
        <FeuillePlus
          bas={bottom + HAUT + 12}
          onLancer={lancer}
          onAller={(r) => {
            impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
            fermer();
            router.push((r.params ? { pathname: r.pathname, params: r.params } : r.pathname) as any);
          }}
          onTout={() => {
            fermer();
            onPressAdd();
          }}
        />
      ) : null}

      {/* le + : rond de verre a droite ; appui court /ajouter, appui long l'eventail */}
      <Animated.View style={[styles.plusPlace, { bottom: bottom + (HAUT - ROND) / 2, right: BORD }, stylePlus]}>
        <TourAnchor id="onglet.plus" rayon="rond" style={styles.plusAncre}>
          <GestureDetector gesture={geste}>
            <View
              accessible
              accessibilityRole="button"
              accessibilityLabel={traduire("Enregistrer une séance, une pesée ou une mesure")}
              accessibilityHint={visite ? undefined : ouvert ? traduire('Fermer') : traduire('Ouvre « Qu’est-ce que tu fais ? » : ta séance du jour, la pesée, le combat, le cardio et plus')}
              accessibilityState={{ expanded: ouvert }}
              accessibilityActions={[{ name: 'activate' }, { name: 'raccourcis', label: traduire('Raccourcis') }]}
              onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'raccourcis' && !visite) ouvrir();
                else appuiSimple();
              }}
              style={[styles.ombre, styles.plus, { shadowColor: ombre }]}
            >
              <View style={[StyleSheet.absoluteFill, styles.plusBord, { borderColor: bordVerre }]}>
                <Verre rayon={ROND / 2} sombre={isDark} surface={c.surface} />
              </View>
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: ROND / 2, backgroundColor: c.accent }, styleNuit]} />
              <Animated.View pointerEvents="none" style={styleCroix}>
                <Animated.View style={stylePlusClair}>
                  <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 5v14M5 12h14" stroke={c.onPrimary} strokeWidth={2.4} strokeLinecap="round" />
                  </Svg>
                </Animated.View>
                <Animated.View style={[StyleSheet.absoluteFill, styleNuit]}>
                  <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
                    <Path d="M12 5v14M5 12h14" stroke={c.onAccent} strokeWidth={2.4} strokeLinecap="round" />
                  </Svg>
                </Animated.View>
              </Animated.View>
            </View>
          </GestureDetector>
        </TourAnchor>
      </Animated.View>
    </View>
  );
}

/** Une bulle de l'eventail : verre, sticker et nom ; elle sort du + en ressort (un fondu si moins d'animations) */
function Bulle(p: {
  id: IdRaccourci;
  rang: number;
  gauche: number;
  bas: number;
  dx: number;
  dy: number;
  ouvert: boolean;
  choisie: boolean;
  reduit: boolean;
  sombre: boolean;
  surface: string;
  img: any;
  texte: string;
  onPress: () => void;
}) {
  const sortie = useSharedValue(0);
  const prise = useSharedValue(0);
  useEffect(() => {
    if (p.ouvert) sortie.value = p.reduit ? withTiming(1, { duration: 150 }) : withDelay(p.rang * 40, withSpring(1, { damping: 14, stiffness: 190, mass: 0.8 }));
    else sortie.value = withTiming(0, { duration: p.reduit ? 100 : 150 });
  }, [p.ouvert, p.reduit, p.rang, sortie]);
  useEffect(() => {
    prise.value = p.reduit ? (p.choisie ? 1 : 0) : withSpring(p.choisie ? 1 : 0, { damping: 15, stiffness: 260 });
  }, [p.choisie, p.reduit, prise]);
  const style = useAnimatedStyle(() => {
    const s = sortie.value;
    const o = Math.min(1, Math.max(0, s));
    if (p.reduit) return { opacity: o, transform: [{ scale: 1 + prise.value * 0.14 }] };
    return {
      opacity: o,
      transform: [{ translateX: (1 - s) * -p.dx }, { translateY: (1 - s) * -p.dy }, { scale: (0.4 + 0.6 * s) * (1 + prise.value * 0.14) }],
    };
  });
  const b = BULLES[p.id];
  return (
    <Animated.View pointerEvents={p.ouvert ? 'box-none' : 'none'} style={[styles.bulle, { left: p.gauche, bottom: p.bas }, style]}>
      <Pressable onPress={p.onPress} accessibilityRole="button" accessibilityLabel={b.a11y()} style={[styles.bulleVerre, p.choisie ? styles.bulleChoisie : null]}>
        <Verre rayon={26} sombre={p.sombre} surface={p.surface} voile={0.75} />
        <Image source={p.img} style={styles.bulleSticker} resizeMode="contain" accessibilityIgnoresInvertColors />
        {/* 14 novembre 2026 : le nom dans la bulle ; dessous, il touchait la bulle voisine dans l'arc a 5 bulles */}
        <Ink size={11} weight="black" color={p.texte} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.bulleNom}>
          {b.nom()}
        </Ink>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  barre: { position: 'absolute', height: HAUT },
  pilule: {
    height: HAUT,
    borderRadius: RAYON_BARRE,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
  },
  ombre: {
    backgroundColor: 'transparent',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 10,
  },
  ancre: { flex: 1, height: HAUT - 12, marginHorizontal: 1 },
  tab: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, gap: 3 },
  tabZone: { flex: 1, alignItems: 'stretch', justifyContent: 'center' },
  nom: { maxWidth: '100%', textAlign: 'center' },
  point: { position: 'absolute', top: -3, right: -5, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
  mini: { position: 'absolute', height: MINI_HAUT },
  miniPilule: {
    height: MINI_HAUT,
    borderRadius: MINI_HAUT / 2,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: MINI_ECART,
    paddingHorizontal: 6,
  },
  miniIcone: { width: MINI_ICONE, height: MINI_ICONE, borderRadius: MINI_ICONE / 2, alignItems: 'center', justifyContent: 'center' },
  pointMini: { position: 'absolute', top: 2, right: 2, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  plusPlace: { position: 'absolute', width: ROND, height: ROND },
  plusAncre: { width: ROND, height: ROND },
  plus: { width: ROND, height: ROND, borderRadius: ROND / 2, alignItems: 'center', justifyContent: 'center' },
  plusBord: { borderRadius: ROND / 2, borderWidth: 1 },
  bulle: { position: 'absolute', width: TAILLE_BULLE, alignItems: 'center' },
  bulleVerre: {
    width: TAILLE_BULLE,
    height: TAILLE_BULLE,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
  bulleChoisie: { borderWidth: 4, borderColor: '#FFFFFF' },
  bulleSticker: { width: 40, height: 40, marginTop: 2 },
  bulleNom: { maxWidth: TAILLE_BULLE - 10, textAlign: 'center', marginTop: 1 },
});
