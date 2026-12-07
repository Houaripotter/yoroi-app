/**
 * Minuteur de repos de la seance de muscu, en bas de l'ecran, dans le style des chronos :
 * fond mousse du repos, barre du temps restant, gros chiffres, moins et plus 15 s, passer.
 * Les 10 dernieres secondes passent en or : prepare-toi, ca repart. Horloge calee sur l'instant de fin
 * (chaque chiffre reste une seconde pile, aucune acceleration). Son « wizz » et vibration a la fin.
 * 30 octobre 2026 : le son seulement si tu as l'app sous les yeux a la fin ; vue en retard (retour dans l'app),
 * la fin est discrete (lib/v2/seances/finRepos.ts).
 * 7 novembre 2026 : silencieux quand ton Apple Watch sonne ce repos (lib/v2/seance/sonneurRepos.ts) : ni son, ni
 * claquettes, « Sonne sur ta montre ». Avec le coach vocal, les claquettes jouent et le coach laisse sa phrase des 10 s.
 * 7 décembre 2026 (Houari : « une fois que je note les choses, un bouton qui réduit l'écran ») : le grand repos se
 * réduit en barre d'un toucher (flèche en haut à droite), et se rouvre de la même façon. Il revient en grand au repos suivant.
 * 7 décembre 2026 (Houari : « une fenêtre au milieu de l'écran, pas une feuille qui prend tout ») : le grand repos est
 * une fenêtre posée au milieu, environ la moitié de la hauteur, grands coins arrondis, fond légèrement assombri derrière.
 * Toucher le fond ou la flèche la réduit en barre. Elle est par dessus l'écran : elle ne change jamais la page de la
 * séance, qui ne bouge pas quand elle s'ouvre ou se ferme. Apparition en fondu avec un léger agrandissement (220 ms),
 * immobile avec « Réduire les animations ». Sur un petit téléphone, son contenu défile à l'intérieur.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Image, Pressable, ScrollView, StyleSheet, Vibration, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import Svg, { Circle, Path } from 'react-native-svg';
import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { Ink } from '@/components/yoroi/v2/Ink';
import { playClapSound } from '@/lib/soundManager';
// 7 décembre 2026 : le son et le volume de fin de repos choisis dans les réglages (lib/v2/sons/reglagesSeance.ts)
import { jouerFinRepos } from '@/lib/v2/sons/jouerSeance';
import { decisionFinRepos } from '@/lib/v2/seances/finRepos';
import { fmtClock } from '@/lib/v2/seance/format';
import { PHASE_COLORS, loadClapEnabled } from '@/lib/v2/carnet/chrono';
import { claquettesAuPassage, tapsClaquettes } from '@/lib/v2/carnet/claquettes';
import { useAlignedNow } from '@/lib/v2/carnet/useAlignedNow';
import { blancA } from '@/components/yoroi/livePalette';
import { traduire } from '@/lib/i18n/tr';
import { useIllustrations } from '@/components/yoroi/v2/stickers';

type Props = {
  endsAt: number;
  total: number;
  bottom: number;
  /** secondes a ajouter (negatif pour enlever) */
  onAdd: (sec: number) => void;
  onSkip: () => void;
  /** enRetard : fin vue au retour dans l'app, sans son */
  onFinish: (enRetard: boolean) => void;
  /** la montre sonne la fin de ce repos : le telephone se tait (une seule sonnerie) */
  silencieux?: boolean;
  /** 7 décembre 2026 (maquette validée par Houari) : le grand repos, un anneau, et dessous la suite (children) */
  grand?: boolean;
  children?: React.ReactNode;
};

const INK = '#1D2029';

