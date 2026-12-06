/**
 * Classements entre amis (5 décembre 2026) : les petites briques de l'écran app/classements.tsx.
 * Cartes du kit (useCarteA, useTeinte), stickers selon le réglage Illustrations, Ink, aéré et centré.
 */
import React, { useEffect, useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { CarreSticker, useCarteA } from '@/components/yoroi/v2/seances/kitA';
import type { TeinteA } from '@/components/yoroi/v2/seances/kitA';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { avatarConnu } from '@/lib/v2/social/compte';
import { estClePhoto, urlPhotoProfil } from '@/lib/v2/social/photoProfil';

export const tapLeger = () => {
  impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
};

const TEINTES_AVATAR: TeinteA[] = ['bleu', 'lilas', 'menthe', 'peche', 'creme'];

/** Teinte stable d'un avatar, pour que chacun garde sa couleur */
export function teinteAvatar(cle: string): TeinteA {
  let h = 0;
  for (let i = 0; i < cle.length; i++) h = (h * 31 + cle.charCodeAt(i)) >>> 0;
  return TEINTES_AVATAR[h % TEINTES_AVATAR.length];
}

/** L'avatar : un sticker de l'app dans un carré pastel arrondi */
export function Avatar({ cle, taille = 44 }: { cle: string; taille?: number }) {
  // 6 décembre 2026 : une photo de profil (clé « p_… ») s'affiche pour qui a le droit de la voir, sinon le sticker
  const photo = estClePhoto(cle);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photo) {
      setUrl(null);
      return;
    }
    let vivant = true;
    void urlPhotoProfil(cle).then((u) => vivant && setUrl(u));
    return () => {
      vivant = false;
    };
  }, [cle, photo]);
  if (photo && url) {
    return <Image source={{ uri: url }} style={{ width: taille, height: taille, borderRadius: taille / 2 }} accessibilityIgnoresInvertColors />;
  }
  const nom = avatarConnu(photo ? 'kabuto' : cle);
  return <CarreSticker nom={nom as NomSticker} teinte={teinteAvatar(nom)} taille={taille} rayon={Math.round(taille / 2)} />;
}

/** Une carte blanche du kit, aérée */
export function Carte({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const carte = useCarteA();
  return <View style={[carte, { padding: 18, gap: 14 }, style]}>{children}</View>;
}

/** Un titre de carte centré, avec son sticker au dessus */
export function TeteCarte({ sticker, teinte, titre, texte }: { sticker: NomSticker; teinte: TeinteA; titre: string; texte?: string }) {
  const { theme } = useYoroiTheme();
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <CarreSticker nom={sticker} teinte={teinte} taille={64} />
      <Ink size={19} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">
        {titre}
      </Ink>
      {texte ? (
        <Ink size={14} weight="medium" color={theme.colors.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
          {texte}
        </Ink>
      ) : null}
    </View>
  );
}

/** Un bouton texte discret (Modifier, Débloquer...), ou rouge pour une action qui retire */
export function BoutonTexte({ label, onPress, danger, disabled, accessibilityLabel }: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean; accessibilityLabel?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        tapLeger();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={8}
      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : 'transparent', opacity: disabled ? 0.4 : 1 })}
    >
      <Ink size={14.5} weight="extraBold" color={danger ? c.danger : c.accentText} style={{ textAlign: 'center' }}>
        {label}
      </Ink>
    </Pressable>
  );
}

/** Un champ de saisie du kit */
export function Champ(props: TextInputProps) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <TextInput
      placeholderTextColor={c.textMuted}
      autoCorrect={false}
      {...props}
      style={[{ minHeight: 52, borderRadius: 16, paddingHorizontal: 16, fontSize: 18, fontWeight: '700', color: c.ink, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : c.background, textAlign: 'center' }, props.style]}
    />
  );
}

/** Un message d'erreur ou d'information, centré */
export function Message({ texte, erreur }: { texte: string | null; erreur?: boolean }) {
  const { theme } = useYoroiTheme();
  if (!texte) return null;
  return (
    <Ink size={13.5} weight="bold" color={erreur ? theme.colors.danger : theme.colors.textSecondary} style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
      {texte}
    </Ink>
  );
}
