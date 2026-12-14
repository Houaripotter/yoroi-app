/**
 * 8 décembre 2026 (Houari : « j'ai essayé de mettre une story comme dans Insta en cliquant sur le petit + avec
 * ma photo, mais ça me l'a mis dans le fil d'actualité. INRO a bien un truc de story »). Puis : « TOUT PAREIL
 * que celles d'INRO, dans le fonctionnement et la disposition ».
 *
 * L'écran de story d'INRO (EcranStory de app/social/poster.tsx), aux couleurs, à la police et aux stickers de YOROI :
 *  - fond noir, la story en grand au format téléphone ; sans photo, une story texte sur le dégradé des stories ;
 *  - en haut : la croix, et « Aa » pour écrire (la corbeille pour retirer la photo quand il y en a une) ;
 *  - « Ou choisis une photo » en bas de la carte ; la galerie s'ouvre toute seule une fois, comme dans INRO ;
 *  - en bas : la vignette galerie à gauche, qui verra la story (la vraie règle du serveur), « Ma story » et sa flèche.
 * La photo est recompressée sur le téléphone avant l'envoi (preparerPhoto), ce qui retire sa position GPS.
 * Tant que les stories ne sont pas sur le serveur, on le dit et on ouvre la publication normale.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { launchImageLibraryAsync, requestMediaLibraryPermissionsAsync } from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Globe, Images, Lock, Trash2, X } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { fontStyle } from '@/components/yoroi/fonts';
import { SocialPasPret, demanderRegles, usePretSocial } from '@/components/yoroi/v2/fil/commun';
import { fondStory } from '@/components/yoroi/v2/stories/useStories';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { notificationAsync, NotificationFeedbackType, selectionAsync } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { blocageDe } from '@/lib/v2/partage/ouPublier';
import { preparerPhoto } from '@/lib/v2/social/fil';
import { LONGUEUR_STORY, publierStory, storiesAbsentes } from '@/lib/v2/social/stories';

export default function StoryScreen() {
  const router = useRouter();
  // 8 décembre 2026 : depuis « Ta carte », la carte arrive déjà en photo (paramètre image)
  const params = useLocalSearchParams<{ image?: string }>();
  const imageRecue = typeof params.image === 'string' && params.image ? params.image : null;
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const social = usePretSocial();
  const champRef = useRef<TextInput>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [legende, setLegende] = useState('');
  const [ecrit, setEcrit] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const texteVisible = legende.trim().length > 0;
  const pret = !!photo || texteVisible;

  const choisirPhoto = async () => {
    try {
      const perm = await requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, selectionLimit: 1 });
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      setPhoto(await preparerPhoto(a.uri, a.width));
    } catch (e) {
      logger.warn('[story] photo', e);
      montrerToast(traduire('Cette photo ne s’ouvre pas. Essaie une autre.'), 'erreur');
    }
  };

  // la carte reçue devient la photo de la story, recompressée comme les autres ; la galerie ne s'ouvre pas
  const galerieOuverte = useRef(!!imageRecue);
  useEffect(() => {
    if (!imageRecue) return;
    preparerPhoto(imageRecue, 1080)
      .then((p) => setPhoto(p))
      .catch((e) => {
        logger.warn('[story] carte reçue', e);
        galerieOuverte.current = false;
        montrerToast(traduire('Cette photo ne s’ouvre pas. Essaie une autre.'), 'erreur');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Une story, c'est d'abord une photo : la galerie s'ouvre toute seule une fois (comme dans INRO)
  useEffect(() => {
    if (social.etape !== 'pret' || photo || galerieOuverte.current) return;
    galerieOuverte.current = true;
    const t = setTimeout(() => {
      void choisirPhoto();
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [social.etape]);

  const publier = async () => {
    if (!pret || envoi) return;
    if (!(await demanderRegles())) {
      // 14 décembre 2026 : plus de « non » muet, on dit pourquoi et le bouton reste là pour recommencer
      montrerToast(blocageDe('regles').message, 'erreur');
      return;
    }
    setEnvoi(true);
    try {
      await publierStory({ texte: legende, photoUri: photo, fond: 'yoroi' });
      void notificationAsync(NotificationFeedbackType.Success);
      montrerToast(traduire('Ta story est en ligne pour 24 h'), 'ok');
      router.back();
    } catch (e) {
      if (storiesAbsentes(e)) {
        // le serveur n'a pas encore les stories : la publication normale prend le relais
        montrerToast(traduire('Les stories arrivent bientôt. En attendant, publie dans le fil.'));
        router.replace('/publier');
        return;
      }
      const code = codeErreur(e);
      logger.warn('[story] publier', code);
      // 14 décembre 2026 : connexion expirée, la connexion s'ouvre tout de suite (ta story reste là au retour)
      if (code === 'non_connecte' || code === 'profil_absent') {
        montrerToast(blocageDe(code).message, 'erreur');
        router.push('/classements');
        return;
      }
      montrerToast(
        code === 'contenu_refuse' ? traduire('Le texte ou la photo ne respecte pas les règles du fil. Change le et réessaie.') : code === 'trop_frequent' ? traduire('Tu as publié beaucoup de stories aujourd’hui. Réessaie demain.') : traduire('Impossible de publier ta story. {0}', messageErreur(code)),
        'erreur',
      );
    } finally {
      setEnvoi(false);
    }
  };

  if (social.etape !== 'pret') {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 10, paddingHorizontal: 16, gap: 12 }}>
        <Stack.Screen options={{ headerShown: false }} />
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={traduire('Fermer')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <X size={26} color={c.ink} strokeWidth={2.4} />
        </Pressable>
        {social.etape === 'chargement' ? <ActivityIndicator color={c.accent} /> : <SocialPasPret etat={social} pourPublier />}
      </View>
    );
  }

  // qui verra la story : la même règle que les publications (can_see), seulement tes amis et tes abonnés
  const prive = social.moi.private_account !== false;
  const qui = prive ? traduire('Visible 24 h, par tes amis et les abonnés que tu as acceptés') : traduire('Visible 24 h, par tes amis et tes abonnés');

  const zoneTexte = (
    <TextInput
      ref={champRef}
      value={legende}
      onChangeText={setLegende}
      onFocus={() => setEcrit(true)}
      onBlur={() => setEcrit(false)}
      placeholder={photo ? traduire('Ajoute un petit mot') : traduire('Écris quelque chose...')}
      placeholderTextColor="rgba(255,255,255,0.75)"
      multiline
      maxLength={LONGUEUR_STORY}
      textAlign="center"
      accessibilityLabel={traduire('Texte de ta story')}
      style={[
        fontStyle('black'),
        { color: '#FFFFFF' },
        photo
          ? { alignSelf: 'center', fontSize: 20, lineHeight: 26, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, overflow: 'hidden' }
          : { fontSize: 30, lineHeight: 38, textShadowColor: 'rgba(0,0,0,0.18)', textShadowRadius: 6 },
      ]}
    />
  );

  const rond = { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'center' as const, justifyContent: 'center' as const };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#000000' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, paddingHorizontal: 6, paddingTop: insets.top + 4 }}>
        <View style={{ flex: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: '#111111' }}>
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
          ) : (
            <LinearGradient colors={fondStory('yoroi')} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          )}
          {/* un léger voile en haut pour que les boutons restent lisibles sur une photo claire */}
          <LinearGradient colors={['rgba(0,0,0,0.38)', 'rgba(0,0,0,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 110 }} pointerEvents="none" />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingTop: 12 }}>
            <Pressable onPress={() => router.back()} hitSlop={10} style={rond} accessibilityRole="button" accessibilityLabel={traduire('Fermer')}>
              <X size={26} color="#FFFFFF" strokeWidth={2.4} />
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {photo ? (
                <Pressable onPress={() => setPhoto(null)} hitSlop={10} style={rond} accessibilityRole="button" accessibilityLabel={traduire('Retirer la photo')}>
                  <Trash2 size={21} color="#FFFFFF" strokeWidth={2.2} />
                </Pressable>
              ) : null}
              <Pressable onPress={() => champRef.current?.focus()} hitSlop={10} style={rond} accessibilityRole="button" accessibilityLabel={traduire('Écrire')}>
                <Ink size={18} weight="black" color="#FFFFFF">
                  Aa
                </Ink>
              </Pressable>
            </View>
          </View>

          {/* le texte : au centre pour une story texte, posé sur la photo sinon */}
          <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 22 }} pointerEvents="box-none">
            {photo ? (texteVisible || ecrit ? zoneTexte : null) : zoneTexte}
          </View>

          {!photo && !ecrit && !texteVisible ? (
            <Pressable
              onPress={() => {
                void selectionAsync();
                void choisirPhoto();
              }}
              accessibilityRole="button"
              style={{ position: 'absolute', bottom: 22, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, minHeight: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' }}
            >
              <Images size={20} color="#FFFFFF" strokeWidth={2.2} />
              <Ink size={15} weight="extraBold" color="#FFFFFF">
                {traduire('Ou choisis une photo')}
              </Ink>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 10) }}>
        <Pressable
          onPress={() => void choisirPhoto()}
          style={{ width: 44, height: 44, borderRadius: 10, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
          accessibilityRole="button"
          accessibilityLabel={traduire('Galerie')}
        >
          {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors /> : <Images size={22} color="#FFFFFF" strokeWidth={2.2} />}
        </Pressable>
        {/* qui verra la story, d'après les vraies règles du serveur, cadenas si c'est restreint */}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 }} accessible accessibilityRole="text">
          {prive ? <Lock size={13} color="rgba(255,255,255,0.7)" strokeWidth={2.4} /> : <Globe size={13} color="rgba(255,255,255,0.7)" strokeWidth={2.4} />}
          <Ink size={12.5} weight="bold" color="rgba(255,255,255,0.7)" numberOfLines={2} style={{ flexShrink: 1 }}>
            {qui}
          </Ink>
        </View>
        <Pressable
          onPress={() => void publier()}
          disabled={!pret || envoi}
          accessibilityRole="button"
          accessibilityLabel={traduire('Publier ma story')}
          accessibilityState={{ disabled: !pret || envoi }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 26, paddingLeft: 18, paddingRight: 6, minHeight: 50, opacity: !pret || envoi ? 0.4 : 1 }}
        >
          {envoi ? (
            <ActivityIndicator color="#1A1A1A" style={{ paddingRight: 12 }} />
          ) : (
            <>
              <Ink size={16} weight="black" color="#1A1A1A">
                {traduire('Ma story')}
              </Ink>
              <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
                <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.6} />
              </View>
            </>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
