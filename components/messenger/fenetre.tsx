/**
 * components/messenger/fenetre.tsx : la fenêtre d'Yoroi Chat, d'après la maquette v9
 *
 * Barre de titre avec le petit sac YOROI et les boutons _ et ×, barre de menus
 * (Fichier, Contacts, Actions, Outils, Aide), cadres photo carrés, icônes de
 * statut en forme de bonhomme, encadrés jaunes, barre d'outils à icônes et
 * barre des conversations ouvertes en bas, qui clignote en orange.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import { useCouleurFenetre } from '@/lib/messenger/couleurFenetre';
import React, { useEffect } from 'react';
// 14 novembre 2026 : le logo d'Yoroi Chat (bulle bleue, cœur et tracé), à la place du logo de YOROI
const LOGO_MESSENGER = require('@/assets/messenger/logo_messenger.webp');
import { Image, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Ionicons } from '@/components/IoniconsRTL';
import { AppText } from '@/components/AppText';
import { STICKERS } from '@/components/Sticker';
import * as Haptics from '@/utils/haptics';
import { tOutsideReact } from '@/utils/i18n';
import { H, M, P, vivants } from './habillage';
import { imageDe } from './ui';
import { dialogue } from './Dialogue';
import type { StatutId } from '@/lib/messenger/types';

/** Les fonctions pas encore branchées le disent franchement */
export function bientot(nom: string) {
  void Haptics.selectionAsync();
  dialogue(tOutsideReact(nom), tOutsideReact('Arrive bientôt dans Yoroi Chat.'), undefined, 'time-outline');
}

