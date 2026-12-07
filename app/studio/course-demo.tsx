/**
 * Studio : la course de démo (7 décembre 2026, soir, demande de Houari).
 * La même carte et la même piste que la vraie carte du défi (CarteCourse, Piste, CoureurAnime), avec des coureurs
 * fictifs : 2 à 15 coureurs, ou « 60 amis » pour vérifier la limite de la piste et ta position loin derrière.
 * Séances fictives réparties sur la période, pour voir les dépassements, les figures et les rangs.
 * Rien n'est lu ni envoyé au serveur, rien n'est enregistré. Réservée au mode créateur (cadenas sinon).
 */
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Bloc, Bouton, GalerieGate, GalerieScreen, Pastille, PastilleRow } from '@/components/yoroi/v2/studio/galeries/kit';
import { CarteCourse } from '@/components/yoroi/v2/amis/Defi';
import { reclasser } from '@/components/yoroi/v2/amis/useCourse';
import type { DonneesCourse } from '@/components/yoroi/v2/amis/useCourse';
import { traduire } from '@/lib/i18n/tr';
import { AVATARS } from '@/lib/v2/social/compte';
import type { EntreeClassement } from '@/lib/v2/social/classement';
import { MAXI_PISTE_DEFAUT, VEHICULES } from '@/lib/v2/social/course';
import type { MaxiPiste, Vehicule } from '@/lib/v2/social/course';
import { bornesPeriode, tirageDemo } from '@/lib/v2/social/courseTemps';
import type { PeriodeCourse } from '@/lib/v2/social/courseTemps';

function BoutonRond({ label, signe, onPress, actif }: { label: string; signe: string; onPress: () => void; actif: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={onPress}
      disabled={!actif}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !actif }}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.fillSoft, opacity: actif ? 1 : 0.4 })}
    >
      <Ink size={22} weight="black">
        {signe}
      </Ink>
    </Pressable>
  );
}

function CourseDemo() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [nombre, setNombre] = useState(6);
  const [soixante, setSoixante] = useState(false);
  const [graine, setGraine] = useState(1);
  const [periode, setPeriode] = useState<PeriodeCourse>('semaine');
  const [maxi, setMaxi] = useState<MaxiPiste>(MAXI_PISTE_DEFAUT);
  const n = soixante ? 60 : nombre;

  const { donnees, vehicules } = useMemo(() => {
    const { debut, fin } = bornesPeriode(periode, new Date());
    const tirage = tirageDemo(n, graine, periode, debut.getTime(), fin.getTime(), AVATARS);
    // avec 60 amis, toi loin derrière : tu ne gardes qu'une séance, pour voir le « … » et ton vrai rang
    if (soixante) tirage[0].temps = tirage[0].temps.slice(0, 1);
    const base: EntreeClassement[] = tirage.map((t) => ({ id: t.id, pseudo: t.pseudo, avatar: t.avatar, moi: t.moi, rang: 0, seances: 0, minutes: 0, jours: 0, rounds: 0, victoires: 0, poidsPct: null, poidsKg: null, balance: false, appareil: 0 }));
    const scores = Object.fromEntries(tirage.map((t) => [t.id, t.temps.length]));
    const temps = Object.fromEntries(tirage.map((t) => [t.id, t.temps]));
    const v: Record<string, Vehicule> = Object.fromEntries(tirage.map((t, i) => [t.id, VEHICULES[(i + graine) % VEHICULES.length]]));
    const d: DonneesCourse = { periode, entrees: reclasser(base, scores), temps, debut: debut.getTime(), fin: fin.getTime(), seulMoi: false };
    return { donnees: d, vehicules: v };
  }, [n, graine, periode, soixante]);

  return (
    <GalerieScreen title={traduire('Course de démo')} sub={traduire('Coureurs fictifs, rien n’est envoyé ni gardé')}>
      <Bloc>
        <Ink size={15} weight="extraBold">
          {traduire('Nombre de coureurs')}
        </Ink>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <BoutonRond label={traduire('Un coureur de moins')} signe="−" actif={!soixante && nombre > 2} onPress={() => setNombre((x) => Math.max(2, x - 1))} />
          <Ink size={26} weight="black" style={{ minWidth: 44, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
            {String(n)}
          </Ink>
          <BoutonRond label={traduire('Un coureur de plus')} signe="+" actif={!soixante && nombre < 15} onPress={() => setNombre((x) => Math.min(15, x + 1))} />
        </View>
        <PastilleRow>
          <Pastille label={traduire('60 amis')} on={soixante} onPress={() => setSoixante((x) => !x)} />
          <Pastille label={traduire('Aujourd’hui')} on={periode === 'jour'} onPress={() => setPeriode('jour')} />
          <Pastille label={traduire('Cette semaine')} on={periode === 'semaine'} onPress={() => setPeriode('semaine')} />
        </PastilleRow>
        <Bouton label={traduire('Nouveau tirage')} icon="sync" onPress={() => setGraine((g) => g + 1)} />
        <Ink size={12.5} color={c.textSecondary}>
          {traduire('La carte ci dessous est la vraie carte du défi. Le nombre sur la piste se règle sur la carte, pour la démo seulement.')}
        </Ink>
      </Bloc>
      <CarteCourse donnees={donnees} maxi={maxi} onPeriode={setPeriode} onMaxi={setMaxi} vehiculesImposes={vehicules} />
    </GalerieScreen>
  );
}

export default function StudioCourseDemoScreen() {
  return (
    <GalerieGate>
      <CourseDemo />
    </GalerieGate>
  );
}
