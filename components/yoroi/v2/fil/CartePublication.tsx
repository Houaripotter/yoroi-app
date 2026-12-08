/**
 * Fil social (étape 3, 5 décembre 2026) : une publication.
 * Avatar, pseudo, date, texte, résumé de séance en pastilles, photo, J'aime, commentaires,
 * et le menu « ... » : Masquer, Signaler, Bloquer l'auteur, ou Supprimer si c'est la tienne.
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, Animated, Platform, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, MessageCircle, Plus } from 'lucide-react-native';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { Image } from 'expo-image';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useCarteA } from '@/components/yoroi/v2/seances/kitA';
import { Avatar } from '@/components/yoroi/v2/classements/kit';
import { getSportName } from '@/lib/sports';
import { DECIMAL, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { bloquer, codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { basculerJaime, lienPhoto, masquerPublication, supprimerPublication } from '@/lib/v2/social/fil';
import type { Publication, ResumePublication } from '@/lib/v2/social/fil';
import { ilYA } from './commun';

/**
 * 7 décembre 2026 (Houari : « les deux apps doivent avoir le même bel affichage ») : la séance en grande carte
 * orange, comme dans le fil d'INRO (components/social/CarteFil.tsx) : le titre, puis la ligne des chiffres.
 */
const DEGRADE_SEANCE: [string, string] = ['#B4532A', '#F28C1B'];

function nomSport(id: string): string {
  try {
    return getSportName(id);
  } catch {
    return id;
  }
}

function titreResume(r: ResumePublication): string {
  if (r.titre) return r.titre;
  return r.sport ? traduire('Séance de {0}', nomSport(r.sport)) : traduire('Séance du jour');
}

function pastillesResume(r: ResumePublication | null): string[] {
  if (!r) return [];
  const p: string[] = [];
  if (r.titre && r.sport) p.push(nomSport(r.sport));
  if (r.minutes) p.push(traduire('{0} min', r.minutes));
  if (r.exercices) p.push(traduirePluriel(r.exercices, r.exercices > 1, '{0} exercice', '{0} exercices', r.exercices));
  if (r.series) p.push(traduirePluriel(r.series, r.series > 1, '{0} série', '{0} séries', r.series));
  if (r.tonnage_kg) p.push(traduire('{0} kg soulevés', r.tonnage_kg.toLocaleString()));
  if (r.distance_km) p.push(traduire('{0} km', String(r.distance_km).replace('.', DECIMAL)));
  if (r.rounds) p.push(traduirePluriel(r.rounds, r.rounds > 1, '{0} round', '{0} rounds', r.rounds));
  return p;
}

function erreur(e: unknown) {
  appAlert(traduire('Action impossible'), messageErreur(codeErreur(e)));
}