/* ------------------------------------------------------------------ la fenêtre */
export function Fenetre({ titre, children, menu, onFermer, droite }: {
  titre: string; children: React.ReactNode; menu?: { label: string; onPress: () => void }[]; onFermer?: () => void; droite?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const fermer = onFermer ?? (() => router.back());
  // 15 novembre 2026 : « Colorer ma fenêtre », assortie à ma scène ou au choix
  const teinte = useCouleurFenetre();
  return (
    <View style={{ flex: 1, backgroundColor: M.fond1 }}>
      <LinearGradient colors={[M.fond1, M.fond2, M.fond3]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      {teinte ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: teinte, opacity: 0.1 }]} /> : null}
      <View style={{ height: insets.top, backgroundColor: teinte ?? M.barre1 }} />
      <LinearGradient colors={teinte ? [teinte, teinte, teinte] : [M.barre1, M.barre2, M.barre3]} locations={[0, 0.55, 1]} style={f.barre}>
        {teinte ? <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.08)']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} /> : null}
        <Image source={LOGO_MESSENGER} style={f.sac} resizeMode="contain" />
        <AppText noTranslate style={f.titre} numberOfLines={1}>{titre}</AppText>
        {/* 15 novembre 2026 (Houari) : la messagerie est en bêta, on le dit */}
        <View style={f.beta}><AppText style={f.betaTxt}>Bêta</AppText></View>
        {droite}
        <PressableDoux onPress={fermer} hitSlop={8} style={f.mini} accessibilityRole="button" accessibilityLabel="Réduire">
          <AppText noTranslate style={f.miniTxt}>_</AppText>
        </PressableDoux>
        <PressableDoux onPress={fermer} hitSlop={8} style={f.mini} accessibilityRole="button" accessibilityLabel="Fermer">
          <Ionicons name="close" size={14} color={M.barreTexte} />
        </PressableDoux>
      </LinearGradient>
      {menu && !H.bulles ? (
        <LinearGradient colors={[M.menu1, M.menu2]} style={f.menu}>
          {menu.map((x) => {
            // 16 novembre 2026 : traduit avant de souligner la première lettre, comme les menus de l'époque
            const nom = tOutsideReact(x.label);
            return (
              <PressableDoux key={x.label} onPress={x.onPress} hitSlop={6}>
                <AppText noTranslate style={f.menuTxt}>
                  <AppText noTranslate style={[f.menuTxt, { textDecorationLine: 'underline' }]}>{nom.charAt(0)}</AppText>
                  {nom.slice(1)}
                </AppText>
              </PressableDoux>
            );
          })}
        </LinearGradient>
      ) : null}
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

/* ------------------------------------------------------------------ cadre photo */
export function couleurCadre(statutId: StatutId | undefined, enLigne?: boolean): string {
  if (enLigne === false || statutId === 'hors_ligne') return M.horsLigne;
  switch (statutId) {
    case 'occupe': case 'au_telephone': case 'au_dechoc': case 'en_garde': return '#E04646';
    case 'de_retour': case 'absent': case 'parti_manger': case 'pause_cafe': return '#F0A020';
    default: return '#3FB54A';
  }
}

export function Cadre({ image, taille = 64, statutId, enLigne, style }: { image?: string; taille?: number; statutId?: StatutId; enLigne?: boolean; style?: StyleProp<ViewStyle> }) {
  const couleur = statutId ? couleurCadre(statutId, enLigne) : M.cadreBord;
  if (H.bulles) {
    return (
      <View style={[{ width: taille, height: taille, borderRadius: taille / 2, borderWidth: 2.5, borderColor: statutId ? couleur : M.cadreBord, padding: 2.5, backgroundColor: '#FFFFFF' }, style]}>
        <View style={{ flex: 1, borderRadius: taille / 2, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <Image source={imageDe(image)} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        </View>
      </View>
    );
  }
  return (
    <LinearGradient colors={[M.cadre1, M.cadre2]} style={[f.cadre, { width: taille, height: taille, borderColor: couleur, borderWidth: statutId ? 2 : 1 }, style]}>
      <View style={[f.cadreIn, { backgroundColor: '#FFFFFF' }]}>
        <Image source={imageDe(image)} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      </View>
    </LinearGradient>
  );
}

/* ------------------------------------------------------------------ icône de statut */
const PASTILLES: Partial<Record<StatutId, { icone: string; couleur: string }>> = {
  occupe: { icone: 'remove', couleur: '#E04646' },
  de_retour: { icone: 'time', couleur: '#8A94A6' },
  absent: { icone: 'time', couleur: '#8A94A6' },
  au_telephone: { icone: 'call', couleur: '#E04646' },
  parti_manger: { icone: 'restaurant', couleur: '#8A94A6' },
  en_garde: { icone: 'add', couleur: '#E04646' },
  au_dechoc: { icone: 'pulse', couleur: '#E04646' },
  pause_cafe: { icone: 'cafe', couleur: '#B45309' },
};

export function IconeStatut({ statutId, enLigne = true, taille = 20 }: { statutId?: StatutId; enLigne?: boolean; taille?: number }) {
  const hors = !enLigne || statutId === 'hors_ligne';
  // 14 novembre 2026 : comme à l'époque, le bonhomme prend la couleur du statut (vert, rouge, orange, gris)
  const corps = hors ? M.horsLigne : couleurCadre(statutId ?? 'en_ligne', true);
  const p = hors ? undefined : PASTILLES[statutId ?? 'en_ligne'];
  return (
    <View style={{ width: taille + 4, height: taille }}>
      <Ionicons name="person" size={taille} color={corps} />
      {p ? (
        <View style={[f.pastille, { width: taille * 0.55, height: taille * 0.55, borderRadius: taille * 0.3, backgroundColor: p.couleur === '#8A94A6' ? '#FFFFFF' : p.couleur, borderColor: '#FFFFFF' }]}>
          <Ionicons name={p.icone as never} size={taille * 0.38} color={p.couleur === '#8A94A6' ? p.couleur : '#FFFFFF'} />
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ encadrés */
export function Jaune({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[f.jaune, style]}>
      <View style={f.ib}><AppText noTranslate style={f.ibTxt}>i</AppText></View>
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <AppText style={f.jauneTxt}>{children}</AppText> : children}</View>
    </View>
  );
}

export function PetitI() {
  return <View style={f.ib}><AppText noTranslate style={f.ibTxt}>i</AppText></View>;
}

/* ------------------------------------------------------------------ barre d'outils */
export type OutilDef = { label: string; icone: string; couleur: string; onPress: () => void };

export function BarreOutils({ outils }: { outils: OutilDef[] }) {
  return (
    <LinearGradient colors={[M.outils1, M.outils2]} style={f.outils}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 4, gap: 2 }}>
        {outils.map((o) => (
          <PressableDoux key={o.label} onPress={o.onPress} style={({ pressed }) => [f.outil, pressed && { backgroundColor: 'rgba(47,111,214,0.12)' }]} accessibilityRole="button" accessibilityLabel={o.label}>
            <Ionicons name={o.icone as never} size={28} color={o.couleur} />
            <AppText style={f.outilTxt} numberOfLines={1}>{o.label}</AppText>
          </PressableDoux>
        ))}
      </ScrollView>
    </LinearGradient>
  );
}

/* ------------------------------------------------------------------ petits boutons */
export function Xb({ label, onPress, fort, style }: { label: string; onPress: () => void; fort?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <PressableDoux onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }, style]} accessibilityRole="button">
      <LinearGradient colors={[M.xb1, M.xb2]} style={f.xb}>
        <AppText style={[f.xbTxt, fort && { fontWeight: '900' }]}>{label}</AppText>
      </LinearGradient>
    </PressableDoux>
  );
}

