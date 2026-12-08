/**
 * Accueil v2 (vague 36 : simple et concret, environ deux ecrans).
 * De haut en bas : la scene (salutation, rond de profil, lanterne et cloche), les raccourcis du jour
 * (Me peser, Ma seance, Chrono, Eau en un toucher), Ton poids (inchange), puis les blocs reglables dans
 * « Personnaliser l'accueil » : Ta semaine (avec la prochaine et la derniere seance), Ta forme du jour
 * (grille 2 x 2), Ton prochain rendez-vous (seulement s'il y a une competition), Le conseil du jour,
 * Vague 37 : sous l'en-tete, TES OUTILS en gros ronds (Chrono, Objectifs, Carnet, Videos, Records, Combat et
 * competition) a la place de Me peser, Ma seance, Chrono, Eau (la pesee a le bouton +, l'eau se regle depuis sa
 * tuile) ; l'ancien bloc « Tes outils » disparait (doublon) ; en bas, « Ton mois », le calendrier de tes seances.
 * Aucune gamification ici (ni XP ni rang) : elle vit dans le Dojo. Aucun faux exemple grise.
 * Ta photo de profil cerclee, pres de ton prenom dans la scene (SceneHero), est la porte vers Reglages.
 * 15 octobre : plus de bande de nuit sous la scene. La scene descend derriere tes outils et se fond en un degrade
 * court (FonduHorizon) vers le fond de la page ; les pastilles sont posees sur cet horizon, la carte Ton poids suit.
 * 16 octobre soir (Houari : « un truc beau, carré, facile à comprendre ») : sous Ton poids, les blocs deviennent une
 * grille de tuiles regulieres en 2 colonnes, une couleur par domaine (components/yoroi/v2/accueil/Grille.tsx) :
 * ta prochaine seance en grand (avec les suivantes, plus de doublon « À venir »), ta semaine en anneau, ta derniere
 * seance, ta forme du jour, ta competition, le conseil du jour, ton mois en bande de 7 jours. Memes donnees, memes
 * blocs reglables : un bloc cache ou vide et la grille se recompose sans trou.
 * 16 octobre soir : le conseil du jour monte en une ligne entre tes outils et Ton poids ; ton mois redevient un
 * calendrier complet ; la tuile competition dit d'ou elle vient.
 * 16 octobre nuit : sans competition a venir, rien ; le conseil devient une ligne de texte legere (12 points de
 * decalage pour Ton poids, au lieu de 60) ; quatre blocs en plus (Personnaliser l'accueil).
 * 17 octobre : la citation du jour prend un vrai traitement (filets, losange de Takeda en or, police de titre) ;
 * Activite, Coeur au repos, Records et regularite, Ta prochaine pesee et Avant apres sont affiches par defaut,
 * avec un etat vide utile sans donnee (lib/v2/accueil/disposition.ts : migration une seule fois).
 * 17 octobre midi : la citation choisit son style (pinceau par defaut, Personnaliser) et se place au milieu entre tes
 * outils et Ton poids ; Activite et Coeur au repos deviennent un seul rectangle pleine largeur, « Ta santé
 * aujourd'hui » (pas, calories, distance, exercice, FC, FC au repos, SpO2, respiration, sommeil, debout).
 * 19 octobre 2026 (Houari : « on ne voit pas la scene ») : la scene est une fenetre aux coins arrondis, libre en haut
 * et au centre, ton salut en bandeau compact en bas ; tes outils commencent 8 points sous elle (ECART_SOUS_SCENE),
 * sur le fond de la page, et ne la recouvrent plus. Rien ne bouge entre tes outils, la citation et Ton poids : les
 * decorations de saison (lib/v2/saisons/geometrie.ts) restent a leur place, seuls leurs seuils de defilement suivent.
 * 27 octobre 2026 (refonte Pastel, maquette Pastel-Final-Accueil choisie par Houari) : de haut en bas, sur le fond de la
 * page, ta photo, la date et ton salut, la lanterne et la cloche dans des ronds blancs (EnTeteAccueil) ; la scene dans
 * une carte arrondie (SceneHero carte, son decor de saison dedans) ; Ton poids ; tes outils ; Ta semaine (CarteSemaine,
 * elle remplace la demi tuile Ta semaine de la grille) ; puis le reste, comme avant. Tout a 16 points des bords.
 * Avant : _archive_ancien_design_2026-10-09/refonte_phase2_2026-10-27/app/(tabs)/index.tsx.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { INK_TAB_BAR_SPACE } from '@/components/yoroi/v2/InkTabBar';
import { signalerDefilement } from '@/lib/v2/nav/barreDefilement';
import { useWeightData } from '@/lib/v2/useWeightData';
import { useJoursPrevus } from '@/lib/v2/seances/joursPrevus';
import { objectifVise } from '@/lib/v2/espace';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { useSante } from '@/lib/v2/sante/useSante';
import { DEFAULT_GOALS } from '@/lib/v2/sante/data';
import { activiteAvecSeances } from '@/lib/v2/accueil/enPlus';
import { useAccueil } from '@/lib/v2/accueil/useAccueil';
import { localISO } from '@/lib/v2/accueil/hydration';
import { Enter, P, Press } from '@/components/yoroi/v2/accueil/kit';
import { OrganiserAccueil } from '@/components/yoroi/v2/accueil/OrganiserAccueil';
import { cartesDeVoirPlus, useHautAccueil, type CarteHaut } from '@/lib/v2/accueil/hautAccueil';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useVisiteEnCours } from '@/components/yoroi/v2/tour/VisiteGuidee';
import { paperA } from '@/components/yoroi/livePalette';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { SceneHero } from '@/components/yoroi/v2/accueil/Scene';
import { EnTeteAccueil } from '@/components/yoroi/v2/accueil/EnTeteAccueil';
import { CarteSemaine } from '@/components/yoroi/v2/accueil/CarteSemaine';
import { PodiumAmis } from '@/components/yoroi/v2/accueil/PodiumAmis';
import { CarteCompte } from '@/components/yoroi/v2/accueil/CarteCompte';
import { TaJournee } from '@/components/yoroi/v2/accueil/TaJournee';
import { MotivationAccueil } from '@/components/yoroi/v2/accueil/MotivationAccueil';
import { ENTETE_PASTEL, HAUT_VOL_CARTE, hauteurSceneCarte, hautSceneCarte, SCENE_CARTE } from '@/lib/v2/saisons/geometrie';
import { CartePoids } from '@/components/yoroi/v2/accueil/CartePoids';
import { RaccourcisDuJour } from '@/components/yoroi/v2/accueil/Raccourcis';
import {
  GrilleAccueil,
  TuileAvantApres,
  TuileCompetition,
  TuileDerniere,
  TuileSanteJour,
  TuileSanteJourVide,
  TuileAvantApresVide,
  TuileRecordVide,
  TuileSerieVide,
  TuileRecord,
  TuileSerie,
  dernierRecord,
  santeDuJour,
  semainesRecentes,
  semainesTenues,
  usePeseePrevue,
  usePhotosAccueil,
  TuileEau,
  TuileMensurations,
  TuileMensurationsDefile,
  TuileMois,
  TuileProchaine,
  TuileRecup,
  TuileSommeil,
  derniereSeance,
} from '@/components/yoroi/v2/accueil/Grille';
import type { TuileGrille } from '@/lib/v2/accueil/grille';
import { PersonnaliserAccueil } from '@/components/yoroi/v2/accueil/Personnaliser';
import { useDisposition } from '@/lib/v2/accueil/disposition';
import { TITRES_SECTIONS, sectionDuBloc, useProposition } from '@/lib/v2/accueil/proposition';
import { Carrousel, TableauDuJour, TitreSection } from '@/components/yoroi/v2/accueil/Propositions';
import { FeuilleEau } from '@/components/yoroi/v2/accueil/EauFeuille';
import type { BlocAccueil } from '@/lib/v2/accueil/disposition';
import { BackupNotice } from '@/components/yoroi/v2/accueil/BackupNotice';
import { PropositionCoach } from '@/components/yoroi/v2/onboarding/PropositionCoach';
// 8 décembre 2026 (RGPD) : la demande d'accord pour la mesure, une seule fois, après l'onboarding et la visite
import { DemandeMesure } from '@/components/yoroi/v2/accueil/DemandeMesure';
import { CarteSante } from '@/components/yoroi/v2/accueil/CarteSante';
import { CarteImportSante, useCarteImportSante } from '@/components/yoroi/v2/accueil/CarteImportSante';
import { BANDEAU_PROGRESSION, ProgressionBas, ProgressionHaut , ProgressionDansScene } from '@/components/yoroi/v2/accueil/ProgressionScene';
import { CarteRepriseApp, useCarteRepriseApp } from '@/components/yoroi/v2/accueil/CarteRepriseApp';
import { CompleterProfil, useCompleterProfil } from '@/components/yoroi/v2/profil/CompleterProfil';
import { BlocMange } from '@/components/yoroi/v2/accueil/Mange';
import { CarteCorpsAccueil, useCarteCorps } from '@/components/yoroi/v2/accueil/CartesCorps';
import { useMange } from '@/lib/v2/nutrition/useMange';
import { TourAnchor, registerTourScroller } from '@/components/yoroi/v2/tour/TourAnchor';
import { DecorCarte, DecorScene } from '@/components/yoroi/v2/saisons/DecorSaison';
import { useSaison } from '@/lib/v2/saisons/useSaison';
import { traduire } from '@/lib/i18n/tr';
import { useTirerPourActualiser } from '@/lib/v2/actualiser/useTirerPourActualiser';
import { usePageLarge } from '@/lib/v2/nav/useGrandEcran';
import { Bento, LargeurPage, type CaseBento } from '@/components/yoroi/v2/PageLarge';
import { BlocCartes, BlocFormeMatin, BlocMuscles, BlocPoids7, BlocProgramme, BlocRecords, FournisseurProgramme } from '@/components/yoroi/v2/accueil/BlocsGrandEcran';
import { useBlocsGrandEcran } from '@/lib/v2/accueil/blocsGrandEcran';
import type { BlocGrandEcran } from '@/lib/v2/accueil/blocsGrandEcran';

/** 31 octobre 2026 : en grand ecran, la scene fait la moitie de sa largeur, entre 260 et 400 points de haut */
const hauteurSceneGrand = (largeur: number) => Math.round(Math.min(400, Math.max(260, largeur * 0.5)));

