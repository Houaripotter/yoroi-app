/**
 * components/home/CarteMessenger.tsx : Yoroi Chat sur l'accueil (19 novembre 2026, Houari)
 *
 * Une carte juste sous le planning, à la place de la petite bulle de la scène :
 * le logo avec ton statut, tes amis en ligne en petites bulles, et ce qui
 * t'attend (messages non lus, demandes d'ajout). Sans compte, la carte invite
 * simplement à ouvrir la messagerie. Un toucher ouvre Yoroi Chat.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { AppText as Text } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { useTheme } from '@/hooks/useTheme';
import * as Haptics from '@/utils/haptics';
import { tOutsideReact } from '@/utils/i18n';
import { enLigne, ROBOT_ID, statutDe, useMessengerSiDispo } from '@/lib/messenger/MessengerContext';
import { useBadgeMessenger } from '@/lib/messenger/useBadgeMessenger';
import { Avatar } from '@/components/messenger/ui';
import { LogoMessengerStatut, useMonStatut } from '@/components/LogoMessenger';
import { M } from '@/components/messenger/habillage';
import { aTraduire } from '@/lib/i18n/marqueur';
const PAPER = { marque: M.accent };

// 20 novembre 2026 (Houari) : la prune de la barre du bas à la place du bleu
const ROUGE = '#E5484D';
const ORANGE = '#F28C1B';

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

export function CarteMessenger({ skin }: { skin?: object | null }) {
  const { colors } = useTheme();
  const m = useMessengerSiDispo();
  const { nonLus, demandes } = useBadgeMessenger();
  const { label } = useMonStatut();
  const connecte = !!m?.connecte;

  // tes amis en ligne, le robot de test mis à part
  const presents = useMemo(() => {
    if (!m?.connecte) return [];
    return m.contacts.filter((c) => c.id !== ROBOT_ID && enLigne(c, m.presence));
  }, [m?.connecte, m?.contacts, m?.presence]);

  const total = nonLus + demandes;
  const ligne = !connecte
    ? aTraduire('Retrouve tes collègues soignants')
    : nonLus > 0
      ? pluriel(nonLus, aTraduire('nouveau message'), 'nouveaux messages')
      : demandes > 0
        ? pluriel(demandes, aTraduire("demande d'ajout"), aTraduire("demandes d'ajout"))
        : presents.length > 0
          ? pluriel(presents.length, 'ami en ligne', 'amis en ligne')
          : `Ton statut : ${label}`;

  return (
    <PressableDoux
      onPress={() => { void Haptics.selectionAsync(); router.push('/messenger' as Href); }}
      style={({ pressed }) => [st.carte, { backgroundColor: colors.backgroundCard, borderColor: PAPER.marque + '33', transform: [{ scale: pressed ? 0.985 : 1 }] }, skin]}
      accessibilityRole="button"
      accessibilityLabel={tOutsideReact(`Yoroi Chat, ${ligne}`)}
    >
      <LogoMessengerStatut taille={48} beta={false} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={st.titreLigne}>
          <Text style={[st.titre, { color: PAPER.marque }]} numberOfLines={1}>Yoroi Chat</Text>
          <View style={st.beta}><Text allowFontScaling={false} style={st.betaTxt}>Bêta</Text></View>
        </View>
        <Text style={[st.sous, { color: total > 0 ? colors.text : colors.textSecondary, fontWeight: total > 0 ? '700' : '500' }]} numberOfLines={1}>{ligne}</Text>
      </View>
      {presents.length > 0 ? (
        <View style={st.bulles}>
          {presents.slice(0, 3).map((p, i) => (
            <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -12, borderRadius: 18, borderWidth: 2, borderColor: colors.backgroundCard }}>
              <Avatar image={p.image_perso} taille={32} statutId={statutDe(p, m!.presence)} enLigne />
            </View>
          ))}
          {presents.length > 3 ? (
            <View style={[st.plus, { backgroundColor: PAPER.marque, borderColor: colors.backgroundCard }]}>
              <Text noTranslate allowFontScaling={false} style={st.plusTxt}>{`+${presents.length - 3}`}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {total > 0 ? (
        <View style={st.compte}><Text noTranslate allowFontScaling={false} style={st.compteTxt}>{total > 9 ? '9+' : String(total)}</Text></View>
      ) : (
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      )}
    </PressableDoux>
  );
}

const st = StyleSheet.create({
  carte: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, borderWidth: 2, paddingVertical: 12, paddingHorizontal: 14 },
  titreLigne: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  titre: { fontSize: 17, fontWeight: '900' },
  beta: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: ORANGE },
  betaTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', lineHeight: 13 },
  sous: { fontSize: 13.5, marginTop: 2 },
  bulles: { flexDirection: 'row', alignItems: 'center' },
  plus: { marginLeft: -12, width: 36, height: 36, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  plusTxt: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  compte: { minWidth: 26, height: 26, paddingHorizontal: 7, borderRadius: 13, backgroundColor: ROUGE, alignItems: 'center', justifyContent: 'center' },
  compteTxt: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
});
