/**
 * app/messenger/conversation/[id].tsx : une conversation, à deux ou en groupe
 *
 * - bulles style 2026 ; en habillage rétro, « Pseudo dit : » et le texte dessous ;
 * - le wizz fait trembler tout l'écran, avec son grelot et une vibration ;
 * - « X est en train d'écrire » ;
 * - appui long sur un message : répondre, réagir, épingler, signaler, supprimer ;
 * - la carte « Dispo ce soir ? » et l'alerte matériel ;
 * - avant l'envoi, le filtre patient : Modifier ou Envoyer quand même ;
 * - les messages restent jusqu'à ce qu'on les efface (ou la durée choisie dans Confidentialité).
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import { alerteActive } from '@/lib/messenger/reglagesAlertes';
import { NOM_GENRE, STICKER_GENRE, lirePartage } from '@/lib/messenger/partage';
import { useCompteEquipe } from '@/lib/messenger/equipe';
import { BadgeCompte } from '@/components/messenger/BadgeCompte';
import { PointsEcrit } from '@/components/messenger/PointsEcrit';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarreWebcam } from '@/components/messenger/Webcam';
import { FondScene, estScene } from '@/components/messenger/Scenes';
import { DeviceEventEmitter, FlatList, Linking, Keyboard, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, TextInput, View, Image, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { Ionicons } from '@/components/IoniconsRTL';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { sb } from '@/lib/messenger/client';
import * as api from '@/lib/messenger/api';
import * as Chiffre from '@/lib/messenger/chiffrement/messagerie';
import * as Appels from '@/lib/messenger/appels/appel';
import * as AppelsGroupe from '@/lib/messenger/appels/groupe';
import { useMessenger, enLigne, noterActivite, noterConvAffichee, statutDe } from '@/lib/messenger/MessengerContext';
import { ChoixFonds, FondConversation, fondDe, useFondConversation } from '@/components/messenger/Fonds';
import { chercherInfoPatient, type AlertePatient } from '@/lib/messenger/filtrePatient';
import { jouer } from '@/lib/messenger/sons';
import { libelleStatut } from '@/lib/messenger/statuts';
import { tOutsideReact, tg } from '@/utils/i18n';
import type { Message, Profil } from '@/lib/messenger/types';
import { H, M, Sticker } from '@/components/messenger/ui';
import { BarreOutils, Cadre, Fenetre, GrosBouton, Jaune, type OutilDef } from '@/components/messenger/fenetre';
import { ChoixEmos, EMOS, TexteAvecEmos, convertirRaccourcis } from '@/components/messenger/Emoticones';
import { garderPlanningAmi } from '@/utils/planningsAmis';
import { DessinVue, lireDessin } from '@/components/messenger/Dessin';
import { DiaporamaVue, FichierVue, PhotoVue, VocalVue, useEnregistreur } from '@/components/messenger/Medias';
import { envoyerMedia, envoyerPhotoProfil, lireMedia } from '@/lib/messenger/medias';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { basculerFavori, garderBrouillon, lireBrouillon, lireFavoris } from '@/lib/messenger/favoris';
import { annulerProgramme, programmer, programmesDe, type Programme } from '@/lib/messenger/programmes';
import * as DocumentPicker from 'expo-document-picker';
import { dialogue } from '@/components/messenger/Dialogue';
import { ROBOT_ID } from '@/lib/messenger/MessengerContext';
import { vivants, R, P } from '@/components/messenger/habillage';
import { EVENEMENT_ACTIVITE, type QuoiActivite } from '@/app/messenger/activites/[id]';
import { aTraduire } from '@/lib/i18n/marqueur';

type Reaction = { message_id: string; membre: string; emoji: string };
const REACTIONS = ['❤️', '👍', '😂', '😮', '🙏'];

/**
 * Les clins d'œil : une image qui apparaît en grand chez l'autre, et qui bouge.
 * 14 novembre 2026 (Houari) : nouvelle série en cartoon années 2000, joyeuse,
 * dessinée exprès pour YOROI. Les anciens restent lisibles dans les vieux messages.
 */
const CLINS: Record<string, ImageSourcePropType> = {
  toctoc: require('@/assets/messenger/clin/w_toctoc_a.webp'),
  danse: require('@/assets/messenger/clin/w_danse.webp'),
  bisou: require('@/assets/messenger/clin/w_bisou_a.webp'),
  calin: require('@/assets/messenger/clin/w_calin_a.webp'),
  victoire: require('@/assets/messenger/clin/w_victoire_a.webp'),
  coucou: require('@/assets/messenger/clin/w_coucou_a.webp'),
  fourire: require('@/assets/messenger/clin/w_fourire_a.webp'),
  claque: require('@/assets/messenger/clin/w_claque_a.webp'),
  cafe: require('@/assets/messenger/clin/w_cafe_a.webp'),
  bip: require('@/assets/messenger/clin/w_bip_a.webp'),
  choc: require('@/assets/messenger/clin/w_choc_a.webp'),
  grosfatigue: require('@/assets/messenger/clin/w_grosfatigue_a.webp'),
  pansement: require('@/assets/messenger/clin/w_pansement_a.webp'),
  findegarde: require('@/assets/messenger/clin/w_findegarde_a.webp'),
  doigt: require('@/assets/messenger/clin/w_doigt_a.webp'),
  jul: require('@/assets/messenger/clin/w_jul_a.webp'),
  julfille: require('@/assets/messenger/clin/w_julfille_a.webp'),
  poireau: require('@/assets/messenger/clin/w_jul_b.webp'),
};
/** Les clins d'œil d'avant, seulement pour afficher les anciens messages */
const CLINS_ANCIENS: Record<string, ImageSourcePropType> = {
  toc: require('@/assets/messenger/clin/c_toc1.webp'),
  check: require('@/assets/messenger/clin/c_check.webp'),
  gelule: require('@/assets/messenger/clin/c_gel1.webp'),
  coeur: require('@/assets/messenger/clin/c_gcoeur.webp'),
  fete: require('@/assets/messenger/clin/c_confettis.webp'),
  nuit: require('@/assets/messenger/clin/c_nuit.webp'),
  courage: require('@/assets/messenger/clin/c_courage.webp'),
  merci: require('@/assets/messenger/clin/c_merci.webp'),
};
const CLINS_TOUS: Record<string, ImageSourcePropType> = { ...CLINS_ANCIENS, ...CLINS };
/** Le nom de chaque clin d'œil, pour la fenêtre de choix et « Rejouer » */
const NOMS_CLINS: Record<string, string> = {
  danse: 'La danse', bisou: 'Le bisou', calin: 'Gros câlin', victoire: 'Victoire !', coucou: 'Coucou !', fourire: 'Fou rire',
  claque: 'Le gant qui claque', cafe: 'Trop de café', bip: 'Le bip', choc: 'Choc !',
  grosfatigue: 'Gros fatigué', pansement: 'Le pansement cœur', findegarde: 'Fin de garde !', doigt: 'Petit ange…', jul: 'Le signe', julfille: 'Le signe (elle)', poireau: 'Au pire…',
  toctoc: 'Toc toc !', toc: 'Toc toc', check: 'Bien reçu', gelule: 'La gélule', coeur: 'Gros cœur', fete: 'C’est la fête', nuit: 'Bonne nuit', courage: 'Courage !', merci: 'Merci !',
};
/** 14 novembre 2026 : les clins d'œil en vrai dessin animé (vidéo courte, avec son) */
const VIDEOS_CLINS: Record<string, number> = {
  danse: require('@/assets/messenger/clin/v_danse.mp4'),
};
// expo-video, seulement si le module natif est présent dans cette version de l'app
let ExpoVideo: { useVideoPlayer: (s: number, f: (p: any) => void) => any; VideoView: React.ComponentType<any> } | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ExpoVideo = require('expo-video');
} catch {
  ExpoVideo = null;
}
/** Le dessin animé d'un clin d'œil, joué une fois en grand */
function VideoClin({ source, taille }: { source: number; taille: number }) {
  const V = ExpoVideo!;
  const player = V.useVideoPlayer(source, (p: any) => {
    p.loop = false;
    p.muted = false;
    try { p.audioMixingMode = 'mixWithOthers'; } catch {}
    p.play();
  });
  return <V.VideoView player={player} style={{ width: taille, height: taille, borderRadius: 18 }} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />;
}
/**
 * 15 novembre 2026 (Houari : « des animations simples, pas besoin de trucs de fou ») :
 * autour du dessin, de petits effets s'envolent, comme les clins d'œil de l'époque.
 * Des cœurs qui montent, des étoiles qui éclatent, des notes, des Z... Tout est dessiné
 * avec nos émoticônes, sans vidéo.
 */
type Effet = { emos: (keyof typeof EMOS)[]; n: number; mode: 'monte' | 'eclate' | 'pluie' };
const EFFETS: Record<string, Effet> = {
  danse: { emos: ['musique', 'etoile'], n: 10, mode: 'monte' },
  bisou: { emos: ['coeur', 'bisou'], n: 12, mode: 'monte' },
  calin: { emos: ['coeur'], n: 12, mode: 'eclate' },
  victoire: { emos: ['etoile', 'fete', 'ballons'], n: 16, mode: 'eclate' },
  coucou: { emos: ['etoile', 'soleil'], n: 8, mode: 'eclate' },
  fourire: { emos: ['mdr', 'rejoui'], n: 10, mode: 'eclate' },
  claque: { emos: ['etoile'], n: 10, mode: 'eclate' },
  cafe: { emos: ['cafe'], n: 9, mode: 'monte' },
  bip: { emos: ['eclairp', 'reveil'], n: 10, mode: 'eclate' },
  choc: { emos: ['eclairp', 'choque'], n: 12, mode: 'eclate' },
  toctoc: { emos: ['etoile'], n: 6, mode: 'eclate' },
  grosfatigue: { emos: ['dodo', 'lune'], n: 8, mode: 'monte' },
  pansement: { emos: ['coeur', 'pansement', 'etoile'], n: 10, mode: 'monte' },
  findegarde: { emos: ['soleil', 'etoile', 'fete'], n: 14, mode: 'eclate' },
  doigt: { emos: ['ange', 'diable', 'langue'], n: 8, mode: 'eclate' },
  jul: { emos: ['etoile', 'soleil'], n: 10, mode: 'eclate' },
  julfille: { emos: ['etoile', 'coeur'], n: 10, mode: 'eclate' },
  poireau: { emos: ['mdr', 'etoile'], n: 8, mode: 'eclate' },
  coeur: { emos: ['coeur'], n: 12, mode: 'monte' },
  fete: { emos: ['fete', 'ballons', 'etoile'], n: 16, mode: 'pluie' },
  nuit: { emos: ['dodo', 'lune', 'etoile'], n: 9, mode: 'monte' },
  merci: { emos: ['coeur', 'fleur'], n: 10, mode: 'monte' },
  courage: { emos: ['muscu', 'etoile'], n: 10, mode: 'eclate' },
};
function Particule({ src, dx, dy, delai, duree, taille, tourne }: { src: ImageSourcePropType; dx: number; dy: number; delai: number; duree: number; taille: number; tourne: number }) {
  const t = useSharedValue(0);
  useEffect(() => { t.value = withDelay(delai, withTiming(1, { duration: duree, easing: Easing.out(Easing.quad) })); }, [t, delai, duree]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : t.value < 0.15 ? t.value / 0.15 : t.value > 0.75 ? (1 - t.value) / 0.25 : 1,
    transform: [{ translateX: dx * t.value }, { translateY: dy * t.value }, { scale: 0.5 + 0.7 * t.value }, { rotate: `${tourne * t.value}deg` }],
  }));
  return <Animated.Image source={src} style={[{ position: 'absolute', width: taille, height: taille, left: -taille / 2, top: -taille / 2 }, style]} />;
}
function EffetsClin({ k, taille }: { k: string; taille: number }) {
  const e = EFFETS[k];
  const parts = useMemo(() => {
    if (!e) return [];
    return Array.from({ length: e.n }, (_, i) => {
      const a = (i / e.n) * Math.PI * 2 + Math.random() * 0.5;
      const loin = taille * (0.42 + Math.random() * 0.25);
      const dx = e.mode === 'eclate' ? Math.cos(a) * loin : (Math.random() - 0.5) * taille * 0.9;
      const dy = e.mode === 'eclate' ? Math.sin(a) * loin : e.mode === 'monte' ? -taille * (0.45 + Math.random() * 0.3) : taille * (0.45 + Math.random() * 0.3);
      return {
        src: EMOS[e.emos[i % e.emos.length]], dx, dy,
        delai: e.mode === 'eclate' ? 150 + Math.random() * 500 : Math.random() * 1600,
        duree: 1100 + Math.random() * 900, taille: 26 + Math.random() * 22, tourne: (Math.random() - 0.5) * 120,
        depart: e.mode === 'monte' ? taille * 0.3 : e.mode === 'pluie' ? -taille * 0.45 : 0,
      };
    });
  }, [e, taille]);
  if (!e) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%' }}>
      {parts.map((p, i) => (
        <View key={i} style={{ position: 'absolute', top: p.depart }}>
          <Particule src={p.src} dx={p.dx} dy={p.dy} delai={p.delai} duree={p.duree} taille={p.taille} tourne={p.tourne} />
        </View>
      ))}
    </View>
  );
}
/**
 * 15 novembre 2026 (Houari, comme les exercices de Yoroi) : deux poses qui s'alternent,
 * pose A puis pose B, pour un vrai petit dessin animé sans vidéo.
 */
const POSES_CLINS: Record<string, [ImageSourcePropType, ImageSourcePropType]> = {
  toctoc: [require('@/assets/messenger/clin/w_toctoc_a.webp'), require('@/assets/messenger/clin/w_toctoc_b.webp')],
  bisou: [require('@/assets/messenger/clin/w_bisou_a.webp'), require('@/assets/messenger/clin/w_bisou_b.webp')],
  calin: [require('@/assets/messenger/clin/w_calin_a.webp'), require('@/assets/messenger/clin/w_calin_b.webp')],
  victoire: [require('@/assets/messenger/clin/w_victoire_a.webp'), require('@/assets/messenger/clin/w_victoire_b.webp')],
  coucou: [require('@/assets/messenger/clin/w_coucou_a.webp'), require('@/assets/messenger/clin/w_coucou_b.webp')],
  fourire: [require('@/assets/messenger/clin/w_fourire_a.webp'), require('@/assets/messenger/clin/w_fourire_b.webp')],
  cafe: [require('@/assets/messenger/clin/w_cafe_a.webp'), require('@/assets/messenger/clin/w_cafe_b.webp')],
  bip: [require('@/assets/messenger/clin/w_bip_a.webp'), require('@/assets/messenger/clin/w_bip_b.webp')],
  choc: [require('@/assets/messenger/clin/w_choc_a.webp'), require('@/assets/messenger/clin/w_choc_b.webp')],
  claque: [require('@/assets/messenger/clin/w_claque_a.webp'), require('@/assets/messenger/clin/w_claque_b.webp')],
  grosfatigue: [require('@/assets/messenger/clin/w_grosfatigue_a.webp'), require('@/assets/messenger/clin/w_grosfatigue_b.webp')],
  pansement: [require('@/assets/messenger/clin/w_pansement_a.webp'), require('@/assets/messenger/clin/w_pansement_b.webp')],
  findegarde: [require('@/assets/messenger/clin/w_findegarde_a.webp'), require('@/assets/messenger/clin/w_findegarde_b.webp')],
  doigt: [require('@/assets/messenger/clin/w_doigt_a.webp'), require('@/assets/messenger/clin/w_doigt_b.webp')],
  jul: [require('@/assets/messenger/clin/w_jul_a.webp'), require('@/assets/messenger/clin/w_jul_b.webp')],
  julfille: [require('@/assets/messenger/clin/w_julfille_a.webp'), require('@/assets/messenger/clin/w_julfille_b.webp')],
  poireau: [require('@/assets/messenger/clin/w_jul_a.webp'), require('@/assets/messenger/clin/w_jul_b.webp')],
};
function ClinPoses({ poses, taille }: { poses: [ImageSourcePropType, ImageSourcePropType]; taille: number }) {
  // 15 novembre 2026 (Houari) : le personnage ne clignote plus. Il arrive en douceur,
  // passe une seule fois de la première pose à la deuxième, puis reste immobile.
  // Seuls les effets autour (étoiles, cœurs...) bougent.
  const b = useSharedValue(0);
  const arrivee = useSharedValue(0.85);
  useEffect(() => {
    // 21 novembre 2026 (Houari) : arrivée en douceur, sans rebond
    arrivee.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
    b.value = withDelay(650, withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) }));
  }, [b, arrivee]);
  const stA = useAnimatedStyle(() => ({ opacity: 1 - b.value }));
  const stB = useAnimatedStyle(() => ({ opacity: b.value }));
  const stTout = useAnimatedStyle(() => ({ transform: [{ scale: arrivee.value }] }));
  return (
    <Animated.View style={[{ width: taille, height: taille }, stTout]}>
      <Animated.Image source={poses[0]} style={[{ position: 'absolute', width: taille, height: taille }, stA]} resizeMode="contain" />
      <Animated.Image source={poses[1]} style={[{ position: 'absolute', width: taille, height: taille }, stB]} resizeMode="contain" />
    </Animated.View>
  );
}
/** 15 novembre 2026 : une bulle sous certains clins d'œil, comme un vieux message posté (Houari) */
const BULLES_CLINS: Record<string, { texte: string; date: string }> = {
  poireau: { texte: aTraduire('O pire mange moi le poiro'), date: '22h49 24/04/2017' },
};
/**
 * 15 novembre 2026 (Houari : « une vraie bulle de BD qui sort de sa bouche ») :
 * la bulle flotte au-dessus de la tête, en ovale blanc cerné de noir, avec une pointe
 * qui descend jusqu'au coin de la bouche. Écriture façon BD.
 */
