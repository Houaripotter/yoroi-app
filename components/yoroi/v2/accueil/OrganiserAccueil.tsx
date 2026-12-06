/**
 * 6 décembre 2026 (Houari : « personnaliser et organiser mon accueil comme je veux ») : la feuille « Ton accueil ».
 * En haut, les cartes que tu vois tout de suite, avec ↑ ↓ pour les ranger ; en dessous, celles de « Voir plus »,
 * avec + pour les monter. Le détail des blocs du bas reste dans « Personnalise ton accueil » (Tes blocs).
 */
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { selectionAsync } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { traduire } from '@/lib/i18n/tr';
import { CARTES_HAUT, basculer, cartesDeVoirPlus, deplacer, useHautAccueil, type CarteHaut } from '@/lib/v2/accueil/hautAccueil';

function Rond({ texte, onPress, label, actif = true, plein = false }: { texte: string; onPress: () => void; label: string; actif?: boolean; plein?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={() => {
        selectionAsync().catch(() => {});
        onPress();
      }}
      disabled={!actif}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', opacity: actif ? 1 : 0.3, backgroundColor: plein ? c.accent : pressed ? c.fillSoft : c.surface, borderWidth: plein ? 0 : 1, borderColor: c.divider })}
    >
      <Ink size={17} weight="black" color={plein ? '#FFFFFF' : c.accent}>{texte}</Ink>
    </Pressable>
  );
}

export function OrganiserAccueil({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const { haut, changer } = useHautAccueil();
  const info = (id: CarteHaut) => CARTES_HAUT.find((x) => x.id === id)!;
  const bas = cartesDeVoirPlus(haut);
  const ligne = (id: CarteHaut, droite: React.ReactNode) => (
    <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.divider }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Ink size={15.5} weight="black">{info(id).titre}</Ink>
        <Ink size={12.5} color={c.textSecondary} numberOfLines={1}>{info(id).aide}</Ink>
      </View>
      {droite}
    </View>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title={traduire('Ton accueil, à ta façon')}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Ink size={12} weight="black" color={c.accentText} style={{ letterSpacing: 1, marginTop: 4, marginBottom: 6 }}>{traduire('EN HAUT, DANS CET ORDRE')}</Ink>
        {haut.length === 0 ? <Ink size={13} color={c.textSecondary} style={{ paddingVertical: 10 }}>{traduire('Rien en haut : tout est dans Voir plus.')}</Ink> : null}
        {haut.map((id, i) =>
          ligne(
            id,
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Rond texte="↑" label={traduire('Monter {0}', info(id).titre)} actif={i > 0} onPress={() => changer(deplacer(haut, id, -1))} />
              <Rond texte="↓" label={traduire('Descendre {0}', info(id).titre)} actif={i < haut.length - 1} onPress={() => changer(deplacer(haut, id, 1))} />
              <Rond texte="−" label={traduire('Mettre {0} dans Voir plus', info(id).titre)} onPress={() => changer(basculer(haut, id))} />
            </View>,
          ),
        )}
        <Ink size={12} weight="black" color={c.textSecondary} style={{ letterSpacing: 1, marginTop: 18, marginBottom: 6 }}>{traduire('DANS VOIR PLUS')}</Ink>
        {bas.map((id) => ligne(id, <Rond texte="+" plein label={traduire('Mettre {0} en haut', info(id).titre)} onPress={() => changer(basculer(haut, id))} />))}
        <View style={{ height: 12 }} />
      </ScrollView>
    </Sheet>
  );
}
