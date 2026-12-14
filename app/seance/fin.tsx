/**
 * Fin de seance, le sport seulement. 24 octobre 2026 (refonte « fin qui donne envie de revenir ») :
 * 1. le moment de la validation : panneau du sport, sceau vert qui se pose, confettis, « Séance bouclée ! »,
 *    le compteur de la semaine (components/yoroi/v2/seance/fin/Hero) ;
 * 2. trois grands chiffres qui montent (duree, series, tonnage, ou distance, rounds) ; les records dans leur carte ;
 * 3. un seul bloc de progression : la semaine, ta serie, ton annee, l'ecart avec la seance precedente
 *    (remplace le topo ecrit, « Ton compteur » et « Par rapport au... » qui repetaient les memes chiffres) ;
 * 4. ton cœur et tes techniques quand ils existent ;
 * 5. « Et maintenant ? » : le prochain jour du programme ou le prochain creneau ;
 * 6. ta note et ton ressenti, en compact. En bas : Partager ma séance, Terminer.
 * 14 décembre 2026 (Houari a validé) : un seul bouton de partage, « Partager ma séance », qui ouvre l'écran Partager
 * de cette séance (cartes, Publier avec « Où publier ? » et la case INRO, Story, ailleurs). Plus de blocs
 * « Publier dans le fil », « Partager dans INRO » ni « Créer ma carte » séparés.
 * (25 octobre 2026) Avant la note : « Enregistrer cette séance » dans Mes séances (EnregistrerSeance).
 * Aucune XP ni sceau ici : la gamification vit dans l'onglet Dojo. Seule exception, le passage
 * de rang, celebre en plein ecran. 2 novembre 2026 : une ligne « Ton coffre t’attend dans le Dojo » quand il attend. Animations coupees si le telephone les reduit.
 * Parametre : id de la seance enregistree.
 * 21 novembre 2026 : la demande de note est la fenetre native d'Apple ou de Google, juste apres « Terminer »,
 * une fois la proposition de rappels passee (regles dans lib/reviewPromptService.ts). Plus de feuille YOROI ici.
 */
