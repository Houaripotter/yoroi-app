/**
 * Fin de séance : le mot du coach (5 décembre 2026). Ce qui a progressé aujourd'hui (record, répétitions en plus)
 * et ce qu'il faut faire la prochaine fois, 3 lignes au plus. Rien quand il n'y a rien à comparer (première séance).
 * Calcul pur : bilanFinSeance (lib/v2/coach/coachPartout.ts). La prochaine fois suit la règle de ton programme quand
 * l'exercice en fait partie, sinon la double progression sur la fourchette conseillée pour ton objectif.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ink } from '@/components/yoroi/v2/Ink';
import { CarreSticker, useCarteA } from '@/components/yoroi/v2/seances/kitA';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { getTrainingById, getTrainings } from '@/lib/database';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import type { SeanceLue } from '@/lib/v2/coach/analyseHistorique';
import { bilanFinSeance, objectifCoach, phraseLigneFin, type LigneFin } from '@/lib/v2/coach/coachPartout';
import { programmeParId } from '@/lib/v2/programmes/catalogue';
import { lireProfilCoach } from '@/lib/v2/programmes/profilCoach';
import { chargerProgrammeActif } from '@/lib/v2/programmes/suivi';
import type { ExoProgramme } from '@/lib/v2/programmes/types';
import { chargerPasPile, pasDe } from '@/lib/v2/seances/pasPile';
import { repsConseillees, type ObjectifRepos } from '@/lib/v2/seances/reposConseille';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { sansTiret } from '@/lib/v2/texte/sansTiret';

export function CoachFin({ trainingId, anime }: { trainingId: number; anime: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const unite = useUnitePoids();
  const [lignes, setLignes] = useState<LigneFin[]>([]);

  useEffect(() => {
    let vivant = true;
    Promise.all([getTrainingById(trainingId), getTrainings(), lireProfilCoach(), chargerProgrammeActif().catch(() => null), chargerPasPile()])
      .then(([t, tous, profil, actif, pile]) => {
        if (!vivant || !t) return;
        const prog = actif ? programmeParId(actif.id) : undefined;
        const objectif = objectifCoach({ objectifs: profil.objectifs, programme: prog?.objectif ?? null });
        const objR: ObjectifRepos = objectif === 'force' ? 'force' : objectif === 'perte' ? 'endurance' : 'muscle';
        const exosProg = new Map<string, ExoProgramme>();
        for (const j of prog?.jours ?? []) for (const e of j.exos ?? []) if (!exosProg.has(e.nom)) exosProg.set(e.nom, e);
        const l = bilanFinSeance(t as unknown as SeanceLue, (tous ?? []).filter((x) => x.id !== t.id) as unknown as SeanceLue[], {
          unite,
          objectif,
          fourchette: (nom, muscle) => repsConseillees(nom, muscle, objR),
          pasPile: (nom) => (unite === 'lb' ? null : pasDe(pile, nom)),
          exoProgramme: (nom) => exosProg.get(nom) ?? null,
        });
        setLignes(l);
      })
      .catch((err) => logger.warn('Mot du coach de fin de séance indisponible', err));
    return () => {
      vivant = false;
    };
  }, [trainingId, unite]);

  if (!lignes.length) return null;
  const nom = (n: string) => sansTiret(traduire(nomFr(n)));
  return (
    <Animated.View entering={anime ? FadeInDown.delay(420).duration(380) : undefined} style={[carte, { marginHorizontal: 22, marginTop: 12, paddingVertical: 18, paddingHorizontal: 16, gap: 12, alignItems: 'center' }]}>
      <CarreSticker nom="coach" teinte="bleu" taille={52} />
      <Ink size={18} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Le mot du coach')}</Ink>
      <View style={{ gap: 10, alignSelf: 'stretch' }}>
        {lignes.map((l, i) => (
          <TexteColore key={i} texte={phraseLigneFin(l, nom, unite)} taille={15} couleur={c.ink} style={{ textAlign: 'center', lineHeight: 21 }} />
        ))}
      </View>
    </Animated.View>
  );
}
