/**
 * 6 décembre 2026 (maquettes 9A, 9C, 9D, 9E, validées par Houari) : le défi de la semaine entre amis.
 * Le compte à rebours, le podium (ou le duel à deux), la bande « Plus qu'1 séance » avec la piste où courent
 * tous tes amis, du départ au drapeau d'arrivée, puis la suite du classement. On vise toujours celui juste devant.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Crown, Timer } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { Avatar, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import type { EntreeClassement } from '@/lib/v2/social/classement';
import { choisirCoureurs, DUREE_COURSE_MS, geometriePiste, INTERVALLE_COURSE_MS, MAXIS_PISTE, placerCoureurs, vehiculeParDefaut } from '@/lib/v2/social/course';
import type { MaxiPiste, Vehicule } from '@/lib/v2/social/course';
import { bornesPeriode, clesSimple, clesTrajet, depassements, figureDe, instants, instantsRangs, momentsFigures, rampes, rangsAuTemps } from '@/lib/v2/social/courseTemps';
import type { PeriodeCourse, Rampe } from '@/lib/v2/social/courseTemps';
import { useMaxiPiste, usePeriodeCourse } from '@/lib/v2/social/reglagesCourse';
import { usePremierJour } from '@/lib/v2/semaine/premierJour';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { CoureurAnime } from './CoureurAnime';
import { MARGE_TETE, nomVehicule, Pilote, solPilote } from './Vehicules';
import { useMonVehicule, useVehiculesCourse } from './useVehicules';
import { useDonneesCourse } from './useCourse';
import type { DonneesCourse } from './useCourse';

export const ANNEAUX = ['#E3C47B', '#C9CEDB', '#D9A27A'];
const ENCRE = '#1D2033';

function seances(n: number): string {
  return traduirePluriel(n, n > 1, 'séance', 'séances');
}

/** Lundi prochain à minuit, heure du téléphone (gardé pour compatibilité ; la carte suit maintenant la période choisie) */
export function finDeSemaine(maintenant = new Date()): Date {
  return bornesPeriode('semaine', maintenant, 'lundi').fin;
}

/** Jours, heures, minutes, secondes qui restent */
export function decouper(ms: number): { j: number; h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { j: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

/**
 * Le compte à rebours : une petite pastille « 1 j 14:32:08 » qui tourne, seulement quand l'écran est ouvert.
 * 7 décembre 2026, soir : il suit la période choisie (fin de la journée ou fin de la semaine, premier jour réglé).
 */
export function CompteARebours({ periode: imposee }: { periode?: PeriodeCourse } = {}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const { periode: gardee } = usePeriodeCourse();
  const periode = imposee ?? gardee;
  const premier = usePremierJour();
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setMaintenant(Date.now());
      const t = setInterval(() => setMaintenant(Date.now()), 1000);
      return () => clearInterval(t);
    }, []),
  );
  const r = decouper(bornesPeriode(periode, new Date(maintenant), premier).fin.getTime() - maintenant);
  const d2 = (n: number) => String(n).padStart(2, '0');
  const texte = `${r.j > 0 ? traduire('{0} j', r.j) + ' ' : ''}${d2(r.h)}:${d2(r.m)}:${d2(r.s)}`;
  return (
    <View
      accessible
      accessibilityLabel={periode === 'jour' ? traduire('Fin de la journée dans {0} heures et {1} minutes', r.h, r.m) : traduire('Fin de la semaine dans {0} jours, {1} heures et {2} minutes', r.j, r.h, r.m)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, backgroundColor: creme.fond, paddingHorizontal: 10, paddingVertical: 5 }}
    >
      <Timer size={15} color={c.accent} strokeWidth={2.4} />
      <Ink size={13} weight="black" color={c.accent} style={{ fontVariant: ['tabular-nums'] }}>
        {texte}
      </Ink>
    </View>
  );
}

/** Une photo de profil ronde avec son anneau */
function Rond({ e, taille, anneau, epaisseur = 3 }: { e: EntreeClassement; taille: number; anneau: string; epaisseur?: number }) {
  return (
    <View style={{ borderRadius: taille, borderWidth: epaisseur, borderColor: anneau, padding: 1, backgroundColor: '#FFFFFF' }}>
      <Avatar cle={e.avatar} taille={taille} />
    </View>
  );
}

