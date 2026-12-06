/**
 * lib/messenger/partagerFichier.ts : ouvrir la fenêtre de partage du téléphone pour un fichier
 *
 * 18 novembre 2026 (Houari) : sur iPad, la fenêtre de partage a besoin d'un point d'accroche,
 * sinon elle ne s'ouvre pas du tout (« ça fait rien »). On l'accroche au milieu de l'écran.
 */
import { Dimensions } from 'react-native';
import * as Sharing from 'expo-sharing';

export async function partagerFichier(chemin: string, mime: string, titre = 'Yoroi Chat'): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('partage_indisponible');
  const { width, height } = Dimensions.get('window');
  await Sharing.shareAsync(chemin, {
    mimeType: mime,
    dialogTitle: titre,
    anchor: { x: Math.round(width / 2), y: Math.round(height / 3), width: 1, height: 1 },
  });
}
