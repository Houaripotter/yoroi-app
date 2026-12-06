/**
 * « Questions au coach » (5 décembre 2026, assistant). Les questions les plus utiles sur l'entraînement, ouvertes
 * depuis l'écran Coach (app/coach.tsx). Une question touchée ouvre la feuille « Pourquoi ? » : la réponse en 2 ou
 * 3 phrases simples, puis ses études au toucher, ou « règle de coach ». Sans IA en ligne, rien ne sort du téléphone.
 * Réponses : lib/v2/coach/questionsCoach.ts, seulement des sources déjà vérifiées (lib/v2/programmes/sources.ts).
 */
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seances/Icon';
import { CarreSticker, useCarteA } from '@/components/yoroi/v2/seances/kitA';
import type { TeinteA } from '@/components/yoroi/v2/seances/kitA';
import { FeuillePourquoiCoach } from '@/components/yoroi/v2/coach/FeuillePourquoiCoach';
import { QUESTIONS_COACH, type QuestionCoach } from '@/lib/v2/coach/questionsCoach';
import type { RaisonCoach } from '@/lib/v2/coach/pourquoiCoach';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { traduire } from '@/lib/i18n/tr';

const TEINTES: TeinteA[] = ['bleu', 'lilas', 'menthe', 'peche', 'creme'];

const tap = () => {
  impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
};

function raisonDe(q: QuestionCoach): RaisonCoach {
  return {
    titre: traduire(q.question),
    phrases: q.reponse.map((p) => traduire(p)),
    sources: q.sources,
    regleDeCoach: !!q.noteRegle,
    ...(q.noteRegle ? { noteRegle: traduire(q.noteRegle) } : {}),
  };
}

export default function QuestionsCoachScreen() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const carte = useCarteA();
  const [ouverte, setOuverte] = useState<QuestionCoach | null>(null);
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: insets.bottom + 40, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => { tap(); if (router.canGoBack()) router.back(); else router.replace('/coach' as any); }}
          accessibilityRole="button"
          accessibilityLabel={traduire('Retour')}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
        >
          <Icon name="chevronLeft" size={18} color={c.ink} />
        </Pressable>

        <View style={{ alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <CarreSticker nom="coach" teinte="bleu" taille={72} />
          <Ink size={28} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Questions au coach')}</Ink>
          <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>{traduire('Des réponses courtes, chacune avec ses études.')}</Ink>
        </View>

        {QUESTIONS_COACH.map((q, i) => (
          <Pressable
            key={q.id}
            onPress={() => { tap(); setOuverte(q); }}
            accessibilityRole="button"
            accessibilityLabel={traduire(q.question)}
            style={({ pressed }) => [carte, { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, opacity: pressed ? 0.85 : 1 }]}
          >
            <CarreSticker nom={q.sticker as NomSticker} teinte={TEINTES[i % TEINTES.length]} taille={48} />
            <Ink size={15.5} weight="extraBold" color={c.ink} style={{ flex: 1, lineHeight: 21 }}>{traduire(q.question)}</Ink>
            <Icon name="chevron" size={16} color={c.textMuted} />
          </Pressable>
        ))}

        <Ink size={12.5} weight="bold" color={c.textMuted} style={{ textAlign: 'center', marginTop: 8, lineHeight: 18 }}>
          {traduire('Une question sans étude vérifiée n’est pas ici.')}
        </Ink>
      </ScrollView>
      <FeuillePourquoiCoach raison={ouverte ? raisonDe(ouverte) : null} sticker={ouverte ? (ouverte.sticker as NomSticker) : 'coach'} onClose={() => setOuverte(null)} />
    </View>
  );
}
