/**
 * Feuille basse simple (Modal) pour les choix rapides de la saisie de seance.
 */
import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { intensite } from '@/lib/v2/intensite';
import { traduire } from '@/lib/i18n/tr';
import { selectionAsync } from '@/lib/v2/vibrations';
import { useFeuilleCentree } from '@/lib/v2/nav/useGrandEcran';
import { CroixFermer } from '@/components/yoroi/v2/ui/FermerFeuille';

/** 6 décembre 2026 (Houari : « une bonne pop-up bien au milieu ») : `centre` en fait une fenêtre au centre de l'écran, avec une croix */
export function Sheet({ visible, onClose, title, children, scroll = false, centre = false }: { visible: boolean; onClose: () => void; title?: string; children: React.ReactNode; scroll?: boolean; centre?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  // 31 octobre 2026 : en grand ecran, une fenetre centree
  const centree = useFeuilleCentree();
  const body = (
    <View style={{ gap: 12 }}>
      {title ? <Ink size={centre ? 24 : 22} weight="black" tight style={{ paddingHorizontal: centre ? 36 : 4, textAlign: centre ? 'center' : undefined }}>{title}</Ink> : null}
      {children}
    </View>
  );
  if (centre) {
    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={['portrait', 'landscape']}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(16,18,30,0.55)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }} accessibilityLabel={traduire('Fermer')}>
            <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: 460, maxHeight: '100%', backgroundColor: c.background, borderRadius: 30, paddingTop: 20, paddingHorizontal: 18, paddingBottom: 16, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 16 }}>
              <View style={{ position: 'absolute', right: 12, top: 12, zIndex: 2 }}>
                <CroixFermer onPress={onClose} />
              </View>
              {scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{body}</ScrollView> : body}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    );
  }
  return (
    <Modal visible={visible} transparent animationType={centree ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent supportedOrientations={centree ? ['portrait', 'landscape'] : undefined}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable onPress={onClose} style={[{ flex: 1, backgroundColor: 'rgba(29,32,41,0.45)', justifyContent: 'flex-end' }, centree?.fond]} accessibilityLabel={traduire("Fermer")}>
          <Pressable onPress={() => {}} style={[{ backgroundColor: c.background, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 12, paddingHorizontal: 22, paddingBottom: insets.bottom + 20, maxHeight: '88%' }, centree ? { ...centree.carte, paddingBottom: 22 } : null]}>
            <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.border, marginBottom: 14 }} />
            {scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{body}</ScrollView> : body}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * Rangee de pastilles a choix unique.
 * 17 octobre : niveau (facultatif) colore la pastille choisie sur l'echelle d'intensite commune
 * (lib/v2/intensite.ts) ; sans niveau, rien ne change pour les autres ecrans.
 */
export function ChoiceRow<T extends string | number>({ options, value, onChange, columns, niveau }: { options: { value: T; label: string }[]; value: T | null | undefined; onChange: (v: T | null) => void; columns?: number; niveau?: (v: T) => number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = o.value === value;
        const teinte = niveau ? intensite(niveau(o.value)) : null;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => { selectionAsync().catch(() => {}); onChange(on ? null : o.value); }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexBasis: columns ? `${Math.floor(100 / columns) - 3}%` : undefined,
              minHeight: 46,
              paddingHorizontal: 12,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              // (vague 39) surfaces du theme : lisible en clair comme en sombre
              backgroundColor: on ? (teinte ? teinte.fill : c.primary) : pressed ? c.fillSubtle : teinte ? teinte.tint : c.fillSoft,
              borderWidth: 0,
              borderColor: c.border,
            })}
          >
            {/* 6 décembre 2026 : le choix fait porte une coche, on voit qu'il est pris */}
            <Ink size={14} weight={on ? 'extraBold' : 'bold'} color={on ? (teinte ? teinte.onFill : c.onPrimary) : teinte ? teinte.text : c.ink}>{on ? `✓ ${traduire(o.label)}` : traduire(o.label)}</Ink>
          </Pressable>
        );
      })}
    </View>
  );
}
