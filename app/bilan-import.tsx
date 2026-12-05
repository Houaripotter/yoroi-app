/**
 * Ton bilan après import (5 décembre 2026, demande de Houari) : juste après avoir ramené ses séances d'une autre app,
 * l'utilisateur reçoit un bilan qui lui parle comme un coach. Le calcul est dans lib/v2/coach/bilanImport.ts (pur),
 * le dernier bilan est gardé (lib/v2/coach/bilanImportApp.ts) : cet écran le rouvre aussi plus tard.
 *
 * De haut en bas, centré, aéré, sans icône (stickers seulement) :
 *  - « Ton bilan est prêt » : un sticker, le titre, trois phrases courtes, quatre tuiles de chiffres forts ;
 *  - Ce qui marche (menthe) ;
 *  - À corriger (pêche), 3 points au plus : le constat, « Ce qu'il faut faire », l'astuce, le pourquoi, et les sources
 *    au toucher (lien vers l'étude avec safeOpenURL) ;
 *  - Tes prochaines séances (lilas) : la charge conseillée, puis le bouton vers tes séances ;
 *  - Partager mon bilan (texte, avec aperçu avant l'envoi).
 */
import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { CarreSticker, Petites, useCarteA, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import type { TeinteA } from '@/components/yoroi/v2/seances/kitA';
import { BLEU_ACTION } from '@/components/yoroi/v2/accueil/CarteInvitation';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import type { FontWeightKey } from '@/components/yoroi/tokens';
import { lireDernierBilan } from '@/lib/v2/coach/bilanImportApp';
import { sourceBilan, texteDuBilan } from '@/lib/v2/coach/bilanImport';
import type { BilanApresImport, CorrectionBilan } from '@/lib/v2/coach/bilanImport';
import { partagerTexte } from '@/lib/v2/partage/texte';
import { safeOpenURL } from '@/lib/security/validators';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';

/** Une phrase aérée avec ses **mots** en couleur (TexteColore, le composant commun de l'app) */
function TexteMarque({ texte, taille = 15, couleur, couleurMarque, poids = 'medium', centre = false }: { texte: string; taille?: number; couleur?: string; couleurMarque?: string; poids?: FontWeightKey; centre?: boolean }) {
  const { theme } = useYoroiTheme();
  return <TexteColore texte={texte} taille={taille} couleur={couleur ?? theme.colors.ink} couleurForte={couleurMarque} graisse={poids} centre={centre} interligne={Math.round(taille * 1.45)} />;
}

const entree = (i: number) => FadeInDown.duration(380).delay(80 + i * 90).reduceMotion(ReduceMotion.System);

/** Les sources d'un conseil, cachées jusqu'au toucher */
function Sources({ ids, teinte }: { ids: string[]; teinte: TeinteA }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const t = useTeinte(teinte);
  const [ouvert, setOuvert] = useState(false);
  const liste = ids.map(sourceBilan).filter((s): s is NonNullable<typeof s> => !!s);
  if (!liste.length) return null;
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <Pressable
        onPress={() => setOuvert((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: ouvert }}
        hitSlop={8}
        style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: t.fond, opacity: pressed ? 0.8 : 1 })}
      >
        <Ink size={12.5} weight="extraBold" color={t.texte}>
          {ouvert ? traduire('Masquer les sources') : traduirePluriel(liste.length, liste.length > 1, 'Voir la source', 'Voir les {0} sources', liste.length)}
        </Ink>
      </Pressable>
      {ouvert ? liste.map((s) => (
        <View key={s.id} style={{ alignSelf: 'stretch', gap: 4, padding: 12, borderRadius: 16, backgroundColor: c.fillSubtle }}>
          <Ink size={13} weight="black">{s.nom}</Ink>
          <Ink size={12} color={c.textSecondary} style={{ lineHeight: 17 }}>{traduire(s.resume)}</Ink>
          <Ink size={11} color={c.textMuted} numberOfLines={2}>{s.revue}</Ink>
          <Pressable onPress={() => void safeOpenURL(s.lien)} accessibilityRole="link" hitSlop={6} style={{ minHeight: 32, justifyContent: 'center' }}>
            <Ink size={12.5} weight="extraBold" color={c.accentText}>{traduire('Lire l’étude')}</Ink>
          </Pressable>
        </View>
      )) : null}
    </View>
  );
}

