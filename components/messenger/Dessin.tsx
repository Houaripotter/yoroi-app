/**
 * components/messenger/Dessin.tsx : un dessin à main levée, tel qu'il voyage
 *
 * Un dessin = des traits { c: couleur, p: "x,y x,y ..." } dans un cadre l × h.
 * Il part dans les données d'un message « dessin » (pas d'image à stocker) et
 * se redessine à n'importe quelle taille.
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

export type Trait = { c: string; p: string };
export type DessinDonnees = { traits: Trait[]; l: number; h: number };

export function DessinVue({ d, largeur, fond = '#FFFEF5' }: { d: DessinDonnees; largeur: number; fond?: string }) {
  const hauteur = Math.round((largeur * d.h) / Math.max(d.l, 1));
  return (
    <View style={{ width: largeur, height: hauteur, backgroundColor: fond, borderRadius: 6, overflow: 'hidden' }}>
      <Svg width={largeur} height={hauteur} viewBox={`0 0 ${d.l} ${d.h}`}>
        {d.traits.map((t, i) => (
          <Polyline key={i} points={t.p} fill="none" stroke={t.c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </Svg>
    </View>
  );
}

/** Vérifie que des données de message ressemblent bien à un dessin */
export function lireDessin(donnees: Record<string, unknown> | undefined): DessinDonnees | null {
  const d = donnees as Partial<DessinDonnees> | undefined;
  if (!d || !Array.isArray(d.traits) || typeof d.l !== 'number' || typeof d.h !== 'number') return null;
  return { traits: d.traits.filter((t) => t && typeof t.c === 'string' && typeof t.p === 'string').slice(0, 200), l: d.l, h: d.h };
}
