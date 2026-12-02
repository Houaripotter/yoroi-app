/**
 * Ecran 3 (facultatif) : homme ou femme, pour le personnage et les reperes de masse grasse. Le personnage choisi salue.
 * 14 octobre 2026 : chaque carte fait defiler ses tenues (kimono, sport, samourai, boxe, ninja, salle, JJB, ronin, shogun),
 * en fondu doux, l'homme et la femme a tour de role (chacun toutes les 2,6 s). Images en contain : rien n'est coupe.
 * « Reduire les animations » : aucune rotation, le kimono reste. Pause quand l'app n'est pas au premier plan.
 * 26 octobre 2026 (demande de Houari) : troisieme choix « Autre », une carte pleine largeur sous les deux personnages.
 * Choisi, deux puces demandent le repere des calculs lies au sexe (masse grasse, metabolisme) ; le personnage le suit
 * (l'app n'a pas de personnage neutre). Cartes un peu plus basses : l'ecran tient sans defiler, iPhone SE compris.
 */
import React, { useEffect, useState } from 'react';
import { AppState, Image, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { CLASSIQUE_IMAGES } from '@/lib/v2/dojo/personnages';
import { TEINTES_CLASSIQUE } from '@/lib/v2/dojo/teintesBase';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Ink } from '@/components/yoroi/v2/Ink';
import { ChoiceCard, Chip, MainButton, Shell, useColors } from './ui';
import { DEFILE_PAS_MS, defilePour } from './defile';
import type { Nav } from './types';
import type { GenreDeclare } from '@/lib/v2/onboarding/draft';
import { traduire } from '@/lib/i18n/tr';

function Card({ genre, label, selected, onPress, height, index, teinte = null }: { genre: 'h' | 'f'; label: string; selected: boolean; onPress: () => void; height: number; index: number; teinte?: 'peau_foncee' | 'peau_mate' | 'asie' | null }) {
  const c = useColors();
  const reduce = useReducedMotion();
  const hop = useSharedValue(0);
  // 27 octobre 2026 : plus de balancement a gauche et a droite, un seul petit saut doux quand on choisit
  useEffect(() => {
    if (!selected || reduce) return;
    hop.value = withSequence(withTiming(-6, { duration: 200, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 260, easing: Easing.inOut(Easing.quad) }));
  }, [selected, reduce, hop]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));
  const liste = defilePour(genre, teinte);
  const tenue = liste[index % liste.length];
  const imgH = height - 64;
  return (
    <ChoiceCard selected={selected} onPress={onPress} label={label} height={height} style={{ flex: 1 }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 }}>
        <Animated.View style={[{ position: 'absolute', top: 8, left: 0, right: 0, height: imgH }, anim]}>
          <Animated.Image
            key={`${genre}-${teinte ?? 'o'}-${index % liste.length}`}
            entering={FadeIn.duration(650)}
            exiting={FadeOut.duration(650)}
            source={tenue.image}
            resizeMode="contain"
            style={{ position: 'absolute', left: 0, right: 0, top: 0, width: '100%', height: imgH }}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
        <Animated.View key={`n-${genre}-${teinte ?? 'o'}-${index % liste.length}`} entering={FadeIn.duration(650)} exiting={FadeOut.duration(220)} style={{ position: 'absolute', top: 10, left: 10 }}>
          <View style={{ backgroundColor: c.surface, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: c.border }}>
            <Ink size={11} weight="bold" color={c.textSecondary}>{traduire(tenue.nom)}</Ink>
          </View>
        </Animated.View>
        <View style={{ backgroundColor: selected ? c.primary : c.surface, borderWidth: selected ? 0 : 1, borderColor: c.border, borderRadius: 999, paddingHorizontal: 18, minHeight: 36, justifyContent: 'center' }}>
          <Ink size={15} weight="extraBold" color={selected ? c.onPrimary : c.ink}>{label}</Ink>
        </View>
      </View>
    </ChoiceCard>
  );
}

