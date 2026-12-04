/**
 * Ta progression posée dans la scène de l'Accueil (4 décembre 2026, nouvel accueil validé par Houari).
 * En haut : ton rang et ta série de semaines, deux étiquettes blanches. En bas, sur un fondu sombre et en blanc :
 * les points qu'il te reste avant le palier suivant, une fine barre, ton coffre et ton geste du jour, et une phrase
 * qui dit comment on gagne des points. Rien d'inventé : tout vient de l'état de l'armure (lib/v2/armure.ts).
 */
import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useCoffrePret } from '@/components/yoroi/v2/dojo/useCoffrePret';
import type { ArmureState } from '@/lib/v2/armure';
import { LANG, LANGUES_INFO, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { P, Press } from './kit';

/** hauteur du bandeau du bas, dans la carte de la scène */
export const BANDEAU_PROGRESSION = 112;

const BLANC = '#FFFFFF';
const BLANC_DOUX = 'rgba(255,255,255,0.78)';

function milliers(n: number): string {
  const sep = LANGUES_INFO[LANG]?.milliers ?? ' ';
  return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

function Trait({ d, plein }: { d: string; plein?: boolean }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill={plein ? BLANC : 'none'} stroke={BLANC} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

export function ProgressionBas({ armure }: { armure: ArmureState | null }) {
  const router = useRouter();
  const coffre = useCoffrePret();
  if (!armure) return null;
  const reste = armure.xpToNext ?? null;
  const prochain = armure.nextStep?.name ?? null;
  const part = Math.max(0, Math.min(1, armure.rankProgress ?? 0));
  const geste = armure.gesteToday?.done ?? false;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <Ink size={17} weight="black" color={BLANC} numberOfLines={1} style={{ flexShrink: 1 }}>
          {reste != null && reste > 0 ? traduire('Encore {0} points', milliers(reste)) : traduire('Palier atteint')}
        </Ink>
        {prochain ? (
          <Ink size={12} weight="bold" color={BLANC_DOUX} numberOfLines={1}>
            {traduire('pour passer {0}', prochain)}
          </Ink>
        ) : null}
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(part * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: BLANC }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Press onPress={() => router.push('/(tabs)/dojo' as never)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 }}>
          <Trait d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 10v10M9 14h6" />
          <Ink size={13} weight="extraBold" color={BLANC}>{coffre ? traduire('Coffre prêt') : traduire('Coffre ouvert')}</Ink>
        </Press>
        <View style={{ width: 1, height: 14, backgroundColor: 'rgba(255,255,255,0.3)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Trait d={geste ? 'M5 12l5 5 9-10' : 'M12 6v6l4 2'} />
          <Ink size={13} weight="extraBold" color={BLANC}>{geste ? traduire('Geste du jour fait') : traduire('Geste du jour à faire')}</Ink>
        </View>
      </View>
      <Ink size={11} weight="bold" color={BLANC_DOUX} numberOfLines={1}>
        {traduire('Chaque séance et chaque pesée te donnent des points.')}
      </Ink>
    </View>
  );
}

export function ProgressionHaut({ armure }: { armure: ArmureState | null }) {
  if (!armure) return null;
  const serie = armure.weekStreak ?? 0;
  return (
    <View pointerEvents="none" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 5, paddingRight: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.94)' }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={13} weight="black" color={P.ink}>{String((armure.rank?.index ?? 0) + 1)}</Ink>
        </View>
        <View>
          <Ink size={9} weight="black" color={P.ink2} style={{ letterSpacing: 1 }}>{traduire('TON RANG')}</Ink>
          <Ink size={13} weight="black" color={P.ink} numberOfLines={1}>{armure.rankTitle ?? armure.rank?.name ?? ''}</Ink>
        </View>
      </View>
      {serie > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.94)' }}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="#E8590C">
            <Path d="M12 2c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3.5 2.2-5 2.6-7.4 1 1.3 2 2.2 3.4 2.4C12.3 7 11 5 12 2z" />
          </Svg>
          <Ink size={12} weight="black" color={P.ink}>{traduirePluriel(serie, serie > 1, '{0} semaine', '{0} semaines', serie)}</Ink>
        </View>
      ) : null}
    </View>
  );
}
