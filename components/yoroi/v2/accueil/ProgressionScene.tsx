/**
 * Ta progression posée dans la scène de l'Accueil (4 décembre 2026, nouvel accueil validé par Houari).
 * En haut : ton rang et ta série de semaines, deux étiquettes blanches. En bas, sur un fondu sombre et en blanc :
 * les points qu'il te reste avant le palier suivant, une fine barre, ton coffre et ton geste du jour, et une phrase
 * qui dit comment on gagne des points. Rien d'inventé : tout vient de l'état de l'armure (lib/v2/armure.ts).
 */
import React, { useEffect, useState } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { DeviceEventEmitter, Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useCoffrePret } from '@/components/yoroi/v2/dojo/useCoffrePret';
import type { ArmureState } from '@/lib/v2/armure';
import { ARMURE_CHANGED_EVENT, openDailyChest } from '@/lib/v2/armure';
import { OuvertureCoffre } from '@/components/yoroi/v2/dojo/OuvertureCoffre';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { GLASS_L, loadHydration, saveHydrationAmount } from '@/lib/v2/accueil/hydration';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { LANG, LANGUES_INFO, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { P, Press } from './kit';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { paletteSombre } from '@/components/yoroi/livePalette';

/** hauteur du bandeau du bas, dans la carte de la scène */
export const BANDEAU_PROGRESSION = 112;

const BLANC = '#FFFFFF';
const BLANC_DOUX = 'rgba(255,255,255,0.78)';

function milliers(n: number): string {
  const sep = LANGUES_INFO[LANG]?.milliers ?? ' ';
  return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

function Trait({ d, plein }: { d: string; plein?: boolean }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill={plein ? BLANC : 'none'} stroke={BLANC} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

export function ProgressionBas({ armure }: { armure: ArmureState | null }) {
  const router = useRouter();
  const coffre = useCoffrePret();
  if (!armure) return null;
  const reste = armure.xpToNext ?? null;
  const prochain = armure.nextStep?.name ?? null;
  const part = Math.max(0, Math.min(1, armure.rankProgress ?? 0));
  const geste = armure.gesteToday?.done ?? false;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <Ink size={17} weight="black" color={BLANC} numberOfLines={1} style={{ flexShrink: 1 }}>
          {reste != null && reste > 0 ? traduire('Encore {0} points', milliers(reste)) : traduire('Palier atteint')}
        </Ink>
        {prochain ? (
          <Ink size={12} weight="bold" color={BLANC_DOUX} numberOfLines={1}>
            {traduire('pour passer {0}', prochain)}
          </Ink>
        ) : null}
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(part * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: BLANC }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Press onPress={() => router.push('/(tabs)/dojo' as never)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 }}>
          <Trait d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 10v10M9 14h6" />
          <Ink size={13} weight="extraBold" color={BLANC}>{coffre ? traduire('Coffre prêt') : traduire('Coffre ouvert')}</Ink>
        </Press>
        <View style={{ width: 1, height: 14, backgroundColor: 'rgba(255,255,255,0.3)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Trait d={geste ? 'M5 12l5 5 9-10' : 'M12 6v6l4 2'} />
          <Ink size={13} weight="extraBold" color={BLANC}>{geste ? traduire('Geste du jour fait') : traduire('Geste du jour à faire')}</Ink>
        </View>
      </View>
      <Ink size={11} weight="bold" color={BLANC_DOUX} numberOfLines={1}>
        {traduire('Chaque séance et chaque pesée te donnent des points.')}
      </Ink>
    </View>
  );
}

export function ProgressionHaut({ armure }: { armure: ArmureState | null }) {
  if (!armure) return null;
  const serie = armure.weekStreak ?? 0;
  return (
    <View pointerEvents="none" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 5, paddingRight: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.94)' }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={13} weight="black" color={P.ink}>{String((armure.rank?.index ?? 0) + 1)}</Ink>
        </View>
        <View>
          <Ink size={9} weight="black" color={P.ink2} style={{ letterSpacing: 1 }}>{traduire('TON RANG')}</Ink>
          <Ink size={13} weight="black" color={P.ink} numberOfLines={1}>{armure.rankTitle ?? armure.rank?.name ?? ''}</Ink>
        </View>
      </View>
      {serie > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.94)' }}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="#E8590C">
            <Path d="M12 2c1 5 6 6 6 12a6 6 0 0 1-12 0c0-3.5 2.2-5 2.6-7.4 1 1.3 2 2.2 3.4 2.4C12.3 7 11 5 12 2z" />
          </Svg>
          <Ink size={12} weight="black" color={P.ink}>{traduirePluriel(serie, serie > 1, '{0} semaine', '{0} semaines', serie)}</Ink>
        </View>
      ) : null}
    </View>
  );
}

