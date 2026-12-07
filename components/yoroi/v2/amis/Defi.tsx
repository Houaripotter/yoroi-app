/**
 * 6 décembre 2026 (maquettes 9A, 9C, 9D, 9E, validées par Houari) : le défi de la semaine entre amis.
 * Le compte à rebours, le podium (ou le duel à deux), la bande « Plus qu'1 séance » avec la piste où courent
 * tous tes amis, du départ au drapeau d'arrivée, puis la suite du classement. On vise toujours celui juste devant.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Crown, Timer } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { Avatar, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import type { EntreeClassement } from '@/lib/v2/social/classement';
import { dureeTrajet, INTERVALLE_COURSE_MS, placerCoureurs, vehiculeParDefaut } from '@/lib/v2/social/course';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { CoureurAnime } from './CoureurAnime';
import { nomVehicule, Pilote, solPilote } from './Vehicules';
import { useMonVehicule, useVehiculesCourse } from './useVehicules';

export const ANNEAUX = ['#E3C47B', '#C9CEDB', '#D9A27A'];
const ENCRE = '#1D2033';

function seances(n: number): string {
  return traduirePluriel(n, n > 1, 'séance', 'séances');
}

/** Lundi prochain à minuit, heure du téléphone : la fin de la semaine du classement */
export function finDeSemaine(maintenant = new Date()): Date {
  const d = new Date(maintenant);
  d.setHours(0, 0, 0, 0);
  const j = d.getDay();
  d.setDate(d.getDate() + (j === 0 ? 1 : 8 - j));
  return d;
}

