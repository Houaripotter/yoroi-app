/**
 * 18 decembre 2026 (Houari : « les pop up, on pourrait les revoir dans les notifications ») :
 * rouvre la fenetre des nouveautes depuis le centre des notifications.
 * ?edition=1 : seulement les nouveautes de la derniere mise a jour a distance (« Les nouveautes du 18 decembre »).
 */
import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { QuoiDeNeuf } from '@/components/yoroi/v2/nouveautes/QuoiDeNeuf';

export default function QuoiDeNeufEcran() {
  const router = useRouter();
  const { edition } = useLocalSearchParams<{ edition?: string }>();
  const fermer = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)' as never);
  };
  return (
    <View style={{ flex: 1 }}>
      <QuoiDeNeuf visible onClose={fermer} seulementEdition={edition === '1'} />
    </View>
  );
}