import { usePersonnageUtilisateur } from '@/components/yoroi/v2/perso/usePersonnageUtilisateur';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Ornement } from '@/components/yoroi/v2/ornements/Ornement';
import { AppState, BackHandler, DeviceEventEmitter, Pressable, ScrollView, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Celebration } from '@/components/yoroi/v2/dojo/Celebration';
import { getProfile, getTrainingById } from '@/lib/database';
import { logger } from '@/lib/security/logger';
import { playWorkoutCompleteSound } from '@/lib/soundManager';
import { getSportCategory, getSportName } from '@/lib/sports';
import { getPendingCelebration, getSessionReward, markCelebrationSeen } from '@/lib/v2/armure';
import type { ArmureState, Celebration as CelebrationData } from '@/lib/v2/armure';
import { THEME_IMAGES, personnageImage } from '@/lib/v2/dojo/personnages';
import { getEspace } from '@/lib/v2/espace';
import { createSlotFromIdea, loadSessionExtras, slotIdeaText } from '@/lib/v2/seance/extras';
import type { SessionExtras } from '@/lib/v2/seance/extras';
import { fmtMinutes, fmtNum } from '@/lib/v2/seance/format';
import { getSeanceResult } from '@/lib/v2/seance/save';
import { SEANCE_MONTRE_RATTACHEE_EVENT } from '@/lib/v2/seance/lierMontre';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { sportTint } from '@/lib/v2/seance/sportVisuals';
import { accordSouleve, exercisesOf, formatTonnage, setsCount, tonnage } from '@/lib/v2/trainingWeek';
import { cardioFait, libelleCardio } from '@/lib/v2/seances/cardioJour';
import type { ChoixCardio } from '@/lib/v2/seances/cardioJour';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { versUnitePoids } from '@/lib/v2/unitePoids';
import type { SeanceResult } from '@/lib/v2/seance/save';
import { proposerNotificationsApresReussite, propositionEnCours } from '@/lib/v2/notifications/permission';
import { IconePartage } from '@/components/yoroi/v2/bilan/BilanVue';
import { demanderAvisApresSeance } from '@/lib/reviewPromptService';
import { _fenetreCurrent } from '@/components/yoroi/v2/fenetre/api';
import { chargerBilanSeance } from '@/lib/v2/bilan/charger';
import { lireBilanAuto } from '@/lib/v2/bilan/reglage';
import { dateCourte, ordinal } from '@/lib/v2/bilan/texte';
import type { BilanSeance } from '@/lib/v2/bilan/texte';
import { FinHero } from '@/components/yoroi/v2/seance/fin/Hero';
import { TuilesStats } from '@/components/yoroi/v2/seance/fin/TuilesStats';
import type { TuileVue } from '@/components/yoroi/v2/seance/fin/TuilesStats';
import { Progression } from '@/components/yoroi/v2/seance/fin/Progression';
import { RecordsSeance } from '@/components/yoroi/v2/seance/fin/Records';
import { CoachFin } from '@/components/yoroi/v2/seance/fin/CoachFin';
import { DetailsSeance } from '@/components/yoroi/v2/seance/fin/Details';
import { EtMaintenant } from '@/components/yoroi/v2/seance/fin/EtMaintenant';
import { CopieCloud } from '@/components/yoroi/v2/seance/fin/CopieCloud';
import { NoteCompacte } from '@/components/yoroi/v2/seance/fin/NoteCompacte';
import { EnregistrerSeance } from '@/components/yoroi/v2/seance/fin/EnregistrerSeance';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { choisirTuiles, ligneComparaison } from '@/components/yoroi/v2/seance/fin/logique';
import type { CleTuile } from '@/components/yoroi/v2/seance/fin/logique';
import { LANG, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { carteBlanche } from '@/components/yoroi/v2/seance/pastel';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { equivalentPoids, phraseEquivalent } from '@/lib/v2/seance/equivalentPoids';

type Reward = { xp: number; records: string[]; weekHeld: boolean; weekXp: number; state: ArmureState };
type RankParty = { data: CelebrationData; personnage: string };

/** La fenetre native de note arrive un instant apres l'ecran d'arrivee, jamais pendant la transition */
const DELAI_AVIS_NATIF_MS = 1200;

export default function SeanceFin() {
  // 31 octobre 2026 (Houari : « soit le personnage de l'utilisateur, soit rien ») : ton personnage, ou rien
  const persoUtilisateur = usePersonnageUtilisateur();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; maSeance?: string }>();
  // 18 octobre 2026 : charges et tonnage dans l'unite du reglage (kg ou lb), stockage en kilos
  const unite = useUnitePoids();
  const id = Number(params.id);
  // 31 octobre 2026 : le cardio de fin de seance vraiment fait (type, duree reelle), rien s'il a ete passe
  const [cardio, setCardio] = useState<ChoixCardio | null>(null);
  useEffect(() => {
    if (!id) return;
    getTrainingById(id).then((t) => setCardio(cardioFait(exercisesOf(t))), () => setCardio(null));
  }, [id]);
  const [result, setResult] = useState<SeanceResult | null>(null);
  // 11 décembre 2026 : l'entraînement de la montre vient d'être relié à cette séance (lib/v2/seance/lierMontre.ts) :
  // la durée réelle et la distance de la montre remplacent celles du chrono
  useEffect(() => {
    if (!id) return;
    const sub = DeviceEventEmitter.addListener(SEANCE_MONTRE_RATTACHEE_EVENT, (e: { id?: number } | undefined) => {
      if (e?.id !== id) return;
      getTrainingById(id)
        .then((t) => {
          if (!t) return;
          setResult((r) => (r ? { ...r, durationMin: t.duration_minutes ?? r.durationMin, distance: t.distance ?? r.distance } : r));
          setCardio(cardioFait(exercisesOf(t)));
          montrerToast(traduire('Les données de ta montre sont reliées à ta séance'), 'ok');
        })
        .catch(() => undefined);
    });
    return () => sub.remove();
  }, [id]);
  const [reward, setReward] = useState<Reward | null>(null);
  const [extras, setExtras] = useState<SessionExtras | null>(null);
  const [slotDone, setSlotDone] = useState<'idle' | 'busy' | 'done'>('idle');
  const [party, setParty] = useState<RankParty | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [rangVerifie, setRangVerifie] = useState(false);
  // 16 octobre : plus de feuille de carte par-dessus la fin de seance (une seule fenetre) ;
  // la carte se partage avec « Partager ma carte » en bas, les rappels et l'avis suivent comme avant
  const carteFinie = true;
  // le bilan de la seance (compteurs, comparaison, cœur, techniques), sauf si le bilan est coupe dans les reglages
  const [bilan, setBilan] = useState<BilanSeance | null>(null);
  const suiteLancee = useRef(false);
  // vrai quand la proposition de rappels a ete montree pour cette seance (l'avis attend alors la suivante)
  const suite = useRef<Promise<boolean> | null>(null);
  // une seule demande de note par ecran de fin, meme si « Terminer » et le retour sont touches tous les deux
  const avisLance = useRef(false);
  // 24 octobre : le moment de la validation, sans animation si le telephone les reduit
  const reduit = useMouvementReduit();
  const anime = reduit === false;
  const [femme, setFemme] = useState(false);

  useEffect(() => {
    (async () => {
      let r: SeanceResult | null = null;
      try {
        r = await getSeanceResult(id);
        if (!r && id) {
          const t = await getTrainingById(id);
          if (t) {
            r = {
              id,
              sport: t.sport,
              title: getSportName(t.sport),
              durationMin: t.duration_minutes ?? 0,
              // regle unique des series et du tonnage (lib/v2/trainingWeek)
              sets: setsCount(t),
              tonnage: tonnage(t),
              rounds: t.rounds ?? (Array.isArray(t.combat_rounds) ? t.combat_rounds.length : 0),
              distance: t.distance ?? 0,
              records: [],
              before: null,
              after: null,
            };
          }
        }
        setResult(r);
      } catch (err) {
        logger.error('Lecture de la seance terminee impossible', err);
      }
      try {
        // le moteur d'armure tourne en coulisse : on ne lit ici que la semaine et les records
        if (id) setReward(await getSessionReward(id));
      } catch (err) {
        logger.warn('Bilan de la semaine indisponible', err);
      }
      if (r) {
        loadSessionExtras(r.sport, !!r.fromSlot).then(setExtras).catch(() => {});
      }
      if (id) {
        lireBilanAuto()
          .then((on) => (on ? chargerBilanSeance(id) : null))
          .then((b) => b && setBilan(b))
          .catch((err) => logger.warn('Bilan de la seance indisponible', err));
      }
      setLoaded(true);
      // Seule celebration hors du Dojo : le passage de rang, en plein ecran
      try {
        const cel = await getPendingCelebration();
        if (cel.rankUp) {
          const espace = await getEspace();
          setParty({ data: cel, personnage: espace.personnage });
        }
      } catch (err) {
        logger.warn('Passage de rang non verifie', err);
      }
      setRangVerifie(true);
    })();
    if (id) {
      playWorkoutCompleteSound().catch(() => {});
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    }
    getProfile()
      .then((p) => setFemme(p?.avatar_gender === 'femme'))
      .catch(() => {});
  }, [id]);

  // Apres la seance, une seule fenetre a la fois et jamais par-dessus la celebration :
  // la proposition de rappels ici ; la fenetre native de note juste apres « Terminer », si les rappels n'ont rien montre.
  const lancerSuite = useCallback(
    (delai: number) => {
      if (suiteLancee.current || !id) return;
      suiteLancee.current = true;
      suite.current = new Promise<boolean>((resoudre) => {
        setTimeout(() => {
          proposerNotificationsApresReussite('seance').then(resoudre, () => resoudre(false));
        }, delai);
      });
    },
    [id],
  );

  // Quelques instants apres l'ecran de fin, ou apres la fermeture de la celebration de rang
  useEffect(() => {
    if (!rangVerifie || party || !carteFinie) return;
    const t = setTimeout(() => lancerSuite(0), 2500);
    return () => clearTimeout(t);
  }, [rangVerifie, party, carteFinie, lancerSuite]);

  const close = () => {
    // Terminer avant la fin du delai : la suite arrive juste apres, sur l'ecran d'arrivee
    if (rangVerifie && !party) lancerSuite(600);
    // la fenetre native de note, sur l'ecran d'arrivee, si la regle le permet (jamais par-dessus le passage de rang)
    if (id && result && !avisLance.current) {
      avisLance.current = true;
      const dureeMin = result.durationMin;
      const pendantRang = !!party;
      const rappels = suite.current ?? Promise.resolve(false);
      void rappels.then((montres) => {
        setTimeout(() => {
          if (AppState.currentState !== 'active') return;
          void demanderAvisApresSeance({ autreFenetre: montres || pendantRang || !!_fenetreCurrent() || propositionEnCours(), dureeMin });
        }, DELAI_AVIS_NATIF_MS);
      });
    }
    if (router.canDismiss()) router.dismissAll();
    else router.replace('/(tabs)' as any);
  };

  // 18 octobre 2026 : le retour Android appelle le close du dernier rendu (avant, celui du premier, ou le rang
  // n'etait pas encore verifie : la proposition de rappels ne partait jamais)
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const closeParty = () => {
    setParty(null);
    void markCelebrationSeen({ keepSeals: true }).catch(() => undefined);
  };

  const state = reward?.state ?? result?.after ?? null;
  // 0 : pas d'objectif choisi par l'utilisateur, on montre seulement le nombre de seances
  const goal = state?.goalChosen === false ? 0 : Math.max(1, state?.weeklyGoal ?? 3);
  const sessions = state?.thisWeekSessions ?? 0;
  const reached = goal > 0 && sessions >= goal;
  const weekLine = goal <= 0
    ? traduire('Tu peux te fixer un objectif de séances dans les réglages, si tu veux.')
    : reached
      ? sessions > goal ? traduire("{0} séances cette semaine, plus que ton objectif", sessions) : traduire('Objectif de la semaine atteint')
      : traduire("Encore {0} pour ton objectif de la semaine", goal - sessions);

  // Les grands chiffres : la duree, puis ce qui compte pour ce sport (au plus trois)
  const FORMATS: Record<CleTuile, Omit<TuileVue, 'cle' | 'cible'>> = {
    duree: { label: traduire('durée'), icone: 'clock', format: (v) => fmtMinutes(v) },
    distance: { label: traduire('distance'), icone: 'route', decimales: 2, format: (v) => `${fmtNum(v, 2)} km` },
    rounds: { label: traduire((result?.rounds ?? 0) > 1 ? 'rounds' : 'round'), icone: 'bolt', format: (v) => String(Math.round(v)) },
    series: { label: traduire('séries'), icone: 'check', format: (v) => String(Math.round(v)) },
    tonnage: { label: accordSouleve(result?.tonnage ?? 0, unite), icone: 'flame', format: (v) => formatTonnage(v, unite) },
  };
  const tuiles: TuileVue[] = result ? choisirTuiles(result).map((t) => ({ cle: t.cle, cible: t.cible, ...FORMATS[t.cle] })) : [];

  const isCombat = !!result && String(result.sport).split(',').some((sp) => ['combat_grappling', 'combat_striking'].includes(getSportCategory(sp.trim())));
  const localRecords = result?.records ?? [];
  const otherRecords = localRecords.length === 0 ? (reward?.records?.length ? reward.records : bilan?.records ?? []) : [];
  const records = [
    ...localRecords.map((r) => ({
      cle: `${r.name}-${r.weight}-${r.reps}`,
      titre: r.kind === 'charge' ? traduire('Nouveau record de charge') : traduire('Nouveau record'),
      // 3 novembre 2026 : un record en plaques de la pile se dit en plaques, jamais en kilos (lib/v2/seances/plaquesSerie.ts)
      detail: r.plaques
        ? traduirePluriel(r.reps, r.reps > 1, "{0}, {1} pour {2} répétition", "{0}, {1} pour {2} répétitions", r.name, traduirePluriel(r.plaques, r.plaques > 1, '{0} plaque', '{0} plaques', r.plaques), r.reps)
        : unite === 'lb'
        ? traduirePluriel(r.reps, r.reps > 1, "{0}, {1} livres pour {2} répétition", "{0}, {1} livres pour {2} répétitions", r.name, fmtNum(versUnitePoids(r.weight, unite), 1), r.reps)
        : traduirePluriel(r.reps, r.reps > 1, "{0}, {1} kilos pour {2} répétition", "{0}, {1} kilos pour {2} répétitions", r.name, fmtNum(versUnitePoids(r.weight, unite), 2), r.reps),
    })),
    ...otherRecords.map((label) => ({ cle: label, titre: label, detail: null })),
  ];

  // La semaine : le bilan d'abord (meme compteur que l'accueil), sinon l'etat de l'armure
  const faitSemaine = bilan?.objectifSemaine?.fait ?? sessions;
  const objectifSemaine = bilan?.objectifSemaine ? bilan.objectifSemaine.total : goal;
  const ligneSemaine = bilan?.objectifSemaine ? traduire(bilan.objectifSemaine.texte) : weekLine;
  // « Ta 9e séance de la semaine » : le rang de cette seance dans la semaine (le chiffre seul hors du français)
  const rangSemaine = parseInt(bilan?.compteurs?.[0]?.value ?? '', 10) || faitSemaine;
  const compteSemaine = rangSemaine > 0 ? traduire("Ta {0} séance de la semaine", LANG === 'fr' ? ordinal(rangSemaine) : String(rangSemaine)) : null;
  const ecarts = ligneComparaison(bilan?.comparaison?.lignes);
  const comparaison = bilan?.comparaison && ecarts ? traduire("Par rapport au {0} : {1}", dateCourte(bilan.comparaison.depuis), ecarts) : null;
  const sportPrincipal = String(result?.sport ?? '').split(',')[0].trim();
  const imageSport = persoUtilisateur;

  const ouvrir = (href: string) => router.push(href as any);

  const createSlot = async () => {
    if (!extras?.slotIdea || slotDone !== 'idle') return;
    setSlotDone('busy');
    try {
      await createSlotFromIdea(extras.slotIdea);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
      setSlotDone('done');
    } catch (err) {
      logger.warn('Creneau non cree', err);
      setSlotDone('idle');
    }
  };

  if (loaded && !result && !reward) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <Stack.Screen options={{ gestureEnabled: true, animation: 'fade' }} />
        <Ornement name="kabuto" size={96} />
        <Ink size={26} weight="black" tight style={{ textAlign: 'center' }}>{traduire("Séance introuvable")}</Ink>
        <Ink size={15} color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire("Cette séance n’existe plus ou n’a pas été enregistrée. Retrouve toutes tes séances dans l’onglet Séances.")}</Ink>
        <BoutonPrincipal onPress={() => router.replace('/(tabs)/seances' as any)} label={traduire("Voir mes séances")} hauteur={60} rayon={22} tailleTexte={17} style={{ alignSelf: 'stretch', marginTop: 10 }} />
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={traduire("Retour à l’accueil")} style={[carteBlanche(c.surface, c.divider), { alignSelf: 'stretch', height: 60, alignItems: 'center', justifyContent: 'center' }]}>
          <Ink size={16} weight="extraBold">{traduire("Retour à l’accueil")}</Ink>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ gestureEnabled: false, animation: 'fade' }} />

      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 136 }} showsVerticalScrollIndicator={false}>
        {/* la seance lue et le reglage des animations connu (quelques millisecondes) : la scene part une seule fois, dans le bon mode */}
        {reduit === null || !loaded ? null : (
          <>
            {/* 1. Le moment de la validation */}
            <FinHero
              titre={result ? result.title : traduire('Ta séance')}
              compteSemaine={compteSemaine}
              image={imageSport}
              teinteSport={sportPrincipal ? sportTint(sportPrincipal) : c.successTint}
              anime={anime}
              pret
            />

            {/* 2. Les grands chiffres, puis les records de la seance */}
            <TuilesStats tuiles={tuiles} anime={anime} pret />
            {cardio ? (
              <Ink size={15} weight="extraBold" color={c.textSecondary} style={{ marginTop: 10, paddingHorizontal: 24, textAlign: 'center' }}>{traduire('Puis {0}', libelleCardio(cardio.type, cardio.minutes))}</Ink>
            ) : null}
            {/* 30 novembre 2026 : le tonnage dit en objets connus, seulement quand on a vraiment soulevé */}
            {(() => {
              const eq = equivalentPoids(result?.tonnage ?? 0);
              return eq ? (
                <Ink size={15} weight="extraBold" color={c.textSecondary} style={{ marginTop: 10, paddingHorizontal: 24, textAlign: 'center' }}>{phraseEquivalent(eq)}</Ink>
              ) : null;
            })()}
            <RecordsSeance lignes={records} anime={anime} />
            {/* 5 décembre 2026 : le mot du coach, ce qui a progressé et la prochaine fois (lib/v2/coach/coachPartout.ts) */}
            {id ? <CoachFin trainingId={id} anime={anime} /> : null}

            {/* 3. Un seul bloc de progression */}
            {state || bilan?.objectifSemaine ? (
              <Progression
                fait={faitSemaine}
                objectif={objectifSemaine}
                ligneSemaine={ligneSemaine}
                serie={bilan?.regularite ?? null}
                annee={bilan?.annee ?? null}
                comparaison={comparaison}
                anime={anime}
              />
            ) : null}

            {/* 2 novembre 2026 : une seule ligne vers le Dojo quand le coffre du jour attend encore (ni XP ni chiffre ici) */}
            {state?.coffre?.etat === 'pret' ? (
              <Pressable
                onPress={() => router.push('/(tabs)/dojo' as any)}
                accessibilityRole="button"
                accessibilityLabel={traduire('Ton coffre t’attend dans le Dojo')}
                style={{ alignSelf: 'center', marginTop: 14, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center' }}
              >
                <Ink size={15} weight="extraBold" color={c.accent} style={{ textAlign: 'center' }}>{traduire('Ton coffre t’attend dans le Dojo')}</Ink>
              </Pressable>
            ) : null}

            {/* 4. Ton cœur et tes techniques, quand ils existent */}
            {bilan ? <DetailsSeance b={bilan} /> : null}

            {/* 5. Une raison de revenir */}
            <EtMaintenant
              femme={femme}
              anime={anime}
              onOuvrir={ouvrir}
              idee={extras?.slotIdea
                ? {
                    texte: slotDone === 'done' ? traduire('Créneau ajouté à ton planning.') : slotIdeaText(extras.slotIdea),
                    action: slotDone === 'busy' ? null : slotDone === 'done' ? traduire('Voir mon planning') : traduire('Ajouter au planning'),
                    onPress: slotDone === 'done' ? () => router.push('/planning' as any) : createSlot,
                  }
                : null}
            />

            {/* 25 octobre 2026 : Mes séances, enregistrer cette seance ou mettre a jour celle d'origine */}
            {result && id ? <EnregistrerSeance trainingId={id} maSeanceId={typeof params.maSeance === 'string' ? params.maSeance : undefined} /> : null}

            {/* 6. Ta note et ton ressenti (lus par le detail, le radar et la montre) */}
            {result && id ? <NoteCompacte trainingId={id} combat={isCombat} /> : null}

            {/* 26 octobre 2026 : ta seance mise a l'abri dans ton cloud, a chaque fin de seance */}
            {result && id ? <CopieCloud /> : null}
          </>
        )}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 12, paddingBottom: insets.bottom + 16, backgroundColor: c.background, flexDirection: 'row', gap: 10 }}>
        {/* 14 décembre 2026 : un seul bouton de partage. L'écran Partager de la séance montre ses cartes,
            puis Publier (amis ou tout YOROI, et INRO), Story ou ailleurs */}
        {id ? (
          <BoutonPrincipal
            onPress={() => router.push(`/partage-seance?id=${id}` as any)}
            label={traduire('Partager ma séance')}
            accessibilityHint={traduire('Choisis ta carte, puis publie la, mets la en story ou envoie la ailleurs.')}
            icone={(couleur) => <IconePartage color={couleur} size={20} />}
            hauteur={58}
            rayon={22}
            tailleTexte={17}
            style={{ flex: 1.45 }}
          />
        ) : null}
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={traduire('Terminer')}
          style={({ pressed }) => [carteBlanche(c.surface, c.divider), { flex: 1, height: 58, borderRadius: 22, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 }]}
        >
          <Ink size={17} weight="extraBold">{traduire('Terminer')}</Ink>
        </Pressable>
      </View>

      {party ? (
        <Celebration
          visible
          rankUp={party.data.rankUp}
          seals={[]}
          recap={false}
          image={personnageImage(party.personnage, party.data.rankUp?.index ?? 0)}
          scene={THEME_IMAGES.nuit}
          onClose={closeParty}
        />
      ) : null}
    </View>
  );
}
