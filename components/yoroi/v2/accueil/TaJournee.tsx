/**
 * « Ta journée » (6 décembre 2026, maquette 11D choisie par Houari : « ça donne envie de tout cocher »).
 * Ce qu'il y a à faire aujourd'hui, en lignes à cocher, avec leur bouton :
 *  1. te peser : cochée dès qu'une pesée du jour existe ;
 *  2. ta séance du jour (celle de ton programme) : cochée dès qu'une séance est enregistrée aujourd'hui ;
 *     pas de séance prévue aujourd'hui : la ligne dit la prochaine, sans case à cocher ;
 *  3. le conseil du coach pour ta séance : coché quand tu l'as lu (un toucher), gardé pour la journée.
 * Rien d'inventé : pesées, séances et programme sont les tiens. Une ligne sans donnée n'apparaît pas.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, Image, Pressable, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { useProgrammeAccueil } from './useProgrammeAccueil';
import { localISO } from '@/lib/v2/accueil/hydration';
import { routeDuJour } from '@/lib/v2/programmes/lancer';
import { semaineDuProgramme } from '@/lib/v2/programmes/suivi';
import { conseilProchaineSeance, phraseCoachAccueil } from '@/lib/v2/coach/coachPartout';
import { estExoCardio } from '@/lib/v2/programmes/briques';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { formatDuration } from '@/lib/v2/trainingWeek';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import type { DayWeight } from '@/lib/v2/weightStats';
import type { Training } from '@/lib/database';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { sansMarquage } from '@/lib/v2/texte/segmentsColores';
import { getHabitudePesee, PESEE_HABITUDE_CHANGEE } from '@/lib/v2/pesee/rappelHabitude';
import { debutSemaineIso, lettresSemaine, usePremierJour } from '@/lib/v2/semaine/premierJour';

const CLE_COACH_LU = 'yoroi.taJournee.coachLu';
const VERT = '#1C6B45';
const BLEU = '#2B3A8F';

type Ligne = { cle: string; sticker: NomSticker; titre: string; sous: string; fait: boolean | null; bouton?: string; onPress: () => void; vignettes?: { nom: string; muscle?: string | null }[] };

function LigneJour({ l }: { l: Ligne }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const illus = useIllustrations();
  return (
    <Pressable
      onPress={l.onPress}
      accessibilityRole="button"
      accessibilityState={l.fait !== null ? { checked: l.fait } : undefined}
      accessibilityLabel={`${l.titre}, ${sansMarquage(l.sous)}${l.fait ? `, ${traduire('fait')}` : ''}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: c.surface, paddingVertical: 12, paddingHorizontal: 14, opacity: pressed ? 0.85 : l.fait ? 0.62 : 1 })}
    >
      {l.fait !== null ? (
        <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: l.fait ? VERT : c.border, backgroundColor: l.fait ? VERT : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {l.fait ? <Ink size={16} weight="black" color="#FFFFFF">✓</Ink> : null}
        </View>
      ) : null}
      <Image source={illus.img(l.sticker)} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Ink size={15} weight="black" numberOfLines={1} style={l.fait ? { textDecorationLine: 'line-through' } : undefined}>{l.titre}</Ink>
        {/* 7 décembre 2026 : le conseil du coach a des **mots** marqués : ils sont mis en valeur, jamais affichés avec les étoiles */}
        <TexteColore texte={l.sous} taille={12.5} couleur={c.textSecondary} couleurForte={c.ink} graisse="bold" graisseForte="black" lignes={2} />
        {/* 6 décembre 2026 (Houari : « des petites vidéos ») : les 3 premiers exercices de la séance, animés */}
        {l.vignettes && l.vignettes.length && !l.fait ? (
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            {l.vignettes.slice(0, 3).map((e, i) => (
              <VignetteExo key={`${e.nom}-${i}`} nom={e.nom} muscle={e.muscle} taille={52} arrondi={12} />
            ))}
          </View>
        ) : null}
      </View>
      {!l.fait && l.bouton ? (
        <View style={{ borderRadius: 14, backgroundColor: BLEU, paddingHorizontal: 14, paddingVertical: 9 }}>
          <Ink size={13.5} weight="black" color="#FFFFFF">{l.bouton}</Ink>
        </View>
      ) : null}
    </Pressable>
  );
}

