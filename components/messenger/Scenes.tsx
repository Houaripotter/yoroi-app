/**
 * components/messenger/Scenes.tsx : les scènes (15 novembre 2026)
 *
 * Comme les scènes d'époque : une image en bandeau derrière ta photo, ton
 * pseudo, ton message perso et ce que tu écoutes. Tes contacts la voient en
 * haut de vos conversations. Dessins originaux pour YOROI, tons clairs.
 * La scène choisie est gardée dans le profil (colonne scene).
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as Degrade, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { M, P, R, vivants } from './habillage';
import { aTraduire } from '@/lib/i18n/marqueur';

export type SceneId = 'dunes' | 'montagnes' | 'petales' | 'arabesques' | 'cerisier' | 'bambous' | 'colline' | 'chocolat';

export const SCENES: { id: SceneId; nom: string }[] = [
  { id: 'dunes', nom: aTraduire('Dunes dorées') },
  { id: 'montagnes', nom: 'Montagnes bleues' },
  { id: 'petales', nom: aTraduire('Pétales') },
  { id: 'arabesques', nom: 'Arabesques' },
  { id: 'cerisier', nom: 'Cerisier' },
  { id: 'bambous', nom: 'Bambous' },
  { id: 'colline', nom: 'Colline verte' },
  { id: 'chocolat', nom: 'Chocolat' },
];

export const estScene = (x: unknown): x is SceneId => typeof x === 'string' && SCENES.some((s) => s.id === x);

function Dessin({ id }: { id: SceneId }) {
  switch (id) {
    case 'dunes':
      return (
        <>
          <Defs>
            <Degrade id="d1" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFE9A8" /><Stop offset="1" stopColor="#F6B34C" /></Degrade>
          </Defs>
          <Rect width="400" height="120" fill="url(#d1)" />
          <Circle cx="300" cy="44" r="26" fill="#FFF6D6" opacity="0.85" />
          <Path d="M0 92 Q90 64 190 88 T400 80 V120 H0 Z" fill="#F2A23A" opacity="0.65" />
          <Path d="M0 104 Q120 86 240 104 T400 100 V120 H0 Z" fill="#E58E2A" opacity="0.6" />
          <G opacity="0.75">
            <Rect x="318" y="58" width="3" height="26" fill="#B8742A" />
            <Ellipse cx="319" cy="56" rx="16" ry="9" fill="#C98B3A" />
          </G>
        </>
      );
    case 'montagnes':
      return (
        <>
          <Defs>
            <Degrade id="m1" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#9EC2EE" /><Stop offset="1" stopColor="#E4EEFB" /></Degrade>
          </Defs>
          <Rect width="400" height="120" fill="url(#m1)" />
          <Path d="M0 90 L60 48 L110 80 L170 36 L240 84 L300 50 L400 92 V120 H0 Z" fill="#7FA5DA" opacity="0.7" />
          <Path d="M0 104 L80 74 L150 98 L230 66 L320 100 L400 82 V120 H0 Z" fill="#5E86C4" opacity="0.65" />
          <G fill="#FFFFFF" opacity="0.9">
            <Rect x="338" y="62" width="2" height="22" /><Ellipse cx="339" cy="60" rx="6" ry="4" />
            <Rect x="352" y="66" width="2" height="18" /><Ellipse cx="353" cy="64" rx="5" ry="3.5" />
          </G>
        </>
      );
    case 'petales':
      return (
        <>
          <Defs>
            <RadialGradient id="p1" cx="70%" cy="50%" r="80%"><Stop offset="0" stopColor="#FF9CC7" /><Stop offset="1" stopColor="#E24F92" /></RadialGradient>
          </Defs>
          <Rect width="400" height="120" fill="url(#p1)" />
          <G fill="#FFFFFF" opacity="0.35">
            {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => (
              <Ellipse key={a} cx="290" cy="60" rx="70" ry="14" transform={`rotate(${a} 290 60)`} />
            ))}
          </G>
          <G fill="#FFF3A6" opacity="0.8">
            {[[270, 50], [300, 66], [286, 72], [310, 52]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r="2.4" />)}
          </G>
        </>
      );
    case 'arabesques':
      return (
        <>
          <Rect width="400" height="120" fill="#596F8B" />
          <G fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.45">
            <Path d="M20 90 C70 20 140 120 190 50 S300 10 360 70" />
            <Path d="M0 60 C60 110 120 10 200 80 S320 120 400 40" />
          </G>
          <G fill="#FFFFFF" opacity="0.55">
            {[[300, 34, 9], [330, 86, 7], [210, 30, 6], [90, 92, 8]].map(([x, y, r]) => (
              <G key={`${x}${y}`}>
                {[0, 72, 144, 216, 288].map((a) => <Ellipse key={a} cx={x} cy={y - r} rx={r * 0.45} ry={r} transform={`rotate(${a} ${x} ${y})`} />)}
              </G>
            ))}
          </G>
        </>
      );
    case 'cerisier':
      return (
        <>
          <Rect width="400" height="120" fill="#FCE4EC" />
          <G fill="none" stroke="#7A5A5E" strokeWidth="2.4" strokeLinecap="round" opacity="0.7">
            <Path d="M400 10 C330 30 290 40 230 70" />
            <Path d="M320 32 C300 56 280 70 262 96" />
            <Path d="M270 52 C240 46 210 50 180 40" />
          </G>
          <G fill="#F48FB1">
            {[[236, 68], [250, 60], [262, 94], [280, 78], [300, 50], [330, 28], [186, 40], [205, 46], [350, 20], [272, 40]].map(([x, y]) => (
              <G key={`${x}${y}`}>
                <Circle cx={x} cy={y} r="5" opacity="0.85" />
                <Circle cx={x} cy={y} r="1.6" fill="#FFFFFF" />
              </G>
            ))}
          </G>
        </>
      );
    case 'bambous':
      return (
        <>
          <Defs>
            <Degrade id="b1" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#C9EF8C" /><Stop offset="1" stopColor="#7CC44A" /></Degrade>
          </Defs>
          <Rect width="400" height="120" fill="url(#b1)" />
          <G fill="#5FA637" opacity="0.55">
            {[240, 268, 310, 352].map((x, i) => (
              <G key={x}>
                <Rect x={x} y="0" width={10 - i} height="120" rx="3" />
                {[24, 58, 92].map((y) => <Rect key={y} x={x - 1} y={y + i * 4} width={12 - i} height="2.5" fill="#3F7F23" />)}
              </G>
            ))}
          </G>
          <G fill="#4E8F2D" opacity="0.5">
            <Ellipse cx="262" cy="40" rx="18" ry="5" transform="rotate(-25 262 40)" />
            <Ellipse cx="330" cy="70" rx="20" ry="5" transform="rotate(20 330 70)" />
          </G>
        </>
      );
    case 'colline':
      return (
        <>
          <Defs>
            <Degrade id="c1" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#8FD3F5" /><Stop offset="1" stopColor="#D8F1FC" /></Degrade>
          </Defs>
          <Rect width="400" height="120" fill="url(#c1)" />
          <Ellipse cx="80" cy="30" rx="26" ry="9" fill="#FFFFFF" opacity="0.85" />
          <Ellipse cx="200" cy="22" rx="18" ry="6" fill="#FFFFFF" opacity="0.75" />
          <Path d="M0 96 Q200 40 400 86 V120 H0 Z" fill="#8BD15A" />
          <Path d="M0 108 Q220 78 400 102 V120 H0 Z" fill="#6BBE3E" />
          <Path d="M318 58 c-5 -7 -14 -1 -8 6 l8 8 l8 -8 c6 -7 -3 -13 -8 -6 z" fill="#F25C7A" />
        </>
      );
    case 'chocolat':
    default:
      return (
        <>
          <Rect width="400" height="120" fill="#7A5048" />
          <G fill="#8E6158" opacity="0.8">
            {[[40, 30], [140, 80], [240, 26], [330, 72], [380, 20], [90, 100], [200, 104]].map(([x, y]) => (
              <Path key={`${x}${y}`} d={`M${x} ${y} c-10 -12 -26 0 -12 12 l12 10 l12 -10 c14 -12 -2 -24 -12 -12 z`} />
            ))}
          </G>
        </>
      );
  }
}

/** La scène en fond, sur toute la place donnée (le texte reste lisible grâce au voile) */
export function FondScene({ id, voile = 0.35, style }: { id: SceneId; voile?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
        <Dessin id={id} />
      </Svg>
      {voile > 0 ? <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(255,255,255,${voile})` }]} /> : null}
    </View>
  );
}

/** Le choix de la scène, dans le profil */
export function ChoixScene({ valeur, onChoix }: { valeur: SceneId | null; onChoix: (id: SceneId | null) => void }) {
  return (
    <View style={st.grille}>
      <PressableDoux onPress={() => onChoix(null)} style={[st.case, valeur === null && st.caseOn]} accessibilityRole="button" accessibilityLabel="Pas de scène">
        <View style={[StyleSheet.absoluteFill, { backgroundColor: M.fond2, alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="close-circle-outline" size={22} color={M.encre2} />
        </View>
      </PressableDoux>
      {SCENES.map((s) => (
        <PressableDoux key={s.id} onPress={() => onChoix(s.id)} style={[st.case, valeur === s.id && st.caseOn]} accessibilityRole="button" accessibilityLabel={s.nom}>
          <FondScene id={s.id} voile={0} />
          {valeur === s.id ? <View style={st.coche}><Ionicons name="checkmark" size={13} color="#FFFFFF" /></View> : null}
        </PressableDoux>
      ))}
      <AppText style={st.aide}>Tes contacts voient ta scène en haut de vos conversations.</AppText>
    </View>
  );
}

const st = vivants(() => ({
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  case: { width: '31%', height: 58, borderRadius: R(8), overflow: 'hidden', borderWidth: 1, borderColor: '#D5DCEA' },
  caseOn: { borderWidth: 2.5, borderColor: M.accent },
  coche: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#1F2937', alignItems: 'center', justifyContent: 'center' },
  aide: { ...P(), width: '100%', fontSize: 13.5, color: M.encre2 },
}));
