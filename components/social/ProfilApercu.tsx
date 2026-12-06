/**
 * components/social/ProfilApercu.tsx : toucher la photo d'un ami pour la voir en grand
 * (6 décembre 2026, Houari). Sa photo en grand, son pseudo, son message perso,
 * et un bouton pour lui écrire dans Yoroi Chat.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText as Text } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { estPhoto, imageDe } from '@/components/messenger/ui';
import { ouvrirDirect } from '@/lib/messenger/api';
import type { Profil } from '@/lib/messenger/types';
import * as Haptics from '@/utils/haptics';

export function ProfilApercu({ profil, moi, onFermer }: { profil: Profil | null; moi?: boolean; onFermer: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [ouverture, setOuverture] = useState(false);
  if (!profil) return null;
  const cote = Math.min(width - 40, height * 0.55, 520);

  const ecrire = async () => {
    if (ouverture) return;
    setOuverture(true);
    void Haptics.selectionAsync();
    try {
      const conv = await ouvrirDirect(profil.id);
      onFermer();
      router.push(`/messenger/conversation/${conv}` as Href);
    } catch {
      setOuverture(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onFermer} statusBarTranslucent>
      <PressableDoux style={s.fond} onPress={onFermer} accessibilityRole="button" accessibilityLabel="Fermer">
        <PressableDoux onPress={onFermer} hitSlop={12} style={[s.fermer, { top: insets.top + 10 }]} accessibilityRole="button" accessibilityLabel="Fermer">
          <Ionicons name="close" size={30} color="#FFFFFF" />
        </PressableDoux>
        <PressableDoux onPress={() => undefined} style={{ alignItems: 'center' }}>
          <View style={[s.cadre, { width: cote, height: cote, borderRadius: cote / 2 }]}>
            {estPhoto(profil.image_perso)
              ? <Image source={{ uri: profil.image_perso }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
              : <Image source={imageDe(profil.image_perso)} style={{ width: cote * 0.8, height: cote * 0.8 }} resizeMode="contain" />}
          </View>
          <Text noTranslate style={s.nom} numberOfLines={1}>{profil.pseudo}</Text>
          {profil.message_perso ? <Text noTranslate style={s.message} numberOfLines={3}>{profil.message_perso}</Text> : null}
          {!moi ? (
            <PressableDoux onPress={() => void ecrire()} style={s.bouton} accessibilityRole="button">
              {ouverture ? <ActivityIndicator color="#A23B5B" /> : (<>
                <Ionicons name="chatbubble-ellipses" size={18} color="#A23B5B" />
                <Text style={s.boutonTxt}>Lui écrire</Text>
              </>)}
            </PressableDoux>
          ) : null}
        </PressableDoux>
      </PressableDoux>
    </Modal>
  );
}

const s = StyleSheet.create({
  fond: { flex: 1, backgroundColor: 'rgba(10,10,20,0.88)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  fermer: { position: 'absolute', right: 20 },
  cadre: { overflow: 'hidden', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#FFFFFF' },
  nom: { color: '#FFFFFF', fontSize: 26, fontWeight: '900', marginTop: 18, maxWidth: 320, textAlign: 'center' },
  message: { color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 21, marginTop: 6, maxWidth: 320, textAlign: 'center' },
  bouton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 20, minHeight: 48, justifyContent: 'center', marginTop: 20, minWidth: 160 },
  boutonTxt: { color: '#A23B5B', fontSize: 16, fontWeight: '900' },
});
