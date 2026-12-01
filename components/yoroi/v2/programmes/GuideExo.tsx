/**
 * Le guide d'un exercice en séance (30 novembre 2026, Houari : « il faut guider les utilisateurs, comment se
 * poster, avec une couleur sur les mots importants, on va faire la différence »).
 * Fiche technique complète (lib/v2/programmes/fiches.ts) : « Comment faire » en 3 étapes numérotées, « À éviter »
 * en rouge, « Sécurité » sur fond crème. Les mots importants sont en couleur (lib/v2/texte/motsCles.ts).
 * Sans fiche : l'explication courte (Position, Mouvement, À éviter), elle aussi avec les mots en couleur.
 * Le guide se replie d'une touche pour laisser la place aux séries.
 */
import React, { useState } from 'react';
import { VideoExo, aUneVideo } from './VideoExo';
import { Pressable, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { carteBlanche, ton } from '@/components/yoroi/v2/seance/pastel';
import { ficheDe } from '@/lib/v2/programmes/fiches';
import { explicationDe } from '@/lib/v2/programmes/explications';
import { motsCles } from '@/lib/v2/texte/motsCles';
import { LANG, traduire } from '@/lib/i18n/tr';

/** une phrase traduite, ses mots importants en gras et en couleur */
export function TexteGuide({ texte, couleur, base, taille = 14 }: { texte: string; couleur: string; base: string; taille?: number }) {
  const t = traduire(texte);
  return (
    <Ink size={taille} color={base} style={{ flex: 1, lineHeight: taille + 7 }}>
      {motsCles(t, LANG).map((m, i) => (m.cle ? <Ink key={i} size={taille} weight="black" color={couleur}>{m.t}</Ink> : m.t))}
    </Ink>
  );
}

export function GuideExo({ nom, style, sansVideo = false }: { nom: string; style?: StyleProp<ViewStyle>; /** la vidéo est déjà ailleurs à l'écran (séance) */ sansVideo?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [ouvert, setOuvert] = useState(true);
  const f = ficheDe(nom);
  const x = f ? null : explicationDe(nom);
  if (!f && !x) return null;
  const indigo = ton('ciel').encre;
  const rouge = c.danger;
  const titre = (t: string, couleur: string) => <Ink size={11} weight="black" color={couleur} style={{ letterSpacing: 0.8 }}>{traduire(t).toLocaleUpperCase()}</Ink>;

  return (
    <View style={[carteBlanche(c.surface, c.divider), { paddingVertical: 14, paddingHorizontal: 16, gap: 12 }, style]}>
      <Pressable onPress={() => setOuvert((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} accessibilityLabel={ouvert ? traduire('Replier le guide') : traduire('Voir le guide')} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 }}>
        <Ink size={15} weight="black">{traduire('Comment bien le faire')}</Ink>
        <Ink size={13} weight="extraBold" color={c.accentText}>{ouvert ? traduire('Replier') : traduire('Voir le guide')}</Ink>
      </Pressable>
      {ouvert && !sansVideo ? (aUneVideo(nom) ? <VideoExo nom={nom} hauteur={200} /> : <Ink size={13} weight="extraBold" color={c.danger}>{traduire('Vidéo bientôt disponible')}</Ink>) : null}
      {!ouvert ? null : f ? (
        <>
          <View style={{ gap: 8 }}>
            {f.consignes.map((t, i) => (
              <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: ton('ciel').fond, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                  <Ink size={13} weight="black" color={indigo}>{String(i + 1)}</Ink>
                </View>
                <TexteGuide texte={t} couleur={indigo} base={c.ink} />
              </View>
            ))}
          </View>
          <View style={{ gap: 6 }}>
            {titre('À éviter', rouge)}
            {f.erreurs.map((t) => (
              <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <Ink size={14} weight="black" color={rouge} style={{ width: 24, textAlign: 'center' }}>✕</Ink>
                <TexteGuide texte={t} couleur={rouge} base={c.textSecondary} />
              </View>
            ))}
          </View>
          {f.securite ? (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 10, borderRadius: 14, backgroundColor: ton('creme').fond }}>
              <Ink size={14} weight="black" color={ton('creme').encre} style={{ width: 24, textAlign: 'center' }}>!</Ink>
              <TexteGuide texte={f.securite} couleur={ton('creme').encre} base={ton('creme').encre} taille={13} />
            </View>
          ) : null}
        </>
      ) : x ? (
        <View style={{ gap: 10 }}>
          {([['Position', x.position, indigo], ['Mouvement', x.mouvement, indigo], ['À éviter', x.eviter, rouge]] as const).map(([t, texte, couleur]) => (
            <View key={t} style={{ gap: 3 }}>
              {titre(t, couleur)}
              <TexteGuide texte={texte} couleur={couleur} base={c.ink} />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
