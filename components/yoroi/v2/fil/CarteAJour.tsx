/**
 * 8 décembre 2026 (passe premium, respect du temps) : la carte « Tu es à jour » du fil, puis, bien séparé,
 * le bouton « Publications plus anciennes ». Voir lib/v2/social/aJour.ts.
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { useCarteA } from '@/components/yoroi/v2/seances/kitA';
import { tapLeger } from '@/components/yoroi/v2/classements/kit';
import { JOURS_RECENTS } from '@/lib/v2/social/aJour';
import { traduire } from '@/lib/i18n/tr';

export function CarteAJour({ recentes }: { recentes: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  return (
    <View style={[carte, { alignItems: 'center', gap: 6, paddingVertical: 20 }]} accessible accessibilityRole="summary">
      <StickerSinon nom="kabu_fete" taille={76} />
      <Ink size={19} weight="black" accessibilityRole="header" style={{ textAlign: 'center' }}>
        {traduire('Tu es à jour')}
      </Ink>
      <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20, paddingHorizontal: 8 }}>
        {recentes > 0
          ? traduire('Tu as vu toutes les publications des {0} derniers jours.', JOURS_RECENTS)
          : traduire('Rien de nouveau ces {0} derniers jours.', JOURS_RECENTS)}
      </Ink>
    </View>
  );
}

/** Le séparateur bien visible, qui déplie les publications plus anciennes */
export function BoutonAnciennes({ deplie, onPress }: { deplie: boolean; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: c.divider }} />
      <Pressable
        onPress={deplie ? undefined : () => { tapLeger(); onPress(); }}
        disabled={deplie}
        accessibilityRole={deplie ? 'header' : 'button'}
        accessibilityLabel={deplie ? traduire('Publications plus anciennes') : traduire('Voir les publications plus anciennes')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: deplie ? 0 : 1, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : deplie ? 'transparent' : c.surface })}
      >
        <Ink size={13.5} weight="extraBold" color={c.textSecondary}>
          {traduire('Publications plus anciennes')}
        </Ink>
        {deplie ? null : <ChevronDown size={16} color={c.textSecondary} strokeWidth={2.4} />}
      </Pressable>
      <View style={{ flex: 1, height: 1, backgroundColor: c.divider }} />
    </View>
  );
}
