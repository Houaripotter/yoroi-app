/**
 * 11 décembre 2026 (Houari, après sa séance : « je ne vois pas d'un coup d'œil à quelle série j'en suis, ni combien
 * je dois en faire »). En haut de l'exercice en cours : « Série 2 sur 4 » en gros, et une pastille par série de
 * travail : verte avec la coche (faite), dorée (record), pleine à la couleur de l'app et un peu plus grande (en
 * cours), grise avec son numéro (à faire). Exercice fini : « Terminé », toutes les pastilles vertes.
 * La logique : lib/v2/seance/avancementSeries.ts.
 */
import React from 'react';
import { View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { traduire } from '@/lib/i18n/tr';
import type { Avancement } from '@/lib/v2/seance/avancementSeries';

const OR = '#D9A21B';

export function PastillesSeries({ av, grand = true }: { av: Avancement; grand?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const vert = theme.isDark ? '#3FAF74' : '#2E9E5B';
  if (av.total <= 0) return null;
  const titre = av.numeroEnCours !== null ? traduire('Série {0} sur {1}', av.numeroEnCours, av.total) : traduire('Terminé · {0} séries', av.faites);
  // au delà de 8 séries, les pastilles rétrécissent pour tenir sur une ligne
  const d = av.total > 8 ? 16 : grand ? 24 : 20;
  return (
    <View
      accessible
      accessibilityLabel={`${titre}. ${traduire('{0} sur {1} séries', av.faites, av.total)}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16, backgroundColor: av.fini ? (theme.isDark ? 'rgba(143,224,180,0.14)' : '#E6F4EC') : c.accentTint }}
    >
      <Ink size={grand ? 19 : 16} weight="black" color={av.fini ? vert : c.accentText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 1, fontVariant: ['tabular-nums'] }}>
        {titre}
      </Ink>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5, flexWrap: 'wrap' }}>
        {av.pastilles.map((p, i) => {
          const enCours = p === 'en_cours';
          const taille = enCours ? d + 6 : d;
          const fond = p === 'fait' ? vert : p === 'record' ? OR : enCours ? c.accent : 'transparent';
          return (
            <View
              key={i}
              style={{
                width: taille,
                height: taille,
                borderRadius: taille / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: fond,
                borderWidth: p === 'a_faire' ? 2 : 0,
                borderColor: c.border,
                ...(enCours ? { shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 3 } : null),
              }}
            >
              {p === 'fait' || p === 'record' ? (
                <Icon name="check" size={Math.round(d * 0.55)} color="#FFFFFF" strokeWidth={3.4} />
              ) : (
                <Ink size={Math.round(taille * 0.46)} weight="black" color={enCours ? '#FFFFFF' : c.textSecondary}>{String(i + 1)}</Ink>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
