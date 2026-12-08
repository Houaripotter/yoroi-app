/**
 * 8 décembre 2026 (Houari : reprendre le classement d'INRO, components/social/Ligue.tsx) :
 *  - la carte « Palier » : ta médaille de la période, la barre vers le palier suivant, ce qu'il te manque ;
 *  - « Comment ça marche », replié, pour garder l'écran lisible (le barème d'INRO, version YOROI : des séances).
 * Les paliers se comptent en séances (lib/v2/social/profilSocialCalcul.ts), jamais en poids ni en données santé.
 */
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronDown, ChevronUp, Medal } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { CarreSticker } from '@/components/yoroi/v2/seances/kitA';
import { tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { PALIERS, palierSeances } from '@/lib/v2/social/profilSocialCalcul';
import type { IdPalier } from '@/lib/v2/social/profilSocialCalcul';

/** Le nom affiché d'un palier (littéral dans traduire, pour l'outil des langues) */
export function nomPalier(id: IdPalier): string {
  switch (id) {
    case 'bronze':
      return traduire('Bronze');
    case 'argent':
      return traduire('Argent');
    case 'or':
      return traduire('Or');
    case 'diamant':
      return traduire('Diamant');
    default:
      return traduire('Au départ');
  }
}

function useCadre() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return { c, cadre: { borderRadius: 20, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface } as const };
}

export function CartePalier({ seances, jour }: { seances: number; jour?: boolean }) {
  const { c, cadre } = useCadre();
  const p = palierSeances(seances);
  return (
    <View style={[cadre, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }]} accessible accessibilityLabel={traduire('Palier {0}', nomPalier(p.actuel.id))}>
      <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: p.actuel.couleur, alignItems: 'center', justifyContent: 'center' }}>
        <Medal size={24} color="#FFFFFF" strokeWidth={2.4} />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Ink size={15.5} weight="black" numberOfLines={1}>
          {traduirePluriel(seances, seances > 1, 'Palier {0}, {1} séance', 'Palier {0}, {1} séances', nomPalier(p.actuel.id), seances)}
        </Ink>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: c.fillSoft, overflow: 'hidden' }}>
          <View style={{ height: 8, borderRadius: 4, width: `${Math.round(p.part * 100)}%`, backgroundColor: p.actuel.couleur }} />
        </View>
        <Ink size={12.5} weight="medium" color={c.textSecondary}>
          {p.suivant
            ? traduirePluriel(p.manque, p.manque > 1, 'Encore {0} séance pour {1}', 'Encore {0} séances pour {1}', p.manque, nomPalier(p.suivant.id))
            : jour
              ? traduire('Tu as atteint le plus haut palier du jour')
              : traduire('Tu as atteint le plus haut palier de la semaine')}
        </Ink>
      </View>
    </View>
  );
}

/** « Comment ça marche », replié par défaut */
export function CommentCaMarche() {
  const { c, cadre } = useCadre();
  const [ouvert, setOuvert] = useState(false);
  const regles = [
    traduire('Chaque séance enregistrée te fait avancer sur la piste.'),
    traduire('Le plus de séances gagne. À égalité, vous partagez la même place.'),
    traduire('Remise à zéro chaque semaine, ou chaque jour en course du jour.'),
    traduire('Tes amis voient tes séances, jamais ton poids ni tes données santé.'),
  ];
  return (
    <View style={{ gap: 10 }}>
      <Pressable
        onPress={() => { tapLeger(); setOuvert((o) => !o); }}
        accessibilityRole="button"
        accessibilityState={{ expanded: ouvert }}
        style={({ pressed }) => [cadre, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 56, backgroundColor: pressed ? c.fillSoft : c.surface }]}
      >
        <CarreSticker nom="force_eclair" teinte="creme" taille={36} />
        <Ink size={15} weight="black" style={{ flex: 1 }}>{traduire('Comment ça marche')}</Ink>
        {ouvert ? <ChevronUp size={20} color={c.textSecondary} strokeWidth={2.2} /> : <ChevronDown size={20} color={c.textSecondary} strokeWidth={2.2} />}
      </Pressable>
      {ouvert ? (
        <View style={[cadre, { overflow: 'hidden' }]}>
          {PALIERS.filter((x) => x.min > 0).map((x, i) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: c.divider }}>
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: x.couleur }} />
              <Ink size={14} weight="bold" style={{ flex: 1 }}>{nomPalier(x.id)}</Ink>
              <Ink size={14} weight="black" color={c.accentText}>
                {traduirePluriel(x.min, x.min > 1, '{0} séance', '{0} séances', x.min)}
              </Ink>
            </View>
          ))}
          {regles.map((r) => (
            <View key={r} style={{ paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderColor: c.divider }}>
              <Ink size={13.5} weight="medium" color={c.textSecondary} style={{ lineHeight: 19 }}>{r}</Ink>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