export function TaJournee({ series, trainings }: { series: DayWeight[]; trainings: Training[] }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const unite = useUnitePoids();
  const programme = useProgrammeAccueil();
  const jour = localISO();
  const premier = usePremierJour();
  const [coachLu, setCoachLu] = useState(false);
  // 7 décembre 2026 (Houari : « j'ai dit une seule pesée le vendredi, elle est affichée tous les jours ») :
  // les jours de pesée choisis à l'onboarding (ou dans les rappels), comme Date.getDay(). null : pas encore lus.
  const [joursPesee, setJoursPesee] = useState<number[] | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CLE_COACH_LU).then((v) => setCoachLu(v === jour), () => {});
    const lire = () => getHabitudePesee().then((h) => setJoursPesee(h.jours ?? []), () => setJoursPesee([]));
    void lire();
    // tu changes tes jours de pesée dans les Rappels : Ta journée suit tout de suite
    const sub = DeviceEventEmitter.addListener(PESEE_HABITUDE_CHANGEE, () => { void lire(); });
    return () => sub.remove();
  }, [jour]);

  const peseeJour = useMemo(() => series.find((p) => p.date === jour) ?? null, [series, jour]);
  const seanceFaite = useMemo(() => trainings.some((t) => (t.date ?? '').slice(0, 10) === jour), [trainings, jour]);

  const v = programme.prochaine;
  const d = programme.d;
  const exos = useMemo(() => (v ? v.exos.filter((e) => !(e as { fin?: true }).fin && !estExoCardio(e)) : []), [v]);
  const conseil = useMemo(() => {
    try {
      return exos.length ? conseilProchaineSeance(exos, trainings as unknown as Parameters<typeof conseilProchaineSeance>[1], { unite }) : null;
    } catch {
      return null;
    }
  }, [exos, trainings, unite]);

  const lignes: Ligne[] = [];
  // aucun jour choisi : tous les jours, comme avant ; une pesée déjà faite aujourd'hui reste toujours affichée (cochée)
  const jourDePesee = joursPesee === null ? false : joursPesee.length === 0 || joursPesee.includes(new Date(`${jour}T12:00:00`).getDay());
  if (jourDePesee || peseeJour) lignes.push({
    cle: 'pesee',
    sticker: 'balance',
    titre: traduire('Te peser'),
    sous: peseeJour ? traduire('{0} kg ce matin', String(peseeJour.value).replace('.', ',')) : traduire('Le matin, à jeun, c’est le plus juste'),
    fait: !!peseeJour,
    bouton: traduire('Me peser'),
    onPress: () => router.push('/pesee' as never),
  });

  if (v && d) {
    const aujourdhui = v.jp.date === jour;
    const detail = [v.minutes > 0 ? traduire('environ {0}', formatDuration(v.minutes)) : '', exos.length ? traduirePluriel(exos.length, exos.length > 1, '{0} exercice', '{0} exercices', exos.length) : ''].filter(Boolean).join(', ');
    if (aujourdhui) {
      lignes.push({
        cle: 'seance',
        sticker: 'musculation',
        titre: traduire('Ta séance : {0}', sansTiret(v.nom)),
        sous: detail,
        fait: seanceFaite,
        bouton: traduire('Go'),
        vignettes: exos.map((e) => ({ nom: e.nom, muscle: e.muscle })),
        onPress: () => {
          const r = routeDuJour(d.p, v.jp.jour!, semaineDuProgramme(d.actif, new Date(`${v.jp.date}T12:00:00`)));
          router.push({ pathname: r.pathname as never, params: r.params });
        },
      });
      if (conseil) {
        lignes.push({
          cle: 'coach',
          sticker: 'coach',
          titre: traduire('Le conseil du coach'),
          sous: phraseCoachAccueil(conseil, sansTiret(traduire(nomFr(conseil.nom))), unite),
          fait: coachLu,
          bouton: traduire('Lu'),
          onPress: () => {
            setCoachLu(true);
            AsyncStorage.setItem(CLE_COACH_LU, jour).catch(() => {});
          },
        });
      }
    } else {
      lignes.push({
        cle: 'seance',
        sticker: 'calendrier',
        titre: seanceFaite ? traduire('Séance faite aujourd’hui') : traduire('Repos aujourd’hui'),
        sous: traduire('Prochaine séance : {0}, {1}', sansTiret(v.nom), v.quand),
        fait: seanceFaite ? true : null,
        onPress: () => router.push({ pathname: '/programmes/[id]' as never, params: { id: d.p.id } }),
      });
    }
  } else {
    lignes.push({
      cle: 'seance',
      sticker: 'musculation',
      titre: seanceFaite ? traduire('Séance faite aujourd’hui') : traduire('Ta séance'),
      sous: seanceFaite ? traduire('Bien joué') : traduire('Choisis un programme ou une séance libre'),
      fait: seanceFaite,
      bouton: traduire('Choisir'),
      onPress: () => router.push('/(tabs)/seances' as never),
    });
  }

  // 6 décembre 2026 (Houari : « ta semaine, un truc léger ») : 7 petits ronds, plein les jours avec une séance
  // 7 décembre 2026 : à partir du premier jour choisi dans Réglages, lundi ou dimanche (lib/v2/semaine/premierJour.ts)
  const semaine = (() => {
    const lundi = new Date(`${debutSemaineIso(jour, premier)}T12:00:00`);
    const faits = new Set(trainings.map((t) => (t.date ?? '').slice(0, 10)));
    return Array.from({ length: 7 }, (_, i) => {
      const x = new Date(lundi);
      x.setDate(lundi.getDate() + i);
      const iso = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      return { iso, fait: faits.has(iso), auj: iso === jour, futur: iso > jour };
    });
  })();
  const LETTRES = lettresSemaine([traduire('L'), traduire('M'), traduire('M'), traduire('J'), traduire('V'), traduire('S'), traduire('D')], premier);

  const aCocher = lignes.filter((l) => l.fait !== null);
  const faites = aCocher.filter((l) => l.fait).length;
  const tout = aCocher.length > 0 && faites === aCocher.length;

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <Ink size={19} weight="black" accessibilityRole="header">{traduire('Ta journée')}</Ink>
        <Ink size={13.5} weight="black" color={tout ? VERT : c.accentText}>{tout ? traduire('Tout est fait, bravo') : traduire('{0} sur {1}', faites, aCocher.length)}</Ink>
      </View>
      {lignes.map((l) => (
        <LigneJour key={l.cle} l={l} />
      ))}
      <View accessible accessibilityLabel={traduire('Ta semaine : {0} jours avec une séance', semaine.filter((j) => j.fait).length)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 18, backgroundColor: c.surface, paddingVertical: 10, paddingHorizontal: 14 }}>
        <Ink size={12.5} weight="extraBold" color={c.textSecondary}>{traduire('Ta semaine')}</Ink>
        {semaine.map((j, i) => (
          <View key={j.iso} style={{ alignItems: 'center', gap: 3 }}>
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: j.fait ? BLEU : 'transparent', borderWidth: 2, borderColor: j.fait ? BLEU : j.auj ? BLEU : c.border, opacity: j.futur ? 0.45 : 1 }} />
            <Ink size={10} weight={j.auj ? 'black' : 'bold'} color={j.auj ? c.accentText : c.textMuted}>{LETTRES[i]}</Ink>
          </View>
        ))}
      </View>
    </View>
  );
}