function nomDe(e: EntreeClassement): string {
  return e.moi ? traduire('Toi') : e.pseudo;
}

/** Une marche du podium */
function Marche({ e, place }: { e: EntreeClassement; place: number }) {
  const { theme } = useYoroiTheme();
  const creme = useTeinte('creme');
  const tailles = [56, 48, 46];
  const hauteurs = [48, 34, 22];
  return (
    <View style={{ width: 92, alignItems: 'center', gap: 3 }}>
      {place === 0 ? <Crown size={24} color={ANNEAUX[0]} fill={ANNEAUX[0]} strokeWidth={2} style={{ marginBottom: -4 }} /> : null}
      <Rond e={e} taille={tailles[place]} anneau={ANNEAUX[place]} />
      <Ink size={13} weight={e.moi ? 'black' : 'extraBold'} color={e.moi ? creme.texte : theme.colors.ink} numberOfLines={1} style={{ maxWidth: 92, textAlign: 'center' }}>
        {nomDe(e)}
      </Ink>
      <View style={{ alignSelf: 'stretch', height: hauteurs[place], borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: ANNEAUX[place], alignItems: 'center', justifyContent: 'center' }}>
        <Ink size={place === 0 ? 18 : 15} weight="black" color={ENCRE}>
          {String(e.rang)}
        </Ink>
      </View>
    </View>
  );
}

export function Podium({ entrees }: { entrees: EntreeClassement[] }) {
  const top = entrees.slice(0, 3);
  const ordre = top.length >= 3 ? [1, 0, 2] : [1, 0];
  return (
    <View accessible accessibilityLabel={top.map((e) => traduire('{0}, {1}, {2} {3}', e.rang, nomDe(e), e.seances, seances(e.seances))).join('. ')} style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8, paddingTop: 8 }}>
      {ordre.map((i) => (top[i] ? <Marche key={top[i].id} e={top[i]} place={i} /> : null))}
    </View>
  );
}

/** À deux : le face à face */
export function Duel({ entrees }: { entrees: EntreeClassement[] }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const moi = entrees.find((e) => e.moi) ?? entrees[0];
  const lui = entrees.find((e) => e !== moi) ?? entrees[1];
  const cote = (e: EntreeClassement) => {
    const devant = e.rang === 1 && entrees.filter((x) => x.rang === 1).length === 1;
    return (
      <View style={{ width: 118, alignItems: 'center', gap: 4 }}>
        <View style={{ height: 22, justifyContent: 'flex-end' }}>{devant ? <Crown size={24} color={ANNEAUX[0]} fill={ANNEAUX[0]} strokeWidth={2} /> : null}</View>
        <Rond e={e} taille={70} anneau={devant ? ANNEAUX[0] : ANNEAUX[1]} />
        <Ink size={15} weight="black" numberOfLines={1}>
          {nomDe(e)}
        </Ink>
        <Ink size={34} weight="black" color={e.moi ? c.accent : c.ink} style={{ lineHeight: 38 }}>
          {String(e.seances)}
        </Ink>
        <Ink size={12} weight="bold" color={c.textSecondary}>
          {seances(e.seances)}
        </Ink>
      </View>
    );
  };
  return (
    <View accessible accessibilityLabel={traduire('Duel : toi {0}, {1} {2}', moi.seances, lui.pseudo, lui.seances)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
      {cote(moi)}
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: ENCRE, alignItems: 'center', justifyContent: 'center' }}>
        <Ink size={18} weight="black" color={ANNEAUX[0]}>
          {traduire('VS')}
        </Ink>
      </View>
      {cote(lui)}
    </View>
  );
}

/** Le drapeau à damier de l'arrivée */
function Drapeau() {
  const cases = [];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) cases.push(<View key={`${r}${k}`} style={{ position: 'absolute', left: 4 + k * 5, top: 2 + r * 5, width: 5, height: 5, backgroundColor: (r + k) % 2 === 0 ? ENCRE : '#FFFFFF' }} />);
  return (
    <View style={{ width: 26, height: 36 }} accessible accessibilityLabel={traduire('Arrivée')}>
      <View style={{ position: 'absolute', left: 2, top: 0, width: 2.5, height: 36, borderRadius: 1, backgroundColor: ENCRE }} />
      <View style={{ position: 'absolute', left: 4, top: 2, width: 20, height: 15, borderWidth: 1, borderColor: ENCRE }} />
      {cases}
    </View>
  );
}

