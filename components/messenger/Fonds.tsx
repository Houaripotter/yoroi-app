/**
 * components/messenger/Fonds.tsx : les fonds de conversation (14 novembre 2026)
 *
 * Comme le bouton « Fonds » d'époque, avec des fonds dessinés pour YOROI :
 * dégradés pastel et motifs simples (ciel, nuit étoilée, cœurs, pois,
 * carreaux, couloir d'hôpital...). Jamais de fond sombre.
 *
 * Le fond choisi est gardé dans le téléphone, conversation par conversation,
 * et n'est visible que de toi. Un voile blanc garde le texte lisible.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, Pattern, Polygon, Rect } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { H, M, P, R, vivants } from './habillage';
import { aTraduire } from '@/lib/i18n/marqueur';

type Motif = 'aucun' | 'nuages' | 'etoiles' | 'coeurs' | 'pois' | 'carreaux' | 'couloir' | 'vagues' | 'fleurs';

export type Fond = {
  id: string;
  nom: string;
  couleurs: [string, string, ...string[]];
  motif: Motif;
  /** la couleur du motif */
  encre?: string;
  /** le voile blanc posé par-dessus, pour la lisibilité */
  voile: number;
  /** 15 novembre 2026 : un fond qui bouge, comme les fonds animés d'époque */
  anime?: Anime;
};

type Anime = 'eau' | 'bulles' | 'neige' | 'coeurs' | 'etoiles';

export const FONDS: Fond[] = [
  { id: 'ciel', nom: 'Ciel', couleurs: ['#B9DEFF', '#E4F2FF', '#F6FBFF'], motif: 'nuages', encre: '#FFFFFF', voile: 0.25 },
  { id: 'nuit', nom: aTraduire('Nuit étoilée'), couleurs: ['#BEC6E1', '#D5DBED', '#EAEDF7'], motif: 'etoiles', encre: '#FFF6C8', voile: 0.3 },
  { id: 'coeurs', nom: aTraduire('Cœurs'), couleurs: ['#FFD9E6', '#FFEDF3'], motif: 'coeurs', encre: '#FF9EBB', voile: 0.35 },
  { id: 'pois', nom: 'Pois', couleurs: ['#FFEFC9', '#FFF8E6'], motif: 'pois', encre: '#F7C873', voile: 0.3 },
  { id: 'carreaux', nom: 'Carreaux', couleurs: ['#E2F5E8', '#F2FBF5'], motif: 'carreaux', encre: '#9ED9B2', voile: 0.3 },
  { id: 'couloir', nom: aTraduire('Couloir de garde'), couleurs: ['#DDEFF1', '#EEF7F8', '#F8FCFC'], motif: 'couloir', encre: '#9CC7CC', voile: 0.42 },
  { id: 'vagues', nom: 'Lagon', couleurs: ['#CDEFF2', '#E9FAFB'], motif: 'vagues', encre: '#8FD6DE', voile: 0.3 },
  { id: 'fleurs', nom: 'Fleurs', couleurs: ['#DEE5ED', '#F1F4F7'], motif: 'fleurs', encre: '#B2BECE', voile: 0.3 },
  { id: 'lavande', nom: 'Brume', couleurs: ['#DAE2EB', '#FCE6F1'], motif: 'aucun', voile: 0.2 },
  { id: 'arcenciel', nom: 'Arc-en-ciel', couleurs: ['#FFE0E6', '#FFF1D6', '#E2F7E1', '#DDEBFF', '#DEE5ED'], motif: 'aucun', voile: 0.25 },
  { id: 'peche', nom: aTraduire('Pêche'), couleurs: ['#FFE1CF', '#FFF3EA'], motif: 'aucun', voile: 0.2 },
  { id: 'menthe', nom: 'Menthe', couleurs: ['#D4F5E6', '#F1FCF7'], motif: 'aucun', voile: 0.2 },
  // 15 novembre 2026 : les fonds animés
  { id: 'etang', nom: aTraduire('Étang (animé)'), couleurs: ['#BDE8F2', '#DDF4FA', '#F0FBFD'], motif: 'aucun', voile: 0.12, anime: 'eau' },
  { id: 'bulles', nom: aTraduire('Bulles (animé)'), couleurs: ['#CFE4FF', '#EAF3FF'], motif: 'aucun', voile: 0.15, anime: 'bulles' },
  { id: 'neige', nom: aTraduire('Neige (animé)'), couleurs: ['#D5E2F3', '#F1F6FC'], motif: 'aucun', voile: 0.1, anime: 'neige' },
  { id: 'envol', nom: aTraduire('Cœurs (animé)'), couleurs: ['#FFDCE8', '#FFF0F5'], motif: 'aucun', voile: 0.15, anime: 'coeurs' },
  { id: 'nuitgarde', nom: aTraduire('Nuit de garde (animé)'), couleurs: ['#BFC6DE', '#E1E5F3'], motif: 'aucun', voile: 0.15, anime: 'etoiles' },
];

