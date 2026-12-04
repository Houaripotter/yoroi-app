/**
 * Onglet Progrès en deux modes (5 décembre 2026, maquettes « Progrès, habitué » et « Progrès, nouveau » validées
 * par Houari : « intuitif à mort », « je préfère les stickers aux icônes »).
 *
 * Nouveau (moins de 3 séances et moins de 2 pesées) : « Ici, tu verras tout », puis une carte par chose à lancer,
 * seulement si elle manque : ta courbe de poids (Me peser), tes records (Commencer une séance), ta photo de départ.
 * Habitué : en haut, l'essentiel d'un coup d'œil (ta semaine, ton poids, tes records, tes muscles, mensurations et
 * photos), puis « Tout le détail » avec les thèmes d'avant. Rien ne disparaît.
 */
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { OMBRE_CARTE } from '@/components/yoroi/v2/seance/pastel';
import { tapLight } from '@/components/yoroi/v2/progres/ui';
import { traduire } from '@/lib/i18n/tr';

const BLEU_ACTION = '#2B3A8F';

/** Nouveau : moins de 3 séances et moins de 2 pesées (une courbe a besoin de deux points) */
export function estNouveauProgres(seances: number, pesees: number): boolean {
  return seances < 3 && pesees < 2;
}

function useCouleurs() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const sombre = !!theme.isDark;
  return { c, fond: c.surface, doux: c.textSecondary, sombre, bleu: sombre ? c.accentText : BLEU_ACTION };
}

