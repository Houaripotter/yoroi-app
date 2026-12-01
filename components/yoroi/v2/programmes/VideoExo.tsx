/**
 * La vidéo Gym visual d'un exercice, en boucle, sans son, sur une carte blanche (fond blanc des vidéos, lisible aussi
 * en mode sombre). Rien si l'exercice n'a pas de vidéo (lib/v2/programmes/videosExo.ts).
 */
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { videoExoDe } from '@/lib/v2/programmes/videosExo';
import { traduire } from '@/lib/i18n/tr';

function Lecteur({ source, hauteur, arrondi }: { source: number; hauteur: number; arrondi: number }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <View style={{ height: hauteur, borderRadius: arrondi, backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
      <VideoView
        player={player}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        nativeControls={false}
        allowsPictureInPicture={false}
        accessibilityLabel={traduire('Vidéo de l’exercice')}
      />
    </View>
  );
}

/** Vrai si l'exercice a une vidéo */
export function aUneVideo(nom: string | null | undefined): boolean {
  return videoExoDe(nom) != null;
}

export function VideoExo({ nom, hauteur = 220, arrondi = 20, style }: { nom: string | null | undefined; hauteur?: number; arrondi?: number; style?: StyleProp<ViewStyle> }) {
  const source = React.useMemo(() => videoExoDe(nom), [nom]);
  if (source == null) return null;
  return (
    <View style={style}>
      <Lecteur key={String(source)} source={source} hauteur={hauteur} arrondi={arrondi} />
    </View>
  );
}