export const fondDe = (id: string | null | undefined) => FONDS.find((f) => f.id === id) ?? null;

const cle = (conv: string) => `inro_messenger_fond_${conv}`;

/** Le fond d'une conversation, gardé dans le téléphone */
export function useFondConversation(conv: string | undefined): [string | null, (id: string | null) => void] {
  const [fond, setFond] = useState<string | null>(null);
  useEffect(() => {
    if (!conv) return;
    let vivant = true;
    AsyncStorage.getItem(cle(conv)).then((v) => { if (vivant) setFond(v && fondDe(v) ? v : null); }).catch(() => undefined);
    return () => { vivant = false; };
  }, [conv]);
  const choisir = (id: string | null) => {
    setFond(id);
    if (!conv) return;
    if (id) void AsyncStorage.setItem(cle(conv), id).catch(() => undefined);
    else void AsyncStorage.removeItem(cle(conv)).catch(() => undefined);
  };
  return [fond, choisir];
}

/* ------------------------------------------------------------------ les motifs */
function Etoile({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  const p = `${x},${y - r} ${x + r * 0.28},${y - r * 0.28} ${x + r},${y} ${x + r * 0.28},${y + r * 0.28} ${x},${y + r} ${x - r * 0.28},${y + r * 0.28} ${x - r},${y} ${x - r * 0.28},${y - r * 0.28}`;
  return <Polygon points={p} fill={c} />;
}

function Coeur({ x, y, t, c, o = 1 }: { x: number; y: number; t: number; c: string; o?: number }) {
  const d = `M ${x} ${y + t * 0.3} C ${x} ${y - t * 0.1}, ${x - t * 0.6} ${y - t * 0.1}, ${x - t * 0.6} ${y + t * 0.3} C ${x - t * 0.6} ${y + t * 0.6}, ${x} ${y + t * 0.8}, ${x} ${y + t} C ${x} ${y + t * 0.8}, ${x + t * 0.6} ${y + t * 0.6}, ${x + t * 0.6} ${y + t * 0.3} C ${x + t * 0.6} ${y - t * 0.1}, ${x} ${y - t * 0.1}, ${x} ${y + t * 0.3} Z`;
  return <Path d={d} fill={c} opacity={o} />;
}

function Fleur({ x, y, t, c }: { x: number; y: number; t: number; c: string }) {
  return (
    <G>
      {[0, 72, 144, 216, 288].map((a) => {
        const r = (a * Math.PI) / 180;
        return <Circle key={a} cx={x + Math.cos(r) * t * 0.55} cy={y + Math.sin(r) * t * 0.55} r={t * 0.42} fill={c} />;
      })}
      <Circle cx={x} cy={y} r={t * 0.32} fill="#FFE7A3" />
    </G>
  );
}

/** Le motif, répété sur toute la surface */
function DessinMotif({ fond, uid }: { fond: Fond; uid: string }) {
  const c = fond.encre ?? '#FFFFFF';
  const pid = `motif_${fond.id}_${uid}`;
  if (fond.motif === 'aucun') return null;
  if (fond.motif === 'couloir') {
    // un couloir d'hôpital vu de face : sol en perspective, portes, plafonniers et la croix au fond
    return (
      <Svg width="100%" height="100%" viewBox="0 0 100 180" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Polygon points="0,180 100,180 62,96 38,96" fill="#E3F1EF" />
        <Line x1="0" y1="180" x2="38" y2="96" stroke={c} strokeWidth="0.6" />
        <Line x1="100" y1="180" x2="62" y2="96" stroke={c} strokeWidth="0.6" />
        <Line x1="0" y1="0" x2="38" y2="64" stroke={c} strokeWidth="0.6" />
        <Line x1="100" y1="0" x2="62" y2="64" stroke={c} strokeWidth="0.6" />
        <Rect x="38" y="64" width="24" height="32" fill="#F7FCFC" stroke={c} strokeWidth="0.6" />
        <Rect x="47.5" y="72" width="5" height="12" fill="#F4A6A6" opacity={0.4} />
        <Rect x="44" y="75.5" width="12" height="5" fill="#F4A6A6" opacity={0.4} />
        {[[6, 40, 22, 118], [20, 52, 30, 106]].map(([x1, yh, x2, yb], k) => (
          <Polygon key={`g${k}`} points={`${x1},${yh} ${x2},${yh + (x2 - x1) * 0.55} ${x2},${yb - (x2 - x1) * 0.5} ${x1},${yb}`} fill="#CFE6EA" stroke={c} strokeWidth="0.5" />
        ))}
        {[[94, 40, 78, 118], [80, 52, 70, 106]].map(([x1, yh, x2, yb], k) => (
          <Polygon key={`d${k}`} points={`${x1},${yh} ${x2},${yh + (x1 - x2) * 0.55} ${x2},${yb - (x1 - x2) * 0.5} ${x1},${yb}`} fill="#CFE6EA" stroke={c} strokeWidth="0.5" />
        ))}
        {[[50, 10, 14], [50, 30, 10], [50, 46, 7], [50, 57, 4]].map(([x, y, w], k) => (
          <Rect key={`l${k}`} x={x - w / 2} y={y} width={w} height={w * 0.18} rx={w * 0.09} fill="#FFFFFF" opacity={0.95} />
        ))}
        {[130, 150, 168].map((y, k) => (
          <Line key={`s${k}`} x1={50 - (y - 96) * 0.45} y1={y} x2={50 + (y - 96) * 0.45} y2={y} stroke={c} strokeWidth="0.4" opacity={0.6} />
        ))}
      </Svg>
    );
  }
  let taille = 60;
  let contenu: React.ReactNode = null;
  switch (fond.motif) {
    case 'nuages':
      taille = 140;
      contenu = (
        <G fill={c} opacity={0.9}>
          <Ellipse cx="30" cy="30" rx="20" ry="9" /><Ellipse cx="40" cy="24" rx="12" ry="9" /><Ellipse cx="24" cy="26" rx="9" ry="7" />
          <Ellipse cx="100" cy="95" rx="22" ry="10" /><Ellipse cx="110" cy="88" rx="13" ry="10" /><Ellipse cx="92" cy="90" rx="10" ry="7" />
        </G>
      );
      break;
    case 'etoiles':
      taille = 90;
      contenu = (
        <G>
          <Etoile x={14} y={16} r={5} c={c} /><Etoile x={58} y={34} r={3.2} c="#FFFFFF" /><Etoile x={30} y={66} r={4} c={c} />
          <Etoile x={76} y={76} r={2.6} c="#FFFFFF" /><Circle cx="44" cy="12" r="1.2" fill="#FFFFFF" /><Circle cx="84" cy="22" r="1.4" fill={c} />
          <Circle cx="10" cy="48" r="1.1" fill="#FFFFFF" /><Circle cx="62" cy="58" r="1" fill="#FFFFFF" />
        </G>
      );
      break;
    case 'coeurs':
      taille = 70;
      contenu = <G><Coeur x={16} y={8} t={16} c={c} o={0.75} /><Coeur x={52} y={42} t={12} c={c} o={0.55} /></G>;
      break;
    case 'pois':
      taille = 36;
      contenu = <G fill={c} opacity={0.65}><Circle cx="9" cy="9" r="4.5" /><Circle cx="27" cy="27" r="4.5" /></G>;
      break;
    case 'carreaux':
      taille = 32;
      contenu = (
        <G>
          <Rect x="0" y="0" width="16" height="32" fill={c} opacity={0.28} />
          <Rect x="0" y="0" width="32" height="16" fill={c} opacity={0.28} />
        </G>
      );
      break;
    case 'vagues':
      taille = 60;
      contenu = (
        <G fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" opacity={0.7}>
          <Path d="M 0 15 Q 15 5 30 15 T 60 15" />
          <Path d="M 0 45 Q 15 35 30 45 T 60 45" opacity={0.6} />
        </G>
      );
      break;
    case 'fleurs':
      taille = 80;
      contenu = <G opacity={0.75}><Fleur x={18} y={18} t={9} c={c} /><Fleur x={60} y={58} t={7} c="#F5B8D2" /></G>;
      break;
  }
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <Pattern id={pid} x="0" y="0" width={taille} height={taille} patternUnits="userSpaceOnUse">{contenu}</Pattern>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${pid})`} />
    </Svg>
  );
}

/* ------------------------------------------------------------------ les fonds animés (15 novembre 2026) */
/** Une particule qui traverse la surface, en boucle, avec un petit balancement */
function Particule({ h, l, x, taille, duree, retard, monte, children }: { h: number; l: number; x: number; taille: number; duree: number; retard: number; monte: boolean; children: React.ReactNode }) {
  const v = useSharedValue(0);
  const b = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(retard, withRepeat(withTiming(1, { duration: duree, easing: Easing.linear }), -1, false));
    b.value = withRepeat(withSequence(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), withTiming(-1, { duration: 1400, easing: Easing.inOut(Easing.sin) })), -1, true);
  }, [v, b, duree, retard]);
  const st = useAnimatedStyle(() => {
    const y = monte ? h + taille - v.value * (h + 2 * taille) : -taille + v.value * (h + 2 * taille);
    return { transform: [{ translateX: x * l + b.value * taille * 0.6 }, { translateY: y }], opacity: v.value < 0.03 ? v.value * 30 : 1 };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: taille, height: taille }, st]}>{children}</Animated.View>;
}

/** Une petite lumière qui scintille sur place */
function Scintille({ x, y, taille, retard }: { x: number; y: number; taille: number; retard: number }) {
  const o = useSharedValue(0.2);
  useEffect(() => {
    o.value = withDelay(retard, withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0.2, { duration: 1100 })), -1, false));
  }, [o, retard]);
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: 0.7 + o.value * 0.4 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y, width: taille, height: taille }, st]}>
      <Svg width={taille} height={taille} viewBox="0 0 20 20"><Etoile x={10} y={10} r={9} c="#FFF6C8" /></Svg>
    </Animated.View>
  );
}

/** L'eau qui ondule doucement, avec des nénuphars qui flottent */
function Eau({ h, l }: { h: number; l: number }) {
  const v = useSharedValue(0);
  const f = useSharedValue(0);
  useEffect(() => {
    v.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1, false);
    f.value = withRepeat(withSequence(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.sin) })), -1, false);
  }, [v, f]);
  const vagues = useAnimatedStyle(() => ({ transform: [{ translateX: -v.value * 200 }] }));
  const flotte = useAnimatedStyle(() => ({ transform: [{ translateY: f.value * 5 }, { rotate: `${f.value * 4 - 2}deg` }] }));
  const ligne = (y: number, o: number) => `M0 ${y} ${Array.from({ length: 12 }, (_, i) => `Q ${i * 50 + 25} ${y - 6} ${i * 50 + 50} ${y} T ${i * 50 + 100} ${y}`).join(' ')}`;
  return (
    <>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: l + 200, height: h }, vagues]}>
        <Svg width={l + 200} height={h}>
          {Array.from({ length: Math.ceil(h / 40) }, (_, i) => (
            <Path key={i} d={ligne(20 + i * 40, 1)} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2} fill="none" />
          ))}
        </Svg>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', right: -10, top: h * 0.08 }, flotte]}>
        <Nenuphar taille={Math.min(l * 0.42, 170)} fleur />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: -14, bottom: h * 0.1 }, flotte]}>
        <Nenuphar taille={Math.min(l * 0.3, 120)} />
      </Animated.View>
    </>
  );
}

function Nenuphar({ taille, fleur }: { taille: number; fleur?: boolean }) {
  return (
    <Svg width={taille} height={taille * 0.8} viewBox="0 0 100 80">
      <Path d="M50 40 L95 30 A46 34 0 1 1 92 22 Z" fill="#9CD86A" stroke="#6FB33F" strokeWidth="2" />
      <Path d="M50 40 L80 20" stroke="#6FB33F" strokeWidth="1.5" />
      <Path d="M50 40 L20 25 M50 40 L18 52 M50 40 L52 72" stroke="#86C957" strokeWidth="1.2" />
      {fleur ? (
        <G>
          {[0, 50, 100, 150, 200, 250, 300].map((a) => (
            <Ellipse key={a} cx="40" cy="30" rx="5" ry="13" fill="#F7A9C8" stroke="#E57AA5" strokeWidth="0.8" transform={`rotate(${a} 40 38)`} />
          ))}
          <Circle cx="40" cy="38" r="5" fill="#FFD95A" />
        </G>
      ) : null}
    </Svg>
  );
}

function FondAnime({ anime, apercu }: { anime: Anime; apercu?: boolean }) {
  const [t, setT] = useState({ l: 0, h: 0 });
  const reduit = useReducedMotion();
  const n = apercu ? 5 : 14;
  // positions et vitesses tirées une seule fois
  const graines = React.useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: ((i * 37) % 100) / 100, d: 6000 + ((i * 1733) % 7000), r: (i * 811) % 6000, s: 10 + ((i * 7) % 16) })), []);
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setT({ l: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {t.h === 0 || reduit ? null : anime === 'eau' ? <Eau h={t.h} l={t.l} /> : anime === 'etoiles' ? (
        graines.slice(0, n).map((g, i) => <Scintille key={i} x={g.x * (t.l - 20)} y={((i * 53) % 100) / 100 * (t.h - 20)} taille={apercu ? 8 : g.s} retard={g.r % 2000} />)
      ) : (
        graines.slice(0, n).map((g, i) => (
          <Particule key={i} h={t.h} l={t.l - g.s} x={g.x} taille={apercu ? g.s * 0.6 : g.s} duree={anime === 'neige' ? g.d * 1.3 : g.d} retard={g.r} monte={anime !== 'neige'}>
            <Svg width="100%" height="100%" viewBox="0 0 20 20">
              {anime === 'bulles' ? (
                <G><Circle cx="10" cy="10" r="8.5" fill="#FFFFFF" fillOpacity={0.25} stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth="1.4" /><Circle cx="7" cy="7" r="2" fill="#FFFFFF" fillOpacity={0.9} /></G>
              ) : anime === 'neige' ? (
                <Circle cx="10" cy="10" r="6" fill="#FFFFFF" fillOpacity={0.95} />
              ) : (
                <Coeur x={10} y={2} t={16} c="#FF8FB3" o={0.85} />
              )}
            </Svg>
          </Particule>
        ))
      )}
    </View>
  );
}

/** Le fond posé derrière le fil de la conversation */
export function FondConversation({ id, apercu }: { id: string; apercu?: boolean }) {
  const fond = fondDe(id);
  if (!fond) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient colors={fond.couleurs} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={StyleSheet.absoluteFill} />
      <DessinMotif fond={fond} uid={apercu ? 'a' : 'f'} />
      {fond.anime ? <FondAnime anime={fond.anime} apercu={apercu} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(255,255,255,${apercu ? fond.voile * 0.5 : fond.voile})` }]} />
    </View>
  );
}

