/**
 * « Muscles travaillés » de la semaine, maquette A de l'onglet Séances (28 octobre 2026) : la carte musculaire
 * dessinée (components/yoroi/v2/programmes/CarteMuscles.tsx), face et dos, les zones travaillées dans une seule
 * couleur franche, et la liste des groupes avec leurs séries (ou « sollicité » pour un sport sans séries).
 * Mêmes données qu'avant (weekMuscles).
 * 30 octobre 2026 (Houari : « savoir si chaque muscle a été travaillé 2 fois cette semaine ») : sous chaque muscle,
 * deux petits points (0, 1 ou 2 jours) et « 1 fois sur 2 » ou « 2 fois », le résumé « 4 muscles sur 6 travaillés
 * 2 fois » et « Pourquoi 2 fois ? » qui ouvre la feuille des études. La règle : lib/v2/frequence/deuxFois.ts.
 * 31 octobre 2026 (Houari : « corrige le partout dans l'app ») : la même carte sert au détail d'une séance et à
 * Progrès Force, à la place de l'ancienne silhouette grise. zones : les zones précises des exercices
 * (lib/v2/seances/musclesExercices.ts : des mollets allument les mollets, pas toute la jambe) ; liste false : la
 * carte et la légende seules, quand l'écran a déjà sa liste.
 * 6 décembre 2026 (Houari : « le 2 fois n'est pas clair ») : en haut, l'objectif en clair et ton score en grand
 * (« 4 sur 6 muscles ont eu leurs 2 jours ») avec une barre ; sur chaque ligne, une pastille de couleur qui dit
 * où en est le muscle : « 2 jours ✓ », « encore 1 jour » ou « pas encore ».
 */
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { CarteMuscles } from '@/components/yoroi/v2/programmes/CarteMuscles';
import type { ZoneId } from '@/lib/v2/programmes/zones';
import type { MuscleLoad } from '@/lib/v2/seances/weekSummary';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { tap } from '@/components/yoroi/v2/seances/ui';
import { Icon } from '@/components/yoroi/v2/seances/Icon';
import { FeuillePourquoi } from '@/components/yoroi/v2/programmes/Pourquoi';
import { resumeFrequence } from '@/lib/v2/frequence/deuxFois';
import type { FrequenceMuscle } from '@/lib/v2/frequence/deuxFois';
import { POURQUOI_DEUX_FOIS } from '@/lib/v2/frequence/pourquoiDeuxFois';

const ZONES: Record<string, ZoneId[]> = {
  Pectoraux: ['pectoraux'],
  Dos: ['dos'],
  'Épaules': ['epaules'],
  Bras: ['bras', 'avantbras'],
  Jambes: ['quadriceps', 'ischios', 'fessiers', 'mollets'],
  Abdos: ['abdos'],
};
/**
 * 6 décembre 2026 (retour de Lyesse : « du vert quand tu travailles bien un muscle, une autre couleur quand tu es en
 * retard ») : avec la règle des 2 jours, chaque muscle prend la couleur de son état sur le corps.
 */
const ETAT = {
  clair: { ok: '#3FAF74', un: '#F2A93B', non: '#EE7A6C' },
  sombre: { ok: '#8FE0B4', un: '#F2C94C', non: '#F08C7E' },
};
/** Repère pour le pourcentage : 10 séries par muscle et par semaine (Schoenfeld 2017, comme le coach) */
const SERIES_REPERE = 10;
const CHALEUR = { clair: ['#D3D9EA', '#FFCDB8', '#F7A383', '#E9694A'], sombre: ['#3A4156', '#8A5546', '#C9765E', '#F08C6E'] };

function PastilleJours({ f }: { f: FrequenceMuscle }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const sombre = theme.isDark;
  const ok = f.atteint;
  const un = !ok && f.jours === 1;
  const fond = ok ? (sombre ? 'rgba(95,192,143,0.18)' : '#E3F5EA') : un ? (sombre ? 'rgba(242,201,76,0.16)' : '#FFF1D6') : c.fillSoft;
  const encre = ok ? (sombre ? '#8FE0B4' : '#1C6B45') : un ? (sombre ? '#F2C94C' : '#8A5A00') : c.textSecondary;
  const texte = ok ? traduire('{0} jours ✓', f.jours) : un ? traduire('encore 1 jour') : traduire('pas encore');
  return (
    <View style={{ borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: fond }}>
      <Ink size={11.5} weight="black" color={encre} numberOfLines={1}>{texte}</Ink>
    </View>
  );
}

