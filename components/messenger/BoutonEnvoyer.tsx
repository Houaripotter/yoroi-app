/**
 * components/messenger/BoutonEnvoyer.tsx : « Envoyer à un collègue » (16 novembre 2026)
 *
 * L'avion en papier en pixel art, à poser sur une fiche de YOROI. Un appui ouvre
 * un petit choix :
 *  - Yoroi Chat : la fiche part à un collègue de YOROI (si la messagerie existe) ;
 *  - WhatsApp, mail, SMS… : le partage du téléphone, avec le nom de la fiche et
 *    le lien vers YOROI (16 novembre 2026, Houari : « ça nous fait de la pub »).
 * Jamais de donnée patient : seulement le nom de la fiche.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useState } from 'react';
import { Image, Modal, Platform, Pressable, Share, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@/components/IoniconsRTL';
import { AppText as Text } from '@/components/AppText';
import { messagerieConfiguree } from '@/lib/messenger/client';
import { envoyerAUnCollegue, NOM_GENRE, type ElementPartage } from '@/lib/messenger/partage';
import { tA11y, tOutsideReact } from '@/utils/i18n';
import { useTheme } from '@/hooks/useTheme';
// Yoroi Chat : pas de tuiles d'accueil comme dans YOROI
const tuilePourRoute = (_route: string): { label: string; sub?: string } | null => null;
import * as Haptics from '@/utils/haptics';
import { track } from '@/lib/messenger/suivi';
import { showAlert } from '@/utils/showAlert';

const AVION_PIXEL = require('@/assets/messenger/avion_pixel.webp');
const SITE_INRO = 'https://inro-app.fr';

/** Le partage du téléphone : WhatsApp, mail, SMS… */
export async function partagerHorsInro(e: ElementPartage): Promise<void> {
  const titre = `${tOutsideReact(NOM_GENRE[e.genre])} : ${e.titre}`;
  const pub = tOutsideReact('À retrouver dans YOROI, l\'app des soignants');
  void track('fiche_pdf', { item: e.genre, source: 'partage_externe' });
  try {
    await Share.share(Platform.OS === 'ios' ? { message: `${titre}\n${pub}`, url: SITE_INRO } : { message: `${titre}\n${pub} : ${SITE_INRO}`, title: titre });
  } catch { /* partage annulé */ }
}

export function BoutonEnvoyer({ element, taille = 28, style, pdf }: {
  /** couleur : gardée pour les anciens appels, le sticker a ses propres couleurs (16 novembre 2026) */
  element: ElementPartage | null; couleur?: string; taille?: number; style?: StyleProp<ViewStyle>;
  /** 22 novembre 2026 (Houari) : la fiche entière en PDF, comme les cartes. Donné seulement aux premium. */
  pdf?: () => Promise<void>;
}) {
  const { colors } = useTheme();
  const [choix, setChoix] = useState(false);
  if (!element || Platform.OS === 'web') return null;

  const ouvrir = () => {
    void Haptics.selectionAsync();
    // Sans messagerie sur cet appareil : directement le partage du téléphone
    if (!messagerieConfiguree && !pdf) { void partagerHorsInro(element); return; }
    setChoix(true);
  };

  return (
    <>
      <PressableDoux
        onPress={ouvrir}
        hitSlop={10}
        style={({ pressed }) => [{ padding: 6, opacity: pressed ? 0.6 : 1 }, style]}
        accessibilityRole="button"
        accessibilityLabel={tA11y('Partager cette fiche')}
      >
        {/* 16 novembre 2026 (Houari) : l'avion en pixel art, comme les émoticônes de la messagerie */}
        <Image source={AVION_PIXEL} style={{ width: taille, height: taille }} />
      </PressableDoux>
      <Modal visible={choix} transparent animationType="fade" onRequestClose={() => setChoix(false)}>
        <PressableDoux style={s.voile} onPress={() => setChoix(false)} accessibilityLabel={tA11y('Fermer')}>
          <PressableDoux style={[s.feuille, { backgroundColor: colors.backgroundCard }]} onPress={() => {}}>
            <Text style={[s.titre, { color: colors.text }]}>Partager</Text>
            <Text style={[s.sous, { color: colors.textSecondary }]} numberOfLines={2}>{element.titre}</Text>
            {pdf && (
              <PressableDoux
                onPress={() => {
                  setChoix(false);
                  void Haptics.selectionAsync();
                  setTimeout(() => { pdf().catch(() => showAlert(tOutsideReact('Le PDF n\'a pas pu être créé. Réessaie.'))); }, 350);
                }}
                style={({ pressed }) => [s.ligne, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
                accessibilityRole="button"
              >
                <View style={[s.icone, s.iconeRond, { backgroundColor: '#B54D80' }]}><Ionicons name="document-text" size={20} color="#FFFFFF" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.ligneTitre, { color: colors.text }]}>Télécharger en PDF</Text>
                  <Text style={[s.ligneSous, { color: colors.textSecondary }]}>La fiche complète, à garder ou à imprimer</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </PressableDoux>
            )}
            {messagerieConfiguree && <PressableDoux
              onPress={() => { setChoix(false); void Haptics.selectionAsync(); envoyerAUnCollegue(element); }}
              style={({ pressed }) => [s.ligne, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
              accessibilityRole="button"
            >
              <Image source={AVION_PIXEL} style={s.icone} />
              <View style={{ flex: 1 }}>
                <Text style={[s.ligneTitre, { color: colors.text }]}>Yoroi Chat</Text>
                <Text style={[s.ligneSous, { color: colors.textSecondary }]}>À un collègue qui a YOROI</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </PressableDoux>}
            <PressableDoux
              onPress={() => { setChoix(false); setTimeout(() => void partagerHorsInro(element), 350); }}
              style={({ pressed }) => [s.ligne, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
              accessibilityRole="button"
            >
              <View style={[s.icone, s.iconeRond]}><Ionicons name="share-social" size={20} color="#FFFFFF" /></View>
              <View style={{ flex: 1 }}>
                <Text style={[s.ligneTitre, { color: colors.text }]}>WhatsApp, mail, SMS…</Text>
                <Text style={[s.ligneSous, { color: colors.textSecondary }]}>Le nom de la fiche et le lien vers YOROI</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </PressableDoux>
          </PressableDoux>
        </PressableDoux>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  voile: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  feuille: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 34, gap: 10 },
  titre: { fontSize: 20, fontWeight: '900' },
  sous: { fontSize: 14, marginTop: -4, marginBottom: 4 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, padding: 12 },
  icone: { width: 40, height: 40 },
  iconeRond: { borderRadius: 20, backgroundColor: '#25A35A', alignItems: 'center', justifyContent: 'center' },
  ligneTitre: { fontSize: 16, fontWeight: '800' },
  ligneSous: { fontSize: 12.5, marginTop: 1 },
});

/** Pour l'en-tête commun des outils et des scores : le titre vient du catalogue des raccourcis */
export function BoutonEnvoyerEntete({ route, genre }: { route: string; genre: 'outil' | 'score' }) {
  const { colors } = useTheme();
  const tuile = tuilePourRoute(route);
  if (!tuile) return null;
  return (
    <BoutonEnvoyer
      element={{ lien: route, titre: tOutsideReact(tuile.label), sous: tuile.sub ? tOutsideReact(tuile.sub) : undefined, genre }}
      couleur={colors.text}
      style={{ marginRight: 6 }}
    />
  );
}
