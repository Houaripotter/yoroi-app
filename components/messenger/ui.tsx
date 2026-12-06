/**
 * components/messenger/ui.tsx : les briques visuelles d'Yoroi Chat
 *
 * Elles suivent l'habillage choisi (2026, Rétro ou Nuit, voir habillage.ts) :
 * en rétro, barre de titre bleue brillante, cadres carrés et boutons bombés.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React from 'react';
// 14 novembre 2026 : le logo d'Yoroi Chat (bulle bleue, cœur et tracé), à la place du logo de YOROI
const LOGO_MESSENGER = require('@/assets/messenger/logo_messenger.webp');
import { ActivityIndicator, Image, Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/IoniconsRTL';
import { router } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { STICKERS, type StickerName } from '@/components/Sticker';
import { statut } from '@/lib/messenger/statuts';
import type { StatutId } from '@/lib/messenger/types';

import { H, HABILLAGES, M, P, R, habillageSuivant, vivants } from './habillage';
import { IMAGES_PERSO_DESSINEES } from './imagesPerso';
export { H, M, P, R } from './habillage';

/* ------------------------------------------------------------------ fond et écran */
export function Ecran({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={[M.fond1, M.fond2, M.fond3]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ height: insets.top, backgroundColor: M.barre1 }} />
      <View style={[{ flex: 1 }, style]}>{children}</View>
    </View>
  );
}

/** La barre de titre de la fenêtre (maquette v9) : le sac YOROI, le titre, et × pour fermer */
export function Entete({ titre, sousTitre, droite, retour = true }: { titre: string; sousTitre?: string; droite?: React.ReactNode; retour?: boolean }) {
  return (
    <LinearGradient colors={[M.barre1, M.barre2, M.barre3]} locations={[0, 0.55, 1]} style={u.entete}>
      <Image source={LOGO_MESSENGER} style={{ width: 30, height: 30 }} resizeMode="contain" />
      <View style={{ flex: 1 }}>
        <AppText style={u.enteteTitre} numberOfLines={1}>{titre}</AppText>
        {sousTitre ? <AppText style={u.enteteSous} numberOfLines={1}>{sousTitre}</AppText> : null}
      </View>
      {droite}
      {retour ? (
        <PressableDoux onPress={() => router.back()} hitSlop={10} style={u.rond} accessibilityRole="button" accessibilityLabel="Fermer">
          <Ionicons name="close" size={15} color={M.barreTexte} />
        </PressableDoux>
      ) : null}
    </LinearGradient>
  );
}

