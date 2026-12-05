/**
 * 6 décembre 2026 (Houari : « il faut qu'ils créent un compte, c'est ça qui est le mieux pour eux ») :
 * sur l'Accueil, tant que la sauvegarde avec un compte n'est pas allumée, une carte « Protège tes données ».
 * Un toucher ouvre l'écran de la sauvegarde en ligne, où « Continuer avec Apple / Google » crée le compte
 * et lance la première sauvegarde. « Plus tard » la cache 30 jours (Apple refuse un compte obligatoire).
 * Rien si le serveur n'est pas configuré dans cette version.
 */
import React, { useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { CarreSticker, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { lireInterrupteurSauvegarde, serveurConfigure } from '@/lib/v2/social/supabase';
import { SAUVEGARDE_EN_LIGNE_CHANGED_EVENT } from '@/lib/v2/sauvegarde/enLigne';

const CLE_PLUS_TARD = 'yoroi.carteCompte.plusTard';
const TRENTE_JOURS = 30 * 24 * 60 * 60 * 1000;

export function CarteCompte() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const lilas = useTeinte('lilas');
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let vivant = true;
    const verifier = async () => {
      if (!serveurConfigure()) return;
      const [allumee, tard] = await Promise.all([lireInterrupteurSauvegarde(), AsyncStorage.getItem(CLE_PLUS_TARD).catch(() => null)]);
      const cachee = tard ? Date.now() - Number(tard) < TRENTE_JOURS : false;
      if (vivant) setVisible(!allumee && !cachee);
    };
    void verifier();
    const sub = DeviceEventEmitter.addListener(SAUVEGARDE_EN_LIGNE_CHANGED_EVENT, () => void verifier());
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);

  if (!visible) return null;

  const plusTard = () => {
    setVisible(false);
    AsyncStorage.setItem(CLE_PLUS_TARD, String(Date.now())).catch(() => {});
  };

  return (
    <View style={{ borderRadius: 28, backgroundColor: c.surface, padding: 16, gap: 12, borderWidth: 1, borderColor: c.border }}>
      <Pressable
        onPress={() => {
          tapLeger();
          router.push('/settings/sauvegarde-en-ligne' as never);
        }}
        accessibilityRole="button"
        accessibilityLabel={traduire('Crée ton compte pour ne jamais perdre tes données')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}
      >
        <CarreSticker nom="coffre_ferme" teinte="lilas" taille={56} />
        <View style={{ flex: 1, gap: 3 }}>
          <Ink size={16} weight="black" color={c.ink}>
            {traduire('Ne perds jamais tes données')}
          </Ink>
          <Ink size={13.5} weight="medium" color={c.textSecondary} style={{ lineHeight: 19 }}>
            {traduire('Crée ton compte avec Apple ou Google. Nouveau téléphone ? Tu te reconnectes, et tout revient.')}
          </Ink>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={plusTard} accessibilityRole="button" hitSlop={8} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 6 }}>
          <Ink size={14} weight="bold" color={c.textSecondary}>
            {traduire('Plus tard')}
          </Ink>
        </Pressable>
        <Pressable
          onPress={() => {
            tapLeger();
            router.push('/settings/sauvegarde-en-ligne' as never);
          }}
          accessibilityRole="button"
          style={{ minHeight: 44, borderRadius: 999, backgroundColor: lilas.fond, paddingHorizontal: 18, justifyContent: 'center' }}
        >
          <Ink size={14.5} weight="black" color={lilas.texte}>
            {traduire('Créer mon compte')}
          </Ink>
        </Pressable>
      </View>
    </View>
  );
}
