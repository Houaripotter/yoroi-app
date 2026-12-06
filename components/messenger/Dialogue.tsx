/**
 * components/messenger/Dialogue.tsx : les fenêtres de question de la messagerie (14 novembre 2026)
 *
 * Demande de Houari : plus de fenêtres grises d'Apple dans Yoroi Chat.
 * dialogue() s'appelle comme Alert.alert (titre, texte, boutons) et ouvre une
 * jolie fenêtre aux couleurs de la messagerie. DialogueHote est posé une fois
 * dans la mise en page de la messagerie.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@/components/IoniconsRTL';
import { AppText } from '@/components/AppText';
import * as Haptics from '@/utils/haptics';
import { tOutsideReact } from '@/utils/i18n';
import { M, P, R, vivants } from './habillage';

export type BoutonDialogue = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type Demande = { titre: string; texte?: string; boutons: BoutonDialogue[]; icone?: string };

let ouvrir: ((d: Demande) => void) | null = null;

/** Ouvre la fenêtre. Sans bouton, un seul « OK ». */
export function dialogue(titre: string, texte?: string, boutons?: BoutonDialogue[], icone?: string) {
  const d: Demande = { titre, texte, boutons: boutons && boutons.length ? boutons : [{ text: 'OK' }], icone };
  if (ouvrir) ouvrir(d);
}

export function DialogueHote() {
  const [d, setD] = useState<Demande | null>(null);
  useEffect(() => {
    ouvrir = (x) => { void Haptics.selectionAsync(); setD(x); };
    return () => { ouvrir = null; };
  }, []);
  if (!d) return null;
  const annuler = d.boutons.find((b) => b.style === 'cancel');
  const autres = d.boutons.filter((b) => b.style !== 'cancel');
  // 15 novembre 2026 : on attend que la fenêtre soit bien fermée (iOS refuse d'ouvrir les photos ou la caméra pendant qu'elle se ferme)
  const fermer = (b?: BoutonDialogue) => { setD(null); if (b?.onPress) setTimeout(b.onPress, 350); };
  return (
    <Modal visible transparent animationType="none" onRequestClose={() => fermer(annuler)}>
      <Animated.View style={s.voile}>
        <PressableDoux style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onPress={() => fermer(annuler)} accessibilityLabel={tOutsideReact('Fermer')} />
        <Animated.View style={s.boite}>
          <View style={s.rond}>
            <Ionicons name={(d.icone ?? 'chatbubble-ellipses') as never} size={28} color={M.accent} />
          </View>
          <AppText style={s.titre}>{d.titre}</AppText>
          {d.texte ? <AppText style={s.texte}>{d.texte}</AppText> : null}
          <View style={s.boutons}>
            {autres.map((b, i) => (
              <PressableDoux
                key={`${b.text}_${i}`}
                onPress={() => fermer(b)}
                style={({ pressed }) => [s.btn, b.style === 'destructive' ? s.btnRouge : i === 0 ? s.btnPlein : s.btnClair, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
              >
                <AppText style={[s.btnTxt, (b.style === 'destructive' || i === 0) ? { color: '#FFFFFF' } : { color: M.accent }]}>{b.text}</AppText>
              </PressableDoux>
            ))}
            {annuler ? (
              <PressableDoux onPress={() => fermer(annuler)} style={({ pressed }) => [s.btn, s.btnAnnuler, pressed && { opacity: 0.8 }]} accessibilityRole="button">
                <AppText style={[s.btnTxt, { color: M.encre2 }]}>{annuler.text}</AppText>
              </PressableDoux>
            ) : null}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const s = vivants(() => ({
  voile: { flex: 1, backgroundColor: 'rgba(20,24,45,0.45)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  boite: {
    width: '100%', maxWidth: 360, backgroundColor: M.surface, borderRadius: R(26), paddingTop: 22, paddingBottom: 16, paddingHorizontal: 18,
    alignItems: 'center', gap: 8, shadowColor: '#1D2033', shadowOpacity: 0.25, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12,
  },
  rond: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#E6F0FC', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  titre: { ...P(), fontSize: 19, fontWeight: '900', color: M.encre, textAlign: 'center' },
  texte: { ...P(), fontSize: 15, lineHeight: 21, color: M.encre2, textAlign: 'center' },
  boutons: { alignSelf: 'stretch', gap: 8, marginTop: 10 },
  btn: { minHeight: 48, borderRadius: R(16), alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  btnPlein: { backgroundColor: M.accent },
  btnClair: { backgroundColor: '#E6F0FC' },
  btnRouge: { backgroundColor: '#E5484D' },
  btnAnnuler: { backgroundColor: 'transparent' },
  btnTxt: { ...P(), fontSize: 16, fontWeight: '800' },
}));
