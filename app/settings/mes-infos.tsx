/**
 * « Mes infos » (5 decembre 2026, repris de l'ecran du meme nom d'INRO). Ouvert depuis Reglages, groupe YOROI.
 * Les infos que l'equipe YOROI peut demander pour aider quelqu'un ou lui offrir Premium (parrainage a venir) :
 * l'identifiant RevenueCat d'abord, puis l'abonnement, la version, le telephone, le systeme, la langue, le pseudo
 * des classements, les sauvegardes, l'unite de poids, le fuseau, Apple Sante ou Health Connect, le premier lancement.
 * Chaque ligne a son bouton copier ; « Tout copier » copie le bloc entier (« Libellé : valeur », une info par ligne).
 * Une info introuvable n'a pas de ligne. Aucune donnee de sante, de poids ni de seance.
 * Lecture : lib/v2/support/lireMesInfos.ts ; mise en forme pure et testee : lib/v2/support/mesInfos.ts.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Button, Card, RoundButton } from '@/components/yoroi/v2/espace/ui';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { usePremium } from '@/context/PremiumContext';
import { logger } from '@/lib/security/logger';
import { lignesMesInfos, texteMesInfos, type CleInfo, type LigneInfo } from '@/lib/v2/support/mesInfos';
import { lireMesInfos } from '@/lib/v2/support/lireMesInfos';
import { traduire } from '@/lib/i18n/tr';

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
const DUREE_COPIE_MS = 1600;

export default function MesInfos() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const illus = useIllustrations();
  const { appUserId, isPremium, hasActiveSubscription, simulateFreeUser, isStoreReady } = usePremium();

  const [lignes, setLignes] = useState<LigneInfo[] | null>(null);
  const [copie, setCopie] = useState<CleInfo | 'tout' | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

  // lecture au montage, relue seulement si RevenueCat arrive apres l'ouverture (identifiant, boutique prete)
  useEffect(() => {
    let vivant = true;
    lireMesInfos({ appUserId, isPremium, hasActiveSubscription, simulateFreeUser, isStoreReady })
      .then((b) => { if (vivant) setLignes(lignesMesInfos(b)); })
      .catch((e) => {
        logger.warn('[MesInfos] lecture', e);
        if (vivant) setLignes([]);
      });
    return () => { vivant = false; };
  }, [appUserId, isPremium, hasActiveSubscription, simulateFreeUser, isStoreReady]);

  useEffect(() => () => { if (minuteur.current) clearTimeout(minuteur.current); }, []);

  const copier = async (texte: string, quoi: CleInfo | 'tout') => {
    try {
      await Clipboard.setStringAsync(texte);
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      setCopie(quoi);
      if (minuteur.current) clearTimeout(minuteur.current);
      minuteur.current = setTimeout(() => setCopie(null), DUREE_COPIE_MS);
    } catch (e) {
      logger.warn('[MesInfos] copie', e);
    }
  };

  const fermer = () => (router.canGoBack() ? router.back() : router.replace('/settings' as any));

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* le titre au centre, la croix a droite */}
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 22, paddingBottom: 6, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 44 }} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Ink size={20} weight="black" tight>{traduire('Mes infos')}</Ink>
        </View>
        <RoundButton icon="close" label={traduire('Fermer')} onPress={fermer} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, paddingBottom: insets.bottom + 40, gap: 22, alignItems: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <Image source={illus.img('info')} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityIgnoresInvertColors />

        <Ink size={15} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', maxWidth: 320 }}>
          {traduire('Si l’équipe YOROI te les demande, copie-les et colle-les dans ton message.')}
        </Ink>

        {lignes === null ? (
          <View style={{ paddingVertical: 40 }}>
            <ActivityIndicator color={c.textSecondary} />
          </View>
        ) : (
          <View style={{ width: '100%', maxWidth: 520, gap: 22 }}>
            <Card>
              {lignes.map((l, i) => (
                <View
                  key={l.cle}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingLeft: 18, paddingRight: 12, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.divider }}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <Ink size={12} weight="bold" color={c.textSecondary}>{l.libelle}</Ink>
                    <Ink size={l.mono ? 14 : 16} weight="extraBold" selectable style={l.mono ? { fontFamily: MONO } : undefined}>
                      {l.valeur}
                    </Ink>
                  </View>
                  <Pressable
                    onPress={() => void copier(l.valeur, l.cle)}
                    accessibilityRole="button"
                    accessibilityLabel={traduire('Copier {0}', l.libelle)}
                    hitSlop={6}
                    style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.fillSoft, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}
                  >
                    {copie === l.cle ? (
                      <Ink size={10} weight="extraBold" color={c.successText}>{traduire('Copié')}</Ink>
                    ) : (
                      <Image source={illus.img('dupliquer')} style={{ width: 26, height: 26 }} resizeMode="contain" accessibilityIgnoresInvertColors />
                    )}
                  </Pressable>
                </View>
              ))}
            </Card>

            {lignes.length ? (
              <Button
                tone="accent"
                icon="doc"
                sticker="dupliquer"
                label={copie === 'tout' ? traduire('Copié') : traduire('Tout copier')}
                onPress={() => void copier(texteMesInfos(lignes), 'tout')}
              />
            ) : null}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