/** La ligne d'arrivée en damier */
function LigneDamier({ hauteur }: { hauteur: number }) {
  const n = Math.floor(hauteur / 4);
  const cases = [];
  for (let r = 0; r < n; r++) for (let k = 0; k < 2; k++) cases.push(<View key={`${r}${k}`} style={{ position: 'absolute', left: k * 4, top: r * 4, width: 4, height: 4, backgroundColor: (r + k) % 2 === 0 ? ENCRE : '#FFFFFF' }} />);
  return <View style={{ width: 8, height: n * 4 }}>{cases}</View>;
}

/** « 1er », « 2e »... */
function libelleRang(r: number): string {
  return r === 1 ? traduire('1er') : traduire('{0}e', r);
}

/** Le petit badge du rang, au dessus du coureur */
function BadgeRang({ rang, taille, moi }: { rang: number; taille: number; moi: boolean }) {
  const fond = rang <= 3 ? ANNEAUX[rang - 1] : '#FFFFFF';
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -taille - 5, left: -20, right: -20, alignItems: 'center' }}>
      <View style={{ minWidth: taille * 2.2, paddingHorizontal: 4, height: taille + 5, borderRadius: 999, backgroundColor: fond, borderWidth: moi ? 1.5 : 1, borderColor: moi ? '#C99A3E' : 'rgba(29,32,51,0.25)', alignItems: 'center', justifyContent: 'center' }}>
        <Ink size={taille} weight="black" color={ENCRE} style={{ lineHeight: taille + 2 }}>
          {libelleRang(rang)}
        </Ink>
      </View>
    </View>
  );
}

const DEBUT_PISTE = 30;
const FIN_PISTE = 48;
const ECART_LOIN = 14;

/**
 * La piste : les amis courent du départ à l'arrivée, chacun dans son couloir (le premier en haut).
 * 7 décembre 2026 (Houari) : chacun roule sur son véhicule, son avatar posé dessus. Un appui sur ton véhicule ouvre
 * « Choisis ton véhicule ».
 * 7 décembre 2026, soir (Houari) :
 *  - la course se fait doucement (DUREE_COURSE_MS), reste 4 s à l'arrivée puis repart, sans fin tant que l'écran
 *    est visible (useFocusEffect, autorisé pour un minuteur) ; immobile si le téléphone réduit les animations ;
 *  - quand on connaît l'heure des séances de tout le monde, l'animation rejoue la période : chacun avance au moment
 *    de ses séances, on voit les vrais dépassements, et la figure du véhicule arrive à chaque dépassement ;
 *    sinon chacun avance régulièrement vers sa place réelle (aucun faux dépassement) et fait sa figure une fois ;
 *  - au dessus de chacun, son rang (ex aequo au même rang) : il suit le classement pendant la course quand on
 *    connaît les heures, sinon il apparaît à l'arrivée ;
 *  - au plus « maxi » coureurs : toi toujours, puis les mieux classés ; loin derrière, un « … » puis toi avec ton
 *    vrai rang. Véhicules, couloirs et badges rapetissent avec le nombre de coureurs (jusqu'à 15).
 */
