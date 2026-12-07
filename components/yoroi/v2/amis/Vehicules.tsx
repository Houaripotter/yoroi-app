/**
 * 7 décembre 2026 : les véhicules de la course de la semaine, vus de profil, tournés vers la droite.
 *
 * Les vraies images viendront plus tard, rangées avec les stickers (assets/avatars/app/stickers/vehicule_*.png,
 * fond transparent). Metro exige des require() statiques : quand une image arrive, on décommente SA ligne
 * dans IMAGES_VEHICULES. En attendant (et en mode « Encre japonaise », sans stickers), un dessin SVG simple.
 *
 * Chaque dessin tient dans un cadre 64 x 40, roues en bas (sol à y = 37). ANCRES donne la place de la tête
 * du pilote : l'avatar rond s'y pose, par dessus le véhicule.
 */
import React from 'react';
import { Image, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { useYoroiTheme } from '@/components/yoroi';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { Avatar } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { EST_RTL, MIROIR } from '@/lib/v2/rtl';
import type { Vehicule } from '@/lib/v2/social/course';

/** Les images PNG des véhicules, quand elles existent (décommenter la ligne quand le fichier est ajouté) */
export const IMAGES_VEHICULES: Partial<Record<Vehicule, ImageSourcePropType>> = {
  voiture: require('@/assets/avatars/app/stickers/vehicule_voiture.png'),
  moto: require('@/assets/avatars/app/stickers/vehicule_moto.png'),
  trottinette: require('@/assets/avatars/app/stickers/vehicule_trottinette.png'),
  velo: require('@/assets/avatars/app/stickers/vehicule_velo.png'),
  skate: require('@/assets/avatars/app/stickers/vehicule_skate.png'),
  kart: require('@/assets/avatars/app/stickers/vehicule_kart.png'),
  cheval: require('@/assets/avatars/app/stickers/vehicule_cheval.png'),
  fusee: require('@/assets/avatars/app/stickers/vehicule_fusee.png'),
};

/** Le nom affiché de chaque véhicule */
export function nomVehicule(v: Vehicule): string {
  switch (v) {
    case 'voiture':
      return traduire('Voiture');
    case 'moto':
      return traduire('Moto');
    case 'trottinette':
      return traduire('Trottinette');
    case 'velo':
      return traduire('Vélo');
    case 'skate':
      return traduire('Skate');
    case 'kart':
      return traduire('Kart');
    case 'cheval':
      return traduire('Cheval');
    case 'fusee':
      return traduire('Fusée');
  }
}

/** La tête du pilote, dans le cadre 64 x 40 (peut dépasser en haut) */
export const ANCRES: Record<Vehicule, { x: number; y: number }> = {
  voiture: { x: 33, y: 7 },
  moto: { x: 30, y: 6 },
  trottinette: { x: 42, y: 4 },
  velo: { x: 30, y: 4 },
  skate: { x: 32, y: 13 },
  kart: { x: 28, y: 14 },
  cheval: { x: 26, y: 3 },
  fusee: { x: 33, y: 21 },
};

/** 7 décembre 2026 : la tête du pilote sur les images (générées avec Gemini, 512 x 320, même cadre 64 x 40) */
export const ANCRES_IMAGES: Record<Vehicule, { x: number; y: number }> = {
  voiture: { x: 27, y: 7 },
  moto: { x: 22, y: 5 },
  trottinette: { x: 30, y: 1 },
  velo: { x: 26, y: 2 },
  skate: { x: 32, y: 8 },
  kart: { x: 24, y: 12 },
  cheval: { x: 29, y: 10 },
  fusee: { x: 43, y: 19 },
};

const ENCRE = '#1D2033';
const VITRE = '#CFE6F2';
const TRAIT = { stroke: ENCRE, strokeWidth: 1.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Roue({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={ENCRE} />
      <Circle cx={x} cy={y} r={r * 0.45} fill="#E9EBF0" />
    </G>
  );
}

/** Le dessin d'un véhicule, couleur principale (corps) et secondaire (détails) */
function Dessin({ v, corps, detail }: { v: Vehicule; corps: string; detail: string }) {
  switch (v) {
    case 'voiture':
      return (
        <G>
          <Path d="M4 31 L4 25 Q5 20.5 10 19.5 L18 18.5 L25 11.5 Q27.5 9.5 31 9.5 L42 9.5 Q46 9.5 48.5 13 L53 18.5 L58 19.5 Q61 20.5 61 25 L61 31 Z" fill={corps} {...TRAIT} />
          <Path d="M27 13 L34 13 L34 18.5 L22.5 18.5 Z" fill={VITRE} {...TRAIT} strokeWidth={1.2} />
          <Path d="M37 13 L42 13 Q44.5 13 46 15.5 L48 18.5 L37 18.5 Z" fill={VITRE} {...TRAIT} strokeWidth={1.2} />
          <Rect x={56} y={21.5} width={4} height={3} rx={1.2} fill={detail} />
          <Rect x={4.5} y={22} width={3} height={2.5} rx={1} fill="#F06A5E" />
          <Roue x={16} y={31} r={6} />
          <Roue x={49} y={31} r={6} />
        </G>
      );
    case 'moto':
      return (
        <G>
          <Path d="M14 30 L24 19 L40 19 L50 30" fill="none" {...TRAIT} strokeWidth={2.4} />
          <Path d="M21 18 Q24 13 31 13 L40 13 Q44 13 44 18 L40 22 L24 22 Z" fill={corps} {...TRAIT} />
          <Path d="M17 17.5 L27 16 L27 19 L17 20 Z" fill={ENCRE} />
          <Path d="M43 14 L47 9 L51 9" fill="none" {...TRAIT} strokeWidth={2} />
          <Path d="M46 19 L50 30" fill="none" {...TRAIT} strokeWidth={2.2} />
          <Rect x={8} y={23} width={11} height={2.6} rx={1.3} fill={detail} />
          <Roue x={14} y={30} r={7.5} />
          <Roue x={50} y={30} r={7.5} />
        </G>
      );
    case 'trottinette':
      return (
        <G>
          <Path d="M10 31.5 L46 31.5 Q48 31.5 48.5 29.5" fill="none" {...TRAIT} strokeWidth={3.2} />
          <Path d="M47 31 L51 8" fill="none" stroke={corps} strokeWidth={3.4} strokeLinecap="round" />
          <Path d="M45 7.5 L56 7.5" fill="none" {...TRAIT} strokeWidth={2.6} />
          <Rect x={12} y={28.5} width={30} height={3.2} rx={1.6} fill={detail} />
          <Roue x={13} y={34} r={3.6} />
          <Roue x={50} y={34} r={3.6} />
        </G>
      );
    case 'velo':
      return (
        <G>
          <Roue x={14} y={29} r={8} />
          <Roue x={50} y={29} r={8} />
          <Circle cx={14} cy={29} r={5.5} fill="#FFFFFF" />
          <Circle cx={50} cy={29} r={5.5} fill="#FFFFFF" />
          <Circle cx={14} cy={29} r={1.6} fill={ENCRE} />
          <Circle cx={50} cy={29} r={1.6} fill={ENCRE} />
          <Path d="M14 29 L27 29 L42 15 L25 15 Z M27 29 L23 11 M42 15 L50 29 M42 15 L44 9" fill="none" stroke={corps} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
          <Path d="M19 10.5 L27 10.5" fill="none" {...TRAIT} strokeWidth={2.6} />
          <Path d="M41 9 L47 8" fill="none" {...TRAIT} strokeWidth={2.2} />
          <Circle cx={27} cy={29} r={2.4} fill={detail} {...TRAIT} strokeWidth={1} />
        </G>
      );
    case 'skate':
      return (
        <G>
          <Path d="M5 25 Q7 29.5 12 29.5 L52 29.5 Q57 29.5 59 25" fill="none" {...TRAIT} strokeWidth={1.2} />
          <Path d="M5 25 Q7 30 12 30 L52 30 Q57 30 59 25 L59.5 26.5 Q57.5 32.5 52 32.5 L12 32.5 Q6.5 32.5 4.5 26.5 Z" fill={corps} {...TRAIT} />
          <Rect x={13} y={32} width={8} height={2} rx={1} fill={detail} />
          <Rect x={43} y={32} width={8} height={2} rx={1} fill={detail} />
          <Circle cx={15} cy={35} r={2.8} fill={ENCRE} />
          <Circle cx={20} cy={35} r={2.8} fill={ENCRE} />
          <Circle cx={44} cy={35} r={2.8} fill={ENCRE} />
          <Circle cx={49} cy={35} r={2.8} fill={ENCRE} />
        </G>
      );
    case 'kart':
      return (
        <G>
          <Path d="M5 30 L5 25 Q5 22 9 22 L20 22 L24 18 L34 18 L38 22 L52 22 Q60 22 61 27 L61 30 Z" fill={corps} {...TRAIT} />
          <Path d="M38 21 L42 13" fill="none" {...TRAIT} strokeWidth={2} />
          <Ellipse cx={42.5} cy={12.5} rx={1.6} ry={3.4} fill={detail} {...TRAIT} strokeWidth={1.2} />
          <Rect x={2} y={14} width={8} height={4} rx={1.2} fill={detail} {...TRAIT} strokeWidth={1.2} />
          <Path d="M6 18 L6 22" fill="none" {...TRAIT} />
          <Roue x={14} y={31} r={6.5} />
          <Roue x={52} y={32} r={5} />
        </G>
      );
    case 'cheval':
      return (
        <G>
          <Path d="M13 16 Q10 14 7 18 Q5 22 6 27" fill="none" {...TRAIT} strokeWidth={2.6} />
          <Path d="M16 37 L17 26 M24 37 L23 27 M40 37 L41 27 M47 37 L46 26" fill="none" stroke={corps} strokeWidth={3.6} strokeLinecap="round" />
          <Ellipse cx={30} cy={21} rx={18} ry={8} fill={corps} {...TRAIT} />
          <Path d="M42 17 L50 6 Q52 3.5 55 5 L60 9 Q61.5 11 59.5 12.5 L55 12.5 L48 22 Z" fill={corps} {...TRAIT} />
          <Path d="M45 13 L50 5.5 L49 3 L47 9 Z" fill={ENCRE} />
          <Circle cx={54.5} cy={8} r={0.9} fill={ENCRE} />
          <Path d="M20 14.5 Q27 12 34 14.5 L33 19 L21 19 Z" fill={detail} {...TRAIT} strokeWidth={1.2} />
        </G>
      );
    case 'fusee':
      return (
        <G>
          <Path d="M8 21 L1 15 Q4 21 1 27 Z" fill="#F7B24A" />
          <Path d="M9 21 L4 18 Q6 21 4 24 Z" fill="#F06A5E" />
          <Path d="M10 13 L48 13 Q58 13 63 21 Q58 29 48 29 L10 29 Z" fill={corps} {...TRAIT} />
          <Path d="M14 13 L8 6 L20 13 Z M14 29 L8 36 L20 29 Z" fill={detail} {...TRAIT} strokeWidth={1.2} />
          <Path d="M54 15.5 Q59 18 60.5 21 Q59 24 54 26.5 Z" fill={detail} />
          <Circle cx={33} cy={21} r={6.5} fill={VITRE} {...TRAIT} />
        </G>
      );
  }
}

/**
 * Le véhicule seul : l'image PNG si elle existe (et mode Stickers), sinon le dessin SVG.
 * En arabe (droite à gauche), la piste part de la droite : le véhicule est retourné pour rouler vers la gauche.
 */
export function VehiculeSeul({ v, largeur, miroir = EST_RTL }: { v: Vehicule; largeur: number; miroir?: boolean }) {
  const { theme } = useYoroiTheme();
  const illus = useIllustrations();
  const hauteur = (largeur * 40) / 64;
  const image = illus.stickers ? IMAGES_VEHICULES[v] : undefined;
  const style = miroir ? MIROIR : undefined;
  if (image) {
    return (
      <View style={style}>
        <Image source={image} style={{ width: largeur, height: hauteur }} resizeMode="contain" accessibilityIgnoresInvertColors />
      </View>
    );
  }
  return (
    <View style={[{ width: largeur, height: hauteur }, style]}>
      <Svg width={largeur} height={hauteur} viewBox="0 0 64 40">
        <Dessin v={v} corps={theme.colors.accent} detail={theme.colors.gold === theme.colors.accent ? '#E3C47B' : theme.colors.gold} />
      </Svg>
    </View>
  );
}

/** Marge au dessus du véhicule, pour la tête du pilote qui dépasse */
export const MARGE_TETE = 12;

/**
 * Le coureur : le véhicule et l'avatar du pilote posé dessus.
 * Hauteur totale : MARGE_TETE + largeur * 40 / 64. Le sol (bas des roues) est à MARGE_TETE + largeur * 37 / 64.
 */
export function Pilote({ v, avatar, largeur, tailleAvatar, anneau }: { v: Vehicule; avatar: string; largeur: number; tailleAvatar: number; anneau: string }) {
  const s = largeur / 64;
  const illus = useIllustrations();
  const a = illus.stickers && IMAGES_VEHICULES[v] ? ANCRES_IMAGES[v] : ANCRES[v];
  // en droite à gauche, « left » devient « right » tout seul : la tête suit le véhicule retourné
  const ax = a.x * s;
  return (
    <View style={{ width: largeur, height: MARGE_TETE + 40 * s }}>
      <View style={{ position: 'absolute', left: 0, top: MARGE_TETE }}>
        <VehiculeSeul v={v} largeur={largeur} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: ax - tailleAvatar / 2 - 2,
          top: MARGE_TETE + a.y * s - tailleAvatar / 2 - 2,
          borderRadius: tailleAvatar,
          borderWidth: 2,
          borderColor: anneau,
          backgroundColor: '#FFFFFF',
          shadowColor: '#1B2A44',
          shadowOpacity: 0.18,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
      >
        <Avatar cle={avatar} taille={tailleAvatar} />
      </View>
    </View>
  );
}

/** Le sol du coureur, depuis le haut de sa boîte */
export function solPilote(largeur: number): number {
  return MARGE_TETE + (largeur * 37) / 64;
}
