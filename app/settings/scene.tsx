/**
 * Ta scene (vague 44, refondue le 14 octobre 2026 pour la presentation).
 * - En haut, l'apercu fidele de ton en-tete d'accueil (la scene, ton personnage, la salutation, le fondu),
 *   anime si la scene l'est, avec ses reperes (Animee, Son, Premium) et le bouton Ecouter son ambiance.
 * - Une legende courte des reperes, puis les filtres rapides (Toutes, Animees, Gratuites) et les packs.
 * - La galerie rangee par pack (titre, phrase, nombre de scenes), en grille de deux colonnes : nom et phrase
 *   en entier, badges Animee, Son, Premium (cadenas), Nouveau, et la coche sur ta scene.
 *   Une seule video joue a la fois (presentation.ts, vignetteQuiJoue) ; image fixe si « Reduire les animations ».
 * - « Change a chaque ouverture » (Premium) : chaque pack en ligne, son nombre de scenes, et les scenes du pack
 *   qui tourne sous ton choix.
 * - La carte « Animation et son » (memes reglages).
 * - En bas, la scene selectionnee (vignette, nom, condition) et le bouton « Choisir cette scene » (ou Debloquer).
 * - 15 octobre : quand tu descends dans la galerie, l'apercu reste visible : un bandeau compact colle en haut
 *   (la scene, ton personnage, la salutation, en reduction fidele), mis a jour au toucher d'une vignette ;
 *   un toucher sur le bandeau remonte a l'apercu en grand.
 * - 19 octobre : presentation refaite pour etre evidente (maquette _propositions/scene_reglage_2026-10-19/).
 *   Sur la premiere vue, sans defiler : l'apercu anime, le nom de la scene, puis « Ambiance sonore »
 *   (Bruitage et Musique en pastilles, chacune avec son bouton Ecouter, et Sans son / Sans musique).
 *   Chaque pack qui peut tourner a sa ligne « Change a chaque ouverture » sous son titre (Voyages en tete).
 *   Une scene verrouillee porte sur son image la facon de la debloquer (themeCondition).
 *   La legende des reperes et le rappel de rotation sont retires. Ancienne version :
 *   _archive_ancien_design_2026-10-09/scene_reglage_2026-10-19/scene.tsx. Memes donnees, memes regles.
 * Toutes les donnees viennent des registres (lib/v2/espace/presentation.ts). La logique (choix, Premium, rotation)
 * est celle de la vague 44. Remplace aussi l'ancienne page /themes (app/themes.tsx renvoie ici).
 * 27 octobre 2026 (maquette choisie « Ta scène C, grille magazine ») : en haut un mini telephone qui montre ton
 * accueil reel (la scene, ton personnage, ta salutation) avec, a cote, le nom de la scene et un mini lecteur du son
 * (musique et bruitage actuels, lecture, Changer ouvre le choix des sons d'avant dans une feuille) ; dessous les
 * filtres en pilules pastel avec leur nombre ; puis une seule grille de deux colonnes de vignettes hautes (badge
 * Animée, cadenas, coche et contour sur ta scene). Toucher une vignette la choisit (verrouillee : l'offre Premium,
 * comme l'ancien bouton du bas, retire). La rotation (Change a chaque ouverture) et l'animation restent en bas.
 * Ancienne version : _archive_ancien_design_2026-10-09/maquettes_choisies_2026-10-27/app/settings/scene.tsx.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import Svg, { Path } from 'react-native-svg';
import { notificationAsync, NotificationFeedbackType, selectionAsync } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Card, EspaceScreen, Icon, Segmented, ToggleRow } from '@/components/yoroi/v2/espace/ui';
import { isSceneLocked } from '@/components/yoroi/v2/espace/Pickers';
import { SceneHero } from '@/components/yoroi/v2/accueil/Scene';
import { P, P_CLAIR } from '@/components/yoroi/livePalette';
import { useEspace } from '@/lib/v2/espace/useEspace';
import { useIdentite } from '@/lib/v2/espace/useIdentite';
import { usePremium } from '@/context/PremiumContext';
import { themeById, themeCondition } from '@/lib/v2/dojo/personnages';
import type { SceneId, SceneRotation } from '@/lib/v2/espace';
import { ouvrirPaywall } from '@/lib/v2/premium/sources';
import { AMBIANCES, MUSIQUES, aUneVersionAnimee, sceneAnimee, type SonScene } from '@/lib/v2/espace/scenesAnimees';
import { VOLUMES, useReglagesSon } from '@/lib/v2/espace/sonScene';
import { VideoScene, useEcranVisible, useReduireAnimations, useVideoDeScene } from '@/components/yoroi/v2/accueil/SceneAnimee';
import {
  ficheScene,
  filtresGalerie,
  sectionsGalerie,
  scenesQuiTournent,
  sonConseille,
  vignetteQuiJoue,
  type FiltreGalerie,
} from '@/lib/v2/espace/presentation';
import { LANG, traduire } from '@/lib/i18n/tr';

const MARGE = 22;
const ECART = 12;
/** fond translucide des badges poses sur l'image */
const VOILE_BADGE = 'rgba(20,23,32,0.72)';

/** Comment debloquer une scene, en court pour une vignette (le texte vient de themeCondition) */
function conditionCourte(id: SceneId): string {
  const t = themeCondition(themeById(id));
  if (!t) return traduire('Avec Premium');
  return t.replace(' dans le Dojo', '').replace(', ou avec Premium', ', ou Premium').replace(/^À (\d+) jours/, '$1 jours');
}

