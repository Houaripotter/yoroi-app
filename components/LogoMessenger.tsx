/**
 * components/LogoMessenger.tsx (15 novembre 2026, demande de Houari)
 *
 * Le logo d'Yoroi Chat avec la pastille de TON statut à la place de la
 * pastille verte du dessin : vert en ligne, rouge occupé, orange absent,
 * violet en garde, gris hors ligne ou pas connecté. Les couleurs viennent de
 * lib/messenger/statuts.ts, les mêmes que dans la messagerie.
 *
 * BoutonMessenger : le rond de l'accueil qui ouvre la messagerie, avec ce logo
 * et le nombre de messages non lus.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React from 'react';
import { Image, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { router, type Href } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { tA11y, tOutsideReact } from '@/utils/i18n';
import { useMessengerSiDispo } from '@/lib/messenger/MessengerContext';
import { statut as infoStatut } from '@/lib/messenger/statuts';
import { useBadgeMessenger } from '@/lib/messenger/useBadgeMessenger';

export const LOGO_MESSENGER = require('@/assets/messenger/logo_messenger.webp');

/** La couleur et le nom de ton statut, gris si tu n'es pas connecté */
export function useMonStatut(): { couleur: string; label: string } {
  const m = useMessengerSiDispo();
  const id = m?.moi?.statut;
  if (!m?.connecte || !id) return { couleur: '#9CA3AF', label: 'Hors ligne' };
  const s = infoStatut(id);
  return { couleur: s.couleur, label: s.label };
}

export function LogoMessengerStatut({ taille, beta = true }: { taille: number; beta?: boolean }) {
  const { couleur, label } = useMonStatut();
  const d = Math.max(8, taille * 0.26);
  return (
    <View style={{ width: taille, height: taille }} accessible accessibilityLabel={tA11y(`Yoroi Chat, ${label}`)}>
      <Image source={LOGO_MESSENGER} style={{ width: taille, height: taille }} resizeMode="contain" accessibilityIgnoresInvertColors />
      {/* la pastille du dessin est centrée vers 80 % en largeur et 79 % en hauteur */}
      <View pointerEvents="none" style={{ position: 'absolute', left: taille * 0.8 - d / 2, top: taille * 0.79 - d / 2, width: d, height: d, borderRadius: d / 2, backgroundColor: couleur, borderWidth: 1.5, borderColor: '#FFFFFF' }} />
      {/* 15 novembre 2026 (Houari) : la messagerie est en bêta, le logo le dit partout */}
      {beta ? <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', bottom: -Math.max(4, taille * 0.16), paddingHorizontal: Math.max(3, taille * 0.09), paddingVertical: 1, borderRadius: 6, backgroundColor: '#F28C1B', borderWidth: 1, borderColor: '#FFFFFF' }}>
        <AppText allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: Math.max(7, Math.round(taille * 0.22)), fontWeight: '900', lineHeight: Math.max(9, Math.round(taille * 0.28)) }}>Bêta</AppText>
      </View> : null}
    </View>
  );
}

/** Le rond de l'accueil : le logo à ton statut, et le nombre de messages non lus */
export function BoutonMessenger({ taille = 38, style }: { taille?: number; style?: StyleProp<ViewStyle> }) {
  const { nonLus, demandes } = useBadgeMessenger();
  const n = nonLus + demandes;
  return (
    <PressableDoux
      onPress={() => { void Haptics.selectionAsync(); router.push('/messenger' as Href); }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={tOutsideReact(n > 0 ? `Yoroi Chat, ${n} nouveaux` : 'Yoroi Chat')}
      style={({ pressed }) => [{ width: taille, height: taille, borderRadius: taille / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.9)', transform: [{ scale: pressed ? 0.94 : 1 }] }, style]}
    >
      {/* 15 novembre 2026 (Houari) : la bulle plus grande et bien visible, le badge Bêta en dessous du rond, sans la cacher */}
      <LogoMessengerStatut taille={taille * 0.9} beta={false} />
      <View pointerEvents="none" style={{ position: 'absolute', bottom: -9, alignSelf: 'center', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, backgroundColor: '#F28C1B', borderWidth: 1, borderColor: '#FFFFFF' }}>
        <AppText allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: 9, fontWeight: '900', lineHeight: 11 }}>Bêta</AppText>
      </View>
      {n > 0 ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -3, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: '#E5484D', borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <AppText noTranslate allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900', lineHeight: 12 }}>{n > 9 ? '9+' : String(n)}</AppText>
        </View>
      ) : null}
    </PressableDoux>
  );
}
