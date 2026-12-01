/**
 * Tous les exercices (1er décembre 2026, Houari : « un endroit où l'utilisateur voit tous les exercices qu'on propose »).
 * La bibliothèque complète avec sa vidéo, la recherche, les filtres par muscle et par matériel (ExercisePicker) ;
 * toucher un exercice ouvre sa fiche (vidéo, muscles, consignes), sans l'ajouter nulle part.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { ExercisePicker } from '@/components/yoroi/v2/seance/ExercisePicker';
import { FicheExercice } from '@/components/yoroi/v2/programmes/FicheExercice';
import type { ExoFiche } from '@/components/yoroi/v2/programmes/FicheExercice';
import { sansPrise } from '@/lib/v2/seance/prise';
import { traduire } from '@/lib/i18n/tr';

const VIDE = new Map();

export default function TousLesExercices() {
  const { theme } = useYoroiTheme();
  const router = useRouter();
  const [fiche, setFiche] = useState<ExoFiche | null>(null);
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ExercisePicker
        visible
        titre={traduire('Tous les exercices')}
        onClose={() => router.back()}
        onPick={(name, muscle) => setFiche({ nom: sansPrise(name).base, muscle: muscle ?? '', series: 0, repsMin: 0, repsMax: 0, reposSec: 0 })}
        history={VIDE}
        recent={[]}
        already={[]}
      />
      <FicheExercice exo={fiche} onClose={() => setFiche(null)} />
    </View>
  );
}
