/**
 * 8 décembre 2026 (Houari : « une story comme dans Insta », TOUT PAREIL qu'INRO) : la story en plein écran.
 * Repris du LecteurStories d'INRO (components/social/FilSocial.tsx), aux couleurs, à la police et aux stickers
 * de YOROI :
 *  - les barres de progression en haut, 6 secondes par story (la même durée qu'INRO) ;
 *  - toucher à gauche : la story d'avant ; à droite : la suivante ; rester appuyé : pause ;
 *  - ajouts YOROI : glisser vers le bas pour fermer, « Réduire les animations » respecté (pas de fondu,
 *    la story ne suit pas le doigt) ;
 *  - ma story : « Vue par » (seulement moi), Supprimer, Ajouter une story ;
 *  - celle d'un autre : Répondre en message, et Plus d'options (Signaler, Bloquer).
 * Les groupes arrivent figés à l'ouverture : marquer une story vue ne change pas l'ordre pendant la lecture.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ellipsis, Eye, Plus, Trash2, X } from 'lucide-react-native';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Avatar } from '@/components/yoroi/v2/classements/kit';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { ilYA } from '@/components/yoroi/v2/fil/commun';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { selectionAsync } from '@/lib/v2/vibrations';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { lienPhoto } from '@/lib/v2/social/fil';
import { ouvrirConversation } from '@/lib/v2/social/profilSocial';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { marquerStoryVue, quiAVuStory, supprimerStory } from '@/lib/v2/social/stories';
import type { VuPar } from '@/lib/v2/social/stories';
import { DUREE_STORY_MS, positionPrecedente, positionSuivante } from '@/lib/v2/social/storiesCalcul';
import type { GroupeStories, Story } from '@/lib/v2/social/storiesCalcul';
import { fondStory } from './useStories';

type Position = { groupe: number; index: number };

/** La photo de la story, par un lien signé d'une heure */
function PhotoStory({ chemin }: { chemin: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivant = true;
    setUrl(null);
    void lienPhoto(chemin).then((u) => vivant && setUrl(u));
    return () => {
      vivant = false;
    };
  }, [chemin]);
  if (!url) return null;
  return <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />;
}