/**
 * 5 décembre 2026, idée E choisie par Houari : la scène reste propre, ta progression vit dans une bande blanche
 * dessous. À gauche ton rang et sa barre, à droite le bouton du coffre selon son état :
 * fermé (geste du jour à faire) en bleu « Mon geste », prêt à ouvrir en JAUNE « Ouvrir », ouvert en gris discret.
 */
export function BandeProgression({ armure }: { armure: ArmureState | null }) {
  const router = useRouter();
  const illus = useIllustrations();
  const sombre = paletteSombre();
  if (!armure) return null;
  const reste = armure.xpToNext ?? null;
  const prochain = armure.nextStep?.name ?? null;
  const part = Math.max(0, Math.min(1, armure.rankProgress ?? 0));
  const etat = armure.coffre?.etat ?? (armure.gesteToday?.done ? 'pret' : 'verrouille');
  const fond = sombre ? P.ink : P.white;
  const encre = sombre ? P.paper : P.ink;
  const doux = sombre ? 'rgba(255,255,255,0.65)' : P.ink2;
  const bouton =
    etat === 'pret'
      ? { libelle: traduire('Ouvrir'), fond: '#F2C14E', texte: '#1B1F3B', sticker: 'coffre_ferme' as const, route: '/(tabs)/dojo', a11y: traduire('Ton coffre est prêt : l’ouvrir') }
      : etat === 'ouvert'
        ? { libelle: traduire('Ouvert'), fond: sombre ? 'rgba(255,255,255,0.08)' : '#F1F3F9', texte: doux, sticker: 'coffre_ouvert' as const, route: '/(tabs)/dojo', a11y: traduire('Coffre du jour ouvert. Voir le Dojo') }
        : { libelle: traduire('Mon geste'), fond: '#2B3A8F', texte: '#FFFFFF', sticker: 'coffre_ferme' as const, route: '/ajouter', a11y: traduire('Fais ton geste du jour : une séance, une pesée ou un verre d’eau ouvre ton coffre') };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 24, backgroundColor: fond, paddingVertical: 12, paddingLeft: 16, paddingRight: 10, shadowColor: '#1B2A44', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 }}>
      <Pressable onPress={() => router.push('/(tabs)/dojo' as never)} accessibilityRole="button" accessibilityLabel={traduire('Ton rang : {0}. Voir le Dojo', armure.rankTitle ?? armure.rank?.name ?? '')} style={{ flex: 1, minWidth: 0, gap: 7 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <Ink size={15} weight="black" color={encre} numberOfLines={1} style={{ flexShrink: 1 }}>{armure.rankTitle ?? armure.rank?.name ?? ''}</Ink>
          <Ink size={12} weight="bold" color={doux} numberOfLines={1}>
            {reste != null && reste > 0 && prochain ? traduire('{0} pts → {1}', milliers(reste), prochain) : traduire('Palier atteint')}
          </Ink>
        </View>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: sombre ? 'rgba(255,255,255,0.15)' : '#E3E8F6', overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(part * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: sombre ? '#AFC0F2' : '#2B3A8F' }} />
        </View>
      </Pressable>
      <Pressable
        onPress={() => router.push(bouton.route as never)}
        accessibilityRole="button"
        accessibilityLabel={bouton.a11y}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingLeft: 6, paddingRight: 12, borderRadius: 18, backgroundColor: bouton.fond, opacity: pressed ? 0.85 : 1, shadowColor: etat === 'pret' ? '#F2C14E' : '#000', shadowOpacity: etat === 'pret' ? 0.45 : 0, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } })}
      >
        <Image source={illus.img(bouton.sticker)} style={{ width: 30, height: 30 }} resizeMode="contain" accessibilityIgnoresInvertColors />
        <Ink size={13} weight="black" color={bouton.texte} numberOfLines={1}>{bouton.libelle}</Ink>
      </Pressable>
    </View>
  );
}