type ChoixRotation = 'fixe' | SceneRotation;
const ROTATIONS: { key: ChoixRotation; label: string; sub: string }[] = [
  { key: 'fixe', label: traduire('Non'), sub: traduire('Ta scène reste en place') },
  { key: 'classique', label: traduire('Classique'), sub: traduire('Salle, parc, ville, mer et désert') },
  { key: 'nature', label: traduire('Nature et ville'), sub: traduire('Plage, forêt, désert et buildings') },
  { key: 'voyages', label: traduire('Pack Voyages'), sub: traduire('Tokyo, Paris, désert, neige et étoiles, animées') },
  { key: 'samourai', label: traduire('Samouraï'), sub: traduire('Katanas, armures et châteaux') },
  { key: 'lanternes', label: traduire('Lanternes de nuit'), sub: traduire('Ruelles et auberges de nuit') },
  { key: 'toutes', label: traduire('Toutes'), sub: traduire('Tous les packs mélangés') },
];

// ── Petits pictos des badges ─────────────────────────────────────────────

function PictoLecture({ size = 10, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 4.5v15l12.5-7.5z" fill={color} />
    </Svg>
  );
}

function PictoSon({ size = 12, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

type Repere = 'animee' | 'son' | 'premium' | 'annuel' | 'nouveau';

/** Un badge, sur l'image (sombre translucide) ou dans la legende */
function Badge({ type, surImage = true }: { type: Repere; surImage?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const nouveau = type === 'nouveau';
  const bg = nouveau ? c.goldLight : surImage ? VOILE_BADGE : '#2A2E3A';
  const fg = nouveau ? '#1D2029' : '#FFFFFF';
  const label = type === 'animee' ? traduire('Animée') : type === 'son' ? 'Son' : type === 'premium' ? traduire('Premium') : type === 'annuel' ? traduire('Annuel') : traduire('Nouveau');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: bg }}>
      {type === 'animee' ? <PictoLecture size={9} color={c.goldLight} /> : null}
      {type === 'son' ? <PictoSon size={11} color={c.goldLight} /> : null}
      {type === 'premium' || type === 'annuel' ? <Icon sticker="couronne" name="lock" size={10} color={c.goldLight} stroke={2.8} /> : null}
      <Ink size={11} weight="extraBold" color={fg} maxFontSizeMultiplier={1.2}>
        {label}
      </Ink>
    </View>
  );
}

/** La coche ronde de ta scene */
function Coche({ size = 26 }: { size?: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' }}>
      <Icon name="check" size={Math.round(size * 0.52)} color={c.onPrimary} stroke={3.2} />
    </View>
  );
}

// ── Ecouter l'ambiance de la scene selectionnee ──────────────────────────

/** 19 octobre : le son d'une pastille (« scene » : l'ambiance conseillee de la scene affichee) */
function sonDeCle(cle: string | null, scene: SceneId): { son: SonScene | null; ambiance: boolean } {
  if (!cle) return { son: null, ambiance: false };
  if (cle === 'amb:scene') return { son: sonConseille(scene).ambiance, ambiance: true };
  if (cle.startsWith('amb:')) return { son: AMBIANCES.find((a) => `amb:${a.id}` === cle) ?? null, ambiance: true };
  return { son: MUSIQUES.find((m) => `mus:${m.id}` === cle) ?? null, ambiance: false };
}

/** Ecouter un son sur cette page : une seule pastille joue a la fois, elle se tait quand la scene change */
function useEcoute(scene: SceneId) {
  const [cle, setCle] = useState<string | null>(null);
  const { son, ambiance } = sonDeCle(cle, scene);
  const [r] = useReglagesSon();
  const { visible } = useEcranVisible();
  const player = useAudioPlayer(son?.source ?? null);
  // une autre scene : on se tait
  useEffect(() => setCle(null), [scene]);
  useEffect(() => {
    try {
      player.loop = true;
      player.volume = Math.min(1, r.volume * (ambiance ? 1.3 : 1));
      if (cle && visible && son) player.play();
      else player.pause();
    } catch {
      // lecteur libere
    }
  }, [player, cle, visible, son, ambiance, r.volume]);
  useEffect(
    () => () => {
      try {
        player.pause();
      } catch {
        // deja libere
      }
    },
    [player],
  );
  return { enCours: son ? cle : null, basculer: (k: string) => setCle((v) => (v === k ? null : k)) };
}

