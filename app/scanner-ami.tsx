/**
 * Classements (5 décembre 2026) : scanner le QR code d'un ami.
 * La caméra lit le QR (yoroi://ami/CODE), puis le code ami est utilisé comme s'il avait été tapé.
 * Rien n'est photographié ni gardé : seule la lecture du QR est utilisée.
 */
import React, { useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Message, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { codeErreur, messageErreur, utiliserCodeAmi } from '@/lib/v2/social/compte';
import { codeDepuisTexte } from '@/lib/v2/social/qrAmi';

export default function ScannerAmiScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [perm, demander] = useCameraPermissions();
  const [resultat, setResultat] = useState<{ texte: string; erreur: boolean } | null>(null);
  const [occupe, setOccupe] = useState(false);
  const dejaLu = useRef(false);

  const lu = async (donnees: string) => {
    if (dejaLu.current) return;
    const code = codeDepuisTexte(donnees);
    if (!code) return;
    dejaLu.current = true;
    setOccupe(true);
    try {
      const r = await utiliserCodeAmi(code);
      if (r.ok) {
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        setResultat({ texte: traduire('{0} est maintenant dans tes amis.', r.ami.pseudo), erreur: false });
      } else {
        setResultat({ texte: messageErreur(r.erreur), erreur: true });
      }
    } catch (e) {
      setResultat({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(false);
    }
  };

  const recommencer = () => {
    dejaLu.current = false;
    setResultat(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingBottom: insets.bottom + 16 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <EnTete titre={traduire('Scanner un ami')} sousTitre={traduire('Son QR code ami')} onRetour={() => router.back()} repli="/classements" zoneSure="insets" style={{ marginHorizontal: -16 }} />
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
            <BoutonTexte label={traduire('Taper le code à la main')} onPress={() => router.back()} />
          </Carte>
        </View>
      ) : resultat ? (
        <View style={{ padding: 16 }}>
          <Carte>
            <TeteCarte sticker={resultat.erreur ? 'nuage_alerte' : 'groupe'} teinte={resultat.erreur ? 'peche' : 'menthe'} titre={resultat.erreur ? traduire('Ça n’a pas marché') : traduire('C’est fait')} />
            <Message texte={resultat.texte} erreur={resultat.erreur} />
            <BoutonPrincipal label={resultat.erreur ? traduire('Réessayer') : traduire('Voir le classement')} onPress={resultat.erreur ? recommencer : () => router.back()} />
          </Carte>
        </View>
      ) : (
        <View style={{ flex: 1, padding: 16, gap: 14 }}>
          <View style={{ flex: 1, borderRadius: 28, overflow: 'hidden', backgroundColor: '#000' }}>
            <CameraView
              style={{ flex: 1 }}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={occupe ? undefined : (e) => void lu(e.data)}
            />
            <View pointerEvents="none" style={{ position: 'absolute', top: '22%', left: '17%', right: '17%', aspectRatio: 1, borderRadius: 24, borderWidth: 4, borderColor: 'rgba(255,255,255,0.9)' }} />
          </View>
          <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>
            {occupe ? traduire('Ajout en cours') : traduire('Vise le QR code de ton ami')}
          </Ink>
        </View>
      )}
    </View>
  );
}
