// 5 decembre 2026 : l'entree bien visible vers les classements et le fil, en haut du Dojo
// (avant, elle etait cachee tout en bas dans « Combat et partage »)
import React from 'react';
import { Pressable, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { carteBlanche, ton } from '@/components/yoroi/v2/seance/pastel';
import { traduire } from '@/lib/i18n/tr';

type Props = {
  onClassements: () => void;
  onFil: () => void;
};

export function CarteCommunaute({ onClassements, onFil }: Props) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = ton('creme');
  const ciel = ton('ciel');
  const bouton = (
    libelle: string,
    icone: React.ComponentProps<typeof MaterialCommunityIcons>['name'],
    fond: string,
    encre: string,
    onPress: () => void,
  ) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 48,
        borderRadius: 14,
        backgroundColor: fond,
        opacity: pressed ? 0.8 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 10,
      })}
    >
      <MaterialCommunityIcons name={icone} size={20} color={encre} />
      <Ink size={14} weight="extraBold" color={encre} numberOfLines={1}>{libelle}</Ink>
    </Pressable>
  );

  return (
    <View style={{ ...carteBlanche(c.surface, c.border), padding: 16, gap: 14 }}>
      <Pressable
        onPress={onClassements}
        accessibilityRole="button"
        accessibilityLabel={traduire('Classements et fil. Défie tes amis, publie tes séances.')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: creme.fond, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialCommunityIcons name="trophy" size={28} color={creme.encre} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Ink size={12.5} weight="extraBold" color={creme.encre}>{traduire('Nouveau')}</Ink>
          <Ink size={19} weight="black" tight numberOfLines={1}>{traduire('Classements et fil')}</Ink>
          <Ink size={12.5} color={c.textSecondary} numberOfLines={2}>{traduire('Défie tes amis, publie tes séances.')}</Ink>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {bouton(traduire('Classements'), 'podium', creme.fond, creme.encre, onClassements)}
        {bouton(traduire('Le fil'), 'account-group', ciel.fond, ciel.encre, onFil)}
      </View>
    </View>
  );
}
