/**
 * 8 décembre 2026 (Houari : « on ne peut pas se déconnecter facilement du compte en ligne ») : la ligne
 * « Se déconnecter », dans Réglages (groupe Compte), sur ton profil de l'onglet Amis et dans les réglages des
 * classements. Visible seulement quand une session est ouverte. Une confirmation claire, puis la déconnexion
 * complète (lib/v2/social/deconnexion.ts). Les données du suivi restent sur le téléphone.
 */
import React, { useEffect, useState } from 'react';
import { AppState, DeviceEventEmitter, Image, Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/espace/ui';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { selectionAsync } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { CLASSEMENTS_CHANGED_EVENT, sessionOuverte } from '@/lib/v2/social/supabase';

/** Vrai quand une session du compte en ligne est ouverte sur ce téléphone (relu sur événement, jamais au focus) */
export function useSessionOuverte(): boolean {
  const [ouverte, setOuverte] = useState(false);
  useEffect(() => {
    let vivant = true;
    const relire = () => {
      void sessionOuverte().then((v) => vivant && setOuverte(v)).catch(() => undefined);
    };
    relire();
    const a = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, relire);
    const b = DeviceEventEmitter.addListener('YOROI_PROFILE_CHANGED', relire);
    // connexion faite depuis Yoroi Chat (même compte) : le Chat ne prévient pas, on relit au retour dans l'app
    const r = AppState.addEventListener('change', (e) => { if (e === 'active') relire(); });
    let auth: { unsubscribe: () => void } | null = null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const chat = require('@/lib/messenger/client') as typeof import('@/lib/messenger/client');
      if (chat.messagerieConfiguree) auth = chat.sb().auth.onAuthStateChange(() => relire()).data.subscription;
    } catch {
      // pas de Chat dans cette version
    }
    return () => {
      vivant = false;
      a.remove();
      b.remove();
      r.remove();
      auth?.unsubscribe();
    };
  }, []);
  return ouverte;
}

/** La confirmation, puis la déconnexion. apres : appelé une fois déconnecté. */
export function demanderDeconnexion(apres?: () => void): void {
  appAlert(
    traduire('Se déconnecter ?'),
    traduire('Tes séances, pesées et données restent sur ce téléphone. Tu ne verras plus tes amis, le fil ni le Chat jusqu’à ta prochaine connexion.'),
    [
      { text: traduire('Annuler'), style: 'cancel' },
      {
        text: traduire('Se déconnecter'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              const { seDeconnecterDuCompte } = await import('@/lib/v2/social/deconnexion');
              const r = await seDeconnecterDuCompte();
              if (r.ok) {
                montrerToast(traduire('Tu es déconnecté. Tes données restent sur ce téléphone.'), 'ok');
                apres?.();
              } else {
                montrerToast(traduire('La déconnexion n’a pas abouti. Réessaie.'), 'erreur');
              }
            } catch (e) {
              logger.warn('[compte] déconnexion', e);
              montrerToast(traduire('La déconnexion n’a pas abouti. Réessaie.'), 'erreur');
            }
          })();
        },
      },
    ],
  );
}

/**
 * Une ligne de réglage comme les autres (sticker, titre, petit texte), le titre en rouge doux.
 * bordure : le trait du haut, quand la ligne suit une autre ligne dans une carte.
 */
export function LigneSeDeconnecter({ bordure = true, apres }: { bordure?: boolean; apres?: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const illus = useIllustrations();
  const ouverte = useSessionOuverte();
  if (!ouverte) return null;
  return (
    <Pressable
      onPress={() => { selectionAsync().catch(() => {}); demanderDeconnexion(apres); }}
      accessibilityRole="button"
      accessibilityLabel={traduire('Se déconnecter')}
      accessibilityHint={traduire('Tes données restent sur ce téléphone')}
      style={({ pressed }) => ({ minHeight: 50, paddingHorizontal: 14, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: bordure ? 1 : 0, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : 'transparent' })}
    >
      {illus.stickers ? (
        <Image source={illus.img('quitter')} style={{ width: 36, height: 36, marginVertical: -2 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: c.dangerTint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="exit" size={17} color={c.danger} stroke={2.4} />
        </View>
      )}
      <View style={{ flex: 1, gap: 1 }}>
        <Ink size={15} weight="bold" color={c.danger} style={{ opacity: 0.85 }} numberOfLines={1}>{traduire('Se déconnecter')}</Ink>
        <Ink size={12} color={c.textMuted} numberOfLines={2}>{traduire('Tes données restent sur ce téléphone')}</Ink>
      </View>
    </Pressable>
  );
}
