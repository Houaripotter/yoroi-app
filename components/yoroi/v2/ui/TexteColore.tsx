/**
 * Texte à segments colorés (5 décembre 2026) : une phrase traduite avec des **mots** marqués, les mots marqués
 * en couleur et plus gras. Découpage pur dans lib/v2/texte/segmentsColores.ts.
 * Exemple : la phrase traduite « La dernière fois **20 kg × 10**. » colore « 20 kg × 10 ».
 * 5 décembre 2026 (bilan après import, app/bilan-import.tsx) : centre et interligne, optionnels ; absents, rien ne change.
 */
import React from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { segmentsColores, sansMarquage } from '@/lib/v2/texte/segmentsColores';
import type { FontWeightKey } from '@/components/yoroi/tokens';

export function TexteColore({
  texte,
  taille = 14,
  couleur,
  couleurForte,
  couleurRecord,
  graisse = 'bold',
  graisseForte = 'black',
  lignes,
  centre,
  interligne,
  style,
}: {
  texte: string;
  taille?: number;
  couleur?: string;
  couleurForte?: string;
  /** couleur des !!records!! (sinon celle des mots forts) */
  couleurRecord?: string;
  graisse?: FontWeightKey;
  graisseForte?: FontWeightKey;
  lignes?: number;
  /** texte centré */
  centre?: boolean;
  /** hauteur de ligne en points (sinon celle de Ink) */
  interligne?: number;
  style?: StyleProp<TextStyle>;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const segs = segmentsColores(texte);
  return (
    <Ink size={taille} weight={graisse} color={couleur ?? c.textSecondary} numberOfLines={lignes} style={centre || interligne ? [{ ...(centre ? { textAlign: 'center' as const } : {}), ...(interligne ? { lineHeight: interligne } : {}) }, style] : style} accessibilityLabel={sansMarquage(texte)}>
      {segs.map((s, i) =>
        s.fort ? (
          <Ink key={i} size={taille} weight={graisseForte} color={s.record && couleurRecord ? couleurRecord : couleurForte ?? c.accentText}>
            {s.t}
          </Ink>
        ) : (
          s.t
        ),
      )}
    </Ink>
  );
}