/** Un point à corriger : le constat, ce qu'il faut faire, l'astuce, le pourquoi, les sources */
function CarteCorrection({ k, n }: { k: CorrectionBilan; n: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const peche = useTeinte('peche');
  const bleu = useTeinte('bleu');
  const creme = useTeinte('creme');
  return (
    <View style={[carte, { padding: 20, gap: 16, alignItems: 'center' }]}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <CarreSticker nom={k.sticker} teinte="peche" taille={56} />
        <Ink size={11} weight="extraBold" color={peche.texte} style={{ letterSpacing: 1.4 }}>{traduire('POINT {0}', n)}</Ink>
      </View>
      <TexteMarque texte={k.constat} taille={17} poids="bold" centre couleurMarque={peche.texte} />
      <View style={{ alignSelf: 'stretch', gap: 6, padding: 14, borderRadius: 18, backgroundColor: bleu.fond }}>
        <Ink size={11} weight="extraBold" color={bleu.texte} style={{ letterSpacing: 1.4, textAlign: 'center' }}>{traduire('Ce qu’il faut faire').toLocaleUpperCase()}</Ink>
        <TexteMarque texte={k.aFaire} taille={15} centre couleurMarque={bleu.texte} />
      </View>
      {k.astuce ? (
        <View style={{ alignSelf: 'stretch', gap: 6, padding: 14, borderRadius: 18, backgroundColor: creme.fond }}>
          <Ink size={11} weight="extraBold" color={creme.texte} style={{ letterSpacing: 1.4, textAlign: 'center' }}>{traduire('Astuce').toLocaleUpperCase()}</Ink>
          <TexteMarque texte={k.astuce} taille={14.5} centre couleurMarque={creme.texte} />
        </View>
      ) : null}
      {k.lecon ? <TexteMarque texte={k.lecon} taille={13.5} couleur={c.textSecondary} centre couleurMarque={c.ink} /> : null}
      <Sources ids={k.sources} teinte="bleu" />
    </View>
  );
}

export default function EcranBilanImport() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const illus = useIllustrations();
  const carte = useCarteA();
  const menthe = useTeinte('menthe');
  const lilas = useTeinte('lilas');
  const bleu = useTeinte('bleu');
  const [b, setB] = useState<BilanApresImport | null>(null);
  const [lu, setLu] = useState(false);

  // chargé une fois au montage (règle du projet : pas de rechargement au focus)
  useEffect(() => {
    let actif = true;
    lireDernierBilan().then((x) => {
      if (!actif) return;
      setB(x);
      setLu(true);
    });
    return () => {
      actif = false;
    };
  }, []);

  const fermer = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/seances' as never));
  const versSeances = () => router.replace('/(tabs)/seances' as never);
  const partager = () => {
    if (b) partagerTexte({ source: 'bilan_import', message: texteDuBilan(b), apercu: true });
  };

  const bouton = (libelle: string, onPress: () => void, contour = false) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, backgroundColor: contour ? 'transparent' : BLEU_ACTION, borderWidth: contour ? 1.5 : 0, borderColor: theme.isDark ? 'rgba(255,255,255,0.25)' : '#D5DBEA', opacity: pressed ? 0.85 : 1 })}
    >
      <Ink size={16} weight="black" color={contour ? (theme.isDark ? c.ink : BLEU_ACTION) : '#FFFFFF'} numberOfLines={1}>{libelle}</Ink>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <EnTete titre={traduire('Ton bilan')} onRetour={fermer} repli="/(tabs)/seances" zoneSure />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: insets.bottom + 40, gap: 22 }}>
        {!lu ? null : !b ? (
          <View style={[carte, { padding: 24, gap: 14, alignItems: 'center' }]}>
            <Image source={illus.img('carnet_vide')} style={{ width: 84, height: 84 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <Ink size={20} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Pas encore de bilan')}</Ink>
            <Ink size={14} color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 21 }}>{traduire('Ramène tes séances depuis ton ancienne app : ton bilan arrive juste après.')}</Ink>
            {bouton(traduire('Ramener mes séances'), () => router.replace('/reprise-hevy' as never))}
          </View>
        ) : (
          <>
            {/* le haut qui fait plaisir */}
            <Animated.View entering={entree(0)} style={{ alignItems: 'center', gap: 12, paddingTop: 4 }}>
              <Image source={illus.img(b.vide ? 'carnet' : 'trophee')} style={{ width: 104, height: 104 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Ink size={28} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{b.titre}</Ink>
              <View style={{ gap: 6 }}>
                {b.intro.map((l, i) => <TexteMarque key={i} texte={l} taille={15.5} centre couleur={c.textSecondary} couleurMarque={bleu.texte} />)}
              </View>
            </Animated.View>

            {b.tuiles.length ? (
              <Animated.View entering={entree(1)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {b.tuiles.map((t) => (
                  <View key={t.libelle} style={[carte, { flexBasis: '47%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 18 }]}>
                    <Image source={illus.img(t.sticker)} style={{ width: 38, height: 38 }} resizeMode="contain" accessibilityIgnoresInvertColors />
                    <Ink size={26} weight="black" tight>{t.valeur}</Ink>
                    <Ink size={12.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{t.libelle}</Ink>
                  </View>
                ))}
              </Animated.View>
            ) : null}

            {b.marche.length ? (
              <Animated.View entering={entree(2)} style={{ gap: 10 }}>
                <Petites texte={traduire('Ce qui marche')} teinte="menthe" style={{ justifyContent: 'center' }} />
                <View style={[carte, { padding: 20, gap: 18 }]}>
                  {b.marche.map((m, i) => (
                    <View key={i} style={{ alignItems: 'center', gap: 10 }}>
                      <CarreSticker nom={m.sticker} teinte="menthe" taille={48} />
                      <TexteMarque texte={m.texte} taille={15.5} centre couleurMarque={menthe.texte} />
                      {m.sources?.length ? <Sources ids={m.sources} teinte="menthe" /> : null}
                    </View>
                  ))}
                </View>
              </Animated.View>
            ) : null}

            {b.corriger.length ? (
              <Animated.View entering={entree(3)} style={{ gap: 10 }}>
                <Petites texte={traduire('À corriger')} teinte="peche" style={{ justifyContent: 'center' }} />
                {b.corriger.map((k, i) => <CarteCorrection key={k.id} k={k} n={i + 1} />)}
              </Animated.View>
            ) : null}

            {b.prochaines.length ? (
              <Animated.View entering={entree(4)} style={{ gap: 10 }}>
                <Petites texte={traduire('Tes prochaines séances')} teinte="lilas" style={{ justifyContent: 'center' }} />
                <View style={[carte, { padding: 20, gap: 16 }]}>
                  {b.prochainesIntro ? (
                    <View style={{ alignItems: 'center', gap: 10 }}>
                      <CarreSticker nom={b.prochainesIntro.sticker} teinte="lilas" taille={48} />
                      <TexteMarque texte={b.prochainesIntro.texte} taille={15} centre couleurMarque={lilas.texte} />
                      {b.prochainesIntro.sources?.length ? <Sources ids={b.prochainesIntro.sources} teinte="lilas" /> : null}
                    </View>
                  ) : null}
                  {b.prochaines.map((p, i) => (
                    <View key={`${p.nom}-${i}`} style={{ alignItems: 'center', gap: 4, paddingTop: 14, borderTopWidth: 1, borderColor: c.divider }}>
                      <Ink size={15} weight="extraBold" style={{ textAlign: 'center' }} numberOfLines={2}>{p.nom}</Ink>
                      <TexteMarque texte={p.texte} taille={20} poids="bold" centre couleurMarque={lilas.texte} />
                      <Ink size={13} color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 18 }}>{p.raison}</Ink>
                    </View>
                  ))}
                </View>
              </Animated.View>
            ) : null}

            <View style={{ gap: 10, paddingTop: 4 }}>
              {bouton(traduire('Voir mes séances'), versSeances)}
              {!b.vide ? bouton(traduire('Partager mon bilan'), partager, true) : null}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
