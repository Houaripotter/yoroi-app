/**
 * Fil social (étape 3, 5 décembre 2026) : une publication.
 * Avatar, pseudo, date, texte, en-tête de la séance (EnTeteSeancePub), photo, J'aime, commentaires,
 * et le menu « ... » : Masquer, Signaler, Bloquer l'auteur, ou Supprimer si c'est la tienne.
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { memo, useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, Animated, Platform, Pressable, View } from 'react-native';
import { Heart, MessageCircle, Plus } from 'lucide-react-native';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useCarteA } from '@/components/yoroi/v2/seances/kitA';
import { Avatar } from '@/components/yoroi/v2/classements/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { bloquer, codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { basculerJaime, masquerPublication, supprimerPublication } from '@/lib/v2/social/fil';
import type { Publication } from '@/lib/v2/social/fil';
import { ilYA } from './commun';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { BasculeJaime, etatJaime } from '@/lib/v2/social/filOptimiste';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { PhotoFil } from './PhotoFil';
import { BulleReactions, IconeReaction, libelleReaction } from './BulleReactions';
import { reagir } from '@/lib/v2/social/reactions';
import { appliquerReaction, reactionsTriees } from '@/lib/v2/social/reactionsCalcul';
import type { EtatReactions, TypeReaction } from '@/lib/v2/social/reactionsCalcul';
import { EnTeteSeancePub } from './EnTeteSeancePub';

// 8 décembre 2026 (passe premium) : l'en-tête de séance est dans EnTeteSeancePub (sport, chiffres, records)

function erreur(e: unknown) {
  appAlert(traduire('Action impossible'), messageErreur(codeErreur(e)));
}

/**
 * 8 décembre 2026 (passe premium) : la carte est mémorisée. Elle ne se redessine que si SA publication change :
 * les écrans passent des fonctions stables qui reçoivent la publication en argument.
 */
/** Les réactions données, en petits stickers serrés (les trois plus données) */
function PileReactions({ e }: { e: EtatReactions | null }) {
  const l = reactionsTriees(e);
  if (!l.length) return null;
  return (
    <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {l.map((x, i) => (
        <View key={x.type} style={{ marginLeft: i ? -6 : 0 }}>
          <IconeReaction type={x.type} taille={20} />
        </View>
      ))}
    </View>
  );
}

