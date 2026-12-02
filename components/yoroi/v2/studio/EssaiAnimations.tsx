/**
 * 23 novembre 2026 (Houari) : essai des animations d'exercices avant achat (echantillon gratuit MoveKit),
 * montrees comme dans une fiche d'exercice de YOROI. Seulement dans le Studio. A retirer avec
 * assets/studio-essais/ avant une version des stores.
 */
import React, { useState } from 'react';
import { Image, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { demoEnLigne } from '@/lib/v2/programmes/demosTest';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Card } from '@/components/yoroi/v2/espace/ui';
import { traduire } from '@/lib/i18n/tr';

const ESSAIS = [
  // gv : la cle Gym visual deja testee dans l'app (lib/v2/programmes/demosTestCorrespondances.ts)
  { nom: 'Tractions', muscles: 'Dos, biceps', source: require('@/assets/studio-essais/movekit_pull-ups.mp4'), gv: 'tractions_pronation' },
  { nom: 'Écarté haltères', muscles: 'Pectoraux', source: require('@/assets/studio-essais/movekit_dumbbell-chest-fly.mp4'), gv: 'ecartes_couche_halteres' },
];

function Video({ source }: { source: number }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    try {
      p.audioMixingMode = 'mixWithOthers';
    } catch {
      // ancienne version : sans effet
    }
    p.play();
  });
  return <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit="contain" nativeControls={false} />;
}

/** Toucher un exercice : les deux animations en grand, l'une sous l'autre, pincer pour zoomer n'est pas utile */
function Zoom({ e, onFermer }: { e: (typeof ESSAIS)[number]; onFermer: () => void }) {
  const { height } = useWindowDimensions();
  const h = Math.round((height - 140) / 2);
  const gv = demoEnLigne(e.gv);
  return (
    <Modal visible animationType="fade" onRequestClose={onFermer} statusBarTranslucent>
      <Pressable onPress={onFermer} style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: 60, paddingBottom: 30, gap: 10 }} accessibilityRole="button" accessibilityLabel={traduire('Fermer')}>
        <Ink size={13} weight="extraBold" color="#555" style={{ textAlign: 'center' }}>{traduire('{0} · touche pour fermer', traduire(e.nom))}</Ink>
        <View style={{ height: h }}>
          <Video source={e.source} />
          <Ink size={13} weight="extraBold" color="#555" style={{ position: 'absolute', top: 6, left: 12 }}>MoveKit</Ink>
        </View>
        <View style={{ height: 1, backgroundColor: '#E5E5E5' }} />
        <View style={{ height: h }}>
          {gv ? <Image source={gv[0]} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : null}
          <Ink size={13} weight="extraBold" color="#555" style={{ position: 'absolute', top: 6, left: 12 }}>Gym visual</Ink>
        </View>
      </Pressable>
    </Modal>
  );
}

export function EssaiAnimations() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [zoom, setZoom] = useState<(typeof ESSAIS)[number] | null>(null);
  return (
    <Card style={{ padding: 14, gap: 12 }}>
      <Ink size={15} weight="extraBold">{traduire('Essai des animations : MoveKit à gauche, Gym visual à droite')}</Ink>
      {ESSAIS.map((e) => (
        <Pressable key={e.nom} onPress={() => setZoom(e)} accessibilityRole="button" style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
          <View style={{ flexDirection: 'row', height: 170, backgroundColor: '#FFFFFF' }}>
            <View style={{ flex: 1 }}>
              <Video source={e.source} />
              <Ink size={11} weight="extraBold" color="#555" style={{ position: 'absolute', top: 6, left: 8 }}>MoveKit</Ink>
            </View>
            <View style={{ width: 1, backgroundColor: c.border }} />
            <View style={{ flex: 1 }}>
              {demoEnLigne(e.gv) ? <Image source={demoEnLigne(e.gv)![0]} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : null}
              <Ink size={11} weight="extraBold" color="#555" style={{ position: 'absolute', top: 6, left: 8 }}>Gym visual</Ink>
            </View>
          </View>
          <View style={{ padding: 12, gap: 2 }}>
            <Ink size={17} weight="black">{traduire(e.nom)}</Ink>
            <Ink size={13} color={c.textSecondary}>{traduire(e.muscles)} · {traduire('touche pour agrandir')}</Ink>
          </View>
        </Pressable>
      ))}
      {zoom ? <Zoom e={zoom} onFermer={() => setZoom(null)} /> : null}
    </Card>
  );
}

export default EssaiAnimations;