const BULLE_BD = require('@/assets/messenger/clin/bulle_bd.webp');
const FONTE_BD = Platform.select({ ios: 'Chalkboard SE', android: 'casual', default: 'Comic Sans MS, cursive' });
function ClinAvecBulle({ poses, taille, texte, date }: { poses: [ImageSourcePropType, ImageSourcePropType]; taille: number; texte: string; date: string }) {
  // le personnage à droite, la bulle dessinée à gauche de sa tête, la pointe vers sa bouche
  const T = taille;
  const C = T * 0.78;
  const B = T * 0.48;
  const hb = B * (468 / 700);
  const bx = T * 0.47 - 0.886 * B;
  const by = Math.max(0, T * 0.37 - hb);
  return (
    <View style={{ width: T, height: C }}>
      <View style={{ position: 'absolute', top: 0, left: T * 0.22 }}><ClinPoses poses={poses} taille={C} /></View>
      <Image source={BULLE_BD} style={{ position: 'absolute', left: bx, top: by, width: B, height: hb }} resizeMode="stretch" />
      <View style={{ position: 'absolute', left: bx + B * 0.15, top: by + hb * 0.12, width: B * 0.7, height: hb * 0.62, alignItems: 'center', justifyContent: 'center' }}>
        <AppText noTranslate style={{ fontFamily: FONTE_BD, fontSize: Math.round(T * 0.042), fontWeight: '700', color: '#111111', textAlign: 'center', lineHeight: Math.round(T * 0.052) }}>{texte}</AppText>
        <AppText noTranslate style={{ fontFamily: FONTE_BD, fontSize: Math.round(T * 0.027), color: '#8A94A6', marginTop: 2 }}>{date}</AppText>
      </View>
    </View>
  );
}
/** Comment chaque clin d'œil bouge quand il s'affiche en grand */
type Mouvement = 'danse' | 'saut' | 'battement' | 'secousse' | 'vibration' | 'balancier';
const MOUVEMENTS: Record<string, Mouvement> = {
  danse: 'danse', victoire: 'saut', coucou: 'balancier', bisou: 'battement', calin: 'battement',
  fourire: 'secousse', claque: 'secousse', cafe: 'vibration', bip: 'vibration', choc: 'vibration',
};
/** Ta police (13 novembre 2026) : la forme des lettres, la couleur et le gras de tes messages */
const POLICES: { id: string; label: string; famille?: string }[] = [
  { id: 'normale', label: 'Normale' },
  { id: 'elegante', label: aTraduire('Élégante'), famille: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }) },
  { id: 'machine', label: aTraduire('Machine à écrire'), famille: Platform.select({ ios: 'Courier', android: 'monospace', default: 'Courier New, monospace' }) },
  { id: 'ronde', label: 'Ronde', famille: Platform.select({ ios: 'Chalkboard SE', android: 'casual', default: 'Comic Sans MS, cursive' }) },
];
const COULEURS = ['#1B3F8F', '#1D2033', '#B5172A', '#E0699A', '#893A54', '#1E7D3A', '#0E6E86', '#B4570E'];
type MaPolice = { police: string; couleur: string | null; gras: boolean };
const CLE_POLICE = 'inro_messenger_police';
const familleDe = (id: unknown) => POLICES.find((p) => p.id === id)?.famille;

/** Les cadeaux : une grande image offerte, avec son petit mot */
const CADEAUX = ['fleur', 'gateau', 'cadeau', 'coeur', 'etoile', 'cafe', 'pizza', 'soleil', 'arcenciel'];

/** Un clin d'œil s'écrit :clintoc:, :clincoeur:, etc. */
function clinDe(corps: string): string | null {
  const r = /^:clin([a-z]+):$/.exec(corps.trim());
  return r && CLINS_TOUS[r[1]] ? r[1] : null;
}

/** 16 novembre 2026 : les fiches refusées, gardées sur ce téléphone */
const CLE_FICHES_REFUSEES = 'messenger_fiches_refusees';

type EcouteurConv = { charger: () => void; ecrit: (p: { id?: string; pseudo?: string } | undefined) => void; lu: () => void };
type CanalConv = { ch: RealtimeChannel; ecouteurs: Set<EcouteurConv>; fin?: ReturnType<typeof setTimeout> };
const CANAUX_CONV = new Map<string, CanalConv>();

