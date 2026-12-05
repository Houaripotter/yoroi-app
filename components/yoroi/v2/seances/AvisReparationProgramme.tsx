/**
 * « On a corrigé ton programme » (5 décembre 2026) : après la mise à jour, si la réparation des programmes
 * (lib/v2/programmes/reparerProgrammesDemarrage.ts) a remplacé des exercices hors zone dans ton programme en cours ou
 * un de tes programmes, une petite carte le dit, une seule fois. Pas de fenêtre bloquante : la carte se ferme d'un
 * appui, et elle ne revient pas (le message est oublié dès qu'il est montré).
 */
import React, { useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from './Icon';
import { Glass, tap } from './ui';
import { AVIS_REPARATION_EVENT, lireAvisReparation, oublierAvisReparation } from '@/lib/v2/programmes/reparerProgrammesDemarrage';
import { texteAvisReparation } from '@/lib/v2/programmes/reparerProgrammes';
import type { AvisReparation } from '@/lib/v2/programmes/reparerProgrammes';
import { traduire } from '@/lib/i18n/tr';

export function AvisReparationProgramme() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [avis, setAvis] = useState<AvisReparation | null>(null);
  useEffect(() => {
    let vivant = true;
    const lire = () => {
      lireAvisReparation()
        .then((a) => {
          if (!vivant || !a) return;
          setAvis(a);
          // montré une fois : il ne revient pas au prochain passage
          void oublierAvisReparation();
        })
        .catch(() => {});
    };
    lire();
    // la réparation tourne au lancement : si elle finit après l'ouverture de l'écran, le message arrive quand même
    const sub = DeviceEventEmitter.addListener(AVIS_REPARATION_EVENT, lire);
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  if (!avis) return null;
  return (
    <Glass style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="check" size={22} color={c.accent} strokeWidth={2.4} />
      </View>
      <Ink size={14} style={{ flex: 1 }}>{texteAvisReparation(avis)}</Ink>
      <Pressable
        onPress={() => {
          tap();
          setAvis(null);
        }}
        accessibilityRole="button"
        accessibilityLabel={traduire('Fermer')}
        hitSlop={12}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="close" size={18} color={c.textMuted} />
      </Pressable>
    </Glass>
  );
}