export function GrosBouton({ label, onPress, vert, style, disabled }: { label: string; onPress: () => void; vert?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  return (
    <PressableDoux onPress={disabled ? undefined : onPress} style={({ pressed }) => [{ opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}>
      <LinearGradient colors={vert ? [M.chercher1, M.chercher2] : [M.envoyer1, M.envoyer2]} style={[f.gros, { borderColor: vert ? M.chercherBord : M.envoyerBord }]}>
        <AppText style={f.grosTxt}>{label}</AppText>
      </LinearGradient>
    </PressableDoux>
  );
}

/* ------------------------------------------------------------------ barre des conversations */
export function Taches({ items }: { items: { id: string; titre: string; clignote: boolean; onPress: () => void }[] }) {
  const insets = useSafeAreaInsets();
  if (items.length === 0) return <View style={{ height: insets.bottom, backgroundColor: M.panneau }} />;
  return (
    <LinearGradient colors={[M.taches1, M.taches2]} style={[f.taches, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {items.map((t) => <Tache key={t.id} {...t} />)}
    </LinearGradient>
  );
}

function Tache({ titre, clignote, onPress }: { titre: string; clignote: boolean; onPress: () => void }) {
  const o = useSharedValue(0);
  useEffect(() => {
    if (clignote) o.value = withRepeat(withSequence(withTiming(1, { duration: 0 }), withTiming(1, { duration: 700 }), withTiming(0, { duration: 0 }), withTiming(0, { duration: 700 })), -1);
    else { cancelAnimation(o); o.value = 0; }
  }, [clignote, o]);
  const orange = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <PressableDoux onPress={onPress} style={{ flex: 1, minWidth: 0 }} accessibilityRole="button" accessibilityLabel={titre}>
      <LinearGradient colors={[M.tache1, M.tache2]} style={[f.tache, { borderColor: M.tacheBord }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, orange]}>
          <LinearGradient colors={['#FFB04A', '#F08A1A']} style={[StyleSheet.absoluteFill, { borderRadius: H.bulles ? 14 : 7 }]} />
        </Animated.View>
        <Ionicons name="chatbox-ellipses" size={16} color={M.tacheTexte} />
        <AppText noTranslate style={f.tacheTxt} numberOfLines={1}>{titre}</AppText>
      </LinearGradient>
    </PressableDoux>
  );
}

/* ------------------------------------------------------------------ panneau (Créer un groupe, Invitation) */
export function Panneau({ icone, titre, children, style }: { icone: React.ReactNode; titre: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[f.pan, style]}>
      <LinearGradient colors={[M.fond2, M.teinte]} style={f.panTete}>
        {icone}
        <AppText style={f.panTitre}>{titre}</AppText>
      </LinearGradient>
      <View style={f.panCorps}>{children}</View>
    </View>
  );
}

/** Une rangée d'onglets façon époque (Classiques, Fichiers, Morpion...) */
export function Onglets<T extends string>({ valeur, options, onChange }: { valeur: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <View style={f.onglets}>
      {options.map(([k, l]) => (
        <PressableDoux key={k} onPress={() => { void Haptics.selectionAsync(); onChange(k); }} style={[f.onglet, valeur === k && f.ongletOn]}>
          <AppText style={[f.ongletTxt, valeur === k && { fontWeight: '800' }]}>{l}</AppText>
        </PressableDoux>
      ))}
    </View>
  );
}

const f = vivants(() => ({
  beta: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: '#F28C1B', borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)', marginRight: 4 },
  betaTxt: { ...P(), fontSize: 11, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.3 },
  pan: { borderWidth: 1, borderColor: H.bulles ? 'transparent' : M.sep, borderRadius: H.bulles ? 22 : 10, backgroundColor: M.surface, overflow: 'hidden', shadowColor: '#1E2A5A', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  panTete: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 16 },
  panTitre: { ...P(), flex: 1, fontSize: 22, color: '#1E56B8' },
  panCorps: { padding: 16, gap: 12 },
  onglets: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingHorizontal: 10, paddingTop: 8, borderBottomWidth: 1, borderBottomColor: M.sep, backgroundColor: M.fond1 },
  onglet: { paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderBottomWidth: 0, borderColor: M.sep, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: M.fond2 },
  ongletOn: { backgroundColor: M.surface, borderTopWidth: 3, borderTopColor: '#F0A020' },
  ongletTxt: { ...P(), fontSize: 15.5, color: M.encre },
  barre: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: H.bulles ? 10 : 8, borderBottomWidth: H.bulles ? 0 : 1, borderBottomColor: M.barreBord },
  sac: { width: 30, height: 30 },
  titre: { ...P(), flex: 1, fontSize: H.bulles ? 21 : 19, fontWeight: H.bulles ? '800' : '700', color: M.barreTexte, letterSpacing: H.bulles ? -0.2 : 0 },
  mini: H.bulles ? { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(29,22,64,0.07)', alignItems: 'center', justifyContent: 'center' } : { width: 26, height: 23, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  miniTxt: { fontSize: 13, fontWeight: '700', color: M.barreTexte, marginTop: -6 },
  menu: { flexDirection: 'row', gap: 18, paddingHorizontal: 14, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: M.sep },
  menuTxt: { ...P(), fontSize: 15, color: M.menuTexte },
  cadre: { borderRadius: 7, padding: 3 },
  cadreIn: { flex: 1, borderRadius: 4, overflow: 'hidden' },
  pastille: { position: 'absolute', right: 0, bottom: -1, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  // 21 novembre 2026 (Houari) : bandeaux d'info plus doux, coins arrondis et bord à peine marqué
  jaune: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginHorizontal: H.bulles ? 12 : 8, marginTop: 8, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: M.rappelFond, borderWidth: H.bulles ? 0 : 1, borderColor: H.bulles ? 'transparent' : '#EFE3A2', borderRadius: H.bulles ? 14 : 8 },
  jauneTxt: { ...P(), fontSize: 15, color: M.rappelTexte, lineHeight: 21 },
  ib: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#3C6FD8', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  ibTxt: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', fontStyle: 'italic', fontFamily: 'Georgia' },
  outils: { borderBottomWidth: H.bulles ? 0 : 1, borderBottomColor: M.sep, paddingVertical: 6, paddingHorizontal: H.bulles ? 6 : 2 },
  outil: H.bulles ? { minWidth: 62, paddingHorizontal: 6, alignItems: 'center', gap: 2, backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 16, paddingVertical: 8, marginHorizontal: 2, shadowColor: '#1E56B8', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } } : { minWidth: 62, alignItems: 'center', gap: 3, borderRadius: 8, paddingVertical: 4, paddingHorizontal: 4 },
  outilTxt: { ...P(), fontSize: 12.5, fontWeight: '600', color: M.outilsTexte },
  xb: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: H.bulles ? 999 : 8, borderWidth: 1, borderColor: M.xbBord },
  xbTxt: { ...P(), fontSize: 15, color: M.xbTexte, textAlign: 'center' },
  gros: { flexGrow: 1, minHeight: 40, borderRadius: H.bulles ? 999 : 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  grosTxt: { ...P(), color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  taches: { flexDirection: 'row', gap: 6, paddingHorizontal: 8, paddingTop: 7, borderTopWidth: H.bulles ? 0 : 1, borderTopColor: '#1D4EA6' },
  tache: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 9, borderRadius: H.bulles ? 14 : 7, borderWidth: 1, overflow: 'hidden' },
  tacheTxt: { ...P(), flex: 1, color: M.tacheTexte, fontSize: 14.5 },
}));