/** Le canal en direct d'une conversation : créé une seule fois, puis partagé */
function ouvrirCanalConv(id: string, e: EcouteurConv): CanalConv | null {
  let c = CANAUX_CONV.get(id);
  if (c) {
    if (c.fin) { clearTimeout(c.fin); c.fin = undefined; }
    c.ecouteurs.add(e);
    return c;
  }
  const ecouteurs = new Set<EcouteurConv>([e]);
  try {
    let base = sb()
      .channel(`conv_${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, () => { ecouteurs.forEach((x) => x.charger()); });
    // 17 novembre 2026 : les messages chiffrés arrivent dans leur propre table (seulement une fois le chiffrement en service)
    if (Chiffre.chiffrementActifConnu()) {
      base = base.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages_fermes', filter: `conversation_id=eq.${id}` }, () => { ecouteurs.forEach((x) => x.charger()); });
    }
    const ch = base
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, () => { ecouteurs.forEach((x) => x.charger()); })
      .on('broadcast', { event: 'ecrit' }, ({ payload }) => { ecouteurs.forEach((x) => x.ecrit(payload)); })
      // 17 novembre 2026 : quelqu'un vient de lire, on redemande au serveur (qui vérifie les réglages des deux)
      .on('broadcast', { event: 'lu' }, () => { ecouteurs.forEach((x) => x.lu()); })
      .subscribe();
    c = { ch, ecouteurs };
    CANAUX_CONV.set(id, c);
    return c;
  } catch {
    // L'ancien canal est encore en train de se fermer : pas de direct cette fois,
    // les messages se rechargent quand même à l'ouverture de l'écran. Jamais de plantage.
    return null;
  }
}

function fermerCanalConv(id: string, e: EcouteurConv): void {
  const c = CANAUX_CONV.get(id);
  if (!c) return;
  c.ecouteurs.delete(e);
  if (c.ecouteurs.size > 0) return;
  // On attend un peu : un retour rapide sur l'écran réutilise le même canal
  c.fin = setTimeout(() => {
    if (CANAUX_CONV.get(id) !== c || c.ecouteurs.size > 0) return;
    CANAUX_CONV.delete(id);
    void sb().removeChannel(c.ch);
  }, 3000);
}

const CLE_COLONNE = 'inro_chat_colonne_images';

export default function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = useMessenger();
  // 14 novembre 2026 : pas de petite fenêtre « X dit » pour la conversation déjà à l'écran
  useFocusEffect(useCallback(() => { noterConvAffichee(id ?? null); return () => noterConvAffichee(null); }, [id]));
  const insets = useSafeAreaInsets();
  const moi = m.moi as Profil;
  const conv = m.convs.find((c) => c.id === id);
  const [liste, setListe] = useState<Message[]>([]);
  const equipeId = useCompteEquipe();
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [auteurs, setAuteurs] = useState<Record<string, Profil>>({});
  const [texte, setTexte] = useState('');
  const [emos, setEmos] = useState(false);
  const [plus, setPlus] = useState(false);
  const [repondA, setRepondA] = useState<Message | null>(null);
  // 18 novembre 2026 (Houari) : corriger un message envoyé (15 minutes)
  const [modifA, setModifA] = useState<Message | null>(null);
  const [nouveauSondage, setNouveauSondage] = useState<{ question: string; options: string[] } | null>(null);
  const [menu, setMenu] = useState<Message | null>(null);
  const [alerte, setAlerte] = useState<AlertePatient | null>(null);
  const [erreur, setErreur] = useState('');
  const [ecrit, setEcrit] = useState<string | null>(null);
  // 17 novembre 2026 (Houari) : accusés de lecture, si les deux les ont gardés
  const [lus, setLus] = useState<{ membre: string; lu_jusqua: string }[]>([]);
  const accuseActif = useRef(true);
  useEffect(() => { void api.monAccuseLecture().then((v) => { accuseActif.current = v; }); }, []);
  const chargerLus = useCallback(async () => { if (id) setLus(await api.lectures(id)); }, [id]);
  const minuteurEcrit = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 14 novembre 2026 : la fenêtre « Choisir un clin d'œil », comme à l'époque
  const [fenetreClins, setFenetreClins] = useState(false);
  // 15 novembre 2026 : l'image en grand, et le menu de la petite webcam
  const [imageGrande, setImageGrande] = useState<'moi' | 'autre' | null>(null);
  const [apercuTour, setApercuTour] = useState(0);
  const [clinChoisi, setClinChoisi] = useState<string>('toctoc');
  const { width: largeurEcran, height: hauteurEcran } = useWindowDimensions();
  // 21 novembre 2026 (Houari) : la largeur vraiment disponible (sur iPad et Mac, la liste des contacts prend la gauche)
  const [largeurZone, setLargeurZone] = useState(largeurEcran);
  const vaste = largeurZone >= 680;
  // 14 novembre 2026 : la poignée ••••• agrandit ou réduit la zone où l'on écrit
  const [hauteurSaisie, setHauteurSaisie] = useState(76);
  // 27 novembre 2026 : quand le clavier est ouvert, on range tout ce qui prend de la place
  // pour que les messages restent lisibles (Houari : l'écran devenait tout petit pour écrire)
  const [clavier, setClavier] = useState(false);
  const [hautZone, setHautZone] = useState<number | null>(null);
  const zoneRef = useRef<View>(null);
  useEffect(() => {
    const ouvre = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setClavier(true));
    const ferme = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setClavier(false));
    return () => { ouvre.remove(); ferme.remove(); };
  }, []);
  const departSaisie = useRef(76);
  const poignee = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { departSaisie.current = hauteurSaisieRef.current; },
    onPanResponderMove: (_e, g) => setHauteurSaisie(Math.max(60, Math.min(220, departSaisie.current - g.dy))),
  })).current;
  const hauteurSaisieRef = useRef(76);
  hauteurSaisieRef.current = hauteurSaisie;
  // 14 novembre 2026 : les grandes images à droite, l'autre en haut et moi en bas
  // 27 novembre 2026 : sur téléphone, la colonne des images est repliée par défaut pour laisser
  // toute la largeur aux messages ; le choix de chacun est gardé
  const [colonne, setColonneEtat] = useState(largeurEcran >= 500);
  useEffect(() => {
    AsyncStorage.getItem(CLE_COLONNE).then((v) => { if (v === 'oui' || v === 'non') setColonneEtat(v === 'oui'); }).catch(() => {});
  }, []);
  const setColonne = (v: boolean) => {
    setColonneEtat(v);
    AsyncStorage.setItem(CLE_COLONNE, v ? 'oui' : 'non').catch(() => {});
  };
  const [maPolice, setMaPolice] = useState<MaPolice>({ police: 'normale', couleur: null, gras: false });
  const [fenetrePolice, setFenetrePolice] = useState(false);
  const [fenetreCadeaux, setFenetreCadeaux] = useState(false);
  const [recherche, setRecherche] = useState<string | null>(null);
  // 14 novembre 2026 : le fond de la conversation, gardé dans le téléphone et visible de toi seulement
  const [fond, choisirFond] = useFondConversation(id);
  // 15 novembre 2026 : mon fond à moi d'abord, sinon le fond partagé de la conversation
  const fondAffiche = fond ?? (fondDe(conv?.fond) ? (conv?.fond as string) : null);
  const [fenetreFonds, setFenetreFonds] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(CLE_POLICE).then((v) => { if (v) setMaPolice((p) => ({ ...p, ...JSON.parse(v) })); }).catch(() => {});
  }, []);
  const changerPolice = (p: Partial<MaPolice>) => {
    setMaPolice((a) => {
      const n = { ...a, ...p };
      AsyncStorage.setItem(CLE_POLICE, JSON.stringify(n)).catch(() => {});
      return n;
    });
  };
  /** Ce qui voyage avec un message texte pour qu'il s'affiche dans ta police */
  const stylePerso = (): Record<string, unknown> => {
    const d: Record<string, unknown> = {};
    if (maPolice.police !== 'normale') d.police = maPolice.police;
    if (maPolice.couleur) d.couleur = maPolice.couleur;
    if (maPolice.gras) d.gras = true;
    return d;
  };
  const [clinActif, setClinActif] = useState<string | null>(null);
  const [clinTour, setClinTour] = useState(0);
  const clinsVus = useRef<Set<string> | null>(null);
  const canal = useRef<RealtimeChannel | null>(null);
  const dernierEcrit = useRef(0);

  const titre = conv?.type === 'groupe' ? conv.titre ?? '' : conv?.autre?.pseudo ?? '';
  // 17 novembre 2026 : chiffrement de bout en bout, et alerte si la clé de l'autre a changé
  const [chiffree, setChiffree] = useState(false);
  const [cleChangee, setCleChangee] = useState(false);
  useEffect(() => {
    if (!id) return;
    void Chiffre.convChiffree(id).then(setChiffree).catch(() => undefined);
  }, [id]);
  useEffect(() => {
    const autreId = conv?.type === 'direct' ? conv?.autre?.id : undefined;
    if (!chiffree || !autreId) return;
    void Chiffre.etatCle(autreId).then((e) => setCleChangee(!!e?.changee)).catch(() => undefined);
  }, [chiffree, conv?.type, conv?.autre?.id, liste.length]);
  const autreEnLigne = conv?.autre ? enLigne(conv.autre, m.presence) : false;
  // 14 novembre 2026 : « Absent » pour quelqu'un parti depuis peu, le statut en direct sinon
  const autreStatut = statutDe(conv?.autre, m.presence);

  /* ---------------------------------------------------------------- chargement et temps réel */
  const charger = useCallback(async () => {
    if (!id) return;
    const ms = await api.messages(id);
    setListe(ms);
    const ids = Array.from(new Set(ms.map((x) => x.auteur).filter(Boolean) as string[]));
    const ps = await api.profils(ids);
    setAuteurs((a) => { const n = { ...a }; ps.forEach((p) => { n[p.id] = p; }); return n; });
    // 17 novembre 2026 : réactions en clair pour les anciens messages, chiffrées pour les nouveaux
    setReactions(await api.reactions(id, ms.filter((x) => !x.chiffre).map((x) => x.id)));
    // 17 novembre 2026 : un message de l'autre vient d'arriver, ses « … » s'arrêtent
    if (ms.length && ms[ms.length - 1].auteur !== moi.id) setEcrit(null);
    // 15 novembre 2026 : lu, donc la lumière orange de l'accueil s'éteint tout de suite
    void api.marquerLu(id).then(() => {
      m.rafraichir();
      // 17 novembre 2026 : on prévient les autres seulement si j'ai gardé les accusés de lecture
      if (accuseActif.current && canal.current) void canal.current.send({ type: 'broadcast', event: 'lu', payload: {} });
    }).catch(() => undefined);
    void chargerLus();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useFocusEffect(useCallback(() => { void charger(); }, [charger]));

  // 16 novembre 2026 : un seul canal par conversation, partagé entre les écrans qui l'affichent.
  // Supabase rend le même canal pour le même nom : lui ajouter des écouteurs une 2e fois
  // (retour sur l'écran, conversation ouverte deux fois) faisait planter l'app.
  const chargerRef = useRef(charger); chargerRef.current = charger;
  const chargerLusRef = useRef(chargerLus); chargerLusRef.current = chargerLus;
  const surEcritRef = useRef<(payload: { id?: string; pseudo?: string } | undefined) => void>(() => undefined);
  surEcritRef.current = (payload) => {
    if (payload?.id === moi.id) return;
    setEcrit(payload?.pseudo ?? null);
    // 15 novembre 2026 : on repart à zéro à chaque frappe, pour que les « … » ne clignotent pas
    if (minuteurEcrit.current) clearTimeout(minuteurEcrit.current);
    minuteurEcrit.current = setTimeout(() => setEcrit(null), 4000);
  };

  useEffect(() => {
    if (!id) return;
    const ecouteur: EcouteurConv = {
      charger: () => { void chargerRef.current(); },
      ecrit: (p) => surEcritRef.current(p),
      lu: () => { void chargerLusRef.current(); },
    };
    const entree = ouvrirCanalConv(id, ecouteur);
    canal.current = entree?.ch ?? null;
    return () => {
      canal.current = null;
      fermerCanalConv(id, ecouteur);
      if (minuteurEcrit.current) { clearTimeout(minuteurEcrit.current); minuteurEcrit.current = null; }
    };
  }, [id, moi.id]);

  /* ---------------------------------------------------------------- le wizz : tout tremble */
  const x = useSharedValue(0);
  const r = useSharedValue(0);
  const secoue = useCallback(() => {
    if (alerteActive('vibration')) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // 15 novembre 2026 (Houari) : plus fort et plus long, environ une seconde et demie
    const pas = [20, -20, 18, -18, 20, -20, 16, -16, 18, -18, 14, -14, 16, -16, 12, -12, 14, -14, 10, -10, 8, -8, 6, -6, 4, -4, 2, -2, 0];
    x.value = withSequence(...pas.map((v) => withTiming(v, { duration: 55 })));
    r.value = withSequence(...pas.map((v) => withTiming(v / 12, { duration: 55 })));
  }, [x, r]);
  const tremble = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${r.value}deg` }] }));
  // 15 novembre 2026 : aussi quand on ouvre la conversation depuis la petite fenêtre du wizz (wizz reçu il y a moins de 15 secondes)
  useEffect(() => { if (m.wizz && m.wizz.conv === id && Date.now() - m.wizz.le < 15000 && alerteActive('secousse')) secoue(); }, [m.wizz, id, secoue]);

  /* ---------------------------------------------------------------- envoyer */
  const envoyerVraiment = async (corps: string, type: Message['type'] = 'texte', donnees: Record<string, unknown> = {}) => {
    setErreur('');
    try {
      await api.envoyer(id, type, corps, donnees, repondA?.id);
      setRepondA(null);
      void jouer('envoi');
      void charger();
    } catch (e) {
      // 6 décembre 2026 (Houari) : un message qui n'est pas parti n'est jamais perdu,
      // il revient dans la zone de texte, prêt à être renvoyé
      if (type === 'texte' && corps) setTexte((actuel) => (actuel.trim() ? actuel : corps));
      setErreur(`${api.raisonErreur(e)} ${tOutsideReact('Ton message est revenu dans la zone de texte : touche Envoyer pour réessayer.')}`);
    }
  };

  const envoyerTexte = () => {
    const t = convertirRaccourcis(texte.trim());
    if (!t) return;
    const a = chercherInfoPatient(t);
    if (a) { setAlerte(a); return; }
    setTexte('');
    if (modifA) {
      const mm = modifA;
      setModifA(null);
      setErreur('');
      void api.modifierMessage(mm.id, t).then(() => { void charger(); }, (e) => setErreur(api.raisonErreur(e)));
      return;
    }
    const mentions = mentionsDans(t);
    const donnees: Record<string, unknown> = mentions.length ? { ...stylePerso(), mentions } : stylePerso();
    if (/https?:\/\//i.test(t)) {
      // 18 novembre 2026 : l'aperçu du lien est préparé ici (3 secondes au plus), puis le message part
      void api.apercuLien(t).then((l) => envoyerVraiment(t, 'texte', l ? { ...donnees, lien: l } : donnees));
    } else {
      void envoyerVraiment(t, 'texte', donnees);
    }
    // Le robot ne se connecte jamais pour de vrai : « test connexion » joue sa connexion dans 8 secondes
    if (conv?.autre?.id === ROBOT_ID && /connexion/i.test(t)) {
      const robot = conv.autre;
      dialogue('Test de connexion', 'Va où tu veux dans l’app. Dans 8 secondes, le robot se connecte et tu verras la petite fenêtre en bas à droite.', undefined, 'notifications-outline');
      setTimeout(() => m.annoncer({ titre: robot.pseudo, texte: tOutsideReact('vient de se connecter'), image: robot.image_perso }), 8000);
    }
  };
  const offrir = (k: string) => {
    setFenetreCadeaux(false);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void envoyerVraiment(`:${k}:`, 'texte', { cadeau: k });
  };

  /* ---------------------------------------------------------------- photos, PDF, vocal */
  const [envoiMedia, setEnvoiMedia] = useState(false);
  const media = async (f: () => Promise<void>) => {
    setEnvoiMedia(true); setErreur('');
    try { await f(); void jouer('envoi'); void charger(); } catch (e) { setErreur(api.raisonErreur(e)); } finally { setEnvoiMedia(false); }
  };
  const choisirPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setErreur('Autorise l’accès à tes photos dans les réglages.'); return; }
    // 16 novembre 2026 (maquette v9, écran 15) : plusieurs photos d'un coup forment un diaporama
    // 20 novembre 2026 (Houari) : le choix des photos était trop lent. Avec quality 0.35, iOS
    // recompressait chaque photo en pleine résolution avant de rendre la main. Maintenant le
    // fichier est repris tel quel, et la réduction à 1600 px se fait à l'envoi (lib/messenger/medias.ts).
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current, allowsEditing: false, exif: false, allowsMultipleSelection: true, selectionLimit: 10, orderedSelection: true });
    if (r.canceled || !r.assets?.length) return;
    const assets = r.assets.slice(0, 10);
    const plusieurs = assets.length > 1;
    dialogue('Avant d’envoyer', plusieurs ? `${assets.length} photos en diaporama. Pas de patient, pas de dossier, pas d’écran de soins dessus.` : 'Pas de patient, pas de dossier, pas d’écran de soins sur la photo.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Envoyer', onPress: () => void media(async () => {
        const idAlbum = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        for (let n = 0; n < assets.length; n++) {
          const a = assets[n]!;
          await envoyerMedia(id, 'photo', a.uri, a.mimeType ?? 'image/jpeg', a.fileName ?? 'photo.jpg', { l: a.width, h: a.height, ...(plusieurs ? { album: { id: idAlbum, n, total: assets.length } } : {}) });
        }
      }) },
    ], 'shield-checkmark-outline');
  };
  const choisirPdf = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0];
    dialogue('Avant d’envoyer', 'Aucune donnée de patient dans ce fichier ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Envoyer', onPress: () => void media(() => envoyerMedia(id, 'fichier', a.uri, 'application/pdf', a.name ?? 'fichier.pdf')) },
    ], 'shield-checkmark-outline');
  };
  const menuFichiers = () => {
    dialogue('Envoyer', 'Une photo ou un PDF, sans patient dessus.', [
      { text: aTraduire('Une photo'), onPress: () => void choisirPhoto() },
      { text: aTraduire('Un PDF'), onPress: () => void choisirPdf() },
      ...(conv?.type === 'groupe' ? [{ text: aTraduire('Voir l’espace du groupe'), onPress: () => router.push({ pathname: '/messenger/espace/[id]', params: { id, onglet: 'fichiers' } }) }] : []),
      { text: 'Annuler', style: 'cancel' as const },
    ], 'attach-outline');
  };
  const vocal = useEnregistreur(
    (uri, sec) => void media(() => envoyerMedia(id, 'vocal', uri, 'audio/mp4', `vocal_${Date.now()}.m4a`, { duree: sec })),
    (t) => setErreur(t),
  );

  /* ---------------------------------------------------------------- les clins d'œil */
  const zoom = useSharedValue(0);
  // 14 novembre 2026 : chaque clin d'œil a son mouvement (danse, saut, battement, secousse...)
  const mx = useSharedValue(0);
  const my = useSharedValue(0);
  const mr = useSharedValue(0);
  const ms = useSharedValue(1);
  const clinStyle = useAnimatedStyle(() => ({
    opacity: zoom.value > 0 ? 1 : 0,
    transform: [{ translateX: mx.value }, { translateY: my.value }, { rotate: `${mr.value}deg` }, { scale: zoom.value * ms.value }],
  }));
  const jouerClin = useCallback((k: string) => {
    setClinActif(k);
    setClinTour((x) => x + 1);
    if (k === 'grosfatigue') void jouer('grosfatigue');
    // toc toc : le bruit tombe pile quand le poing touche la vitre (pose B à 0,45 s puis 1,35 s)
    if (k === 'toctoc') { setTimeout(() => void jouer('toctoc'), 420); setTimeout(() => void jouer('toctoc'), 1320); }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // 15 novembre 2026 (Houari) : le clin d'œil avec une bulle reste plus longtemps, le temps de lire
    const d = VIDEOS_CLINS[k] && ExpoVideo ? 7000 : BULLES_CLINS[k] ? 7000 : 3000;
    zoom.value = 0;
    // 21 novembre 2026 (Houari) : le clin d'œil s'ouvre en douceur, sans rebond
    zoom.value = withSequence(withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) }), withDelay(d - 600, withTiming(0, { duration: 250 })));
    mx.value = 0; my.value = 0; mr.value = 0; ms.value = 1;
    const fois = (n: number, ...pas: number[]) => Array.from({ length: n }).flatMap(() => pas);
    // 15 novembre 2026 (Houari) : chaque mouvement ne se joue qu'une fois, plus de clignotement
    switch (MOUVEMENTS[k]) {
      case 'danse':
        mr.value = withSequence(...fois(2, 12, -12).map((v) => withTiming(v, { duration: 180 })), withTiming(0, { duration: 150 }));
        my.value = withSequence(...fois(2, -18, 0).map((v) => withTiming(v, { duration: 180 })));
        break;
      case 'saut':
        my.value = withSequence(...fois(1, -60, 0).map((v, i) => withTiming(v, { duration: i % 2 ? 260 : 220 })));
        ms.value = withSequence(...fois(1, 1.06, 0.96).map((v) => withTiming(v, { duration: 240 })), withTiming(1, { duration: 150 }));
        break;
      case 'balancier':
        mr.value = withSequence(...fois(1, 14, -6).map((v) => withTiming(v, { duration: 230 })), withTiming(0, { duration: 150 }));
        break;
      case 'battement':
        ms.value = withSequence(...fois(1, 1.12, 0.95).map((v) => withTiming(v, { duration: 220 })), withTiming(1, { duration: 150 }));
        break;
      case 'secousse':
        mx.value = withSequence(...fois(3, 10, -10).map((v) => withTiming(v, { duration: 60 })), withTiming(0, { duration: 60 }), withDelay(400, withSequence(...fois(2, 8, -8).map((v) => withTiming(v, { duration: 60 })), withTiming(0, { duration: 60 }))));
        mr.value = withSequence(...fois(3, 3, -3).map((v) => withTiming(v, { duration: 60 })), withTiming(0, { duration: 60 }));
        break;
      case 'vibration':
        mx.value = withSequence(...fois(6, 5, -5).map((v) => withTiming(v, { duration: 35 })), withTiming(0, { duration: 40 }));
        my.value = withSequence(...fois(4, -4, 4).map((v) => withTiming(v, { duration: 50 })), withTiming(0, { duration: 40 }));
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      default:
        break;
    }
    setTimeout(() => setClinActif(null), d);
  }, [zoom, mx, my, mr, ms]);
  const changerMaPhoto = async (camera: boolean) => {
    try {
      const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { dialogue(camera ? 'Caméra' : 'Photos', camera ? 'Autorise la caméra pour prendre ta photo.' : 'Autorise l’accès à tes photos.'); return; }
      const r = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, exif: false, cameraType: ImagePicker.CameraType.front })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, exif: false });
      if (r.canceled || !r.assets?.[0] || !m.moi) return;
      const url = await envoyerPhotoProfil(r.assets[0].uri, 'image/jpeg');
      m.setMoi({ ...m.moi, image_perso: url });
      await api.majProfil({ image_perso: url });
    } catch (e) {
      dialogue('Oups', api.raisonErreur(e));
    }
  };
  const menuWebcam = (qui: 'moi' | 'autre') => {
    if (qui === 'moi') {
      dialogue('Mon image', undefined, [
        { text: aTraduire('Prendre une photo'), onPress: () => { void changerMaPhoto(true); } },
        { text: aTraduire('Choisir dans mes photos'), onPress: () => { void changerMaPhoto(false); } },
        { text: aTraduire('Voir mon image en grand'), onPress: () => setImageGrande('moi') },
        { text: aTraduire('Changer mon image ou ma scène'), onPress: () => router.push('/messenger/profil') },
        { text: 'Annuler', style: 'cancel' },
      ], 'videocam-outline');
      return;
    }
    // 21 novembre 2026 (Houari) : toucher la webcam permet d'appeler, en voix ou en vidéo
    const autreId = conv?.autre?.id;
    const peutAppeler = Appels.appelsPossibles && !!autreId && autreId !== ROBOT_ID;
    dialogue(conv?.autre?.pseudo ?? 'Mon contact', undefined, [
      ...(peutAppeler ? [
        { text: aTraduire('Appel vidéo'), onPress: () => { void Appels.appeler(id, autreId!, true).catch((e) => dialogue('Appel vidéo', (e as Error).message === 'deja_en_appel' ? 'Tu es déjà en appel.' : api.raisonErreur(e))); } },
        { text: 'Appel', onPress: () => { void Appels.appeler(id, autreId!).catch((e) => dialogue('Appel', (e as Error).message === 'deja_en_appel' ? 'Tu es déjà en appel.' : api.raisonErreur(e))); } },
      ] : []),
      { text: aTraduire('Voir son image en grand'), onPress: () => setImageGrande('autre') },
      { text: aTraduire('Voir son profil'), onPress: () => router.push(`/messenger/infos/${id}`) },
      { text: aTraduire('Lui envoyer un wizz'), onPress: () => { void wizz(); } },
      { text: 'Annuler', style: 'cancel' },
    ], 'videocam-outline');
  };

  const envoyerClin = (k: string) => { jouerClin(k); void envoyerVraiment(`:clin${k}:`); };
  useEffect(() => {
    const ids = liste.filter((x) => clinDe(x.corps)).map((x) => x.id);
    if (clinsVus.current === null) { if (liste.length > 0) clinsVus.current = new Set(ids); return; }
    const neuf = liste.find((x) => !clinsVus.current!.has(x.id) && x.auteur !== moi.id && clinDe(x.corps));
    ids.forEach((x) => clinsVus.current!.add(x));
    if (neuf) jouerClin(clinDe(neuf.corps)!);
  }, [liste, moi.id, jouerClin]);

  const wizz = async () => {
    if (conv?.autre?.statut === 'au_dechoc' || autreStatut === 'au_dechoc') { setErreur('Wizz refusé : cette personne est au déchoc.'); return; }
    secoue();
    void jouer('wizz');
    await envoyerVraiment('', 'wizz');
  };

  /* ---------------------------------------------------------------- mentions @pseudo (18 novembre 2026) */
  // 8 décembre 2026 (sécurité du Chat) : un admin du groupe peut supprimer le message d'un autre membre
  const moiAdmin = conv?.type === 'groupe' && !!conv.membres?.some((x) => x.membre === moi.id && x.role === 'admin');
  const idsMembres = (conv?.membres ?? []).map((x) => x.membre).join(',');
  useEffect(() => {
    if (conv?.type !== 'groupe' || !idsMembres) return;
    void api.profils(idsMembres.split(',')).then((ps) => setAuteurs((a) => { const n = { ...a }; ps.forEach((p) => { n[p.id] = p; }); return n; })).catch(() => undefined);
  }, [conv?.type, idsMembres]);
  const membresGroupe = useMemo(() => (conv?.type === 'groupe' ? (conv.membres ?? []).map((x) => auteurs[x.membre]).filter((p): p is Profil => !!p && p.id !== moi.id) : []), [conv?.type, conv?.membres, auteurs, moi.id]);
  const mentionTapee = /(^|\s)@([^\s@]*)$/.exec(texte)?.[2]?.toLowerCase();
  const suggestionsMention = mentionTapee === undefined ? [] : membresGroupe.filter((p) => p.pseudo.toLowerCase().startsWith(mentionTapee)).slice(0, 5);
  const choisirMention = (p: Profil) => setTexte((t) => t.replace(/@([^\s@]*)$/, `@${p.pseudo} `));
  /** Les membres mentionnés dans un texte : ils seront prévenus même si le groupe est en sourdine */
  const mentionsDans = (t: string) => membresGroupe.filter((p) => {
    const i = t.indexOf(`@${p.pseudo}`);
    if (i < 0) return false;
    const apres = t.charAt(i + p.pseudo.length + 1);
    return !apres || /[\s.,;:!?)]/.test(apres);
  }).map((p) => p.id);

  // 18 novembre 2026 (Houari) : brouillon gardé quand on quitte la conversation, et étoiles des favoris
  const brouillonCharge = useRef(false);
  useEffect(() => {
    brouillonCharge.current = false;
    void lireBrouillon(id).then((b) => { if (b) setTexte((t) => t || b); brouillonCharge.current = true; });
  }, [id]);
  useEffect(() => {
    if (!brouillonCharge.current || modifA) return;
    const h = setTimeout(() => { void garderBrouillon(id, texte); }, 400);
    return () => clearTimeout(h);
  }, [id, texte, modifA]);
  const [favoris, setFavoris] = useState<Set<string>>(new Set());
  useEffect(() => { void lireFavoris().then((l) => setFavoris(new Set(l.map((f) => f.id)))); }, []);

  /* 18 novembre 2026 (Houari) : programmer un message pour plus tard */
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const chargerProgrammes = useCallback(() => { void programmesDe(id).then(setProgrammes).catch(() => undefined); }, [id]);
  useEffect(() => { chargerProgrammes(); const h = setInterval(chargerProgrammes, 60000); return () => clearInterval(h); }, [chargerProgrammes]);
  const heureCourte = (d: string | Date) => new Date(d).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const menuPlusTard = () => {
    const t = convertirRaccourcis(texte.trim());
    if (!t) { setErreur('Écris d’abord ton message, puis touche Plus tard.'); return; }
    if (chercherInfoPatient(t)) { setErreur('Pas d’information patient dans un message.'); return; }
    const a = (jours: number, h: number) => { const d = new Date(); d.setDate(d.getDate() + jours); d.setHours(h, 0, 0, 0); return d; };
    const ceSoir = new Date().getHours() < 19 ? a(0, 20) : a(1, 20);
    const choix: [string, Date][] = [
      [tg('Dans 1 heure'), new Date(Date.now() + 3600 * 1000)],
      [tg('À {0}', heureCourte(ceSoir)), ceSoir],
      [tg('À {0}', heureCourte(a(1, 7))), a(1, 7)],
      [tg('À {0}', heureCourte(a(1, 19))), a(1, 19)],
    ];
    dialogue('Envoyer plus tard', '', [
      ...choix.map(([txt, quand]) => ({ text: txt, onPress: () => {
        void programmer(id, t, stylePerso(), quand).then((local) => {
          setTexte('');
          chargerProgrammes();
          dialogue('Message programmé', local ? 'Conversation chiffrée : il partira à l’heure si YOROI est ouverte, sinon dès que tu l’ouvres.' : 'Il partira tout seul à l’heure choisie.', undefined, 'alarm-outline');
        }, (e) => setErreur((e as Error).message?.includes('trop_de_programmes') ? 'Déjà 50 messages programmés.' : api.raisonErreur(e)));
      } })),
      { text: 'Annuler', style: 'cancel' as const },
    ], 'alarm-outline');
  };
  const menuProgrammes = () => dialogue(tg('{0} message(s) programmé(s)', programmes.length), 'Touche un message pour l’annuler.', [
    ...programmes.slice(0, 6).map((p) => ({
      text: `${heureCourte(p.envoyer_le)} · ${p.corps.slice(0, 30)}`,
      onPress: () => void annulerProgramme(p).then(chargerProgrammes, (e) => setErreur(api.raisonErreur(e))),
    })),
    { text: 'Fermer', style: 'cancel' as const },
  ], 'alarm-outline');

  /* 18 novembre 2026 (Houari) : appel de groupe en cours dans ce groupe ? */
  const [appelGroupe, setAppelGroupe] = useState<string | null>(null);
  useEffect(() => {
    if (conv?.type !== 'groupe' || !Appels.appelsPossibles) return;
    const voir = () => { void AppelsGroupe.appelActif(id).then(setAppelGroupe).catch(() => undefined); };
    voir();
    const h = setInterval(voir, 15000);
    return () => clearInterval(h);
  }, [id, conv?.type]);
  const lancerAppelGroupe = () => {
    void AppelsGroupe.lancer(id, conv?.titre ?? '').catch((e) => dialogue('Appel de groupe', (e as Error).message === 'deja_en_appel' ? 'Tu es déjà en appel.' : api.raisonErreur(e)));
  };
  const rejoindreAppelGroupe = () => {
    if (!appelGroupe) return;
    void AppelsGroupe.rejoindre(appelGroupe, id, conv?.titre ?? '').catch((e) => dialogue('Appel de groupe', api.raisonErreur(e)));
  };

  /** Transférer un message dans une autre conversation (texte, fiche, clin d'œil, cadeau) */
  const transferer = (mm: Message) => {
    const cibles = m.convs.filter((c) => c.id !== id).slice(0, 8);
    if (!cibles.length) { setErreur('Pas d’autre conversation où le transférer.'); return; }
    dialogue('Transférer à…', '', [
      ...cibles.map((c) => ({
        text: c.type === 'groupe' ? c.titre ?? 'Groupe' : c.autre?.pseudo ?? '?',
        onPress: () => {
          const { mentions: _m, ...donnees } = mm.donnees ?? {};
          void api.envoyer(c.id, mm.type, mm.corps, { ...donnees, transfere: true })
            .then(() => dialogue('Transféré', '', undefined, 'arrow-redo-outline'), (e) => setErreur(api.raisonErreur(e)));
        },
      })),
      { text: 'Annuler', style: 'cancel' as const },
    ], 'arrow-redo-outline');
  };

  const onTexte = (t: string) => {
    setTexte(t);
    noterActivite();
    const maintenant = Date.now();
    if (maintenant - dernierEcrit.current > 2500 && canal.current) {
      dernierEcrit.current = maintenant;
      void canal.current.send({ type: 'broadcast', event: 'ecrit', payload: { id: moi.id, pseudo: moi.pseudo } });
    }
  };

  /* ---------------------------------------------------------------- rendu d'un message */
  const reponsesDispo = useMemo(() => {
    // 14 novembre 2026 : seule la dernière réponse de chacun compte (Dispo puis Pas dispo = Pas dispo)
    const derniere: Record<string, Record<string, { oui: boolean; le: string }>> = {};
    liste.filter((x) => x.type === 'reponse_dispo').forEach((x) => {
      const pour = String(x.donnees?.pour ?? '');
      const qui = x.auteur ?? '';
      if (!derniere[pour]) derniere[pour] = {};
      const avant = derniere[pour][qui];
      if (!avant || avant.le <= x.cree_le) derniere[pour][qui] = { oui: !!x.donnees?.oui, le: x.cree_le };
    });
    const res: Record<string, { oui: string[]; non: string[] }> = {};
    Object.entries(derniere).forEach(([pour, parQui]) => {
      res[pour] = { oui: [], non: [] };
      Object.entries(parQui).forEach(([qui, r]) => {
        const nom = auteurs[qui]?.pseudo ?? '';
        (r.oui ? res[pour].oui : res[pour].non).push(nom);
      });
    });
    return res;
  }, [liste, auteurs]);

  const epingles = liste.filter((x) => x.epingle);
  const visibles = useMemo(() => {
    const vues = new Set<string>();
    return liste.filter((x) => {
      if (x.type === 'reponse_dispo') return false;
      if (x.type === 'jeu') {
        const p = String(x.donnees?.partie ?? '');
        if (vues.has(p)) return false;
        vues.add(p);
      }
      return true;
    });
  }, [liste]);
  const parId = useMemo(() => Object.fromEntries(liste.map((x) => [x.id, x])), [liste]);
  // 14 novembre 2026 : les plannings reçus sont gardés sur le téléphone, pour le calendrier
  useEffect(() => {
    for (const x of liste) {
      if (x.type !== 'fiche' || x.auteur === moi.id || typeof x.donnees?.planning !== 'string') continue;
      const p = auteurs[x.auteur ?? ''];
      if (p) void garderPlanningAmi(p.id, p.pseudo, String(x.donnees.planning), x.cree_le, p.image_perso);
    }
  }, [liste, auteurs, moi.id]);

  const donnees = useMemo(() => {
    const q = (recherche ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const l = q ? visibles.filter((x) => (x.corps ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)) : visibles;
    return [...l].reverse();
  }, [visibles, recherche]);

  const couleurDe = (auteur: string | null) => {
    if (auteur === moi.id) return M.moiTexte;
    const palette = ['#B5172A', '#1E7D3A', '#893A54', '#B4570E', '#0E6E86'];
    let h = 0; for (const ch of auteur ?? '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return palette[h % palette.length];
  };

  // 16 novembre 2026 : fiches refusées (gardé sur ce téléphone) et plannings enregistrés à la main
  const [refusees, setRefusees] = useState<Set<string>>(new Set());
  const [planningsGardes, setPlanningsGardes] = useState<Set<string>>(new Set());
  useEffect(() => {
    AsyncStorage.getItem(CLE_FICHES_REFUSEES).then((v) => { if (v) setRefusees(new Set(JSON.parse(v) as string[])); }).catch(() => {});
  }, []);
  const refuserFiche = (idMessage: string) => {
    setRefusees((s) => {
      const n = new Set(s); n.add(idMessage);
      AsyncStorage.setItem(CLE_FICHES_REFUSEES, JSON.stringify([...n].slice(-300))).catch(() => {});
      return n;
    });
  };
  const enregistrerPlanning = async (x: Message) => {
    const p = auteurs[x.auteur ?? ''];
    if (!p || typeof x.donnees?.planning !== 'string') return;
    const ok = await garderPlanningAmi(p.id, p.pseudo, String(x.donnees.planning), x.cree_le, p.image_perso);
    if (ok) setPlanningsGardes((s) => new Set(s).add(x.id));
  };

  const rendu = ({ item, index }: { item: Message; index: number }) => {
    const deMoi = item.auteur === moi.id;
    const auteur = auteurs[item.auteur ?? ''];
    const avant = donnees[index + 1]; // liste inversée : le message d'avant est juste après
    const memeAuteur = avant && avant.auteur === item.auteur && avant.type === 'texte';
    const reacs = reactions.filter((x) => x.message_id === item.id);
    const qui = deMoi ? moi.pseudo : auteur?.pseudo ?? '';

    if (item.type === 'systeme') {
      const t = item.corps === 'arrivee' ? `${auteur?.pseudo ?? 'Quelqu’un'} a rejoint le groupe` : item.corps === 'groupe_cree' ? 'Groupe créé' : item.corps;
      return <AppText style={st.systeme}>{t}</AppText>;
    }
    if (item.type === 'wizz') {
      // 21 novembre 2026 (Houari) : le wizz en petite pastille au centre, plus de traits
      return (
        <View style={st.wizzPastille}>
          <Ionicons name="flash" size={15} color="#E8935A" />
          <AppText noTranslate style={st.wizzPastilleTxt}>{deMoi ? tOutsideReact('Tu viens d’envoyer un wizz !') : tg('{0} t’a envoyé un wizz !', auteur?.pseudo ?? '')}</AppText>
        </View>
      );
    }
    if (item.type === 'dispo' || item.type === 'alerte_materiel') {
      const dispo = item.type === 'dispo';
      const rep = reponsesDispo[item.id] ?? { oui: [], non: [] };
      return (
        <View style={{ marginTop: 6 }}>
          <AppText noTranslate style={st.dit}>{tg('{0} dit :', qui)}</AppText>
          <PressableDoux onLongPress={() => setMenu(item)} style={[st.fiche, !dispo && { borderColor: '#F5B3B3', backgroundColor: '#FFF5F5' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Sticker nom={dispo ? 'calendrier' : 'alerte'} taille={30} />
              <AppText noTranslate style={st.ficheTitre}>{dispo ? tg('Dispo ce soir ? · {0}', item.corps) : `Alerte · ${item.corps}`}</AppText>
            </View>
            {dispo ? (
              <>
                <AppText noTranslate style={st.ficheLigne}>✅ {tg('Dispo ({0})', rep.oui.length)}{rep.oui.length ? ` : ${rep.oui.join(', ')}` : ''}</AppText>
                <AppText noTranslate style={st.ficheLigne}>❌ {tg('Pas dispo ({0})', rep.non.length)}{rep.non.length ? ` : ${rep.non.join(', ')}` : ''}</AppText>
                <View style={{ flexDirection: 'row', gap: 14, marginTop: 6 }}>
                  <PressableDoux onPress={() => envoyerVraiment('', 'reponse_dispo', { pour: item.id, oui: true })} hitSlop={6}><AppText style={st.lien}>Je suis dispo</AppText></PressableDoux>
                  <PressableDoux onPress={() => envoyerVraiment('', 'reponse_dispo', { pour: item.id, oui: false })} hitSlop={6}><AppText style={st.lien}>Pas dispo</AppText></PressableDoux>
                </View>
              </>
            ) : null}
          </PressableDoux>
        </View>
      );
    }

    // 16 novembre 2026 : une fiche de YOROI envoyée par un collègue (médicament, dilution, protocole...)
    const partage = item.type === 'fiche' ? lirePartage(item.donnees) : null;
    if (partage) {
      // 16 novembre 2026 (maquette v9, écran 3) : « Sarah souhaite t'envoyer : » avec Accepter ou Refuser, comme à l'époque
      const refusee = refusees.has(item.id);
      return (
        <View style={{ marginTop: 6 }}>
          <AppText noTranslate style={st.dit}>{deMoi ? tOutsideReact('Tu as envoyé :') : tg("{0} souhaite t'envoyer :", qui)}</AppText>
          <View style={[st.planCarte, { opacity: refusee ? 0.55 : 1 }]} accessibilityLabel={`${NOM_GENRE[partage.genre]} : ${partage.titre}`}>
            <Sticker nom={STICKER_GENRE[partage.genre]} taille={40} />
            <View style={{ flex: 1 }}>
              <AppText noTranslate style={st.planTitre} numberOfLines={2}>{`${partage.titre} · ${NOM_GENRE[partage.genre].toLowerCase()}`}</AppText>
              {partage.sous ? <AppText noTranslate style={st.ficheSous} numberOfLines={2}>{partage.sous}</AppText> : null}
              {refusee ? (
                <AppText style={st.ficheRappel}>Tu as refusé cette fiche.</AppText>
              ) : (
                <View style={{ flexDirection: 'row', gap: 18, marginTop: 4 }}>
                  <PressableDoux onPress={() => router.push(partage.lien as never)} hitSlop={6} accessibilityRole="button">
                    <AppText style={st.lien}>{deMoi ? 'Ouvrir' : 'Accepter'}</AppText>
                  </PressableDoux>
                  {deMoi ? null : (
                    <PressableDoux onPress={() => refuserFiche(item.id)} hitSlop={6} accessibilityRole="button">
                      <AppText style={st.lien}>Refuser</AppText>
                    </PressableDoux>
                  )}
                </View>
              )}
              <AppText style={st.ficheRappel}>À vérifier selon le protocole de ton service.</AppText>
            </View>
          </View>
        </View>
      );
    }

    // 14 novembre 2026 : une garde proposée en échange
    if (item.type === 'fiche' && item.donnees?.echange && typeof item.donnees.echange === 'object') {
      const e = item.donnees.echange as { jour?: string; horaire?: string };
      const quand = `${e.jour ?? ''}${e.horaire ? ` (${e.horaire})` : ''}`;
      return (
        <View style={st.planCarte}>
          <Ionicons name="swap-horizontal" size={22} color="#4E8A63" />
          <View style={{ flex: 1 }}>
            <AppText noTranslate style={st.planTitre}>{deMoi ? tg('Tu proposes ta garde du {0}.', tOutsideReact(quand)) : tg("{0} cherche quelqu'un pour sa garde du {1}.", qui, tOutsideReact(quand))}</AppText>
            {deMoi ? null : (
              <PressableDoux onPress={() => void envoyerVraiment(`Je peux prendre ta garde du ${e.jour ?? ''} !`)} hitSlop={6} accessibilityRole="button">
                <AppText style={st.lien}>Je peux la prendre</AppText>
              </PressableDoux>
            )}
          </View>
        </View>
      );
    }
    // 14 novembre 2026 : un planning partagé, à comparer avec le sien
    if (item.type === 'fiche' && typeof item.donnees?.planning === 'string') {
      const moisTxt = typeof item.donnees?.mois === 'string' && item.donnees.mois ? ` de ${item.donnees.mois}` : '';
      // 16 novembre 2026 (maquette v9) : « Karim souhaite t'envoyer : Planning », Ouvrir ou Enregistrer
      const enregistre = planningsGardes.has(item.id);
      return (
        <View style={{ marginTop: 6 }}>
          <AppText noTranslate style={st.dit}>{deMoi ? tOutsideReact('Tu as envoyé :') : tg("{0} souhaite t'envoyer :", qui)}</AppText>
          <View style={st.planCarte}>
            <Sticker nom="calendrier" taille={40} />
            <View style={{ flex: 1 }}>
              <AppText noTranslate style={st.planTitre}>{`Planning${moisTxt}`}</AppText>
              {deMoi ? null : (
                <View style={{ flexDirection: 'row', gap: 18, marginTop: 4 }}>
                  <PressableDoux onPress={() => undefined /* Yoroi Chat : la comparaison de plannings reste dans INRO */} hitSlop={6} accessibilityRole="button">
                    <AppText style={st.lien}>Ouvrir</AppText>
                  </PressableDoux>
                  <PressableDoux onPress={() => void enregistrerPlanning(item)} hitSlop={6} accessibilityRole="button" disabled={enregistre}>
                    <AppText style={enregistre ? st.ficheRappel : st.lien}>{enregistre ? 'Enregistré dans tes plannings' : 'Enregistrer'}</AppText>
                  </PressableDoux>
                </View>
              )}
            </View>
          </View>
        </View>
      );
    }
    if (item.type === 'jeu') {
      return (
        <PressableDoux onPress={() => router.push({ pathname: '/messenger/jeux/[id]', params: { id, jeu: String(item.donnees?.jeu ?? '') } } as never)} style={st.jeuLigne}>
          <Image source={EMOS.coeur} style={{ width: 22, height: 22 }} />
          <AppText noTranslate style={st.ev}>{(() => {
            // 15 novembre 2026 : le nom de chaque jeu dans l'invitation
            const NOMS_JEUX: Record<string, string> = { quiz: 'un quiz à deux', morpion: 'un morpion', rapide: 'Le plus rapide', aligne4: 'Aligne 4', navale: 'une bataille navale', mines: 'une chasse aux mines', quisuisje: 'Qui suis-je ?', calcul: 'un calcul de dose' };
            const nom = NOMS_JEUX[String(item.donnees?.jeu ?? 'morpion')] ?? aTraduire('un jeu');
            return deMoi ? `Tu as lancé ${nom}.` : `${qui} t'invite à jouer : ${nom}.`;
          })()}</AppText>
          <AppText style={st.lien}>Jouer</AppText>
        </PressableDoux>
      );
    }
    if (item.type === 'photo' || item.type === 'fichier' || item.type === 'vocal') {
      const md = lireMedia(item.donnees);
      // 16 novembre 2026 : un diaporama s'affiche une seule fois, sur sa première photo
      if (item.type === 'photo' && md?.album) {
        const photosAlbum = liste
          .map((x) => (x.type === 'photo' ? lireMedia(x.donnees) : null))
          .filter((x): x is NonNullable<typeof x> => !!x && x.album?.id === md.album?.id)
          .sort((a, b) => (a.album?.n ?? 0) - (b.album?.n ?? 0));
        if (photosAlbum[0]?.chemin !== md.chemin) return null;
        return (
          <PressableDoux onLongPress={() => setMenu(item)} style={{ marginTop: 6, alignSelf: H.bulles && deMoi ? 'flex-end' : 'flex-start', alignItems: H.bulles && deMoi ? 'flex-end' : 'flex-start' }}>
            <AppText noTranslate style={H.bulles ? st.dit2026 : st.dit}>{H.bulles ? (deMoi ? tOutsideReact('Toi') : qui) : tg('{0} dit :', qui)}</AppText>
            <View style={!H.bulles ? { marginLeft: 14 } : undefined}>
              <DiaporamaVue photos={photosAlbum} />
            </View>
          </PressableDoux>
        );
      }
      return (
        <PressableDoux onLongPress={() => setMenu(item)} style={{ marginTop: 6, alignSelf: H.bulles && deMoi ? 'flex-end' : 'flex-start', alignItems: H.bulles && deMoi ? 'flex-end' : 'flex-start' }}>
          <AppText noTranslate style={H.bulles ? st.dit2026 : st.dit}>{H.bulles ? (deMoi ? tOutsideReact('Toi') : qui) : tg('{0} dit :', qui)}</AppText>
          <View style={!H.bulles ? { marginLeft: 14 } : undefined}>
            {md ? (item.type === 'photo' ? <PhotoVue media={md} /> : item.type === 'vocal' ? <VocalVue media={md} /> : <FichierVue media={md} />) : null}
          </View>
        </PressableDoux>
      );
    }
    if (item.type === 'dessin') {
      const d = lireDessin(item.donnees);
      return (
        <PressableDoux onLongPress={() => setMenu(item)} style={{ marginTop: 6, alignSelf: H.bulles && deMoi ? 'flex-end' : 'flex-start' }}>
          <AppText noTranslate style={H.bulles ? st.dit2026 : st.dit}>{H.bulles ? (deMoi ? tOutsideReact('Toi') : qui) : tg('{0} dit :', qui)}</AppText>
          {d ? <View style={[st.dessinCadre, !H.bulles && { marginLeft: 14 }]}><DessinVue d={d} largeur={220} /></View> : null}
        </PressableDoux>
      );
    }

    const cite = item.repond_a ? parId[item.repond_a] : undefined;
    const clin = clinDe(item.corps);
    const votes = reacs.filter((x) => x.emoji.startsWith(api.VOTE));
    const emojis = reacs.filter((x) => !x.emoji.startsWith(api.VOTE));
    const metas = item.epingle || emojis.length ? (
      <View style={[st.meta, H.bulles && deMoi && { alignSelf: 'flex-end' }]}>
        {item.epingle ? <Ionicons name="pin" size={12} color="#E04646" /> : null}
        {emojis.length ? <AppText noTranslate style={st.reacs}>{Array.from(new Set(emojis.map((x) => x.emoji))).join(' ')}</AppText> : null}
      </View>
    ) : null;

    // 18 novembre 2026 (Houari) : sondage, un vote par personne, on peut changer d'avis
    const sondage = item.donnees?.sondage as { question?: string; options?: string[] } | undefined;
    if (sondage && Array.isArray(sondage.options)) {
      const total = votes.length;
      const monVote = votes.find((x) => x.membre === moi.id)?.emoji;
      return (
        <PressableDoux onLongPress={() => { void Haptics.selectionAsync(); setMenu(item); }} delayLongPress={300} style={[st.sondage, { alignSelf: H.bulles ? (deMoi ? 'flex-end' : 'flex-start') : 'stretch' }]}>
          <AppText noTranslate style={st.dit2026}>{deMoi ? 'Toi' : qui}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="stats-chart" size={16} color={M.accent} />
            <AppText noTranslate style={st.sondageQ}>{sondage.question ?? ''}</AppText>
          </View>
          {sondage.options.map((o, i) => {
            const n = votes.filter((x) => x.emoji === `${api.VOTE}${i}`).length;
            const part = total ? n / total : 0;
            const mien = monVote === `${api.VOTE}${i}`;
            return (
              <PressableDoux key={i} onPress={() => void api.voter(item.id, i).then(() => charger(), (e) => setErreur(api.raisonErreur(e)))} style={[st.sondageOpt, mien && { borderColor: M.accent }]} accessibilityRole="button" accessibilityLabel={`Voter ${o}`}>
                <View style={[st.sondageBarre, { width: `${Math.round(part * 100)}%` }]} />
                <Ionicons name={mien ? 'radio-button-on' : 'radio-button-off'} size={16} color={M.accent} />
                <AppText noTranslate style={{ flex: 1, color: M.encre, fontWeight: mien ? '800' : '600' }}>{o}</AppText>
                <AppText noTranslate style={{ color: M.encre2, fontWeight: '700' }}>{n}</AppText>
              </PressableDoux>
            );
          })}
          <AppText style={st.sondageTotal}>{tg('{0} vote(s)', total)}</AppText>
          {metas}
        </PressableDoux>
      );
    }
    // 18 novembre 2026 (Houari) : aperçu du lien (titre et site), préparé par celui qui l'a envoyé
    const lien = item.donnees?.lien as { url?: string; titre?: string; site?: string } | undefined;
    const carteLien = lien?.url ? (
      <PressableDoux onPress={() => { const u = String(lien.url); if (/^https?:\/\//i.test(u)) void Linking.openURL(u); }} style={st.lienCarte} accessibilityRole="link">
        <AppText noTranslate style={st.lienSite} numberOfLines={1}>{lien.site ?? ''}</AppText>
        {lien.titre ? <AppText noTranslate style={st.lienTitre} numberOfLines={2}>{lien.titre}</AppText> : null}
      </PressableDoux>
    ) : null;

    const cadeau = typeof item.donnees?.cadeau === 'string' && EMOS[item.donnees.cadeau] ? item.donnees.cadeau : null;
    if (cadeau) {
      return (
        <PressableDoux onLongPress={() => { void Haptics.selectionAsync(); setMenu(item); }} delayLongPress={300} style={[st.cadeauCarte, { alignSelf: H.bulles ? (deMoi ? 'flex-end' : 'flex-start') : 'flex-start' }]}>
          <Image source={EMOS[cadeau]} style={{ width: 84, height: 84 }} resizeMode="contain" />
          <AppText noTranslate style={st.cadeauTxt}>{deMoi ? tOutsideReact('Tu as offert un cadeau') : tg("{0} t'offre un cadeau", qui)}</AppText>
          {metas}
        </PressableDoux>
      );
    }

    if (H.bulles) {
      return (
        <PressableDoux onLongPress={() => { void Haptics.selectionAsync(); setMenu(item); }} delayLongPress={300} style={{ alignSelf: deMoi ? 'flex-end' : 'flex-start', maxWidth: '84%', alignItems: deMoi ? 'flex-end' : 'flex-start' }}>
          {!memeAuteur ? <AppText noTranslate style={[st.dit2026]}>{deMoi ? 'Toi' : qui}</AppText> : <View style={{ height: 4 }} />}
          {clin ? (
            // 14 novembre 2026 : comme à l'époque, une ligne « X t'envoie un clin d'œil » avec la vignette et « Rejouer »
            <PressableDoux onPress={() => jouerClin(clin)} style={st.clinBulle} accessibilityRole="button">
              <Image source={CLINS_TOUS[clin]} style={{ width: 44, height: 44, borderRadius: 10 }} resizeMode="cover" />
              <View style={{ flexShrink: 1 }}>
                <AppText noTranslate style={st.clinBulleTxt}>{deMoi ? tOutsideReact('Tu envoies un clin d’œil') : tg('{0} t’envoie un clin d’œil', qui)}</AppText>
                <AppText noTranslate style={st.lien}>{`Rejouer « ${NOMS_CLINS[clin] ?? clin} »`}</AppText>
              </View>
            </PressableDoux>
          ) : deMoi ? (
            <LinearGradient colors={[M.bulleMoi1, M.bulleMoi2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.bulle, { borderBottomRightRadius: 6 }]}>
              {cite ? <Citation m={cite} auteur={auteurs[cite.auteur ?? '']?.pseudo} clair /> : null}
              <TexteAvecEmos texte={item.corps} couleur="#FFFFFF" taille={16} gras={!!item.donnees?.gras} famille={familleDe(item.donnees?.police)} />
              {carteLien}
            </LinearGradient>
          ) : (
            <View style={[st.bulle, { backgroundColor: '#FFFFFF', borderBottomLeftRadius: 6 }]}>
              {cite ? <Citation m={cite} auteur={auteurs[cite.auteur ?? '']?.pseudo} /> : null}
              <TexteAvecEmos texte={item.corps} couleur={typeof item.donnees?.couleur === 'string' ? item.donnees.couleur : couleurDe(item.auteur)} taille={16} gras={!!item.donnees?.gras} famille={familleDe(item.donnees?.police)} />
              {carteLien}
            </View>
          )}
          {metas}
        </PressableDoux>
      );
    }

    return (
      <PressableDoux onLongPress={() => { void Haptics.selectionAsync(); setMenu(item); }} delayLongPress={300} style={{ marginTop: memeAuteur ? 0 : 6 }}>
        {!memeAuteur ? <AppText noTranslate style={st.dit}>{tg('{0} dit :', qui)}</AppText> : null}
        <View style={st.txt}>
          {cite ? <Citation m={cite} auteur={auteurs[cite.auteur ?? '']?.pseudo} /> : null}
          {clin ? (
            <View style={st.clinLigne}>
              <Image source={CLINS_TOUS[clin]} style={{ width: 54, height: 54 }} resizeMode="contain" />
              <View style={{ flex: 1 }}>
                <AppText noTranslate style={st.ficheLigne}>{deMoi ? tOutsideReact('Tu envoies un clin d’œil.') : tg('{0} t’envoie un clin d’œil.', qui)}</AppText>
                <PressableDoux onPress={() => jouerClin(clin)} hitSlop={6} accessibilityRole="button"><AppText noTranslate style={st.lien}>{`Rejouer « ${NOMS_CLINS[clin] ?? clin} »`}</AppText></PressableDoux>
              </View>
            </View>
          ) : (
            <>
              <TexteAvecEmos texte={item.corps} couleur={typeof item.donnees?.couleur === 'string' ? item.donnees.couleur : couleurDe(item.auteur)} taille={17} gras={!!item.donnees?.gras} famille={familleDe(item.donnees?.police)} />
              {carteLien}
            </>
          )}
          {metas}
        </View>
      </PressableDoux>
    );
  };

  /* ---------------------------------------------------------------- vu */
  // 17 novembre 2026 (Houari) : « Vu » sous mon dernier message lu, comme sur les messageries d'aujourd'hui
  const vu = useMemo(() => {
    if (!lus.length) return null;
    const miens = donnees.filter((x) => x.auteur === moi.id && x.type !== 'systeme');
    for (const x of miens) {
      const lecteurs = lus.filter((l) => l.lu_jusqua >= x.cree_le);
      if (!lecteurs.length) continue;
      if (conv?.type !== 'groupe') {
        const h = new Date(lecteurs[0].lu_jusqua).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        return { id: x.id, texte: tg('Vu à {0}', h) };
      }
      const noms = lecteurs.map((l) => auteurs[l.membre]?.pseudo).filter(Boolean) as string[];
      const texte = noms.length === lecteurs.length && noms.length <= 3
        ? tg('Vu par {0}', noms.join(', '))
        : tg('Vu par {0} personnes', lecteurs.length);
      return { id: x.id, texte };
    }
    return null;
  }, [lus, donnees, conv?.type, auteurs, moi.id]);

  const renduAvecVu = (args: { item: Message; index: number }) => {
    const el0 = rendu(args);
    const mentions = [
      args.item.donnees?.transfere ? tg('Transféré') : '',
      args.item.modifie_le ? tg('Modifié') : '',
      favoris.has(args.item.id) ? '★' : '',
    ].filter(Boolean).join(' · ');
    const el = mentions ? (
      <View>
        {el0}
        <AppText noTranslate style={[st.vu, { color: M.pale, fontWeight: '600' }, args.item.auteur !== moi.id && { alignSelf: 'flex-start', marginLeft: 8 }]}>{mentions}</AppText>
      </View>
    ) : el0;
    if (args.item.enAttenteEnvoi) {
      return (
        <View>
          {el}
          <AppText style={st.vu}>Pas encore parti, il partira dès que le réseau revient.</AppText>
        </View>
      );
    }
    if (!vu || args.item.id !== vu.id) return el;
    return (
      <View>
        {el}
        <AppText noTranslate style={st.vu}>✓✓ {vu.texte}</AppText>
      </View>
    );
  };

  /* ---------------------------------------------------------------- écran */
  const groupe = conv?.type === 'groupe';
  const autre = conv?.autre;
  const dernierRecu = [...liste].reverse().find((x) => x.auteur && x.auteur !== moi.id);
  const etat = ecrit
    ? `${ecrit} est en train d'écrire…`
    : dernierRecu
        ? `Dernier message reçu le ${new Date(dernierRecu.cree_le).toLocaleDateString('fr-FR')} à ${new Date(dernierRecu.cree_le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`
        : 'Pas encore de message.';

  const outils: OutilDef[] = groupe ? [
    { label: 'Inviter', icone: 'person-add', couleur: '#4F86C9', onPress: () => router.push({ pathname: '/messenger/espace/[id]', params: { id, onglet: 'membres' } }) },
    { label: 'Fichiers', icone: 'folder', couleur: '#F2C14E', onPress: menuFichiers },
    // 18 novembre 2026 (Houari) : appel de groupe, gratuit, jusqu'à 6 personnes
    ...(Appels.appelsPossibles ? [{ label: 'Appel', icone: 'call' as const, couleur: '#3FB54A', onPress: lancerAppelGroupe }] : []),
    { label: 'Alerte', icone: 'warning', couleur: '#F0A020', onPress: () => { if (texte.trim()) { void envoyerVraiment(texte.trim(), 'alerte_materiel'); setTexte(''); } else setErreur('Écris d’abord ce qui manque, puis touche Alerte.'); } },
    { label: 'Partager', icone: 'document-text', couleur: '#E879A6', onPress: () => void choisirPdf() },
    { label: 'Planning', icone: 'calendar', couleur: '#6A8CFF', onPress: () => { void envoyerVraiment(texte.trim() || 'nuit', 'dispo'); setTexte(''); } },
    { label: 'Sondage', icone: 'stats-chart', couleur: '#3FA7A0', onPress: () => setNouveauSondage({ question: '', options: ['', ''] }) },
    { label: 'Plus tard', icone: 'alarm', couleur: '#68809F', onPress: menuPlusTard },
  ] : [
    { label: 'Inviter', icone: 'person-add', couleur: '#4F86C9', onPress: () => router.push({ pathname: '/messenger/groupe', params: { pour: id } }) },
    { label: 'Fichiers', icone: 'folder', couleur: '#F2C14E', onPress: menuFichiers },
    // 14 novembre 2026 : { label: 'Vidéo', icone: 'videocam', couleur: '#4F86C9', onPress: () => bientot('Vidéo') }, (caché tant que l'appel n'existe pas)
    // 18 novembre 2026 (Houari) : appel audio à deux, gratuit, de téléphone à téléphone
    ...(Appels.appelsPossibles && conv?.autre && conv.autre.id !== ROBOT_ID ? [{ label: 'Appel', icone: 'call' as const, couleur: '#3FB54A', onPress: () => {
      const autreId = conv?.autre?.id;
      if (!autreId) return;
      void Appels.appeler(id, autreId).catch((e) => dialogue('Appel', (e as Error).message === 'deja_en_appel' ? 'Tu es déjà en appel.' : api.raisonErreur(e)));
    } }] : []),
    // 18 novembre 2026 (Houari) : appel vidéo à deux, gratuit lui aussi
    ...(Appels.appelsPossibles && conv?.autre && conv.autre.id !== ROBOT_ID ? [{ label: aTraduire('Vidéo'), icone: 'videocam' as const, couleur: '#4F86C9', onPress: () => {
      const autreId = conv?.autre?.id;
      if (!autreId) return;
      void Appels.appeler(id, autreId, true).catch((e) => dialogue('Appel vidéo', (e as Error).message === 'deja_en_appel' ? 'Tu es déjà en appel.' : api.raisonErreur(e)));
    } }] : []),
    { label: aTraduire('Activités'), icone: 'grid', couleur: '#E8935A', onPress: () => router.push(`/messenger/activites/${id}` as never) },
    { label: 'Jeux', icone: 'game-controller', couleur: '#4F86C9', onPress: () => router.push(`/messenger/jeux/${id}`) },
    { label: 'Sondage', icone: 'stats-chart', couleur: '#3FA7A0', onPress: () => setNouveauSondage({ question: '', options: ['', ''] }) },
    { label: 'Plus tard', icone: 'alarm', couleur: '#68809F', onPress: menuPlusTard },
    // 15 novembre 2026 : comme la barre d'époque, Historique et Bloquer
    { label: 'Historique', icone: 'time', couleur: '#3FA7A0', onPress: () => setRecherche((r) => (r === null ? '' : null)) },
    { label: 'Bloquer', icone: 'ban', couleur: '#E04646', onPress: () => {
      const qui = conv?.autre;
      if (!qui) return;
      dialogue(`Bloquer ${qui.pseudo} ?`, 'Cette personne ne pourra plus t’écrire ni te voir en ligne. Tu peux la débloquer plus tard.', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Bloquer', style: 'destructive', onPress: async () => { try { await api.bloquer(qui.id); await m.rafraichir(); router.replace('/messenger'); } catch (e) { dialogue('Oups', api.raisonErreur(e)); } } },
      ]);
    } },
  ];

  // 14 novembre 2026 : l'écran Activités demande d'ouvrir une fenêtre d'ici
  const activiteRef = useRef<(q: QuoiActivite) => void>(() => undefined);
  activiteRef.current = (q) => {
    if (q === 'photo') void choisirPhoto();
    else if (q === 'pdf') void choisirPdf();
    else if (q === 'vocal') void vocal.basculer();
    else if (q === 'fonds') setFenetreFonds(true);
    else if (q === 'cadeaux') setFenetreCadeaux(true);
    else if (q === 'police') setFenetrePolice(true);
    else if (q === 'clins') setFenetreClins(true);
    else if (q === 'recherche') setRecherche('');
    else if (q === 'cafe') { void envoyerVraiment('On se fait une pause café ?'); envoyerClin('cafe'); }
  };
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(EVENEMENT_ACTIVITE, (e: { conv: string; quoi: QuoiActivite }) => { if (e.conv === id) activiteRef.current(e.quoi); });
    return () => sub.remove();
  }, [id]);

  const avecColonne = !groupe && colonne;
  const tailleImage = vaste ? (H.bulles ? 96 : 116) : H.bulles ? 66 : 80;
  const membresVus = groupe ? (conv?.membres ?? []).map((x) => auteurs[x.membre]).filter(Boolean) as Profil[] : [];
  const absents = membresVus.filter((p) => p.id !== moi.id && !enLigne(p, m.presence)).map((p) => p.pseudo);
  // au delà de 25 membres (une promo entière), le message serait toujours là : on ne l'affiche pas
  const horsLigneGroupe = absents.length === 0 || membresVus.length > 25 ? '' : absents.length === 1
    ? `${absents[0]} est hors ligne : il ou elle verra tes messages à son retour.`
    : `${absents.length > 3 ? `${absents.slice(0, 3).join(', ')} et ${absents.length - 3} autres` : `${absents.slice(0, -1).join(', ')} et ${absents[absents.length - 1]}`} sont hors ligne : ils verront tes messages à leur retour.`;

  return (
    <Fenetre titre={groupe ? titre : `${titre} · ${tOutsideReact('Conversation')}`}>
      <Animated.View
        ref={zoneRef}
        style={[{ flex: 1 }, tremble]}
        onLayout={(e) => {
          setLargeurZone(Math.round(e.nativeEvent.layout.width));
          zoneRef.current?.measureInWindow((_x, y) => { if (Number.isFinite(y)) setHautZone(Math.round(y)); });
        }}
      >
        {clavier ? null : <BarreOutils outils={outils} />}

        {/* À : la personne, ou Avec : les membres */}
        {clavier ? null : groupe ? (
          <PressableDoux onPress={() => router.push({ pathname: '/messenger/espace/[id]', params: { id, onglet: 'membres' } })} style={st.avec}>
            <AppText style={st.avecTxt}>Avec :</AppText>
            {membresVus.filter((p) => p.id !== moi.id).slice(0, 4).map((p) => (
              <View key={p.id} style={{ alignItems: 'center', gap: 2 }}>
                <Cadre image={p.image_perso} taille={54} statutId={statutDe(p, m.presence)} enLigne={enLigne(p, m.presence)} />
                <AppText noTranslate style={st.avecNom} numberOfLines={1}>{p.pseudo}</AppText>
              </View>
            ))}
            {(conv?.membres.length ?? 0) - 1 > 4 ? <AppText noTranslate style={st.avecTxt}>+{(conv?.membres.length ?? 0) - 5}</AppText> : null}
          </PressableDoux>
        ) : (
          <View style={[st.a, estScene(autre?.scene) && { overflow: 'hidden' }]}>
            {/* 15 novembre 2026 : la scène de ton contact, en haut de la conversation */}
            {estScene(autre?.scene) ? <FondScene id={autre.scene} voile={0.35} /> : null}
            {avecColonne || clavier ? null : <PressableDoux onPress={() => router.push(`/messenger/infos/${id}`)}><Cadre image={autre?.image_perso} taille={62} statutId={autreStatut} enLigne={autreEnLigne} /></PressableDoux>}
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppText style={[st.aTxt, { flexShrink: 1 }]} numberOfLines={1}>
                  À : <AppText noTranslate style={[st.aTxt, { fontWeight: '800' }]}>{autre?.pseudo ?? ''}</AppText>
                  <AppText style={[st.aTxt, { color: autreEnLigne ? M.pale : M.horsLigne }]}> ({autreEnLigne ? libelleStatut(autreStatut) : autre && m.joignables.includes(autre.id) ? 'Sur mobile' : 'Hors ligne'})</AppText>
                </AppText>
                <BadgeCompte id={autre?.id} />
              </View>
              {clavier ? null : autre?.ecoute ? <AppText noTranslate style={[st.aPerso, { color: '#3A7BD5' }]} numberOfLines={1}>♫ {autre.ecoute}</AppText> : autre?.message_perso ? <AppText noTranslate style={st.aPerso} numberOfLines={1}>{autre.message_perso.replace(/:[a-z]+:/g, '')}</AppText> : null}
            </View>
            {avecColonne || clavier ? null : H.bulles ? <Cadre image={moi.image_perso} taille={48} statutId={moi.statut} /> : <Cadre image={moi.image_perso} taille={62} />}
          </View>
        )}

        {clavier ? null : <>
        {!groupe && autre && !autreEnLigne ? <Jaune>{`${autre.pseudo} est hors ligne. Ton message lui arrivera à sa prochaine connexion.`}</Jaune> : null}
        {/* 16 novembre 2026 (maquette v9, écran 3) : qui, dans le groupe, n'est pas là en ce moment */}
        {groupe && horsLigneGroupe ? <Jaune>{horsLigneGroupe}</Jaune> : null}
        {/* 16 novembre 2026 : avec l'équipe YOROI, on rappelle qui lit les messages */}
        {!groupe && autre && autre.id === equipeId ? <Jaune>{"L'équipe YOROI lit cette conversation pour te répondre. Jamais de nom ni de détail sur un patient."}</Jaune> : null}
        {chiffree && Chiffre.alerteFantome(id) ? <Jaune>Quelqu'un d'autre a été ajouté à cette conversation à deux sans passer par toi. Par sécurité, YOROI n'envoie et n'ouvre plus rien ici. Écris à l'équipe YOROI.</Jaune> : null}
        {chiffree && cleChangee && autre ? (
          <PressableDoux onPress={() => router.push(`/messenger/securite/${autre.id}`)} accessibilityRole="button">
            <Jaune>{`La clé de sécurité de ${autre.pseudo} a changé (nouveau téléphone ou réinstallation). Touche ici pour la vérifier avec elle ou lui.`}</Jaune>
          </PressableDoux>
        ) : null}
        {!groupe && autre && autreEnLigne && autreStatut !== 'en_ligne' ? <Jaune>{`${autre.pseudo} risque de mettre du temps à répondre, son statut est ${libelleStatut(autreStatut)}.`}</Jaune> : null}
        </>}

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={hautZone ?? insets.top + 50}>
          <View style={{ flex: 1, flexDirection: 'row' }}>
          <View style={{ flex: 1 }}>
          {recherche !== null ? (
            <View style={st.rechercheBar}>
              <View style={st.rechercheIcone}><Ionicons name="time" size={16} color="#FFFFFF" /></View>
              <TextInput value={recherche} onChangeText={setRecherche} placeholder={tOutsideReact("Chercher dans la conversation")} placeholderTextColor={M.pale} style={st.rechercheChamp} autoFocus />
              {recherche.trim() ? <View style={st.rechercheNbFond}><AppText noTranslate style={st.rechercheNb}>{`${donnees.length}`}</AppText></View> : null}
              <PressableDoux onPress={() => setRecherche(null)} hitSlop={8} style={st.rechercheFermer} accessibilityLabel="Fermer la recherche"><Ionicons name="close" size={16} color={M.encre2} /></PressableDoux>
            </View>
          ) : null}
          <View style={st.zone}>
            <View style={{ flex: 1 }}>
            {fondAffiche ? <FondConversation id={fondAffiche} /> : null}
            <FlatList
              style={[st.fil, fondAffiche ? { backgroundColor: 'transparent' } : null]}
              data={donnees}
              keyExtractor={(x) => x.id}
              renderItem={renduAvecVu}
              inverted
              ListHeaderComponent={ecrit ? <PointsEcrit pseudo={ecrit} /> : null}
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: H.bulles ? 4 : 0 }}
              keyboardShouldPersistTaps="handled"
              ListFooterComponent={
                <View>
                  {/* 17 novembre 2026 : chiffrement de bout en bout */}
                  {chiffree ? (
                    <View style={st.chiffreLigne}>
                      <Ionicons name="lock-closed" size={13} color={M.pale} />
                      <AppText style={st.chiffreTxt}>Messages chiffrés de bout en bout. YOROI ne peut pas les lire.</AppText>
                    </View>
                  ) : null}
                  {/* 8 décembre 2026 (groupes, étape 4) : chiffrée, la discussion d'un groupe ne montre pas ce qui a été écrit avant ton arrivée */}
                  {chiffree && conv?.groupeApp ? (
                    <View style={st.chiffreLigne}>
                      <Ionicons name="time-outline" size={13} color={M.pale} />
                      <AppText style={st.chiffreTxt}>Tu ne vois pas les messages d’avant ton arrivée.</AppText>
                    </View>
                  ) : null}
                  <View style={st.secu}>
                    <Ionicons name="lock-closed" size={14} color="#F2C14E" />
                    <AppText style={st.secuTxt}>{'Ne donne jamais le nom d’un patient dans une conversation.'}</AppText>
                  </View>
                  {/* 15 novembre 2026 : l'autre rappel d'époque */}
                  <View style={st.secu}>
                    <Ionicons name="key" size={14} color="#F2C14E" />
                    <AppText style={st.secuTxt}>Ne donne jamais ton code de connexion ni ta carte bancaire dans une conversation.</AppText>
                  </View>
                  {H.bulles ? null : <View style={[st.trait, { marginBottom: 8 }]} />}
                  {epingles.map((e) => (
                    <View key={e.id} style={st.epingle}>
                      <AppText noTranslate style={st.epingleTxt} numberOfLines={2}>📌 {e.corps || tOutsideReact('Message épinglé')}</AppText>
                      <AppText noTranslate style={st.epingleSous}>{tg('Épinglé · {0}', auteurs[e.auteur ?? '']?.pseudo ?? '')}</AppText>
                    </View>
                  ))}
                </View>
              }
            />
            </View>
          </View>

          {vocal.actif ? (
            <View style={st.rec}>
              <View style={st.recPoint} />
              <View style={{ flex: 1, gap: 4 }}>
                <AppText noTranslate style={st.recTxt}>{`Message vocal  ${Math.floor(vocal.secondes / 60)}:${String(vocal.secondes % 60).padStart(2, '0')} / 1:00`}</AppText>
                <View style={st.recPiste}><View style={[st.recPlein, { width: `${Math.min(100, (vocal.secondes / 60) * 100)}%` }]} /></View>
              </View>
              <PressableDoux onPress={() => void vocal.annuler()} style={st.recBtn} accessibilityRole="button"><AppText style={st.recBtnTxt}>Annuler</AppText></PressableDoux>
              <PressableDoux onPress={() => void vocal.basculer()} style={[st.recBtn, st.recBtnFort]} accessibilityRole="button"><AppText style={[st.recBtnTxt, { color: '#FFFFFF' }]}>Envoyer</AppText></PressableDoux>
            </View>
          ) : null}
          {envoiMedia ? <AppText style={st.systeme}>Envoi en cours…</AppText> : null}
          {erreur ? <AppText style={st.erreur}>{erreur}</AppText> : null}
          {appelGroupe ? (
            <PressableDoux onPress={rejoindreAppelGroupe} style={[st.repond, { backgroundColor: '#E6F6EA' }]} accessibilityRole="button">
              <Ionicons name="call" size={18} color="#2FB55A" />
              <AppText style={{ flex: 1, color: '#1F7A3A', fontWeight: '800' }}>Appel de groupe en cours</AppText>
              <AppText style={{ color: '#1F7A3A', fontWeight: '800' }}>Rejoindre</AppText>
            </PressableDoux>
          ) : null}
          {programmes.length ? (
            <PressableDoux onPress={menuProgrammes} style={st.repond} accessibilityRole="button">
              <Ionicons name="alarm-outline" size={18} color={M.encre2} />
              <AppText noTranslate style={{ flex: 1, color: M.encre2, fontWeight: '700' }}>{tg('{0} message(s) programmé(s), le prochain {1}', programmes.length, heureCourte(programmes[0].envoyer_le))}</AppText>
            </PressableDoux>
          ) : null}
          {suggestionsMention.length ? (
            <View style={st.repond}>
              <Ionicons name="at" size={18} color={M.encre2} />
              <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {suggestionsMention.map((p) => (
                  <PressableDoux key={p.id} onPress={() => choisirMention(p)} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: M.teinte }} accessibilityLabel={`Mentionner ${p.pseudo}`}>
                    <AppText noTranslate style={{ color: M.encre, fontWeight: '700' }}>@{p.pseudo}</AppText>
                  </PressableDoux>
                ))}
              </ScrollView>
            </View>
          ) : null}
          {modifA ? (
            <View style={st.repond}>
              <Ionicons name="create-outline" size={18} color={M.encre2} />
              <AppText style={{ flex: 1, color: M.encre2, fontWeight: '700' }}>Corriger ce message</AppText>
              <PressableDoux onPress={() => { setModifA(null); setTexte(''); }} hitSlop={8} accessibilityLabel="Annuler la correction"><Ionicons name="close" size={18} color={M.encre2} /></PressableDoux>
            </View>
          ) : null}
          {repondA ? (
            <View style={st.repond}>
              <View style={{ flex: 1 }}><Citation m={repondA} auteur={auteurs[repondA.auteur ?? '']?.pseudo} /></View>
              <PressableDoux onPress={() => setRepondA(null)} hitSlop={8}><Ionicons name="close" size={18} color={M.encre2} /></PressableDoux>
            </View>
          ) : null}
          {emos ? (
            <ChoixEmos
              onFermer={() => setEmos(false)}
              onChoix={(c) => { if (c === ':wizz:') { setEmos(false); void wizz(); } else setTexte((t) => `${t}${c}`); }}
              clins={Object.keys(CLINS).map((k) => ({ k, src: CLINS[k], nom: NOMS_CLINS[k] ?? k }))}
              onClin={(k) => { setEmos(false); envoyerClin(k); }}
              onPlusClins={() => { setEmos(false); setFenetreClins(true); }}
            />
          ) : null}

          {/* la barre des petits outils sous la conversation */}
          {/* 14 novembre 2026 : comme à l'époque, la poignée ••••• au-dessus, puis trois groupes d'icônes
              séparés par un trait : émoticônes, clins d'œil, wizz et vocal ; fonds, photo, cadeau ;
              police, dessin, recherche. La barre défile sur les petits téléphones (Houari) */}
          {H.bulles || clavier ? null : (
            <View {...poignee.panHandlers} style={st.poignee} accessibilityLabel="Agrandir la zone de texte" hitSlop={{ top: 8, bottom: 8 }}>
              <AppText noTranslate style={st.poigneeTxt}>•••••••••</AppText>
            </View>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={st.saisiebarFond} contentContainerStyle={st.saisiebar}>
            <PressableDoux style={st.o} onPress={() => { Keyboard.dismiss(); setEmos(!emos); }} accessibilityLabel="Émoticônes"><Image source={EMOS.sourire} style={st.oImg} /><Ionicons name="caret-down" size={10} color={M.outilsTexte} /></PressableDoux>
            <PressableDoux style={st.o} onPress={() => { Keyboard.dismiss(); setFenetreClins(true); }} accessibilityLabel="Clins d'œil"><Image source={EMOS.clin} style={st.oImg} /><Ionicons name="caret-down" size={10} color={M.outilsTexte} /></PressableDoux>
            <PressableDoux style={st.o} onPress={wizz} accessibilityLabel="Envoyer un wizz"><Image source={EMOS.wizz} style={st.oImg} /></PressableDoux>
            <PressableDoux style={[st.o, vocal.actif && { backgroundColor: M.teinte }]} onPress={() => void vocal.basculer()} accessibilityLabel="Message vocal">
              <View style={{ width: 26, height: 24 }}>
                <Ionicons name="chatbubble-outline" size={24} color="#4F86C9" />
                <Ionicons name={vocal.actif ? 'mic' : 'volume-medium'} size={11} color={vocal.actif ? '#E04646' : '#1B3F8F'} style={{ position: 'absolute', left: 6.5, top: 5 }} />
              </View>
            </PressableDoux>
            <View style={st.sepOutils} />
            <PressableDoux style={[st.o, fond ? { backgroundColor: M.teinte } : null]} onPress={() => { Keyboard.dismiss(); setFenetreFonds(true); }} accessibilityLabel="Fonds"><Ionicons name="images-outline" size={19} color="#E879A6" /><Ionicons name="caret-down" size={10} color={M.outilsTexte} /></PressableDoux>
            {groupe ? null : <PressableDoux style={st.o} onPress={() => void choisirPhoto()} accessibilityLabel="Photo"><Ionicons name="image-outline" size={20} color="#3FB54A" /><Ionicons name="caret-down" size={10} color={M.outilsTexte} /></PressableDoux>}
            <PressableDoux style={st.o} onPress={() => setFenetreCadeaux(true)} accessibilityLabel="Cadeaux"><Image source={EMOS.cadeau} style={st.oImg} /><Ionicons name="caret-down" size={10} color={M.outilsTexte} /></PressableDoux>
            <View style={st.sepOutils} />
            <PressableDoux style={st.o} onPress={() => setFenetrePolice(true)} accessibilityLabel="Ta police"><AppText noTranslate style={[st.grandA, maPolice.couleur ? { color: maPolice.couleur } : null, familleDe(maPolice.police) ? { fontFamily: familleDe(maPolice.police) } : null]}>A</AppText></PressableDoux>
            <PressableDoux style={st.o} onPress={() => router.push(`/messenger/dessin/${id}`)} accessibilityLabel="Dessin"><Ionicons name="brush-outline" size={19} color="#E879A6" /><Ionicons name="caret-down" size={10} color={M.outilsTexte} /></PressableDoux>
            <PressableDoux style={st.o} onPress={() => setRecherche((r) => (r === null ? '' : null))} accessibilityLabel="Rechercher"><Ionicons name="search" size={19} color="#4F86C9" /></PressableDoux>
          </ScrollView>

          <View style={[st.saisie, H.bulles && { paddingBottom: 4 }]}>
            <View style={[st.zoneSaisie, !H.bulles && { minHeight: clavier ? 52 : hauteurSaisie }]}>
              <TextInput value={texte} onChangeText={onTexte} placeholder={tOutsideReact("Écris ton message… essaie :)")} placeholderTextColor={M.pale} style={st.champ} multiline maxLength={2000} />
              {H.bulles ? null : (
                <View style={st.petits}>
                  <PressableDoux onPress={() => router.push(`/messenger/dessin/${id}`)} style={st.petit}><Ionicons name="pencil" size={11} color="#1B3F8F" /></PressableDoux>
                  <PressableDoux onPress={() => setFenetrePolice(true)} style={st.petit}><AppText noTranslate style={st.petitTxt}>A</AppText></PressableDoux>
                </View>
              )}
            </View>
            {H.bulles ? (
              <PressableDoux onPress={envoyerTexte} disabled={!texte.trim()} accessibilityLabel="Envoyer" style={{ opacity: texte.trim() ? 1 : 0.5 }}>
                <LinearGradient colors={[M.envoyer1, M.envoyer2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.envoiRond}>
                  <Ionicons name="send" size={19} color="#FFFFFF" />
                </LinearGradient>
              </PressableDoux>
            ) : (
              <View style={[st.btns, avecColonne && { width: 84 }]}>
                <GrosBouton label="Envoyer" onPress={envoyerTexte} disabled={!texte.trim()} style={{ flex: 1 }} />
                {avecColonne || clavier ? null : <GrosBouton label="Rechercher" vert onPress={() => setRecherche((r) => (r === null ? '' : null))} style={{ flex: 1 }} />}
              </View>
            )}
          </View>
          </View>
          {!groupe && !(clavier && !vaste) ? (avecColonne ? (
            <View style={[st.colonne, vaste && { width: H.bulles ? 118 : 140 }]}>
              <PressableDoux onPress={() => setColonne(false)} style={st.colonneOnglet} accessibilityLabel="Replier les images"><Ionicons name="chevron-forward" size={12} color={M.encre2} /></PressableDoux>
              {/* 15 novembre 2026 : la petite webcam et la petite flèche sous chaque image, comme à l'époque */}
              <View style={st.colCadre}>
                <PressableDoux onPress={() => setImageGrande('autre')} accessibilityLabel={`Image de ${autre?.pseudo ?? ''}`}>
                  <Cadre image={autre?.image_perso} taille={tailleImage} statutId={autreStatut} enLigne={autreEnLigne} />
                </PressableDoux>
                <BarreWebcam largeur={tailleImage} libelle={autre?.pseudo ?? ''} onWebcam={() => menuWebcam('autre')} onFleche={() => menuWebcam('autre')} />
              </View>
              <View style={{ flex: 1 }} />
              <View style={st.colCadre}>
                <PressableDoux onPress={() => setImageGrande('moi')} accessibilityLabel="Mon image">
                  <Cadre image={moi.image_perso} taille={tailleImage} statutId={moi.statut} enLigne />
                </PressableDoux>
                <BarreWebcam largeur={tailleImage} libelle="moi" onWebcam={() => menuWebcam('moi')} onFleche={() => menuWebcam('moi')} />
              </View>
            </View>
          ) : (
            <PressableDoux onPress={() => setColonne(true)} style={st.colonneFermee} accessibilityLabel="Afficher les images"><Ionicons name="chevron-back" size={12} color={M.encre2} /></PressableDoux>
          )) : null}
          </View>
          {clavier ? null : (
            <View style={[st.etatBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
              <AppText noTranslate style={st.etatTxt} numberOfLines={1}>{etat}</AppText>
            </View>
          )}
        </KeyboardAvoidingView>
      </Animated.View>

      {/* le clin d'œil en grand */}
      {clinActif ? (
        <Animated.View pointerEvents="none" style={[st.clinPlein, clinStyle]}>
          {VIDEOS_CLINS[clinActif] && ExpoVideo
            ? <VideoClin source={VIDEOS_CLINS[clinActif]} taille={Math.min(largeurEcran * 0.95, 520)} />
            : BULLES_CLINS[clinActif] && POSES_CLINS[clinActif]
              ? <ClinAvecBulle poses={POSES_CLINS[clinActif]} taille={Math.min(largeurEcran * 0.95, 520)} texte={BULLES_CLINS[clinActif].texte} date={BULLES_CLINS[clinActif].date} />
              : POSES_CLINS[clinActif]
              ? <ClinPoses poses={POSES_CLINS[clinActif]} taille={Math.min(largeurEcran * 0.95, 520)} />
              : <Image source={CLINS_TOUS[clinActif]} style={{ width: Math.min(largeurEcran * 0.95, 520), height: Math.min(largeurEcran * 0.95, 520) }} resizeMode="contain" />}
          <EffetsClin key={`${clinActif}_${clinTour}`} k={clinActif} taille={Math.min(largeurEcran * 0.95, 520)} />
        </Animated.View>
      ) : null}

      {/* filtre patient */}
      <Modal visible={!!alerte} transparent animationType="none" onRequestClose={() => setAlerte(null)}>
        <View style={st.voile}>
          <View style={st.boite}>
            <Ionicons name="shield-checkmark" size={36} color="#B45309" />
            <AppText style={st.boiteTitre}>Ça ressemble à une info patient</AppText>
            <AppText noTranslate style={st.boiteExtrait}>« {alerte?.extrait} »</AppText>
            <AppText style={st.boiteTexte}>Pas de nom, pas de date de naissance, pas de box ou de chambre avec un nom. La messagerie n'est pas faite pour ça.</AppText>
            <PressableDoux onPress={() => setAlerte(null)} style={[st.boiteBtn, { backgroundColor: M.accent }]}><AppText style={[st.boiteBtnTxt, { color: '#FFFFFF' }]}>Modifier</AppText></PressableDoux>
            <PressableDoux onPress={() => { const t = convertirRaccourcis(texte.trim()); setAlerte(null); setTexte(''); void envoyerVraiment(t, 'texte', stylePerso()); }} style={st.boiteBtn}><AppText style={[st.boiteBtnTxt, { color: M.encre2 }]}>Envoyer quand même</AppText></PressableDoux>
          </View>
        </View>
      </Modal>

      {/* ta police */}
      <Modal visible={fenetrePolice} transparent animationType="none" onRequestClose={() => setFenetrePolice(false)}>
        <PressableDoux style={st.voile} onPress={() => setFenetrePolice(false)}>
          <PressableDoux style={st.boite} onPress={() => {}}>
            <AppText style={st.boiteTitre}>Ta police</AppText>
            <View style={st.apercu}>
              <AppText noTranslate style={{ fontSize: 17, color: maPolice.couleur ?? M.moiTexte, fontWeight: maPolice.gras ? '700' : '400', ...(familleDe(maPolice.police) ? { fontFamily: familleDe(maPolice.police) } : null) }}>
                Voilà comment tes messages s'affichent :)
              </AppText>
            </View>
            <View style={st.choixLigne}>
              {POLICES.map((p) => (
                <PressableDoux key={p.id} onPress={() => changerPolice({ police: p.id })} style={[st.choixPolice, maPolice.police === p.id && { borderColor: M.accent, backgroundColor: '#E6F0FC' }]}>
                  <AppText noTranslate style={{ fontSize: 15, color: M.encre, ...(p.famille ? { fontFamily: p.famille } : null) }}>{p.label}</AppText>
                </PressableDoux>
              ))}
            </View>
            <View style={st.choixLigne}>
              <PressableDoux onPress={() => changerPolice({ couleur: null })} style={[st.pastilleCouleur, { backgroundColor: '#FFFFFF', borderColor: maPolice.couleur === null ? M.accent : '#D0D5E4' }]} accessibilityLabel="Couleur normale">
                <Ionicons name="refresh" size={14} color={M.encre2} />
              </PressableDoux>
              {COULEURS.map((c) => (
                <PressableDoux key={c} onPress={() => changerPolice({ couleur: c })} style={[st.pastilleCouleur, { backgroundColor: c, borderColor: maPolice.couleur === c ? M.encre : 'transparent' }]} accessibilityLabel={`Couleur ${c}`} />
              ))}
            </View>
            <PressableDoux onPress={() => changerPolice({ gras: !maPolice.gras })} style={[st.choixPolice, maPolice.gras && { borderColor: M.accent, backgroundColor: '#E6F0FC' }]}>
              <AppText style={{ fontSize: 15, fontWeight: '700', color: M.encre }}>{maPolice.gras ? 'En gras : oui' : 'En gras : non'}</AppText>
            </PressableDoux>
            <PressableDoux onPress={() => setFenetrePolice(false)} style={[st.boiteBtn, { backgroundColor: M.accent }]}><AppText style={[st.boiteBtnTxt, { color: '#FFFFFF' }]}>OK</AppText></PressableDoux>
          </PressableDoux>
        </PressableDoux>
      </Modal>

      {/* les fonds de conversation */}
      <ChoixFonds
        visible={fenetreFonds}
        valeur={fond}
        onChoix={choisirFond}
        onFermer={() => setFenetreFonds(false)}
        partage={conv?.fond ?? null}
        onPartager={() => {
          if (!id) return;
          const nouveau = fond ?? null;
          api.partagerFond(id, nouveau).then(() => m.rafraichir()).catch((e) => dialogue('Oups', api.raisonErreur(e)));
        }}
      />

      {/* 15 novembre 2026 : l'image en grand */}
      <Modal visible={!!imageGrande} transparent animationType="none" onRequestClose={() => setImageGrande(null)}>
        <PressableDoux style={[st.voile, { alignItems: 'center' }]} onPress={() => setImageGrande(null)} accessibilityLabel="Fermer">
          <Cadre image={imageGrande === 'moi' ? m.moi?.image_perso : conv?.autre?.image_perso} taille={Math.min(largeurEcran - 64, 320)} statutId={imageGrande === 'moi' ? m.moi?.statut : autreStatut} enLigne={imageGrande === 'moi' ? true : autreEnLigne} />
          <AppText noTranslate style={[st.boiteTitre, { color: '#FFFFFF', marginTop: 14 }]}>{imageGrande === 'moi' ? m.moi?.pseudo : conv?.autre?.pseudo}</AppText>
        </PressableDoux>
      </Modal>

      {/* 15 novembre 2026 (Houari) : la grande fenêtre « Mes clins d'œil », comme sur ordinateur à l'époque.
          De grandes cases, l'aperçu qui bouge en haut, puis Voir en grand ou Envoyer. */}
      <Modal visible={fenetreClins} transparent animationType="none" onRequestClose={() => setFenetreClins(false)}>
        <View style={[st.voile, { padding: 12 }]}>
          <View style={[st.clinFenetre, { maxHeight: hauteurEcran - insets.top - insets.bottom - 24 }]}>
            <LinearGradient colors={[M.barre1, M.barre2, M.barre3]} locations={[0, 0.55, 1]} style={st.clinBarre}>
              <AppText style={st.clinBarreTxt}>Mes clins d'œil</AppText>
              <PressableDoux onPress={() => setFenetreClins(false)} hitSlop={10} style={st.clinCroix} accessibilityRole="button" accessibilityLabel="Fermer">
                <Ionicons name="close" size={16} color={M.barreTexte} />
              </PressableDoux>
            </LinearGradient>
            <AppText style={st.clinAide}>Choisis un clin d'œil et envoie-le à ton contact.</AppText>
            <View style={st.clinHaut}>
              <View style={st.clinScene}>
                {/* 15 novembre 2026 (Houari) : l'aperçu joue le clin d'œil choisi ; le toucher le rejoue */}
                <PressableDoux onPress={() => setApercuTour((n) => n + 1)} accessibilityRole="button" accessibilityLabel="Rejouer l'aperçu">
                  {POSES_CLINS[clinChoisi]
                    ? <ClinPoses key={`${clinChoisi}_${apercuTour}`} poses={POSES_CLINS[clinChoisi]} taille={Math.min(largeurEcran * 0.38, 190)} />
                    : <Image source={CLINS[clinChoisi]} style={{ width: Math.min(largeurEcran * 0.38, 190), height: Math.min(largeurEcran * 0.38, 190) }} resizeMode="contain" />}
                </PressableDoux>
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <AppText noTranslate style={st.clinTitreChoisi} numberOfLines={2}>{NOMS_CLINS[clinChoisi] ?? clinChoisi}</AppText>
                <PressableDoux onPress={() => { setFenetreClins(false); jouerClin(clinChoisi); }} style={({ pressed }) => [st.clinBouton, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button">
                  <AppText style={st.clinBoutonTxt}>Voir en grand</AppText>
                </PressableDoux>
                <PressableDoux onPress={() => { setFenetreClins(false); envoyerClin(clinChoisi); }} style={({ pressed }) => [st.clinBouton, st.clinBoutonFort, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                  <AppText style={[st.clinBoutonTxt, { color: '#FFFFFF' }]}>Envoyer</AppText>
                </PressableDoux>
              </View>
            </View>
            <AppText style={st.clinSection}>Mes clins d'œil</AppText>
            <ScrollView style={st.clinListe} contentContainerStyle={st.clinGrille}>
              {Object.keys(CLINS).map((k) => (
                <PressableDoux
                  key={k}
                  onPress={() => { void Haptics.selectionAsync(); setClinChoisi(k); }}
                  onLongPress={() => { setFenetreClins(false); jouerClin(k); }}
                  delayLongPress={350}
                  style={[st.clinCase, { width: '23%', marginHorizontal: '1%' }, clinChoisi === k && st.clinCaseOn]}
                  accessibilityRole="button"
                  accessibilityLabel={NOMS_CLINS[k] ?? k}
                >
                  <Image source={CLINS[k]} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                </PressableDoux>
              ))}
            </ScrollView>
            <PressableDoux onPress={() => setFenetreClins(false)} style={({ pressed }) => [st.clinBouton, { alignSelf: 'flex-end', paddingHorizontal: 22 }, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button">
              <AppText style={st.clinBoutonTxt}>Fermer</AppText>
            </PressableDoux>
          </View>
        </View>
      </Modal>

      {/* les cadeaux */}
      <Modal visible={fenetreCadeaux} transparent animationType="none" onRequestClose={() => setFenetreCadeaux(false)}>
        <PressableDoux style={st.voile} onPress={() => setFenetreCadeaux(false)}>
          <PressableDoux style={st.boite} onPress={() => {}}>
            <AppText style={st.boiteTitre}>Offrir un cadeau</AppText>
            <View style={st.grilleCadeaux}>
              {CADEAUX.filter((k) => EMOS[k]).map((k) => (
                <PressableDoux key={k} onPress={() => offrir(k)} style={st.cadeauBtn} accessibilityLabel={`Offrir ${k}`}>
                  <Image source={EMOS[k]} style={{ width: 54, height: 54 }} resizeMode="contain" />
                </PressableDoux>
              ))}
            </View>
          </PressableDoux>
        </PressableDoux>
      </Modal>

      {/* 18 novembre 2026 (Houari) : créer un sondage */}
      <Modal visible={!!nouveauSondage} transparent animationType="none" onRequestClose={() => setNouveauSondage(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <PressableDoux style={[st.voile, { justifyContent: 'center' }]} onPress={() => setNouveauSondage(null)}>
            <PressableDoux style={st.sondageBoite} onPress={() => {}}>
              {/* 21 novembre 2026 (Houari) : la fenêtre du sondage refaite, champs pleine largeur */}
              <View style={st.sondageTete}>
                <View style={st.sondageIcone}><Ionicons name="stats-chart" size={20} color="#FFFFFF" /></View>
                <AppText style={st.sondageTitre}>Nouveau sondage</AppText>
                <PressableDoux onPress={() => setNouveauSondage(null)} hitSlop={8} style={st.rechercheFermer} accessibilityRole="button" accessibilityLabel={tOutsideReact('Fermer')}>
                  <Ionicons name="close" size={16} color={M.encre2} />
                </PressableDoux>
              </View>
              <TextInput value={nouveauSondage?.question ?? ''} onChangeText={(t) => setNouveauSondage((x) => (x ? { ...x, question: t.slice(0, 200) } : x))} placeholder={tOutsideReact("Ta question")} placeholderTextColor={M.pale} style={[st.sondageChamp, st.sondageQuestion]} multiline />
              {(nouveauSondage?.options ?? []).map((o, i) => (
                <View key={i} style={st.sondageOptLigne}>
                  <View style={st.sondageNum}><AppText noTranslate style={st.sondageNumTxt}>{i + 1}</AppText></View>
                  <TextInput value={o} onChangeText={(t) => setNouveauSondage((x) => (x ? { ...x, options: x.options.map((y, j) => (j === i ? t.slice(0, 80) : y)) } : x))} placeholder={tg('Choix {0}', i + 1)} placeholderTextColor={M.pale} style={[st.sondageChamp, { flex: 1 }]} />
                  {(nouveauSondage?.options.length ?? 0) > 2 ? (
                    <PressableDoux onPress={() => setNouveauSondage((x) => (x ? { ...x, options: x.options.filter((_, j) => j !== i) } : x))} hitSlop={8} accessibilityRole="button" accessibilityLabel={tOutsideReact('Retirer ce choix')}>
                      <Ionicons name="close-circle" size={22} color={M.pale} />
                    </PressableDoux>
                  ) : null}
                </View>
              ))}
              {(nouveauSondage?.options.length ?? 0) < 8 ? (
                <PressableDoux onPress={() => setNouveauSondage((x) => (x ? { ...x, options: [...x.options, ''] } : x))} style={st.sondageAjout} accessibilityRole="button">
                  <Ionicons name="add" size={18} color={M.accent} />
                  <AppText style={st.sondageAjoutTxt}>Ajouter un choix</AppText>
                </PressableDoux>
              ) : null}
              <PressableDoux
                onPress={() => {
                  const sd = nouveauSondage;
                  const options = (sd?.options ?? []).map((x) => x.trim()).filter(Boolean);
                  if (!sd?.question.trim() || options.length < 2) { setErreur('Écris une question et au moins deux choix.'); return; }
                  setNouveauSondage(null);
                  void envoyerVraiment(`📊 ${sd.question.trim()}`, 'texte', { sondage: { question: sd.question.trim(), options } });
                }}
                style={({ pressed }) => [st.sondageEnvoyer, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
                accessibilityRole="button"
              >
                <Ionicons name="send" size={17} color="#FFFFFF" />
                <AppText style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 16 }}>Envoyer le sondage</AppText>
              </PressableDoux>
            </PressableDoux>
          </PressableDoux>
        </KeyboardAvoidingView>
      </Modal>

      {/* menu d'un message */}
      <Modal visible={!!menu} transparent animationType="none" onRequestClose={() => setMenu(null)}>
        <PressableDoux style={st.voile} onPress={() => setMenu(null)}>
          <View style={st.boite}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {REACTIONS.map((e) => (
                <PressableDoux key={e} onPress={async () => { const mm = menu; setMenu(null); if (mm) { await api.reagir(mm.id, e); void charger(); } }} style={st.reac}><AppText noTranslate style={{ fontSize: 26 }}>{e}</AppText></PressableDoux>
              ))}
            </View>
            <MenuLigne icone="arrow-undo" label="Répondre" onPress={() => { setRepondA(menu); setMenu(null); }} />
            {menu && (menu.type === 'texte' || menu.type === 'fiche') ? <MenuLigne icone="arrow-redo" label="Transférer" onPress={() => { const mm = menu; setMenu(null); if (mm) transferer(mm); }} /> : null}
            {menu && menu.type !== 'systeme' ? <MenuLigne icone={favoris.has(menu.id) ? 'star' : 'star-outline'} label={favoris.has(menu.id) ? 'Retirer des favoris' : 'Favori'} onPress={() => { const mm = menu; setMenu(null); if (mm) void basculerFavori(mm).then((oui) => setFavoris((f) => { const n = new Set(f); if (oui) n.add(mm.id); else n.delete(mm.id); return n; })); }} /> : null}
            {menu && api.modifiable(menu, moi.id) ? <MenuLigne icone="create" label="Modifier" onPress={() => { const mm = menu; setMenu(null); setRepondA(null); setModifA(mm); setTexte(mm.corps); }} /> : null}
            <MenuLigne icone="pin" label={menu?.epingle ? 'Désépingler' : 'Épingler'} onPress={async () => { const mm = menu; setMenu(null); if (mm) { try { await api.epingler(mm.id, !mm.epingle); void charger(); } catch (e) { setErreur(api.raisonErreur(e)); } } }} />
            {menu?.auteur !== moi.id ? <MenuLigne danger icone="flag" label="Signaler" onPress={() => { const mm = menu; setMenu(null); if (mm) router.push({ pathname: '/messenger/signaler', params: { message: mm.id, personne: mm.auteur ?? '', copie: mm.corps } }); }} /> : null}
            {menu?.auteur === moi.id ? <MenuLigne icone="trash" label="Supprimer" danger onPress={async () => { const mm = menu; setMenu(null); if (mm) { await api.supprimerMessage(mm.id); void charger(); } }} /> : null}
            {/* 8 décembre 2026 : un admin supprime pour tout le monde le message d'un autre membre, après confirmation */}
            {menu && menu.auteur && menu.auteur !== moi.id && moiAdmin && menu.type !== 'systeme' ? <MenuLigne icone="trash" label="Supprimer" danger onPress={() => {
              const mm = menu; setMenu(null);
              if (mm) dialogue('Supprimer', 'Il disparaît pour tout le monde.', [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Supprimer', style: 'destructive', onPress: () => { api.supprimerMessage(mm.id).then(() => { void charger(); }, (e) => setErreur(api.raisonErreur(e))); } },
              ], 'trash-outline');
            }} /> : null}
          </View>
        </PressableDoux>
      </Modal>
    </Fenetre>
  );
}


function Citation({ m, auteur, clair }: { m: Message; auteur?: string; clair?: boolean }) {
  return (
    <View style={[st.citation, clair && { borderLeftColor: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(255,255,255,0.18)' }]}>
      <AppText noTranslate style={[st.citAuteur, clair && { color: '#FFFFFF' }]}>{auteur ?? ''}</AppText>
      <AppText noTranslate style={[st.citTexte, clair && { color: M.surface }]} numberOfLines={2}>{m.corps}</AppText>
    </View>
  );
}

function Action({ icone, label, couleur, onPress }: { icone: string; label: string; couleur: string; onPress: () => void }) {
  return (
    <PressableDoux onPress={() => { void Haptics.selectionAsync(); onPress(); }} style={st.action}>
      <View style={[st.actionIc, { backgroundColor: couleur }]}><Ionicons name={icone as never} size={20} color="#FFFFFF" /></View>
      <AppText style={st.actionTxt} numberOfLines={2}>{label}</AppText>
    </PressableDoux>
  );
}

function MenuLigne({ icone, label, onPress, danger }: { icone: string; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <PressableDoux onPress={onPress} style={({ pressed }) => [st.menuLigne, pressed && { backgroundColor: M.doux }]}>
      <View style={[st.menuIcone, { backgroundColor: danger ? '#FDECEC' : M.doux }]}>
        <Ionicons name={icone as never} size={18} color={danger ? M.danger : M.accent} />
      </View>
      <AppText style={[st.menuTxt, danger && { color: M.danger }]}>{label}</AppText>
    </PressableDoux>
  );
}

const st = vivants(() => ({
  rec: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 8, marginTop: 6, paddingHorizontal: 12, paddingVertical: 9, borderWidth: H.bulles ? 0 : 1, borderColor: M.sep, borderRadius: H.bulles ? 16 : 8, backgroundColor: '#FFFFFF' },
  recPiste: { height: 6, borderRadius: 3, backgroundColor: '#E3ECFA', overflow: 'hidden' },
  recPlein: { height: 6, backgroundColor: '#2F6FD6' },
  recBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: R(999), borderWidth: 1, borderColor: '#B9CCE8', backgroundColor: '#EEF4FD' },
  recBtnFort: { backgroundColor: '#2F6FD6', borderColor: '#1E56B8' },
  recBtnTxt: { ...P(), fontSize: 14, fontWeight: '700', color: '#1B3F8F' },
  recPoint: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E04646' },
  recTxt: { ...P(), fontSize: 14, fontWeight: '700', color: M.encre },
  jeuLigne: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  dessinCadre: { borderWidth: 1, borderColor: M.cadreBord, borderRadius: 8, padding: 3, backgroundColor: '#FFFFFF', alignSelf: 'flex-start' },
  // 21 novembre 2026 (Houari) : en Époque 2005 aussi, les bandeaux du haut deviennent de petites cartes posées sur la fenêtre
  avec: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: H.bulles ? 'rgba(255,255,255,0.6)' : M.panneau, borderWidth: H.bulles ? 0 : 1, borderColor: M.sep, marginHorizontal: H.bulles ? 12 : 8, marginTop: H.bulles ? 4 : 8, borderRadius: H.bulles ? 20 : 8 },
  avecTxt: { ...P(), fontSize: 14.5, color: M.pale },
  avecNom: { ...P(), fontSize: 13, color: M.encre, maxWidth: 60 },
  a: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: H.bulles ? 'rgba(255,255,255,0.6)' : M.panneau, borderWidth: H.bulles ? 0 : 1, borderColor: M.sep, marginHorizontal: H.bulles ? 12 : 8, marginTop: H.bulles ? 4 : 8, borderRadius: H.bulles ? 20 : 8 },
  aTxt: { ...P(), fontSize: 16.5, color: M.encre },
  aPerso: { ...P(), fontSize: 15, color: M.encre2, fontStyle: 'italic', marginTop: 2 },
  // 21 novembre 2026 (Houari) : la zone des messages, un panneau blanc encadré comme à l'époque, coins doux
  zone: { flex: 1, flexDirection: 'row', marginTop: 8, ...(H.bulles ? {} : { marginHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: M.sep, overflow: 'hidden' as const, backgroundColor: M.panneau }) },
  fil: { flex: 1, backgroundColor: H.bulles ? 'transparent' : M.panneau },
  secu: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6, ...(H.bulles ? { backgroundColor: 'rgba(255,255,255,0.55)', borderRadius: 12, padding: 8, alignSelf: 'center' } : { backgroundColor: M.doux, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 }) },
  secuTxt: { ...P(), flex: 1, fontSize: 14.5, color: M.encre2, lineHeight: 20 },
  epingle: { borderWidth: 1, borderColor: M.sep, borderRadius: R(8), padding: 9, marginBottom: 6, backgroundColor: H.bulles ? 'rgba(255,255,255,0.85)' : M.fond1 },
  epingleTxt: { ...P(), fontSize: 15.5, fontWeight: '700', color: M.encre },
  epingleSous: { ...P(), fontSize: 13, color: M.pale, marginTop: 2 },
  dit: { ...P(), fontSize: 14.5, color: M.encre2, marginTop: 8, marginBottom: 1 },
  dit2026: { ...P(), fontSize: 12.5, color: M.encre2, marginTop: 8, marginBottom: 2, marginHorizontal: 6 },
  txt: { paddingLeft: 14 },
  ev: { ...P(), fontSize: 15, fontWeight: '700', color: M.encre, marginVertical: 8 },
  trait: { width: 110, height: 1, backgroundColor: M.sep, marginVertical: 2 },
  planCarte: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, marginVertical: 6, borderWidth: 1, borderColor: '#4E8A6355', borderRadius: R(10), backgroundColor: '#4E8A630F' },
  planTitre: { ...P(), fontSize: 15, fontWeight: '700', color: M.encre },
  officiel: { ...P(), fontSize: 13, fontWeight: '800', color: '#1E56B8' },
  ficheGenre: { ...P(), fontSize: 12.5, fontWeight: '700', color: '#4E8A63' },
  ficheSous: { ...P(), fontSize: 13.5, color: M.pale, marginTop: 1 },
  ficheRappel: { ...P(), fontSize: 12, color: M.pale, marginTop: 4, fontStyle: 'italic' },
  fiche: { marginTop: 4, marginLeft: H.bulles ? 0 : 14, padding: 12, borderRadius: H.bulles ? 14 : 8, borderWidth: 1, borderColor: H.bulles ? M.bord : M.sep, backgroundColor: H.bulles ? '#FFFFFF' : M.doux, gap: 4 },
  ficheTitre: { ...P(), flex: 1, fontSize: 16, fontWeight: '800', color: M.encre },
  ficheLigne: { ...P(), fontSize: 15, color: M.encre },
  lien: { ...P(), fontSize: 15.5, color: M.lien, textDecorationLine: 'underline' },
  bulle: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, shadowColor: '#1E56B8', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  volet: { width: 50, borderLeftWidth: H.bulles ? 0 : 1, borderLeftColor: M.sep, backgroundColor: H.bulles ? 'transparent' : M.fond1 },
  voletTete: { height: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: H.bulles ? 'transparent' : M.teinte },
  clinBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: M.bord, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#1E56B8', shadowOpacity: H.bulles ? 0.12 : 0, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  saisiebarFond: { flexGrow: 0, backgroundColor: 'transparent' },
  saisiebar: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: H.bulles ? 2 : 4, paddingHorizontal: 6, paddingVertical: 5 },
  // 14 novembre 2026 : tous les boutons de la barre ont la même taille
  o: { width: H.bulles ? 50 : 46, height: H.bulles ? 38 : 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1, borderRadius: H.bulles ? 19 : 4, backgroundColor: H.bulles ? 'rgba(255,255,255,0.75)' : 'transparent' },
  oImg: { width: 24, height: 24 },
  oTxt: { ...P(), fontSize: 13.5, color: M.outilsTexte },
  rechercheBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 10, marginTop: 8, marginBottom: 4, paddingLeft: 6, paddingRight: 8, paddingVertical: 6, borderRadius: R(999), backgroundColor: M.surface, borderWidth: 1, borderColor: M.bord, shadowColor: '#1E56B8', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  rechercheIcone: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#3FA7A0', alignItems: 'center', justifyContent: 'center' },
  rechercheNbFond: { minWidth: 26, paddingHorizontal: 7, height: 22, borderRadius: 11, backgroundColor: M.teinte, alignItems: 'center', justifyContent: 'center' },
  rechercheFermer: { width: 28, height: 28, borderRadius: 14, backgroundColor: M.doux, alignItems: 'center', justifyContent: 'center' },
  wizzPastille: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: R(999), backgroundColor: '#FFF4E8', borderWidth: 1, borderColor: '#F5D3B3', marginVertical: 5 },
  wizzPastilleTxt: { ...P(), fontSize: 13.5, fontWeight: '800', color: '#9A4F16' },
  rechercheChamp: { flex: 1, fontSize: 15, color: M.encre, paddingVertical: 6 },
  rechercheNb: { fontSize: 12.5, fontWeight: '800', color: M.encre },
  sondage: { minWidth: 240, maxWidth: '88%', gap: 8, padding: 12, marginVertical: 4, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: M.bord },
  sondageQ: { ...P(), fontSize: 16, fontWeight: '800', color: M.encre, flexShrink: 1 },
  sondageOpt: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1.5, borderColor: M.bord, overflow: 'hidden' },
  sondageBarre: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: M.teinte },
  sondageTotal: { ...P(), fontSize: 12, color: M.pale },
  sondageChamp: { ...P(), alignSelf: 'stretch', borderWidth: 1.5, borderColor: M.bord, borderRadius: R(14), paddingHorizontal: 14, paddingVertical: 11, fontSize: 15.5, color: M.encre, backgroundColor: M.doux },
  sondageQuestion: { fontSize: 17, fontWeight: '700', minHeight: 56, textAlignVertical: 'top' },
  sondageBoite: { alignSelf: 'center', maxWidth: 460, width: '100%', backgroundColor: M.surface, borderRadius: R(26), padding: 18, gap: 10, shadowColor: '#1E2A5A', shadowOpacity: 0.2, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  sondageTete: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  sondageIcone: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#3FA7A0', alignItems: 'center', justifyContent: 'center' },
  sondageTitre: { ...P(), flex: 1, fontSize: 18, fontWeight: '900', color: M.encre },
  sondageOptLigne: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sondageNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: M.teinte, alignItems: 'center', justifyContent: 'center' },
  sondageNumTxt: { fontSize: 13, fontWeight: '900', color: M.accent },
  sondageAjout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: R(14), borderWidth: 1.5, borderStyle: 'dashed', borderColor: M.bord },
  sondageAjoutTxt: { ...P(), fontSize: 15, fontWeight: '800', color: M.accent },
  sondageEnvoyer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: R(18), backgroundColor: M.accent, marginTop: 6 },
  lienCarte: { marginTop: 6, padding: 8, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.06)', borderLeftWidth: 3, borderLeftColor: M.accent, gap: 2 },
  lienSite: { ...P(), fontSize: 12, fontWeight: '700', color: M.encre2 },
  lienTitre: { ...P(), fontSize: 14, fontWeight: '700', color: M.encre },
  cadeauCarte: { alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 14, marginVertical: 4, borderRadius: 16, backgroundColor: '#FFF7E8', borderWidth: 1, borderColor: '#F2D49A' },
  cadeauTxt: { fontSize: 13, fontWeight: '700', color: '#8A5A12' },
  apercu: { alignSelf: 'stretch', padding: 12, borderRadius: R(12), backgroundColor: M.doux, borderWidth: 1, borderColor: M.sep },
  choixLigne: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  choixPolice: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: R(12), borderWidth: 2, borderColor: M.sep, backgroundColor: '#FFFFFF' },
  pastilleCouleur: { width: 30, height: 30, borderRadius: 15, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  grilleCadeaux: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  cadeauBtn: { width: 74, height: 74, borderRadius: 18, backgroundColor: '#F5F6FB', alignItems: 'center', justifyContent: 'center' },
  grandA: { fontSize: 22, fontWeight: '900', fontFamily: 'Georgia', color: '#1B3F8F' },
  wizzBtn: H.bulles
    ? { width: 40, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE9A8', borderWidth: 2, borderColor: '#F6C453' }
    : { width: 40, height: 36, borderRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DCE8F8', borderWidth: 1, borderColor: '#7F9FCB' },
  sepOutils: { width: 1, height: 22, backgroundColor: H.bulles ? 'transparent' : M.bord, opacity: 0.6, marginHorizontal: 4 },
  poignee: { alignItems: 'center', height: 14, justifyContent: 'center', backgroundColor: 'transparent' },
  poigneeTxt: { fontSize: 9, letterSpacing: 1, color: M.encre2, lineHeight: 10 },
  clinBulle: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.85)' },
  clinBulleTxt: { ...P(), fontSize: 14, color: M.encre2 },
  clinLigne: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 },
  clinNom: { ...P(), fontSize: 11.5, color: M.encre2, textAlign: 'center' },
  // 15 novembre 2026 : la grande fenêtre des clins d'œil
  clinFenetre: { alignSelf: 'center', width: '100%', maxWidth: 560, backgroundColor: M.surface, borderRadius: R(14), overflow: 'hidden', borderWidth: 1, borderColor: M.barreBord, paddingBottom: 12 },
  clinBarre: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9 },
  clinBarreTxt: { ...P(), flex: 1, fontSize: 16, fontWeight: '800', color: M.barreTexte },
  clinCroix: { width: 26, height: 22, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  clinAide: { ...P(), fontSize: 14.5, color: M.encre2, paddingHorizontal: 12, paddingTop: 10 },
  clinHaut: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingTop: 10 },
  clinScene: { borderRadius: R(10), borderWidth: 1, borderColor: M.sep, backgroundColor: M.fond2, padding: 4 },
  clinTitreChoisi: { ...P(), fontSize: 17, fontWeight: '800', color: M.encre },
  clinBouton: { borderRadius: R(8), borderWidth: 1, borderColor: M.bord, backgroundColor: M.fond3, paddingVertical: 11, alignItems: 'center' },
  clinBoutonFort: { backgroundColor: M.accent, borderColor: M.accent },
  clinBoutonTxt: { ...P(), fontSize: 15.5, fontWeight: '700', color: M.encre },
  clinSection: { ...P(), fontSize: 15, fontWeight: '800', color: M.accent, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 6 },
  clinListe: { flexShrink: 1, marginHorizontal: 12, borderWidth: 1, borderColor: M.sep, borderRadius: R(8), backgroundColor: M.fond2, marginBottom: 10 },
  clinGrille: { flexDirection: 'row', flexWrap: 'wrap', padding: 6, rowGap: 8 },
  clinCase: { aspectRatio: 1, padding: 4, borderRadius: R(6), borderWidth: 1, borderColor: 'transparent' },
  clinCaseOn: { borderWidth: 2, borderColor: M.accent, backgroundColor: '#EAF2FF' },
  clinApercu: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch', paddingTop: 8, borderTopWidth: 1, borderTopColor: M.sep },
  saisie: { flexDirection: 'row', alignItems: H.bulles ? 'center' : 'stretch', gap: 8, paddingHorizontal: 8, paddingTop: 2, paddingBottom: H.bulles ? 0 : 6, backgroundColor: 'transparent' },
  zoneSaisie: { flex: 1, minHeight: H.bulles ? 46 : 76, borderWidth: H.bulles ? 0 : 1, borderColor: M.bord, borderRadius: H.bulles ? 999 : 8, backgroundColor: '#FFFFFF', ...(H.bulles ? { shadowColor: '#1E56B8', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, justifyContent: 'center' } : { overflow: 'hidden' as const }) },
  petits: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4, paddingHorizontal: 4, paddingBottom: 3 },
  petit: { minWidth: 22, height: 20, borderRadius: 5, borderWidth: 1, borderColor: '#C6D6EE', backgroundColor: '#EAF1FB', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  petitTxt: { fontSize: 11, fontWeight: '900', color: '#1B3F8F' },
  btns: { width: 118, gap: 6 },
  // 21 novembre 2026 (Houari) : le volet des deux images posé sur la fenêtre, sans trait gris
  colonne: { width: H.bulles ? 78 : 96, alignItems: 'center', gap: 8, paddingBottom: 8, backgroundColor: 'transparent', marginTop: 8 },
  colonneOnglet: { alignSelf: 'stretch', height: 18, marginHorizontal: 8, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: H.bulles ? 'transparent' : M.teinte },
  colonneFermee: { width: 18, marginTop: 8, marginHorizontal: 4, marginBottom: 8, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: H.bulles ? 'transparent' : M.teinte },
  colCadre: { alignItems: 'center', gap: 3 },
  colClins: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, paddingVertical: 4 },
  envoiRond: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  etatBar: { paddingHorizontal: 12, paddingTop: 5, backgroundColor: H.bulles ? 'transparent' : M.outils2, borderTopWidth: H.bulles ? 0 : 1, borderTopColor: M.sep },
  etatTxt: { ...P(), fontSize: 13.5, color: M.encre2, textAlign: H.bulles ? 'center' : 'left' },
  clinBulleTexte: { marginTop: -24, maxWidth: '86%', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#1D2033', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  clinBulleQueue: { position: 'absolute', top: -11, left: '50%', marginLeft: -10, width: 20, height: 20, backgroundColor: '#FFFFFF', borderLeftWidth: 2, borderTopWidth: 2, borderColor: '#1D2033', transform: [{ rotate: '45deg' }] },
  clinBulleMot: { ...P(), fontSize: 22, fontWeight: '800', color: '#1D2033', textAlign: 'center' },
  clinBulleDate: { ...P(), fontSize: 13, color: '#8A94A6', textAlign: 'center', marginTop: 4 },
  clinPlein: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  tete: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8 },
  rond: { width: 40, height: 40, borderRadius: R(20), backgroundColor: H.retro ? 'rgba(255,255,255,0.22)' : M.carte, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: M.bord },
  titre: { ...P(), fontSize: 18, fontWeight: '900', color: M.barreTexte },
  sous: { ...P(), fontSize: 13, color: H.retro ? 'rgba(255,255,255,0.85)' : M.encre2 },
  rappel: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 12, paddingHorizontal: 12, paddingVertical: 7, borderRadius: R(12), backgroundColor: M.rappelFond },
  rappelTxt: { ...P(), fontSize: 12.5, fontWeight: '800', color: M.rappelTexte, flex: 1 },
  epingles: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: R(14), backgroundColor: M.surface, borderWidth: 1, borderColor: M.bord },
  rangee: { maxWidth: '82%', marginTop: 8 },
  droite: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  gauche: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  ditAuteur: { ...P(), fontSize: 13, fontWeight: '800', color: M.accent, marginBottom: 3, marginLeft: 6 },
  bulleMoi: { borderBottomRightRadius: R(6) },
  bulleLui: { backgroundColor: M.bulleLui, borderBottomLeftRadius: R(6), borderWidth: 1, borderColor: M.bord },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3, paddingHorizontal: 6 },
  heure: { ...P(), fontSize: 11.5, color: M.pale },
  chiffreLigne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 20 },
  chiffreTxt: { ...P(), fontSize: 12, color: M.pale, textAlign: 'center' },
  vu: { ...P(), alignSelf: 'flex-end', fontSize: 11.5, fontWeight: '700', color: M.accent, marginTop: 2, marginRight: 8 },
  reacs: { ...P(), fontSize: 13, color: M.encre2 },
  systeme: { ...P(), alignSelf: 'center', fontSize: 13.5, color: M.encre2, marginVertical: 6, textAlign: 'center' },
  wizzLigne: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: R(999), backgroundColor: M.rappelFond, marginVertical: 6 },
  wizzTxt: { ...P(), fontSize: 14, fontWeight: '800', color: M.rappelTexte },
  carteSpe: { alignSelf: 'stretch', marginVertical: 6, padding: 14, borderRadius: R(20), backgroundColor: M.surface, borderWidth: 2, borderColor: '#C8D3E1' },
  carteKicker: { ...P(), fontSize: 12, fontWeight: '900', letterSpacing: 1.2, color: M.accent },
  carteTitre: { ...P(), fontSize: 17, fontWeight: '800', color: M.encre, marginTop: 4 },
  carteAuteur: { ...P(), fontSize: 13, color: M.pale, marginTop: 2 },
  dispoBtn: { flex: 1, borderRadius: R(14), paddingVertical: 11, alignItems: 'center' },
  dispoTxt: { ...P(), fontSize: 15, fontWeight: '900' },
  dispoListe: { ...P(), fontSize: 14, fontWeight: '700', color: '#15803D', marginTop: 8 },
  erreur: { ...P(), color: M.danger, fontWeight: '800', fontSize: 14, textAlign: 'center', paddingHorizontal: 16, paddingTop: 6 },
  repond: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 8, marginTop: 6, padding: 10, borderRadius: H.bulles ? 14 : 8, backgroundColor: M.surface, borderWidth: H.bulles ? 0 : 1, borderColor: M.sep },
  citation: { borderLeftWidth: 3, borderLeftColor: M.accent, paddingLeft: 8, paddingVertical: 2, marginBottom: 6, borderRadius: R(4), backgroundColor: 'rgba(30,86,184,0.06)' },
  citAuteur: { ...P(), fontSize: 12.5, fontWeight: '900', color: M.accent },
  citTexte: { ...P(), fontSize: 13.5, color: M.encre2 },
  plus: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: M.surface, borderTopLeftRadius: R(22), borderTopRightRadius: R(22) },
  action: { flex: 1, alignItems: 'center', gap: 6 },
  actionIc: { width: 48, height: 48, borderRadius: R(16), alignItems: 'center', justifyContent: 'center' },
  actionTxt: { ...P(), fontSize: 13, fontWeight: '800', color: M.encre, textAlign: 'center' },
  icone: { width: 42, height: 42, borderRadius: R(21), alignItems: 'center', justifyContent: 'center' },
  champ: { ...P(), flex: 1, minHeight: 42, maxHeight: 120, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 8, fontSize: 17, color: M.encre, letterSpacing: 0 },
  envoi: { width: 42, height: 42, borderRadius: R(21), backgroundColor: M.accent, alignItems: 'center', justifyContent: 'center' },
  voile: { flex: 1, backgroundColor: 'rgba(20,24,45,0.45)', justifyContent: 'center', padding: 24 },
  // 21 novembre 2026 (Houari) : les fenêtres restent à taille de fenêtre sur iPad et Mac, avec la même ombre que les autres
  boite: { alignSelf: 'center', width: '100%', maxWidth: 420, backgroundColor: M.surface, borderRadius: R(26), padding: 20, gap: 10, alignItems: 'center', shadowColor: '#1D2033', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  boiteTitre: { ...P(), fontSize: 20, fontWeight: '900', color: M.encre, textAlign: 'center' },
  boiteExtrait: { ...P(), fontSize: 16, fontWeight: '800', color: M.rappelTexte, textAlign: 'center' },
  boiteTexte: { ...P(), fontSize: 15.5, color: M.encre2, textAlign: 'center', lineHeight: 22 },
  boiteBtn: { alignSelf: 'stretch', borderRadius: R(16), paddingVertical: 14, alignItems: 'center' },
  boiteBtnTxt: { ...P(), fontSize: 16.5, fontWeight: '900' },
  reac: { width: 46, height: 46, borderRadius: R(23), backgroundColor: M.doux, alignItems: 'center', justifyContent: 'center' },
  menuLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch', paddingVertical: 9, paddingHorizontal: 8, borderRadius: R(14) },
  menuIcone: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  retroFenetre: { marginHorizontal: 8, marginTop: 8, backgroundColor: M.surface, borderWidth: 1, borderColor: M.bord, borderRadius: 3 },
  retroLigne: { alignSelf: 'stretch', marginTop: 8 },
  retroDit: { ...P(), fontSize: 13.5, color: M.encre2, fontWeight: '700' },
  retroCorps: { paddingLeft: 14, paddingTop: 2 },
  envoiRetro: { width: undefined, paddingHorizontal: 14, borderRadius: 3, borderWidth: 1, borderColor: '#3C6BBF', backgroundColor: '#E3ECFA' },
  retroEnvoyer: { ...P(), fontSize: 14, fontWeight: '800', color: M.encre },
  menuTxt: { ...P(), fontSize: 16.5, fontWeight: '800', color: M.encre },
}));