export default function TaScene() {
  const { width: ecran, height: hauteurEcran } = useWindowDimensions();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const { espace, update } = useEspace();
  const { profile, armure } = useIdentite();
  const { isPremium, isAnnualPremium } = usePremium();
  const rankIndex = armure?.rank.index ?? 0;
  const reduire = useReduireAnimations();
  const { visible: ecranVisible } = useEcranVisible();

  // ta scene choisie a la main (avec la rotation, espace.scene est la scene tiree au lancement)
  const choisie: SceneId = espace.sceneFixe ?? espace.scene;
  const rotation: ChoixRotation = espace.sceneRotation ?? 'fixe';

  const [filtre, setFiltre] = useState<FiltreGalerie>('toutes');
  const filtres = useMemo(() => filtresGalerie(), []);
  // 27 octobre 2026 (grille magazine) : une seule grille, sans doublon, dans l'ordre des univers
  const scenes = useMemo(() => Array.from(new Set(sectionsGalerie(filtre).flatMap((s) => s.scenes))), [filtre]);
  // l'univers de chaque scene : le titre de sa section dans la galerie complete
  const universDe = useMemo(() => new Map(sectionsGalerie('toutes').flatMap((s) => s.scenes.map((id) => [id, s.titre] as const))), []);
  const [focus, setFocus] = useState<SceneId>(choisie);
  // ta scene change (choix fait ici ou ailleurs) : l'apercu la suit
  useEffect(() => setFocus(choisie), [choisie]);
  const [feuilleSon, setFeuilleSon] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  // 15 octobre : le bandeau d'apercu compact apparait des que l'apercu du haut sort a moitie de l'ecran
  const insets = useSafeAreaInsets();
  const seuilBandeau = useRef(Number.POSITIVE_INFINITY);
  const bandeauRef = useRef(false);
  const [bandeau, setBandeau] = useState(false);
  const surDefilement = useCallback(
    (y: number) => {
      mesurerRef.current();
      const b = y > seuilBandeau.current;
      if (b !== bandeauRef.current) {
        bandeauRef.current = b;
        setBandeau(b);
      }
    },
    [],
  );
  const mesurerRef = useRef<() => void>(() => {});

  const fiche = ficheScene(focus);
  const verrou = isSceneLocked(focus, rankIndex, isPremium, isAnnualPremium);
  const condition = themeCondition(themeById(focus));
  const estChoisie = focus === choisie && rotation === 'fixe';
  const apercuJoue = useVideoDeScene(focus) != null;

  // ── quelle vignette animee est visible (une seule video joue a la fois) ──
  const refsAnimees = useRef<Map<SceneId, View>>(new Map());
  const [visibles, setVisibles] = useState<SceneId[]>([]);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mesurer = useCallback(() => {
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => {
      const ids = Array.from(refsAnimees.current.entries());
      if (!ids.length) {
        setVisibles((old) => (old.length ? [] : old));
        return;
      }
      const vus: { id: SceneId; y: number }[] = [];
      let restants = ids.length;
      ids.forEach(([id, v]) => {
        const fin = (y: number, h: number) => {
          const milieu = y + h / 2;
          if (h > 0 && milieu > 60 && milieu < hauteurEcran - 150) vus.push({ id, y });
          restants -= 1;
          if (restants === 0) {
            const tri = vus.sort((a, b) => a.y - b.y).map((x) => x.id);
            setVisibles((old) => (old.join() === tri.join() ? old : tri));
          }
        };
        try {
          v.measureInWindow((_x, y, _w, h) => fin(y, h));
        } catch {
          fin(0, 0);
        }
      });
    }, 140);
  }, [hauteurEcran]);
  useEffect(() => {
    mesurer();
    return () => {
      if (minuteur.current) clearTimeout(minuteur.current);
    };
  }, [filtre, mesurer]);
  mesurerRef.current = mesurer;
  const joueVignette = ecranVisible ? vignetteQuiJoue({ focus, visibles, apercuJoue, reduire }) : null;

  /**
   * 27 octobre 2026 (grille magazine) : toucher une vignette la choisit. Meme logique que l'ancien bouton
   * « Choisir cette scène » : verrouillee, l'offre Premium s'ouvre (la scene reste montree en apercu en haut).
   */
  const toucher = (id: SceneId) => {
    selectionAsync().catch(() => {});
    setFocus(id);
    if (isSceneLocked(id, rankIndex, isPremium, isAnnualPremium)) {
      ouvrirPaywall('scenes');
      return;
    }
    if (id === choisie && rotation === 'fixe') return;
    update({ scene: id }).catch(() => {});
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  };

  const choisirRotation = (v: ChoixRotation) => {
    selectionAsync().catch(() => {});
    if (v === 'fixe') {
      update({ sceneRotation: undefined }).catch(() => {});
      return;
    }
    if (!isPremium) {
      ouvrirPaywall('scenes');
      return;
    }
    update({ sceneRotation: v }).catch(() => {});
  };

  const changerFiltre = (f: FiltreGalerie) => {
    selectionAsync().catch(() => {});
    setFiltre(f);
  };

  const apercuW = ecran - 2 * MARGE;
  const carteW = Math.floor((ecran - 2 * MARGE - ECART) / 2);
  const vignetteH = Math.round(carteW * 0.9);
  const photo = espace.identite === 'photo' ? profile?.profile_photo ?? null : null;
  const prenom = profile?.name?.trim().split(' ')[0] || null;

  const etiquette =
    focus !== choisie && verrou
      ? traduire('Aperçu, à débloquer')
      : focus === choisie && rotation !== 'fixe'
        ? traduire('Ta scène, elle change à chaque ouverture')
        : traduire('Sur ton accueil');

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
    <EspaceScreen title={traduire("Ta scène")} gap={0} scrollRef={scrollRef} onScrollY={surDefilement}>
      {/* 1. en haut : le mini telephone (ton accueil reel, en reduction), le nom de la scene et le mini lecteur du son */}
      <LinearGradient
        colors={[P.poidsFond, P.poidsFond2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        onLayout={(e) => (seuilBandeau.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height * 0.55)}
        style={{ marginTop: 8, borderRadius: 28, padding: 16, flexDirection: 'row', gap: 16, alignItems: 'center' }}
      >
        <MiniTelephone ecran={ecran} scene={focus} prenom={prenom} personnage={espace.personnage} rankIndex={rankIndex} photo={photo} />
        <View style={{ flex: 1, gap: 6 }}>
          <Ink size={11.5} weight="black" color={P.accentText} style={{ letterSpacing: 1.6 }} numberOfLines={2}>
            {etiquette.toLocaleUpperCase()}
          </Ink>
          <Ink size={20} weight="black" style={{ lineHeight: 23 }} numberOfLines={3}>
            {traduire(fiche.nom)}
          </Ink>
          <Ink size={12.5} weight="bold" color={P.ink2} numberOfLines={3}>
            {verrou && condition ? condition : traduire(fiche.phrase)}
          </Ink>
          {verrou && focus !== choisie ? (
            <Pressable onPress={() => ouvrirPaywall('scenes')} accessibilityRole="button" style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 2, height: 34, paddingHorizontal: 14, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: pressed ? P.primaryPressed : P.primary })}>
              <Icon sticker="couronne" name="lock" size={12} color={P.onPrimary} stroke={2.6} />
              <Ink size={12.5} weight="black" color={P.onPrimary}>
                {fiche.annuel ? traduire('Voir l’abonnement annuel') : traduire('Débloquer')}
              </Ink>
            </Pressable>
          ) : null}
          <MiniLecteur scene={focus} coupe={feuilleSon} onChanger={() => setFeuilleSon(true)} />
        </View>
      </LinearGradient>

      {/* 2. les filtres en pilules pastel, avec le nombre de scenes */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -MARGE, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: MARGE, paddingVertical: 6, gap: 8 }}>
        {filtres.map((f) => {
          const on = f.key === filtre;
          return (
            <Pressable
              key={f.key}
              onPress={() => changerFiltre(f.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={traduire("{0}, {1} scènes", traduire(f.label), f.nombre)}
              style={({ pressed }) => ({ height: 36, paddingHorizontal: 14, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: on ? P.primary : pressed ? P.line2 : P.white, ...(on ? {} : OMBRE_PILULE) })}
            >
              <Ink size={13} weight="black" color={on ? P.onPrimary : P.ink2}>
                {traduire(f.label)}
              </Ink>
              <Ink size={13} weight="black" color={on ? P.onPrimary : P.muted}>
                {f.nombre}
              </Ink>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 3. la grille magazine : deux colonnes de vignettes hautes */}
      <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', columnGap: ECART, rowGap: 16 }}>
        {scenes.map((id) => (
          <Vignette
            key={id}
            id={id}
            univers={universDe.get(id) ?? ''}
            largeur={carteW}
            hauteur={vignetteH}
            tienne={id === choisie}
            vue={id === focus && id !== choisie}
            locked={isSceneLocked(id, rankIndex, isPremium, isAnnualPremium)}
            joue={joueVignette === id}
            onPress={() => toucher(id)}
            refAnimee={
              aUneVersionAnimee(id)
                ? (v) => {
                    if (v) refsAnimees.current.set(id, v);
                    else refsAnimees.current.delete(id);
                  }
                : undefined
            }
            onLayoutAnimee={aUneVersionAnimee(id) ? mesurer : undefined}
          />
        ))}
      </View>

      {/* la scene qui change a chaque ouverture (Premium) */}
      <View style={{ marginTop: 24 }}>
        <Card>
          <View style={{ padding: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Ink size={17} weight="black" tight>
                  {traduire("Change à chaque ouverture, tous les choix")}</Ink>
                <Ink size={13} color={c.textSecondary}>
                  {traduire("Une scène du pack au hasard à chaque ouverture, et quand tu reviens après 30 minutes. Jamais deux fois de suite.")}</Ink>
              </View>
              {!isPremium ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 24, paddingHorizontal: 9, borderRadius: 12, backgroundColor: P.tuileSableFond }}>
                  <Icon sticker="couronne" name="lock" size={11} color={P.tuileSableTexte} stroke={2.6} />
                  <Ink size={11} weight="extraBold" color={P.tuileSableTexte}>
                    {traduire("Premium")}</Ink>
                </View>
              ) : null}
            </View>
            {/* 14 octobre : l'etat reel, pour ne jamais avoir l'air de marcher sans marcher */}
            {!isPremium && rotation !== 'fixe' ? (
              <Pressable onPress={() => ouvrirPaywall('scenes')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.fillSoft }}>
                <Icon sticker="couronne" name="lock" size={16} color={c.goldDeep} stroke={2.4} />
                <Ink size={13} weight="bold" color={c.ink} style={{ flex: 1 }}>
                  {traduire("Premium n’est pas actif : la scène qui change à chaque ouverture s’arrête. Touche ici pour voir Premium.")}</Ink>
              </Pressable>
            ) : !isPremium ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.fillSoft }}>
                <Icon sticker="couronne" name="lock" size={16} color={c.goldDeep} stroke={2.4} />
                <Ink size={13} weight="bold" color={c.textSecondary} style={{ flex: 1 }}>
                  {traduire("Réservé à Premium : touche un pack pour voir l’offre.")}</Ink>
              </View>
            ) : rotation !== 'fixe' && espace.sceneFixe ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: c.fillSoft }}>
                <Icon name="check" size={16} color={c.accent} stroke={2.6} />
                <Ink size={13} weight="bold" color={c.ink} style={{ flex: 1 }}>
                  {traduire("Actif. En ce moment : {0}. La prochaine sera différente.", traduire(ficheScene(espace.scene).nom))}
                </Ink>
              </View>
            ) : null}
            <View style={{ gap: 8 }}>
              {ROTATIONS.map((r) => (
                <LignePack key={r.key} r={r} on={r.key === rotation} choisie={choisie} enCours={espace.scene} onPress={() => choisirRotation(r.key)} />
              ))}
            </View>
          </View>
        </Card>
      </View>

      {/* 13 octobre : la scene animee */}
      <View style={{ marginTop: 16 }}>
        <Animation scene={focus} />
      </View>
    </EspaceScreen>

      {/* 15 octobre : l'apercu reste visible quand tu descends, en bandeau compact colle en haut */}
      {bandeau ? (
        <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: insets.top + 6, paddingHorizontal: MARGE, paddingBottom: 10, backgroundColor: c.background, borderBottomWidth: 1, borderColor: c.divider, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 }}>
          <Pressable
            onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
            accessibilityRole="button"
            accessibilityLabel={traduire("Aperçu de ton accueil avec la scène {0}. Toucher pour le revoir en grand", traduire(fiche.nom))}
            style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
          >
            <ApercuCompact largeur={apercuW} scene={focus} prenom={prenom} personnage={espace.personnage} rankIndex={rankIndex} photo={photo} />
            <View pointerEvents="none" style={{ position: 'absolute', top: 8, right: 8, flexDirection: 'row', gap: 6 }}>
              {verrou ? <Badge type={fiche.annuel ? 'annuel' : 'premium'} /> : null}
              {estChoisie ? <Coche size={22} /> : null}
            </View>
          </Pressable>
        </Animated.View>
      ) : null}

      {/* « Changer » du mini lecteur : le choix des sons d'avant (bruitage, musique, volume), dans une feuille */}
      <Modal visible={feuilleSon} transparent animationType="fade" onRequestClose={() => setFeuilleSon(false)}>
        <Pressable onPress={() => setFeuilleSon(false)} style={{ flex: 1, backgroundColor: 'rgba(16,19,27,0.45)', justifyContent: 'flex-end' }} accessibilityLabel={traduire("Fermer")}>
          <Animated.View entering={SlideInDown.duration(260)}>
            <Pressable onPress={() => {}} style={{ backgroundColor: P.paper, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 10, paddingHorizontal: MARGE, paddingBottom: insets.bottom + 18 }}>
              <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: P.pastelEteint }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 14 }}>
                <Ink size={24} weight="black" tight accessibilityRole="header">
                  {traduire("Ambiance sonore")}</Ink>
                <Pressable onPress={() => setFeuilleSon(false)} accessibilityRole="button" accessibilityLabel={traduire("Fermer")} hitSlop={6} style={({ pressed }) => ({ height: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: pressed ? P.primaryPressed : P.primary, alignItems: 'center', justifyContent: 'center' })}>
                  <Ink size={15} weight="black" color={P.onPrimary}>
                    OK
                  </Ink>
                </Pressable>
              </View>
              <AmbianceSonore scene={focus} sansTitre />
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    </View>
  );
}