export function MusclesSemaine({ loads, largeur, frequence, zones, liste: avecListe = true }: {
  loads: MuscleLoad[];
  largeur: number;
  frequence?: FrequenceMuscle[];
  /** zones allumées, précises ; absent : tout le groupe */
  zones?: readonly ZoneId[];
  /** false : la carte et la légende, sans la liste des groupes */
  liste?: boolean;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const ch = CHALEUR[theme.isDark ? 'sombre' : 'clair'];
  const [pourquoi, setPourquoi] = useState(false);
  const et = ETAT[theme.isDark ? 'sombre' : 'clair'];
  const avecEtat = !zones && !!frequence && frequence.some((f) => f.jours > 0);
  const couleurDe = (name: string): string | null => {
    const f = frequence?.find((x) => x.muscle === name);
    if (!f) return null;
    return f.atteint ? et.ok : f.jours === 1 ? et.un : et.non;
  };
  const choisies = avecEtat
    ? loads.flatMap((m) => (couleurDe(m.name) ? ZONES[m.name] ?? [] : []))
    : zones ?? loads.filter((m) => m.level > 0).flatMap((m) => ZONES[m.name] ?? []);
  const couleurs: Partial<Record<ZoneId, string>> = {};
  if (avecEtat) for (const m of loads) { const col = couleurDe(m.name); if (col) for (const z of ZONES[m.name] ?? []) couleurs[z] = col; }
  const corps = avecListe ? Math.max(58, Math.min(78, Math.floor(largeur * 0.22))) : Math.max(70, Math.min(110, Math.floor(largeur * 0.3)));
  // avec de la musculation cette semaine, les 6 muscles sont listés (le résumé « 4 sur 6 » se lit dans la liste)
  const avecFrequence = !!frequence && frequence.some((f) => f.jours > 0);
  const liste = loads.filter((m) => m.level > 0 || avecFrequence);
  const freq = (name: string) => frequence?.find((f) => f.muscle === name);
  const resume = frequence ? resumeFrequence(frequence) : null;
  return (
    <View style={{ gap: 10 }}>
      {avecFrequence && resume ? (
        <View style={{ gap: 6 }} accessible accessibilityLabel={traduire('{0} muscles sur {1} ont eu leurs 2 jours cette semaine', resume.atteints, resume.total)}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
            <Ink size={26} weight="black" tight color={resume.atteints === resume.total ? (theme.isDark ? '#8FE0B4' : '#1C6B45') : c.accent}>{String(resume.atteints)}</Ink>
            <Ink size={14} weight="extraBold">{traduire('sur {0} muscles ont eu leurs 2 jours', resume.total)}</Ink>
          </View>
          <View style={{ height: 7, borderRadius: 4, backgroundColor: c.fillSoft, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round((resume.atteints / Math.max(1, resume.total)) * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: theme.isDark ? '#8FE0B4' : '#1C6B45' }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <Ink size={12.5} color={c.textSecondary} style={{ flexShrink: 1 }}>{traduire('L’objectif : travailler chaque muscle 2 jours différents par semaine.')}</Ink>
            <Pressable
              onPress={() => { tap(); setPourquoi(true); }}
              accessibilityRole="button"
              accessibilityLabel={traduire('Pourquoi 2 jours ?')}
              hitSlop={8}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 28, opacity: pressed ? 0.6 : 1 })}
            >
              <Icon name="book" size={13} color={c.accent} />
              <Ink size={12.5} weight="extraBold" color={c.accent}>{traduire('Pourquoi ?')}</Ink>
            </Pressable>
          </View>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: avecListe ? 'flex-start' : 'center', gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 4 }} accessible accessibilityLabel={traduire('Muscles travaillés cette semaine : {0}', liste.map((m) => traduire(m.name)).join(', '))}>
          <CarteMuscles vue="face" largeur={corps} choisies={choisies} accent={ch[3]} libelle couleurs={avecEtat ? couleurs : undefined} />
          <CarteMuscles vue="dos" largeur={corps} choisies={choisies} accent={ch[3]} libelle couleurs={avecEtat ? couleurs : undefined} />
        </View>
        {avecListe ? <View style={{ flex: 1, minWidth: 0 }}>
          {liste.map((m) => (
            <View key={m.name} style={{ minHeight: 30, justifyContent: 'center', paddingVertical: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: (avecEtat ? couleurDe(m.name) : null) ?? ch[m.level] }} />
                <Ink size={13.5} weight="extraBold" style={{ flex: 1 }} numberOfLines={1}>{sansTiret(traduire(m.name))}</Ink>
                <Ink size={11.5} weight="bold" color={c.textMuted} numberOfLines={1}>
                  {m.sets > 0 ? `${traduirePluriel(m.sets, m.sets > 1, '{0} série', '{0} séries', m.sets)} · ${Math.min(100, Math.round((m.sets / SERIES_REPERE) * 100))} %` : m.engaged ? traduire('sollicité') : ''}
                </Ink>
                {avecFrequence && freq(m.name) ? <PastilleJours f={freq(m.name)!} /> : null}
              </View>
            </View>
          ))}
        </View> : null}
      </View>
      {avecEtat ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          {[[et.ok, traduire('à jour')], [et.un, traduire('encore 1 jour')], [et.non, traduire('en retard')]].map(([col, mot]) => (
            <View key={mot} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: col }} />
              <Ink size={11.5} weight="bold" color={c.textSecondary}>{mot}</Ink>
            </View>
          ))}
          <Ink size={11.5} color={c.textMuted}>{traduire('% : séries de la semaine sur un repère de 10')}</Ink>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, display: avecEtat ? 'none' : 'flex' }}>
        <Ink size={11.5} weight="bold" color={c.textSecondary}>{traduire('Léger')}</Ink>
        {[1, 2, 3].map((n) => <View key={n} style={{ width: 22, height: 8, borderRadius: 4, backgroundColor: ch[n] }} />)}
        <Ink size={11.5} weight="bold" color={c.textSecondary}>{traduire('10 séries et plus')}</Ink>
      </View>
      <FeuillePourquoi explication={pourquoi ? POURQUOI_DEUX_FOIS : null} onClose={() => setPourquoi(false)} />
    </View>
  );
}
