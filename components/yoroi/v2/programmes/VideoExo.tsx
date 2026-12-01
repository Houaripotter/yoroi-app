/**
 * La vidéo Gym visual d'un exercice, en boucle, sans son, sur une carte blanche (fond blanc des vidéos, lisible aussi
 * en mode sombre). Rien si l'exercice n'a pas de vidéo (lib/v2/programmes/videosExo.ts).
 */
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { idVideoExo, videoExoDe, type SourceVideo } from '@/lib/v2/programmes/videosExo';
import { garderVideo } from '@/lib/v2/programmes/videosEnLigne';
import { traduire } from '@/lib/i18n/tr';

function Lecteur({ source, hauteur, arrondi }: { source: SourceVideo; hauteur: number; arrondi: number }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    // 1er décembre 2026, Houari : la vidéo ne coupe jamais ta musique, elle se mélange au son du téléphone
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });
  // elle tourne en continu : si iOS la met en pause (musique, appel, retour dans l'app), on la relance
  React.useEffect(() => {
    const sub = player.addListener('playingChange', ({ isPlaying }) => {
      if (!isPlaying) setTimeout(() => { try { player.play(); } catch { /* lecteur déjà libéré */ } }, 300);
    });
    return () => sub.remove();
  }, [player]);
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
  React.useEffect(() => {
    // une vidéo en ligne est gardée sur le téléphone pour la prochaine fois
    if (source != null && typeof source !== 'number') {
      const id = idVideoExo(nom);
      if (id) garderVideo(id);
    }
  }, [source, nom]);
  if (source == null) return null;
  return (
    <View style={style}>
      <Lecteur key={typeof source === 'number' ? String(source) : source.uri} source={source} hauteur={hauteur} arrondi={arrondi} />
    </View>
  );
}