export function Piste({ donnees, maxi, legende, vehiculesImposes, onVoirTout }: { donnees: DonneesCourse; maxi: number; legende?: string; vehiculesImposes?: Record<string, Vehicule>; onVoirTout?: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const [largeur, setLargeur] = useState(0);
  const [choix, setChoix] = useState(false);
  // la feuille de choix n'est chargée qu'au premier appui (elle tire tout le kit des feuilles)
  const [feuilleChargee, setFeuilleChargee] = useState(false);
  const reduit = useMouvementReduit();
  const { coureurs, loin } = useMemo(() => choisirCoureurs(donnees.entrees, maxi), [donnees.entrees, maxi]);
  const vehiculesServeur = useVehiculesCourse(coureurs, !!vehiculesImposes);
  const vehicules = vehiculesImposes ?? vehiculesServeur;
  const { choisir } = useMonVehicule();
  const n = coureurs.length;
  const geo = geometriePiste(n);
  const y0 = geo.badge + 9 + solPilote(geo.largeur + 6);
  const sol = (e: { moi: boolean }, dy: number) => y0 + dy + (loin && e.moi ? ECART_LOIN : 0);
  const bas = y0 + Math.max(0, n - 1) * geo.pas + (loin ? ECART_LOIN : 0);
  const HAUT = bas + 12;
  const utile = Math.max(0, largeur - DEBUT_PISTE - FIN_PISTE);
  const places = useMemo(() => placerCoureurs(coureurs, largeur, DEBUT_PISTE, FIN_PISTE, geo.pas), [coureurs, largeur, geo.pas]);
  const moiPlace = places.find((p) => p.e.moi);

  // la course dans le temps, seulement si les heures collent aux scores de chacun
  const series = useMemo(() => {
    if (!donnees.temps) return null;
    const res: Record<string, Rampe[]> = {};
    for (const e of coureurs) {
      const t = donnees.temps[e.id];
      if (!t || t.length !== e.seances) return null;
      res[e.id] = rampes(instants(t, donnees.debut, donnees.fin));
    }
    return res;
  }, [donnees.temps, donnees.debut, donnees.fin, coureurs]);
  const plans = useMemo(() => {
    const max = Math.max(1, ...coureurs.map((e) => e.seances));
    const passes = series ? depassements(series) : [];
    const res: Record<string, { trajet: ReturnType<typeof clesSimple>; moments: number[]; v: Vehicule }> = {};
    for (const p of places) {
      const v = vehicules[p.e.id] ?? vehiculeParDefaut(p.e.id);
      const mouvement = series ? series[p.e.id] : p.fraction > 0 ? [{ debut: 0.12, fin: 0.88 }] : [];
      const mesPasses = passes.filter((d) => d.qui === p.e.id).map((d) => d.u);
      res[p.e.id] = { trajet: series ? clesTrajet(series[p.e.id], max) : clesSimple(p.fraction), moments: momentsFigures(p.e.id, v, mesPasses, mouvement), v };
    }
    return res;
  }, [places, series, coureurs, vehicules]);

  // une seule horloge pour tous : de 0 (départ) à 1 (arrivée), pilote natif. 1 = tout le monde à sa place.
  const progres = useRef(new Animated.Value(1)).current;
  const [tour, setTour] = useState(0);
  const anime = reduit === false;
  useFocusEffect(
    useCallback(() => {
      if (!anime) return undefined;
      const lancer = () => {
        progres.setValue(0);
        Animated.timing(progres, { toValue: 1, duration: DUREE_COURSE_MS, easing: Easing.linear, useNativeDriver: true }).start();
        setTour((t) => t + 1);
      };
      lancer();
      const t = setInterval(lancer, INTERVALLE_COURSE_MS);
      return () => {
        clearInterval(t);
        progres.stopAnimation();
        progres.setValue(1);
        setTour(0);
      };
    }, [anime, progres]),
  );

  // les rangs affichés : null = les vrais rangs (à l'arrivée, au repos) ; sinon ceux du moment de la course
  const [rangsVus, setRangsVus] = useState<Record<string, number | null> | null>(null);
  const seriesRef = useRef(series);
  seriesRef.current = series;
  useEffect(() => {
    if (tour <= 0) {
      setRangsVus(null);
      return undefined;
    }
    const sr = seriesRef.current;
    setRangsVus(sr ? rangsAuTemps(sr, 0) : {});
    const minuteurs: ReturnType<typeof setTimeout>[] = [];
    if (sr) for (const u of instantsRangs(sr)) if (u < 1) minuteurs.push(setTimeout(() => setRangsVus(rangsAuTemps(sr, u)), u * DUREE_COURSE_MS));
    minuteurs.push(setTimeout(() => setRangsVus(null), DUREE_COURSE_MS));
    return () => minuteurs.forEach(clearTimeout);
  }, [tour]);
  const rangDe = (e: EntreeClassement): number | null => (rangsVus === null || (loin && e.moi) ? e.rang : rangsVus[e.id] ?? null);

  const route = theme.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(138,101,20,0.13)';
  const description = coureurs.map((e) => `${libelleRang(e.rang)}, ${nomDe(e)} ${e.seances}, ${nomVehicule(plans[e.id]?.v ?? vehicules[e.id] ?? vehiculeParDefaut(e.id))}`).join(', ');

  return (
    <View style={{ gap: 4 }}>
      <View onLayout={(ev) => setLargeur(ev.nativeEvent.layout.width)} style={{ height: HAUT }} accessible={false}>
        <View accessible accessibilityLabel={donnees.periode === 'jour' ? traduire('La piste du jour : {0}', description) : traduire('La piste de la semaine : {0}', description)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ position: 'absolute', left: 6, right: FIN_PISTE - 24, top: y0 - Math.min(14, geo.pas * 0.7), height: bas - y0 + Math.min(14, geo.pas * 0.7) + 7, borderRadius: 10, backgroundColor: route }} />
        <View style={{ position: 'absolute', left: 0, top: y0 - 22, width: 5, height: bas - y0 + 30, borderRadius: 3, backgroundColor: theme.isDark ? '#FFFFFF' : ENCRE }} />
        {places.map((p) => (
          <View key={`l${p.e.id}`} style={{ position: 'absolute', left: 8, right: FIN_PISTE - 22, top: sol(p.e, p.dy) - 1, height: 2, borderRadius: 1, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(29,32,51,0.08)' }} />
        ))}
        {moiPlace && moiPlace.x > 8 ? <View style={{ position: 'absolute', left: 8, width: moiPlace.x - 8, top: sol(moiPlace.e, moiPlace.dy) - 2, height: 4, borderRadius: 2, backgroundColor: c.gold, opacity: 0.8 }} /> : null}
        <View style={{ position: 'absolute', right: FIN_PISTE - 30, top: y0 - 22 }}>
          <LigneDamier hauteur={bas - y0 + 30} />
        </View>
        <View style={{ position: 'absolute', right: 0, top: Math.max(0, y0 - 62) }}>
          <Drapeau />
        </View>
        {loin && moiPlace ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: FIN_PISTE, top: sol(moiPlace.e, moiPlace.dy) - geo.pas - ECART_LOIN + 2, alignItems: 'center' }}>
            <Ink size={13} weight="black" color={c.textSecondary} accessibilityElementsHidden importantForAccessibility="no">
              {'…'}
            </Ink>
          </View>
        ) : null}
        {largeur > 0
          ? places.map((p) => {
              const e = p.e;
              const l = geo.largeur + (e.moi ? 6 : 0);
              const plan = plans[e.id];
              if (!plan) return null;
              const hauteur = MARGE_TETE + (40 * l) / 64;
              const s = solPilote(l);
              const rang = rangDe(e);
              const pilote = <Pilote v={plan.v} avatar={e.avatar} largeur={l} tailleAvatar={geo.avatar + (e.moi ? 4 : 0)} anneau={e.moi ? c.gold : '#FFFFFF'} />;
              return (
                <CoureurAnime
                  key={e.id}
                  progres={progres}
                  trajet={plan.trajet}
                  utile={utile}
                  figure={figureDe(plan.v)}
                  moments={plan.moments}
                  largeur={l}
                  hauteur={hauteur}
                  sol={s}
                  badge={rang ? <BadgeRang rang={rang} taille={geo.badge} moi={e.moi} /> : null}
                  style={{ position: 'absolute', left: DEBUT_PISTE - l / 2, top: sol(e, p.dy) - s }}
                >
                  {e.moi && !vehiculesImposes ? (
                    <Pressable
                      onPress={() => {
                        tapLeger();
                        setFeuilleChargee(true);
                        setChoix(true);
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={traduire('Ton véhicule : {0}. Changer de véhicule', nomVehicule(plan.v))}
                      style={{ minWidth: 44, minHeight: 44 }}
                    >
                      {pilote}
                    </Pressable>
                  ) : (
                    <View pointerEvents="none">{pilote}</View>
                  )}
                </CoureurAnime>
              );
            })
          : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Ink size={11} weight="black" style={{ letterSpacing: 1 }}>
          {traduire('DÉPART')}
        </Ink>
        {legende ? (
          <Ink size={12} weight="extraBold" color={creme.texte} numberOfLines={1} style={{ flexShrink: 1 }}>
            {legende}
          </Ink>
        ) : null}
        <Ink size={11} weight="black" style={{ letterSpacing: 1 }}>
          {traduire('ARRIVÉE')}
        </Ink>
      </View>
      {onVoirTout ? (
        <Pressable onPress={() => { tapLeger(); onVoirTout(); }} accessibilityRole="link" hitSlop={6} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={13.5} weight="extraBold" color={c.accentText}>
            {traduire('Voir tout le classement')}
          </Ink>
        </Pressable>
      ) : null}
      {(() => {
        const moi = coureurs.find((e) => e.moi);
        return moi && feuilleChargee ? <FeuilleVehiculeDifferee visible={choix} onClose={() => setChoix(false)} vehicule={vehicules[moi.id] ?? vehiculeParDefaut(moi.id)} avatar={moi.avatar} onChoisir={choisir} /> : null;
      })()}
    </View>
  );
}

/** La feuille « Choisis ton véhicule », chargée seulement quand on l'ouvre */
function FeuilleVehiculeDifferee(props: React.ComponentProps<typeof import('./FeuilleVehicule').FeuilleVehicule>) {
  const { FeuilleVehicule } = require('./FeuilleVehicule') as typeof import('./FeuilleVehicule');
  return <FeuilleVehicule {...props} />;
}

/** Ce qu'il te faut pour passer devant celui juste devant toi, ou pour garder ta place */
export function objectif(entrees: EntreeClassement[]): { rang: number; titre: 'plus' | 'egalite' | 'mene'; nombre: number; texte: string; legende: string } | null {
  const i = entrees.findIndex((e) => e.moi);
  if (i < 0) return null;
  const moi = entrees[i];
  if (i === 0) {
    const derriere = entrees[1];
    if (!derriere) return { rang: moi.rang, titre: 'mene', nombre: 0, texte: traduire('Personne devant toi. Garde le rythme.'), legende: '' };
    const ecart = moi.seances - derriere.seances;
    return {
      rang: moi.rang,
      titre: ecart === 0 ? 'egalite' : 'mene',
      nombre: ecart,
      texte: ecart === 0 ? traduire('avec {0}. La prochaine séance décide.', derriere.pseudo) : traduirePluriel(ecart, ecart > 1, '{0} est à {1} séance derrière toi. Tiens bon.', '{0} est à {1} séances derrière toi. Tiens bon.', derriere.pseudo, ecart),
      legende: traduire('Toi {0} · {1} {2}', moi.seances, derriere.pseudo, derriere.seances),
    };
  }
  const devant = entrees[i - 1];
  const ecart = devant.seances - moi.seances;
  if (ecart <= 0) {
    return { rang: moi.rang, titre: 'egalite', nombre: 0, texte: traduire('avec {0}. La prochaine séance décide.', devant.pseudo), legende: traduire('Toi {0} · {1} {2}', moi.seances, devant.pseudo, devant.seances) };
  }
  const n = ecart + 1;
  return {
    rang: moi.rang,
    titre: 'plus',
    nombre: n,
    texte: devant.rang === 1 ? traduire('pour prendre la 1re place à {0}', devant.pseudo) : traduire('pour passer {0}e devant {1}', devant.rang, devant.pseudo),
    legende: traduire('Toi {0} · {1} {2}', moi.seances, devant.pseudo, devant.seances),
  };
}

/** La bande crème : ta médaille, ce qu'il te faut, et la piste avec tout le monde */
export function Bande({ donnees, maxi, vehiculesImposes, onVoirTout }: { donnees: DonneesCourse; maxi: number; vehiculesImposes?: Record<string, Vehicule>; onVoirTout?: () => void }) {
  const entrees = donnees.entrees;
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const o = objectif(entrees);
  if (!o) return null;
  const fondMedaille = o.rang <= 3 ? ANNEAUX[o.rang - 1] : '#FFFFFF';
  const place = o.rang === 1 ? traduire('1er') : traduire('{0}e', o.rang);
  return (
    <View style={{ marginHorizontal: -16, backgroundColor: creme.fond, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, gap: 10 }}>
      <View accessible accessibilityLabel={`${place}. ${o.titre === 'plus' ? traduirePluriel(o.nombre, o.nombre > 1, 'Plus qu’{0} séance', 'Plus que {0} séances', o.nombre) : o.titre === 'mene' ? traduire('Tu mènes !') : traduire('À égalité')} ${o.texte}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: fondMedaille, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#1B2A44', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}>
          <Ink size={place.length > 3 ? 14 : 17} weight="black" color={ENCRE}>
            {place}
          </Ink>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          {o.titre === 'plus' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Ink size={18} weight="black">
                {o.nombre > 1 ? traduire('Plus que') : traduire('Plus qu’')}
              </Ink>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, backgroundColor: c.accent, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 }}>
                <Ink size={24} weight="black" color="#FFFFFF" style={{ lineHeight: 28 }}>
                  {String(o.nombre)}
                </Ink>
                <Ink size={16} weight="extraBold" color="#FFFFFF">
                  {seances(o.nombre)}
                </Ink>
              </View>
            </View>
          ) : (
            <Ink size={19} weight="black">
              {o.titre === 'mene' ? traduire('Tu mènes !') : traduire('À égalité')}
            </Ink>
          )}
          <Ink size={13.5} weight="bold" color={creme.texte}>
            {o.texte}
          </Ink>
        </View>
      </View>
      <Piste donnees={donnees} maxi={maxi} legende={o.legende} vehiculesImposes={vehiculesImposes} onVoirTout={onVoirTout} />
    </View>
  );
}

/** La suite du classement, après le podium : ta ligne en crème. Repliée au delà de 3 lignes. */
export function Suite({ entrees }: { entrees: EntreeClassement[] }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const [tout, setTout] = useState(false);
  const reste = entrees.slice(3);
  if (!reste.length) return null;
  let lignes = tout ? reste : reste.slice(0, 3);
  const moi = reste.find((e) => e.moi);
  if (moi && !lignes.includes(moi)) lignes = [...lignes, moi];
  const caches = reste.length - lignes.length;
  return (
    <View style={{ gap: 6 }}>
      {lignes.map((e) => (
        <View key={e.id} accessible accessibilityLabel={traduire('{0}, {1}, {2} {3}', e.rang, nomDe(e), e.seances, seances(e.seances))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderRadius: 16, paddingHorizontal: 12, backgroundColor: e.moi ? creme.fond : c.surface, borderWidth: e.moi ? 2 : 0, borderColor: c.gold }}>
          <Ink size={15} weight="black" color={c.textSecondary} style={{ width: 22 }}>
            {String(e.rang)}
          </Ink>
          <Avatar cle={e.avatar} taille={34} />
          <Ink size={15} weight={e.moi ? 'black' : 'extraBold'} numberOfLines={1} style={{ flex: 1 }}>
            {nomDe(e)}
          </Ink>
          <Ink size={14} weight="black">
            {String(e.seances)}
          </Ink>
        </View>
      ))}
      {caches > 0 ? (
        <Pressable onPress={() => { tapLeger(); setTout(true); }} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={13.5} weight="extraBold" color={c.accentText}>
            {traduirePluriel(caches, caches > 1, 'Voir l’autre', 'Voir les {0} autres', caches)}
          </Ink>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Le choix de la période : « Aujourd'hui » ou « Cette semaine » */
export function ChoixPeriode({ periode, onChange }: { periode: PeriodeCourse; onChange: (p: PeriodeCourse) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const choix: [PeriodeCourse, string][] = [
    ['jour', traduire('Aujourd’hui')],
    ['semaine', traduire('Cette semaine')],
  ];
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderRadius: 999, backgroundColor: c.fillSoft, padding: 3 }}>
      {choix.map(([id, label]) => {
        const on = periode === id;
        return (
          <Pressable
            key={id}
            onPress={() => {
              tapLeger();
              onChange(id);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            hitSlop={4}
            style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.surface : 'transparent' }}
          >
            <Ink size={12.5} weight={on ? 'black' : 'extraBold'} color={on ? c.ink : c.textSecondary} numberOfLines={1}>
              {label}
            </Ink>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Le nombre de coureurs sur la piste : une petite pastille qui déplie 3, 5, 8, 10, 15 */
export function ChoixMaxi({ maxi, onChange, deplie = false }: { maxi: number; onChange: (m: MaxiPiste) => void; deplie?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [ouvertIci, setOuvert] = useState(false);
  const ouvert = deplie || ouvertIci;
  if (!ouvert) {
    return (
      <Pressable
        onPress={() => {
          tapLeger();
          setOuvert(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={traduire('{0} coureurs au plus sur la piste. Changer', maxi)}
        hitSlop={4}
        style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: c.fillSoft, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ink size={12.5} weight="extraBold" color={c.textSecondary} numberOfLines={1}>
          {traduire('{0} sur la piste', maxi)}
        </Ink>
      </Pressable>
    );
  }
  return (
    <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
      {MAXIS_PISTE.map((m) => {
        const on = m === maxi;
        return (
          <Pressable
            key={m}
            onPress={() => {
              tapLeger();
              onChange(m);
              setOuvert(false);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={traduire('{0} coureurs au plus sur la piste', m)}
            hitSlop={4}
            style={{ minWidth: 36, minHeight: 34, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : c.fillSoft }}
          >
            <Ink size={12.5} weight="black" color={on ? '#FFFFFF' : c.ink}>
              {String(m)}
            </Ink>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * La carte de la course, sans rien lire : elle dessine les données qu'on lui donne.
 * Utilisée par la vraie carte (CarteDefi) et par la course de démo du Studio, pour que la démo soit un vrai test.
 */
export function CarteCourse({
  donnees,
  maxi,
  onPeriode,
  onMaxi,
  onOuvrir,
  vehiculesImposes,
}: {
  donnees: DonneesCourse;
  maxi: number;
  onPeriode: (p: PeriodeCourse) => void;
  onMaxi: (m: MaxiPiste) => void;
  onOuvrir?: () => void;
  vehiculesImposes?: Record<string, Vehicule>;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const entrees = donnees.entrees;
  const jour = donnees.periode === 'jour';
  const duel = !donnees.seulMoi && entrees.length === 2;
  const titre = duel ? (jour ? traduire('Duel du jour') : traduire('Duel de la semaine')) : jour ? traduire('Course du jour') : traduire('Course de la semaine');
  const moi = entrees.find((e) => e.moi);
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        onPress={onOuvrir ? () => { tapLeger(); onOuvrir(); } : undefined}
        disabled={!onOuvrir}
        accessibilityRole={onOuvrir ? 'button' : undefined}
        style={{ borderRadius: 24, backgroundColor: c.surface, paddingTop: 14, paddingHorizontal: 16, gap: 8, overflow: 'hidden', shadowColor: '#1B2A44', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Ink size={11.5} weight="black" color={creme.texte} numberOfLines={1} style={{ letterSpacing: 1.4, flexShrink: 1 }}>
            {titre.toLocaleUpperCase()}
          </Ink>
          <CompteARebours periode={donnees.periode} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <ChoixPeriode periode={donnees.periode} onChange={onPeriode} />
          <ChoixMaxi maxi={maxi} onChange={onMaxi} />
        </View>
        {donnees.seulMoi ? (
          <View style={{ marginHorizontal: -16, backgroundColor: creme.fond, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, gap: 10 }}>
            <Ink size={18} weight="black">
              {traduirePluriel(moi?.seances ?? 0, (moi?.seances ?? 0) > 1, 'Toi : {0} séance aujourd’hui', 'Toi : {0} séances aujourd’hui', moi?.seances ?? 0)}
            </Ink>
            <Ink size={13.5} weight="bold" color={creme.texte}>
              {traduire('Le jour de tes amis arrive bientôt. En attendant, ta course du jour, et « Cette semaine » pour tout le monde.')}
            </Ink>
            <Piste donnees={donnees} maxi={maxi} vehiculesImposes={vehiculesImposes} onVoirTout={onOuvrir} />
          </View>
        ) : (
          <>
            {duel ? <Duel entrees={entrees} /> : <Podium entrees={entrees} />}
            <Bande donnees={donnees} maxi={maxi} vehiculesImposes={vehiculesImposes} onVoirTout={onOuvrir} />
          </>
        )}
      </Pressable>
      {duel || donnees.seulMoi ? null : <Suite entrees={entrees} />}
    </View>
  );
}

/**
 * La carte complète du défi entre amis. 7 décembre 2026, soir : la période (« Aujourd'hui » ou « Cette semaine »)
 * et le nombre de coureurs sur la piste se choisissent sur la carte, et sont gardés.
 */
export function CarteDefi({ entrees, onOuvrir }: { entrees: EntreeClassement[]; onOuvrir?: () => void }) {
  const { periode, choisir } = usePeriodeCourse();
  const { maxi, choisir: choisirMaxi } = useMaxiPiste();
  const donnees = useDonneesCourse(periode, entrees);
  return <CarteCourse donnees={donnees} maxi={maxi} onPeriode={choisir} onMaxi={choisirMaxi} onOuvrir={onOuvrir} />;
}
