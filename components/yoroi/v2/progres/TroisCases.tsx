/**
 * 6 décembre 2026 (maquette 13A, Houari : « trop d'infos tue l'info ») : trois gros chiffres côte à côte.
 * Chaque case se touche pour aller au détail. Le chiffre en grand, ce qui bouge en couleur dessous.
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import { selectionAsync } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';

export type CaseChiffre = {
  cle: string;
  label: string;
  valeur: string;
  /** petit texte après le chiffre (« kg », « sur 6 ») */
  suffixe?: string;
  sous: string;
  couleurSous?: string;
  actif?: boolean;
  onPress?: () => void;
};

export function TroisCases({ cases }: { cases: CaseChiffre[] }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {cases.map((k) => (
        <Pressable
          key={k.cle}
          disabled={!k.onPress}
          onPress={() => {
            selectionAsync().catch(() => {});
            k.onPress?.();
          }}
          accessibilityRole="button"
          accessibilityState={k.actif !== undefined ? { expanded: k.actif } : undefined}
          accessibilityLabel={`${k.label} : ${k.valeur}${k.suffixe ? ` ${k.suffixe}` : ''}, ${k.sous}`}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 96,
            borderRadius: 20,
            paddingVertical: 12,
            paddingHorizontal: 8,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            backgroundColor: pressed ? c.fillSoft : c.surface,
            borderWidth: k.actif ? 2 : 0,
            borderColor: c.accent,
          })}
        >
          <Ink size={11.5} weight="extraBold" color={c.textSecondary} numberOfLines={1}>{k.label}</Ink>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
            <Ink size={22} weight="black" tight numberOfLines={1}>{k.valeur}</Ink>
            {k.suffixe ? <Ink size={12} weight="extraBold" color={c.textMuted} numberOfLines={1}>{k.suffixe}</Ink> : null}
          </View>
          <Ink size={11.5} weight="black" color={k.couleurSous ?? c.textSecondary} numberOfLines={2} style={{ textAlign: 'center' }}>{k.sous}</Ink>
        </Pressable>
      ))}
    </View>
  );
}
