/**
 * 5 decembre 2026 (maquette 5, Houari) : publier la seance dans le fil, juste a la fin, quand on est fier.
 * Un geste : ouvre l'ecran Publier avec la seance deja jointe (resume sans poids ni donnees sante).
 * 11 decembre 2026 (Houari) : ouvre d'abord les cartes de la seance (app/partage-seance.tsx) ; on en choisit une,
 * puis Publier (le fil) ou Story. L'ecran texte seul reste dans le fil.
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight, Upload } from 'lucide-react-native';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { traduire } from '@/lib/i18n/tr';

export function PublierFil({ onPress }: { onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const creme = useTeinte('creme');
  return (
    <Pressable
      onPress={() => {
        impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={traduire('Publier dans le fil. Tes amis voient ta séance, jamais ton poids ni tes données santé.')}
      style={({ pressed }) => ({ marginHorizontal: 22, marginTop: 16, minHeight: 64, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: creme.fond, opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: theme.colors.gold, alignItems: 'center', justifyContent: 'center' }}>
        <Upload size={22} color="#1D2033" strokeWidth={2.4} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Ink size={16} weight="black" color={creme.texte}>{traduire('Publier dans le fil')}</Ink>
        <Ink size={12.5} weight="bold" color={theme.colors.textSecondary}>{traduire('Choisis ta carte, puis Publier ou Story.')}</Ink>
      </View>
      <ChevronRight size={22} color={creme.texte} strokeWidth={2.4} />
    </Pressable>
  );
}
