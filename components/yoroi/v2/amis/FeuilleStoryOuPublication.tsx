/**
 * 14 décembre 2026 (Houari a validé) : le bouton « Publier » de l'onglet Amis demande d'abord
 * « Story ou Publication ? ». Une feuille simple qui monte du bas, deux grandes options avec leur sticker.
 * La route de chaque choix : lib/v2/social/choixPublier.ts.
 */
import React from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { CroixFermer } from '@/components/yoroi/v2/ui/FermerFeuille';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';
import type { ChoixPublier } from '@/lib/v2/social/choixPublier';

function GrandeOption({ sticker, titre, sous, onPress, testID }: { sticker: NomSticker; titre: string; sous: string; onPress: () => void; testID?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const illus = useIllustrations();
  return (
    <Pressable
      testID={testID}
      onPress={() => {
        impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${titre}. ${sous}`}
      style={({ pressed }) => ({ minHeight: 96, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? c.fillSoft : c.surface, borderWidth: 1, borderColor: c.divider })}
    >
      <Image source={illus.img(sticker)} style={{ width: 68, height: 68 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <View style={{ flex: 1, gap: 3 }}>
        <Ink size={19} weight="black">{titre}</Ink>
        <Ink size={13.5} weight="bold" color={c.textSecondary} style={{ lineHeight: 18 }}>{sous}</Ink>
      </View>
      <ChevronRight size={22} color={c.textSecondary} strokeWidth={2.4} />
    </Pressable>
  );
}

export function FeuilleStoryOuPublication({ visible, onFermer, onChoix }: { visible: boolean; onFermer: () => void; onChoix: (choix: ChoixPublier) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onFermer} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable onPress={onFermer} accessibilityRole="button" accessibilityLabel={traduire('Fermer')} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} />
        <View style={{ backgroundColor: c.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingBottom: insets.bottom + 16 }}>
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.border }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 }}>
            <Ink size={20} weight="black" accessibilityRole="header">{traduire('Story ou Publication ?')}</Ink>
            <CroixFermer onPress={onFermer} />
          </View>
          <View style={{ paddingHorizontal: 20, gap: 12 }}>
            <GrandeOption
              testID="amis-choix-story"
              sticker="appareil_photo"
              titre={traduire('Story')}
              sous={traduire('Une photo ou un mot, visible 24 heures.')}
              onPress={() => onChoix('story')}
            />
            <GrandeOption
              testID="amis-choix-publication"
              sticker="partager"
              titre={traduire('Publication')}
              sous={traduire('Dans le fil, elle reste.')}
              onPress={() => onChoix('publication')}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