export const CartePublication = memo(function CartePublication({
  p,
  onOuvrir,
  onSignaler,
  onRetiree,
  onSuivre,
  onProfil,
  onQuiAime,
  reactions,
}: {
  p: Publication;
  /** 8 décembre 2026 : les réactions sportives de la publication ; absentes si le serveur ne les a pas (simple j'aime) */
  reactions?: EtatReactions | null;
  /** 8 décembre 2026 (comme INRO) : toucher la photo ou le pseudo de l'auteur ouvre son aperçu */
  onProfil?: (p: Publication) => void;
  /** 8 décembre 2026 (comme INRO) : toucher le nombre de j'aime montre qui a aimé */
  onQuiAime?: (p: Publication) => void;
  /** 7 décembre 2026 : « + Suivre » sur la publication de quelqu'un qu'on ne suit pas encore, comme INRO */
  onSuivre?: (p: Publication) => void;
  onOuvrir?: (p: Publication) => void;
  onSignaler: (p: Publication) => void;
  /** la publication sort du fil (masquée, supprimée, auteur bloqué) */
  onRetiree: (id: string, auteurBloque?: string) => void;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const reduit = useMouvementReduit();
  // double toucher sur la carte ou la photo pour aimer, avec le cœur YOROI qui grossit puis disparaît (comme INRO)
  const dernierToucher = useRef(0);
  const coeur = useRef(new Animated.Value(0)).current;
  // le petit rebond du bouton quand on aime
  const rebond = useRef(new Animated.Value(1)).current;
  // 8 décembre 2026 (passe premium) : le cœur change tout de suite ; le serveur confirme derrière.
  // S'il refuse, le cœur revient comme avant et un message le dit.
  const [j, setJ] = useState({ aime: p.liked_by_me, nb: p.likes });
  const aime = j.aime;
  const nb = j.nb;
  const bascule = useRef<BasculeJaime | null>(null);
  if (!bascule.current) {
    bascule.current = new BasculeJaime(
      p.liked_by_me,
      () => basculerJaime(p.id),
      (a) => setJ((x) => etatJaime(x, a)),
      (e) => montrerToast(traduire('Ton j’aime n’est pas passé. {0}', messageErreur(codeErreur(e))), 'erreur'),
    );
  }

  useEffect(() => {
    // la publication relue fait foi, sauf pendant un envoi
    if (bascule.current?.recaler(p.liked_by_me)) setJ({ aime: p.liked_by_me, nb: p.likes });
  }, [p.liked_by_me, p.likes]);

  // 8 décembre 2026 (passe premium) : les réactions sportives, appliquées tout de suite elles aussi
  const [reac, setReac] = useState<EtatReactions | null>(reactions ?? null);
  const reacEnvoi = useRef(false);
  const [bulle, setBulle] = useState(false);
  useEffect(() => {
    if (!reacEnvoi.current) setReac(reactions ?? null);
  }, [reactions]);

  const ouvrirBulle = () => {
    if (!reac || bascule.current?.occupe || reacEnvoi.current) return;
    impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
    setBulle(true);
  };

  const choisirReaction = async (t: TypeReaction | 'jaime') => {
    setBulle(false);
    if (!reac) return;
    const nouveau = t === 'jaime' ? null : t;
    // le simple j'aime, sans réaction à retirer : le cœur habituel
    if (!nouveau && !reac.moi) {
      jaime(true);
      return;
    }
    if (nouveau === reac.moi) return;
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    const avant = reac;
    const aimait = !!bascule.current?.etat;
    reacEnvoi.current = true;
    setReac(appliquerReaction(reac, nouveau));
    // réagir compte comme un j'aime : le serveur l'ajoute, l'écran aussi tout de suite
    if (nouveau && !aimait) bascule.current?.forcer(true);
    if (nouveau && !aimait && reduit === false) {
      rebond.setValue(0.8);
      Animated.spring(rebond, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }).start();
    }
    try {
      await reagir(p.id, nouveau);
    } catch (e) {
      setReac(avant);
      if (nouveau && !aimait) bascule.current?.forcer(false);
      montrerToast(traduire('Ta réaction n’est pas passée. {0}', messageErreur(codeErreur(e))), 'erreur');
    } finally {
      reacEnvoi.current = false;
    }
  };

  const jaime = (vouloir?: boolean) => {
    const cible = vouloir ?? !bascule.current?.etat;
    if (cible === bascule.current?.etat) return;
    // ne plus aimer retire aussi ta réaction (le serveur fait pareil)
    if (!cible && reac?.moi) setReac((x) => (x ? appliquerReaction(x, null) : x));
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    if (cible && reduit === false) {
      rebond.setValue(0.8);
      Animated.spring(rebond, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }).start();
    }
    void bascule.current?.vouloir(cible);
  };

  const supprimer = () =>
    appAlert(traduire('Supprimer cette publication ?'), traduire('Elle disparaît pour tout le monde, avec ses commentaires et sa photo.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Supprimer'), style: 'destructive', onPress: () => void supprimerPublication(p).then(() => onRetiree(p.id)).catch(erreur) },
    ]);

  const bloquerAuteur = () =>
    appAlert(traduire('Bloquer {0} ?', p.pseudo), traduire('Vous ne verrez plus rien l’un de l’autre. Il n’est pas prévenu.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Bloquer'), style: 'destructive', onPress: () => void bloquer(p.author).then(() => onRetiree(p.id, p.author)).catch(erreur) },
    ]);

  const menu = () => {
    const actions: { label: string; danger?: boolean; faire: () => void }[] = p.is_mine
      ? [{ label: traduire('Supprimer'), danger: true, faire: supprimer }]
      : [
          { label: traduire('Masquer de mon fil'), faire: () => void masquerPublication(p.id).then(() => onRetiree(p.id)).catch(erreur) },
          { label: traduire('Signaler'), faire: () => onSignaler(p) },
          { label: traduire('Bloquer {0}', p.pseudo), danger: true, faire: bloquerAuteur },
        ];
    if (Platform.OS === 'ios') {
      const options = [...actions.map((a) => a.label), traduire('Annuler')];
      const rouges = actions.map((a, i) => (a.danger ? i : -1)).filter((i) => i >= 0);
      ActionSheetIOS.showActionSheetWithOptions({ options, cancelButtonIndex: options.length - 1, destructiveButtonIndex: rouges }, (i) => {
        if (i < actions.length) actions[i].faire();
      });
    } else {
      appAlert(p.pseudo, undefined, [...actions.map((a) => ({ text: a.label, style: a.danger ? ('destructive' as const) : ('default' as const), onPress: a.faire })), { text: traduire('Annuler'), style: 'cancel' as const }]);
    }
  };

  const resume = p.summary && Object.keys(p.summary).length ? p.summary : null;
  const toucher = () => {
    const t = Date.now();
    if (t - dernierToucher.current < 300) {
      dernierToucher.current = 0;
      // double toucher : on aime (jamais on n'enlève le j'aime), et le cœur apparaît même si c'était déjà aimé
      if (aime) impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      else jaime(true);
      coeur.stopAnimation();
      coeur.setValue(0);
      if (reduit === false) {
        Animated.sequence([
          Animated.spring(coeur, { toValue: 1, useNativeDriver: true, friction: 5 }),
          Animated.timing(coeur, { toValue: 0, duration: 260, delay: 380, useNativeDriver: true }),
        ]).start();
      } else {
        // Réduire les animations : le cœur apparaît et s'efface, sans grossir
        Animated.sequence([
          Animated.timing(coeur, { toValue: 1, duration: 120, useNativeDriver: true }),
          Animated.timing(coeur, { toValue: 0, duration: 200, delay: 420, useNativeDriver: true }),
        ]).start();
      }
    } else {
      dernierToucher.current = t;
    }
  };

  return (
    <View style={[carte, { padding: 14, gap: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={onProfil ? () => onProfil(p) : undefined} disabled={!onProfil} accessibilityRole={onProfil ? 'button' : undefined} accessibilityLabel={onProfil ? traduire('Profil de {0}, {1}', p.pseudo, ilYA(p.created_at)) : undefined} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar cle={p.avatar_key} taille={44} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Ink size={15.5} weight="black" numberOfLines={1}>
              {p.pseudo}
            </Ink>
            <Ink size={12.5} weight="medium" color={c.textMuted}>
              {ilYA(p.created_at)}
            </Ink>
          </View>
        </Pressable>
        {onSuivre && !p.is_mine && !p.is_friend && !p.followed_by_me ? (
          <Pressable onPress={() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); onSuivre(p); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={traduire('Suivre {0}', p.pseudo)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, paddingHorizontal: 8, opacity: pressed ? 0.6 : 1 })}>
            <Plus size={16} color={c.accentText} strokeWidth={2.6} />
            <Ink size={14.5} weight="extraBold" color={c.accentText}>{traduire('Suivre')}</Ink>
          </Pressable>
        ) : null}
        <Pressable onPress={menu} hitSlop={10} accessibilityRole="button" accessibilityLabel={traduire('Plus d’actions')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : 'transparent' })}>
          <Ink size={22} weight="black" color={c.textSecondary}>
            ···
          </Ink>
        </Pressable>
      </View>

      {p.body ? (
        <Ink size={15} weight="medium" style={{ lineHeight: 21, paddingHorizontal: 2 }}>
          {p.body}
        </Ink>
      ) : null}

      <Pressable onPress={toucher} accessibilityHint={traduire('Touche deux fois pour aimer')} style={{ gap: 10 }}>
        {resume ? <EnTeteSeancePub resume={resume} /> : null}

        {p.photo_path ? <PhotoFil chemin={p.photo_path} label={traduire('Photo de {0}', p.pseudo)} /> : null}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', opacity: coeur, transform: [{ scale: reduit === false ? coeur.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.15] }) : 1 }] }}>
          <StickerSinon nom="coeur" taille={120}>
            <Heart size={96} color="#FFFFFF" fill="#FFFFFF" />
          </StickerSinon>
        </Animated.View>
      </Pressable>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 2 }}>
        <Pressable
          onPress={() => jaime()}
          onLongPress={reac ? ouvrirBulle : undefined}
          delayLongPress={280}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityState={{ selected: aime }}
          accessibilityLabel={aime ? traduire('Ne plus aimer') : traduire('J’aime')}
          accessibilityValue={reac?.moi ? { text: traduire('Ta réaction : {0}', libelleReaction(reac.moi)) } : undefined}
          accessibilityHint={reac ? traduire('Appui long pour choisir une réaction') : undefined}
          accessibilityActions={reac ? [{ name: 'activate' }, { name: 'longpress', label: traduire('Choisir une réaction') }] : undefined}
          onAccessibilityAction={(ev) => {
            if (ev.nativeEvent.actionName === 'longpress') ouvrirBulle();
            else jaime();
          }}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, minWidth: 44, opacity: pressed ? 0.6 : 1 })}
        >
          <Animated.View style={{ transform: [{ scale: rebond }] }}>
            {reac?.moi ? <IconeReaction type={reac.moi} taille={28} /> : <Heart size={26} color={aime ? '#E5484D' : c.ink} fill={aime ? '#E5484D' : 'transparent'} strokeWidth={2.2} />}
          </Animated.View>
          {nb > 0 && !onQuiAime ? <Ink size={15} weight="extraBold">{String(nb)}</Ink> : null}
        </Pressable>
        {nb > 0 && onQuiAime ? (
          <Pressable onPress={() => onQuiAime(p)} hitSlop={8} accessibilityRole="button" accessibilityLabel={traduire('Voir qui a aimé')} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: -12, opacity: pressed ? 0.6 : 1 })}>
            <PileReactions e={reac} />
            <Ink size={15} weight="extraBold">{String(nb)}</Ink>
          </Pressable>
        ) : nb > 0 ? (
          <View style={{ marginLeft: -12 }}>
            <PileReactions e={reac} />
          </View>
        ) : null}
        {onOuvrir ? (
          <Pressable
            onPress={() => onOuvrir(p)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={traduirePluriel(p.comments, p.comments > 1, '{0} commentaire', '{0} commentaires', p.comments)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, minWidth: 44, opacity: pressed ? 0.6 : 1 })}
          >
            <MessageCircle size={24} color={c.ink} strokeWidth={2.2} />
            {p.comments > 0 ? <Ink size={15} weight="extraBold">{String(p.comments)}</Ink> : null}
          </Pressable>
        ) : null}
      </View>
      {bulle && reac ? <BulleReactions actuelle={reac.moi ?? (aime ? 'jaime' : null)} onChoisir={(t) => void choisirReaction(t)} onFermer={() => setBulle(false)} /> : null}
      {onOuvrir && p.comments > 0 ? (
        <Pressable onPress={() => onOuvrir(p)} accessibilityRole="button" style={{ paddingHorizontal: 2, marginTop: -8, minHeight: 44, justifyContent: 'center' }}>
          <Ink size={14} weight="bold" color={c.textMuted}>
            {p.comments > 1 ? traduire('Voir les {0} commentaires', p.comments) : traduire('Voir le commentaire')}
          </Ink>
        </Pressable>
      ) : null}
    </View>
  );
});