/** Ombre douce des pilules blanches (maquette : 0 4 12 rgba(29,32,51,0.05)) */
const OMBRE_PILULE = { shadowColor: '#1D2033', shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1 };

/** Hauteur de la scene de l'accueil reproduite dans le mini telephone (meme cadrage que le bandeau) */
const HAUTEUR_SCENE_MINI = 236;

/**
 * 27 octobre 2026 (maquette Ta scene C) : le mini telephone. Dedans, l'en tete de ton accueil reel en reduction
 * (la scene, ton personnage, ta salutation, anime si la scene l'est), puis Ton poids et tes outils, esquisses.
 */
function MiniTelephone({ ecran, scene, prenom, personnage, rankIndex, photo }: { ecran: number; scene: SceneId; prenom: string | null; personnage: string; rankIndex: number; photo: string | null }) {
  const interieur = 112 - 8 - 12;
  const s = interieur / ecran;
  return (
    <View style={{ width: 112, height: 188, borderRadius: 22, backgroundColor: P.cadre, padding: 4, shadowColor: '#1D2033', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 6 }} accessible accessibilityLabel={traduire("Aperçu de ton accueil avec la scène {0}", traduire(ficheScene(scene).nom))}>
      <View style={{ flex: 1, borderRadius: 18, overflow: 'hidden', backgroundColor: P.paper, paddingTop: 10, paddingHorizontal: 6, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: P.primary }} />
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: P.ink }} />
        </View>
        <View style={{ height: Math.round(HAUTEUR_SCENE_MINI * s), borderRadius: 10, overflow: 'hidden', backgroundColor: P.line2 }}>
          <View style={{ position: 'absolute', left: 0, top: 0, width: ecran, height: HAUTEUR_SCENE_MINI, transform: [{ scale: s }], transformOrigin: 'top left' } as object}>
            <SceneHero apercu largeur={ecran} top={14} scene={scene} name={prenom} personnage={personnage} rankIndex={rankIndex} photo={photo} />
          </View>
        </View>
        <LinearGradient colors={[P.poidsFond, P.poidsFond2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 40, borderRadius: 10 }} />
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <View style={{ flex: 1, height: 30, borderRadius: 8, backgroundColor: P.tuileOr }} />
          <View style={{ flex: 1, height: 30, borderRadius: 8, backgroundColor: P.tuileMentheFond }} />
        </View>
      </View>
    </View>
  );
}