/**
 * Grand ecran (31 octobre 2026) : les tuiles de la grille, par paquets d'une carte du tableau de bord. Une tuile
 * pleine fait une carte, deux demi tuiles qui se suivent se partagent une carte (cote a cote, comme sur iPhone).
 */
function paquetsDeTuiles<T>(tuiles: TuileGrille<T>[]): TuileGrille<T>[][] {
  const out: TuileGrille<T>[][] = [];
  let demi: TuileGrille<T>[] = [];
  for (const t of tuiles) {
    if (t.taille === 'demi') {
      demi.push(t);
      if (demi.length === 2) {
        out.push(demi);
        demi = [];
      }
    } else out.push([t]);
  }
  if (demi.length) out.push(demi);
  return out;
}

export default function Accueil() {
  const insets = useSafeAreaInsets();
  // 18 octobre 2026 : decorations de saison (Halloween, Noel) posees sur la scene, reglage dans Personnaliser
  const saison = useSaison();
  const { width: largeurEcran } = useWindowDimensions();
  // vague 35 : l'accueil se redessine quand tu passes en clair, sombre ou auto
  const { theme } = useYoroiTheme();
  const { series, raw: pesees } = useWeightData();
  // 1er novembre 2026 : les blocs en plus du grand ecran, caches dans Tes blocs (jamais sur iPhone)
  const { caches: cachesGrand } = useBlocsGrandEcran();
  const { data, reload: relireAccueil } = useAccueil();
  const sante = useSante();
  const { disposition } = useDisposition();
  // 16 octobre : « Mangé aujourd'hui », null sans repas du jour (rien ne s'affiche alors)
  const mange = useMange(sante.series);
  // 5 décembre 2026 : balance, mesures et photos au bon moment (une seule carte à la fois)
  const carteCorps = useCarteCorps();
  const competitionProche = !!data.competition && data.competition.days <= 42;
  // 18 octobre : « Importe tes données » (aucune pesee ni seance, ou Sante jamais reliee ; jamais en demo)
  const importSante = useCarteImportSante(sante);
  // 4 décembre 2026 : « Tu viens de Hevy ou Strong ? » en haut pour les nouveaux (CarteRepriseApp.tsx)
  const repriseApp = useCarteRepriseApp();
  // 5 décembre 2026 : « Complète ton profil en 30 secondes », ce qui manque au coach (une carte à la fois)
  const completerProfil = useCompleterProfil();
  // vague 44 : la scene suit legerement le defilement, sur le fil d'animation (aucun re-rendu)
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useScrollOffset(scrollRef);
  // 13 novembre 2026 : la barre en verre se replie quand tu descends (lib/v2/nav/barreDefilement.ts)
  useAnimatedReaction(
    () => scrollY.value,
    (y, avant) => {
      if (y !== avant) runOnJS(signalerDefilement)(y);
    },
  );
  // visite guidee : elle fait defiler l'accueil jusqu'a l'element qu'elle montre, puis remonte
  useEffect(
    () =>
      registerTourScroller('accueil', {
        scrollBy: (dy) => (scrollRef.current as any)?.scrollTo?.({ y: Math.max(0, scrollY.value + dy), animated: true }),
        scrollToTop: () => (scrollRef.current as any)?.scrollTo?.({ y: 0, animated: true }),
      }),
    [scrollRef, scrollY],
  );

  // les donnees de la montre se rechargent a chaque retour sur l'accueil
  const reloadSante = sante.reload;
  // 28 octobre 2026 : tirer pour actualiser (Sante, autre telephone, ton accueil)
  const { refreshControl } = useTirerPourActualiser({ relire: () => Promise.all([relireAccueil(), reloadSante()]), sante: true });
  useFocusEffect(
    useCallback(() => {
      reloadSante();
    }, [reloadSante]),
  );

  const { espace, armure } = data;
  // 30 octobre 2026 : en grand ecran (Mac, iPad en grande fenetre), la page centree en 3 colonnes : la scene sur 2,
  // Ton poids sur la troisieme (maquette _propositions/grand_ecran_2026-10-30/accueil.png). Sur iPhone, comme avant.
  // 31 octobre 2026 : tableau de bord des 700 points, la scene sur deux colonnes de la grille (lib/v2/nav/grandEcran.ts)
  const page = usePageLarge();
  const grand = page.grand;
  // 27 octobre 2026 : la scene en carte, a 16 points des bords
  const largeurCarte = grand ? page.caseDe(2) : largeurEcran - 32;
  const hauteurScene = grand ? hauteurSceneGrand(largeurCarte) : hauteurSceneCarte(largeurCarte);
  // 4 décembre 2026 (nouvel accueil) : sur iPhone, une scène plus grande, avec ta progression en bas
  // 5 décembre 2026 (Houari : « la scène est trop grosse ») : plus basse, de 250 à 300
  // 5 décembre 2026 (Houari) : la scène revient à sa taille d'avant le nouvel accueil (hauteurSceneCarte)
  const hauteurSceneAccueil = hauteurSceneCarte(largeurCarte);
  const rankIndex = Math.max(0, Math.min(4, armure?.rank.index ?? 0));
  // 0 tant que l'utilisateur n'a pas choisi son objectif : on montre alors le nombre de seances seul
  const goal = objectifVise(espace);
  // 18 octobre 2026 : le dernier record dans l'unite du reglage (kg ou lb)
  const unitePoids = useUnitePoids();
  // vague 28 : jours prevus de la semaine (planning d'abord, sinon les jours choisis a l'onboarding ou dans les Reglages)
  const plannedDays = useJoursPrevus(espace);

  const blocs = disposition.ordre.filter((b) => !disposition.caches.includes(b));
  const semaineVisible = blocs.includes('semaine');
  const derniere = derniereSeance(data.trainings);

  // 16 octobre nuit : blocs en plus. 17 octobre (Houari : « afficher d'autres choses comme les pas, quoi qu'il arrive ») :
  // tous affiches par defaut ; sans donnee, la tuile reste avec un etat vide utile, jamais un chiffre invente.
  // Tu les decoches en bas de l'accueil (Personnalise ton accueil, Tes blocs)
  const jour = localISO();
  // 17 octobre : un seul bloc Sante (id 'activite'), « Ta santé aujourd'hui »
  const activiteVisible = blocs.includes('activite');
  // Sante reliee (la tuile vide dit alors « rien aujourd'hui ») ; sinon « Connecte Santé pour voir tes pas »
  const santeRelie = sante.source?.mode === 'live';
  // tant que Sante charge, rien (pas d'etat vide qui clignote) ; au plus 4 secondes, puis l'etat vide s'affiche
  const [attenteFinie, setAttenteFinie] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setAttenteFinie(true), 4000);
    return () => clearTimeout(t);
  }, []);
  const santeAttend = sante.loading && !attenteFinie;
  // 17 octobre nuit : l'anneau Exercice compte aussi tes seances du jour dans l'app (et les calories si Sante n'en a pas)
  const santeJour = useMemo(() => (activiteVisible ? activiteAvecSeances(santeDuJour(sante.series, jour), data.trainings, jour) : []), [activiteVisible, sante.series, jour, data.trainings]);
  // anneaux : tes objectifs de l'ecran Sante (sante.goals) et ton objectif de sommeil ; jamais un chiffre invente
  // tant que Sante n'a pas repondu : les valeurs par defaut de l'ecran Sante (500 kcal, 30 min, 12 h), affichees sous chaque anneau
  const objectifsSante = useMemo(() => {
    const g = sante.goals ?? DEFAULT_GOALS;
    return { kcal: g.move, exercice: g.exercise, debout: g.stand, sommeilMin: data.sleep.goal };
  }, [sante.goals, data.sleep.goal]);
  const progresVisible = blocs.includes('progres');
  const record = useMemo(() => (progresVisible ? dernierRecord(data.trainings, jour, unitePoids) : null), [progresVisible, data.trainings, jour, unitePoids]);
  const serie = useMemo(() => (progresVisible ? semainesTenues(data.trainings, goal, jour) : null), [progresVisible, data.trainings, goal, jour]);
  // 17 octobre nuit : tes 8 dernieres semaines pour la rangee de la tuile Regularite
  const recentes = useMemo(() => (progresVisible ? semainesRecentes(data.trainings, goal, jour, 8) : []), [progresVisible, data.trainings, goal, jour]);
  const peseePrevue = usePeseePrevue(series.length ? series[series.length - 1].date : null);
  // 5 décembre 2026 (assistant du coach) : ton dernier poids et ton objectif, pour la phrase du moment (palier proche)
  const dernierPoids = series.length ? series[series.length - 1].value : null;
  const poidsMotivation = useMemo(() => (dernierPoids && data.targetWeight ? { actuel: dernierPoids, objectif: data.targetWeight } : null), [dernierPoids, data.targetWeight]);
  // le bloc « Ta prochaine pesée » decoche dans Personnaliser : la pastille de la carte Ton poids disparait aussi
  const peseeCarte = blocs.includes('pesee') ? peseePrevue : undefined;
  // la pastille de pesee de la carte Ton poids remonte quand aucun decor de saison n'est pose au dessus d'elle :
  // avecDecor suit la meme saison (useSaison) que DecorCarte
  const photos = usePhotosAccueil(blocs.includes('photos'));

  // chaque bloc donne ses tuiles (pleine largeur ou demi) ; la grille les range deux par deux, sans trou
  const tuilesDuBloc = (b: BlocAccueil): TuileGrille<React.ReactNode>[] => tuilesBrutes(b).map((t) => ({ ...t, groupe: b }));
  const tuilesBrutes = (b: BlocAccueil): TuileGrille<React.ReactNode>[] => {
    switch (b) {
      case 'semaine':
        return [
          { cle: 'prochaine', taille: 'pleine', contenu: <TuileProchaine next={data.next} trainings={data.trainings} /> },
          // 27 octobre 2026 : Ta semaine a sa propre carte sous tes outils (CarteSemaine) ; la grille garde la suite
          ...(derniere ? [{ cle: 'derniere', taille: 'demi' as const, contenu: <TuileDerniere last={derniere} /> }] : []),
        ];
      case 'forme':
        return [
          { cle: 'recup', taille: 'demi', contenu: <TuileRecup forme={data.forme} /> },
          { cle: 'sommeil', taille: 'demi', contenu: <TuileSommeil sleep={data.sleep.entries} sleepGoal={data.sleep.goal} /> },
          { cle: 'eau', taille: 'demi', contenu: <TuileEau water={data.hydration.amount} waterGoal={data.hydration.goal} /> },
          // 17 octobre nuit : en proposition C, la carte « Tes mensurations » qui defile (tour de nombril compris)
          { cle: 'mensurations', taille: 'demi', contenu: proposition === 'C' ? <TuileMensurationsDefile /> : <TuileMensurations /> },
        ];
      case 'mange':
        return mange?.aujourdhui ? [{ cle: 'mange', taille: 'pleine', contenu: <BlocMange resume={mange} /> }] : [];
      case 'rendezvous':
        // 16 octobre nuit (Houari : « si y a rien, tu ne l'affiches pas ») : seulement avec une competition a venir ;
        // 5 décembre 2026 : à 6 semaines ou moins, elle est déjà en haut, pas de doublon
        return data.competition && !competitionProche ? [{ cle: 'competition', taille: 'pleine', contenu: <TuileCompetition c={data.competition} /> }] : [];
      case 'conseil':
        // 16 octobre soir : le conseil vit en une ligne sous tes outils (LigneConseil), plus dans la grille
        return [];
      case 'activite':
        // Ta sante aujourd'hui : toutes les mesures du jour dans un rectangle, rien d'invente
        if (santeJour.length) return [{ cle: 'sante-jour', taille: 'pleine', contenu: <TuileSanteJour mesures={santeJour} objectifs={objectifsSante} /> }];
        return santeAttend ? [] : [{ cle: 'sante-jour', taille: 'pleine', contenu: <TuileSanteJourVide relie={santeRelie} /> }];
      case 'progres':
        return [
          { cle: 'record', taille: 'demi', contenu: record ? <TuileRecord record={record} /> : <TuileRecordVide /> },
          { cle: 'serie', taille: 'demi', contenu: serie ? <TuileSerie semaines={serie} goal={goal} recentes={recentes} /> : <TuileSerieVide goal={goal} /> },
        ];
      case 'pesee':
        // 3 novembre 2026 (Houari : « il y a de la place dans la carte poids ») : ta prochaine pesee vit dans la carte
        // Ton poids (pastille a cote de ton poids, peseeCarte) ; plus de carte a part en bas de l'accueil
        return [];
      case 'photos':
        if (!photos.charge) return [];
        return [{ cle: 'photos', taille: 'pleine', contenu: photos.paire ? <TuileAvantApres paire={photos.paire} /> : <TuileAvantApresVide nb={photos.nb} /> }];
      case 'mois':
        return [{ cle: 'mois', taille: 'pleine', contenu: <TuileMois trainings={data.trainings} plannedDays={plannedDays} competitionDate={data.competition?.date ?? null} /> }];
      default:
        return [];
    }
  };

  // 17 octobre nuit : proposition A (grille), B (sections) ou C (tableau du jour), lib/v2/accueil/proposition.ts
  const proposition = useProposition();
  const [eauOuverte, setEauOuverte] = useState(false);
  // 27 octobre 2026 : la page du carrousel de la carte poids (le decor de saison ne va que sur la page 1)
  const [pagePoids, setPagePoids] = useState(0);
  // 4 décembre 2026 (Lyesse puis Houari : « tu ouvres, tu sais quoi faire », « fais un truc simple ») : sur iPhone,
  // en haut seulement ta séance du jour, ton poids et ta semaine ; tout le reste derrière « Voir plus »
  const [voirPlus, setVoirPlus] = useState(false);
  const visite = useVisiteEnCours();
  const toutVoir = voirPlus || visite;
  const { haut: hautAccueil } = useHautAccueil();
  const [organiser, setOrganiser] = useState(false);
  // 5 décembre 2026 : « Mangé aujourd'hui » monte sous ton poids sur iPhone, il ne se répète pas dans Voir plus
  const tuilesSansProchaine = (b: BlocAccueil) => tuilesDuBloc(b).filter((t) => t.cle !== 'prochaine' && t.cle !== 'mange');
  const tuileProchaineHaut = blocs.flatMap(tuilesDuBloc).filter((t) => t.cle === 'prochaine');
  const rendreProposition = () => {
    if (proposition === 'B') {
      const ordre: ('jour' | 'entrainement' | 'corps' | 'mois')[] = [];
      blocs.forEach((b) => {
        const k = sectionDuBloc(b);
        if (!ordre.includes(k)) ordre.push(k);
      });
      return (
        <View style={{ gap: 12 }}>
          {ordre.map((k) => {
            const tuiles = blocs.filter((b) => sectionDuBloc(b) === k).flatMap(tuilesSansProchaine);
            if (!tuiles.length) return null;
            return (
              <View key={k} style={{ gap: 10 }}>
                {k !== 'mois' ? <TitreSection titre={TITRES_SECTIONS[k]} /> : null}
                <GrilleAccueil tuiles={tuiles} />
              </View>
            );
          })}
        </View>
      );
    }
    if (proposition === 'C') {
      const toutes = blocs.flatMap(tuilesSansProchaine);
      const dansTableau = ['recup', 'sommeil', 'eau', 'sante-jour'];
      const entrainement = ['semaine', 'derniere', 'record', 'serie'];
      const corps = ['mensurations'];
      const reste = toutes.filter((t) => ![...dansTableau, ...entrainement, ...corps].includes(t.cle));
      const prochaine = reste.filter((t) => t.cle === 'prochaine');
      const autres = reste.filter((t) => t.cle !== 'prochaine');
      // 6 décembre 2026 : le tableau du jour est déjà plus haut quand il y a des données de Santé (pas de doublon)
      const montrerTableau = (blocs.includes('activite') || blocs.includes('forme')) && !(semaineVisible && santeJour.length && sante.series);
      return (
        <View style={{ gap: 12 }}>
          {montrerTableau ? (
            // 18 octobre 2026 : ancre de la visite guidee (« Ta journee » : anneaux, sommeil, eau)
            <TourAnchor id="accueil.jour">
            <TableauDuJour
              mesures={blocs.includes('activite') ? santeJour : []}
              objectifs={objectifsSante}
              forme={blocs.includes('forme') ? data.forme : null}
              sleep={blocs.includes('forme') ? data.sleep.entries : []}
              sleepGoal={data.sleep.goal}
              water={data.hydration.amount}
              waterGoal={data.hydration.goal}
              onEau={() => setEauOuverte(true)}
              series={blocs.includes('activite') ? sante.series : null}
              trainings={data.trainings}
              eauHistorique={data.hydration.history}
            />
            </TourAnchor>
          ) : null}
          <GrilleAccueil tuiles={prochaine} />
          <Carrousel titre={traduire("Ton entraînement")} items={toutes.filter((t) => entrainement.includes(t.cle))} />
          <Carrousel titre={traduire("Ton corps")} items={toutes.filter((t) => corps.includes(t.cle))} />
          <GrilleAccueil tuiles={autres} />
        </View>
      );
    }
    return <GrilleAccueil tuiles={blocs.flatMap(tuilesSansProchaine)} />;
  };

  const bottomSpace = insets.bottom + INK_TAB_BAR_SPACE;

  // 30 octobre 2026 : le grand ecran. Memes blocs, memes donnees, memes reglages ; seule la mise en page change.
  // 31 octobre 2026 (Houari : « on dirait l'iPhone élargi ») : un tableau de bord de 2, 3 ou 4 colonnes (Bento). La
  // scene sur deux colonnes a cote de Ton poids ; tes outils en gros carres ; Ta semaine et Aujourd'hui a la largeur
  // d'une colonne (les anneaux groupes avec leurs chiffres) ; puis les tuiles, en colonnes equilibrees.
  if (grand) {
    const n = page.colonnes;
    const toutes = blocs.flatMap(tuilesDuBloc);
    const montrerTableau = proposition === 'C' && (blocs.includes('activite') || blocs.includes('forme'));
    // en proposition C, Aujourd'hui reunit sante, recuperation, sommeil et eau : leurs tuiles n'y sont pas en double
    const tuiles = montrerTableau ? toutes.filter((t) => !['recup', 'sommeil', 'eau', 'sante-jour'].includes(t.cle)) : toutes;
    const caseScene: CaseBento = {
      cle: 'scene',
      span: 2,
      contenu: (
        <TourAnchor id="accueil.scene" rayon={SCENE_CARTE.rayon}>
          <SceneHero
            carte
            largeur={largeurCarte}
            hauteur={hauteurScene}
            top={insets.top}
            scene={espace.scene}
            name={data.name}
            personnage={espace.personnage}
            rankIndex={rankIndex}
            photo={espace.identite === 'photo' ? data.photo : null}
            decor={saison ? <DecorScene saison={saison} largeur={largeurCarte} hauteur={hauteurScene} haut={HAUT_VOL_CARTE} scrollY={scrollY} dansCarte /> : null}
          />
        </TourAnchor>
      ),
    };
    const casePoids: CaseBento = {
      cle: 'poids',
      contenu: (
        <Enter i={0}>
          <TourAnchor id="accueil.poids" rayon={28}>
            <CartePoids series={series} targetWeight={data.targetWeight} startWeight={data.startWeight} rankIndex={rankIndex} onPage={setPagePoids} pesee={peseeCarte} avecDecor={!!saison} />
            {saison && series.length && pagePoids === 0 ? <DecorCarte saison={saison} largeur={page.caseDe(1)} scrollY={scrollY} seuil={hautSceneCarte(insets.top) + hauteurScene + 480} /> : null}
          </TourAnchor>
        </Enter>
      ),
    };
    const caseOutils: CaseBento = {
      cle: 'outils',
      span: 2,
      contenu: (
        <Enter i={0}>
          <View style={{ gap: 4 }}>
            <TitreSection titre={traduire('Tes outils')} />
            <TourAnchor id="accueil.outils" rayon={22}>
              <RaccourcisDuJour record={record} largeurGrille={page.caseDe(2)} carres={4} />
            </TourAnchor>
          </View>
        </Enter>
      ),
    };
    const caseSemaine: CaseBento | null = semaineVisible
      ? {
          cle: 'semaine',
          contenu: (
            <Enter i={1}>
              <TourAnchor id="accueil.semaine" rayon={22}>
                <CarteSemaine trainings={data.trainings} goal={goal} series={sante.series} objectifs={objectifsSante} jour={jour} />
              </TourAnchor>
            </Enter>
          ),
        }
      : null;
    const caseTableau: CaseBento | null = montrerTableau
      ? {
          cle: 'tableau',
          contenu: (
            <TourAnchor id="accueil.jour">
              <TableauDuJour
                mesures={blocs.includes('activite') ? santeJour : []}
                objectifs={objectifsSante}
                forme={blocs.includes('forme') ? data.forme : null}
                sleep={blocs.includes('forme') ? data.sleep.entries : []}
                sleepGoal={data.sleep.goal}
                water={data.hydration.amount}
                waterGoal={data.hydration.goal}
                onEau={() => setEauOuverte(true)}
                series={blocs.includes('activite') ? sante.series : null}
                trainings={data.trainings}
                eauHistorique={data.hydration.history}
              />
            </TourAnchor>
          ),
        }
      : null;
    // 1er novembre 2026 (Houari sur MacBook : « sur le côté on peut augmenter des choses ou rajouter des choses ») :
    // sur 3 et 4 colonnes, Ta prochaine seance monte a cote de Ton poids (plus de trou en haut a droite), puis les
    // blocs en plus du grand ecran ; les invitations (Importe tes donnees, copie iCloud) deviennent des bandes fines
    // en bas, avec leur « Plus tard ».
    const large = n >= 3;
    const tuileProchaine = large ? tuiles.find((t) => t.cle === 'prochaine') ?? null : null;
    const casesTuiles: CaseBento[] = paquetsDeTuiles(tuileProchaine ? tuiles.filter((t) => t !== tuileProchaine) : tuiles).map((p) => ({ cle: `t-${p.map((t) => t.cle).join('+')}`, contenu: <GrilleAccueil tuiles={p} /> }));
    const caseProchaine: CaseBento | null = tuileProchaine ? { cle: 'prochaine', contenu: <GrilleAccueil tuiles={[tuileProchaine]} /> } : null;
    const caseSante: CaseBento = { cle: 'sante', contenu: importSante.visible ? <CarteImportSante controle={importSante} onImporte={sante.reload} /> : <CarteSante sante={sante} /> };
    const caseInvitations: CaseBento = {
      cle: 'invitations',
      contenu: (
        <View style={{ gap: 8 }}>
          {repriseApp.visible ? <CarteRepriseApp controle={repriseApp} fine /> : null}
          {importSante.visible ? <CarteImportSante controle={importSante} onImporte={sante.reload} fine /> : <CarteSante sante={sante} />}
          <BackupNotice fine />
        </View>
      ),
    };
    const bloc = (id: BlocGrandEcran, contenu: React.ReactNode): CaseBento | null => (cachesGrand.includes(id) ? null : { cle: `g-${id}`, contenu });
    const blocsGrand: (CaseBento | null)[] = [
      bloc('programme', <BlocProgramme />),
      bloc('muscles', <BlocMuscles trainings={data.trainings} />),
      bloc('records', <BlocRecords trainings={data.trainings} unite={unitePoids} />),
      bloc('forme_matin', <BlocFormeMatin />),
      bloc('poids7', <BlocPoids7 series={series} brutes={pesees} unite={unitePoids} />),
      bloc('cartes', <BlocCartes />),
    ];
    // sur 2 colonnes, Ton poids et Ta semaine se partagent la rangee avant tes outils (jamais de trou a cote de Ton poids)
    const cases: (CaseBento | null)[] = large
      ? [
          caseScene,
          casePoids,
          caseProchaine,
          caseOutils,
          caseSemaine,
          caseTableau,
          ...blocsGrand.slice(0, 3),
          { cle: 'coach', contenu: <PropositionCoach /> },
          ...casesTuiles,
          ...blocsGrand.slice(3),
          caseInvitations,
          { cle: 'personnaliser', contenu: <PersonnaliserAccueil /> },
        ]
      : [
          caseScene,
          casePoids,
          caseSemaine,
          caseSante,
          caseOutils,
          caseTableau,
          { cle: 'sauvegarde', contenu: <BackupNotice /> },
          { cle: 'coach', contenu: <PropositionCoach /> },
          ...blocsGrand,
          ...casesTuiles,
          { cle: 'personnaliser', contenu: <PersonnaliserAccueil /> },
        ];
    return (
      <View style={{ flex: 1, backgroundColor: P.paper }}>
        <LargeurPage actif largeur={page.largeur}>
          <Animated.ScrollView ref={scrollRef} refreshControl={refreshControl} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: insets.top + 28, paddingBottom: insets.bottom + 40, paddingHorizontal: page.marge }} showsVerticalScrollIndicator={false}>
            <View style={{ zIndex: 2 }}>
              <EnTeteAccueil name={data.name} photo={espace.identite === 'photo' ? data.photo : null} personnage={espace.personnage} rankIndex={rankIndex} />
            </View>
            <FournisseurProgramme>
              <Bento largeur={page.largeur} colonnes={n} cases={cases} style={{ marginTop: 20 }} />
            </FournisseurProgramme>
            <FeuilleEau visible={eauOuverte} onClose={() => setEauOuverte(false)} water={data.hydration.amount} waterGoal={data.hydration.goal} />
          </Animated.ScrollView>
        </LargeurPage>
        <DemandeMesure />
      </View>
    );
  }

  // 6 décembre 2026 (Houari : « personnaliser et organiser mon accueil comme je veux ») : les cartes du haut, dans ton ordre
  // (lib/v2/accueil/hautAccueil.ts) ; les autres derrière « Voir plus »
  const cartesAccueil: Record<CarteHaut, React.ReactNode> = {
    journee: (
          <TaJournee series={series} trainings={data.trainings} />
    ),
    podium: (
      <>
          {/* 5 décembre 2026 (maquette 8B) : le mini podium de tes amis, seulement si les classements sont activés */}
          <PodiumAmis />
      </>
    ),
    poids: (
      <>
          {/* Ton poids */}
          <Enter i={0}>
            <TourAnchor id="accueil.poids" rayon={28}>
              <CartePoids series={series} targetWeight={data.targetWeight} startWeight={data.startWeight} rankIndex={rankIndex} onPage={setPagePoids} pesee={peseeCarte} avecDecor={!!saison} />
              {/* 18 octobre 2026 v4 : decor de saison pose par dessus la carte (position absolue, aucun calcul touche) : citrouilles ou sapins entre le chiffre et l'anneau, toiles et araignees ou guirlande */}
              {saison && series.length && pagePoids === 0 ? <DecorCarte saison={saison} largeur={largeurCarte} scrollY={scrollY} seuil={hautSceneCarte(insets.top) + hauteurSceneAccueil + 480} /> : null}
            </TourAnchor>
          </Enter>
          {/* 5 décembre 2026 : ce que tu as mangé aujourd'hui (lu dans Santé), seulement s'il y a des repas */}
          {blocs.includes('mange') && mange?.aujourdhui ? (
            <Enter i={0}>
              <BlocMange resume={mange} />
            </Enter>
          ) : null}
      </>
    ),
    seance: (
      <>
          {/* 4 décembre 2026 : nouvel accueil : ta séance du jour, sous ton poids, avec « Commencer la séance » */}
          {tuileProchaineHaut.length ? (
            <Enter i={0}>
              <GrilleAccueil tuiles={tuileProchaineHaut} />
            </Enter>
          ) : null}
      </>
    ),
    motivation: (
      <>
          {/* 5 décembre 2026 (assistant du coach) : une phrase du moment, tirée de tes vrais chiffres, rien sinon */}
          <MotivationAccueil trainings={data.trainings} goal={goal} poids={poidsMotivation} />
      </>
    ),
    semaine: (
      <>
          {/* 27 octobre 2026 : Ta semaine, les 7 jours en double anneau (exercice et pas) */}
          {/* 6 décembre 2026 (Houari : « le truc comme Forme d'Apple, avec les pas, les calories, et les semaines d'avant en
              glissant, tu me l'as enlevé ») : le tableau du jour revient ici, à la place de la petite carte Ta semaine,
              dès qu'il y a des données de Santé ; sinon la petite carte comme avant */}
          {semaineVisible && santeJour.length && sante.series ? (
            <Enter i={1}>
              <TourAnchor id="accueil.semaine" rayon={22}>
                <TableauDuJour
                  mesures={santeJour}
                  objectifs={objectifsSante}
                  forme={blocs.includes('forme') ? data.forme : null}
                  sleep={blocs.includes('forme') ? data.sleep.entries : []}
                  sleepGoal={data.sleep.goal}
                  water={data.hydration.amount}
                  waterGoal={data.hydration.goal}
                  onEau={() => setEauOuverte(true)}
                  series={sante.series}
                  trainings={data.trainings}
                  eauHistorique={data.hydration.history}
                />
              </TourAnchor>
            </Enter>
          ) : semaineVisible ? (
            <Enter i={1}>
              <TourAnchor id="accueil.semaine" rayon={22}>
                <CarteSemaine trainings={data.trainings} goal={goal} series={sante.series} objectifs={objectifsSante} jour={jour} />
              </TourAnchor>
            </Enter>
          ) : null}
      </>
    ),
    outils: (
      <>
          {/* vague 37 : tes outils, en un toucher. 27 octobre 2026 : sous Ton poids, comme la maquette */}
          <Enter i={0}>
            {/* la rangee defile jusqu'au bord de l'ecran : le cadre va jusqu'au bord, sans les marges de la rangee */}
            <TourAnchor id="accueil.outils" rayon={22} retrait={{ haut: 2, bas: 12, droite: -16 }}>
              <RaccourcisDuJour record={record} />
            </TourAnchor>
          </Enter>
      </>
    ),
  };
  return (
    <View style={{ flex: 1, backgroundColor: P.paper }}>
      <Animated.ScrollView ref={scrollRef} refreshControl={refreshControl} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: insets.top + ENTETE_PASTEL.haut, paddingBottom: bottomSpace + 4 }} showsVerticalScrollIndicator={false}>
        {/* 27 octobre 2026 : ta photo, la date, ton salut, la lanterne et la cloche, sur le fond de la page */}
        <View style={{ paddingHorizontal: 16, zIndex: 2 }}>
          <EnTeteAccueil name={data.name} photo={espace.identite === 'photo' ? data.photo : null} personnage={espace.personnage} rankIndex={rankIndex} />
        </View>

        <View style={{ paddingHorizontal: 16, gap: 12, marginTop: ENTETE_PASTEL.ecart }}>
          {/* 4 décembre 2026 au soir (Houari) : la scène reste en haut de l'accueil */}
          {/* la scene dans une carte arrondie ; les vols de saison restent dans la carte */}
          {/* 28 octobre 2026 : chaque ancre de la visite dit la forme de son element (rayon de la carte) */}
          <TourAnchor id="accueil.scene" rayon={SCENE_CARTE.rayon}>
            <SceneHero
              carte
              largeur={largeurCarte}
              hauteur={hauteurSceneAccueil}
              top={insets.top}
              scene={espace.scene}
              name={data.name}
              personnage={espace.personnage}
              rankIndex={rankIndex}
              photo={espace.identite === 'photo' ? data.photo : null}
              decor={saison ? <DecorScene saison={saison} largeur={largeurCarte} hauteur={hauteurSceneAccueil} haut={HAUT_VOL_CARTE} scrollY={scrollY} dansCarte /> : null}
            />
            {/* 6 décembre 2026 (Houari) : ton rang en rond et ton coffre, dans la scène ; la bande dessous disparaît */}
            <ProgressionDansScene armure={armure} />
          </TourAnchor>

          {/* 6 décembre 2026 (maquette 11D choisie par Houari, après l'avis d'un collègue : « trop d'infos sur l'accueil ») :
              en haut, seulement Ta journée à cocher ; ton poids, ta séance en détail, ta semaine et le reste passent dans
              « Voir plus » */}
          {hautAccueil.map((id) => (
            <React.Fragment key={id}>{cartesAccueil[id]}</React.Fragment>
          ))}


          {/* 6 décembre 2026 : « Crée ton compte », tant que la sauvegarde avec un compte n'est pas allumée */}
          <CarteCompte />

          {repriseApp.visible ? <CarteRepriseApp controle={repriseApp} /> : completerProfil.visible ? <CompleterProfil controle={completerProfil} /> : null}

          {/* 26 octobre 2026 : apres la visite guidee, une seule fois, le coach propose ton programme (Oui ou Plus tard) */}
          <PropositionCoach />

          {toutVoir ? (
            <>
          {cartesDeVoirPlus(hautAccueil).map((id) => (
            <React.Fragment key={id}>{cartesAccueil[id]}</React.Fragment>
          ))}





          {/* 4 décembre 2026 : pour un nouveau, la reprise depuis son ancienne app, sous ta semaine */}
          {/* 5 décembre 2026 : une compétition dans 6 semaines ou moins monte ici, avec ta coupe de poids */}
          {competitionProche ? <TuileCompetition c={data.competition} /> : null}

          {!repriseApp.visible && !completerProfil.visible ? <CarteCorpsAccueil controle={carteCorps} /> : null}

          <BackupNotice />


          {/* 14 octobre 2026 : relier Apple Sante ou Health Connect, au plus 3 relances (lib/v2/sante/demande.ts) */}
          {/* 18 octobre 2026 : sans donnees, la carte « Importe tes données » passe devant (une seule carte Sante a la fois) */}
          {importSante.visible ? <CarteImportSante controle={importSante} onImporte={sante.reload} /> : <CarteSante sante={sante} />}

          {/* les blocs reglables, dans ton ordre (16 octobre) ; 17 octobre nuit : trois mises en page au choix (A, B, C) */}
          <Enter i={1}>{rendreProposition()}</Enter>

          <Enter i={2}>
            <PersonnaliserAccueil />
          </Enter>
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
              <Press onPress={() => setVoirPlus(false)} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 18, justifyContent: 'center' }}>
                <Ink size={14} weight="extraBold" color={theme.colors.accentText}>{traduire('Voir moins')}</Ink>
              </Press>
                <Press onPress={() => setOrganiser(true)} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 18, justifyContent: 'center' }}>
                  <Ink size={14} weight="extraBold" color={theme.colors.accentText}>{traduire('Organiser')}</Ink>
                </Press>
              </View>
            </>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
            <Press onPress={() => setVoirPlus(true)} accessibilityRole="button" style={{ alignSelf: 'stretch', minHeight: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.divider }}>
              <Ink size={15} weight="extraBold" color={theme.colors.accentText}>{traduire('Voir plus')}</Ink>
            </Press>
              </View>
              <Press onPress={() => setOrganiser(true)} accessibilityRole="button" accessibilityLabel={traduire('Organiser ton accueil')} style={{ minHeight: 52, paddingHorizontal: 16, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.divider }}>
                <Ink size={15} weight="extraBold" color={theme.colors.accentText}>{traduire('Organiser')}</Ink>
              </Press>
            </View>
          )}
          <FeuilleEau visible={eauOuverte} onClose={() => setEauOuverte(false)} water={data.hydration.amount} waterGoal={data.hydration.goal} />
          <OrganiserAccueil visible={organiser} onClose={() => setOrganiser(false)} />
        </View>
      </Animated.ScrollView>

      <DemandeMesure />

      {/* 18 octobre 2026 v3 : les chauves souris, le fantome ou la neige ; 27 octobre 2026 : dans la carte de la scene (plus haut) */}

      {/* 27 octobre 2026 : sous la barre d'etat, le fond de la page (le contenu qui defile ne passe pas sous l'heure) */}
      <LinearGradient pointerEvents="none" colors={[P.paper, paperA(0.94), paperA(0)]} locations={[0, 0.7, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 10 }} />

      {/* fondu sous la barre d'onglets : rien de coupe ne depasse */}
      <LinearGradient
        pointerEvents="none"
        colors={[paperA(0), paperA(0.92), P.paper]}
        locations={[0, 0.45, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottomSpace + 10 }}
      />
    </View>
  );
}
