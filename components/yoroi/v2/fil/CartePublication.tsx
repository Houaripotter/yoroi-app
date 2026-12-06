/**
 * Fil social (étape 3, 5 décembre 2026) : une publication.
 * Avatar, pseudo, date, texte, résumé de séance en pastilles, photo, J'aime, commentaires,
 * et le menu « ... » : Masquer, Signaler, Bloquer l'auteur, ou Supprimer si c'est la tienne.
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useEffect, useState } from 'react';
import { ActionSheetIOS, Platform, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Pastille, useCarteA, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { Avatar } from '@/components/yoroi/v2/classements/kit';
import { getSportName } from '@/lib/sports';
import { DECIMAL, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { bloquer, codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { basculerJaime, lienPhoto, masquerPublication, supprimerPublication } from '@/lib/v2/social/fil';
import type { Publication, ResumePublication } from '@/lib/v2/social/fil';
import { ilYA } from './commun';

function pastillesResume(r: ResumePublication | null): string[] {
  if (!r) return [];
  const p: string[] = [];
  if (r.sport) {
    try {
      p.push(getSportName(r.sport));
    } catch {
      p.push(r.sport);
    }
  }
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
}: {
  p: Publication;
  onOuvrir?: () => void;
  onSignaler: (p: Publication) => void;
  /** la publication sort du fil (masquée, supprimée, auteur bloqué) */
  onRetiree: (id: string, auteurBloque?: string) => void;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const menthe = useTeinte('menthe');
  const peche = useTeinte('peche');
  const [photo, setPhoto] = useState<string | null>(null);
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

  return (
    <View style={[carte, { padding: 16, gap: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar cle={p.avatar_key} taille={44} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Ink size={15.5} weight="black" numberOfLines={1}>
            {p.pseudo}
          </Ink>
          <Ink size={12.5} weight="medium" color={c.textMuted}>
            {p.kind === 'seance' ? `${traduire('Séance')} · ${ilYA(p.created_at)}` : ilYA(p.created_at)}
          </Ink>
        </View>
        <Pressable onPress={menu} hitSlop={10} accessibilityRole="button" accessibilityLabel={traduire('Plus d’actions')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : 'transparent' })}>
          <Ink size={22} weight="black" color={c.textSecondary}>
            ···
          </Ink>
        </Pressable>
      </View>

      {p.body ? (
        <Ink size={15.5} weight="medium" style={{ lineHeight: 22 }}>
          {p.body}
        </Ink>
      ) : null}

      {pastilles.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {pastilles.map((t) => (
            <Pastille key={t} texte={t} fond={menthe.fond} couleur={menthe.texte} />
          ))}
        </View>
      ) : null}

      {p.photo_path ? (
        <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: c.fillSoft, aspectRatio: 4 / 5 }}>
          {photo ? <Image source={{ uri: photo }} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={traduire('Photo de {0}', p.pseudo)} transition={150} /> : null}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          onPress={() => void jaime()}
          accessibilityRole="button"
          accessibilityState={{ selected: aime }}
          accessibilityLabel={aime ? traduire('Ne plus aimer') : traduire('J’aime')}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: aime ? peche.fond : pressed ? c.fillSoft : theme.isDark ? 'rgba(255,255,255,0.05)' : c.background })}
        >
          <Ink size={16} weight="black" color={aime ? peche.texte : c.textSecondary}>
            {aime ? '♥' : '♡'}
          </Ink>
          <Ink size={14} weight="extraBold" color={aime ? peche.texte : c.textSecondary}>
            {String(nb)}
          </Ink>
        </Pressable>
        {onOuvrir ? (
          <Pressable
            onPress={onOuvrir}
            accessibilityRole="button"
            accessibilityLabel={traduirePluriel(p.comments, p.comments > 1, '{0} commentaire', '{0} commentaires', p.comments)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: pressed ? c.fillSoft : theme.isDark ? 'rgba(255,255,255,0.05)' : c.background })}
          >
            <Ink size={14} weight="extraBold" color={c.textSecondary}>
              {traduirePluriel(p.comments, p.comments > 1, '{0} commentaire', '{0} commentaires', p.comments)}
            </Ink>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
