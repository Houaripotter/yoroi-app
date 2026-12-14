/**
 * 14 décembre 2026 (Houari : « dis moi pourquoi 8 à 12, selon mon but »). Le contenu de la feuille ouverte en touchant
 * l'objectif de répétitions : les 4 buts (force, muscle, être tracé, endurance), le tien en premier et mis en avant,
 * puis la règle commune et comment ajuster ta charge pendant la séance. Chaque but cite les études déjà vérifiées
 * dans l'app (lib/v2/programmes/sources.ts). Les données : lib/v2/seance/butRepetitions.ts.
 */
import React from 'react';
import { View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { ton } from '@/components/yoroi/v2/seance/pastel';
import { traduire } from '@/lib/i18n/tr';
import { SOURCES } from '@/lib/v2/programmes/sources';
import { FICHES_BUTS, ORDRE_BUTS, REGLE_COMMUNE, SOURCES_REGLE, type ButReps } from '@/lib/v2/seance/butRepetitions';

/** « Schoenfeld 2017, Lopez 2021 » : le premier auteur et l'année des études connues */
function etudes(ids: readonly string[]): string {
  const vus = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    const s = SOURCES.find((x) => x.id === id);
    if (!s) continue;
    const groupe = /\(([A-Z]{2,})\)/.exec(s.auteurs);
    const auteur = groupe ? groupe[1] : s.auteurs.split(/[ ,]/)[0];
    const t = `${auteur} ${s.annee}`;
    if (vus.has(t)) continue;
    vus.add(t);
    out.push(t);
  }
  return out.join(', ');
}

export function ButsRepetitions({ but, repsMin, repsMax }: { but: ButReps; repsMin: number; repsMax: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const ordre = [but, ...ORDRE_BUTS.filter((b) => b !== but)];
  const regle = etudes(SOURCES_REGLE);
  return (
    <View style={{ gap: 10 }}>
      {ordre.map((b) => {
        const f = FICHES_BUTS[b];
        const tien = b === but;
        const src = etudes(f.sources);
        return (
          <View key={b} style={{ borderRadius: 18, padding: 14, gap: 4, backgroundColor: tien ? ton('creme').fond : c.fillSoft, borderWidth: tien ? 2 : 0, borderColor: tien ? ton('creme').encre : 'transparent' }}>
            {tien ? <Ink size={11} weight="black" color={ton('creme').encre} style={{ letterSpacing: 0.8 }}>{traduire('TON BUT')}</Ink> : null}
            <Ink size={tien ? 18 : 16} weight="black" color={tien ? ton('creme').encre : undefined}>{traduire(f.titre)}</Ink>
            <Ink size={15} weight="extraBold" color={tien ? ton('creme').encre : c.accentText}>{traduire(f.reps)}{f.repos ? ` · ${traduire(f.repos)}` : ''}</Ink>
            <Ink size={13.5} weight="bold" color={tien ? ton('creme').encre : c.textSecondary}>{traduire(f.detail)}</Ink>
            {src ? <Ink size={11.5} weight="bold" color={c.textMuted}>{traduire('Études : {0}', src)}</Ink> : null}
          </View>
        );
      })}
      <View style={{ borderRadius: 18, padding: 14, gap: 4, backgroundColor: c.accentTint }}>
        <Ink size={15} weight="black" color={c.accentText}>{traduire(REGLE_COMMUNE)}</Ink>
        {regle ? <Ink size={11.5} weight="bold" color={c.textMuted}>{traduire('Études : {0}', regle)}</Ink> : null}
      </View>
      <View style={{ gap: 6, paddingHorizontal: 4 }}>
        <Ink size={13.5} weight="bold" color={c.textSecondary}>{traduire('Tu dépasses {0} ? C’est trop léger : monte la charge à la série suivante.', repsMax)}</Ink>
        <Ink size={13.5} weight="bold" color={c.textSecondary}>{traduire('Tu n’arrives pas à {0} ? C’est trop lourd : baisse un peu.', repsMin)}</Ink>
        <Ink size={13.5} weight="bold" color={c.textSecondary}>{traduire('Le coach ajuste tout seul après chaque série, selon ton ressenti.')}</Ink>
      </View>
    </View>
  );
}