export function CartePublication({
  p,
  onOuvrir,
  onSignaler,
  onRetiree,
  onSuivre,
  onProfil,
  onQuiAime,
}: {
  p: Publication;
  /** 8 décembre 2026 (comme INRO) : toucher la photo ou le pseudo de l'auteur ouvre son aperçu */
  onProfil?: () => void;
  /** 8 décembre 2026 (comme INRO) : toucher le nombre de j'aime montre qui a aimé */
  onQuiAime?: () => void;
  /** 7 décembre 2026 : « + Suivre » sur la publication de quelqu'un qu'on ne suit pas encore, comme INRO */
  onSuivre?: () => void;
  onOuvrir?: () => void;
  onSignaler: (p: Publication) => void;
  /** la publication sort du fil (masquée, supprimée, auteur bloqué) */
  onRetiree: (id: string, auteurBloque?: string) => void;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const [photo, setPhoto] = useState<string | null>(null);
  // la photo (ou la carte de séance choisie) garde ses proportions : rien n'est coupé
  const [ratio, setRatio] = useState(4 / 5);
  // double toucher sur la carte ou la photo pour aimer, avec un cœur qui apparaît (comme INRO)
  const dernierToucher = useRef(0);
  const coeur = useRef(new Animated.Value(0)).current;
  const [aime, setAime] = useState(p.liked_by_me);
  const [nb, setNb] = useState(p.likes);

  useEffect(() => {
    setAime(p.liked_by_me);
    setNb(p.likes);
  }, [p.liked_by_me, p.likes]);

  useEffect(() => {
    let vivant = true;
    if (p.photo_path) void lienPhoto(p.photo_path).then((u) => vivant && setPhoto(u));
    return () => {
      vivant = false;
    };
  }, [p.photo_path]);

  const jaime = async () => {
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    const avant = aime;
    setAime(!avant);
    setNb((n) => n + (avant ? -1 : 1));
    try {
      const r = await basculerJaime(p.id);
      setAime(r);
    } catch (e) {
      setAime(avant);
      setNb((n) => n + (avant ? 1 : -1));
      erreur(e);
    }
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

  const pastilles = pastillesResume(p.summary);
  const resume = p.summary && Object.keys(p.summary).length ? p.summary : null;
  const toucher = () => {
    const t = Date.now();
    if (t - dernierToucher.current < 300) {
      dernierToucher.current = 0;
      if (!aime) void jaime();
      coeur.setValue(0);
      Animated.sequence([
        Animated.spring(coeur, { toValue: 1, useNativeDriver: true, friction: 5 }),
        Animated.timing(coeur, { toValue: 0, duration: 260, delay: 380, useNativeDriver: true }),
      ]).start();
    } else {
      dernierToucher.current = t;
    }
  };

  return (
    <View style={[carte, { padding: 14, gap: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={onProfil} disabled={!onProfil} accessibilityRole={onProfil ? 'button' : undefined} accessibilityLabel={onProfil ? traduire('Profil de {0}', p.pseudo) : undefined} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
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
          <Pressable onPress={() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); onSuivre(); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={traduire('Suivre {0}', p.pseudo)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 36, paddingHorizontal: 8, opacity: pressed ? 0.6 : 1 })}>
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
        {resume ? (
          <LinearGradient colors={DEGRADE_SEANCE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 18, minHeight: 124, justifyContent: 'center', overflow: 'hidden' }}>
            <Ink size={10.5} weight="black" color="rgba(255,255,255,0.92)" style={{ letterSpacing: 1, paddingRight: 80 }}>{traduire('SÉANCE YOROI')}</Ink>
            <Ink size={25} weight="black" tight color="#FFFFFF" numberOfLines={2} style={{ marginTop: 4, paddingRight: 76 }}>{titreResume(resume)}</Ink>
            {pastilles.length ? (
              <Ink size={13} weight="extraBold" color="rgba(255,255,255,0.94)" numberOfLines={2} style={{ marginTop: 4, paddingRight: 86 }}>{pastilles.join(', ')}</Ink>
            ) : null}
            <View pointerEvents="none" style={{ position: 'absolute', right: 6, bottom: 2 }}>
              <StickerSinon nom="force_eclair" taille={92} />
            </View>
          </LinearGradient>
        ) : null}

        {p.photo_path ? (
          <View style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: c.fillSoft, aspectRatio: ratio }}>
            {photo ? (
              <Image
                source={{ uri: photo }}
                style={{ flex: 1 }}
                contentFit="cover"
                accessibilityLabel={traduire('Photo de {0}', p.pseudo)}
                transition={150}
                onLoad={(e) => {
                  const w = e.source?.width ?? 0;
                  const h = e.source?.height ?? 0;
                  if (w > 0 && h > 0) setRatio(Math.max(0.6, Math.min(1.6, w / h)));
                }}
              />
            ) : null}
          </View>
        ) : null}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', opacity: coeur, transform: [{ scale: coeur.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.15] }) }] }}>
          <Heart size={96} color="#FFFFFF" fill="#FFFFFF" />
        </Animated.View>
      </Pressable>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 2 }}>
        <Pressable
          onPress={() => void jaime()}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityState={{ selected: aime }}
          accessibilityLabel={aime ? traduire('Ne plus aimer') : traduire('J’aime')}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, opacity: pressed ? 0.6 : 1 })}
        >
          <Heart size={26} color={aime ? '#E5484D' : c.ink} fill={aime ? '#E5484D' : 'transparent'} strokeWidth={2.2} />
          {nb > 0 && !onQuiAime ? <Ink size={15} weight="extraBold">{String(nb)}</Ink> : null}
        </Pressable>
        {nb > 0 && onQuiAime ? (
          <Pressable onPress={onQuiAime} hitSlop={8} accessibilityRole="button" accessibilityLabel={traduire('Voir qui a aimé')} style={({ pressed }) => ({ minHeight: 40, justifyContent: 'center', marginLeft: -12, opacity: pressed ? 0.6 : 1 })}>
            <Ink size={15} weight="extraBold">{String(nb)}</Ink>
          </Pressable>
        ) : null}
        {onOuvrir ? (
          <Pressable
            onPress={onOuvrir}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={traduirePluriel(p.comments, p.comments > 1, '{0} commentaire', '{0} commentaires', p.comments)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, opacity: pressed ? 0.6 : 1 })}
          >
            <MessageCircle size={24} color={c.ink} strokeWidth={2.2} />
            {p.comments > 0 ? <Ink size={15} weight="extraBold">{String(p.comments)}</Ink> : null}
          </Pressable>
        ) : null}
      </View>
      {onOuvrir && p.comments > 0 ? (
        <Pressable onPress={onOuvrir} accessibilityRole="button" style={{ paddingHorizontal: 2, marginTop: -6 }}>
          <Ink size={14} weight="bold" color={c.textMuted}>
            {p.comments > 1 ? traduire('Voir les {0} commentaires', p.comments) : traduire('Voir le commentaire')}
          </Ink>
        </Pressable>
      ) : null}
    </View>
  );
}
