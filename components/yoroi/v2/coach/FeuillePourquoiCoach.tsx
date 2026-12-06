/**
 * « Pourquoi ? » du coach (5 décembre 2026, assistant). Un petit lien sous chaque conseil, qui ouvre une feuille
 * centrée et aérée : le sticker du coach, la question, la raison en 2 ou 3 phrases (tes vrais chiffres, mots
 * importants en couleur), puis la source au toucher, ou la mention « Règle de coach ».
 * Raison calculée sans IA en ligne : lib/v2/coach/pourquoiCoach.ts. Sources : lib/v2/programmes/sources.ts.
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { CarreSticker, useCarteA, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { nomCourtSource, sourceParId } from '@/lib/v2/programmes/sources';
import { safeOpenURL } from '@/lib/security/validators';
import type { RaisonCoach } from '@/lib/v2/coach/pourquoiCoach';
import { traduire } from '@/lib/i18n/tr';

const tap = () => {
  impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
};

/** Le petit lien « Pourquoi ? » */
export function LienPourquoi({ onPress, centre, label }: { onPress: () => void; centre?: boolean; label?: string }) {
  const { theme } = useYoroiTheme();
  const bleu = useTeinte('bleu');
  return (
    <Pressable
      onPress={() => { tap(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={label ? `${traduire('Pourquoi ?')} ${label}` : traduire('Pourquoi ?')}
      hitSlop={8}
      style={({ pressed }) => ({ alignSelf: centre ? 'center' : 'flex-start', minHeight: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: pressed ? theme.colors.border : bleu.fond })}
    >
      <Ink size={12.5} weight="black" color={bleu.texte}>{traduire('Pourquoi ?')}</Ink>
    </Pressable>
  );
}

/** La feuille : sticker, titre, raison, sources ou règle de coach */
export function FeuillePourquoiCoach({ raison, onClose, sticker = 'coach' }: { raison: RaisonCoach | null; onClose: () => void; sticker?: NomSticker }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const creme = useTeinte('creme');
  const r = raison;
  const etudes = (r?.sources ?? []).map((id) => sourceParId(id)).filter((s): s is NonNullable<typeof s> => !!s);
  return (
    <Sheet visible={!!r} onClose={onClose}>
      {r ? (
        <View style={{ gap: 18, paddingBottom: 6 }}>
          <View style={{ alignItems: 'center', gap: 10, paddingTop: 4 }}>
            <CarreSticker nom={sticker} teinte="bleu" taille={64} />
            <Ink size={21} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{r.titre}</Ink>
          </View>

          <View style={{ gap: 12 }}>
            {r.phrases.map((p, i) => (
              <TexteColore key={i} texte={p} taille={15.5} couleur={c.ink} centre interligne={23} />
            ))}
          </View>

          {etudes.length ? (
            <View style={{ gap: 10 }}>
              <Ink size={11} weight="black" color={c.accentText} style={{ letterSpacing: 1.4, textAlign: 'center' }}>
                {(etudes.length > 1 ? traduire('Les sources') : traduire('La source')).toLocaleUpperCase()}
              </Ink>
              {etudes.map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => { tap(); void safeOpenURL(s.lien); }}
                  accessibilityRole="link"
                  accessibilityLabel={`${nomCourtSource(s)}. ${traduire(s.apport)}`}
                  accessibilityHint={traduire('Ouvre l’étude')}
                  style={({ pressed }) => [carte, { gap: 4, opacity: pressed ? 0.8 : 1 }]}
                >
                  <Ink size={13} weight="black" color={c.accentText} style={{ textAlign: 'center' }}>{nomCourtSource(s)}</Ink>
                  <Ink size={13} weight="bold" color={c.textSecondary} style={{ lineHeight: 19, textAlign: 'center' }}>{traduire(s.apport)}</Ink>
                  <Ink size={11.5} weight="extraBold" color={c.textMuted} style={{ textAlign: 'center' }}>{traduire('Touche pour lire l’étude')}</Ink>
                </Pressable>
              ))}
            </View>
          ) : null}

          {r.regleDeCoach || !etudes.length ? (
            <View style={{ alignItems: 'center', gap: 6, borderRadius: 20, padding: 14, backgroundColor: creme.fond }}>
              <Ink size={12} weight="black" color={creme.texte} style={{ letterSpacing: 1.2 }}>{traduire('Règle de coach').toLocaleUpperCase()}</Ink>
              <Ink size={13} weight="bold" color={creme.texte} style={{ textAlign: 'center', lineHeight: 19 }}>
                {r.noteRegle ?? traduire('Aucune étude ne fixe ce seuil : c’est un choix de YOROI, dit comme tel.')}
              </Ink>
            </View>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}
