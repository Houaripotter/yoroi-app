/**
 * Valeurs des séances précédentes (7 décembre 2026, Houari, d'après Hevy) : d'où viennent les charges et les
 * répétitions préremplies dans les séries. Le même bloc sert dans la feuille « Réglages de la séance »
 * (app/seance/muscu.tsx) et dans Réglages, Séances (app/settings/seance.tsx). Stockage : lib/v2/seances/preremplissage.ts.
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { OMBRE_CARTE, ton } from '@/components/yoroi/v2/seance/pastel';
import { Titre } from '@/components/yoroi/v2/seance/reglages/ReglagesSeanceSons';
import { traduire } from '@/lib/i18n/tr';
import { selectionAsync } from '@/lib/v2/vibrations';
import { MODES_PREREMPL, useModePrerempl, type ModePrerempl } from '@/lib/v2/seances/preremplissage';

export function libellePrerempl(m: ModePrerempl): string {
  switch (m) {
    case 'programme': return traduire('Dernière fois dans ce programme');
    case 'rien': return traduire('Ne rien préremplir');
    default: return traduire('Dernière fois que j’ai fait cet exercice');
  }
}

function detailPrerempl(m: ModePrerempl): string {
  switch (m) {
    case 'programme': return traduire('Les valeurs de la dernière fois dans le même programme ou la même séance enregistrée. Jamais fait là : la dernière fois tout court.');
    case 'rien': return traduire('Les séries partent vides, comme une première fois. Ce que prévoit ton programme reste proposé.');
    default: return traduire('Les charges et répétitions de la dernière fois, où que tu l’aies fait.');
  }
}

/** Le résumé à droite de la ligne de la feuille */
export function resumePrerempl(m: ModePrerempl): string {
  switch (m) {
    case 'programme': return traduire('Ce programme');
    case 'rien': return traduire('Rien');
    default: return traduire('Dernière fois');
  }
}

export function Preremplissage() {
  const c = useYoroiTheme().theme.colors;
  const [mode, changer] = useModePrerempl();
  return (
    <View style={{ gap: 10 }}>
      <Titre texte={traduire('Valeurs des séances précédentes')} aide={traduire('Ce que les séries reprennent quand tu lances une séance ou ajoutes un exercice. La dernière fois reste affichée à côté.')} />
      {MODES_PREREMPL.map((m) => {
        const on = mode === m;
        return (
          <Pressable
            key={m}
            onPress={() => { selectionAsync().catch(() => {}); changer(m); }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={libellePrerempl(m)}
            style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: on ? ton('ciel').fond : pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: on ? c.accentText : 'transparent', ...OMBRE_CARTE })}
          >
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? c.accentText : c.border, alignItems: 'center', justifyContent: 'center' }}>
              {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accentText }} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Ink size={15} weight="bold">{libellePrerempl(m)}</Ink>
              <Ink size={12} color={c.textMuted}>{detailPrerempl(m)}</Ink>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
