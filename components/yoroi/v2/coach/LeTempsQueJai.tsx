/**
 * « Le temps que j'ai » (5 décembre 2026, assistant). Au départ de la séance du programme : Complet, 45, 30 ou
 * 20 minutes. Une durée touchée ouvre une feuille centrée : la séance raccourcie (les gros mouvements gardés, les
 * séries en moins, ce qui est reporté), sa durée estimée, et « Commencer ». Valable pour la séance du jour
 * seulement : le programme enregistré ne change pas. Calcul pur : lib/v2/coach/tempsDispo.ts.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { CarreSticker, useCarteA, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { FeuillePourquoiCoach, LienPourquoi } from '@/components/yoroi/v2/coach/FeuillePourquoiCoach';
import { SOURCES_TEMPS, dureeSeanceMin, seanceSelonTemps, tempsPossibles } from '@/lib/v2/coach/tempsDispo';
import type { RaisonCoach } from '@/lib/v2/coach/pourquoiCoach';
import type { ExoProgramme } from '@/lib/v2/programmes/types';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';

const tap = () => {
  impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
};

const nomExo = (n: string) => sansTiret(traduire(nomFr(n)));

/** Pourquoi la séance est raccourcie ainsi (règle de coach appuyée sur Pelland 2026) */
function raisonTemps(): RaisonCoach {
  return {
    titre: traduire('Pourquoi raccourcir ainsi ?'),
    phrases: [
      traduire('Plus de séries donne plus de muscle et de force, mais les gains **ralentissent** : les premières séries rapportent le plus.'),
      traduire('On garde donc les **gros mouvements**, on enlève d’abord les séries en trop, puis l’isolation.'),
      traduire('Les **repos restent** les mêmes : ils protègent ta charge.'),
    ],
    sources: [...SOURCES_TEMPS],
    regleDeCoach: true,
    noteRegle: traduire('L’ordre des coupes est une règle de coach, appuyée sur ces études, pas un protocole publié.'),
  };
}