/**
 * 6 décembre 2026 (Houari, après l'avis d'un collègue : « trop d'infos sur l'accueil ») : la bande de progression
 * entre DANS la scène, pour gagner de la place.
 *  - en haut à gauche : un rond de progression vers le palier suivant, ton rang au milieu, son nom à côté ;
 *  - en bas à droite : un rond avec ton coffre. Bleu nuit « geste à faire », or qui brille « prêt à ouvrir »,
 *    blanc discret « déjà ouvert ».
 * Le détail (points, série, paliers) reste dans l'onglet Dojo, qui s'ouvre d'un toucher sur le rond.
 */
export function ProgressionDansScene({ armure }: { armure: ArmureState | null }) {
  const router = useRouter();
  const illus = useIllustrations();
  // 7 décembre 2026 (Houari : « quand je clique sur le coffre, ça n'ouvre pas le coffre ») : le coffre s'ouvre ici même
  const [ouverture, setOuverture] = useState(false);
  if (!armure) return null;
  const part = Math.max(0, Math.min(1, armure.rankProgress ?? 0));
  const etat = armure.coffre?.etat ?? (armure.gesteToday?.done ? 'pret' : 'verrouille');
  const nom = armure.rankTitle ?? armure.rank?.name ?? '';
  const grand = !!armure.coffre?.grand;
  const toucherCoffre = () => {
    impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
    // le grand coffre garde son ouverture dans le Dojo (essai de scène offert)
    if (etat === 'pret' && !grand) return setOuverture(true);
    if (etat === 'pret' || etat === 'ouvert') return router.push('/(tabs)/dojo' as never);
    appAlert(traduire('Ton coffre est encore fermé'), traduire('Il s’ouvre après ton geste du jour : une séance, une pesée ou un verre d’eau.'), [
      { text: traduire('Plus tard'), style: 'cancel' },
      { text: traduire('Noter une séance ou une pesée'), onPress: () => router.push('/ajouter' as never) },
      {
        text: traduire('Boire un verre d’eau'),
        onPress: () => {
          void (async () => {
            const h = await loadHydration();
            await saveHydrationAmount(Math.round((h.amount + GLASS_L) * 1000) / 1000, h.goal);
            DeviceEventEmitter.emit(ARMURE_CHANGED_EVENT);
            DeviceEventEmitter.emit('YOROI_DATA_CHANGED');
          })().catch(() => {});
        },
      },
    ]);
  };
  // 7 décembre 2026 (Houari : « trop grand et trop moche ») : une petite pastille sombre en verre, anneau doré
  const T = 26;
  const ep = 3;
  const r = (T - ep) / 2;
  const tour = 2 * Math.PI * r;
  const coffre =
    etat === 'pret'
      ? { fond: '#F2C14E', bord: '#FFFFFF', sticker: 'coffre_ferme' as const, route: '/(tabs)/dojo', a11y: traduire('Ton coffre est prêt : l’ouvrir'), ombre: '#F2C14E', mot: traduire('Ouvrir') }
      : etat === 'ouvert'
        ? { fond: 'rgba(255,255,255,0.9)', bord: 'rgba(255,255,255,0.9)', sticker: 'coffre_ouvert' as const, route: '/(tabs)/dojo', a11y: traduire('Coffre du jour ouvert. Voir le Dojo'), ombre: '#000', mot: null }
        : { fond: '#2B3A8F', bord: '#FFFFFF', sticker: 'coffre_ferme' as const, route: '/ajouter', a11y: traduire('Fais ton geste du jour : une séance, une pesée ou un verre d’eau ouvre ton coffre'), ombre: '#000', mot: null };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      <Pressable
        onPress={() => router.push('/(tabs)/dojo' as never)}
        accessibilityRole="button"
        accessibilityLabel={traduire('Ton rang : {0}, {1} pour cent vers le palier suivant. Voir le Dojo', nom, Math.round(part * 100))}
        hitSlop={8}
        style={({ pressed }) => ({ position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 3, paddingRight: 10, paddingVertical: 3, borderRadius: 18, backgroundColor: 'rgba(14,17,38,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', opacity: pressed ? 0.8 : 1 })}
      >
        <View style={{ width: T, height: T, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={T} height={T} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={T / 2} cy={T / 2} r={r} stroke="rgba(255,255,255,0.22)" strokeWidth={ep} fill="none" />
            <Circle cx={T / 2} cy={T / 2} r={r} stroke="#F2C14E" strokeWidth={ep} fill="none" strokeLinecap="round" strokeDasharray={`${tour * part} ${tour}`} />
          </Svg>
          <Ink size={11} weight="black" color="#FFFFFF">{String((armure.rank?.index ?? 0) + 1)}</Ink>
        </View>
        <Ink size={12.5} weight="extraBold" color="#FFFFFF" numberOfLines={1} style={{ letterSpacing: 0.3 }}>{nom}</Ink>
      </Pressable>
      <Pressable
        onPress={toucherCoffre}
        accessibilityRole="button"
        accessibilityLabel={coffre.a11y}
        style={({ pressed }) => ({ position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4, height: 54, minWidth: 54, paddingHorizontal: coffre.mot ? 10 : 0, justifyContent: 'center', borderRadius: 27, backgroundColor: coffre.fond, borderWidth: 2, borderColor: coffre.bord, opacity: pressed ? 0.85 : 1, shadowColor: coffre.ombre, shadowOpacity: etat === 'pret' ? 0.6 : 0.2, shadowRadius: etat === 'pret' ? 14 : 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 })}
      >
        <CoffreTremble actif={etat !== 'ouvert'}>
          <Image source={illus.img(coffre.sticker)} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityIgnoresInvertColors />
        </CoffreTremble>
        {coffre.mot ? <Ink size={13} weight="black" color="#1B1F3B">{coffre.mot}</Ink> : null}
      </Pressable>
      <OuvertureCoffre
        visible={ouverture}
        grand={false}
        serie={armure.serie?.jours ?? 0}
        ouvrir={async () => {
          const r = await openDailyChest().catch(() => null);
          return r ? { ...r, cadeau: null } : null;
        }}
        onClose={() => {
          setOuverture(false);
          DeviceEventEmitter.emit(ARMURE_CHANGED_EVENT);
        }}
      />
    </View>
  );
}

/**
 * 6 décembre 2026 (Houari : « le coffre doit trembler », puis « toutes les 2 secondes, avec des parenthèses de chaque
 * côté ») : une petite secousse de 0,6 s toutes les 2 s tant que le coffre n'est pas ouvert, et deux petits traits
 * courbes de chaque côté qui apparaissent pendant la secousse, comme un objet qui vibre dans une bande dessinée.
 * Rien si « Réduire les animations » est allumé dans le téléphone.
 */
const ARC_TREMBLE = '#F2C94C';
function Vibrations({ cote }: { cote: 'gauche' | 'droite' }) {
  // deux arcs : « (( » à gauche, « )) » à droite
  const g = cote === 'gauche';
  const arc = (x: number, h: number) => (g ? `M${x} ${10 - h} Q${x - 4} 10 ${x} ${10 + h}` : `M${x} ${10 - h} Q${x + 4} 10 ${x} ${10 + h}`);
  return (
    <Svg width={14} height={20} viewBox="0 0 14 20">
      <Path d={arc(g ? 9 : 5, 4)} stroke={ARC_TREMBLE} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d={arc(g ? 4.5 : 9.5, 7)} stroke={ARC_TREMBLE} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

function CoffreTremble({ actif, children }: { actif: boolean; children: React.ReactNode }) {
  const angle = useSharedValue(0);
  const traits = useSharedValue(0);
  const reduit = useReducedMotion();
  useEffect(() => {
    if (!actif || reduit) return;
    const secouer = () => {
      angle.value = withSequence(
        withTiming(-12, { duration: 70 }),
        withTiming(12, { duration: 90 }),
        withTiming(-10, { duration: 90 }),
        withTiming(10, { duration: 90 }),
        withTiming(-6, { duration: 80 }),
        withTiming(0, { duration: 80 }),
      );
      traits.value = withSequence(withTiming(1, { duration: 90 }), withTiming(1, { duration: 380 }), withTiming(0, { duration: 160 }));
    };
    const t = setInterval(secouer, 2000);
    const premier = setTimeout(secouer, 900);
    return () => {
      clearInterval(t);
      clearTimeout(premier);
      angle.value = 0;
      traits.value = 0;
    };
  }, [actif, reduit, angle, traits]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  const gauche = useAnimatedStyle(() => ({ opacity: traits.value, transform: [{ translateX: (1 - traits.value) * 3 }, { scale: 0.8 + 0.2 * traits.value }] }));
  const droite = useAnimatedStyle(() => ({ opacity: traits.value, transform: [{ translateX: -(1 - traits.value) * 3 }, { scale: 0.8 + 0.2 * traits.value }] }));
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -15 }, gauche]}>
        <Vibrations cote="gauche" />
      </Animated.View>
      <Animated.View style={style}>{children}</Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -15 }, droite]}>
        <Vibrations cote="droite" />
      </Animated.View>
    </View>
  );
}
