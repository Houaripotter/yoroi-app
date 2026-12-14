/**
 * La carte du jour, en haut de l'onglet Séances (28 octobre 2026, maquette A « Aujourd'hui d'abord », validée par
 * Houari). Trois cas, dans cet ordre :
 *  1. un programme en cours (le Coach) : la séance du jour (ou la suivante), où tu en es, les trois premiers exercices
 *     illustrés, et le grand bouton « Commencer la séance ». Emprunt à la maquette C : la ligne « la charge monte »
 *     tirée de la vraie règle de progression (lib/v2/seances/carteDuJour.ts), et ta série de semaines d'affilée ;
 *  2. sinon, un créneau prévu aujourd'hui dans ton planning : il se lance comme depuis le bouton + ;
 *  3. sinon, un appel clair vers le Coach (et toujours les zones et la liste des programmes).
 * Remplace la carte « Ton programme » (ProgrammeCard.tsx, gardée telle quelle, et archivée dans
 * _archive_ancien_design_2026-10-09/seances_A_2026-10-28).
 *
 * 31 octobre 2026 (demandes de Houari) :
 *  - avec un programme, la carte « Ton programme » en tête (nom, contenu, progression de la semaine), puis selon
 *    le jour : la séance à faire (nom, exercices principaux, durée estimée, « Commencer la séance ») ; la carte
 *    « Bravo » si une séance est faite aujourd'hui (résumé, « Partager » vers l'atelier des cartes) ; la carte repos
 *    avec la prochaine séance prévue (EnTeteSeance.tsx). Sans programme, une séance faite aujourd'hui donne aussi
 *    la carte « Bravo ».
 *  - plus de personnage dessiné par défaut : seulement ton personnage (usePersonnageUtilisateur), sinon rien, et
 *    le texte reprend toute la largeur. Version d'avant : _archive_ancien_design_2026-10-09/personnage_partout_2026-10-31.
 *
 * 3 novembre 2026 (Houari) : toute la carte s'ouvre d'un appui, vers la même page que son lien du bas (le programme,
 * le planning, la séance faite). Le bouton et les liens gardent leur propre action ; la carte du Coach, sans lien
 * unique, ne change pas.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { aUneVideo } from '@/components/yoroi/v2/programmes/VideoExo';
import { videoExoDe } from '@/lib/v2/programmes/videosExo';
import { DeviceEventEmitter, Image, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { ordreDeLaSeance } from '@/lib/v2/programmes/ordreSeance';
import { chargerEnchainements, type Enchainements } from '@/lib/v2/programmes/enchainements';
import { chargerOrdres, type OrdresGardes } from '@/lib/v2/programmes/ordreGarde';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { ExoDemo } from '@/components/yoroi/v2/seance/ExoDemo';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { Icon } from './Icon';
import { tap } from './ui';
import { CarreSticker, Pastille, useTeinte } from './kitA';
import type { NextSlot } from './NextUp';
import type { Training } from '@/lib/database';
import { getActiveInjuries } from '@/lib/database';
import { COMBAT_SPORTS, getSportName } from '@/lib/sports';
import { avisDuJour, exosEnBaisse } from '@/lib/v2/programmes/formeDuJour';
// 5 décembre 2026 (assistant) : « Pourquoi ? » sur le conseil de la forme du jour
import { pourquoiAvisDuJour, type RaisonCoach } from '@/lib/v2/coach/pourquoiCoach';
import { FeuillePourquoiCoach, LienPourquoi } from '@/components/yoroi/v2/coach/FeuillePourquoiCoach';
import { echauffementDuJour } from '@/lib/v2/programmes/echauffementGeneral';
import type { ItemsForme } from '@/lib/v2/programmes/formeDuJour';
import { lireFormes } from '@/lib/v2/mesures/formeMatin';
import { safeComputeForme } from '@/lib/v2/accueil/forme';
import { scoreRecupFiable } from '@/lib/v2/recuperation';
import { formatDuration } from '@/lib/v2/trainingWeek';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { resumeDuJour, routeDuJour } from '@/lib/v2/programmes/lancer';
import { demoSlug } from '@/lib/v2/programmes/demos';
import { machineArt } from '@/lib/v2/seance/machinesArt';
import type { ExoProgramme } from '@/lib/v2/programmes/types';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { jourPourToi, remplacementsLe } from '@/lib/v2/programmes/perso';
import { regionsDesBlessures, unirRegions } from '@/lib/v2/programmes/blessures';
import type { Region } from '@/lib/v2/programmes/blessures';
import type { Equipement } from '@/lib/v2/programmes/materiel';
import { estProgrammePerso } from '@/lib/v2/programmes/registrePerso';
import { chargerProgrammesPerso } from '@/lib/v2/programmes/monProgramme';
import { messageCoach } from '@/lib/v2/programmes/coach';
import { infosHero, nomDuProgramme, pourquoiDuJour } from '@/lib/v2/programmes/heroJour';
import { PROGRAMME_CHANGED_EVENT, chargerMachines, chargerMateriel, chargerProgrammeActif, estSemaineLegere, joursDuProgramme, planEffectif, prochainJour, semaineDuProgramme, semainesDuProgramme } from '@/lib/v2/programmes/suivi';
import type { ProgrammeActif } from '@/lib/v2/programmes/suivi';
import { routeDuCreneau } from '@/lib/v2/programmes/agenda';
import { saisieDirecte } from '@/lib/v2/nav/direct';
import { localISO } from '@/lib/v2/accueil/hydration';
import { ligneProgression, seancesDuJour, semainesDAffilee } from '@/lib/v2/seances/carteDuJour';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { chargeTexte } from '@/lib/v2/unitePoids';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { traduire, traduirePluriel, LANG, LOCALE } from '@/lib/i18n/tr';

/** Hors français : l'heure « HH:MM » au format de la langue (« 6:30 PM », « 18:30 ») */
const heureLocale = (t: string) => new Date(2026, 0, 1, parseInt(t, 10) || 0, parseInt(t.split(':')[1] ?? '0', 10) || 0).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' });
import { usePersonnageUtilisateur } from '@/components/yoroi/v2/perso/usePersonnageUtilisateur';
import { CarteBravo, CarteProgramme, CarteRepos } from './EnTeteSeance';
import { faitsCetteSemaine } from '@/lib/v2/programmes/suivi';
import { prochainJourPrevu } from '@/lib/v2/programmes/coach';
import { dureeEstimee } from '@/lib/v2/programmes/express';
// 1er novembre 2026, soir : la vraie version du jour, « Push B », quand tes séances alternent
import { avecVersion } from '@/lib/v2/programmes/alternance';
import { LeTempsQueJai } from '@/components/yoroi/v2/coach/LeTempsQueJai';
import type { ImageSourcePropType } from 'react-native';
import { idVideoExo } from '@/lib/v2/programmes/videosExo';
import { vignetteVideo } from '@/lib/v2/programmes/vignettesArt';