/** La ligne de choix : Complet, puis les durées plus courtes que la séance */
export function LeTempsQueJai({ exos, onLancer, style }: { exos: readonly ExoProgramme[]; onLancer: (minutes: number | null) => void; style?: object }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const peche = useTeinte('peche');
  const [choisi, setChoisi] = useState<number | null>(null);
  const possibles = useMemo(() => tempsPossibles(exos), [exos]);
  if (!possibles.length) return null;
  const complet = dureeSeanceMin(exos);
  // 7 décembre 2026 (Houari : « 45, 20 minutes, ce n'est pas beau ») : une vraie carte, le titre à gauche, et quatre
  // tuiles de même taille sur une ligne, le chiffre en grand. Complet est la tuile foncée, les durées courtes en pêche.
  const tuile = (cle: string, chiffre: number, sous: string, onPress: () => void, fort?: boolean) => (
    <Pressable
      key={cle}
      onPress={() => { tap(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={fort ? traduire('Séance complète, {0} minutes', chiffre) : traduire('Séance en {0} minutes', chiffre)}
      style={({ pressed }) => ({ flex: 1, minHeight: 66, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 0, backgroundColor: fort ? c.ink : peche.fond, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      <Ink size={22} weight="black" tight color={fort ? c.background : peche.texte} style={{ fontVariant: ['tabular-nums'] }}>{String(chiffre)}</Ink>
      <Ink size={11.5} weight="extraBold" color={fort ? c.background : peche.texte} style={{ opacity: 0.85 }}>{sous}</Ink>
    </Pressable>
  );
  return (
    <View style={[{ gap: 12, borderRadius: 22, padding: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.divider }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <CarreSticker nom="sablier" teinte="peche" taille={38} />
        <View style={{ flex: 1 }}>
          <Ink size={15} weight="black" color={c.ink}>{traduire('Pas beaucoup de temps ?')}</Ink>
          {/* 6 décembre 2026 (Lyesse : « tu ne casses pas ta chaîne ») : la raison de choisir une séance courte */}
          <Ink size={12.5} weight="bold" color={c.textSecondary}>{traduire('Une séance courte compte pour ta série : tu ne casses pas ta chaîne.')}</Ink>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {tuile('complet', complet, traduire('min, complet'), () => onLancer(null), true)}
        {possibles.slice(0, 3).map((m) => tuile(String(m), m, traduire('min'), () => setChoisi(m)))}
      </View>
      <FeuilleTemps exos={exos} minutes={choisi} onClose={() => setChoisi(null)} onCommencer={(m) => { setChoisi(null); onLancer(m); }} />
    </View>
  );
}

/** La feuille : la séance raccourcie, avant de commencer */
export function FeuilleTemps({ exos, minutes, onClose, onCommencer }: { exos: readonly ExoProgramme[]; minutes: number | null; onClose: () => void; onCommencer: (minutes: number) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const menthe = useTeinte('menthe');
  const creme = useTeinte('creme');
  const [pourquoi, setPourquoi] = useState<RaisonCoach | null>(null);
  const x = useMemo(() => (minutes ? seanceSelonTemps(exos, minutes) : null), [exos, minutes]);
  return (
    <>
      <Sheet visible={!!x && !pourquoi} onClose={onClose}>
        {x ? (
          <View style={{ gap: 18, paddingBottom: 6 }}>
            <View style={{ alignItems: 'center', gap: 10, paddingTop: 4 }}>
              <CarreSticker nom="seance_rapide" teinte="peche" taille={64} />
              <Ink size={22} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Ta séance en {0} min', x.minutes)}</Ink>
              <TexteColore texte={traduire('Environ **{0} min**, échauffement court compris.', x.dureeMin)} taille={14.5} centre />
              <TexteColore texte={traduire('**{0}** séries au lieu de **{1}**.', x.seriesApres, x.seriesAvant)} taille={14.5} centre />
            </View>

            <View style={[carte, { gap: 10 }]}>
              {x.exos.map((e, i) => {
                const r = x.reduits.find((y) => y.nom === e.nom);
                const cardio = typeof e.minutes === 'number' && e.minutes > 0;
                return (
                  <View key={`${e.nom}${i}`} style={{ alignItems: 'center', gap: 2 }}>
                    <Ink size={15} weight="extraBold" color={c.ink} style={{ textAlign: 'center' }}>{nomExo(e.nom)}</Ink>
                    {cardio ? (
                      <TexteColore texte={traduire('**{0}** min', e.minutes as number)} taille={13} centre />
                    ) : r ? (
                      <TexteColore texte={traduire('**{0}** séries au lieu de {1}', r.apres, r.avant)} taille={13} centre couleurForte={menthe.texte} />
                    ) : (
                      <TexteColore texte={traduirePluriel(e.series, e.series > 1, '**{0}** série', '**{0}** séries', e.series)} taille={13} centre />
                    )}
                  </View>
                );
              })}
            </View>

            {x.reportes.length ? (
              <View style={{ alignItems: 'center', gap: 4, borderRadius: 20, padding: 14, backgroundColor: creme.fond }}>
                <Ink size={12} weight="black" color={creme.texte} style={{ letterSpacing: 1.2 }}>{traduire('Une autre fois').toLocaleUpperCase()}</Ink>
                <Ink size={13.5} weight="bold" color={creme.texte} style={{ textAlign: 'center', lineHeight: 20 }}>{x.reportes.map(nomExo).join(', ')}</Ink>
              </View>
            ) : null}

            {!x.tient ? (
              <TexteColore texte={traduire('Même raccourcie, la séance dépasse un peu : environ **{0} min**.', x.dureeMin)} taille={13.5} centre />
            ) : null}

            <View style={{ alignItems: 'center', gap: 8 }}>
              <TexteColore texte={traduire('Ton programme ne change pas : seulement **aujourd’hui**.')} taille={13.5} centre />
              <LienPourquoi centre onPress={() => setPourquoi(raisonTemps())} />
            </View>

            <BoutonPrincipal label={traduire('Commencer')} onPress={() => onCommencer(x.minutes)} />
          </View>
        ) : null}
      </Sheet>
      <FeuillePourquoiCoach raison={pourquoi} sticker="sablier" onClose={() => setPourquoi(null)} />
    </>
  );
}
