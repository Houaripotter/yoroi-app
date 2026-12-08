/**
 * 7 décembre 2026 : une personne dans une liste (recherche, suggestions, demandes, notifications) :
 * son avatar, son pseudo, une petite phrase, et à droite ses boutons.
 * 8 décembre 2026 (passe premium, accessibilité) : boutons de 44 px de haut, état « occupé » dit au lecteur d'écran.
 */
import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Avatar, tapLeger } from '@/components/yoroi/v2/classements/kit';

export function PetitBouton({ label, icone, onPress, genre = 'plein', occupe, accessibilityLabel }: { label: string; icone?: LucideIcon; onPress?: () => void; genre?: 'plein' | 'doux' | 'neutre'; occupe?: boolean; accessibilityLabel?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const Icone = icone;
  const fond = genre === 'plein' ? c.accent : genre === 'doux' ? c.fillSubtle : 'transparent';
  const encre = genre === 'plein' ? '#FFFFFF' : genre === 'doux' ? c.ink : c.textSecondary;
  return (
    <Pressable
      onPress={onPress && !occupe ? () => { tapLeger(); onPress(); } : undefined}
      disabled={!onPress || occupe}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !onPress || !!occupe, busy: !!occupe }}
      hitSlop={4}
      style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: fond, borderWidth: genre === 'neutre' ? 1 : 0, borderColor: c.divider, opacity: pressed ? 0.8 : 1 })}
    >
      {occupe ? <ActivityIndicator size="small" color={encre} /> : Icone ? <Icone size={16} color={encre} strokeWidth={2.6} /> : null}
      {label ? <Ink size={13.5} weight="black" color={encre} numberOfLines={1}>{label}</Ink> : null}
    </Pressable>
  );
}

export function LigneProfil({ avatar, pseudo, sous, droite, onPress, nonLu, premier }: { avatar: string; pseudo: string; sous?: string; droite?: React.ReactNode; onPress?: () => void; nonLu?: boolean; premier?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={onPress ? () => { tapLeger(); onPress(); } : undefined}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: premier ? 0 : 1, borderColor: c.divider, backgroundColor: pressed && onPress ? c.fillSoft : nonLu ? c.fillSubtle : 'transparent' })}
    >
      <Avatar cle={avatar} taille={46} />
      <View style={{ flex: 1, gap: 2 }}>
        <Ink size={15} weight="black" numberOfLines={1}>{pseudo}</Ink>
        {sous ? <Ink size={12.5} weight="medium" color={c.textSecondary} numberOfLines={2}>{sous}</Ink> : null}
      </View>
      {droite ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{droite}</View> : null}
      {nonLu ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.accent }} /> : null}
    </Pressable>
  );
}

/** Le cadre blanc arrondi qui porte une liste de LigneProfil */
export function ListeProfils({ children }: { children: React.ReactNode }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return <View style={{ borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, overflow: 'hidden' }}>{children}</View>;
}