/** Les deux index du defile ; immobile si « Reduire les animations » ou app en arriere-plan */
function useDefile(): { h: number; f: number } {
  const reduce = useReducedMotion();
  const [pas, setPas] = useState(0);
  const [actif, setActif] = useState(AppState.currentState === 'active' || AppState.currentState == null);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActif(s === 'active'));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (reduce || !actif) return;
    const t = setInterval(() => setPas((p) => p + 1), DEFILE_PAS_MS);
    return () => clearInterval(t);
  }, [reduce, actif]);
  if (reduce) return { h: 0, f: 0 };
  // a tour de role : l'homme change aux pas impairs, la femme aux pas pairs
  return { h: Math.ceil(pas / 2), f: Math.floor(pas / 2) };
}

/** Carte « Autre » : pleine largeur, basse, la meme pastille que les deux autres */
function CarteAutre({ selected, onPress, label: libelle }: { selected: boolean; onPress: () => void; label?: string }) {
  const c = useColors();
  const label = libelle ?? traduire('Autre');
  return (
    <ChoiceCard selected={selected} onPress={onPress} label={label} height={58}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ backgroundColor: selected ? c.primary : c.surface, borderWidth: selected ? 0 : 1, borderColor: c.border, borderRadius: 999, paddingHorizontal: 18, minHeight: 36, justifyContent: 'center' }}>
          <Ink size={15} weight="extraBold" color={selected ? c.onPrimary : c.ink}>{label}</Ink>
        </View>
      </View>
    </ChoiceCard>
  );
}

type Teinte = 'origine' | 'peau_foncee' | 'peau_mate' | 'asie' | null;
const TEINTES: Teinte[] = ['origine', 'peau_foncee', 'peau_mate', 'asie'];