/** Le petit titre en capitales au-dessus d'un bloc, avec « Tout voir » à droite si besoin */
export function TitreBloc({ texte, action, onAction }: { texte: string; action?: string; onAction?: () => void }) {
  const { bleu } = useCouleurs();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 10 }}>
      <Ink size={20} weight="black" tight accessibilityRole="header">{texte}</Ink>
      {action && onAction ? (
        <Pressable onPress={() => { tapLight(); onAction(); }} accessibilityRole="button" hitSlop={8} style={{ minHeight: 36, justifyContent: 'center' }}>
          <Ink size={14} weight="extraBold" color={bleu}>{action}</Ink>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Un carré : le sticker en haut à gauche, le titre et une ligne en bas (comme l'onglet Séances) */
function Carre({ sticker, titre, sous, onPress }: { sticker: NomSticker; titre: string; sous: string; onPress: () => void }) {
  const illus = useIllustrations();
  const { fond, doux, c } = useCouleurs();
  return (
    <Pressable
      onPress={() => { tapLight(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={`${titre}, ${sous}`}
      style={({ pressed }) => ({ flex: 1, minHeight: 132, borderRadius: 24, backgroundColor: pressed ? c.fillSubtle : fond, justifyContent: 'space-between', gap: 18, padding: 18, transform: [{ scale: pressed ? 0.98 : 1 }], ...OMBRE_CARTE })}
    >
      <Image source={illus.img(sticker)} style={{ width: 56, height: 56 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <View style={{ gap: 2 }}>
        <Ink size={18} weight="black" tight numberOfLines={2}>{titre}</Ink>
        <Ink size={13} color={doux} numberOfLines={2} style={{ lineHeight: 17 }}>{sous}</Ink>
      </View>
    </Pressable>
  );
}

type PhotoVignette = { uri: string; date: string; is_blurred?: boolean };

/** 5 décembre 2026 (Houari) : une paire d'exemple, photos créées par IA et toujours marquées comme telles, tant que tu
 *  n'as pas tes deux photos. Jamais présentée comme un vrai résultat. */
const EXEMPLES: Record<'face' | 'dos', [ImageSourcePropType, ImageSourcePropType]> = {
  face: [require('@/assets/avatars/app/exemples/avant_face.webp'), require('@/assets/avatars/app/exemples/apres_face.webp')],
  dos: [require('@/assets/avatars/app/exemples/avant_exemple.webp'), require('@/assets/avatars/app/exemples/apres_exemple.webp')],
};

/** La paire d'exemple, de face ou de dos (un toucher sur « De dos » ou « De face » change), avec la mention
 *  « Exemple, image créée par IA » toujours visible */
export function ExempleAvantApres({ hauteur = 64, bascule = false }: { hauteur?: number; bascule?: boolean }) {
  const { c, bleu } = useCouleurs();
  const [vue, setVue] = React.useState<'face' | 'dos'>('face');
  const [avant, apres] = EXEMPLES[vue];
  const v = (src: ImageSourcePropType, libelle: string) => (
    <View style={{ flex: 1, height: hauteur, borderRadius: 12, overflow: 'hidden', backgroundColor: c.fillSubtle }}>
      <Image source={src} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 2, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center' }}>
        <Ink size={hauteur > 100 ? 12 : 10} weight="black" color="#FFFFFF">{libelle}</Ink>
      </View>
    </View>
  );
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={traduire('Exemple d’avant et après, images créées par IA')}>
        {v(avant, traduire('Avant'))}
        {v(apres, traduire('6 mois après'))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Ink size={10.5} weight="bold" color={c.textMuted}>{traduire('Exemple, image créée par IA')}</Ink>
        {bascule ? (
          <Pressable onPress={() => { tapLight(); setVue((x) => (x === 'face' ? 'dos' : 'face')); }} accessibilityRole="button" hitSlop={8} style={{ minHeight: 32, justifyContent: 'center' }}>
            <Ink size={12} weight="extraBold" color={bleu}>{vue === 'face' ? traduire('Voir de dos') : traduire('Voir de face')}</Ink>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Les deux vignettes avant et après, à la place du sticker, dès que tu as deux photos */
function VignettesAvantApres({ paire }: { paire: { avant: PhotoVignette; apres: PhotoVignette } }) {
  const { c } = useCouleurs();
  const v = (ph: PhotoVignette, libelle: string) => (
    <View style={{ flex: 1, height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: c.fillSubtle }}>
      <Image source={{ uri: ph.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" blurRadius={ph.is_blurred ? 18 : 0} accessibilityIgnoresInvertColors />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 2, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center' }}>
        <Ink size={10} weight="black" color="#FFFFFF">{libelle}</Ink>
      </View>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {v(paire.avant, traduire('Avant'))}
      {v(paire.apres, traduire('Après'))}
    </View>
  );
}

/** Habitué : Mensurations et Tes photos, deux carrés côte à côte. Avec deux photos, le carré montre ta vraie paire
 *  avant et après et ouvre le comparateur ; sinon le sticker et l'écran des photos. */
export function CarresCorps({ paire }: { paire?: { avant: PhotoVignette; apres: PhotoVignette } | null }) {
  const router = useRouter();
  const { fond, doux, c } = useCouleurs();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Carre sticker="metre_ruban" titre={traduire('Mensurations')} sous={traduire('Tour de bras, taille')} onPress={() => router.push('/measurements-detail' as never)} />
      <Pressable
        onPress={() => { tapLight(); router.push((paire ? '/transformation' : '/photos') as never); }}
        accessibilityRole="button"
        accessibilityLabel={paire ? traduire('Tes photos, avant et après. Ouvrir le comparateur') : traduire('Tes photos, avant et après')}
        style={({ pressed }) => ({ flex: 1, minHeight: 132, borderRadius: 24, backgroundColor: pressed ? c.fillSubtle : fond, justifyContent: 'space-between', gap: 12, padding: 14, transform: [{ scale: pressed ? 0.98 : 1 }], ...OMBRE_CARTE })}
      >
        {paire ? <VignettesAvantApres paire={paire} /> : <ExempleAvantApres />}
        <View style={{ gap: 2 }}>
          <Ink size={18} weight="black" tight numberOfLines={2}>{traduire('Tes photos')}</Ink>
          <Ink size={13} color={doux} numberOfLines={2} style={{ lineHeight: 17 }}>{traduire('Avant et après')}</Ink>
        </View>
      </Pressable>
    </View>
  );
}

/** Une carte d'invitation du mode nouveau : sticker, titre, phrase, un seul bouton */
function Invitation({ sticker, titre, texte, bouton, onPress, visuel }: { sticker: NomSticker; titre: string; texte: string; bouton: string; onPress: () => void; visuel?: React.ReactNode }) {
  const illus = useIllustrations();
  const { fond, doux } = useCouleurs();
  return (
    <View style={{ borderRadius: 28, backgroundColor: fond, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 18, alignItems: 'center', gap: 12, ...OMBRE_CARTE }}>
      {visuel ? <View style={{ alignSelf: 'stretch' }}>{visuel}</View> : <Image source={illus.img(sticker)} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityIgnoresInvertColors />}
      <View style={{ gap: 6, alignItems: 'center' }}>
        <Ink size={20} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{titre}</Ink>
        <Ink size={14} color={doux} style={{ textAlign: 'center', lineHeight: 20 }}>{texte}</Ink>
      </View>
      <Pressable
        onPress={() => { tapLight(); onPress(); }}
        accessibilityRole="button"
        accessibilityLabel={bouton}
        style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 54, borderRadius: 18, backgroundColor: BLEU_ACTION, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.9 : 1, marginTop: 4 })}
      >
        <Ink size={16} weight="black" color="#FFFFFF">{bouton}</Ink>
      </Pressable>
    </View>
  );
}

/** Nouveau : « Ici, tu verras tout » puis les cartes de ce qui manque encore */
export function ProgresNouveau({ pesees, seances, photos }: { pesees: number; seances: number; photos: number }) {
  const router = useRouter();
  const { bleu, doux, c } = useCouleurs();
  return (
    <View style={{ gap: 14 }}>
      <View style={{ borderRadius: 24, backgroundColor: c.fillSubtle, paddingHorizontal: 18, paddingVertical: 16, gap: 4 }}>
        <Ink size={11} weight="extraBold" color={bleu} style={{ letterSpacing: 1.4 }}>{traduire('Ici, tu verras tout').toLocaleUpperCase()}</Ink>
        <Ink size={15} weight="bold" color={doux} style={{ lineHeight: 21 }}>{traduire('Ton poids, tes records et tes muscles, semaine après semaine.')}</Ink>
      </View>
      {pesees < 2 ? (
        <Invitation
          sticker="poids"
          titre={traduire('Ta courbe de poids')}
          texte={traduire('Elle commence à ta première pesée. Ensuite, tu vois ta tendance sans te prendre la tête.')}
          bouton={traduire('Me peser')}
          onPress={() => router.push('/pesee' as never)}
        />
      ) : null}
      {seances === 0 ? (
        <Invitation
          sticker="trophee"
          titre={traduire('Tes records')}
          texte={traduire('Chaque séance note tes charges. Ton premier record arrive dès ta première séance.')}
          bouton={traduire('Commencer une séance')}
          onPress={() => router.push({ pathname: '/seance/muscu' as never, params: { sport: 'musculation' } } as never)}
        />
      ) : null}
      {photos === 0 ? (
        <Invitation
          sticker="appareil_photo"
          titre={traduire('Ta photo de départ')}
          texte={traduire('Une photo aujourd’hui, une autre dans un mois. C’est là que tu vois le vrai changement.')}
          bouton={traduire('Prendre ma photo')}
          visuel={<ExempleAvantApres hauteur={200} bascule />}
          onPress={() => router.push('/photos' as never)}
        />
      ) : null}
    </View>
  );
}