/** Le nom d'un reglage de son, pour le mini lecteur */
function nomBruitage(id: string): string {
  if (id === 'aucune') return traduire('Sans bruitage');
  if (id === 'scene') return traduire('Selon la scène');
  return traduire(AMBIANCES.find((a) => a.id === id)?.nom ?? id);
}
function nomMusique(id: string): string {
  if (id === 'aucune') return traduire('Sans musique');
  return traduire(MUSIQUES.find((m) => m.id === id)?.nom ?? id);
}

/**
 * Le mini lecteur (maquette Ta scene C) : la musique et le bruitage de ton accueil, un rond lecture pour les
 * ecouter ici, et « Changer » qui ouvre le choix des sons. Il se tait quand la feuille des sons est ouverte.
 */
function MiniLecteur({ scene, coupe, onChanger }: { scene: SceneId; coupe: boolean; onChanger: () => void }) {
  const [r] = useReglagesSon();
  const ecoute = useEcoute(scene);
  const cle = r.musique !== 'aucune' ? `mus:${r.musique}` : r.ambiance !== 'aucune' ? `amb:${r.ambiance}` : null;
  const joue = !!cle && ecoute.enCours === cle;
  useEffect(() => {
    if (coupe && ecoute.enCours) ecoute.basculer(ecoute.enCours);
  }, [coupe, ecoute]);
  return (
    <View style={{ marginTop: 6, backgroundColor: P.white, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable
        onPress={() => {
          if (!cle) return onChanger();
          selectionAsync().catch(() => {});
          ecoute.basculer(cle);
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ selected: joue }}
        accessibilityLabel={!cle ? traduire('Choisir un son') : joue ? traduire('Arrêter l’ambiance') : traduire('Écouter l’ambiance')}
        style={({ pressed }) => ({ width: 30, height: 30, borderRadius: 15, backgroundColor: pressed ? P.primaryPressed : P.primary, alignItems: 'center', justifyContent: 'center' })}
      >
        {joue ? <View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: P.onPrimary }} /> : <PictoLecture size={11} color={P.onPrimary} />}
      </Pressable>
      <View style={{ flex: 1 }}>
        <Ink size={12} weight="black" numberOfLines={1}>
          {nomMusique(r.musique)}
        </Ink>
        <Ink size={11} weight="bold" color={P.ink2} numberOfLines={1}>
          {nomBruitage(r.ambiance)}
        </Ink>
      </View>
      <Pressable onPress={onChanger} hitSlop={10} accessibilityRole="button" accessibilityLabel={traduire('Changer le son de ton accueil')}>
        <Ink size={12} weight="black" color={P.accentText}>
          {traduire('Changer')}
        </Ink>
      </Pressable>
    </View>
  );
}

