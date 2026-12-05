/**
 * Tes repères sur l'exercice en cours (4 décembre 2026, Houari : « tout est important, même le cran, pour savoir
 * quel cran j'avais mis »). Une seule carte, en pleine largeur sous le nom de l'exercice, avant la vidéo :
 * ton record, ta meilleure série de la dernière fois avec sa date, et toutes tes séries de ce jour là.
 * Le cran a sa propre carte juste en dessous (réglable), avec « Dernière fois : cran 14 ».
 */
import React from 'react';
import { View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon as IconSeances } from '@/components/yoroi/v2/seances/Icon';
import { carteBlanche } from './pastel';
import { traduire } from '@/lib/i18n/tr';

/** « Aujourd’hui », « Hier », « Il y a 5 jours », « Il y a 3 semaines » depuis une date AAAA-MM-JJ */
export function quandDerniereFois(date: string, maintenant = new Date()): string {
  const [a, m, j] = date.slice(0, 10).split('-').map(Number);
  if (!a || !m || !j) return '';
  const jour = new Date(a, m - 1, j);
  const auj = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
  const n = Math.round((auj.getTime() - jour.getTime()) / 86400000);
  if (n <= 0) return traduire('Aujourd’hui');
  if (n === 1) return traduire('Hier');
  if (n < 14) return traduire('Il y a {0} jours', n);
  if (n < 60) return traduire('Il y a {0} semaines', Math.round(n / 7));
  return traduire('Il y a longtemps');
}

type Props = {
  record?: { valeur: string; neuf: boolean } | null;
  derniere?: { max: string; date: string } | null;
  /** toutes les séries de travail de la dernière fois, déjà écrites (« 45 kg × 20 ») */
  series?: string[];
  grand?: boolean;
};

export function CarteReperes({ record, derniere, series = [], grand }: Props) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  if (!record && !derniere) return null;
  const quand = derniere ? quandDerniereFois(derniere.date) : '';
  // 6 décembre 2026 (Houari : « texte coupé avec des petits points, et un peu de couleur sur le chiffre ») :
  // titre court sur une ligne, le chiffre en gros et en couleur (or pour le record, bleu pour la dernière fois),
  // la date en petit dessous.
  const or = theme.isDark ? { fond: '#3A2F12', texte: '#F2C94C' } : { fond: '#FFF4D6', texte: '#A86B00' };
  const tuile = (icone: 'trophy' | 'clock', titre: string, valeur: string, sous: string | null, teinte: 'or' | 'bleu', neuf = false) => {
    const fond = neuf ? c.accent : teinte === 'or' ? or.fond : c.accentTint;
    const encre = neuf ? c.onAccent : teinte === 'or' ? or.texte : c.accentText;
    return (
      <View
        accessible
        accessibilityLabel={`${titre}, ${valeur}${sous ? `, ${sous}` : ''}`}
        style={{ flex: 1, minHeight: 64, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, gap: 2, backgroundColor: fond }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <IconSeances name={icone} size={14} color={encre} />
          <Ink size={11} weight="black" color={encre} style={{ letterSpacing: 0.5, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {titre.toLocaleUpperCase()}
          </Ink>
        </View>
        <Ink size={grand ? 26 : 24} weight="black" tight color={encre} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {valeur}
        </Ink>
        {sous ? (
          <Ink size={12} weight="bold" color={neuf ? c.onAccent : c.textSecondary} numberOfLines={1}>
            {sous}
          </Ink>
        ) : null}
      </View>
    );
  };
  return (
    <View style={[carteBlanche(c.surface, c.divider), { marginHorizontal: 4, padding: 12, gap: 10 }]}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {record ? tuile('trophy', record.neuf ? traduire('Nouveau record') : traduire('Ton record'), record.valeur, null, 'or', record.neuf) : null}
        {derniere ? tuile('clock', traduire('Dernière fois'), derniere.max, quand || null, 'bleu') : null}
      </View>
      {series.length > 1 ? (
        <View style={{ gap: 6 }}>
          <Ink size={12} weight="extraBold" color={c.textSecondary}>{traduire('Tes séries la dernière fois')}</Ink>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {series.map((s, i) => (
              <View key={`${s}-${i}`} style={{ minHeight: 30, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.background, borderWidth: 1, borderColor: c.divider }}>
                <Ink size={13} weight="extraBold" numberOfLines={1}>{s}</Ink>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default CarteReperes;