/* ------------------------------------------------------------------ bas de fenêtre : Annuler / OK et la ligne d'état */
export function BasFenetre({ etat, onAnnuler, onOk, okLabel = 'OK' }: { etat: string; onAnnuler?: () => void; onOk: () => void; okLabel?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View>
      <LinearGradient colors={[M.fond2, M.teinte]} style={bas.boutons}>
        {onAnnuler ? <Xb label="Annuler" onPress={onAnnuler} style={{ width: 110 }} /> : null}
        <GrosBouton label={okLabel} onPress={onOk} style={{ flex: 1, height: 46 }} />
      </LinearGradient>
      <View style={[bas.etat, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <AppText style={bas.etatTxt} numberOfLines={1}>{etat}</AppText>
      </View>
    </View>
  );
}

const bas = vivants(() => ({
  boutons: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: H.bulles ? 0 : 1, borderTopColor: M.sep },
  etat: { paddingHorizontal: 12, paddingTop: 6, backgroundColor: M.outils2, borderTopWidth: 1, borderTopColor: M.sep },
  etatTxt: { ...P(), fontSize: 13.5, color: M.encre2 },
}));

/* ------------------------------------------------------------------ connexion en cours */
/**
 * 14 novembre 2026 : l'écran « Connexion en cours… » d'époque : le grand cadre
 * avec la silhouette, les deux bonshommes qui sautent l'un après l'autre et Annuler.
 */
export function ConnexionEnCours({ onAnnuler }: { onAnnuler?: () => void }) {
  const a = useSharedValue(0);
  useEffect(() => {
    a.value = withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0, { duration: 450 })), -1);
    return () => cancelAnimation(a);
  }, [a]);
  const vert = useAnimatedStyle(() => ({ transform: [{ translateY: -6 * a.value }] }));
  const bleu = useAnimatedStyle(() => ({ transform: [{ translateY: -6 * (1 - a.value) }] }));
  const annuler = onAnnuler ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <Fenetre titre="Yoroi Chat" onFermer={annuler}>
      <View style={ce.page}>
        <LinearGradient colors={[M.cadre1, M.cadre2]} style={ce.cadre}>
          <View style={ce.cadreIn}><Ionicons name="person" size={110} color="#B9C3D3" /></View>
        </LinearGradient>
        <AppText style={ce.titre}>Connexion en cours…</AppText>
        <View style={ce.bonshommes}>
          <Animated.View style={vert}><Ionicons name="person" size={34} color="#3FB54A" /></Animated.View>
          <Animated.View style={bleu}><Ionicons name="person" size={34} color="#3C6FD8" /></Animated.View>
        </View>
        <Xb label="Annuler" onPress={annuler} style={{ width: 130 }} />
      </View>
    </Fenetre>
  );
}

const ce = vivants(() => ({
  page: { flex: 1, alignItems: 'center', paddingTop: 40, gap: 22 },
  cadre: { width: 170, height: 170, borderRadius: H.bulles ? 85 : 14, padding: 6, borderWidth: 1, borderColor: M.cadreBord },
  cadreIn: { flex: 1, borderRadius: H.bulles ? 80 : 9, backgroundColor: '#EEF2F8', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  titre: { ...P(), fontSize: 24, color: M.barreTexte },
  bonshommes: { flexDirection: 'row', gap: 2, height: 46, alignItems: 'flex-end' },
}));