const NOMS_JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

/** « demain » ou le nom du jour de la prochaine séance prévue */
function quandProchaine(jours: number[]): string {
  const auj = new Date();
  const d = prochainJourPrevu(jours, auj, false);
  const demain = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + 1, 12);
  if (localISO(d) === localISO(demain)) return traduire('demain');
  return traduire(NOMS_JOURS[(d.getDay() + 6) % 7]);
}

type Contexte = { materiel: Equipement[] | null; machines: string[] | null; regions: Region[] };

/** 29 novembre 2026 : ta forme du jour, pour le conseil du coach (lib/v2/programmes/formeDuJour.ts) */
type FormeJour = { formeMatin: ItemsForme | null; nuitMinutes: number | null; recup: number | null };
const COMBAT_IDS = new Set(COMBAT_SPORTS.map((s) => s.id));

/**
 * Le cadre pastel de la carte (dégradé lilas vers bleu, comme la maquette). onPress : toute la carte s'ouvre (les
 * boutons et liens dedans restent des boutons séparés pour VoiceOver : la carte ne les regroupe pas).
 */
function Cadre({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  const { theme } = useYoroiTheme();
  const sombre = theme.isDark;
  return (
    <Pressable
      onPress={onPress ? () => { tap(); onPress(); } : undefined}
      disabled={!onPress}
      accessible={false}
      style={({ pressed }) => ({ borderRadius: 30, shadowColor: '#23358F', shadowOpacity: sombre ? 0 : 0.1, shadowRadius: 28, shadowOffset: { width: 0, height: 12 }, elevation: 3, opacity: pressed && onPress ? 0.92 : 1 })}
    >
      <LinearGradient
        colors={sombre ? ['#2A2433', '#1E2538'] : ['#EFE6F3', '#E6ECF8']}
        locations={[0, 0.62]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={{ borderRadius: 30, overflow: 'hidden', padding: 16 }}
      >
        {children}
      </LinearGradient>
    </Pressable>
  );
}

/** La série de semaines d'affilée, en pastille blanche en haut à droite */
function Serie({ n }: { n: number }) {
  const { theme } = useYoroiTheme();
  const illus = useIllustrations();
  const p = useTeinte('peche');
  return (
    <View
      accessible
      accessibilityLabel={traduire('{0} semaines d’affilée avec ton objectif tenu', n)}
      style={{ minHeight: 30, borderRadius: 15, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)', paddingLeft: 6, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }}
    >
      {illus.stickers ? <Image source={illus.img('flamme')} style={{ width: 18, height: 18 }} resizeMode="contain" /> : <Icon name="flame" size={16} color={p.texte} strokeWidth={2.4} />}
      <Ink size={12.5} weight="extraBold" color={p.texte}>{traduire('{0} semaines d’affilée', n)}</Ink>
    </View>
  );
}

/** Le titre de la carte, à gauche de l'illustration */
function EnTete({ kicker, titre, sous, serie, art }: { kicker: string; titre: string; sous?: string; serie: number; art: ImageSourcePropType | null }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const lilas = useTeinte('lilas');
  return (
    <>
      {art ? <Image source={art} style={{ position: 'absolute', right: -30, top: 44, width: 150, height: 206 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 6 }}>
        <Ink size={11} weight="extraBold" color={lilas.texte} style={{ letterSpacing: 1.4, flexShrink: 1 }}>{kicker.toLocaleUpperCase()}</Ink>
        {serie >= 2 ? <Serie n={serie} /> : null}
      </View>
      <View style={{ marginTop: 6, marginRight: art ? 104 : 0, gap: 6 }}>
        <Ink size={27} weight="black" tight numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.75} style={{ lineHeight: 30, letterSpacing: -0.6 }} accessibilityRole="header">{titre}</Ink>
        {sous ? <Ink size={13} weight="bold" color={c.textSecondary} style={{ lineHeight: 18 }}>{sous}</Ink> : null}
      </View>
    </>
  );
}

/**
 * L'illustration d'un exercice : son animation quand elle existe (mode createur), sinon le dessin de sa machine
 * (assets/exercices/machines, meme nom exact), sinon le sticker de son materiel ou de son muscle.
 */
function stickerExo(e: ExoProgramme): NomSticker {
  const n = e.nom.toLowerCase();
  if (/kettlebell/.test(n)) return 'kettlebell';
  if (/barre|deadlift|souleve|squat/.test(n)) return 'barre';
  const m = e.muscle.toUpperCase();
  if (m.startsWith('PECTO')) return 'pecs';
  if (m.startsWith('ABDO')) return 'abdos';
  if (m.startsWith('FESS')) return 'fessiers';
  if (/BRAS|BICEPS|TRICEPS/.test(m)) return 'bras';
  if (m.startsWith('DOS')) return 'force';
  return 'musculation';
}

function VisuelExo({ e, teinte }: { e: ExoProgramme; teinte: 'bleu' | 'creme' | 'lilas' }) {
  const t = useTeinte(teinte);
  const { theme } = useYoroiTheme();
  const bord = theme.isDark ? 'rgba(255,255,255,0.12)' : '#FFFFFF';
  // 1er décembre 2026 : la vidéo de l'exercice d'abord
  if (videoExoDe(e.nom) != null) return <VignetteExo nom={e.nom} taille={64} arrondi={18} />;
  if (aUneVideo(e.nom)) return <ExoDemo nom={e.nom} taille={64} arrondi={18} />;
  const art = machineArt(demoSlug(e.nom));
  if (art) {
    return (
      <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: t.fond, borderWidth: 3, borderColor: bord, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Image source={art} style={{ width: 54, height: 54 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      </View>
    );
  }
  return (
    <View style={{ borderRadius: 18, borderWidth: 3, borderColor: bord }}>
      <CarreSticker nom={stickerExo(e)} teinte={teinte} taille={58} rayon={15} />
    </View>
  );
}

/** Les trois premiers exercices, illustres */
function TroisExos({ exos, pied }: { exos: ExoProgramme[]; pied?: React.ReactNode }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const teintes = ['bleu', 'creme', 'lilas'] as const;
  return (
    <View style={{ marginTop: 14, borderRadius: 22, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.72)', paddingTop: 12, paddingBottom: 10, paddingHorizontal: 8, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {exos.map((e, k) => (
          <View key={`${e.nom}${k}`} style={{ flex: 1, alignItems: 'center', gap: 6, minWidth: 0 }}>
            <VisuelExo e={e} teinte={teintes[k % 3]} />
            <Ink size={11.5} weight="bold" color={c.textSecondary} numberOfLines={3} style={{ textAlign: 'center', lineHeight: 15 }}>{sansTiret(traduire(nomFr(e.nom)))}</Ink>
          </View>
        ))}
      </View>
      {pied}
    </View>
  );
}

function Commencer({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <BoutonPrincipal
      label={label}
      onPress={onPress}
      hauteur={60}
      rayon={30}
      tailleTexte={17}
      lignes={1}
      style={{ marginTop: 14 }}
      icone={(col) => (
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="play" size={13} color={col} fill={col} />
        </View>
      )}
    />
  );
}

/** Ligne du bas : un lien à gauche, une précision à droite (elle passe dessous si la place manque) */
function Pied({ lien, onLien, note, lien2, onLien2 }: { lien: string; onLien: () => void; note?: string; lien2?: string; onLien2?: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ marginTop: 6, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, paddingHorizontal: 6 }}>
      <Pressable onPress={() => { tap(); onLien(); }} accessibilityRole="button" hitSlop={6} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Ink size={13.5} weight="extraBold" color={c.accentText}>{lien}</Ink>
      </Pressable>
      {lien2 && onLien2 ? (
        <Pressable onPress={() => { tap(); onLien2(); }} accessibilityRole="button" hitSlop={6} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Ink size={13.5} weight="extraBold" color={c.accentText}>{lien2}</Ink>
        </Pressable>
      ) : note ? (
        <Ink size={12.5} weight="bold" color={c.textSecondary} style={{ flexShrink: 1, paddingVertical: 4 }}>{note}</Ink>
      ) : null}
    </View>
  );
}

export function CarteDuJour({ trainings, weeklyGoal, femme, next, onCoach, disposer }: {
  trainings: Training[];
  weeklyGoal: number;
  femme: boolean;
  /** le prochain créneau du planning (findNextSlot) */
  next: NextSlot | null;
  onCoach?: () => void;
  /**
   * 31 octobre 2026 (grand écran) : la page place elle-même « Ton programme » (null sans programme) et la carte du
   * jour, par exemple côte à côte. Sans disposer, comme avant : le programme au dessus de la carte.
   */
  disposer?: (programme: React.ReactNode | null, carte: React.ReactNode) => React.ReactNode;
}) {
  const poser = (programme: React.ReactNode | null, carte: React.ReactNode) =>
    disposer ? <>{disposer(programme, carte)}</> : programme ? <View style={{ gap: 12 }}>{programme}{carte}</View> : <>{carte}</>;
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const unite = useUnitePoids();
  const menthe = useTeinte('menthe');
  // ton personnage, ou rien (jamais une figure par défaut)
  const perso = usePersonnageUtilisateur();
  const marge = perso ? 104 : 0;
  const [actif, setActif] = useState<ProgrammeActif | null>(null);
  const [pret, setPret] = useState(false);
  const [ctx, setCtx] = useState<Contexte>({ materiel: null, machines: null, regions: [] });
  const [formeJour, setFormeJour] = useState<FormeJour>({ formeMatin: null, nuitMinutes: null, recup: null });
  const [pourquoiForme, setPourquoiForme] = useState<RaisonCoach | null>(null);
  // 14 décembre 2026 : les supersets et l'ordre que tu as gardés, pour montrer les exercices dans l'ordre réel de la séance
  const [rangement, setRangement] = useState<{ blocs: Enchainements; ordres: OrdresGardes }>({ blocs: {}, ordres: {} });

  useEffect(() => {
    let vivant = true;
    const charger = async () => {
      try {
        const a = await chargerProgrammeActif();
        // ton programme construit (« Je construis le mien ») est lu avant d'être cherché, comme dans la séance
        if (a && estProgrammePerso(a.id)) await chargerProgrammesPerso().catch(() => []);
        const [materiel, machines, blessures, blocs, ordres] = await Promise.all([chargerMateriel().catch(() => null), chargerMachines().catch(() => null), getActiveInjuries().catch(() => []), chargerEnchainements().catch((): Enchainements => ({})), chargerOrdres().catch((): OrdresGardes => ({}))]);
        if (!vivant) return;
        setRangement({ blocs, ordres });
        setCtx({ materiel, machines, regions: regionsDesBlessures((blessures ?? []) as { zone_id: string; status?: string }[]) });
        setActif(a);
        // 29 novembre 2026 : ta nuit, ta forme du matin et ta récupération, lues sans bloquer la carte
        void Promise.all([lireFormes().catch(() => []), safeComputeForme().catch(() => null)]).then(([formes, forme]) => {
          if (!vivant) return;
          const f = formes.find((x) => x.date === localISO()) ?? null;
          setFormeJour({
            formeMatin: f ? { sommeil: f.sommeil, fatigue: f.fatigue, courbatures: f.courbatures, stress: f.stress, motivation: f.motivation } : null,
            nuitMinutes: forme?.lastNight?.duration ?? null,
            recup: forme && scoreRecupFiable(forme.score, forme.factors.length) ? forme.score : null,
          });
        });
      } catch {
        if (vivant) setActif(null);
      }
      if (vivant) setPret(true);
    };
    void charger();
    const sub = DeviceEventEmitter.addListener(PROGRAMME_CHANGED_EVENT, () => void charger());
    // une séance finie peut avoir gardé un nouvel ordre ou un superset : seulement eux sont relus
    const subOrdre = DeviceEventEmitter.addListener('YOROI_DATA_CHANGED', () => {
      void Promise.all([chargerEnchainements().catch((): Enchainements => ({})), chargerOrdres().catch((): OrdresGardes => ({}))])
        .then(([blocs, ordres]) => { if (vivant) setRangement({ blocs, ordres }); });
    });
    return () => {
      vivant = false;
      sub.remove();
      subOrdre.remove();
    };
  }, []);

  const aujourdhui = localISO();
  const serie = useMemo(() => semainesDAffilee(trainings, aujourdhui, weeklyGoal), [trainings, aujourdhui, weeklyGoal]);
  const suite = actif ? prochainJour(actif) : null;

  // la séance du jour, comme la page du programme et la séance la préparent : ton matériel, tes douleurs, tes
  // exercices changés, ta fin de séance (lib/v2/programmes/perso.ts)
  const vue = useMemo(() => {
    if (!actif || !suite) return null;
    const p = suite.programme;
    // 28 octobre 2026 : la séance du jour peut venir d'un autre programme (ta semaine libre) : on prend la séance, pas son rang
    const jour = jourPourToi(suite.jour, ctx.materiel, unirRegions(ctx.regions, actif.douleurs), ctx.machines, remplacementsLe(actif.remplacements, actif.changementsDates, localISO()), { fin: actif.fin, materiel: p.materiel, programme: p });
    const semaine = semaineDuProgramme(actif);
    const jours = joursDuProgramme(actif, p);
    const message = messageCoach({ programme: p, actif, jours, prochaineSeance: avecVersion(traduire(jour.titre), jour), femme, fixe: !!planEffectif(actif, p) });
    const hero = infosHero({ programme: p, actif, jour, jours, message, semaine });
    const muscu = jour.exos.length > 0 && !jour.rounds && !jour.cardio;
    const monte = muscu ? ligneProgression(jour.exos, trainings, { legeres: actif.legeres, legere: estSemaineLegere(actif) }) : null;
    const prevus = Math.max(1, jours.length || p.joursParSemaine);
    const faits = faitsCetteSemaine(actif);
    const aujourdhuiIso = localISO();
    const avis = muscu && message.seanceDuJour
      ? avisDuJour({
        aujourdhui: aujourdhuiIso,
        exos: jour.exos,
        ...formeJour,
        seances: trainings,
        clubPrevuAujourdhui: !!next && next.dayOffset === 0 && COMBAT_IDS.has(String(next.slot.sport)),
        combat: COMBAT_IDS,
        // 5 décembre 2026 (assistant) : tes exercices du jour en baisse depuis 2 séances
        exosEnBaisse: exosEnBaisse(jour.exos, trainings),
      })
      : null;
    return { p, jour, jours, semaine, message, hero, muscu, monte, prevus, faits, index: suite.index, avis };
  }, [actif, suite, ctx, femme, trainings, formeJour, next]);
  const faitAujourdhui = useMemo(
    () => seancesDuJour(trainings, aujourdhui, actif?.faits.find((f) => f.date === aujourdhui)?.trainingId),
    [trainings, aujourdhui, actif],
  );
  const partager = (t: Training) => router.push(`/carte?moment=seance&id=${t.id}` as any);
  const voir = (t: Training) => router.push({ pathname: '/workout-detail', params: { id: String(t.id) } } as any);

  if (!pret) return poser(null, <View style={{ height: 0 }} />);

  // 1. le programme en cours : « Ton programme », puis la carte du jour
  if (vue) {
    const { p, jour, jours, semaine, message, hero, muscu, monte, prevus, faits, avis } = vue;
    const totalSem = semainesDuProgramme(actif, p);
    const carteProgramme = (
      <CarteProgramme
        titre={nomDuProgramme(traduire(p.titre))}
        contenu={traduirePluriel(prevus, prevus > 1, '{0} séance par semaine', '{0} séances par semaine', prevus)}
        semaine={totalSem && semaine <= totalSem ? traduire('semaine {0} sur {1}', semaine, totalSem) : traduire('semaine {0}', semaine)}
        faits={faits}
        prevus={prevus}
        onOpen={() => router.push({ pathname: '/programmes/[id]' as any, params: { id: p.id } })}
        onProchaines={() => router.push('/programmes/prochaines' as any)}
      />
    );
    const commencerJour = (version?: 'allegee' | 'courte', temps?: number) => {
      const r = routeDuJour(p, jour, semaine);
      // 29 novembre 2026 : la version conseillée par la forme du jour (lib/v2/programmes/formeDuJour.ts)
      // 5 décembre 2026 (Houari : une seule façon de raccourcir) : la séance courte passe par « Le temps que j'ai »
      // (lib/v2/coach/tempsDispo.ts), plus par l'ancienne express en supersets
      const extra: Record<string, string> = temps ? { temps: String(temps) } : version === 'allegee' ? { allegee: '1' } : version === 'courte' ? { temps: '20' } : {};
      router.push({ pathname: r.pathname as any, params: { ...r.params, ...extra } });
    };
    // b. la séance du jour est faite : bravo
    if (faitAujourdhui && !message.seanceDuJour) {
      return poser(carteProgramme, <CarteBravo jour={faitAujourdhui} ensuite={message.ensuite} onPartager={partager} onVoir={voir} />);
    }
    // c. jour de repos : la prochaine séance prévue
    if (message.etat === 'repos') {
      return poser(carteProgramme, <CarteRepos titre={avecVersion(traduire(jour.titre), jour)} quand={quandProchaine(jours)} texte={message.texte} onFaire={() => commencerJour()} onProgramme={() => router.push({ pathname: '/programmes/[id]' as any, params: { id: p.id } })} />);
    }
    const kicker =
      message.etat === 'rattrape' ? traduire('On rattrape aujourd’hui')
        : message.seanceDuJour ? traduire('Aujourd’hui')
          : message.etat === 'fait' ? traduire('Séance faite, la suivante')
            : traduire('Jour de repos, la suivante');
    // le programme est dans la carte du dessus : ici le jour et la durée estimée
    const minutes = muscu ? dureeEstimee(jour.exos) : p.dureeMin;
    const sous = [vue.index >= 0 ? traduire('jour {0}', vue.index + 1) : '', minutes > 0 ? traduire('environ {0}', formatDuration(minutes)) : ''].filter(Boolean).join(', ');
    const nSeries = jour.exos.reduce((n, e) => n + e.series, 0);
    const commencer = () => commencerJour();
    const note = message.seanceDuJour ? hero.ensuite : message.ensuite;
    const voirProgramme = () => router.push({ pathname: '/programmes/[id]' as any, params: { id: p.id } });
    return poser(
      carteProgramme,
      <Cadre onPress={voirProgramme}>
        <EnTete kicker={kicker} titre={sansTiret(avecVersion(traduire(jour.titre), jour))} sous={sansTiret(sous)} serie={serie} art={perso} />
        <View style={{ marginTop: 10, marginRight: marge, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {muscu ? (
            <>
              <Pastille texte={traduirePluriel(jour.exos.length, jour.exos.length > 1, '{0} exercice', '{0} exercices', jour.exos.length)} fond={c.surface} couleur={c.ink} />
              <Pastille texte={traduirePluriel(nSeries, nSeries > 1, '{0} série', '{0} séries', nSeries)} fond={c.surface} couleur={c.ink} />
              {hero.ajouts.map((a) => <Pastille key={a} texte={a} fond={theme.isDark ? menthe.fond : 'rgba(255,255,255,0.65)'} couleur={menthe.texte} />)}
            </>
          ) : (
            <Pastille texte={resumeDuJour(jour, semaine)} fond={c.surface} couleur={c.ink} />
          )}
        </View>
        {/* 6 décembre 2026 (retour de Lyesse : « Aujourd'hui Legs B, Commencer la séance, et juste en dessous l'analyse du
            coach ») : le bouton tout de suite sous le titre, visible sans défiler même sur un petit iPhone ; puis « le temps
            que j'ai » (une séance courte garde ta série) ; puis le conseil du coach, les exercices et l'échauffement. */}
        <Commencer label={traduire('Commencer la séance')} onPress={commencer} />
        {muscu && message.seanceDuJour ? (
          <LeTempsQueJai exos={jour.exos} onLancer={(m) => commencerJour(undefined, m ?? undefined)} style={{ marginTop: 14 }} />
        ) : null}
        {!message.seanceDuJour && message.texte ? <Ink size={13} weight="bold" color={c.textSecondary} style={{ marginTop: 10 }}>{message.texte}</Ink> : null}
        {avis && avis.niveau !== 'normale' ? (
          <View style={{ marginTop: 12, borderRadius: 22, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.78)', padding: 14, gap: 6 }}>
            <Ink size={14} weight="black" color={c.ink}>{traduire(avis.titre)}</Ink>
            {avis.phrases.map((x) => <Ink key={x} size={13} weight="bold" color={c.textSecondary}>{traduire(x)}</Ink>)}
            <LienPourquoi onPress={() => setPourquoiForme(pourquoiAvisDuJour(avis))} />
            <FeuillePourquoiCoach raison={pourquoiForme} sticker={avis.raisons.includes('nuit') ? 'sommeil' : 'energie'} onClose={() => setPourquoiForme(null)} />
            <Pressable
              onPress={() => { tap(); commencerJour(avis.niveau === 'courte' ? 'courte' : 'allegee'); }}
              accessibilityRole="button"
              hitSlop={6}
              style={({ pressed }) => ({ marginTop: 4, alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
            >
              <Ink size={13.5} weight="extraBold" color={c.accentText}>{avis.niveau === 'courte' ? traduire('Faire la séance courte, 20 min') : traduire('Faire la version allégée')}</Ink>
            </Pressable>
          </View>
        ) : null}
        {muscu ? (
          <TroisExos
            exos={ordreDeLaSeance(jour.exos, { ...rangement, programme: p.id, jour: jour.id }).slice(0, 3)}
            pied={monte ? (
          <View style={{ alignSelf: 'center', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, backgroundColor: menthe.fond, paddingHorizontal: 10, paddingVertical: 6 }}>
            <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M6 15l6-6 6 6" stroke={menthe.texte} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            <Ink size={12.5} weight="extraBold" color={menthe.texte} style={{ flexShrink: 1 }}>
              {traduire('{0} : la charge monte à {1}', sansTiret(traduire(nomFr(monte.nom))), chargeTexte(monte.kg, unite, unite === 'kg' ? 2 : 1))}
            </Ink>
          </View>
                    ) : null}
          />
        ) : (
          <View style={{ marginTop: 14, borderRadius: 22, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.72)', padding: 12 }}>
            <Ink size={13} weight="bold" color={c.textSecondary}>{pourquoiDuJour(jour, semaine)}</Ink>
          </View>
        )}
        {(() => {
          // 30 novembre 2026 (coach) : 5 minutes d'échauffement avant la séance (echauffementGeneral.ts, fradkin2010)
          const ech = muscu ? echauffementDuJour(jour) : null;
          return ech ? (
            <View style={{ marginTop: 12, borderRadius: 22, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.72)', padding: 14, gap: 8 }}>
              <Ink size={14} weight="black" color={c.ink}>{traduire('Échauffement, {0} minutes', ech.minutes)}</Ink>
              {/* 7 décembre 2026 : la vignette Gym visual de chaque mouvement, comme dans la séance */}
              {ech.mouvements.map((m) => {
                const id = m.exo ? idVideoExo(m.exo) : null;
                const v = id ? vignetteVideo(id) : null;
                return (
                  <View key={m.nom} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {v ? (
                      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
                        <Image source={v} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                      </View>
                    ) : null}
                    <View style={{ flex: 1 }}>
                      <Ink size={13.5} weight="extraBold" color={c.ink}>{traduire(m.nom)}</Ink>
                      <Ink size={12} weight="bold" color={c.textSecondary}>{traduire(m.dose)}</Ink>
                    </View>
                  </View>
                );
              })}
              <Ink size={12} color={c.textMuted}>{traduire('Puis tes séries de montée en charge sur le premier exercice.')}</Ink>
            </View>
          ) : null;
        })()}
        <Pied lien={traduire('Voir le programme')} onLien={voirProgramme} note={sansTiret(note) || traduire('Ton coach a tout prévu')} />
      </Cadre>,
    );
  }

  // sans programme, une séance faite aujourd'hui : bravo aussi
  if (faitAujourdhui) {
    return poser(null, <CarteBravo jour={faitAujourdhui} onPartager={partager} onVoir={voir} />);
  }

  // 2. un créneau prévu aujourd'hui dans ton planning
  if (next && next.dayOffset === 0) {
    const s = next.slot;
    const titre = sansTiret(s.label || getSportName(s.sport));
    const sous = [s.time ? traduire('à {0}', LANG === 'fr' ? s.time.slice(0, 5).replace(':', ' h ') : heureLocale(s.time)) : '', s.duration_minutes ? formatDuration(s.duration_minutes) : '', s.club_name].filter(Boolean).join(', ');
    const sousPropre = sansTiret(sous);
    const lancer = () => {
      // même lancement que « Prévu aujourd'hui » dans le bouton + (app/ajouter.tsx)
      const params: Record<string, string> = { slotId: String(s.id), prefillSport: s.sport, date: localISO(), form: '1' };
      if (s.club_id) params.prefillClubId = String(s.club_id);
      if (s.time) params.prefillTime = s.time;
      if (s.duration_minutes) params.prefillDuration = String(s.duration_minutes);
      void routeDuCreneau(s.id).then((r) => {
        if (r) return router.push({ pathname: r.pathname as any, params: { ...params, ...r.params } });
        const d = saisieDirecte(s.sport, params);
        if (d) router.push({ pathname: d.pathname as any, params: d.params });
        else router.push({ pathname: '/seance' as any, params });
      });
    };
    return poser(
      null,
      <Cadre onPress={() => router.push('/planning' as any)}>
        <EnTete kicker={traduire('Aujourd’hui, dans ton planning')} titre={titre} sous={sousPropre} serie={serie} art={perso} />
        <View style={{ height: perso ? 96 : 14 }} />
        <Commencer label={traduire('Commencer la séance')} onPress={lancer} />
        <Pied lien={traduire('Ouvrir le planning')} onLien={() => router.push('/planning' as any)} lien2={traduire('Demander au Coach')} onLien2={() => (onCoach ? onCoach() : router.push('/coach' as any))} />
      </Cadre>,
    );
  }

  // 3. pas de programme : le Coach
  return poser(
    null,
    <Cadre>
      <EnTete kicker={traduire('Ta séance du jour')} titre={traduire('Ton Coach te prépare tes séances')} sous={traduire('4 questions, et YOROI te dit quoi faire chaque jour. Programmes basés sur des études.')} serie={serie} art={perso} />
      <View style={{ height: perso ? 34 : 6 }} />
      <Commencer label={traduire('Demander au Coach')} onPress={() => (onCoach ? onCoach() : router.push('/coach' as any))} />
      <Pied lien={traduire('Je choisis mes zones')} onLien={() => router.push('/programmes/zones' as any)} lien2={traduire('Tous les programmes')} onLien2={() => router.push('/programmes' as any)} />
    </Cadre>,
  );
}
