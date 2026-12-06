/**
 * components/messenger/BoutonTest.tsx : les boutons de test de la messagerie
 *
 * 15 novembre 2026 (Houari) : pour voir tout de suite les petites fenêtres
 * « vient de se connecter », les messages reçus et la lumière orange, sans
 * attendre qu'un vrai collègue écrive. Rien n'est envoyé ni écrit en base.
 * 16 novembre 2026 (Houari) : visible seulement en mode créateur (et jamais pour les autres utilisateurs).
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import * as Haptics from '@/utils/haptics';
import { useMessengerSiDispo } from '@/lib/messenger/MessengerContext';
import { FondScene, SCENES } from '@/components/messenger/Scenes';
import { FondConversation, FONDS } from '@/components/messenger/Fonds';
import { IconeWebcam } from '@/components/messenger/Webcam';
import { useCreatorMode } from '@/hooks/useCreatorMode';

export function BoutonTest() {
  const m = useMessengerSiDispo();
  const [apercu, setApercu] = React.useState(false);
  const createur = useCreatorMode();
  if (!createur.isCreator || !m) return null;
  const b = (label: string, onPress: () => void, actif = false) => (
    <PressableDoux
      key={label}
      onPress={() => { void Haptics.selectionAsync(); onPress(); }}
      style={({ pressed }) => [s.btn, actif && s.btnActif, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <AppText noTranslate style={[s.txt, actif && { color: '#FFFFFF' }]}>{label}</AppText>
    </PressableDoux>
  );
  return (
    <View style={s.boite}>
      <AppText noTranslate style={s.titre}>Tester la messagerie</AppText>
      <View style={s.ligne}>
        {b('Une connexion', () => m.tester('connexion'))}
        {b('3 connexions', () => m.tester('plusieurs'))}
        {b('4 connexions', () => m.tester('beaucoup'))}
      </View>
      <View style={s.ligne}>
        {b('Message reçu', () => m.tester('message'))}
        {b('Un wizz', () => m.tester('wizz'))}
        {b('3 messages', () => m.tester('messages'))}
        {b('Connexions et messages', () => m.tester('melange'))}
      </View>
      <View style={s.ligne}>
        {b(m.simulation ? 'Arrêter les 5 s' : 'Toutes les 5 s', m.basculerSimulation, m.simulation)}
        {b('Tout remettre à zéro', () => { if (m.simulation) m.basculerSimulation(); m.tester('effacer'); })}
        {b(apercu ? 'Cacher les dessins' : 'Voir scènes, fonds, webcam', () => setApercu((v) => !v), apercu)}
      </View>
      {apercu ? (
        <View style={{ gap: 8 }}>
          <AppText noTranslate style={s.titre}>Scènes</AppText>
          <View style={s.ligne}>
            {SCENES.map((x) => (
              <View key={x.id} style={s.vignette}><FondScene id={x.id} voile={0} /></View>
            ))}
          </View>
          <AppText noTranslate style={s.titre}>Fonds animés</AppText>
          <View style={s.ligne}>
            {FONDS.filter((f) => f.anime).map((f) => (
              <View key={f.id} style={[s.vignette, { height: 120 }]}><FondConversation id={f.id} /></View>
            ))}
          </View>
          <View style={[s.ligne, { alignItems: 'center' }]}><IconeWebcam taille={20} /><IconeWebcam taille={48} /></View>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  boite: { borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: '#F28C1B', backgroundColor: '#FFF7EC', padding: 12, gap: 8 },
  titre: { fontSize: 14, fontWeight: '800', color: '#9A4D00' },
  ligne: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F5C27A' },
  btnActif: { backgroundColor: '#F28C1B', borderColor: '#F28C1B' },
  txt: { fontSize: 14, fontWeight: '700', color: '#7A3E00' },
  vignette: { width: 150, height: 56, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#E3C9A3' },
});
