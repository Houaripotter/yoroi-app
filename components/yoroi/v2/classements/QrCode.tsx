/**
 * Classements (5 décembre 2026) : le dessin d'un QR code. Toujours noir sur blanc, même en thème sombre :
 * les lecteurs de QR lisent mal l'inverse. Une marge blanche de 4 cases autour (la norme).
 */
import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { grilleQr } from '@/lib/v2/social/qrAmi';

export function QrCode({ texte, taille = 200, accessibilityLabel }: { texte: string; taille?: number; accessibilityLabel?: string }) {
  const { chemin, cases } = useMemo(() => {
    try {
      const g = grilleQr(texte);
      let d = '';
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < g.length; c++) {
          if (g[r][c]) d += `M${c + 4} ${r + 4}h1v1h-1z`;
        }
      }
      return { chemin: d, cases: g.length + 8 };
    } catch {
      return { chemin: '', cases: 0 };
    }
  }, [texte]);

  if (!cases) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={{ width: taille, height: taille, borderRadius: 18, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
      <Svg width={taille} height={taille} viewBox={`0 0 ${cases} ${cases}`}>
        <Rect x={0} y={0} width={cases} height={cases} fill="#FFFFFF" />
        <Path d={chemin} fill="#111111" />
      </Svg>
    </View>
  );
}
