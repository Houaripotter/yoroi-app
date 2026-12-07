/**
 * 7 décembre 2026 (Houari : « pendant les séances, un bouton pour que l'écran ne s'éteigne jamais, qu'il ne se
 * verrouille pas »). Un soleil à côté du casque : allumé, l'écran reste allumé tant que la séance est ouverte.
 * Le choix est gardé pour les séances suivantes. L'écran redevient normal dès que tu quittes la séance.
 */
import React, { useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { selectionAsync } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { carteBlanche } from '@/components/yoroi/v2/seance/pastel';
import { keepAwakeOff, keepAwakeOn } from '@/lib/keepAwakeSafe';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { traduire } from '@/lib/i18n/tr';
// 7 décembre 2026 : le réglage est rangé dans lib/v2/seance/ecranAllume.ts (aussi dans Réglages, Séances)
import { chargerEcranAllume, ECRAN_ALLUME_EVENT, enregistrerEcranAllume } from '@/lib/v2/seance/ecranAllume';
const TAG = 'yoroi-seance-ecran';

function Soleil({ size, color, plein }: { size: number; color: string; plein: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={4} stroke={color} strokeWidth={2.4} fill={plein ? color : 'none'} />
      <Path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

/** Le bouton, et le verrou de l'écran tant qu'il est allumé et que la séance est ouverte */
export function BoutonEcranAllume() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [allume, setAllume] = useState(false);

  useEffect(() => {
    chargerEcranAllume().then(setAllume).catch(() => undefined);
    const sub = DeviceEventEmitter.addListener(ECRAN_ALLUME_EVENT, (v: boolean) => setAllume(!!v));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!allume) return;
    keepAwakeOn(TAG);
    return () => keepAwakeOff(TAG);
  }, [allume]);

  const basculer = () => {
    selectionAsync().catch(() => {});
    const v = !allume;
    setAllume(v);
    void enregistrerEcranAllume(v);
    montrerToast(v ? traduire('Écran toujours allumé pendant ta séance') : traduire('L’écran s’éteint de nouveau tout seul'));
  };

  return (
    <Pressable
      onPress={basculer}
      accessibilityRole="switch"
      accessibilityState={{ checked: allume }}
      accessibilityLabel={traduire('Garder l’écran allumé')}
      style={[carteBlanche(allume ? '#FFF4CC' : c.surface, c.divider), { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }]}
    >
      <Soleil size={21} color={allume ? '#B07D00' : c.textSecondary} plein={allume} />
    </Pressable>
  );
}