/** La barre bleue brillante d'avant, gardée pour compatibilité */
export function BarreRetro({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <LinearGradient colors={[M.barre1, M.barre2, M.barre3]} style={style}>{children}</LinearGradient>;
}

export function Carte({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[u.carte, style]}>{children}</View>;
}

/* ------------------------------------------------------------------ changer d'habillage */
/** Un appui passe au look suivant : 2026, Rétro, Nuit */
export function BoutonHabillage({ compact }: { compact?: boolean } = {}) {
  const nom = HABILLAGES.find((h) => h.id === H.id)?.nom ?? '';
  return (
    <PressableDoux
      onPress={() => { void Haptics.selectionAsync(); habillageSuivant(); }}
      hitSlop={6}
      style={[u.habillage, compact && { width: 36, paddingHorizontal: 0, justifyContent: 'center' }]}
      accessibilityRole="button"
      accessibilityLabel={`Changer de look, actuellement ${nom}`}
    >
      <Ionicons name="color-palette" size={17} color={H.retro ? M.barreTexte : M.accent} />
      {/* 21 novembre 2026 (Houari) : sur un écran étroit, la palette seule, pour laisser la place au titre « Yoroi Chat » */}
      {compact ? null : <AppText noTranslate style={u.habillageTxt}>{nom}</AppText>}
    </PressableDoux>
  );
}

/* ------------------------------------------------------------------ avatar et statut */
/** Une vraie photo de profil (adresse web) plutôt qu'un personnage ou un sticker */
export const estPhoto = (nom: string | undefined): nom is string => !!nom && /^https?:\/\//.test(nom);

export function imageDe(nom: string | undefined) {
  if (estPhoto(nom)) return { uri: nom };
  // 14 novembre 2026 : les images perso dessinées pour la messagerie (le canard, etc.)
  if (nom && IMAGES_PERSO_DESSINEES[nom]) return IMAGES_PERSO_DESSINEES[nom];
  // 22 novembre 2026 (Houari) : plus de personnages dans Yoroi Chat. Les anciens « soignant » et « soignante »,
  // et toute image inconnue, deviennent le stéthoscope (sans rien changer sur le serveur)
  return (nom ? STICKERS[nom as StickerName] : undefined) ?? STICKERS.stethoscope;
}

export function Avatar({ image, taille = 48, statutId, enLigne }: { image?: string; taille?: number; statutId?: StatutId; enLigne?: boolean }) {
  const s = statut(statutId);
  const couleur = enLigne === false ? '#C3C5C8' : s.couleur;
  return (
    <View style={{ width: taille, height: taille }}>
      <LinearGradient
        colors={enLigne === false ? ['#E1E2E4', '#D2D3D6'] : H.retro ? [couleur, couleur] : [couleur, '#FFFFFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: taille, height: taille, borderRadius: H.retro ? 6 : taille / 2, padding: H.retro ? 3 : 2.5 }}
      >
        <View style={{ flex: 1, borderRadius: H.retro ? 3 : taille / 2, backgroundColor: M.surface, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {estPhoto(image)
            ? <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            : <Image source={imageDe(image)} style={{ width: taille * 0.86, height: taille * 0.86 }} resizeMode="contain" />}
        </View>
      </LinearGradient>
      {statutId ? <View style={[u.point, { backgroundColor: couleur, width: taille * 0.28, height: taille * 0.28, borderRadius: taille * 0.14 }]} /> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ boutons et champs */
export function Bouton({ label, onPress, disabled, chargement, ton = 'plein', icone, style }: {
  label: string; onPress: () => void; disabled?: boolean; chargement?: boolean; ton?: 'plein' | 'clair' | 'danger'; icone?: string; style?: StyleProp<ViewStyle>;
}) {
  const plein = ton === 'plein';
  return (
    <PressableDoux
      onPress={() => { if (disabled || chargement) return; void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onPress(); }}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [u.bouton, plein && H.retro && { borderWidth: 1, borderColor: '#3C6BBF' }, !plein && { backgroundColor: ton === 'danger' ? '#FDECEC' : '#FFFFFF', borderWidth: 1, borderColor: M.bord }, (disabled || pressed) && { opacity: disabled ? 0.45 : 0.85 }, style]}
    >
      {plein ? <LinearGradient colors={[M.bouton1, M.bouton2]} start={{ x: 0, y: 0 }} end={H.retro ? { x: 0, y: 1 } : { x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: R(18) }]} /> : null}
      {chargement ? <ActivityIndicator color={plein ? M.boutonTexte : M.accent} /> : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icone ? <Ionicons name={icone as never} size={19} color={plein ? M.boutonTexte : ton === 'danger' ? M.danger : M.accent} /> : null}
          <AppText style={[u.boutonTxt, { color: plein ? M.boutonTexte : ton === 'danger' ? M.danger : M.accent }]}>{label}</AppText>
        </View>
      )}
    </PressableDoux>
  );
}

export function Champ(props: TextInputProps & { label?: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <AppText style={u.champLabel}>{label}</AppText> : null}
      <TextInput placeholderTextColor={M.pale} {...rest} style={[u.champ, style]} />
    </View>
  );
}

export function Titre({ children, centre }: { children: React.ReactNode; centre?: boolean }) {
  return <AppText style={[u.titre, centre && { textAlign: 'center' }]}>{children}</AppText>;
}

export function Texte({ children, centre, pale }: { children: React.ReactNode; centre?: boolean; pale?: boolean }) {
  return <AppText style={[u.texte, centre && { textAlign: 'center' }, pale && { color: M.pale }]}>{children}</AppText>;
}

export function Sticker({ nom, taille }: { nom: StickerName; taille: number }) {
  return <Image source={STICKERS[nom]} style={{ width: taille, height: taille }} resizeMode="contain" />;
}

const u = vivants(() => ({
  entete: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: H.bulles ? 10 : 8, borderBottomWidth: H.bulles ? 0 : 1, borderBottomColor: M.barreBord },
  rond: H.bulles ? { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(19,29,45,0.07)', alignItems: 'center', justifyContent: 'center' } : { width: 26, height: 23, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  enteteTitre: { ...P(), fontSize: H.bulles ? 21 : 19, fontWeight: H.bulles ? '800' : '700', color: M.barreTexte },
  enteteSous: { ...P(), fontSize: 13, color: H.retro ? 'rgba(255,255,255,0.85)' : M.encre2, marginTop: 1 },
  // 21 novembre 2026 (Houari) : en Époque 2005, bord plus clair et ombre légère au lieu d'un trait sec
  carte: { backgroundColor: M.carte, borderRadius: H.retro ? 10 : 24, borderWidth: 1, borderColor: H.retro ? M.sep : M.bord, padding: 16, shadowColor: H.retro ? '#1E2A5A' : '#1E3A3E', shadowOpacity: H.sombre ? 0 : H.retro ? 0.05 : 0.08, shadowRadius: H.retro ? 10 : 18, shadowOffset: { width: 0, height: H.retro ? 3 : 8 }, elevation: 2 },
  point: { position: 'absolute', right: -1, bottom: -1, borderWidth: 2.5, borderColor: M.surface },
  bouton: { minHeight: 54, borderRadius: R(18), alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, overflow: 'hidden' },
  boutonTxt: { ...P(), fontSize: 17, fontWeight: '900' },
  champLabel: { ...P(), fontSize: 13.5, fontWeight: '800', color: M.encre2, marginLeft: 4 },
  champ: { ...P(), backgroundColor: M.surface, borderRadius: R(16), borderWidth: 1.5, borderColor: M.bord, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17, color: M.encre, letterSpacing: 0 },
  titre: { ...P(), fontSize: 28, fontWeight: '900', color: M.encre, letterSpacing: -0.8, lineHeight: 33 },
  habillage: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 36, paddingHorizontal: 11, borderRadius: R(18), borderWidth: 1, borderColor: H.retro ? 'rgba(255,255,255,0.5)' : M.bord, backgroundColor: H.retro ? 'rgba(255,255,255,0.2)' : M.carte },
  habillageTxt: { ...P(), fontSize: 13.5, fontWeight: '900', color: H.retro ? M.barreTexte : M.accent },
  texte: { ...P(), fontSize: 16, color: M.encre2, lineHeight: 23 },
}));
