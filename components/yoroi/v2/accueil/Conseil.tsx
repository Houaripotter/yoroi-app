/**
 * Carte « Le conseil du jour » de l'accueil : une icone dessinee, une phrase tiree de tes donnees,
 * et l'action qui va avec (voir sa forme, ses seances). Remplace l'ancien « Coach du jour ».
 * Un conseil qui pousse a ajouter (s'entrainer, se peser) ne lance rien : il montre le repere vers le bouton +,
 * seule zone pour ajouter, et un appui ouvre l'onglet concerne.
 */
import React, { useMemo } from 'react';
import { Image, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ink } from '@/components/yoroi/v2/Ink';
import type { Training } from '@/lib/database';
import { conseilDuJour } from '@/lib/v2/accueil/conseil';
import { usePremierJour } from '@/lib/v2/semaine/premierJour';
import Svg, { Path } from 'react-native-svg';
import { PlusHint } from '@/components/yoroi/v2/PlusHint';
import { Card, P, Press, useAccent } from './kit';
import { Icon } from '@/components/yoroi/v2/seances/Icon';
import { devNow } from '@/lib/v2/creator/devClock';
import { traduire } from '@/lib/i18n/tr';
import { useIllustrations, type NomSticker } from '@/components/yoroi/v2/stickers';
import { miroirSiRTL } from '@/lib/v2/rtl';

/** 27 octobre 2026 : le sticker le plus proche de chaque picto du conseil, pose sans carre colore */
const STICKER_PICTO: Record<string, NomSticker> = {
  steps: 'activite',
  bolt: 'force_eclair',
  calendar: 'calendrier',
  check: 'objectif_semaine',
  flame: 'flamme',
  moon: 'sommeil',
  mountain: 'montagne_drapeau',
  play: 'play',
  refresh: 'refresh',
  repeat: 'repeter',
  scale: 'poids',
  target: 'objectifs',
};

const TONES = {
  red: { ink: P.accent, soft: P.accentSoft },
  indigo: { ink: P.indigo, soft: P.indigoSoft },
  gold: { ink: P.goldDark, soft: P.goldSoft },
  moss: { ink: P.mossText, soft: P.mossSoft },
} as const;

export function ConseilDuJour({ trainings, lastWeighIso, goal, freins }: { trainings: Training[]; lastWeighIso: string | null; goal: number; freins?: string[] }) {
  const router = useRouter();
  const today = devNow().toDateString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const freinsKey = (freins ?? []).join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // 7 décembre 2026 (relecture) : « cette semaine » suit ton premier jour, en direct
  const premier = usePremierJour();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const c = useMemo(() => conseilDuJour({ trainings, lastWeighIso, goal, now: devNow(), freins, premier }), [trainings, lastWeighIso, goal, today, freinsKey, premier]);
  const { accent, accentTint } = useAccent();
  const illus = useIllustrations();
  const stickerPicto = illus.stickers ? STICKER_PICTO[c.picto] : undefined;
  const tone = c.tone === 'red' ? { ink: accent, soft: accentTint } : TONES[c.tone];
  // ajout : repere vers le +, et l'appui ouvre l'onglet qui montre le resultat
  const addHint = c.href === '/pesee' ? traduire('Touche + pour te peser') : c.href === '/seance' ? traduire('Touche + pour t’entraîner') : null;
  const href = c.href === '/pesee' ? '/progres' : c.href === '/seance' ? '/seances' : c.href;

  const body = (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 }}>
      {stickerPicto ? (
        <Image source={illus.img(stickerPicto)} style={{ width: 58, height: 58 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Icon name={c.picto} size={26} color={tone.ink} strokeWidth={2.4} />
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <Ink size={12} weight="bold" color={P.muted}>
          {traduire("Le conseil du jour")}</Ink>
        <Ink size={17} weight="black" tight numberOfLines={2}>
          {traduire(c.title)}
        </Ink>
        <Ink size={13} color={P.ink2}>
          {traduire(c.text)}
        </Ink>
        {addHint ? (
          <PlusHint text={addHint} style={{ marginTop: 6 }} />
        ) : c.action ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
            <Ink size={14} weight="extraBold" color={tone.ink}>
              {c.action}
            </Ink>
            <Svg width={12} height={12} viewBox="0 0 24 24" style={miroirSiRTL}><Path d="M9 5l7 7-7 7" stroke={tone.ink} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </View>
        ) : null}
      </View>
    </Card>
  );

  if (!href) return <View accessible accessibilityLabel={traduire("Le conseil du jour : {0}. {1}", c.title, c.text)}>{body}</View>;
  return (
    <Press onPress={() => router.push(href as any)} accessibilityRole="button" accessibilityLabel={traduire("Le conseil du jour : {0}. {1} {2}", c.title, c.text, addHint ?? c.action ?? '')}>
      {body}
    </Press>
  );
}
