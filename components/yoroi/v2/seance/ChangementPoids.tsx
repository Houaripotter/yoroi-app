/**
 * 8 décembre 2026 (Houari, en séance : « entre les exercices, quand je change, est-ce que c'est possible de demander
 * si on veut ajouter 30 secondes pour décharger et charger les poids ? ») : au repos d'un changement d'exercice,
 * le bouton « +30 s pour changer les poids » et la case « Toujours ajouter ».
 *  - BlocChangementPoids : dans la grande fenêtre de repos (RestBar.tsx) ;
 *  - PuceChangementPoids : dans la pastille réduite (PastilleRepos.tsx), plus compacte, sans la case.
 * Un toucher ajoute le temps une seule fois ; ensuite le bouton devient la confirmation « +30 s ajoutées ».
 * Ajouté tout seul (« Toujours ajouter ») : la mention « +30 s pour changer les poids » sur le minuteur.
 * Logique : lib/v2/seance/changementPoids.ts ; réglage : lib/v2/sons/reglagesSeance.ts.
 */
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { traduire } from '@/lib/i18n/tr';
import { notificationAsync, NotificationFeedbackType, selectionAsync } from '@/lib/v2/vibrations';

export type EtatChangementPoids = {
  secondes: number;
  /** déjà ajouté à ce repos */
  ajoute: boolean;
  /** ajouté tout seul par « Toujours ajouter » */
  auto?: boolean;
  /** la case « Toujours ajouter » */
  toujours: boolean;
};

const INK = '#1D2029';
const VERT = '#2F6B3A';

/** Le disque de fonte : le sticker s'il y en a, sinon un disque dessiné */
function IconeDisque({ taille, couleur }: { taille: number; couleur: string }) {
  const illus = useIllustrations();
  if (illus.stickers) return <Image source={illus.img('sport_disque')} style={{ width: taille, height: taille }} resizeMode="contain" accessibilityIgnoresInvertColors />;
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9} stroke={couleur} strokeWidth={2.2} fill="none" />
      <Circle cx={12} cy={12} r={2.6} stroke={couleur} strokeWidth={2.2} fill="none" />
    </Svg>
  );
}

function Coche({ taille, couleur }: { taille: number; couleur: string }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={couleur} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Le texte du bouton, de la confirmation et de la mention */
export function texteChangementPoids(e: Pick<EtatChangementPoids, 'secondes' | 'ajoute' | 'auto'>): string {
  if (!e.ajoute || e.auto) return traduire('+{0} s pour changer les poids', e.secondes);
  return traduire('+{0} s ajoutées pour changer les poids', e.secondes);
}

/** Dans la grande fenêtre de repos : le bouton, puis la case « Toujours ajouter » */
export function BlocChangementPoids({ etat, onAjouter, onToujours }: { etat: EtatChangementPoids; onAjouter: () => void; onToujours: (v: boolean) => void }) {
  const texte = texteChangementPoids(etat);
  return (
    <View style={{ gap: 8 }}>
      {etat.ajoute ? (
        <View
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={texte}
          style={{ minHeight: 48, borderRadius: 16, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1.5, borderColor: 'rgba(47,107,58,0.35)' }}
        >
          <IconeDisque taille={26} couleur={VERT} />
          <Ink size={14} weight="extraBold" color={VERT} style={{ flex: 1 }} numberOfLines={2}>{texte}</Ink>
          <Coche taille={18} couleur={VERT} />
        </View>
      ) : (
        <Pressable
          onPress={() => { notificationAsync(NotificationFeedbackType.Success).catch(() => {}); onAjouter(); }}
          accessibilityRole="button"
          accessibilityLabel={texte}
          style={({ pressed }) => ({ minHeight: 48, borderRadius: 16, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: pressed ? 'rgba(255,255,255,0.75)' : '#FFFFFF' })}
        >
          <IconeDisque taille={26} couleur={INK} />
          <Ink size={14} weight="extraBold" color={INK} style={{ flex: 1 }} numberOfLines={2}>{texte}</Ink>
        </Pressable>
      )}
      <Pressable
        onPress={() => { selectionAsync().catch(() => {}); onToujours(!etat.toujours); }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: etat.toujours }}
        accessibilityLabel={traduire('Toujours ajouter')}
        hitSlop={4}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 4, opacity: pressed ? 0.6 : 1 })}
      >
        <View style={{ width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: etat.toujours ? VERT : 'rgba(29,32,41,0.35)', backgroundColor: etat.toujours ? VERT : 'rgba(255,255,255,0.8)' }}>
          {etat.toujours ? <Coche taille={15} couleur="#FFFFFF" /> : null}
        </View>
        <Ink size={13.5} weight="bold" color={INK}>{traduire('Toujours ajouter')}</Ink>
      </Pressable>
    </View>
  );
}

/** Dans la pastille réduite : le même bouton en petit, puis la mention une fois ajouté */
export function PuceChangementPoids({ etat, onAjouter, couleurs }: { etat: EtatChangementPoids; onAjouter: () => void; couleurs: { texte: string; fond: string; appui: string; ok: string } }) {
  const texte = texteChangementPoids(etat);
  if (etat.ajoute) {
    return (
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={texte} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 28 }}>
        <IconeDisque taille={16} couleur={couleurs.ok} />
        <Ink size={12} weight="extraBold" color={couleurs.ok} numberOfLines={1}>{texte}</Ink>
        <Coche taille={13} couleur={couleurs.ok} />
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => { notificationAsync(NotificationFeedbackType.Success).catch(() => {}); onAjouter(); }}
      accessibilityRole="button"
      accessibilityLabel={texte}
      style={({ pressed }) => ({ minHeight: 40, borderRadius: 20, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: pressed ? couleurs.appui : couleurs.fond })}
    >
      <IconeDisque taille={18} couleur={couleurs.texte} />
      <Ink size={13} weight="extraBold" color={couleurs.texte} numberOfLines={1}>{texte}</Ink>
    </Pressable>
  );
}