/** Jours, heures, minutes, secondes qui restent */
export function decouper(ms: number): { j: number; h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { j: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

/** Le compte à rebours : une petite pastille « 1 j 14:32:08 » qui tourne, seulement quand l'écran est ouvert */
export function CompteARebours() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setMaintenant(Date.now());
      const t = setInterval(() => setMaintenant(Date.now()), 1000);
      return () => clearInterval(t);
    }, []),
  );
  const r = decouper(finDeSemaine(new Date(maintenant)).getTime() - maintenant);
  const d2 = (n: number) => String(n).padStart(2, '0');
  const texte = `${r.j > 0 ? traduire('{0} j', r.j) + ' ' : ''}${d2(r.h)}:${d2(r.m)}:${d2(r.s)}`;
  return (
    <View
      accessible
      accessibilityLabel={traduire('Fin de la semaine dans {0} jours, {1} heures et {2} minutes', r.j, r.h, r.m)}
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

/**
 * La piste : tous les amis courent du départ à l'arrivée, placés selon leurs séances. Le premier est près du
 * drapeau. Quand deux coureurs se touchent, l'un monte et l'autre descend un peu. Toi devant les autres.
 * 7 décembre 2026 (Houari) : chacun roule sur son véhicule (voiture, moto, trottinette...), son avatar posé
 * dessus. Toutes les 5 secondes la course se rejoue depuis le départ, celui qui mène passe la ligne en premier.
 * Le minuteur ne tourne que quand l'écran est visible (useFocusEffect, autorisé pour un minuteur), et jamais
 * si le téléphone demande de réduire les animations. Un appui sur ton véhicule ouvre « Choisis ton véhicule ».
 */
export function Piste({ entrees, legende }: { entrees: EntreeClassement[]; legende?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const [largeur, setLargeur] = useState(0);
  const [tour, setTour] = useState(0);
  const [choix, setChoix] = useState(false);
  // la feuille de choix n'est chargée qu'au premier appui (elle tire tout le kit des feuilles)
  const [feuilleChargee, setFeuilleChargee] = useState(false);
  const reduit = useMouvementReduit();
  const vehicules = useVehiculesCourse(entrees);
  const { choisir } = useMonVehicule();
  const DEBUT = 30;
  const FIN = 48;
  const HAUT = 96;
  const MILIEU = 60;
  const moi = entrees.find((e) => e.moi);
  const places = useMemo(() => placerCoureurs(entrees, largeur, DEBUT, FIN), [entrees, largeur]);
  const xMoi = moi && largeur ? places.find((p) => p.e.moi)?.x ?? 0 : 0;

  // la course repart du départ toutes les 5 secondes, seulement quand l'écran est visible
  const anime = reduit === false;
  useFocusEffect(
    useCallback(() => {
      if (!anime) return undefined;
      setTour((t) => t + 1);
      const t = setInterval(() => setTour((n) => n + 1), INTERVALLE_COURSE_MS);
      return () => clearInterval(t);
    }, [anime]),
  );

  return (
    <View style={{ gap: 4 }}>
      <View onLayout={(ev) => setLargeur(ev.nativeEvent.layout.width)} style={{ height: HAUT }} accessible={false}>
        <View accessible accessibilityLabel={traduire('La piste de la semaine : {0}', entrees.map((e) => `${nomDe(e)} ${e.seances}, ${nomVehicule(vehicules[e.id] ?? vehiculeParDefaut(e.id))}`).join(', '))} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ position: 'absolute', left: 0, top: MILIEU - 20, width: 5, height: 40, borderRadius: 3, backgroundColor: theme.isDark ? '#FFFFFF' : ENCRE }} />
        <View style={{ position: 'absolute', left: 8, right: FIN - 22, top: MILIEU - 5, height: 10, borderRadius: 5, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(138,101,20,0.15)' }} />
        {xMoi > 8 ? <View style={{ position: 'absolute', left: 8, width: xMoi - 8, top: MILIEU - 5, height: 10, borderRadius: 5, backgroundColor: c.gold }} /> : null}
        <View style={{ position: 'absolute', right: FIN - 30, top: MILIEU - 20 }}>
          <LigneDamier hauteur={40} />
        </View>
        <View style={{ position: 'absolute', right: 0, top: MILIEU - 40 }}>
          <Drapeau />
        </View>
        {places.map(({ e, x, dy, fraction }) => {
          const l = e.moi ? 66 : 58;
          const v = vehicules[e.id] ?? vehiculeParDefaut(e.id);
          const pilote = <Pilote v={v} avatar={e.avatar} largeur={l} tailleAvatar={e.moi ? 26 : 22} anneau={e.moi ? c.gold : '#FFFFFF'} />;
          return (
            <CoureurAnime
              key={e.id}
              distance={x - DEBUT}
              duree={dureeTrajet(fraction)}
              tour={tour}
              reduit={!anime}
              style={{ position: 'absolute', left: x - l / 2, top: MILIEU + 5 - solPilote(l) + dy }}
            >
              {e.moi ? (
                <Pressable
                  onPress={() => {
                    tapLeger();
                    setFeuilleChargee(true);
                    setChoix(true);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={traduire('Ton véhicule : {0}. Changer de véhicule', nomVehicule(v))}
                  style={{ minWidth: 44, minHeight: 44 }}
                >
                  {pilote}
                </Pressable>
              ) : (
                <View pointerEvents="none">{pilote}</View>
              )}
            </CoureurAnime>
          );
        })}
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
      {moi && feuilleChargee ? <FeuilleVehiculeDifferee visible={choix} onClose={() => setChoix(false)} vehicule={vehicules[moi.id] ?? vehiculeParDefaut(moi.id)} avatar={moi.avatar} onChoisir={choisir} /> : null}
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
export function Bande({ entrees }: { entrees: EntreeClassement[] }) {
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
      <Piste entrees={entrees} legende={o.legende} />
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

/** La carte complète du défi de la semaine */
export function CarteDefi({ entrees, onOuvrir }: { entrees: EntreeClassement[]; onOuvrir?: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const duel = entrees.length === 2;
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
            {(duel ? traduire('Duel de la semaine') : traduire('Cette semaine')).toLocaleUpperCase()}
          </Ink>
          <CompteARebours />
        </View>
        {duel ? <Duel entrees={entrees} /> : <Podium entrees={entrees} />}
        <Bande entrees={entrees} />
      </Pressable>
      {duel ? null : <Suite entrees={entrees} />}
    </View>
  );
}