export function RestBar({ endsAt, total, bottom, onAdd, onSkip, onFinish, silencieux = false, grand = false, children }: Props) {
  const now = useAlignedNow(endsAt, true);
  // 30 octobre 2026 (Houari : des stickers partout) : le sablier du repos, rien en Encre japonaise comme avant
  const illus = useIllustrations();
  const fired = useRef(false);
  const [reduit, setReduit] = useState(false);
  const { height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const mouvementReduit = useMouvementReduit();
  // apparition de la fenêtre : 0 fermée, 1 ouverte
  const apparition = useRef(new Animated.Value(0)).current;
  const fenetre = grand && !reduit;
  useEffect(() => {
    if (!fenetre) {
      apparition.setValue(0);
      return;
    }
    if (mouvementReduit !== false) {
      // « Réduire les animations » (ou réglage pas encore lu) : la fenêtre est là, immobile
      apparition.setValue(1);
      return;
    }
    apparition.setValue(0);
    const a = Animated.timing(apparition, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [fenetre, mouvementReduit, apparition]);

  useEffect(() => {
    fired.current = false;
    clapFait.current = false;
  }, [endsAt]);
  // un nouveau repos (pas +15 s) revient en grand
  const debut = Math.round((endsAt - total * 1000) / 1000);
  useEffect(() => {
    setReduit(false);
  }, [debut]);

  // 3 novembre 2026 : clac clac clac à 10 s de la fin du repos, app sous les yeux (réglage commun des chronos).
  // 7 novembre 2026 : avec le coach vocal aussi, c'est lui qui laisse sa phrase des 10 s (lib/v2/coachVocal/useCoachVocal.ts).
  // La montre sonne ce repos : c'est elle qui claque.
  const silence = useRef(silencieux);
  silence.current = silencieux;
  const clapOn = useRef(true);
  const clapFait = useRef(false);
  useEffect(() => {
    loadClapEnabled().then((v) => { clapOn.current = v; }).catch(() => {});
  }, []);
  useEffect(() => {
    if (clapFait.current || !clapOn.current || AppState.currentState !== 'active') return;
    if (!claquettesAuPassage(total, endsAt - Date.now())) return;
    clapFait.current = true;
    if (silence.current) return;
    playClapSound().catch(() => {});
    tapsClaquettes(() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); });
  }, [now, endsAt, total]);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000 - 1e-6));
  const final = left <= 10;
  const pc = final ? PHASE_COLORS.prepa : PHASE_COLORS.repos;

  useEffect(() => {
    if (left === 0 && !fired.current) {
      const d = decisionFinRepos({ finMs: endsAt, maintenant: Date.now(), etatApp: AppState.currentState, sansRepos: false });
      // en arriere plan : la notification previent, l'ecran attend ton retour
      if (d === 'attendre' || d === 'rien') return;
      fired.current = true;
      if (d === 'son' && !silence.current) {
        Vibration.vibrate([0, 400, 150, 400]);
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        jouerFinRepos().catch(() => {});
      }
      onFinish(d === 'discret');
    }
  }, [left, onFinish, now, endsAt]);

  const frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;

  const btn = (label: string, a11y: string, fn: () => void, icon?: 'minus' | 'plus') => (
    <Pressable
      onPress={fn}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={4}
      style={({ pressed }) => ({ minHeight: 48, minWidth: 48, paddingHorizontal: icon ? 9 : 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: pressed ? blancA(0.75) : blancA(0.92) })}
    >
      {icon ? (
        <Svg width={13} height={13} viewBox="0 0 24 24">
          <Path d={icon === 'plus' ? 'M12 5v14M5 12h14' : 'M5 12h14'} stroke={INK} strokeWidth={3.2} strokeLinecap="round" />
        </Svg>
      ) : null}
      <Ink size={14} weight="extraBold" color={INK}>{label}</Ink>
    </Pressable>
  );

  const fleche = (haut: boolean) => (
    <Pressable
      onPress={() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); setReduit(!haut); }}
      accessibilityRole="button"
      accessibilityLabel={haut ? traduire('Agrandir le repos') : traduire('Réduire le repos')}
      hitSlop={6}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? blancA(0.75) : blancA(0.92) })}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path d={haut ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} stroke={INK} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </Pressable>
  );

  if (fenetre) {
    // petit téléphone (iPhone SE) : anneau un peu plus petit, et le contenu défile dans la fenêtre
    const petit = H < 700;
    const taille = petit ? 136 : 168;
    const R = taille / 2 - 9;
    const tour = 2 * Math.PI * R;
    const hauteurMax = Math.max(300, Math.min(Math.round(H * 0.58), H - insets.top - insets.bottom - 48));
    const reduire = () => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); setReduit(true); };
    const echelle = apparition.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {/* le fond légèrement assombri : un toucher réduit le repos en barre */}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17,19,26,0.36)', opacity: apparition }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={reduire} accessibilityRole="button" accessibilityLabel={traduire('Réduire le repos')} />
        </Animated.View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingTop: insets.top, paddingBottom: insets.bottom }} pointerEvents="box-none">
          <Animated.View
            accessibilityViewIsModal
            style={{ width: '100%', maxWidth: 520, maxHeight: hauteurMax, borderRadius: 32, backgroundColor: pc.soft, shadowColor: INK, shadowOpacity: 0.16, shadowRadius: 28, shadowOffset: { width: 0, height: 14 }, elevation: 14, opacity: apparition, transform: [{ scale: echelle }] }}
          >
            <View style={{ flexShrink: 1, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 18, paddingRight: 12, paddingTop: 14, paddingBottom: 4 }} accessibilityLiveRegion="polite" accessibilityLabel={traduire("Repos, {0}", fmtClock(left))}>
                {illus.stickers ? <Image source={illus.img('sablier')} style={{ width: 32, height: 32 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
                <Ink size={17} weight="black" color={pc.deep} numberOfLines={1} style={{ flex: 1 }}>{silencieux ? traduire('Sonne sur ta montre') : final ? traduire('Ça repart') : traduire('Repos')}</Ink>
                {fleche(false)}
              </View>
              <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 18, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={{ alignSelf: 'center', width: taille, height: taille, alignItems: 'center', justifyContent: 'center' }}>
                  <Svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} style={{ position: 'absolute' }}>
                    <Circle cx={taille / 2} cy={taille / 2} r={R} stroke="rgba(29,32,41,0.08)" strokeWidth={12} fill="none" />
                    <Circle cx={taille / 2} cy={taille / 2} r={R} stroke={pc.main} strokeWidth={12} fill="none" strokeLinecap="round" strokeDasharray={`${tour} ${tour}`} strokeDashoffset={tour * (1 - frac)} transform={`rotate(-90 ${taille / 2} ${taille / 2})`} />
                  </Svg>
                  <Ink size={petit ? 40 : 48} weight="black" color={final ? pc.deep : INK} style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit>{fmtClock(left)}</Ink>
                  <Ink size={12} weight="extraBold" color={pc.deep}>{traduire('sur {0}', fmtClock(total))}</Ink>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {btn('15 s', traduire('Enlever 15 secondes de repos'), () => onAdd(-15), 'minus')}
                  {btn('15 s', traduire('Ajouter 15 secondes de repos'), () => onAdd(15), 'plus')}
                  <View style={{ flex: 1 }}>{btn(traduire('Passer le repos'), traduire('Passer le repos'), onSkip)}</View>
                </View>
                {children}
              </ScrollView>
            </View>
          </Animated.View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={{ position: 'absolute', left: 12, right: 12, bottom, borderRadius: 26, backgroundColor: pc.soft, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', overflow: 'hidden', shadowColor: INK, shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 10 }}
      accessibilityLiveRegion="polite"
      accessibilityLabel={traduire("Repos, {0}", fmtClock(left))}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 16, paddingRight: 10, paddingTop: 10, paddingBottom: 12 }}>
        {illus.stickers ? <Image source={illus.img('sablier')} style={{ width: 40, height: 40 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Ink size={12} weight="extraBold" color={pc.deep} numberOfLines={1}>{silencieux ? traduire('Sonne sur ta montre') : final ? traduire('Ça repart') : traduire('Repos')}</Ink>
          <Ink size={32} weight="black" color={final ? pc.deep : INK} style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1}>{fmtClock(left)}</Ink>
        </View>
        {btn('15 s', traduire('Enlever 15 secondes de repos'), () => onAdd(-15), 'minus')}
        {btn('15 s', traduire('Ajouter 15 secondes de repos'), () => onAdd(15), 'plus')}
        {btn(traduire('Passer'), traduire('Passer le repos'), onSkip)}
        {grand ? fleche(true) : null}
      </View>
      {/* le temps qui reste, en barre sur toute la largeur */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, backgroundColor: 'rgba(29,32,41,0.06)' }}>
        <View style={{ width: `${Math.round(frac * 1000) / 10}%`, height: 5, backgroundColor: pc.main }} />
      </View>
    </View>
  );
}
