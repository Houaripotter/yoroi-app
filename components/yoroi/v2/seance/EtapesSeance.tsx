/**
 * 6 décembre 2026 : les deux étapes de la séance en direct (lib/v2/programmes/etapesSeance.ts).
 * CarteEchauffement : avant la première série, les mouvements du jour, un minuteur, « C'est fait » ou « Passer ».
 * CarteEtirements : une fois toutes les séries faites, les étirements avec leur technique, puis « C'est fait ».
 * 7 décembre 2026 (Houari : « on a tous besoin d'avoir un exemple, une vidéo ; l'échauffement aussi fait partie
 * des vidéos ») : chaque mouvement montre la vignette Gym visual ; un toucher ouvre la vidéo. Sans vidéo, le numéro
 * reste et le mouvement figure dans lib/v2/programmes/videosManquantes.ts, la liste à demander à Gym visual.
 */
import React, { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { VideoExo } from '@/components/yoroi/v2/programmes/VideoExo';
import { idVideoExo } from '@/lib/v2/programmes/videosExo';
import { vignetteVideo } from '@/lib/v2/programmes/vignettesArt';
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

/** Un mouvement : vignette (ou numéro), nom et dose ; ouvert, la vidéo puis la technique */
function LigneMouvement({ i, nom, dose, exo, technique, ouvert, onToucher, encre }: { i: number; nom: string; dose: string; exo?: string; technique?: string; ouvert: boolean; onToucher: () => void; encre: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const id = exo ? idVideoExo(exo) : null;
  const vignette = id ? vignetteVideo(id) : null;
  const ouvrable = !!id || !!technique;
  return (
    <Pressable
      onPress={() => { if (!ouvrable) return; tap(); onToucher(); }}
      accessibilityRole="button"
      accessibilityState={{ expanded: ouvert }}
      accessibilityLabel={id ? traduire('{0}, voir la vidéo', traduire(nom)) : traduire(nom)}
      style={{ paddingVertical: 4, gap: 8 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {vignette ? (
          <View style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: '#FFFFFF', overflow: 'hidden', borderWidth: ouvert ? 2 : 0, borderColor: encre }}>
            <Image source={vignette} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            <View style={{ position: 'absolute', right: 3, bottom: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(14,20,48,0.7)', alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={8.5} weight="black" color="#FFFFFF">▶</Ink>
            </View>
          </View>
        ) : (
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Ink size={12} weight="black" color={encre}>{String(i + 1)}</Ink>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Ink size={14.5} weight="extraBold">{traduire(nom)}</Ink>
          <Ink size={12} color={c.textSecondary}>{traduire(dose)}</Ink>
        </View>
      </View>
      {ouvert && id ? <VideoExo nom={exo} hauteur={210} arrondi={18} /> : null}
      {ouvert && technique ? <Ink size={13} color={c.ink} style={{ marginLeft: vignette ? 0 : 34, lineHeight: 18 }}>{traduire(technique)}</Ink> : null}
    </Pressable>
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
  const [ouvert, setOuvert] = useState<number | null>(null);
  const avecVideo = e.mouvements.some((m) => m.exo && idVideoExo(m.exo));
  return (
    <View style={{ borderRadius: 24, backgroundColor: t.fond, padding: 16, gap: 12 }}>
      <View>
        <Ink size={11.5} weight="black" color={t.encre} style={{ letterSpacing: 1 }}>{traduire('AVANT DE COMMENCER')}</Ink>
        <Ink size={20} weight="black" tight>{traduire('Échauffement, {0} min', e.minutes)}</Ink>
        <Ink size={12.5} color={c.textSecondary}>{traduire('Pour tes muscles du jour. Ensuite, tes séries de montée sur le premier exercice.')}</Ink>
      </View>
      <Minuteur minutes={e.minutes} couleur={t.encre} />
      <View style={{ gap: 4 }}>
        {avecVideo ? <Ink size={12} weight="bold" color={t.encre}>{traduire('Touche un mouvement pour voir la vidéo')}</Ink> : null}
        {e.mouvements.map((m, i) => (
          <LigneMouvement key={m.nom} i={i} nom={m.nom} dose={m.dose} exo={m.exo} ouvert={ouvert === i} onToucher={() => setOuvert(ouvert === i ? null : i)} encre={t.encre} />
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
          <LigneMouvement key={x.nom} i={i} nom={x.nom} dose={x.dose} exo={x.exo} technique={x.technique} ouvert={ouvert === i} onToucher={() => setOuvert(ouvert === i ? null : i)} encre={t.encre} />
        ))}
      </View>
      <Boutons onFait={onFait} onPasser={onPasser} libellePasser={traduire('Plus tard')} />
    </View>
  );
}
