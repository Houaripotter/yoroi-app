/**
 * components/messenger/Webcam.tsx : la petite webcam sous la photo (15 novembre 2026)
 *
 * Houari y tient : comme à l'époque, sous chaque image de la conversation, une
 * petite webcam à gauche et une petite flèche à droite. Dessin original :
 * une boule argentée, un objectif bleu brillant, un petit pied.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient as Degrade, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@/components/IoniconsRTL';
import { M } from './habillage';

export function IconeWebcam({ taille = 20 }: { taille?: number }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      <Defs>
        <RadialGradient id="boule" cx="38%" cy="32%" r="70%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.45" stopColor="#D9DEE7" />
          <Stop offset="1" stopColor="#8E97A8" />
        </RadialGradient>
        <RadialGradient id="objectif" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#9FD3FF" />
          <Stop offset="0.5" stopColor="#2F6FD6" />
          <Stop offset="1" stopColor="#0E2A66" />
        </RadialGradient>
        <Degrade id="pied" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#C9CFDA" />
          <Stop offset="1" stopColor="#7D8698" />
        </Degrade>
      </Defs>
      <Ellipse cx="12" cy="21.3" rx="6" ry="1.7" fill="url(#pied)" stroke="#5E6678" strokeWidth="0.6" />
      <Rect x="10.6" y="15.5" width="2.8" height="5" rx="1" fill="url(#pied)" stroke="#5E6678" strokeWidth="0.6" />
      <Circle cx="12" cy="9.6" r="7.4" fill="url(#boule)" stroke="#5E6678" strokeWidth="0.8" />
      <Circle cx="12.4" cy="10" r="3.6" fill="url(#objectif)" stroke="#0B1F4D" strokeWidth="0.7" />
      <Circle cx="11.2" cy="8.8" r="1.1" fill="#FFFFFF" opacity="0.9" />
    </Svg>
  );
}

/** La petite barre sous une image : la webcam à gauche, la flèche à droite */
export function BarreWebcam({ largeur, onWebcam, onFleche, libelle }: { largeur: number; onWebcam: () => void; onFleche: () => void; libelle: string }) {
  return (
    <View style={{ width: largeur, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
      <PressableDoux onPress={onWebcam} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Webcam, ${libelle}`}>
        <IconeWebcam />
      </PressableDoux>
      <PressableDoux onPress={onFleche} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Options, ${libelle}`}>
        <Ionicons name="caret-down" size={11} color={M.encre2} />
      </PressableDoux>
    </View>
  );
}