/** 23 novembre 2026 (Houari) : apres Homme ou Femme, on choisit son personnage parmi les 4 teintes (sans etiquette d'origine) */
function ChoixPersonnage({ genre, valeur, onChoisir, onFermer }: { genre: 'h' | 'f'; valeur: Teinte; onChoisir: (t: Teinte) => void; onFermer: () => void }) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const carte = Math.min(180, Math.floor((width - 24 - 28 - 10) / 2));
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onFermer} statusBarTranslucent>
      <Pressable onPress={onFermer} style={{ flex: 1, backgroundColor: 'rgba(10,14,30,0.55)', alignItems: 'center', justifyContent: 'center', padding: 12 }} accessibilityRole="button" accessibilityLabel={traduire('Fermer')}>
        <Pressable onPress={() => {}} style={{ backgroundColor: c.surface, borderRadius: 28, padding: 14, paddingTop: 20, gap: 14, alignItems: 'center' }}>
          <Ink size={22} weight="black" style={{ textAlign: 'center' }}>{traduire('Choisis ton personnage')}</Ink>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, width: carte * 2 + 10 }}>
            {TEINTES.map((t) => {
              const img = t && t !== 'origine' ? TEINTES_CLASSIQUE[t]?.[genre]?.[0] : CLASSIQUE_IMAGES[genre][0];
              if (!img) return null;
              const on = valeur === t;
              return (
                <Pressable key={t ?? 'aucune'} onPress={() => onChoisir(t)} accessibilityRole="button" accessibilityState={{ selected: on }} style={({ pressed }) => ({ width: carte, height: carte * 1.4, borderRadius: 20, overflow: 'hidden', borderWidth: on ? 3 : 1.5, borderColor: on ? c.accent : c.border, backgroundColor: on ? `${c.accent}12` : c.background, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
                  <Image source={img} style={{ width: carte * 1.1, height: carte * 1.47 }} resizeMode="contain" accessibilityIgnoresInvertColors />
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Toi({ nav, name = '', gender, repere = null, onPick, onRepere, onNext, teinte = null, onTeinte }: {
  /** 23 novembre 2026 : la teinte choisie dans la fenetre des 4 personnages */
  teinte?: Teinte;
  onTeinte?: (t: Teinte) => void;
  nav: Nav;
  name?: string;
  gender: GenreDeclare | null;
  /** 26 octobre 2026 : repere des calculs quand gender vaut 'autre' */
  repere?: 'homme' | 'femme' | 'neutre' | null;
  onPick: (g: GenreDeclare) => void;
  onRepere?: (r: 'homme' | 'femme' | 'neutre') => void;
  onNext: () => void;
}) {
  const c = useColors();
  const { height } = useWindowDimensions();
  // 26 octobre 2026 : un peu plus basses pour laisser la place a « Autre » sans defiler
  const cardH = Math.max(190, Math.min(300, Math.round(height * 0.33)));
  const idx = useDefile();
  // 23 novembre 2026 (Houari, comme INRO) : « Je préfère ne pas dire » = autre avec les reperes neutres, sans question de plus
  const [nonDit, setNonDit] = useState(gender === 'autre' && repere === 'neutre');
  const autre = gender === 'autre' && !nonDit;
  const pret = !!gender && (gender !== 'autre' || !!repere);
  const [fenetre, setFenetre] = useState<'h' | 'f' | null>(null);
  const choisir = (g: GenreDeclare) => {
    setNonDit(false);
    onPick(g);
    if (onTeinte && (g === 'homme' || g === 'femme')) setFenetre(g === 'femme' ? 'f' : 'h');
  };
  return (
    <Shell {...nav} gap={14} titreCentre title={name.trim() ? traduire("Ravi de te connaître, **{0}**", name.trim()) : traduire('Ravi de te **connaître**')} sub={traduire("Homme, femme ou autre ? Ton personnage et tes repères de masse grasse en dépendent.")} footer={<MainButton label={traduire("Continuer")} onPress={onNext} disabled={!pret} />}>
      <View style={{ flexDirection: 'row', gap: 12, paddingTop: 4 }}>
        <Card genre="h" label={traduire("Homme")} selected={gender === 'homme'} onPress={() => choisir('homme')} height={cardH} index={idx.h} teinte={teinte === 'origine' ? null : teinte} />
        <Card genre="f" label={traduire("Femme")} selected={gender === 'femme'} onPress={() => choisir('femme')} height={cardH} index={idx.f} teinte={teinte === 'origine' ? null : teinte} />
      </View>
      <CarteAutre selected={autre} onPress={() => choisir('autre')} />
      <CarteAutre
        label={traduire('Je préfère ne pas dire')}
        selected={gender === 'autre' && nonDit}
        onPress={() => {
          setNonDit(true);
          onPick('autre');
          onRepere?.('neutre');
        }}
      />
      {autre ? (
        <Animated.View entering={FadeIn.duration(220)} style={{ gap: 8 }}>
          <Ink size={14} weight="bold" color={c.textSecondary} style={{ lineHeight: 19 }}>{traduire('Pour tes repères de masse grasse, utiliser :')}</Ink>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Chip label={traduire('Homme')} on={repere === 'homme'} onPress={() => onRepere?.('homme')} />
            <Chip label={traduire('Femme')} on={repere === 'femme'} onPress={() => onRepere?.('femme')} />
          </View>
          {/* 28 octobre 2026 (Houari) : une troisieme reponse, les reperes neutres (moyenne homme et femme, lib/genreCalcul.ts) */}
          <Chip label={traduire('Je préfère ne pas le dire')} on={repere === 'neutre'} onPress={() => onRepere?.('neutre')} />
          {repere === 'neutre' ? (
            <Ink size={13} weight="medium" color={c.textSecondary} style={{ lineHeight: 18 }}>{traduire('D’accord. YOROI utilise alors des repères neutres, la moyenne des repères homme et femme : un peu moins précis. Tu pourras changer dans ton profil.')}</Ink>
          ) : null}
        </Animated.View>
      ) : null}
      {fenetre ? (
        <ChoixPersonnage
          genre={fenetre}
          valeur={teinte}
          onFermer={() => setFenetre(null)}
          onChoisir={(t) => {
            onTeinte?.(t);
            setFenetre(null);
          }}
        />
      ) : null}
    </Shell>
  );
}

export default Toi;