/** La fenêtre « Fonds » : la grille des fonds, et « Aucun » */
export function ChoixFonds({ visible, valeur, onChoix, onFermer, partage, onPartager }: { visible: boolean; valeur: string | null; onChoix: (id: string | null) => void; onFermer: () => void; partage?: string | null; onPartager?: () => void }) {
  const choisir = (id: string | null) => { void Haptics.selectionAsync(); onChoix(id); onFermer(); };
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onFermer}>
      <PressableDoux style={s.voile} onPress={onFermer}>
        <PressableDoux style={s.boite} onPress={() => {}}>
          <View style={s.tete}>
            <Ionicons name="images" size={18} color={M.accent} />
            <AppText style={s.titre}>Fonds</AppText>
            <PressableDoux onPress={onFermer} hitSlop={10} accessibilityLabel="Fermer"><Ionicons name="close" size={18} color={M.encre2} /></PressableDoux>
          </View>
          <AppText style={s.aide}>{partage ? `Fond partagé avec ton contact : ${fondDe(partage)?.nom ?? partage}.` : 'Le fond ne se voit que chez toi, sauf si tu le partages.'}</AppText>
          {onPartager ? (
            <PressableDoux onPress={() => { void Haptics.selectionAsync(); onPartager(); onFermer(); }} style={({ pressed }) => [s.partager, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button">
              <Ionicons name="share-social-outline" size={16} color={M.accent} />
              <AppText style={s.partagerTxt}>{valeur ? 'Partager le fond actuel' : partage ? 'Arrêter de partager le fond' : 'Partager le fond actuel'}</AppText>
            </PressableDoux>
          ) : null}
          <ScrollView contentContainerStyle={s.grille}>
            <PressableDoux onPress={() => choisir(null)} style={[s.case, valeur === null && s.caseOn]} accessibilityRole="button" accessibilityLabel="Aucun fond">
              <View style={[s.vignette, { backgroundColor: H.bulles ? M.fond1 : M.panneau, alignItems: 'center', justifyContent: 'center' }]}>
                <Ionicons name="close-circle-outline" size={22} color={M.pale} />
              </View>
              <AppText style={s.nom} numberOfLines={1}>Aucun</AppText>
            </PressableDoux>
            {FONDS.map((f) => (
              <PressableDoux key={f.id} onPress={() => choisir(f.id)} style={[s.case, valeur === f.id && s.caseOn]} accessibilityRole="button" accessibilityLabel={`Fond ${f.nom}`}>
                <View style={s.vignette}><FondConversation id={f.id} apercu /></View>
                <AppText style={s.nom} numberOfLines={1}>{f.nom}</AppText>
              </PressableDoux>
            ))}
          </ScrollView>
        </PressableDoux>
      </PressableDoux>
    </Modal>
  );
}

