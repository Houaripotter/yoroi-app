/**
 * app/messenger/_layout.tsx : Yoroi Chat (13 novembre 2026)
 *
 * Tout ce qui touche à la messagerie vit sous cette route. Le fournisseur
 * n'est monté qu'ici : tant qu'on n'ouvre pas la messagerie, rien ne se
 * connecte et le reste de YOROI marche hors ligne et sans compte.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { Redirect, Stack, router, useGlobalSearchParams, usePathname } from 'expo-router';
import { LARGEUR_BARRE_LATERALE, ModeLarge } from '@/lib/messenger/disposition';
import { ListeLaterale } from './index';
import { noterActivite, useMessenger } from '@/lib/messenger/MessengerContext';
import { DialogueHote } from '@/components/messenger/Dialogue';
import { H, M, useHabillage } from '@/components/messenger/habillage';
import { PoliceSysteme } from '@/components/AppText';
import { ConnexionEnCours } from '@/components/messenger/fenetre';
import { useGardeNuitActive } from '@/lib/messenger/gardeNuit';
import { webDoitFermer } from '@/lib/messenger/chiffrement/messagerie';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { dejaOuvert, demandeAffichee, deverrouiller, verrouActif } from '@/lib/messenger/verrou';

/** 18 novembre 2026 (Houari) : Yoroi Chat verrouillé par Face ID si la personne l'a choisi */
function Verrou({ children }: { children: React.ReactNode }) {
  const [ferme, setFerme] = useState<boolean | null>(null);
  // Relecture : Face ID est demandé à l'ouverture et sur le bouton, jamais en boucle après « Annuler »
  const verifier = React.useCallback(async (demander: boolean) => {
    if (!(await verrouActif()) || dejaOuvert()) { setFerme(false); return; }
    setFerme(true);
    if (demander && (await deverrouiller())) setFerme(false);
  }, []);
  useEffect(() => {
    void verifier(true);
    const sub = AppState.addEventListener('change', (e) => { if (e === 'active' && !demandeAffichee()) void verifier(false); });
    return () => sub.remove();
  }, [verifier]);
  if (ferme === null) return <View style={{ flex: 1 }} />;
  if (!ferme) return <>{children}</>;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
      <Ionicons name="lock-closed" size={40} color="#4F86C9" />
      <AppText style={{ fontSize: 18, fontWeight: '800', textAlign: 'center' }}>Yoroi Chat est verrouillé</AppText>
      <PressableDoux onPress={() => void verifier(true)} style={{ paddingHorizontal: 22, paddingVertical: 12, borderRadius: 999, backgroundColor: '#4F86C9' }} accessibilityRole="button">
        <AppText style={{ color: '#FFFFFF', fontWeight: '800' }}>Déverrouiller</AppText>
      </PressableDoux>
      <PressableDoux onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }} hitSlop={8} accessibilityRole="button">
        <AppText style={{ color: '#4F86C9', fontWeight: '700' }}>Retour à YOROI</AppText>
      </PressableDoux>
    </View>
  );
}

function VoileNuit() {
  const actif = useGardeNuitActive();
  if (!actif) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(28, 14, 0, 0.42)' }} />;
}

/**
 * Un écran ouvert directement (notification, retour dans l'app, page web
 * rechargée) peut arriver avant que le profil soit chargé, ou après une
 * déconnexion : on attend, ou on revient à l'accueil de la messagerie.
 */
function Garde({ children }: { children: React.ReactNode }) {
  const m = useMessenger();
  // 17 novembre 2026 : une fois le chiffrement en service, la messagerie n'existe que dans l'app du téléphone
  // (le coffre des clés et la base chiffrée n'existent pas sur le web)
  const [webFerme, setWebFerme] = useState(false);
  useEffect(() => { if (Platform.OS === 'web') void webDoitFermer().then(setWebFerme); }, [m.moi?.id]);
  if (webFerme) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 }}>
        <AppText style={{ fontSize: 18, fontWeight: '800', textAlign: 'center' }}>Yoroi Chat est dans l'app YOROI</AppText>
        <AppText style={{ fontSize: 15, textAlign: 'center', lineHeight: 22 }}>Tes messages sont chiffrés de bout en bout et rangés seulement sur ton téléphone. Ouvre YOROI sur ton iPhone ou ton Android pour les lire.</AppText>
      </View>
    );
  }
  const chemin = usePathname().replace(/\/+$/, '');
  // 14 novembre 2026 : les règles se lisent aussi avant de créer son profil
  const surAccueil = chemin === '/messenger' || chemin === '/messenger/cgu';
  // 14 novembre 2026 : « Connexion en cours… » comme à l'époque
  if (m.configuree && !m.pret) return <ConnexionEnCours />;
  if (m.moi || surAccueil) return <>{children}</>;
  return <Redirect href="/messenger" />;
}

/**
 * 20 novembre 2026 (Houari) : sur iPad et Mac, la liste des contacts reste à gauche
 * et la conversation s'ouvre à droite. Sur téléphone, rien ne change.
 */
function Disposition({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const m = useMessenger();
  const { apercu } = useGlobalSearchParams<{ apercu?: string }>();
  const large = width >= LARGEUR_BARRE_LATERALE && !!m.moi && !apercu;
  if (!large) return <ModeLarge.Provider value={false}>{children}</ModeLarge.Provider>;
  // 21 novembre 2026 (Houari) : la barre latérale grandit un peu avec l'écran (Mac en plein écran),
  // la conversation prend tout le reste, en largeur comme en hauteur
  const barre = Math.round(Math.min(460, Math.max(340, width * 0.32)));
  return (
    <ModeLarge.Provider value>
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: M.fond1 }}>
        <View style={{ width: barre, zIndex: 1, borderRightWidth: H.bulles ? 0 : 1, borderRightColor: M.sep, shadowColor: '#1E2A5A', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 2, height: 0 }, elevation: 3, backgroundColor: M.fond1 }}>
          <ListeLaterale />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      </View>
    </ModeLarge.Provider>
  );
}

export default function MessengerLayout() {
  // Changer d'habillage redessine toute la messagerie (la connexion, elle, reste ouverte)
  const habillage = useHabillage();
  return (
    // 14 novembre 2026 : le fournisseur est à la racine de l'app, pour les connexions de tes amis partout
    <>
      {/* la messagerie garde sa police à elle, pas celle du reste de YOROI */}
      <PoliceSysteme.Provider value>
      {/* 14 novembre 2026 : chaque toucher compte comme activité (passage automatique en Absent) */}
      <View key={habillage} style={{ flex: 1, backgroundColor: M.fond1 }} onTouchStart={noterActivite}>
        <Verrou>
          <Garde>
            <Disposition>
              <Stack screenOptions={{ headerShown: false, gestureEnabled: true, fullScreenGestureEnabled: true }} />
            </Disposition>
          </Garde>
        </Verrou>
        <DialogueHote />
        {/* 16 novembre 2026 : le mode garde de nuit assombrit tout l'écran, sans bloquer les touchers */}
        <VoileNuit />
      </View>
      </PoliceSysteme.Provider>
    </>
  );
}