/**
 * Bandeau compact : l'en-tete d'accueil en reduction fidele. La scene garde la largeur qui conserve son cadrage
 * vertical (au plus 515 points avant reduction), le personnage et la salutation sont donc places exactement comme
 * en grand ; le ciel du haut est rogne (40 points) pour garder le bandeau bas.
 */
const HAUTEUR_SCENE_BANDEAU = 236;
const ROGNE_HAUT = 40;

/** L'apercu en reduction : la meme scene, le meme personnage, la meme salutation, en image fixe */
function ApercuCompact({ largeur, scene, prenom, personnage, rankIndex, photo }: { largeur: number; scene: SceneId; prenom: string | null; personnage: string; rankIndex: number; photo: string | null }) {
  const s = Math.max(0.56, largeur / 515);
  const w = largeur / s;
  return (
    <View style={{ width: largeur, height: Math.round((HAUTEUR_SCENE_BANDEAU - ROGNE_HAUT) * s), borderRadius: 18, overflow: 'hidden', backgroundColor: P.paper }}>
      <View style={{ position: 'absolute', left: 0, top: -ROGNE_HAUT * s, width: w, height: HAUTEUR_SCENE_BANDEAU, transform: [{ scale: s }], transformOrigin: 'top left' } as object}>
        <SceneHero apercu sansVideo largeur={w} top={14} scene={scene} name={prenom} personnage={personnage} rankIndex={rankIndex} photo={photo} />
      </View>
    </View>
  );
}

/**
 * Une vignette de la grille magazine (27 octobre 2026) : image haute (ou sa video), badge Animée, cadenas pour
 * une scene a debloquer, coche et contour sur ta scene ; dessous le nom et l'univers (ou la facon de la debloquer).
 */
function Vignette({
  id,
  univers,
  largeur,
  hauteur,
  tienne,
  vue,
  locked,
  joue,
  onPress,
  refAnimee,
  onLayoutAnimee,
}: {
  id: SceneId;
  /** le titre de l'univers (la section de la galerie) */
  univers: string;
  largeur: number;
  hauteur: number;
  tienne: boolean;
  /** montree en apercu en haut sans etre ta scene (une scene a debloquer touchee) */
  vue: boolean;
  locked: boolean;
  joue: boolean;
  onPress: () => void;
  refAnimee?: (v: View | null) => void;
  onLayoutAnimee?: () => void;
}) {
  const s = ficheScene(id);
  const video = joue ? sceneAnimee(id)?.video ?? null : null;
  const reperes = [s.animee ? traduire('animée') : '', s.son ? traduire('avec son') : '', locked ? (s.annuel ? traduire('avec l’abonnement annuel') : traduire('avec Premium')) : '', s.nouveau ? traduire('nouvelle') : '', tienne ? traduire('ta scène') : '']
    .filter(Boolean)
    .join(', ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={traduire("Scène {0}{1}", traduire(s.nom), reperes ? `, ${reperes}` : '')}
      accessibilityState={{ selected: tienne }}
      style={({ pressed }) => ({ width: largeur, opacity: pressed ? 0.9 : 1 })}
    >
      <View ref={refAnimee} onLayout={onLayoutAnimee} style={{ height: hauteur, borderRadius: 22, overflow: 'hidden', backgroundColor: P.line2 }}>
        <Image source={s.image} style={{ width: '100%', height: '100%' }} contentFit="cover" recyclingKey={id} transition={120} />
        {video != null ? <VideoScene key={id} source={video} joue style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} /> : null}
        {s.animee ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 10, height: 24, paddingHorizontal: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.92)', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <PictoLecture size={8} color={P_CLAIR.accent} />
            <Ink size={11} weight="black" color={P_CLAIR.accent} maxFontSizeMultiplier={1.2}>
              {traduire('Animée')}
            </Ink>
          </View>
        ) : s.nouveau ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 10 }}>
            <Badge type="nouveau" />
          </View>
        ) : null}
        {tienne ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 10, right: 10 }}>
            <Coche size={26} />
          </View>
        ) : locked ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 10, right: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: P_CLAIR.tuileSableFond, alignItems: 'center', justifyContent: 'center' }}>
            <Icon sticker="couronne" name="lock" size={12} color={P_CLAIR.tuileSableTexte} stroke={2.6} />
          </View>
        ) : null}
        {/* le contour de ta scene (3 points, bleu nuit), ou plus fin sur la scene montree en apercu */}
        {tienne || vue ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 22, borderWidth: tienne ? 3 : 2, borderColor: tienne ? P.accent : P.pastelCiel }} /> : null}
      </View>
      <Ink size={13.5} weight="black" style={{ marginTop: 7, paddingHorizontal: 2 }} numberOfLines={1}>
        {traduire(s.nom)}
      </Ink>
      <Ink size={11.5} weight="bold" color={locked ? P.tuileSableTexte : P.ink2} style={{ paddingHorizontal: 2 }} numberOfLines={1}>
        {locked ? conditionCourte(id) : traduire(univers)}
      </Ink>
    </Pressable>
  );
}

