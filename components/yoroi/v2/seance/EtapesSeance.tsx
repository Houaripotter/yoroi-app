/**
 * 6 décembre 2026 : les deux étapes de la séance en direct (lib/v2/programmes/etapesSeance.ts).
 * CarteEchauffement : avant la première série, les mouvements du jour, un minuteur, « C'est fait » ou « Passer ».
 * CarteEtirements : une fois toutes les séries faites, les étirements avec leur technique, puis « C'est fait ».
 */
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { ton } from '@/components/yoroi/v2/seance/pastel';
import { traduire } from '@/lib/i18n/tr';
import type { EchauffementGeneral } from '@/lib/v2/programmes/echauffementGeneral';
import type { Etirements } from '@/lib/v2/programmes/etapesSeance';

const tap = () => {
  impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
};
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

function Minuteur({ minutes, couleur }: { minutes: number; couleur: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [fin, setFin] = useState<number | null>(null);
  const [, setTic] = useState(0);
  useEffect(() => {
    if (!fin) return;
    const t = setInterval(() => setTic((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [fin]);
  const reste = fin ? Math.max(0, Math.round((fin - Date.now()) / 1000)) : minutes * 60;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Ink size={30} weight="black" tight color={couleur} style={{ fontVariant: ['tabular-nums'] }}>{mmss(reste)}</Ink>
      <Pressable
        onPress={() => {
          tap();
          setFin(fin ? null : Date.now() + reste * 1000);
        }}
        accessibilityRole="button"
        style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.surface })}
      >
        <Ink size={14} weight="extraBold" color={c.accentText}>{fin ? traduire('Pause') : reste < minutes * 60 ? traduire('Reprendre') : traduire('Démarrer')}</Ink>
      </Pressable>
    </View>
  );
}

function Boutons({ onFait, onPasser, libellePasser, libelleFait }: { onFait: () => void; onPasser: () => void; libellePasser: string; libelleFait?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable onPress={() => { tap(); onFait(); }} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 })}>
        <Ink size={15.5} weight="black" color="#FFFFFF" style={{ textAlign: 'center' }}>{libelleFait ?? traduire('C’est fait')}</Ink>
      </Pressable>
      <Pressable onPress={() => { tap(); onPasser(); }} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 50, paddingHorizontal: 18, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.surface })}>
        <Ink size={14.5} weight="extraBold" color={c.textSecondary}>{libellePasser}</Ink>
      </Pressable>
    </View>
  );
}

/** 7 décembre 2026 : une étape à part avant le premier exercice ; children (tes séries de montée) avant les boutons */
export function CarteEchauffement({ e, onFait, onPasser, children, libelleFait, libellePasser }: { e: EchauffementGeneral; onFait: () => void; onPasser: () => void; children?: React.ReactNode; libelleFait?: string; libellePasser?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const t = ton('peche');
  return (
    <View style={{ borderRadius: 24, backgroundColor: t.fond, padding: 16, gap: 12 }}>
      <View>
        <Ink size={11.5} weight="black" color={t.encre} style={{ letterSpacing: 1 }}>{traduire('AVANT DE COMMENCER')}</Ink>
        <Ink size={20} weight="black" tight>{traduire('Échauffement, {0} min', e.minutes)}</Ink>
        <Ink size={12.5} color={c.textSecondary}>{traduire('Pour tes muscles du jour. Ensuite, tes séries de montée sur le premier exercice.')}</Ink>
      </View>
      <Minuteur minutes={e.minutes} couleur={t.encre} />
      <View style={{ gap: 6 }}>
        {e.mouvements.map((m, i) => (
          <View key={m.nom} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={12} weight="black" color={t.encre}>{String(i + 1)}</Ink>
            </View>
            <View style={{ flex: 1 }}>
              <Ink size={14.5} weight="extraBold">{traduire(m.nom)}</Ink>
              <Ink size={12} color={c.textSecondary}>{traduire(m.dose)}</Ink>
            </View>
          </View>
        ))}
      </View>
      {children}
      <Boutons onFait={onFait} onPasser={onPasser} libellePasser={libellePasser ?? traduire('Passer')} libelleFait={libelleFait} />
    </View>
  );
}

export function CarteEtirements({ e, onFait, onPasser }: { e: Etirements; onFait: () => void; onPasser: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const t = ton('menthe');
  const [ouvert, setOuvert] = useState<number | null>(0);
  return (
    <View style={{ borderRadius: 24, backgroundColor: t.fond, padding: 16, gap: 12 }}>
      <View>
        <Ink size={11.5} weight="black" color={t.encre} style={{ letterSpacing: 1 }}>{traduire('POUR FINIR')}</Ink>
        <Ink size={20} weight="black" tight>{traduire('Étirements, {0} min', e.minutes)}</Ink>
        <Ink size={12.5} color={c.textSecondary}>{traduire('Tiens chaque position sans à coups, en respirant. Pour la souplesse et le retour au calme : contre les courbatures, ça ne change presque rien.')}</Ink>
      </View>
      <Minuteur minutes={e.minutes} couleur={t.encre} />
      <View style={{ gap: 4 }}>
        {e.etirements.map((x, i) => (
          <Pressable key={x.nom} onPress={() => setOuvert(ouvert === i ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: ouvert === i }} style={{ paddingVertical: 6, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Ink size={12} weight="black" color={t.encre}>{String(i + 1)}</Ink>
              </View>
              <Ink size={14.5} weight="extraBold" style={{ flex: 1 }}>{traduire(x.nom)}</Ink>
              <Ink size={12} weight="bold" color={t.encre}>{traduire(x.dose)}</Ink>
            </View>
            {ouvert === i ? <Ink size={13} color={c.ink} style={{ marginLeft: 34, lineHeight: 18 }}>{traduire(x.technique)}</Ink> : null}
          </Pressable>
        ))}
      </View>
      <Boutons onFait={onFait} onPasser={onPasser} libellePasser={traduire('Plus tard')} />
    </View>
  );
}
