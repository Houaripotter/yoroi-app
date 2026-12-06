/**
 * 6 décembre 2026 (maquette 18B) : « Ton chemin », les prochaines récompenses du Dojo l'une sous l'autre.
 * La plus proche en bleu, les deux suivantes en or, les autres en gris : on voit toujours ce qui est juste devant,
 * et la suivante juste derrière. La liste vient de lib/v2/dojo/chemin.ts.
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { carteBlanche } from '@/components/yoroi/v2/seance/pastel';
import { traduire } from '@/lib/i18n/tr';
import type { EtatEtape } from '@/lib/v2/dojo/chemin';
import { Bar, ChevronIcon, tap } from './parts';

export type ItemChemin = {
  key: string;
  etat: EtatEtape;
  titre: string;
  sous?: string;
  reste: string;
  visuel: React.ReactNode;
  progres?: number;
  onPress?: () => void;
};

const ROND = 48;

export function CheminRecompenses({ items, titre, onTout }: { items: ItemChemin[]; titre?: string; onTout?: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  if (!items.length) return null;
  const couleur = (e: EtatEtape) => (e === 'maintenant' ? c.accent : e === 'proche' ? c.goldDeep : c.textMuted);
  const bord = (e: EtatEtape) => (e === 'maintenant' ? c.accent : e === 'proche' ? c.gold : c.border);
  return (
    <View style={{ ...carteBlanche(c.surface, c.border), paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <Ink size={12} weight="black" color={c.accentText} style={{ letterSpacing: 1, flex: 1 }} accessibilityRole="header">
          {titre ?? traduire('TON CHEMIN, CE QUI T’ATTEND')}
        </Ink>
        {onTout ? (
          <Pressable onPress={() => { tap(); onTout(); }} accessibilityRole="button" hitSlop={10} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 3, opacity: pressed ? 0.6 : 1 })}>
            <Ink size={13} weight="extraBold" color={c.accent}>{traduire('Tout')}</Ink>
            <ChevronIcon size={13} color={c.accent} />
          </Pressable>
        ) : null}
      </View>
      {items.map((it, i) => {
        const dernier = i === items.length - 1;
        const contenu = (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: ROND, alignItems: 'center' }}>
              <View
                style={{
                  width: ROND,
                  height: ROND,
                  borderRadius: ROND / 2,
                  borderWidth: 3,
                  borderColor: bord(it.etat),
                  backgroundColor: it.etat === 'maintenant' ? c.accentTint : c.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  opacity: it.etat === 'plus_tard' ? 0.75 : 1,
                }}
              >
                {it.visuel}
              </View>
              {!dernier ? <View style={{ flex: 1, width: 4, minHeight: 14, borderRadius: 2, backgroundColor: c.fillSoft, marginVertical: 3 }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: dernier ? 10 : 14, paddingTop: 2, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ink size={15} weight="black" numberOfLines={2} style={{ flex: 1 }}>{it.titre}</Ink>
                {it.onPress ? <ChevronIcon size={14} /> : null}
              </View>
              {it.sous ? <Ink size={12.5} color={c.textSecondary} numberOfLines={2}>{it.sous}</Ink> : null}
              <Ink size={13.5} weight="extraBold" color={couleur(it.etat)}>{it.reste}</Ink>
              {it.progres !== undefined && it.etat !== 'plus_tard' ? (
                <View style={{ marginTop: 4 }}>
                  <Bar progress={it.progres} color={it.etat === 'maintenant' ? c.accent : c.gold} track={c.fillSoft} height={6} />
                </View>
              ) : null}
            </View>
          </View>
        );
        return it.onPress ? (
          <Pressable
            key={it.key}
            onPress={() => {
              tap();
              it.onPress?.();
            }}
            accessibilityRole="button"
            accessibilityLabel={[it.titre, it.sous, it.reste].filter(Boolean).join(', ')}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            {contenu}
          </Pressable>
        ) : (
          <View key={it.key} accessible accessibilityLabel={[it.titre, it.sous, it.reste].filter(Boolean).join(', ')}>
            {contenu}
          </View>
        );
      })}
    </View>
  );
}