const s = vivants(() => ({
  voile: { flex: 1, backgroundColor: 'rgba(12,18,29,0.18)', justifyContent: 'flex-end' },
  boite: { maxHeight: '72%', backgroundColor: M.surface, borderTopLeftRadius: R(18), borderTopRightRadius: R(18), borderWidth: 1, borderColor: M.bord, paddingBottom: 18 },
  tete: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 },
  titre: { ...P(), flex: 1, fontSize: 18, fontWeight: '800', color: M.encre },
  aide: { ...P(), fontSize: 14, color: M.encre2, paddingHorizontal: 14, paddingBottom: 6 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 10, paddingTop: 4 },
  case: { width: '31.5%', padding: 4, borderRadius: R(10), borderWidth: 2, borderColor: 'transparent', gap: 4 },
  caseOn: { borderColor: M.accent, backgroundColor: M.teinte },
  vignette: { height: 74, borderRadius: R(8), overflow: 'hidden', borderWidth: 1, borderColor: M.sep },
  nom: { ...P(), fontSize: 13.5, color: M.encre, textAlign: 'center' },
  partager: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 14, marginBottom: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: R(10), borderWidth: 1, borderColor: M.bord },
  partagerTxt: { ...P(), fontSize: 15, fontWeight: '700', color: M.accent },
}));
