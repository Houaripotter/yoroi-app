/**
 * components/messenger/SecousseWizz.tsx : tout l'écran tremble quand on reçoit un wizz
 *
 * 15 novembre 2026 (Houari) : comme à l'époque, un wizz fait trembler toute
 * l'app, où qu'on soit, en plus de la vibration du téléphone. Jamais pendant
 * le mode ACR, ni au statut « Au déchoc » (le wizz n'arrive pas jusqu'ici).
 * Dans la conversation concernée, c'est la conversation qui tremble déjà.
 */
import React, { useEffect, useRef } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { usePathname } from 'expo-router';
import { usePanic } from '@/context/PanicContext';
import { useMessengerSiDispo } from '@/lib/messenger/MessengerContext';
import { alerteActive } from '@/lib/messenger/reglagesAlertes';

export function SecousseWizz({ children }: { children: React.ReactNode }) {
  const m = useMessengerSiDispo();
  const { isPanicOpen, isPanicActive } = usePanic();
  const chemin = usePathname();
  const x = useSharedValue(0);
  const dernier = useRef(0);
  const wizz = m?.wizz;

  useEffect(() => {
    if (!wizz || wizz.le === dernier.current) return;
    dernier.current = wizz.le;
    if (isPanicOpen || isPanicActive || !alerteActive('secousse')) return;
    if (chemin === `/messenger/conversation/${wizz.conv}`) return;
    // 15 novembre 2026 (Houari) : plus fort et plus long, environ une seconde et demie
    const pas = [20, -20, 18, -18, 20, -20, 16, -16, 18, -18, 14, -14, 16, -16, 12, -12, 14, -14, 10, -10, 8, -8, 6, -6, 4, -4, 2, -2, 0];
    x.value = withSequence(...pas.map((v) => withTiming(v, { duration: 55 })));
  }, [wizz, isPanicOpen, isPanicActive, chemin, x]);

  const style = useAnimatedStyle(() => ({ flex: 1, transform: [{ translateX: x.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
