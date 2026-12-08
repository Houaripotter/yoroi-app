/**
 * Groupes, étape 3 (8 décembre 2026) : scanner le QR code d'un groupe (repris de app/scanner-ami.tsx).
 * La caméra lit le QR (yoroi://groupe/CODE), puis l'aperçu du groupe s'ouvre : rien n'est rejoint sans le voir.
 * Rien n'est photographié ni gardé : seule la lecture du QR est utilisée.
 */
import React, { useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { codeGroupeDepuisTexte } from '@/lib/v2/social/groupesLogique';

export default function ScannerGroupeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [perm, demander] = useCameraPermissions();
  const [mauvais, setMauvais] = useState(false);
  const dejaLu = useRef(false);

  const lu = (donnees: string) => {
    if (dejaLu.current) return;
    const code = codeGroupeDepuisTexte(donnees, 'yoroi');
    if (!code) {
      setMauvais(true);
      return;
    }
    dejaLu.current = true;
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    router.replace({ pathname: '/groupe/rejoindre', params: { code } } as never);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingBottom: insets.bottom + 16 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <EnTete titre={traduire('Scanner un groupe')} sousTitre={traduire('Son QR code')} onRetour={() => router.back()} repli="/(tabs)/amis" zoneSure="insets" style={{ marginHorizontal: -16 }} />
      </View>
      {!perm ? null : !perm.granted ? (
        <View style={{ padding: 16 }}>
          <Carte>
            <TeteCarte sticker="appareil_photo" teinte="bleu" titre={traduire('La caméra sert à lire le QR code')} texte={traduire('Rien n’est photographié ni gardé.')} />
            {perm.canAskAgain ? (
              <BoutonPrincipal label={traduire('Autoriser la caméra')} onPress={() => void demander()} />
            ) : (
              <BoutonPrincipal label={traduire('Ouvrir les réglages')} onPress={() => void Linking.openSettings()} />
            )}
            <BoutonTexte label={traduire('Taper le code à la main')} onPress={() => router.replace('/groupe/rejoindre' as never)} />
          </Carte>
        </View>
      ) : (
        <View style={{ flex: 1, padding: 16, gap: 14 }}>
          <View style={{ flex: 1, borderRadius: 28, overflow: 'hidden', backgroundColor: '#000' }}>
            <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={(e) => lu(e.data)} />
            <View pointerEvents="none" style={{ position: 'absolute', top: '22%', left: '17%', right: '17%', aspectRatio: 1, borderRadius: 24, borderWidth: 4, borderColor: 'rgba(255,255,255,0.9)' }} />
          </View>
          <Ink size={14} weight="bold" color={mauvais ? c.danger : c.textSecondary} style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
            {mauvais ? traduire('Ce QR code n’est pas celui d’un groupe YOROI.') : traduire('Vise le QR code du groupe')}
          </Ink>
          <BoutonTexte label={traduire('Taper le code à la main')} onPress={() => router.replace('/groupe/rejoindre' as never)} />
        </View>
      )}
    </View>
  );
}