export function LecteurStories({
  groupes: groupesDepart,
  depart,
  onFermer,
  onVue,
  onSupprimee,
  onAjouter,
  onOptions,
}: {
  groupes: GroupeStories[];
  depart: Position;
  onFermer: () => void;
  /** une story d'un autre vient d'être vue */
  onVue: (s: Story) => void;
  /** ma story vient d'être supprimée */
  onSupprimee: (id: string) => void;
  onAjouter: () => void;
  /** Signaler ou bloquer : le lecteur se ferme, la feuille s'ouvre derrière */
  onOptions: (s: Story) => void;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const illus = useIllustrations();
  const reduit = useMouvementReduit();
  // les groupes figés à l'ouverture ; une story supprimée en sort tout de suite
  const [groupes, setGroupes] = useState(groupesDepart);
  const [pos, setPos] = useState<Position>(depart);
  const [vus, setVus] = useState<VuPar[] | null>(null);
  const [listeVus, setListeVus] = useState(false);
  const avance = useRef(new Animated.Value(0)).current;
  const descente = useRef(new Animated.Value(0)).current;
  const enPause = useRef(false);
  const appuiDebut = useRef(0);
  const glisse = useRef(false);

  const groupe = groupes[pos.groupe];
  const story = groupe?.stories[pos.index] ?? null;
  const mienne = !!story?.is_mine;

  const fermer = useCallback(() => {
    avance.stopAnimation();
    onFermer();
  }, [avance, onFermer]);

  // la position et les groupes lus au moment du geste ou de la fin de l'animation
  const posRef = useRef(pos);
  posRef.current = pos;
  const groupesRef = useRef(groupes);
  groupesRef.current = groupes;

  const suivante = useCallback(() => {
    const n = positionSuivante(groupesRef.current, posRef.current);
    // tout est lu : on ferme
    if (!n) fermer();
    else setPos(n);
  }, [fermer]);

  const precedente = () => setPos(positionPrecedente(groupesRef.current, posRef.current));

  const lancer = useCallback(
    (depuis: number) => {
      avance.setValue(depuis);
      Animated.timing(avance, { toValue: 1, duration: DUREE_STORY_MS * (1 - depuis), easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
        if (finished && !enPause.current) suivante();
      });
    },
    [avance, suivante],
  );

  useEffect(() => {
    if (!story) return;
    if (!story.is_mine && !story.seen_by_me) {
      onVue(story);
      void marquerStoryVue(story.id).catch((e) => logger.warn('[stories] vue', e));
    }
    setVus(null);
    setListeVus(false);
    if (story.is_mine) void quiAVuStory(story.id).then(setVus).catch(() => setVus([]));
    enPause.current = false;
    lancer(0);
    return () => avance.stopAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  const pause = () => {
    enPause.current = true;
    avance.stopAnimation();
  };
  const reprendre = () => {
    enPause.current = false;
    avance.stopAnimation((v) => lancer(v));
  };

  const appui = (cote: 'gauche' | 'droite') => {
    if (glisse.current) return;
    const court = Date.now() - appuiDebut.current < 250;
    if (!court) {
      reprendre();
      return;
    }
    void selectionAsync();
    enPause.current = false;
    if (cote === 'gauche') {
      precedente();
      // au tout début, la même story repart de zéro
      if (pos.groupe === 0 && pos.index === 0) lancer(0);
    } else suivante();
  };

  // glisser vers le bas pour fermer
  const glissement = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_e, g) => g.dy > 14 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
        onPanResponderGrant: () => {
          glisse.current = true;
          enPause.current = true;
          avance.stopAnimation();
        },
        onPanResponderMove: (_e, g) => {
          if (!reduit) descente.setValue(Math.max(0, g.dy));
        },
        onPanResponderRelease: (_e, g) => {
          glisse.current = false;
          if (g.dy > 110 || g.vy > 0.9) {
            fermer();
            return;
          }
          if (reduit) descente.setValue(0);
          else Animated.spring(descente, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
          enPause.current = false;
          avance.stopAnimation((v) => lancer(v));
        },
        onPanResponderTerminate: () => {
          glisse.current = false;
          descente.setValue(0);
          enPause.current = false;
          avance.stopAnimation((v) => lancer(v));
        },
      }),
    [avance, descente, fermer, lancer, reduit],
  );

  if (!story || !groupe) return null;

  const supprimer = () => {
    pause();
    appAlert(traduire('Supprimer cette story ?'), traduire('Tes amis ne la verront plus.'), [
      { text: traduire('Annuler'), style: 'cancel', onPress: reprendre },
      {
        text: traduire('Supprimer'),
        style: 'destructive',
        onPress: () => {
          const id = story.id;
          void supprimerStory(story)
            .then(() => {
              onSupprimee(id);
              const restes = groupes.map((g) => ({ ...g, stories: g.stories.filter((s) => s.id !== id) })).filter((g) => g.stories.length > 0);
              if (!restes.length) {
                fermer();
                return;
              }
              setGroupes(restes);
              setPos((p) => {
                const g = Math.min(p.groupe, restes.length - 1);
                return { groupe: g, index: Math.min(p.index, restes[g].stories.length - 1) };
              });
            })
            .catch((e) => {
              logger.warn('[stories] suppression', e);
              montrerToast(traduire('La story n’a pas pu être supprimée. {0}', messageErreur(codeErreur(e))), 'erreur');
              reprendre();
            });
        },
      },
    ]);
  };

  const repondre = async () => {
    pause();
    const conv = await ouvrirConversation(story.author);
    fermer();
    router.push((conv ? `/messenger/conversation/${conv}` : '/messenger') as never);
  };

  const ouvrirVus = () => {
    if (!vus?.length) return;
    pause();
    setListeVus((x) => {
      if (x) reprendre();
      return !x;
    });
  };

  const rond = { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center' as const, justifyContent: 'center' as const };

  return (
    <Modal visible animationType={reduit ? 'none' : 'fade'} onRequestClose={fermer} statusBarTranslucent>
      <Animated.View style={{ flex: 1, backgroundColor: '#000000', transform: [{ translateY: descente }] }} {...glissement.panHandlers}>
        {story.photo_path ? (
          <PhotoStory chemin={story.photo_path} />
        ) : (
          <LinearGradient colors={fondStory(story.fond)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 30, gap: 20 }]}>
            <Image source={illus.img('etincelles')} style={{ width: 140, height: 140 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <Ink size={28} weight="black" color="#FFFFFF" style={{ textAlign: 'center', lineHeight: 34 }}>
              {story.body ?? ''}
            </Ink>
          </LinearGradient>
        )}
        <LinearGradient colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 110 }} pointerEvents="none" />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.65)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: insets.bottom + 200 }} pointerEvents="none" />

        {/* toucher à gauche : story d'avant ; à droite : la suivante ; rester appuyé : pause */}
        <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
          <Pressable
            style={{ flex: 1 }}
            onPressIn={() => {
              appuiDebut.current = Date.now();
              pause();
            }}
            onPressOut={() => appui('gauche')}
            accessibilityRole="button"
            accessibilityLabel={traduire('Story précédente')}
          />
          <Pressable
            style={{ flex: 2 }}
            onPressIn={() => {
              appuiDebut.current = Date.now();
              pause();
            }}
            onPressOut={() => appui('droite')}
            accessibilityRole="button"
            accessibilityLabel={traduire('Story suivante')}
          />
        </View>

        {/* les barres et l'auteur */}
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 10, paddingTop: insets.top + 8 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {groupe.stories.map((s, i) => (
              <View key={s.id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' }}>
                <Animated.View
                  style={{
                    height: '100%',
                    width: '100%',
                    backgroundColor: '#FFFFFF',
                    // l'avance tourne sur le fil natif (échelle depuis la gauche) : barre fluide à 120 Hz
                    transformOrigin: 'left',
                    transform: [{ scaleX: i < pos.index ? 1 : i > pos.index ? 0 : avance }],
                  }}
                />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingHorizontal: 4 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar cle={groupe.avatar} taille={38} />
              <Ink size={15} weight="black" color="#FFFFFF" numberOfLines={1} style={{ maxWidth: '55%' }}>
                {mienne ? traduire('Ta story') : groupe.pseudo}
              </Ink>
              <Ink size={13} weight="bold" color="rgba(255,255,255,0.8)">
                {ilYA(story.created_at)}
              </Ink>
            </View>
            {!mienne ? (
              <Pressable
                onPress={() => {
                  pause();
                  onOptions(story);
                }}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                accessibilityRole="button"
                accessibilityLabel={traduire('Plus d’options')}
                accessibilityHint={traduire('Signaler ou bloquer')}
              >
                <Ellipsis size={24} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            ) : null}
            <Pressable onPress={fermer} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={traduire('Fermer')}>
              <X size={30} color="#FFFFFF" strokeWidth={2.4} />
            </Pressable>
          </View>
        </View>

        {/* la légende et les actions */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, gap: 12, paddingBottom: insets.bottom + 16 }} pointerEvents="box-none">
          {story.photo_path && story.body ? (
            <Ink size={17} weight="bold" color="#FFFFFF" style={{ textAlign: 'center', lineHeight: 24, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 }}>
              {story.body}
            </Ink>
          ) : null}
          {mienne ? (
            <>
              {listeVus && vus && vus.length > 0 ? (
                <ScrollView style={{ maxHeight: 260, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 18 }} contentContainerStyle={{ padding: 12, gap: 8 }}>
                  {vus.map((p) => (
                    <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Avatar cle={p.avatar_key} taille={28} />
                      <Ink size={14} weight="bold" color="#FFFFFF" numberOfLines={1} style={{ flex: 1 }}>
                        {p.pseudo}
                      </Ink>
                    </View>
                  ))}
                </ScrollView>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable onPress={ouvrirVus} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }} accessibilityRole="button" accessibilityHint={vus?.length ? traduire('Montre qui a vu ta story') : undefined}>
                  <Eye size={20} color="#FFFFFF" strokeWidth={2.4} />
                  <Ink size={14.5} weight="extraBold" color="#FFFFFF">
                    {vus === null ? ' ' : vus.length === 0 ? traduire('Pas encore vue') : traduirePluriel(vus.length, vus.length > 1, 'Vue par {0} personne', 'Vue par {0} personnes', vus.length)}
                  </Ink>
                </Pressable>
                <View style={{ flex: 1 }} />
                <Pressable onPress={supprimer} style={rond} accessibilityRole="button" accessibilityLabel={traduire('Supprimer cette story')}>
                  <Trash2 size={22} color="#FFFFFF" strokeWidth={2.2} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    fermer();
                    onAjouter();
                  }}
                  style={[rond, { backgroundColor: '#FFFFFF' }]}
                  accessibilityRole="button"
                  accessibilityLabel={traduire('Ajouter une story')}
                >
                  <Plus size={26} color="#1E5BC6" strokeWidth={2.8} />
                </Pressable>
              </View>
            </>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable onPress={() => void repondre()} style={{ flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', justifyContent: 'center', paddingHorizontal: 16 }} accessibilityRole="button">
                <Ink size={14.5} weight="bold" color="#FFFFFF">
                  {traduire('Répondre en message')}
                </Ink>
              </Pressable>
            </View>
          )}
        </View>
      </Animated.View>
    </Modal>
  );
}
