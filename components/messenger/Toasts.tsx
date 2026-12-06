/**
 * components/messenger/Toasts.tsx : les petites fenêtres « X vient de se connecter »
 *
 * Elles s'empilent en bas à droite comme à l'époque (quatre au plus), glissent
 * en entrant et disparaissent seules après quelques secondes.
 *
 * 14 novembre 2026 (Houari) : elles s'affichent partout dans l'app, pas
 * seulement dans la messagerie, sauf pendant le mode ACR.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect } from 'react';
// 14 novembre 2026 : le logo d'Yoroi Chat (bulle bleue, cœur et tracé), à la place du logo de YOROI
const LOGO_MESSENGER = require('@/assets/messenger/logo_messenger.webp');
import { Image, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { LinearTransition, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, usePathname } from 'expo-router';
import { AppText, PoliceSysteme } from '@/components/AppText';
import { usePanic } from '@/context/PanicContext';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import { Ionicons } from '@/components/IoniconsRTL';
import { STICKERS } from '@/components/Sticker';
import { M } from './ui';
import { Cadre } from './fenetre';
import { FlashOrange } from './FlashOrange';
import { alerteActive } from '@/lib/messenger/reglagesAlertes';
import { H, vivants, P } from '@/components/messenger/habillage';

/** 15 novembre 2026 (Houari) : la petite fenêtre d'un wizz tremble fort, comme la fenêtre de conversation */
function Secousse({ actif, children }: { actif?: boolean; children: React.ReactNode }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (!actif || !alerteActive('secousse')) return;
    const pas = [20, -20, 18, -18, 20, -20, 16, -16, 18, -18, 14, -14, 16, -16, 12, -12, 14, -14, 10, -10, 8, -8, 6, -6, 4, -4, 2, -2, 0];
    x.value = withDelay(450, withSequence(...pas.map((v) => withTiming(v, { duration: 55 }))));
  }, [actif, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

export function Toasts() {
  const { toasts, fermerToast } = useMessenger();
  const insets = useSafeAreaInsets();
  const { isPanicOpen, isPanicActive } = usePanic();
  // 15 novembre 2026 (Houari) : toujours en bas à droite, et la fenêtre monte du bas de l'écran comme à l'époque.
  // Au-dessus de la barre d'onglets, ou de la zone d'écriture dans une conversation.
  const chemin = usePathname();
  const enConversation = chemin.startsWith('/messenger/conversation');
  const basPile = insets.bottom + (enConversation ? 150 : chemin.startsWith('/messenger') ? 16 : 52);
  if (toasts.length === 0 || isPanicOpen || isPanicActive) return null;
  return (
    <PoliceSysteme.Provider value>
    <View pointerEvents="box-none" style={[s.pile, { bottom: basPile }]}>
      {toasts.map((t) => (
        <Animated.View key={t.id} entering={SlideInDown.duration(520)} exiting={SlideOutDown.duration(380)} layout={LinearTransition.duration(260)}>
          {/* 14 novembre 2026 : une vraie petite fenêtre, barre de titre et corps en dégradé clair */}
          <Secousse actif={t.wizz}>
          <PressableDoux onPress={() => { fermerToast(t.id); if (t.conv) router.push(`/messenger/conversation/${t.conv}` as never); }} style={s.toast} accessibilityRole="alert" accessibilityLabel={`${t.titre} ${t.texte}`}>
            <LinearGradient colors={[M.barre1, M.barre2, M.barre3]} locations={[0, 0.55, 1]} style={s.barre}>
              {/* 15 novembre 2026 (Houari) : un message reçu fait clignoter la fenêtre en orange, comme à l'époque */}
              {t.conv || t.texte.startsWith('dit') ? <FlashOrange actif rayon={0} /> : null}
              <Image source={LOGO_MESSENGER} style={s.logo} resizeMode="contain" />
              <AppText noTranslate style={s.barreTxt} numberOfLines={1}>INRŌ Chat</AppText>
              <PressableDoux onPress={() => fermerToast(t.id)} hitSlop={10} style={s.croix} accessibilityRole="button" accessibilityLabel="Fermer">
                <Ionicons name="close" size={16} color={M.barreTexte} />
              </PressableDoux>
            </LinearGradient>
            <LinearGradient colors={[M.fond3, M.fond2, M.teinte]} style={s.corps}>
              <Cadre image={t.image} taille={46} />
              <View style={{ flex: 1 }}>
                <AppText noTranslate style={s.titre} numberOfLines={1}>{t.titre}</AppText>
                <AppText noTranslate style={s.texte} numberOfLines={2}>{t.texte}</AppText>
              </View>
            </LinearGradient>
          </PressableDoux>
          </Secousse>
        </Animated.View>
      ))}
    </View>
    </PoliceSysteme.Provider>
  );
}

const s = vivants(() => ({
  // 15 novembre 2026 (Houari) : la première arrivée reste en bas, les suivantes s'empilent au-dessus
  pile: { position: 'absolute', right: 12, gap: 8, alignItems: 'flex-end', flexDirection: 'column-reverse' },
  toast: {
    width: 262, borderRadius: H.bulles ? 18 : 7, overflow: 'hidden', borderWidth: 1, borderColor: H.bulles ? M.bord : M.barreBord,
    backgroundColor: M.surface,
    shadowColor: '#1B3F8F', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 7,
  },
  barre: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 5, borderBottomWidth: H.bulles ? 0 : 1, borderBottomColor: M.barreBord },
  logo: { width: 18, height: 18 },
  barreTxt: { ...P(), flex: 1, fontSize: 13, fontWeight: '700', color: M.barreTexte },
  croix: H.bulles
    ? { width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(29,22,64,0.07)', alignItems: 'center', justifyContent: 'center' }
    : { width: 28, height: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  corps: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 10 },
  titre: { ...P(), fontSize: 15, fontWeight: '800', color: M.encre },
  texte: { ...P(), fontSize: 13.5, color: M.encre2, lineHeight: 18 },
}));