/** Une ligne de pack dans « Change a chaque ouverture » : trois vignettes, nom, nombre de scenes, et ses scenes si choisi */
function LignePack({ r, on, choisie, enCours, onPress }: { r: { key: ChoixRotation; label: string; sub: string }; on: boolean; choisie: SceneId; enCours: SceneId; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const scenes = r.key === 'fixe' ? [choisie] : scenesQuiTournent(r.key);
  const apercu = scenes.slice(0, 3);
  const sub = r.key === 'fixe' ? `${r.sub}${LANG === 'fr' ? ' : ' : ': '}${traduire(ficheScene(choisie).nom)}` : traduire("{0} scènes. {1}", scenes.length, r.sub);
  return (
    <View style={{ borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? c.accent : c.border, backgroundColor: c.surface, overflow: 'hidden' }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${r.key === 'fixe' ? traduire('Toujours ta scène') : traduire('Pack {0}', r.label)}, ${sub}`}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, backgroundColor: pressed ? c.fillSoft : 'transparent' })}
      >
        <View style={{ width: 76, height: 46 }}>
          {apercu.map((id, i) => (
            <Image
              key={id}
              source={ficheScene(id).image}
              contentFit="cover"
              style={{ position: 'absolute', left: apercu.length === 1 ? 0 : i * 14, top: 0, width: apercu.length === 1 ? 76 : 48, height: 46, borderRadius: 10, borderWidth: 1.5, borderColor: c.surface, backgroundColor: c.fillSoft }}
            />
          ))}
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Ink size={15} weight="extraBold">
            {traduire(r.label)}
          </Ink>
          <Ink size={12} color={c.textMuted}>
            {sub}
          </Ink>
        </View>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 2, borderColor: c.border, backgroundColor: on ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on ? <Icon name="check" size={13} color={c.onPrimary} stroke={3.2} /> : null}
        </View>
      </Pressable>
      {on && r.key !== 'fixe' ? (
        <View style={{ paddingBottom: 12, gap: 8 }}>
          <Ink size={12} weight="extraBold" color={c.textSecondary} style={{ paddingHorizontal: 12 }}>
            {traduire("Les {0} scènes qui tournent", scenes.length)}
          </Ink>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
            {scenes.map((id) => {
              const f = ficheScene(id);
              const maintenant = id === enCours;
              return (
                <View key={id} style={{ width: 84, gap: 4 }} accessibilityLabel={`${f.nom}${maintenant ? traduire(', en ce moment') : ''}`}>
                  <View style={{ width: 84, height: 52, borderRadius: 10, overflow: 'hidden', borderWidth: maintenant ? 2 : 0, borderColor: c.accent, backgroundColor: c.fillSoft }}>
                    <Image source={f.image} contentFit="cover" style={{ width: '100%', height: '100%' }} />
                    {f.animee ? (
                      <View style={{ position: 'absolute', left: 4, bottom: 4, width: 18, height: 18, borderRadius: 9, backgroundColor: VOILE_BADGE, alignItems: 'center', justifyContent: 'center' }}>
                        <PictoLecture size={8} color={c.goldLight} />
                      </View>
                    ) : null}
                  </View>
                  <Ink size={11} weight={maintenant ? 'extraBold' : 'bold'} color={maintenant ? c.accent : c.textSecondary}>
                    {maintenant ? traduire('En ce moment') : f.nom}
                  </Ink>
                </View>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

/** 19 octobre : picto d'une pastille de son (bruitage, musique, sans son) */
function PictoAmbiance({ id, color, size = 18 }: { id: string; color: string; size?: number }) {
  const trait = { stroke: color, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const d: string[] =
    id === 'amb:aucune'
      ? ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M16 9.5l5 5M21 9.5l-5 5']
      : id === 'mus:aucune'
        ? ['M9 18V5l11-2v13', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M3 3l18 18']
        : id === 'amb:scene'
          ? ['M4 5h16v14H4z', 'M4 16l5-5 4 4 3-3 4 4']
          : id === 'amb:pluie'
            ? ['M7 4l-2 5M13 4l-2 5M19 4l-2 5M7 13l-2 5M13 13l-2 5M19 13l-2 5']
            : id === 'amb:neige'
              ? ['M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9']
              : id === 'amb:mer'
                ? ['M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0']
                : id === 'amb:desert'
                  ? ['M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7']
                  : id === 'amb:foret'
                    ? ['M12 3l6 9h-4l5 7H5l5-7H6z', 'M12 19v2']
                    : ['M9 18V5l11-2v13', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M17 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {d.map((x) => (
        <Path key={x} d={x} {...trait} />
      ))}
    </Svg>
  );
}

/**
 * 19 octobre : « Ambiance sonore », juste sous l'apercu. Deux rangees de pastilles (Bruitage, Musique).
 * Toucher la pastille : la choisir (memes reglages qu'avant, sonScene.ts). Toucher son rond lecture : l'ecouter ici.
 * Le volume apparait des qu'un son est choisi. Memes donnees : AMBIANCES, MUSIQUES, « Selon la scène ».
 */
function AmbianceSonore({ scene, sansTitre = false }: { scene: SceneId; sansTitre?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [r, set] = useReglagesSon();
  const ecoute = useEcoute(scene);
  const conseil = sonConseille(scene).ambiance;
  const bruitages: { cle: string; id: string; nom: string; sous?: string; ecoutable: boolean }[] = [
    { cle: 'amb:aucune', id: 'aucune', nom: traduire('Sans son'), ecoutable: false },
    { cle: 'amb:scene', id: 'scene', nom: traduire('Selon la scène'), sous: conseil ? traduire(conseil.nom) : traduire('Rien pour cette scène'), ecoutable: !!conseil },
    ...AMBIANCES.map((a) => ({ cle: `amb:${a.id}`, id: a.id, nom: a.nom, ecoutable: true })),
  ];
  const musiques: { cle: string; id: string; nom: string; sous?: string; ecoutable: boolean }[] = [
    { cle: 'mus:aucune', id: 'aucune', nom: traduire('Sans musique'), ecoutable: false },
    ...MUSIQUES.map((m) => ({ cle: `mus:${m.id}`, id: m.id, nom: m.nom, ecoutable: true })),
  ];
  const son = r.musique !== 'aucune' || r.ambiance !== 'aucune';
  const rangee = (titre: string, liste: typeof bruitages, valeur: string, onChange: (v: string) => void) => (
    <View style={{ gap: 6 }}>
      <Ink size={12} weight="extraBold" color={c.textMuted} style={{ paddingHorizontal: 2, letterSpacing: 0.5 }}>
        {titre.toUpperCase()}
      </Ink>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -MARGE }} contentContainerStyle={{ paddingHorizontal: MARGE, gap: 8 }}>
        {liste.map((o) => {
          const on = o.id === valeur;
          const joue = ecoute.enCours === o.cle;
          const fg = on ? c.onPrimary : c.ink;
          return (
            <View key={o.cle} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 46, borderRadius: 23, backgroundColor: on ? c.primary : c.surface, borderWidth: 1, borderColor: on ? c.primary : c.border, overflow: 'hidden' }}>
              <Pressable
                onPress={() => {
                  selectionAsync().catch(() => {});
                  onChange(o.id);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${titre}, ${o.nom}${o.sous ? `, ${o.sous}` : ''}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 46, paddingLeft: 12, paddingRight: o.ecoutable ? 4 : 14, opacity: pressed ? 0.75 : 1 })}
              >
                <PictoAmbiance id={o.cle} color={fg} />
                <View>
                  <Ink size={14} weight="extraBold" color={fg} maxFontSizeMultiplier={1.3}>
                    {traduire(o.nom)}
                  </Ink>
                  {o.sous ? (
                    <Ink size={11} weight="bold" color={on ? c.onPrimary : c.textMuted} maxFontSizeMultiplier={1.2}>
                      {o.sous}
                    </Ink>
                  ) : null}
                </View>
              </Pressable>
              {o.ecoutable ? (
                <Pressable
                  onPress={() => {
                    selectionAsync().catch(() => {});
                    ecoute.basculer(o.cle);
                  }}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityState={{ selected: joue }}
                  accessibilityLabel={joue ? traduire("Arrêter {0}", o.nom) : traduire("Écouter {0}", o.nom)}
                  style={({ pressed }) => ({ width: 34, height: 34, borderRadius: 17, marginLeft: 4, marginRight: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: joue ? c.goldLight : on ? 'rgba(255,255,255,0.55)' : pressed ? c.border : c.fillSoft })}
                >
                  {joue ? (
                    <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#1D2029' }} />
                  ) : (
                    <PictoLecture size={12} color={fg} />
                  )}
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 2 }}>
        {!sansTitre ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <PictoSon size={18} color={c.accent} />
            <Ink size={17} weight="black" tight accessibilityRole="header">
              {traduire("Ambiance sonore")}</Ink>
          </View>
        ) : null}
        <Ink size={12} color={c.textSecondary}>
          {son ? traduire('Joue sur ton accueil, sans couper ta musique. Touche le rond pour écouter.') : traduire('Choisis un son pour ton accueil. Touche le rond pour écouter.')}
        </Ink>
      </View>
      {rangee(traduire('Bruitage'), bruitages, r.ambiance, (v) => set({ ambiance: v, coupe: false }))}
      {rangee(traduire('Musique'), musiques, r.musique, (v) => set({ musique: v, coupe: false }))}
      {son ? (
        <View style={{ gap: 6 }}>
          <Ink size={12} weight="extraBold" color={c.textMuted} style={{ paddingHorizontal: 2, letterSpacing: 0.5 }}>
            {traduire("VOLUME")}</Ink>
          <Segmented options={VOLUMES} value={r.volume} onChange={(v) => set({ volume: v })} />
        </View>
      ) : null}
    </View>
  );
}

/** Carte « Animation » : scene animee (oui par defaut). Le son est choisi plus haut (Ambiance sonore). */
function Animation({ scene }: { scene: SceneId }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [r, set] = useReglagesSon();
  const reduire = useReduireAnimations();
  const animee = aUneVersionAnimee(scene) || ficheScene(scene).animee;
  const sousAnime = reduire
    ? traduire('En pause : « Réduire les animations » est actif sur ton téléphone')
    : animee
      ? traduire('Cette scène bouge en douceur')
      : traduire('Pour les scènes marquées Animée');
  return (
    <Card>
      <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: 2 }}>
        <Ink size={17} weight="black" tight>
          {traduire("Animation")}</Ink>
        <Ink size={13} color={c.textSecondary}>
          {traduire("Ce qui bouge sur ton accueil")}</Ink>
      </View>
      <ToggleRow first label={traduire("Scène animée")} sub={sousAnime} value={r.anime} onChange={(v) => set({ anime: v })} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
        <Ink size={12} color={c.textMuted}>
          {traduire("Le son joue seulement sur ton accueil, se mêle à ta musique sans la couper et se tait en mode silencieux. Un petit bouton sur la scène le coupe ou le remet.")}</Ink>
      </View>
    </Card>
  );
}
