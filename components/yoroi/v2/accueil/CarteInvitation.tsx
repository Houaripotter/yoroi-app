/**
 * Carte d'invitation de l'Accueil (4 décembre 2026, nouvel accueil validé par Houari : « carré, beau, bien centré,
 * bien aligné, intuitif »). Une grande icône centrée, le titre, une phrase courte, trois cases identiques côte à côte,
 * une ligne d'info, un seul gros bouton sur toute la largeur et « Plus tard » centré dessous.
 * Sert à « Tu viens d'une autre app ? » (CarteRepriseApp) et à « Tes données vivent ici » (BackupNotice).
 */
import React from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ink } from '@/components/yoroi/v2/Ink';
import { paletteSombre } from '@/components/yoroi/livePalette';
import { traduire } from '@/lib/i18n/tr';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { P, tap } from './kit';

export const BLEU_ACTION = '#2B3A8F';

/** Icônes au trait, chemins SVG 24 × 24 */
export const TRAITS = {
  echange: 'M4 7h13l-3-3M20 17H7l3 3',
  nuage: 'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8zM12 11v6M9.5 14.5 12 17l2.5-2.5',
  halteres: 'M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11',
  coupe: 'M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M9 20h6',
  calendrier: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  cadenas: 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5z',
  boucle: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
  alerte: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v6M12 16.5v.5',
} as const;

function Trait({ d, taille, couleur, epais = 2.2 }: { d: string; taille: number; couleur: string; epais?: number }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke={couleur} strokeWidth={epais} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

type Props = {
  icone: string;
  /** 5 décembre 2026 (Houari : « je préfère les stickers aux icônes ») : un sticker remplace l'icône au trait */
  sticker?: NomSticker;
  titre: string;
  texte: string;
  cases: { icone: string; libelle: string; sticker?: NomSticker }[];
  info?: { texte: string; alerte?: boolean } | null;
  bouton: { libelle: string; onPress: () => void; occupe?: boolean };
  /** un second choix, en contour, sous le gros bouton */
  bouton2?: { libelle: string; onPress: () => void } | null;
  plusTard?: () => void;
};

export function CarteInvitation({ icone, sticker, titre, texte, cases, info, bouton, bouton2, plusTard }: Props) {
  const illus = useIllustrations();
  const sombre = paletteSombre();
  const fond = sombre ? P.ink : P.white;
  const encre = sombre ? P.paper : P.ink;
  const doux = sombre ? 'rgba(255,255,255,0.65)' : P.ink2;
  const gris = sombre ? 'rgba(255,255,255,0.08)' : '#F6F8FC';
  const trait = sombre ? '#AFC0F2' : BLEU_ACTION;
  return (
    <View style={{ borderRadius: 28, backgroundColor: fond, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 14, alignItems: 'center', gap: 16, shadowColor: '#1B2A44', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 }}>
      {sticker ? (
        <Image source={illus.img(sticker)} style={{ width: 76, height: 76 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: gris, alignItems: 'center', justifyContent: 'center' }}>
          <Trait d={icone} taille={30} couleur={trait} epais={2} />
        </View>
      )}
      <View style={{ gap: 8, alignItems: 'center' }}>
        <Ink size={22} weight="black" tight color={encre} style={{ textAlign: 'center' }} accessibilityRole="header">{titre}</Ink>
        <Ink size={14} color={doux} style={{ textAlign: 'center', lineHeight: 21 }}>{texte}</Ink>
      </View>
      {cases.length ? (
      <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
        {cases.map((c) => (
          <View key={c.libelle} style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 16, backgroundColor: gris }}>
            {c.sticker ? (
              <Image source={illus.img(c.sticker)} style={{ width: 40, height: 40 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            ) : (
              <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: fond, alignItems: 'center', justifyContent: 'center' }}>
                <Trait d={c.icone} taille={18} couleur={trait} />
              </View>
            )}
            <Ink size={12} weight="extraBold" color={encre} numberOfLines={2} style={{ textAlign: 'center', lineHeight: 16 }}>{c.libelle}</Ink>
          </View>
        ))}
      </View>
      ) : null}
      {info ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          {info.alerte ? <Trait d={TRAITS.alerte} taille={15} couleur="#C2410C" /> : null}
          <Ink size={13} weight={info.alerte ? 'extraBold' : 'bold'} color={info.alerte ? '#C2410C' : doux} style={{ textAlign: 'center', flexShrink: 1 }}>{info.texte}</Ink>
        </View>
      ) : null}
      {/* 5 décembre 2026 (Houari : bouton trop étroit) : le bouton prend toute la largeur de la carte */}
      <Pressable onPress={() => { tap('medium'); bouton.onPress(); }} accessibilityRole="button" accessibilityLabel={bouton.libelle} style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 54, borderRadius: 18, backgroundColor: BLEU_ACTION, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, opacity: pressed ? 0.9 : 1 })}>
        {bouton.occupe ? <ActivityIndicator color="#FFFFFF" /> : <Ink size={16} weight="black" color="#FFFFFF" numberOfLines={1}>{bouton.libelle}</Ink>}
      </Pressable>
      {bouton2 ? (
        <Pressable onPress={() => { tap(); bouton2.onPress(); }} accessibilityRole="button" accessibilityLabel={bouton2.libelle} style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 50, borderRadius: 18, borderWidth: 1.5, borderColor: sombre ? 'rgba(255,255,255,0.25)' : '#D5DBEA', alignItems: 'center', justifyContent: 'center', marginTop: -6, paddingHorizontal: 16, opacity: pressed ? 0.8 : 1 })}>
          <Ink size={15} weight="black" color={sombre ? P.paper : BLEU_ACTION} numberOfLines={1}>{bouton2.libelle}</Ink>
        </Pressable>
      ) : null}
      {plusTard ? (
        <Pressable onPress={plusTard} accessibilityRole="button" hitSlop={6} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 10 }}>
          <Ink size={14} weight="extraBold" color={doux}>{traduire('Plus tard')}</Ink>
        </Pressable>
      ) : null}
    </View>
  );
}

export default CarteInvitation;
