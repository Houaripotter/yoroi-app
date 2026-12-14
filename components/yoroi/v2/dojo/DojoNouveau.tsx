/**
 * Dojo, mode nouveau (5 décembre 2026, maquette « Dojo, nouveau » validée par Houari).
 * Tant qu'aucune séance n'est enregistrée : « Comment gagner des XP » en trois lignes avec leur sticker
 * (une séance, une pesée, une semaine tenue), puis « Ton premier coffre t'attend » et un seul gros bouton.
 * Les valeurs viennent des règles de l'app (lib/v2/armure.ts : XP_VALUES et weekXp), rien d'inventé.
 * Remplace l'ancienne carte « Ta première séance ».
 */
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { OMBRE_CARTE } from '@/components/yoroi/v2/seance/pastel';
import { XP_VALUES, weekXp } from '@/lib/v2/armure';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { aTraduire } from '@/lib/i18n/marqueur';

const BLEU_ACTION = '#2B3A8F';
const NB = ' ';

/** avecCoffre : le coffre du jour est encore fermé (sinon la carte « Aujourd'hui » du Dojo le montre, prêt à ouvrir) */
export function DojoNouveau({ objectifSemaine, onSeance, avecCoffre = true }: { objectifSemaine: number; onSeance: () => void; avecCoffre?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const sombre = !!theme.isDark;
  const illus = useIllustrations();
  const bleu = sombre ? c.accentText : BLEU_ACTION;
  const lignes: { sticker: NomSticker; titre: string; sous: string; xp: number }[] = [
    { sticker: 'musculation', titre: traduire('Une séance'), sous: traduire('Muscu, combat, course'), xp: XP_VALUES.seance },
    { sticker: 'balance', titre: traduire('Une pesée'), sous: traduire('Le matin, à jeun'), xp: XP_VALUES.pesee },
    {
      sticker: 'calendrier',
      titre: traduire('Une semaine tenue'),
      sous: traduirePluriel(objectifSemaine, objectifSemaine > 1, aTraduire('Ton objectif de {0} séance atteint'), aTraduire('Ton objectif de {0} séances atteint'), objectifSemaine),
      xp: weekXp(objectifSemaine),
    },
  ];
  return (
    <View style={{ gap: 12 }}>
      <View style={{ borderRadius: 28, backgroundColor: c.surface, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 10, gap: 4, ...OMBRE_CARTE }}>
        <Ink size={20} weight="black" tight accessibilityRole="header" style={{ paddingHorizontal: 4, marginBottom: 6 }}>{traduire('Comment gagner des XP')}</Ink>
        {lignes.map((l, i) => (
          <View key={l.titre} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.divider }} accessible accessibilityLabel={traduire('{0}, {1}, plus {2} XP', l.titre, l.sous, l.xp)}>
            <Image source={illus.img(l.sticker)} style={{ width: 48, height: 48 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <View style={{ flex: 1, gap: 1 }}>
              <Ink size={16} weight="black" tight>{l.titre}</Ink>
              <Ink size={12.5} color={c.textSecondary} numberOfLines={2}>{l.sous}</Ink>
            </View>
            <View style={{ borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: c.fillSubtle }}>
              <Ink size={15} weight="black" color={bleu}>{`+${l.xp}${NB}XP`}</Ink>
            </View>
          </View>
        ))}
      </View>

      {avecCoffre ? (
      <View style={{ borderRadius: 28, backgroundColor: c.surface, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 18, alignItems: 'center', gap: 12, ...OMBRE_CARTE }}>
        <Image source={illus.img('coffre_ferme')} style={{ width: 76, height: 76 }} resizeMode="contain" accessibilityIgnoresInvertColors />
        <View style={{ gap: 6, alignItems: 'center' }}>
          <Ink size={20} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Ton premier coffre t’attend')}</Ink>
          <Ink size={14} color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>{traduire('Fais ta première séance ou ta première pesée pour l’ouvrir.')}</Ink>
        </View>
        <Pressable
          onPress={onSeance}
          accessibilityRole="button"
          accessibilityLabel={traduire('Commencer une séance')}
          style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 54, borderRadius: 18, backgroundColor: BLEU_ACTION, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.9 : 1, marginTop: 4 })}
        >
          <Ink size={16} weight="black" color="#FFFFFF">{traduire('Commencer une séance')}</Ink>
        </Pressable>
      </View>
      ) : null}
    </View>
  );
}
