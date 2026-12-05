/**
 * La phrase du moment sur l'Accueil (5 décembre 2026, assistant du coach) : une seule ligne, tirée de tes vrais
 * chiffres (record récent, semaines tenues, retour après une absence, palier de poids, charge totale en hausse),
 * jamais générique. Rien quand il n'y a rien de neuf à dire. Calcul pur : choisirMotivation (lib/v2/coach/assistant.ts).
 * La même phrase reste toute la journée, puis laisse sa place à la suivante (motivationMemoire.ts).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, View } from 'react-native';
import type { Training } from '@/lib/database';
import { CarreSticker, useCarteA } from '@/components/yoroi/v2/seances/kitA';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { traduire } from '@/lib/i18n/tr';
import { localISO } from '@/lib/v2/accueil/hydration';
import { DATA_CHANGED_EVENT } from '@/lib/v2/useWeightData';
import { choisirMotivation, STICKER_MOTIVATION, type DerniereMotivation } from '@/lib/v2/coach/assistant';
import type { SeanceLue } from '@/lib/v2/coach/analyseHistorique';
import { lireDerniereMotivation, retenirMotivation } from '@/lib/v2/coach/motivationMemoire';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { sansTiret } from '@/lib/v2/texte/sansTiret';

export function MotivationAccueil({ trainings, goal, poids }: { trainings: Training[]; goal: number; poids: { actuel: number; objectif: number } | null }) {
  const { theme } = useYoroiTheme();
  const carte = useCarteA();
  const unite = useUnitePoids();
  const [derniere, setDerniere] = useState<DerniereMotivation | undefined>(undefined);

  // une lecture au montage, relue quand tes données changent (la fin de séance a pu en montrer une autre)
  useEffect(() => {
    let vivant = true;
    const lire = () => void lireDerniereMotivation().then((d) => vivant && setDerniere(d));
    lire();
    const sub = DeviceEventEmitter.addListener(DATA_CHANGED_EVENT, lire);
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);

  const jour = localISO();
  const m = useMemo(() => {
    if (derniere === undefined) return null;
    try {
      return choisirMotivation({ seances: trainings as unknown as SeanceLue[], aujourdhui: jour, objectifSemaine: goal, poids, unite, nomExo: (n) => sansTiret(traduire(nomFr(n))), derniere });
    } catch {
      return null;
    }
  }, [trainings, jour, goal, poids, unite, derniere]);

  useEffect(() => {
    if (m && (!derniere || derniere.cle !== m.cle || derniere.jour !== jour)) void retenirMotivation(m.cle, jour);
  }, [m, derniere, jour]);

  if (!m) return null;
  return (
    <View style={[carte, { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 }]}>
      <CarreSticker nom={STICKER_MOTIVATION[m.type]} teinte="creme" taille={40} />
      <TexteColore texte={m.texte} taille={14.5} couleur={theme.colors.ink} lignes={2} style={{ flexShrink: 1 }} />
    </View>
  );
}
