/**
 * Seance de musculation en direct (maquette S2).
 * Chrono, exercices pre-remplis avec la derniere fois, series en un appui, repos automatique, records tamponnes.
 * Parametres : sport, label, slotId (creneau du planning), repeatId (refaire une seance), resume ('1'),
 * editId (modifier une seance), date, time, duration, clubId (saisie apres coup, aussi sous les anciens noms prefill...),
 * maSeance (une seance de « Mes séances », 25 octobre 2026).
 */
import { PRECISION_EXO } from '@/lib/v2/programmes/musclesExos';
import { VideoExo, aUneVideo } from '@/components/yoroi/v2/programmes/VideoExo';
import { FicheExercice, type ExoFiche } from '@/components/yoroi/v2/programmes/FicheExercice';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { seFaitAvec } from '@/lib/v2/seance/materielBiblio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { accordSouleve, formatTonnage, tonnageOfSets } from '@/lib/v2/trainingWeek';
import { Modal, AppState, DeviceEventEmitter, Image, Pressable, ScrollView, TextInput, Vibration, View, useWindowDimensions } from 'react-native';
// 6 décembre 2026 (règle 2 de la vidéo « app premium » : le mouvement) : la série en cours arrive en glissant,
// une série validée se pose en fondu, la liste se resserre en douceur. « Réduire les animations » est respecté.
import Reanimated, { FadeIn, FadeInDown, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { Interrupteur } from '@/components/yoroi/Interrupteur';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType, selectionAsync } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { fontStyle } from '@/components/yoroi/fonts';
import { Ink } from '@/components/yoroi/v2/Ink';
import { ExercisePicker } from '@/components/yoroi/v2/seance/ExercisePicker';
import { Hanko } from '@/components/yoroi/v2/seance/Hanko';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { RestBar } from '@/components/yoroi/v2/seance/RestBar';
import { cibleDefilement } from '@/lib/v2/seances/defilementExo';
import { cibleRetourExo, exerciceEnCoursListe, reposVientDeFinir } from '@/lib/v2/seances/retourExoEnCours';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { SessionDetailsForm, SportRibbon, dayLabel } from '@/components/yoroi/v2/seance/Details';
import { ChoiceRow, Sheet } from '@/components/yoroi/v2/seance/Sheet';
import { Stepper } from '@/components/yoroi/v2/seance/Stepper';
import { AlerteManquantes, TamponValide } from '@/components/yoroi/v2/seance/EtatExercice';
import { etatExo, texteManquantes } from '@/lib/v2/seances/etatExo';
import { getActiveInjuries, getClubs, getProfile, getTrainingById, getTrainings, getWeeklyPlanById } from '@/lib/database';
import type { Exercise } from '@/lib/database';
import { MUSCLES, getSportName } from '@/lib/sports';
import { EtatVide } from '@/components/yoroi/v2/ui/EtatVide';
import { ordreDeLaSeance } from '@/lib/v2/programmes/ordreSeance';
import { chargerOrdres, garderOrdre } from '@/lib/v2/programmes/ordreGarde';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { ficheDe } from '@/lib/v2/programmes/fiches';
import { logger } from '@/lib/security/logger';
import { fmtClock, fmtMinutes, fmtNum, hhmm, isoDay, niceGroup, relativeDay } from '@/lib/v2/seance/format';
import { bestSet, buildExerciseHistory, epley, normName, setLabel } from '@/lib/v2/seance/history';
import type { ExerciseHistory, SetValue } from '@/lib/v2/seance/history';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { kgDepuisSaisie, saisieDepuisKg } from '@/lib/v2/unitePoids';
import { useSauvegardeBrouillon } from '@/lib/v2/seance/useSauvegardeBrouillon';
import { allerAExercice, seriesRestantes, chargerSaisie, clearDraft, effacerSaisie, loadDraft, loadRestPref, mesurerAbandon, noterDebutAjuste, saveRestPref, uid } from '@/lib/v2/seance/model';
import { offrirSaisie } from '@/lib/v2/seance/repriseSaisie';
import type { LiveExercise, LiveSet, MuscuDraft, SessionDetails } from '@/lib/v2/seance/model';
import { detailsFromTraining, loadTrainingForEdit, trainingFromDetails } from '@/lib/v2/seance/edit';
import type { Training } from '@/lib/database';
import { initialDetails, readParams, timeOf, wantsForm } from '@/lib/v2/seance/params';
import { draftAgo, draftRoute, draftTitle } from '@/lib/v2/seance/resume';
import { saveSeance } from '@/lib/v2/seance/save';
import type { SeanceRecord } from '@/lib/v2/seance/save';
import { sportImage } from '@/lib/v2/seance/sportVisuals';
import { useNow } from '@/lib/v2/seance/useNow';
import { rappelReposAutorise, useRappelFinRepos } from '@/lib/v2/seance/rappelRepos';
import { montreSonne } from '@/lib/v2/seance/sonneurRepos';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { blancA } from '@/components/yoroi/livePalette';
import { PlusPastille } from '@/components/yoroi/v2/accueil/kit';
import { carteBlanche, ton, tonDuRang } from '@/components/yoroi/v2/seance/pastel';
import type { TonSeance } from '@/components/yoroi/v2/seance/pastel';
import { intensite, niveauRpe } from '@/lib/v2/intensite';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { programmeParId } from '@/lib/v2/programmes/catalogue';
import { ExoDemo } from '@/components/yoroi/v2/seance/ExoDemo';
import { GuideExo } from '@/components/yoroi/v2/programmes/GuideExo';
import { AideBarre } from '@/components/yoroi/v2/seance/AideBarre';
import { proposer, proposerLegere, proposerLibre, seancesDeLExo } from '@/lib/v2/programmes/progression';
import { seriesEchauffement } from '@/lib/v2/programmes/echauffement';
import { chargerMachines, chargerMateriel, chargerProgrammeActif, estAffutage, estSemaineLegere, marquerJourFait, plusJours } from '@/lib/v2/programmes/suivi';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { recordExoMontre } from '@/lib/v2/montre/recordsMontre';
import { seanceExpress } from '@/lib/v2/programmes/express';
// 5 décembre 2026 (assistant) : « Le temps que j'ai » et « Pourquoi ? » du coach
import { monteeCourte, seanceSelonTemps } from '@/lib/v2/coach/tempsDispo';
import { pourquoiConseilExo, type RaisonCoach } from '@/lib/v2/coach/pourquoiCoach';
import { FeuillePourquoiCoach, LienPourquoi } from '@/components/yoroi/v2/coach/FeuillePourquoiCoach';
import { lireZones, seanceZones, titreZones } from '@/lib/v2/programmes/zones';
import { marquerFaite, maSeanceParId, seriesPrevues } from '@/lib/v2/seance/mesSeances';
import { terminerActiviteSeance, useActiviteSeance } from '@/lib/v2/widgets/activiteSeance';
import type { EtatSeance } from '@/lib/v2/widgets/activiteSeance';
import { appliquerActionsIle, ecouterActionsIle, planIle, prendreActionsHorsEcran, reposDe } from '@/lib/v2/seance/actionsIle';
import { libelleDureeRepos, avecRetenu, chargerReposRetenus, objectifRepos, phraseReps, raisonRepos, repsConseillees, reposAJour, reposConseille, reposRetenuDe, retenirReposExo, titreRepos, REPOS_MAX, REPOS_MIN, type ObjectifRepos, type ReposRetenus } from '@/lib/v2/seances/reposConseille';
import { dureeFixe, useReposDefaut } from '@/lib/v2/seances/reposDefaut';
import { avecFaitsDuProgramme, cadreDe, chargerModePrerempl, chargerOrigines, historiqueSelonMode, retenirOrigine, seancesDuCadre, selonMode, useModePrerempl, type Origines } from '@/lib/v2/seances/preremplissage';
import { Preremplissage, resumePrerempl } from '@/components/yoroi/v2/seance/reglages/Preremplissage';
import { serieEnDuree } from '@/lib/v2/seance/horloge';
import { HORLOGE_DEPART, HorlogeSeance, useFinMinuteur, type EtatHorloge } from '@/components/yoroi/v2/seance/horloge/HorlogeSeance';
import { ReposParDefaut, resumeReposDefaut } from '@/components/yoroi/v2/seance/reglages/ReposParDefaut';
import { coachSeance } from '@/lib/v2/seance/coachSeance';
import type { TextesIle } from '@/lib/v2/seance/actionsIle';
import { LIBELLE_REGION, regionsDesBlessures, unirRegions } from '@/lib/v2/programmes/blessures';
import { estProgrammePerso } from '@/lib/v2/programmes/registrePerso';
import { chargerProgrammesPerso } from '@/lib/v2/programmes/monProgramme';
import { dateDuJour, jourPourToi, remplacementsLe } from '@/lib/v2/programmes/perso';
import { besoinDesPerso, jourDuProgramme } from '@/lib/v2/programmes/semaineLibre';
import { avecVersion } from '@/lib/v2/programmes/alternance';
import { EXPLICATION_PRISE, PRISES, avecPrise, sansPrise } from '@/lib/v2/seance/prise';
import type { Prise } from '@/lib/v2/seance/prise';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { BoutonPrincipal, useReussi } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonMorph, DUREE_MORPH_MS } from '@/components/yoroi/v2/ui/BoutonMorph';
import { DUREE_PASTILLE_MS, PastilleAjout, SeriePrevue } from '@/components/yoroi/v2/seance/SeriePrevue';
import { correctionPossible, corrigerSerie } from '@/lib/v2/seances/correctionSerie';
import { decocherSerie, estCorrection, recocherSerie } from '@/lib/v2/seance/correctionRepos';
import { encoreUnRecord, meilleursPourRecord, recalculerRecords, recordGagneParCorrection, serieDerniereValidee, tamponnerRecords } from '@/lib/v2/seance/recordsSeance';
import { etatExo as etatExoListe, exosAuDessus, exosOublies, exosRestants, rappelRestants, type ExoRestant } from '@/lib/v2/seance/exosOublies';
import { butDeObjectif, LIGNE_RESERVE, phraseBandeau } from '@/lib/v2/seance/butRepetitions';
import { ButsRepetitions } from '@/components/yoroi/v2/seance/ButsRepetitions';
import { avancementSeries } from '@/lib/v2/seance/avancementSeries';
import { PastillesSeries } from '@/components/yoroi/v2/seance/PastillesSeries';
import { SonnerieFinRepos } from '@/components/yoroi/v2/seance/SonnerieFinRepos';
import { BoutonCoachVocal, useCoachVocal } from '@/components/yoroi/v2/seance/CoachVocal';
import { direSuite, peutDire, taire } from '@/lib/v2/coachVocal/lecteur';
import { clipsSerieValidee } from '@/lib/v2/coachVocal/voixHouari';
import { useNiveauCoach } from '@/lib/v2/coachVocal/reglages';
import { a11yReps, badgeObjectif, coacherApresSerie, phraseVerdict, viseeDe } from '@/lib/v2/seance/objectifCoach';
import { BoutonEcranAllume } from '@/components/yoroi/v2/seance/EcranAllume';
import { PeseeSeanceRapide } from '@/components/yoroi/v2/corps/PeseeSeance';
import { completerExercice } from '@/lib/v2/seances/exerciceEnregistre';
import { DUREE_MESSAGE_MS, decisionFinRepos, retirerReposFini } from '@/lib/v2/seances/finRepos';
import { alternativesCardio, annulerFinCardio, estCardioFin, demarrer as demarrerChrono, dureeFinaleSec, ecouleMs, enCours as chronoEnCours, finObjectifMs, nomCardioFin, nouveauChrono, objectifAtteint, pause as pauseChrono, programmerFinCardio, suiteFinCardio } from '@/lib/v2/seances/cardioFin';
import type { ChronoCardio } from '@/lib/v2/seances/cardioFin';
import { avecValeur, chargerChoix, chargerReglagesCardio, choixParDefaut, cleChoix, enregistrerChoix, enregistrerReglagesCardio, infoCardio, nouveauSegment, sansDernierSegment, segmentCourant, typeDepart } from '@/lib/v2/seances/cardioChoix';
import type { ChoixCardio, ReglagesCardio, Valeurs } from '@/lib/v2/seances/cardioChoix';
import { appliquerChoix, exerciceSuivant, preparerCardio } from '@/lib/v2/seances/cardioSeance';
import { liensGardes, retenirHabitudes } from '@/lib/v2/seances/habitudesFin';
import type { SeanceLue } from '@/lib/v2/seances/habitudesFin';
import { chargerZone2 } from '@/lib/v2/seances/zone2';
import type { Zone2 } from '@/lib/v2/seances/zone2';
import { fcMoyenneEntre } from '@/lib/v2/seances/fcCardio';
import { FeuilleChoixCardio } from '@/components/yoroi/v2/seance/cardio/FeuilleChoixCardio';
import { CarteCardio } from '@/components/yoroi/v2/seance/cardio/CarteCardio';
import { BanniereMontre, BoutonMontre, FeuilleChoixMontre, MessageMontre } from '@/components/yoroi/v2/seance/cardio/RecupMontre';
import { FeuilleDebut, PastilleDebut } from '@/components/yoroi/v2/seance/DebutSeance';
import { AVANT_SEANCE_MS, RECUL_MAX_MS, avecDebut, entrainementsPourCardio, idsDejaPris, issueRecherche, kcalDesCardiosMontre, messageAucun, phraseBanniere, remplirCardio, suggestionsDebut } from '@/lib/v2/seance/montreCardio';
import type { EntrainementMontre } from '@/lib/v2/seance/montreCardio';
import { lireEntrainementsMontre, santeLisible, surIphone } from '@/lib/v2/seance/lectureMontre';
// 7 décembre 2026 (Hevy) : son de fin de repos, son de série cochée et record en direct, selon tes réglages
import { jouerApresSerie, jouerFinRepos, jouerRecordDirect } from '@/lib/v2/sons/jouerSeance';
import { changementPoidsReglage, useChangementPoids, useSonsSeance } from '@/lib/v2/sons/reglagesSeance';
// 8 décembre 2026 : le temps pour changer les poids au changement d'exercice
import { ajouterChangementPoids, changementApresSerie, changementEnCours, proposerChangementPoids } from '@/lib/v2/seance/changementPoids';
import { useMaBarre } from '@/lib/v2/seance/maBarre';
import { LigneReglage, MaBarreDisques, ReglagesSons, RetourReglages, resumeBarre, resumeSons } from '@/components/yoroi/v2/seance/reglages/ReglagesSeanceSons';
import { encouragement, etatSerie, nouvelleSerie, remettreSerie, reporterSerie, sansSerie, seriesAFaire } from '@/lib/v2/seances/seriesSaisie';
import { chargerMinuteurRepos, enregistrerMinuteurRepos, MINUTEUR_REPOS_EVENT, reposApresSerie } from '@/lib/v2/seances/minuteurRepos';
import { objectifExo, seriesVisees, texteReps, texteSerie } from '@/lib/v2/seances/objectifExo';
import { chargerReglages, enregistrerCran, typeReglage, CRAN_MAX } from '@/lib/v2/seances/reglagesMachine';
import { chargerPasPile, enregistrerPasPile, pasDe, surLaPile, PAS_PILE, type PasPile } from '@/lib/v2/seances/pasPile';
import { chargerPetitsPas, petitPasDe, type PetitsPas } from '@/lib/v2/seances/petitPas';
import { familleCombat, type FamilleCombat } from '@/lib/v2/coach/coachCombat';
import { lirePratiques } from '@/lib/v2/profil/pratiques';
import { CarteEchauffement, CarteEtirements } from '@/components/yoroi/v2/seance/EtapesSeance';
import { CarteCoachDirect, ChoixRessenti, ListeSeries, MonteeEchauffement, SuiteSeance, type ExoSuite } from '@/components/yoroi/v2/seance/direct/SeanceDirect';
import { appliquerForme, appliquerRessenti, bilanSerie, comparerSerie, enRetard, pasDeCharge, phraseApresSerie, phraseLenteur, reporterAvecProgression, type Forme, type Ressenti } from '@/lib/v2/seance/direct';
import { echauffementDesExos, etirementsDesExos } from '@/lib/v2/programmes/etapesSeance';
import { chargerUnitesMachines, enregistrerUniteMachine, uniteDe, type UnitesMachines } from '@/lib/v2/seances/uniteMachine';
import { cranAvant, indexReperes, libelleCharge, recordBattu, recordPlaquesBattuEnSeance, reperesDe, serieDerniereFois } from '@/lib/v2/seances/reperesExo';
import { avecChoix, chargerUnites, enregistrerUnite, modeOuverture, type UnitesCharge } from '@/lib/v2/seances/plaques';
import { exerciceEnPlaques, kgDePlaques, libelleKgParPlaque, libellePlaques, libelleSeriePlaques, motPlaques, plaquesDe, recordPlaquesBattu, serieEnMode, KG_PAR_PLAQUE_MAX, PLAQUES_MAX, type ModePlaques } from '@/lib/v2/seances/plaquesSerie';
import { Icon as IconSeances } from '@/components/yoroi/v2/seances/Icon';
import { CarteReperes } from '@/components/yoroi/v2/seance/CarteReperes';
import { useGrandEcran } from '@/lib/v2/nav/useGrandEcran';
import type { Reglages } from '@/lib/v2/seances/reglagesMachine';
import { libelleHauteurPoulie } from '@/lib/v2/seances/hauteurPoulie';
import { chargerEcartes, ecarterExercice, ecartesEnMemoire, nomsEcartes } from '@/lib/v2/seances/exercicesEcartes';
import { alternativesPour } from '@/lib/v2/seances/alternatives';
import { ChangerExercice } from '@/components/yoroi/v2/seance/ChangerExercice';
import type { PorteeChangement } from '@/components/yoroi/v2/seance/ChangerExercice';
import { changerDansSeance, musclePour } from '@/lib/v2/seances/changerExo';
import { chargerMachinesPerso, machineDe, machinesEnMemoire } from '@/lib/v2/seances/machinesPerso';
import { ajouterAuGroupe, apresSerie, delier, estEnGroupe, groupeDe, lierAuSuivant, nettoyerEnchaines } from '@/lib/v2/seances/superset';
import { AjoutAuBloc, EnTeteSuperset, PastilleGroupe } from '@/components/yoroi/v2/seance/BlocSuperset';
import { avecAjout, avecLien, chargerEnchainements, cleJour, modifierEnchainements, sansExoDuBloc } from '@/lib/v2/programmes/enchainements';
import type { Enchainements } from '@/lib/v2/programmes/enchainements';
import type { ExoProgramme } from '@/lib/v2/programmes/types';
import { remplacerExercice } from '@/lib/v2/programmes/suivi';
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { StickerOuIcone } from '@/components/yoroi/v2/profil/Rubriques';
import { useIllustrations, type NomSticker } from '@/components/yoroi/v2/stickers';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { conseilExo, objectifCoach, phraseConseilExo } from '@/lib/v2/coach/coachPartout';
import { objectifsDuProfil } from '@/lib/v2/programmes/profilCoach';
import { aTraduire } from '@/lib/i18n/marqueur';

const INTENSITIES = [
  { value: 3, label: 'Facile' },
  { value: 5, label: traduire('Correct') },
  { value: 7, label: 'Dur' },
  { value: 9, label: traduire('À bloc') },
];

/** Premier texte d'un parametre de navigation */
function param1(v: string | string[] | undefined): string | undefined {
  const x = Array.isArray(v) ? v[0] : v;
  return typeof x === 'string' && x ? x : undefined;
}

function makeSets(planned: SetValue[], withPrev: boolean): LiveSet[] {
  // 3 novembre 2026 : une serie de la derniere fois en plaques garde ses plaques (lib/v2/seances/plaques.ts)
  return planned.map((s) => ({ id: uid(), weight: s.weight, reps: s.reps, done: false, prevWeight: withPrev ? s.weight : undefined, prevReps: withPrev ? s.reps : undefined, ...(typeof s.plaques === 'number' ? { plaques: s.plaques, ...(withPrev ? { prevPlaques: s.plaques } : {}) } : {}) }));
}

function exerciseFrom(name: string, muscle: string | undefined, h: ExerciseHistory | undefined, planned?: SetValue[]): LiveExercise {
  const base = planned ?? h?.lastSets ?? [{ weight: 0, reps: 10 }, { weight: 0, reps: 10 }, { weight: 0, reps: 10 }];
  const sets = makeSets(base, !!(planned || h));
  return { id: uid(), name, muscle: muscle ?? h?.muscle, sets, objectifSeries: seriesVisees(sets) };
}

/** 30 octobre 2026 : le cardio de fin de seance, un exercice a une serie dont la duree est en secondes (cardioFin.ts) */
function exoCardio(minutes: number, nom: string): LiveExercise {
  const cardio = nouveauChrono(minutes);
  return { id: uid(), name: nom, muscle: 'CARDIO', sets: [{ id: uid(), weight: 0, reps: cardio.objectifSec, done: false }], objectifSeries: 1, cardio };
}

/**
 * 31 octobre 2026 : chaque cardio de la seance recoit ton dernier choix pour ce jour du programme (type, duree), et la
 * pente et la vitesse de ta derniere fois (lib/v2/seances/cardioChoix.ts). La feuille de choix s'ouvrira quand meme.
 */
async function cardiosDuJour(exos: LiveExercise[], cle: string, prevu?: ChoixCardio | null): Promise<LiveExercise[]> {
  if (!exos.some((e) => e.cardio)) return exos;
  const [choix, reglages] = await Promise.all([chargerChoix(), chargerReglagesCardio()]);
  // 1er novembre 2026 : sans choix gardé pour ce jour, le cardio prévu par ton programme (type et durée), sinon ton habitude
  const garde = choix[cle] ?? prevu ?? null;
  return exos.map((e) => {
    if (!e.cardio) return e;
    const prep = { ...e, cardio: preparerCardio(e.cardio, e.name, reglages) };
    if (!garde) return prep;
    const x = appliquerChoix(prep, garde, reglages);
    return { ...x, cardio: { ...x.cardio!, choisi: undefined } };
  });
}

/** Exercice d'une seance enregistree, series deja validees (modification) */
function exerciseDone(e: Exercise): LiveExercise {
  // le type de serie (echauffement...) est garde : sinon un echauffement compterait dans le tonnage apres modification
  const types = e.setsData && e.setsData.length > 0 ? e.setsData.map((s) => s?.type) : [];
  const sets = setsOfExercise(e).map((s, i) => ({ id: uid(), weight: s.weight, reps: s.reps, done: true, ...(types[i] ? { type: types[i] } : {}), ...(typeof s.plaques === 'number' ? { plaques: s.plaques } : {}) }));
  // 3 novembre 2026 : un exercice enregistre en plaques se rouvre en plaques, avec le poids de plaque qu'il avait
  const kgP = Number((e as Exercise & { kg_par_plaque?: number }).kg_par_plaque);
  const plaques = exerciceEnPlaques(e) ? { kgParPlaque: kgP > 0 ? kgP : null } : null;
  return { id: uid(), name: e.name, muscle: e.muscle_group, sets, notes: e.notes, orig: e, plaques };
}

function setsOfExercise(e: Exercise): SetValue[] {
  if (e.setsData && e.setsData.length > 0) return e.setsData.map((s) => { const p = plaquesDe(s); return { weight: Number(s.weight) || 0, reps: Number(s.reps) || 0, ...(p !== null ? { plaques: p } : {}) }; });
  const n = Math.max(1, Math.min(Number(e.sets) || 1, 20));
  return Array.from({ length: n }, () => ({ weight: Number(e.weight) || 0, reps: Number(e.reps) || 0 }));
}

function muscleId(g?: string): string | null {
  if (!g) return null;
  return g.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '_');
}

export default function SeanceMuscu() {
  const { theme } = useYoroiTheme();
  const illus = useIllustrations();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // 18 octobre 2026 : en livres, tu saisis et tu lis tes charges en livres ; elles sont enregistrees en kilos
  const uniteApp = useUnitePoids();
  // 6 décembre 2026 : une machine peut avoir sa propre unité (lib/v2/seances/uniteMachine.ts) ; unite et lb sont
  // calculés plus bas, pour l'exercice en cours
  const [unitesMachines, setUnitesMachines] = useState<UnitesMachines>({});
  useEffect(() => {
    void chargerUnitesMachines().then(setUnitesMachines);
  }, []);
  const raw = useLocalSearchParams();
  const params = useMemo(() => readParams(raw), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [draft, setDraft] = useState<MuscuDraft | null>(null);
  // 18 octobre 2026 : app en arriere plan pendant un repos, une notification annonce sa fin (lib/v2/seance/rappelRepos.ts)
  // 30 octobre 2026 (G) : « Repos terminé » et la suite, plutôt qu'un titre seul
  const corpsRepos = (() => {
    const cur = draft?.exercises.find((e) => e.id === draft.currentId);
    if (!draft || !cur) return '';
    const i = cur.sets.findIndex((x) => !x.done);
    if (i >= 0) return traduire('Ensuite : {0}, série {1}', sansTiret(traduire(nomFr(cur.name))), i + 1);
    const suite = draft.exercises.find((e) => e.id !== cur.id && seriesRestantes(e) > 0);
    return suite ? traduire('Ensuite : {0}', sansTiret(traduire(nomFr(suite.name)))) : '';
  })();
  // 7 novembre 2026 : ton Apple Watch sonne ce repos, le telephone se tait (lib/v2/seance/sonneurRepos.ts)
  const reposSurMontre = montreSonne(draft);
  useRappelFinRepos(draft?.sansRepos ? null : draft?.restEndsAt ?? null, traduire('Repos terminé'), corpsRepos, reposSurMontre);
  // fin du repos vue en revenant dans l'app : pas de son, un petit message qui part tout seul (lib/v2/seances/finRepos.ts)
  const [reposFiniVu, setReposFiniVu] = useState(false);
  useEffect(() => {
    if (!reposFiniVu) return;
    const t = setTimeout(() => setReposFiniVu(false), DUREE_MESSAGE_MS);
    return () => clearTimeout(t);
  }, [reposFiniVu]);
  // 25 octobre 2026 : le même rappel, programmé par le natif après un appui dans la Dynamic Island
  const [rappelIle, setRappelIle] = useState(false);
  useEffect(() => {
    rappelReposAutorise().then(setRappelIle, () => setRappelIle(false));
  }, []);
  const [hist, setHist] = useState<{ map: Map<string, ExerciseHistory>; recent: string[] }>({ map: new Map(), recent: [] });
  /**
   * 14 décembre 2026 : le record à battre d'un exercice, le même partout (case dorée pendant la saisie, validation,
   * correction, île, montre) : ton historique, sinon le « Précédent » affiché (lib/v2/seance/recordsSeance.ts).
   */
  const meilleursDe = (ex: { name: string; sets: readonly LiveSet[] }) => meilleursPourRecord(hist.map.get(normName(ex.name)), ex.sets);
  // 24 octobre 2026 : toutes tes seances, pour proposer la charge du jour hors programme (proposerLibre)
  const [toutesSeances, setToutesSeances] = useState<Parameters<typeof seancesDeLExo>[0]>([]);
  const [femme, setFemme] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  // 7 décembre 2026 (Houari : « c'est trop compliqué, il faut faciliter », il choisit « liste unique comme Hevy ») :
  // en direct, tous les exercices les uns sous les autres, chacun avec son tableau de séries. false : un exercice
  // ouvert seul (un cardio, par exemple), avec « Tous les exercices » pour revenir.
  const [vueListe, setVueListe] = useState(true);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [priseFor, setPriseFor] = useState<string | null>(null);
  const [finishOpen, setFinishOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // garde synchrone : deux appuis rapproches n'enregistrent jamais la seance deux fois
  const savingRef = useRef(false);
  const [freshRecord, setFreshRecord] = useState<string | null>(null);
  const [musclesOpen, setMusclesOpen] = useState(false);
  // fin de seance : lieu, muscles et note d'execution replies sous « Plus de détails » (24 octobre 2026)
  const [plusOpen, setPlusOpen] = useState(false);
  const finished = useRef(false);
  // 1er novembre 2026 (perf) : plus d'horloge ici, l'ecran entier ne se redessine plus chaque seconde.
  // Le chrono, le coach, la duree et la carte cardio ont chacun la leur (composants en bas du fichier).

  // Chargement : brouillon, historique, preferences
  useEffect(() => {
    (async () => {
      try {
        // affichage immediat (15 octobre 2026) : l'historique complet des seances (lecture lourde) se lit
        // en parallele et ne retarde plus l'ecran ; seule « Refaire ta derniere » l'attend (series pre-remplies)
        // la seance modifiee ne compte pas dans l'historique (sinon pas de record possible)
        const trainingsP = getTrainings()
          .catch(() => [])
          .then((trainings) => (trainings ?? []).filter((t) => t.id !== params.editId));
        const histP = trainingsP.then((trainings) => buildExerciseHistory(trainings));
        trainingsP.then((t) => setToutesSeances((t ?? []) as any)).catch(() => {});
        histP.then(setHist).catch(() => {});
        const [existing, rest, profile, slot] = await Promise.all([
          params.editId ? Promise.resolve(null) : loadDraft(),
          loadRestPref(),
          getProfile().catch(() => null),
          params.slotId ? getWeeklyPlanById(params.slotId).catch(() => null) : Promise.resolve(null),
        ]);
        setFemme(profile?.avatar_gender === 'femme');

        if (params.editId) {
          const t = await loadTrainingForEdit(params.editId);
          if (!t) {
            appAlert(traduire('Séance introuvable'), traduire('Elle a sans doute été supprimée.'));
            router.back();
            return;
          }
          const exercises = (t.exercises ?? []).filter((e) => e && e.name).map(exerciseDone);
          // 28 octobre 2026 : une modification laissée en plan (app fermée) se reprend
          void offrirSaisie<MuscuDraft>({
            kind: 'muscu',
            form: true,
            editId: params.editId,
            sport: t.sport || 'musculation',
            label: aTraduire('Modifier ta séance'),
            startedAt: Date.now(),
            exercises,
            currentId: exercises[0]?.id ?? null,
            notes: t.notes ?? '',
            restSec: rest,
            restEndsAt: null,
            restTotal: 0,
            muscles: t.muscles ? t.muscles.split(',').map((m) => m.trim()).filter(Boolean) : null,
            intensity: t.intensity ?? null,
            details: detailsFromTraining(t),
          }, setDraft);
          return;
        }

        const form = wantsForm(params);
        const details: SessionDetails = initialDetails(
          { ...params, clubId: params.clubId ?? slot?.club_id, time: params.time ?? slot?.time, duration: params.duration ?? slot?.duration_minutes },
          60,
        );

        const fresh = async (): Promise<MuscuDraft> => {
          let exercises: LiveExercise[] = [];
          let label = params.label ?? slot?.label ?? undefined;
          let programme: MuscuDraft['programme'];
          let maSeance: string | undefined;
          // 24 octobre 2026 : seance d'un programme, exercices et charges proposes (lib/v2/programmes/progression.ts)
          // 27 octobre 2026 : ton programme construit (« Je construis le mien ») est lu avant d'être cherché
          // 28 octobre 2026 : une séance de tes programmes posée dans ta semaine libre (lib/v2/programmes/semaineLibre.ts)
          if (estProgrammePerso(param1(raw.programme)) || besoinDesPerso(param1(raw.jour))) await chargerProgrammesPerso().catch(() => []);
          const prog = programmeParId(param1(raw.programme));
          const jourDuProg = prog ? jourDuProgramme(prog, param1(raw.jour)) : null;
          // 24 octobre 2026 : « Je ne sais pas quoi faire », la seance des zones touchees sur le corps (lib/v2/programmes/zones.ts)
          const zones = prog ? [] : lireZones(param1(raw.zones));
          const jourSource = prog && jourDuProg ? jourDuProg : zones.length ? { id: 'zones', titre: titreZones(zones, traduire), muscles: [], exos: seanceZones(zones) } : null;
          if (jourSource) {
            // 31 octobre 2026 : les supersets gardes dans le programme (lib/v2/programmes/enchainements.ts)
            const blocsP = chargerEnchainements().catch((): Enchainements => ({}));
            // 12 décembre 2026 (Hevy 3.5.0) : l'ordre des exercices gardé pour ce jour du programme (ordreGarde.ts)
            const ordresP = chargerOrdres().catch(() => ({}));
            // revue du 30 octobre 2026 : tes exercices ecartes lus avant jourPourToi (app fermee, la copie en memoire est vide)
            const [trainings, h, actif, materiel, blessures, machines] = await Promise.all([trainingsP, histP, chargerProgrammeActif(), chargerMateriel(), getActiveInjuries().catch(() => []), chargerMachines(), chargerEcartes().catch(() => [])]);
            // 1er novembre 2026 : tes abdos (supersets compris) et ton cardio habituels, avant de préparer la séance
            retenirHabitudes(trainings as SeanceLue[], new Date(), liensGardes(await blocsP));
            // ton materiel et tes douleurs declarees : chaque exercice impossible ou qui charge une zone douloureuse
            // est remplace par le plus proche (lib/v2/programmes/materiel.ts, blessures.ts)
            // puis tes exercices changes a la main sur la page du programme en cours (lib/v2/programmes/perso.ts)
            // 1er novembre 2026 : et ceux changes pour la seance d'aujourd'hui seulement (Tes prochaines seances)
            const protege = jourPourToi(jourSource, materiel, unirRegions(regionsDesBlessures(blessures ?? []), prog && actif && actif.id === prog.id ? actif.douleurs : null), machines, prog && actif && actif.id === prog.id ? remplacementsLe(actif.remplacements, actif.changementsDates, dateDuJour()) : null);
            // seance express (15, 20 ou 30 min) : la seance du jour raccourcie (lib/v2/programmes/express.ts)
            const express = Number(param1(raw.express)) || 0;
            // 30 novembre 2026 (coach) : en express, les exercices vont par deux en superset (express.ts, iversen2021)
            // 5 décembre 2026 (assistant) : « Le temps que j'ai » (45, 30 ou 20 min), pour aujourd'hui seulement :
            // gros mouvements gardés, séries d'isolation réduites avant d'être reportées (lib/v2/coach/tempsDispo.ts)
            const temps = Number(param1(raw.temps)) || 0;
            const jour = temps > 0 ? { ...protege, exos: seanceSelonTemps(protege.exos, temps).exos } : express > 0 ? { ...protege, exos: seanceExpress(protege.exos, express, true).exos } : protege;
            // semaine legere du programme en cours : moitie moins de series, meme charge
            const semaineLegere = !!prog && !!actif && actif.id === prog.id && estSemaineLegere(actif);
            // 29 novembre 2026 : la version allégée conseillée par la forme du jour (lib/v2/programmes/formeDuJour.ts)
            const allegee = !semaineLegere && express === 0 && temps === 0 && param1(raw.allegee) === '1';
            const legere = semaineLegere || allegee;
            // les seances des semaines legeres passees ne comptent pas dans la progression
            const legeres = prog && actif && actif.id === prog.id ? actif.legeres ?? [] : [];
            const horsLegere = trainings.filter((t) => !legeres.some((d) => t.date.slice(0, 10) >= d && t.date.slice(0, 10) <= plusJours(d, 6)));
            // 7 décembre 2026 (Hevy) : les valeurs reprises selon ton choix, dernière fois partout, dans ce programme,
            // ou rien (lib/v2/seances/preremplissage.ts). La « dernière fois » affichée reste ta vraie dernière fois.
            const modeP = await chargerModePrerempl();
            const origines = avecFaitsDuProgramme(await chargerOrigines(), actif?.id, actif?.faits);
            const cadreProg = prog ? `prog:${prog.id}` : null;
            const duProg = seancesDuCadre(trainings, origines, cadreProg);
            const duProgHorsLegere = seancesDuCadre(horsLegere, origines, cadreProg);
            // 31 octobre 2026 : les exercices ajoutes au bloc et les liens (superset) gardes pour ce jour du programme
            // 6 décembre 2026 (Houari) : les exercices d'un même poste (banc, poulie, rack) se suivent (ordrePostes.ts)
            // 12 décembre 2026 (Hevy 3.5.0) : puis l'ordre que tu as choisi de garder pour ce jour (ordreGarde.ts), il passe en dernier
            // 14 décembre 2026 : la même fonction que la carte du jour et les pages de programme (ordreSeance.ts)
            const exosJour = ordreDeLaSeance(jour.exos, { blocs: await blocsP, ordres: await ordresP, programme: prog?.id, jour: jour.id });
            exercises = exosJour.map((e, iExo) => {
              // 30 octobre 2026 : la brique Cardio de ta semaine (lib/v2/programmes/briques.ts) : l'exercice cardio et son chrono
              if (e.minutes && estCardioFin(e.nom)) {
                const ec = ecartesEnMemoire();
                return exoCardio(e.minutes, ec.has(e.nom) ? nomCardioFin(ec) : e.nom);
              }
              const prop = legere
                ? proposerLegere(e, selonMode(modeP, () => seancesDeLExo(trainings, e.nom), () => seancesDeLExo(duProg, e.nom)))
                : proposer(e, selonMode(modeP, () => seancesDeLExo(horsLegere, e.nom), () => seancesDeLExo(duProgHorsLegere, e.nom)));
              // series proposees ; « la derniere fois » reste ta vraie derniere seance (rien si premiere fois)
              const hx = h.map.get(normName(e.nom));
              const travail: LiveSet[] = prop.series.map((sv, i) => {
                const last = serieDerniereFois(hx, i);
                return { id: uid(), weight: sv.weight, reps: sv.reps, done: false, ...(last ? { prevWeight: last.weight, prevReps: last.reps } : {}) };
              });
              // 29 novembre 2026 : les séries de montée en charge avant le premier exercice (lib/v2/programmes/echauffement.ts)
              const monteeTout = prog && iExo === 0 && !e.poidsDuCorps && !e.secondes ? seriesEchauffement(e.nom, prop.series[0]?.weight ?? 0, e.repsMax) : [];
              // avec peu de temps, l'échauffement reste court : 2 séries de montée au plus
              const montee = temps > 0 ? monteeCourte(monteeTout) : monteeTout;
              const sets: LiveSet[] = [...montee.map((m) => ({ id: uid(), weight: m.weight, reps: m.reps, done: false, type: 'warmup' as const })), ...travail];
              // 30 octobre 2026 : la case du programme (pour retenir un remplacement) et les series visees
              const k = prog ? protege.exos.findIndex((x) => x.nom === e.nom) : -1;
              const ex: LiveExercise = { id: uid(), name: e.nom, muscle: e.muscle ?? hx?.muscle, sets, objectifSeries: seriesVisees(sets), ...(prog && k >= 0 && !e.ajoutBloc ? { caseProg: { jourId: jour.id, index: k } } : {}), ...(e.enchaine ? { enchaine: true } : {}), ...(e.ajoutBloc ? { ajoutBloc: true } : {}) };
              const zone = 'zone' in e && e.zone ? e.zone : null;
              const conseil = zone
                ? e.impossible
                  ? traduire('Tu as signalé une douleur : {0}. Passe cet exercice, et demande l’avis d’un professionnel si elle dure.', traduire(LIBELLE_REGION[zone]))
                  : [traduire('Remplace {0} pour ménager {1}', sansTiret(traduire(nomFr(e.remplace ?? ''))), traduire(LIBELLE_REGION[zone])), PRECISION_EXO[e.nom] ? traduire(PRECISION_EXO[e.nom]) : ''].filter(Boolean).join(' ')
                : e.remplace
                  ? PRECISION_EXO[e.nom] ? traduire(PRECISION_EXO[e.nom]) : undefined
                  : e.conseil ?? (PRECISION_EXO[e.nom] ? traduire(PRECISION_EXO[e.nom]) : undefined);
              return { ...ex, cible: { repsMin: e.repsMin, repsMax: prop.repsMax ?? e.repsMax, ...(prop.repsMax ? { repsMaxProg: e.repsMax } : {}), reposSec: e.reposSec, conseil, raison: allegee && prop.raison === 'legere' ? 'allegee' : prop.raison, nouvelleCharge: prop.nouvelleCharge, ...(prop.variante ? { variante: prop.variante } : {}), ...(e.secondes ? { secondes: true } : {}) } };
            });
            // 1er novembre 2026, soir : la vraie version de la seance, « Push B », quand tes seances alternent (alternance.ts)
            const titreJour = avecVersion(traduire(jour.titre), jourDuProg);
            if (!label) label = !prog ? jour.titre : temps > 0 ? traduire('{0}, {1} min', titreJour, temps) : express > 0 ? traduire('{0}, express {1} min', titreJour, express) : allegee ? traduire('{0}, séance allégée', titreJour) : legere && actif && estAffutage(actif) ? traduire('{0}, affûtage', titreJour) : legere ? traduire('{0}, semaine légère', titreJour) : `${traduire(prog.titre)}, ${titreJour}`;
            if (prog) programme = { id: prog.id, jourId: jour.id };
            // 30 octobre 2026 (J) : le cardio de fin de seance, un vrai exercice en dernier, apres les abdos
            if (jour.finCardio) exercises = [...exercises, exoCardio(jour.finCardio.minutes, nomCardioFin((await chargerEcartes().catch(() => [])).map((x) => x.nom)))];
            // 31 octobre 2026 : ton dernier choix de cardio pour ce jour, ta derniere pente et ta derniere vitesse
            // 1er novembre 2026 : le cardio annoncé partout (type et durée prévus) est celui que la séance lance
            const finJour = jour as typeof jour & { finCardioType?: ChoixCardio['type'] };
            exercises = await cardiosDuJour(exercises, cleChoix(prog?.id, jour.id), jour.finCardio && finJour.finCardioType ? { type: finJour.finCardioType, minutes: jour.finCardio.minutes } : null).catch(() => exercises);
          }
          // 25 octobre 2026 : une seance de « Mes séances » ; les charges viennent de ta derniere fois sur chaque exercice
          const maSeanceId = param1(raw.maSeance);
          if (maSeanceId && exercises.length === 0) {
            const [m, h, modeP, origines, toutes] = await Promise.all([maSeanceParId(maSeanceId), histP, chargerModePrerempl(), chargerOrigines(), trainingsP]);
            if (m) {
              // 7 décembre 2026 (Hevy) : dernière fois partout, dans cette séance enregistrée, ou rien (preremplissage.ts)
              const hCadre = modeP === 'programme' ? buildExerciseHistory(seancesDuCadre(toutes, origines, `seance:${m.id}`)) : null;
              exercises = m.exos.map((e) => {
                const hx = historiqueSelonMode(modeP, normName(e.nom), h.map, hCadre?.map);
                const sets = makeSets(seriesPrevues(e, hx?.travail ?? hx?.lastSets), !!hx);
                return { id: uid(), name: e.nom, muscle: e.muscle ?? hx?.muscle, sets, objectifSeries: e.series, objectifReps: e.reps };
              });
              if (!label) label = m.nom;
              maSeance = m.id;
            }
          }
          if (params.repeatId) {
            const [t, h] = await Promise.all([getTrainingById(Number(params.repeatId)).catch(() => null), histP]);
            if (t?.exercises) {
              exercises = t.exercises.filter((e) => e && e.name && (e.weight || e.reps || e.setsData?.length)).map((e) => exerciseFrom(e.name, e.muscle_group, h.map.get(normName(e.name)), setsOfExercise(e)));
              if (!label) label = `Comme ${relativeDay(t.date)}`;
            }
          }
          return {
            kind: 'muscu',
            form,
            details,
            sport: params.sport || slot?.sport || 'musculation',
            label,
            slotId: params.slotId,
            startedAt: Date.now(),
            exercises,
            currentId: exercises[0]?.id ?? null,
            restSec: rest,
            restEndsAt: null,
            restTotal: 0,
            notes: params.notes ?? '',
            ...(programme ? { programme } : {}),
            ...(maSeance ? { maSeance } : {}),
            intensity: params.intensity ?? null,
          };
        };

        const tidy = (d: MuscuDraft): MuscuDraft => ({ ...d, restEndsAt: d.restEndsAt && d.restEndsAt > Date.now() ? d.restEndsAt : null });

        if (form) {
          // 26 octobre 2026 : une saisie laissee en plan (app fermee par le telephone) se reprend
          const saisie = params.repeatId || raw.programme || raw.maSeance ? null : await chargerSaisie('muscu');
          if (saisie && saisie.kind === 'muscu' && saisie.exercises.length > 0) {
            appAlert(traduire('Reprendre ta saisie ?'), traduire('Tu avais commencé à noter une séance. Tu la reprends ?'), [
              { text: traduire('Nouvelle saisie'), style: 'destructive', onPress: async () => { await effacerSaisie(); setDraft(await fresh()); } },
              { text: traduire('Reprendre'), onPress: () => setDraft(saisie) },
            ], { cancelable: false });
            return;
          }
          setDraft(await fresh());
          return;
        }
        if (existing && existing.kind === 'muscu' && params.resume) {
          setDraft(tidy(existing));
          return;
        }
        if (existing) {
          appAlert(
            traduire('Une séance est en cours'),
            traduire("{0}, commencée {1}. Tu la reprends ?", traduire(draftTitle(existing)), draftAgo(existing)),
            [
              {
                text: traduire('Nouvelle séance'),
                style: 'destructive',
                // 26 octobre 2026 : on ne jette plus une seance en cours sur un seul toucher
                onPress: () =>
                  appAlert(traduire('Effacer la séance en cours ?'), traduire('Ses séries ne seront pas gardées. Pour les garder, reprends la et termine la.'), [
                    {
                      text: traduire('Reprendre'),
                      style: 'cancel',
                      onPress: () => {
                        if (existing.kind === 'muscu') setDraft(tidy(existing));
                        else router.replace({ pathname: draftRoute(existing) as any, params: { resume: '1' } });
                      },
                    },
                    {
                      text: traduire('Effacer'),
                      style: 'destructive',
                      onPress: async () => {
                        mesurerAbandon(existing);
                        await clearDraft();
                        terminerActiviteSeance();
                        setDraft(await fresh());
                      },
                    },
                  ], { cancelable: false }),
              },
              {
                text: traduire('Reprendre'),
                onPress: () => {
                  if (existing.kind === 'muscu') setDraft(tidy(existing));
                  else router.replace({ pathname: draftRoute(existing) as any, params: { resume: '1' } });
                },
              },
            ],
            { cancelable: false },
          );
          return;
        }
        setDraft(await fresh());
      } catch (err) {
        logger.error('Ouverture de la seance impossible', err);
        setOuvertureRatee(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 6 décembre 2026 (audit « casse ton app ») : si la séance ne s'ouvre pas, un écran pour en sortir, jamais un écran blanc
  const [ouvertureRatee, setOuvertureRatee] = useState(false);

  // 26 octobre 2026 : le brouillon est ecrit tout de suite, et encore au passage en arriere plan (lib/v2/seance/useSauvegardeBrouillon.ts)
  useSauvegardeBrouillon(draft, finished);

  const update = useCallback((fn: (d: MuscuDraft) => MuscuDraft) => setDraft((d) => (d ? fn(d) : d)), []);

  const updateExercise = (id: string, fn: (e: LiveExercise) => LiveExercise) =>
    update((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === id ? fn(e) : e)) }));

  /**
   * La prise choisie s'ajoute au nom (« ... (prise neutre) ») : chaque prise a sa propre historique, ses charges
   * et ses records. Les series pas encore faites reprennent ta derniere fois avec cette prise, s'il y en a une.
   */
  const choisirPrise = (ex: LiveExercise, prise: Prise | null) => {
    setPriseFor(null);
    const name = avecPrise(ex.name, prise);
    if (name === ex.name) return;
    const h = hist.map.get(normName(name));
    updateExercise(ex.id, (e) => ({
      ...e,
      name,
      sets: e.sets.map((st, i) => {
        if (st.done) return st;
        const last = serieDerniereFois(h, i);
        return last ? { ...st, weight: last.weight, reps: last.reps, prevWeight: last.weight, prevReps: last.reps } : { ...st, prevWeight: undefined, prevReps: undefined };
      }),
    }));
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  };

  const current = draft?.exercises.find((e) => e.id === draft.currentId) ?? draft?.exercises[0] ?? null;
  const unite = uniteDe(unitesMachines, current?.name, uniteApp);
  // 6 décembre 2026 : l'échauffement avant la première série, les étirements une fois tout fait (etapesSeance.ts)
  const musclesSeance = useMemo(() => (draft?.exercises ?? []).map((e) => e.muscle ?? null), [draft?.exercises]);
  const etapeEchauffement = useMemo(() => {
    if (!draft || draft.form || draft.editId || draft.echauffement) return null;
    // 7 décembre 2026 : cocher une série de montée ne ferme pas l'étape d'échauffement
    if (draft.exercises.some((e) => e.sets.some((x) => x.done && x.type !== 'warmup'))) return null;
    return echauffementDesExos(musclesSeance);
  }, [draft, musclesSeance]);
  // 6 décembre 2026 (maquette 20A choisie par Houari) : la vue focus, par défaut : la vidéo en haut, ta série en
  // cours en grand, le coach, et « Valider » en bas ; le reste (repères, conseils, toutes les séries) à un toucher
  const [focusPref, setFocusPref] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem('yoroi.seance.focus').then((v) => v === '0' && setFocusPref(false), () => {});
  }, []);
  const changerFocus = (v: boolean) => {
    setFocusPref(v);
    AsyncStorage.setItem('yoroi.seance.focus', v ? '1' : '0').catch(() => {});
  };
  const { height: hauteurEcran, width: largeurEcran } = useWindowDimensions();
  const hVideo = Math.round(Math.min(270, Math.max(170, hauteurEcran * 0.25)));
  const etapeEtirements = useMemo(() => {
    if (!draft || draft.form || draft.editId || draft.etirements || !draft.exercises.length) return null;
    const muscu = draft.exercises.filter((e) => !e.cardio);
    if (!muscu.length || !muscu.every((e) => e.laisse || e.sets.every((x) => x.done))) return null;
    return etirementsDesExos(musclesSeance);
  }, [draft, musclesSeance]);
  const lb = unite === 'lb';
  const activeIndex = current ? current.sets.findIndex((s) => !s.done) : -1;
  // 6 décembre 2026 : calculé après activeIndex (sinon l'écran plante au chargement)
  // 7 décembre 2026 (Houari : « selon l'exercice l'interface change, je suis perdu ») : un seul écran pour toutes les
  // séries de musculation, toujours le même. Plus de bascule « Tout voir » / « Vue focus » : ce qui comptait dans
  // l'autre vue (cran, repos, objectif, note, toutes tes séries, ajouter une série) est maintenant dans celui-ci.
  const vueFocus = !!draft && !draft.form && !!current && !current.cardio && activeIndex >= 0;
  void focusPref;
  // 31 octobre 2026 : l'exercice en cours est il dans le bloc abdos (bouton « Ajouter un exercice » en superset)
  const abdosEnCours = useMemo(() => (current ? musclePour(current.name, { muscle: current.muscle, perso: machinesEnMemoire() }) === 'ABDOS' : false), [current?.name, current?.muscle]); // eslint-disable-line react-hooks/exhaustive-deps

  /* 30 octobre 2026 (A) : au passage a l'exercice suivant, la carte du nouvel exercice se pose sous l'en-tete,
     sa premiere serie visible. Avant, rien ne gerait le defilement : la liste gardait la position de l'exercice
     d'avant, au mauvais endroit dans la nouvelle page (lib/v2/seances/defilementExo.ts). */
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const vueH = useRef(0);
  const basMasque = useRef(0);
  const carteY = useRef(0);
  const serieBas = useRef<number | null>(null);
  // 7 décembre 2026 : en liste, la place de chaque carte d'exercice (pour se poser sur le suivant quand un exercice finit)
  const listeY = useRef(0);
  const cartesListe = useRef<Record<string, { y: number; h: number }>>({});
  /**
   * 14 décembre 2026 (Houari : « j'ai ouvert le cardio en laissant un exercice, puis je l'ai supprimé sans le voir ») :
   * les cartes d'exercice passées au dessus de l'écran, pour le rappel du haut « Il te reste... »
   * (lib/v2/seance/exosOublies.ts). Mis à jour seulement quand une carte franchit le haut de l'écran.
   */
  const [auDessus, setAuDessus] = useState<string[]>([]);
  const auDessusCle = useRef('');
  const [hautListe, setHautListe] = useState(0);
  const majAuDessus = () => {
    const ids = exosAuDessus(cartesListe.current, listeY.current, scrollY.current);
    const cle = ids.join('|');
    if (cle === auDessusCle.current) return;
    auDessusCle.current = cle;
    setAuDessus(ids);
  };
  // 14 décembre 2026 : la feuille des buts (force, muscle, être tracé, endurance), ouverte depuis l'objectif de répétitions
  const [butsFor, setButsFor] = useState<{ repsMin: number; repsMax: number } | null>(null);
  const mouvementReduit = useMouvementReduit();
  // 8 décembre 2026 : le réglage du coach (Off, Discret, Motivant) ; coupé, la série suivante n'a pas d'objectif du coach
  const [niveauCoach] = useNiveauCoach();
  const minuteurDefile = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (minuteurDefile.current) clearTimeout(minuteurDefile.current); }, []);
  /**
   * Après la dernière série d'un exercice, en liste : la carte de l'exercice suivant se pose doucement sous l'en-tête,
   * le début de ses séries visible (lib/v2/seances/defilementExo.ts). Rien si elle est déjà à l'écran. On attend que
   * les cartes aient pris leur nouvelle taille (la carte « EN COURS » change d'exercice).
   */
  const allerEnHautDe = (exId: string) => {
    if (minuteurDefile.current) clearTimeout(minuteurDefile.current);
    minuteurDefile.current = setTimeout(() => {
      const carte = cartesListe.current[exId];
      if (!carte) return;
      const y = listeY.current + carte.y;
      const cible = cibleDefilement({ scrollY: scrollY.current, vueH: vueH.current, basMasque: basMasque.current, carteY: y, serieBas: y + Math.min(carte.h, 260) });
      if (cible !== null) scrollRef.current?.scrollTo({ y: cible, animated: mouvementReduit !== true });
    }, 420);
  };
  /**
   * 8 décembre 2026 (Houari : « je réduis le repos, je descends la page, je mets Passer, et ça reste en bas ») : en
   * liste, dès que le repos se termine (Passer, fin du temps, repos annulé), la carte de l'exercice en cours revient
   * en haut de l'écran, sous l'en-tête (lib/v2/seances/retourExoEnCours.ts). Rien si elle est déjà bien visible.
   * Le grand repos est une fenêtre par dessus la page et la marge du bas ne change pas en liste : la page ne saute
   * pas, on attend juste que la fenêtre soit partie. Défilement doux du système, immédiat avec « Réduire les animations ».
   */
  const contenuH = useRef(0);
  const reposActif = !!draft?.restEndsAt;
  const reposAvant = useRef(reposActif);
  useEffect(() => {
    const avant = reposAvant.current;
    reposAvant.current = reposActif;
    if (!reposVientDeFinir(avant, reposActif) || !draft || draft.form || !vueListe) return;
    const exId = exerciceEnCoursListe(draft.exercises, draft.currentId);
    if (!exId) return;
    if (minuteurDefile.current) clearTimeout(minuteurDefile.current);
    minuteurDefile.current = setTimeout(() => {
      const carte = cartesListe.current[exId];
      if (!carte) return;
      const cible = cibleRetourExo({ scrollY: scrollY.current, vueH: vueH.current, basMasque: basMasque.current, carteY: listeY.current + carte.y, carteH: carte.h, contenuH: contenuH.current });
      if (cible !== null) scrollRef.current?.scrollTo({ y: cible, animated: mouvementReduit !== true });
    }, 80);
  }, [reposActif]); // eslint-disable-line react-hooks/exhaustive-deps
  // 31 octobre 2026 : la derniere serie ajoutee, pour la pastille « Serie 5 ajoutee » et l'animation d'entree
  const [serieAjoutee, setSerieAjoutee] = useState<string | null>(null);
  const [validePop, setValidePop] = useState<string | null>(null);
  const minuteurAjout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (minuteurAjout.current) clearTimeout(minuteurAjout.current); }, []);
  // 31 octobre 2026 : correction d'une serie deja validee (lib/v2/seances/correctionSerie.ts), a part de la serie en cours
  const [correction, setCorrection] = useState<{ exId: string; setId: string; weight: number; reps: number; plaques?: number } | null>(null);
  const [serieCorrigee, setSerieCorrigee] = useState<string | null>(null);
  const minuteurCorrige = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (minuteurCorrige.current) clearTimeout(minuteurCorrige.current); }, []);
  // 1er décembre 2026, Houari : « quand on valide un exercice, un pop up bravo, et on passe au suivant »
  const [bravo, setBravo] = useState<{ n: number; total: number } | null>(null);
  const bravoVus = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!draft || draft.form) return;
    const finiE = (e: { sets: { done?: boolean }[] }) => e.sets.length > 0 && e.sets.every((x) => x.done);
    if (!bravoVus.current) {
      // séance reprise : les exercices déjà finis n'ont pas de bravo
      bravoVus.current = new Set(draft.exercises.filter(finiE).map((e) => e.id));
      return;
    }
    const neuf = draft.exercises.find((e) => finiE(e) && !bravoVus.current!.has(e.id));
    if (!neuf) return;
    bravoVus.current.add(neuf.id);
    const n = draft.exercises.filter(finiE).length;
    if (n < draft.exercises.length) setBravo({ n, total: draft.exercises.length });
  }, [draft]);
  // 1er décembre 2026, Houari : voir un exercice (le sien ou le suivant) sans changer d'exercice
  const [apercu, setApercu] = useState<{ id: string; fiche: ExoFiche } | null>(null);
  const ouvrirApercu = (e: LiveExercise) => setApercu({ id: e.id, fiche: { nom: sansPrise(e.name).base, muscle: e.muscle ?? '', series: e.cible ? e.sets.length : 0, repsMin: e.cible?.repsMin ?? 0, repsMax: e.cible?.repsMax ?? 0, reposSec: e.repos?.sec ?? e.cible?.reposSec ?? 0 } });
  const exoVu = useRef<string | null>(null);
  useEffect(() => {
    const id = current?.id ?? null;
    if (!id || exoVu.current === null) {
      exoVu.current = id;
      return;
    }
    if (exoVu.current === id) return;
    exoVu.current = id;
    serieBas.current = null;
    // 7 décembre 2026 : en liste, cocher une série d'un autre exercice ne fait pas remonter la page
    if (vueListe && !draft?.form) return;
    // 1er décembre 2026, Houari : un nouvel exercice s'ouvre toujours en haut de la page (vidéo, guide, puis séries)
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, 60);
    return () => clearTimeout(t);
  }, [current?.id]);

  /* (B) minuteur de repos : active par defaut, ton choix est garde (lib/v2/seances/minuteurRepos.ts) */
  const [minuteurOn, setMinuteurOn] = useState<boolean | null>(null);
  useEffect(() => {
    chargerMinuteurRepos().then(setMinuteurOn, () => setMinuteurOn(true));
    // 7 décembre 2026 : le minuteur se coupe aussi depuis Réglages, Séances
    const sub = DeviceEventEmitter.addListener(MINUTEUR_REPOS_EVENT, (on: boolean) => setMinuteurOn(!!on));
    return () => sub.remove();
  }, []);
  const sansReposVoulu = minuteurOn === null ? null : !minuteurOn;
  useEffect(() => {
    if (sansReposVoulu === null || !draft || !!draft.sansRepos === sansReposVoulu) return;
    update((d) => ({ ...d, sansRepos: sansReposVoulu || undefined, ...(sansReposVoulu ? { restEndsAt: null, restTotal: 0 } : {}) }));
  }, [sansReposVoulu, draft?.sansRepos, !!draft]); // eslint-disable-line react-hooks/exhaustive-deps
  const changerMinuteur = (on: boolean) => {
    setMinuteurOn(on);
    void enregistrerMinuteurRepos(on);
  };

  /* (C) series visees retenues sur chaque exercice (une serie ajoutee en plus ne les repousse pas) */
  useEffect(() => {
    if (!draft || draft.form || !draft.exercises.some((e) => e.objectifSeries === undefined)) return;
    update((d) => ({ ...d, exercises: d.exercises.map((e) => (e.objectifSeries === undefined ? { ...e, objectifSeries: seriesVisees(e.sets) } : e)) }));
  }, [draft?.exercises, draft?.form]); // eslint-disable-line react-hooks/exhaustive-deps

  /*
   * (E) 17 novembre 2026 : repos de chaque exercice (lib/v2/seances/reposConseille.ts). Ton objectif (programme de la
   * seance, sinon ton programme en cours, sinon l'onboarding) et tes repos gardes sont lus une fois ; chaque exercice
   * sans repos recoit le sien (ton choix, le programme, ou le conseil), y compris ceux ajoutes ou remplaces en route.
   */
  const [ctxRepos, setCtxRepos] = useState<{ programme: string | null; onboarding: string[]; retenus: ReposRetenus } | null>(null);
  useEffect(() => {
    let vivant = true;
    Promise.all([
      chargerProgrammeActif().catch(() => null),
      import('@/lib/v2/espace').then((m) => m.getEspace()).catch(() => null),
      chargerReposRetenus(),
    ]).then(([actif, espace, retenus]) => {
      if (!vivant) return;
      const programme = actif ? programmeParId(actif.id)?.objectif ?? null : null;
      setCtxRepos({ programme, onboarding: (espace?.objectifs ?? []) as string[], retenus });
    }, () => { if (vivant) setCtxRepos({ programme: null, onboarding: [], retenus: {} }); });
    return () => { vivant = false; };
  }, []);
  // 7 décembre 2026 (Hevy) : ton repos par défaut, conseillé par YOROI ou durée fixe (lib/v2/seances/reposDefaut.ts).
  // Changé en pleine séance (feuille ou Réglages), il s'applique aux exercices dont tu n'as pas réglé le repos.
  const [reposDefautR] = useReposDefaut();
  const reposFixe = reposDefautR === null ? null : dureeFixe(reposDefautR);
  useEffect(() => {
    if (!draft || draft.form || !ctxRepos || reposDefautR === null) return;
    const objectif: ObjectifRepos = objectifRepos({ programme: (draft.programme ? programmeParId(draft.programme.id)?.objectif : null) ?? ctxRepos.programme, onboarding: ctxRepos.onboarding });
    // seance reprise d'avant le 17 novembre avec un repos regle a la main : il reste le tien
    const calcule = (e: LiveExercise, d: MuscuDraft) => reposConseille({ nom: e.name, muscle: e.muscle, objectif, reposProgramme: e.cible?.reposSec, reposRetenu: reposRetenuDe(ctxRepos.retenus, e.name) ?? (d.reposManuel ? d.restSec : null), reposDefaut: reposFixe });
    if (!draft.exercises.some((e) => !e.cardio && reposAJour(e.repos, calcule(e, draft)) !== e.repos)) return;
    update((d) => ({
      ...d,
      exercises: d.exercises.map((e) => {
        if (e.cardio) return e;
        const r = reposAJour(e.repos, calcule(e, d));
        return r === e.repos ? e : { ...e, repos: r };
      }),
    }));
  }, [draft?.exercises, draft?.form, ctxRepos, reposFixe, reposDefautR === null]); // eslint-disable-line react-hooks/exhaustive-deps

  /* (Q) 7 décembre 2026 (Hevy) : l'Horloge de la séance, minuteur et chronomètre libres (horloge/HorlogeSeance.tsx).
     Le minuteur sonne à la fin même feuille fermée ; le minuteur de repos (RestBar) est à part. */
  const [horlogeOuverte, setHorlogeOuverte] = useState(false);
  const [horloge, setHorloge] = useState<EtatHorloge>(HORLOGE_DEPART);
  useFinMinuteur(horloge, setHorloge);

  /*
   * (P) 7 décembre 2026 (Hevy) : les séries d'un exercice ajouté, changé ou enchaîné reprennent la dernière fois
   * partout, la dernière fois dans ce programme (ou cette séance enregistrée), ou rien (lib/v2/seances/preremplissage.ts)
   */
  const [modeP] = useModePrerempl();
  const [origines, setOrigines] = useState<Origines>({});
  useEffect(() => {
    let vivant = true;
    Promise.all([chargerOrigines(), chargerProgrammeActif().catch(() => null)])
      .then(([o, a]) => { if (vivant) setOrigines(avecFaitsDuProgramme(o, a?.id, a?.faits)); }, () => {});
    return () => { vivant = false; };
  }, []);
  const cadreSeance = draft ? cadreDe(draft) : null;
  const histCadre = useMemo(
    () => (cadreSeance && modeP === 'programme' ? buildExerciseHistory(seancesDuCadre(toutesSeances as Training[], origines, cadreSeance)) : null),
    [cadreSeance, modeP, toutesSeances, origines],
  );
  const histPrerempl = (nom: string) => historiqueSelonMode(modeP, normName(nom), hist.map, histCadre?.map);

  /* (D) le cran de la machine de la derniere fois, lu une fois a l'ouverture (lib/v2/seances/reglagesMachine.ts) */
  const [cransAvant, setCransAvant] = useState<Reglages>({});
  // 30 novembre 2026 : le pas de la pile de la machine (pile en livres : 2,3, 4,5, 6,8 kg...), par exercice (pasPile.ts)
  const [pasPile, setPasPile] = useState<PasPile>({});
  const [pasPileOuvert, setPasPileOuvert] = useState(false);
  useEffect(() => {
    chargerPasPile().then(setPasPile, () => {});
    chargerPetitsPas().then(setPetitsPas, () => {});
  }, []);
  // 6 décembre 2026 (Houari) : le petit pas des kilos s'écrit directement sous les boutons (0,2, 1...), sans fenêtre
  const [petitsPas, setPetitsPas] = useState<PetitsPas>({});
  // 6 décembre 2026 : ton sport de combat, pour que le coach relie chaque exercice à ton sport (coachCombat.ts)
  const [sportsCoach, setSportsCoach] = useState<FamilleCombat | null>(null);
  useEffect(() => {
    let vivant = true;
    void (async () => {
      try {
        const cl = await getClubs().catch(() => []);
        const e = await lirePratiques(cl);
        if (vivant) setSportsCoach(familleCombat(e.pratiques.map((x) => x.sport)));
      } catch (err) {
        logger.error('[Seance] sports du coach', err);
      }
    })();
    return () => { vivant = false; };
  }, []);
  const [reglagesSeanceOuverts, setReglagesSeanceOuverts] = useState(false);
  // 7 décembre 2026 : la feuille des réglages s'ouvre sur sa liste, « Sons » et « Ma barre et mes disques » s'y ouvrent dedans
  const [pageReglages, setPageReglages] = useState<'liste' | 'sons' | 'barre' | 'repos' | 'series'>('liste');
  useEffect(() => {
    if (!reglagesSeanceOuverts) setPageReglages('liste');
  }, [reglagesSeanceOuverts]);
  const [sonsSeanceR] = useSonsSeance();
  // 8 décembre 2026 : le temps pour changer les poids entre deux exercices (Réglages, Séances, ou la case du repos)
  const [reglageChgtPoids, setReglageChgtPoids] = useChangementPoids();
  const maBarreR = useMaBarre(unite === 'lb' ? 'lb' : 'kg');
  const [reglageOuvert, setReglageOuvert] = useState<string[]>([]);
  // 11 décembre 2026 : en liste, les exercices finis sont repliés ; ceux rouverts d'un toucher (pour corriger)
  const [finisOuverts, setFinisOuverts] = useState<string[]>([]);
  useEffect(() => {
    chargerReglages().then(setCransAvant, () => {});
  }, []);
  const changerCran = (ex: LiveExercise, v: number) => {
    const cran = v > 0 ? v : null;
    updateExercise(ex.id, (e) => ({ ...e, cran }));
    void enregistrerCran(ex.name, cran);
  };

  /* 3 novembre 2026 (Houari) : la charge en plaques de la pile, au choix par exercice, gardee pour la prochaine fois
     (lib/v2/seances/plaques.ts). Les plaques ne comptent jamais comme des kilos. */
  const [unitesCharge, setUnitesCharge] = useState<UnitesCharge | null>(null);
  const [poidsPlaqueOuvert, setPoidsPlaqueOuvert] = useState<string[]>([]);
  useEffect(() => {
    chargerUnites().then(setUnitesCharge, () => setUnitesCharge({}));
  }, []);
  // a l'ouverture d'un exercice pas encore decide : ton choix garde, sinon les plaques si ta derniere fois l'etait
  useEffect(() => {
    if (!draft || !unitesCharge || !draft.exercises.some((e) => e.plaques === undefined && !e.cardio)) return;
    update((d) => ({
      ...d,
      exercises: d.exercises.map((e) => {
        if (e.plaques !== undefined || e.cardio) return e;
        const h = hist.map.get(normName(e.name));
        const mode = modeOuverture(unitesCharge, e.name, !!h?.lastSets?.some((x) => typeof x.plaques === 'number'));
        return { ...e, plaques: mode, sets: e.sets.map((s) => (s.done ? s : serieEnMode(s, mode))) };
      }),
    }));
  }, [draft?.exercises, unitesCharge]); // eslint-disable-line react-hooks/exhaustive-deps
  const changerUniteCharge = (ex: LiveExercise, mode: ModePlaques | null) => {
    updateExercise(ex.id, (e) => ({ ...e, plaques: mode, sets: e.sets.map((s) => (s.done ? s : serieEnMode(s, mode))) }));
    setUnitesCharge((u) => avecChoix(u ?? {}, ex.name, mode));
    void enregistrerUnite(ex.name, mode);
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  };  /** 6 décembre 2026 (Houari : « un petit toggle facile, kilo, LB ou plaques ») : un seul choix, gardé pour cette machine */
  const choixUnite = (ex: LiveExercise, petit: boolean) => {
    const actuel: 'kg' | 'lb' | 'plaques' = ex.plaques ? 'plaques' : unite === 'lb' ? 'lb' : 'kg';
    const h = petit ? 28 : 34;
    return (
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', padding: 3, gap: 3, borderRadius: h / 2 + 3, backgroundColor: c.fillSoft }}>
        {(['kg', 'lb', 'plaques'] as const).map((u) => {
          const actif = actuel === u;
          return (
            <Pressable
              key={u}
              onPress={() => {
                if (actif) return;
                if (u === 'plaques') { changerUniteCharge(ex, { kgParPlaque: null }); return; }
                if (ex.plaques) changerUniteCharge(ex, null);
                void enregistrerUniteMachine(ex.name, u, uniteApp).then(setUnitesMachines);
                impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: actif }}
              accessibilityLabel={u === 'kg' ? traduire('En kilos') : u === 'lb' ? traduire('En livres') : traduire('En plaques de la pile')}
              hitSlop={4}
              style={{ height: h, minWidth: petit ? 40 : 52, paddingHorizontal: 10, borderRadius: h / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: actif ? c.primary : 'transparent' }}
            >
              <Ink size={petit ? 11.5 : 13} weight="black" color={actif ? c.onPrimary : c.textSecondary}>{u === 'kg' ? traduire('KG') : u === 'lb' ? traduire('LB') : traduire('Plaques')}</Ink>
            </Pressable>
          );
        })}
      </View>
    );
  };

  /** Le poids d'une plaque, seulement si tu le donnes : les series en plaques de l'exercice comptent alors en kilos */
  const changerKgParPlaque = (ex: LiveExercise, kg: number) => {
    const mode: ModePlaques = { kgParPlaque: kg > 0 ? kg : null };
    updateExercise(ex.id, (e) => ({ ...e, plaques: mode, sets: e.sets.map((s) => (typeof s.plaques === 'number' ? { ...s, weight: kgDePlaques(s.plaques, mode.kgParPlaque) } : s)) }));
    setUnitesCharge((u) => avecChoix(u ?? {}, ex.name, mode));
    void enregistrerUnite(ex.name, mode);
  };

  /* (J) chrono du cardio : heure de depart et temps cumule, il tient en arriere plan (lib/v2/seances/cardioFin.ts) */
  const changerCardio = (id: string, fn: (c: ChronoCardio) => ChronoCardio) => updateExercise(id, (e) => (e.cardio ? { ...e, cardio: fn(e.cardio) } : e));

  /* 31 octobre 2026 : choix du cardio, pente et vitesse, zone 2 (lib/v2/seances/cardioChoix.ts, zone2.ts) */
  const [choixCardioFor, setChoixCardioFor] = useState<string | null>(null);
  const [reglagesCardio, setReglagesCardio] = useState<ReglagesCardio>({});
  const [zone2, setZone2] = useState<Zone2 | null>(null);
  const [lectureFc, setLectureFc] = useState<string | null>(null);
  useEffect(() => {
    chargerReglagesCardio().then(setReglagesCardio, () => {});
    chargerZone2().then(setZone2, () => setZone2(null));
  }, []);
  const cleCardio = cleChoix(draft?.programme?.id, draft?.programme?.jourId);
  const exoChoixCardio = draft?.exercises.find((e) => e.id === choixCardioFor && e.cardio) ?? null;
  const departCardio: ChoixCardio = exoChoixCardio?.cardio
    ? { type: exoChoixCardio.cardio.type ?? typeDepart(exoChoixCardio.name), minutes: Math.round(exoChoixCardio.cardio.objectifSec / 60) }
    : choixParDefaut({}, cleCardio);
  // en arrivant sur le cardio (pas lance, pas encore choisi), la feuille s'ouvre une fois
  useEffect(() => {
    if (!draft || draft.form || !current?.cardio || current.cardio.choisi || current.cardio.premierDebutMs || current.sets.every((x) => x.done)) return;
    setChoixCardioFor(current.id);
    changerCardio(current.id, (x) => ({ ...x, choisi: true }));
  }, [current?.id, current?.cardio?.choisi]); // eslint-disable-line react-hooks/exhaustive-deps
  const validerChoixCardio = (choix: ChoixCardio) => {
    const ex = exoChoixCardio;
    setChoixCardioFor(null);
    if (!ex?.cardio) return;
    const suiteEx = appliquerChoix(ex, choix, reglagesCardio);
    updateExercise(ex.id, () => suiteEx);
    void enregistrerChoix(cleCardio, choix);
    // chrono lance : la notification de fin suit le nouvel objectif et le nouveau nom
    if (suiteEx.cardio && chronoEnCours(suiteEx.cardio)) {
      const reste = (suiteEx.cardio.objectifSec * 1000 - ecouleMs(suiteEx.cardio, Date.now())) / 1000;
      if (reste > 0) void programmerFinCardio(reste, traduire('Cardio terminé'), traduire('{0} : objectif de {1} min atteint', sansTiret(traduire(nomFr(suiteEx.name))), choix.minutes));
      else void annulerFinCardio();
    }
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  };
  // « Passer le cardio aujourd'hui » : il sort de la seance, rien n'est garde pour la prochaine fois
  const passerCardio = () => {
    const id = choixCardioFor;
    setChoixCardioFor(null);
    if (!id) return;
    if (suiteFinCardio(draft?.exercises.find((e) => e.id === id)?.cardio, Date.now(), false).annuler) void annulerFinCardio();
    update((d) => {
      const list = nettoyerEnchaines(delier(d.exercises, id).filter((e) => e.id !== id));
      return { ...d, exercises: list, currentId: d.currentId === id ? list[list.length - 1]?.id ?? null : d.currentId };
    });
  };
  const valeurCardio = (ex: LiveExercise, v: Valeurs) => changerCardio(ex.id, (x) => ({ ...x, segments: avecValeur(x.segments, infoCardio(x.type ?? typeDepart(ex.name)).mesure, v) }));
  const segmentCardio = (ex: LiveExercise) => changerCardio(ex.id, (x) => ({ ...x, segments: nouveauSegment(x.segments, ecouleMs(x, Date.now()) / 1000) }));
  const retirerSegmentCardio = (ex: LiveExercise) => changerCardio(ex.id, (x) => ({ ...x, segments: sansDernierSegment(x.segments) }));
  const suiteCardio = (ex: LiveExercise, suite: 'garder' | 'suggestion', prochain: Valeurs) => {
    changerCardio(ex.id, (x) => ({ ...x, suite }));
    const type = ex.cardio?.type ?? typeDepart(ex.name);
    void enregistrerReglagesCardio(type, prochain).then(setReglagesCardio, () => {});
  };
  // la FC moyenne du cardio, lue dans Sante ; la montre peut tarder a l'y ecrire : un second essai 20 s apres
  const lireFcCardio = (id: string, debut: number, fin: number, essai = 0) => {
    setLectureFc(id);
    fcMoyenneEntre(debut, fin).then((fc) => {
      if (fc !== null) {
        changerCardio(id, (x) => ({ ...x, fcMoy: fc }));
        setLectureFc(null);
      } else if (essai === 0) setTimeout(() => lireFcCardio(id, debut, fin, 1), 20_000);
      else setLectureFc(null);
    }, () => setLectureFc(null));
  };
  const demarrerCardio = (ex: LiveExercise) => {
    if (!ex.cardio) return;
    const t = Date.now();
    const c = demarrerChrono(ex.cardio, t);
    changerCardio(ex.id, () => c);
    const reste = (c.objectifSec * 1000 - ecouleMs(c, t)) / 1000;
    if (!c.signale && reste > 0) void programmerFinCardio(reste, traduire('Cardio terminé'), traduire('{0} : objectif de {1} min atteint', sansTiret(traduire(nomFr(ex.name))), Math.round(c.objectifSec / 60)));
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  };
  const pauseCardio = (ex: LiveExercise) => {
    changerCardio(ex.id, (c) => pauseChrono(c, Date.now()));
    void annulerFinCardio();
  };
  const terminerCardio = (ex: LiveExercise) => {
    if (!ex.cardio) return;
    const t = Date.now();
    const sec = dureeFinaleSec(ex.cardio, t);
    if (sec <= 0) return;
    // pas de repos apres le cardio
    // 31 octobre 2026 : l'heure de fin et ta zone 2 restent avec le cardio, pour le bilan
    updateExercise(ex.id, (e) => ({ ...e, cardio: e.cardio ? { ...pauseChrono(e.cardio, t), finMs: t, ...(zone2 ? { zone2: { min: zone2.min, max: zone2.max } } : {}) } : e.cardio, sets: e.sets.map((x, i) => (i === 0 ? { ...x, reps: sec, done: true } : x)) }));
    void annulerFinCardio();
    // ta pente et ta vitesse de la fin reviennent la prochaine fois (le bilan peut proposer un pas de plus ou de moins)
    const type = ex.cardio.type ?? typeDepart(ex.name);
    const derniere = segmentCourant(ex.cardio.segments);
    if (derniere) {
      const { aSec: _a, ...v } = derniere;
      void enregistrerReglagesCardio(type, v).then(setReglagesCardio, () => {});
    }
    if (ex.cardio.premierDebutMs) lireFcCardio(ex.id, ex.cardio.premierDebutMs, t);
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  };
  /*
   * 7 novembre 2026 : le cardio fait avec l'app Exercice de l'Apple Watch, repris d'Apple Sante (duree, kcal
   * actives, distance, FC moyenne), sans rien estimer (lib/v2/seance/montreCardio.ts, lectureMontre.ts).
   */
  const [etatMontre, setEtatMontre] = useState<{ exoId: string; etat: 'lecture' | 'aucun' | 'acces' | 'indisponible' } | null>(null);
  const [choixMontre, setChoixMontre] = useState<{ exoId: string; liste: EntrainementMontre[] } | null>(null);
  const [banniere, setBanniere] = useState<{ exoId: string; w: EntrainementMontre } | null>(null);
  const ignoresMontre = useRef<Set<string>>(new Set());
  const appliquerMontre = (exoId: string, w: EntrainementMontre) => {
    const ex = draft?.exercises.find((e) => e.id === exoId);
    if (!ex?.cardio) return;
    if (chronoEnCours(ex.cardio)) void annulerFinCardio();
    updateExercise(exoId, (e) => {
      const r = remplirCardio(e, w);
      return r.cardio && zone2 ? { ...r, cardio: { ...r.cardio, zone2: { min: zone2.min, max: zone2.max } } } : r;
    });
    setBanniere(null);
    setEtatMontre(null);
    setChoixMontre(null);
    // sans FC moyenne dans l'entrainement : les mesures de la montre pendant ce temps, si elles existent
    if (w.fcMoy === undefined) lireFcCardio(exoId, w.debutMs, w.finMs);
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  };
  const recupererMontre = async (ex: LiveExercise) => {
    if (!draft || !ex.cardio) return;
    const d = draft;
    setBanniere(null);
    setEtatMontre({ exoId: ex.id, etat: 'lecture' });
    const r = await lireEntrainementsMontre(d.startedAt - AVANT_SEANCE_MS, true);
    if (r.etat !== 'ok') {
      setEtatMontre({ exoId: ex.id, etat: r.etat });
      return;
    }
    const issue = issueRecherche(entrainementsPourCardio(r.liste, ex.cardio.type ?? typeDepart(ex.name), d.startedAt, Date.now(), idsDejaPris(d.exercises.filter((e) => e.id !== ex.id))));
    if (issue.type === 'aucun') setEtatMontre({ exoId: ex.id, etat: 'aucun' });
    else if (issue.type === 'un') appliquerMontre(ex.id, issue.w);
    else {
      setEtatMontre(null);
      setChoixMontre({ exoId: ex.id, liste: issue.liste });
    }
  };
  // a l'ouverture de l'ecran et au retour au premier plan : un entrainement fini qui va avec un cardio pas fait
  const dernierCoupOeil = useRef(0);
  const chercherMontre = useRef<() => void>(() => undefined);
  chercherMontre.current = () => {
    const d = draft;
    if (!d || d.form || d.editId || !santeLisible()) return;
    const attente = d.exercises.filter((e) => e.cardio && !e.sets.every((x) => x.done));
    if (!attente.length) return;
    const t = Date.now();
    if (t - dernierCoupOeil.current < 20_000) return;
    dernierCoupOeil.current = t;
    void lireEntrainementsMontre(d.startedAt - AVANT_SEANCE_MS, false).then((r) => {
      if (r.etat !== 'ok') return;
      const pris = idsDejaPris(d.exercises);
      for (const e of attente) {
        const w = entrainementsPourCardio(r.liste, e.cardio?.type ?? typeDepart(e.name), d.startedAt, Date.now(), pris).find((x) => !ignoresMontre.current.has(x.id));
        if (w) {
          setBanniere({ exoId: e.id, w });
          return;
        }
      }
    }, () => {});
  };
  const cardiosEnAttente = (draft?.exercises ?? []).filter((e) => e.cardio && !e.sets.every((x) => x.done)).map((e) => e.id).join(',');
  useEffect(() => {
    chercherMontre.current();
  }, [cardiosEnAttente, draft?.currentId]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      dernierCoupOeil.current = 0;
      chercherMontre.current();
    });
    return () => sub.remove();
  }, []);
  // le cardio a ete fait ou retire entre temps : la banniere part
  useEffect(() => {
    if (banniere && !draft?.exercises.some((e) => e.id === banniere.exoId && e.cardio && !e.sets.every((x) => x.done))) setBanniere(null);
  }, [cardiosEnAttente]); // eslint-disable-line react-hooks/exhaustive-deps
  const ignorerBanniere = () => {
    if (banniere) ignoresMontre.current.add(banniere.w.id);
    setBanniere(null);
  };
  const bandeauMontre = (ex: LiveExercise): React.ReactNode => {
    if (banniere && banniere.exoId === ex.id && banniere.w.activite) {
      const b = banniere;
      return <BanniereMontre texte={phraseBanniere(b.w.activite!, b.w.dureeSec)} onOui={() => appliquerMontre(ex.id, b.w)} onNon={ignorerBanniere} />;
    }
    if (etatMontre?.exoId !== ex.id) return null;
    if (etatMontre.etat === 'aucun') return <MessageMontre texte={messageAucun()} onFermer={() => setEtatMontre(null)} />;
    if (etatMontre.etat === 'acces') return <MessageMontre texte={traduire('Connecte Apple Santé pour lire les entraînements de ta montre.')} action={traduire('Connecter Apple Santé')} onAction={() => { setEtatMontre(null); router.push('/health-connect' as any); }} onFermer={() => setEtatMontre(null)} />;
    if (etatMontre.etat === 'indisponible') return <MessageMontre texte={traduire('Apple Santé n’est pas lisible dans cette version de l’app.')} onFermer={() => setEtatMontre(null)} />;
    return null;
  };

  /* 7 novembre 2026 : « J'ai commencé plus tôt », l'heure de debut se corrige (3 heures au plus) */
  const [debutOuvert, setDebutOuvert] = useState(false);
  const [suggDebut, setSuggDebut] = useState<{ lecture: boolean; liste: EntrainementMontre[] }>({ lecture: false, liste: [] });
  const ouvrirDebut = () => {
    if (!draft) return;
    const d = draft;
    setDebutOuvert(true);
    if (!santeLisible()) {
      setSuggDebut({ lecture: false, liste: [] });
      return;
    }
    setSuggDebut({ lecture: true, liste: [] });
    lireEntrainementsMontre(Date.now() - RECUL_MAX_MS, false).then(
      (r) => setSuggDebut({ lecture: false, liste: r.etat === 'ok' ? suggestionsDebut(r.liste, d.startedAt, Date.now()) : [] }),
      () => setSuggDebut({ lecture: false, liste: [] }),
    );
  };
  const changerDebut = (ms: number) => {
    setDebutOuvert(false);
    update((d) => {
      const n = avecDebut(d, ms, Date.now());
      if (n !== d) noterDebutAjuste(d.startedAt, n.startedAt);
      return n;
    });
  };

  // objectif atteint : le son si tu as l'app sous les yeux, le petit message si tu reviens apres (memes regles que le repos)
  const [cardioFiniVu, setCardioFiniVu] = useState(false);
  useEffect(() => {
    if (!cardioFiniVu) return;
    const t = setTimeout(() => setCardioFiniVu(false), DUREE_MESSAGE_MS);
    return () => clearTimeout(t);
  }, [cardioFiniVu]);
  // verifie chaque seconde avec le dernier brouillon, sans redessiner l'ecran (1er novembre 2026)
  const verifierCardio = useRef<() => void>(() => undefined);
  verifierCardio.current = () => {
    if (!draft) return;
    for (const e of draft.exercises) {
      const ch = e.cardio;
      if (!ch || ch.signale || !chronoEnCours(ch) || e.sets.every((x) => x.done) || !objectifAtteint(ch, Date.now())) continue;
      const d = decisionFinRepos({ finMs: finObjectifMs(ch), maintenant: Date.now(), etatApp: AppState.currentState });
      if (d === 'attendre' || d === 'rien') continue;
      if (d === 'son') {
        Vibration.vibrate([0, 400, 150, 400]);
        jouerFinRepos().catch(() => {});
      } else {
        setCardioFiniVu(true);
        impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      }
      changerCardio(e.id, (c) => ({ ...c, signale: true }));
    }
  };
  const enSeance = !!draft;
  useEffect(() => {
    if (!enSeance) return;
    verifierCardio.current();
    const id = setInterval(() => verifierCardio.current(), 1000);
    return () => clearInterval(id);
  }, [enSeance]);

  /* (E) remplacer un exercice : la raison, puis une alternative a la fois (lib/v2/seances/alternatives.ts) */
  const [ecartes, setEcartes] = useState<Set<string>>(new Set());
  useEffect(() => {
    chargerEcartes().then((l) => setEcartes(nomsEcartes(l)), () => {});
  }, []);
  const [remplacerFor, setRemplacerFor] = useState<{ id: string; raison: 'occupee' | 'salle' | 'douleur' | null; liste: string[]; i: number } | null>(null);
  // 31 octobre 2026 : un exercice cardio garde son choix de machine de cardio ; les autres ouvrent « Changer d'exercice »
  // 31 octobre 2026 : un cardio s'ouvre sur la feuille « Ton cardio » (type, duree, passer)
  const ouvrirRemplacer = (ex: LiveExercise) => (ex.cardio ? setChoixCardioFor(ex.id) : setChangerFor({ id: ex.id, mode: 'changer' }));
  const choisirRaison = (raison: 'occupee' | 'salle' | 'douleur') => {
    const ex = draft?.exercises.find((e) => e.id === remplacerFor?.id);
    if (!ex || !draft) return setRemplacerFor(null);
    // un exercice cardio ne se remplace que par une autre machine de cardio (cardioFin.ts)
    const liste = ex.cardio ? alternativesCardio(ex.name, ecartes) : alternativesPour(ex.name, { muscle: ex.muscle, ecartes, deja: draft.exercises.map((e) => e.name) });
    setRemplacerFor({ id: ex.id, raison, liste, i: 0 });
  };
  const prendreAlternative = (nom: string) => {
    const r = remplacerFor;
    const ex = draft?.exercises.find((e) => e.id === r?.id);
    setRemplacerFor(null);
    if (!r || !ex || !draft || !r.raison) return;
    if (ex.cardio) {
      // meme objectif de duree, chrono garde
      updateExercise(ex.id, (e) => ({ ...e, name: nom, remplaceEnSeance: e.remplaceEnSeance ?? e.name }));
      // revue du 30 octobre 2026 : la notification de fin repart avec le bon nom (cardioFin.ts, suiteFinCardio)
      const suite = suiteFinCardio(ex.cardio, Date.now(), true);
      if (suite.reprogrammerDans) void programmerFinCardio(suite.reprogrammerDans, traduire('Cardio terminé'), traduire('{0} : objectif de {1} min atteint', sansTiret(traduire(nomFr(nom))), Math.round(ex.cardio.objectifSec / 60)));
      else if (suite.annuler) void annulerFinCardio();
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      if (r.raison !== 'occupee') void ecarterExercice(ex.name, r.raison).then((l) => setEcartes(nomsEcartes(l)));
      return;
    }
    const h = histPrerempl(nom);
    // (E3) meme objectif de series et de repetitions ; charges de ta derniere fois sur l'exercice choisi
    const reps = ex.cible?.repsMin ?? ex.objectifReps ?? ex.sets.find((x) => !x.done)?.reps ?? 10;
    const sets: LiveSet[] = ex.sets.map((_, i) => {
      const last = serieDerniereFois(h, i);
      return { id: uid(), weight: last?.weight ?? 0, reps: last?.reps ?? reps, done: false, ...(last ? { prevWeight: last.weight, prevReps: last.reps } : {}), ...(typeof last?.plaques === 'number' ? { plaques: last.plaques, prevPlaques: last.plaques } : {}) };
    });
    const original = sansPrise(ex.name).base;
    updateExercise(ex.id, (e) => {
      // le cran et l'unite de charge (kilos ou plaques) suivent le nouvel exercice
      const { cran: _c, plaques: _pl, ...reste } = e;
      return {
        ...reste,
        name: nom,
        muscle: EXERCISE_LIBRARY.find((x) => x.name === nom)?.muscle ?? e.muscle,
        sets,
        objectifSeries: e.objectifSeries ?? seriesVisees(e.sets),
        remplaceEnSeance: e.remplaceEnSeance ?? e.name,
        ...(e.cible ? { cible: { repsMin: e.cible.repsMin, repsMax: e.cible.repsMax, reposSec: e.cible.reposSec, ...(e.cible.secondes ? { secondes: true } : {}) } } : {}),
      };
    });
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    // (E4) machine occupee : pour cette seance seulement. (E5) pas dans ma salle, ca me fait mal : pour toujours
    if (r.raison === 'occupee') return;
    void ecarterExercice(original, r.raison).then((l) => setEcartes(nomsEcartes(l)));
    const prog = draft.programme;
    const cas = ex.caseProg;
    if (prog && cas) {
      // programme fixe en cours : le choix est retenu dans sa case, comme « Changer » sur la page du programme
      void chargerProgrammeActif()
        .then((a) => (a && a.id === prog.id ? remplacerExercice(cas.jourId, cas.index, nom) : undefined))
        .catch(() => {});
    }
  };

  /* 31 octobre 2026 : « Changer d'exercice » et « Enchaîner un exercice » (components/yoroi/v2/seance/ChangerExercice.tsx) */
  const [changerFor, setChangerFor] = useState<{ id: string; mode: 'changer' | 'enchainer' } | null>(null);
  useEffect(() => {
    chargerMachinesPerso().catch(() => {});
  }, []);
  /** Le cran et la hauteur de poulie suivent le nouvel exercice ; les series faites restent sur l'ancien (changerExo.ts) */
  const changerPour = (ex: LiveExercise, nom: string, muscle: string, portee: PorteeChangement) => {
    if (!draft) return;
    const h = histPrerempl(nom);
    const reps = ex.cible?.repsMin ?? ex.objectifReps ?? ex.sets.find((x) => !x.done)?.reps ?? 10;
    const seriesNeuves = (l: LiveSet[]): LiveSet[] =>
      l.map((_, i) => {
        const last = serieDerniereFois(h, i);
        return { id: uid(), weight: last?.weight ?? 0, reps: last?.reps ?? reps, done: false, ...(last ? { prevWeight: last.weight, prevReps: last.reps } : {}), ...(typeof last?.plaques === 'number' ? { plaques: last.plaques, prevPlaques: last.plaques } : {}) };
      });
    const nouvelId = uid();
    update((d) => {
      const r = changerDansSeance(d.exercises, ex.id, { nom, muscle }, seriesNeuves, nouvelId);
      return r ? { ...d, exercises: r.exercises, currentId: d.currentId === ex.id ? r.currentId : d.currentId } : d;
    });
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    if (portee === 'jour') return;
    // « Toujours » : l'ancien n'est plus propose, et le programme en cours garde le choix dans sa case
    const original = sansPrise(ex.name).base;
    // 30 novembre 2026 : un exercice deja ecarte (« Je ne l'aime pas ») garde sa raison
    if (!ecartes.has(original)) void ecarterExercice(original, 'salle').then((l) => setEcartes(nomsEcartes(l)));
    const prog = draft.programme;
    const cas = ex.caseProg;
    if (prog && cas) {
      void chargerProgrammeActif()
        .then((a) => (a && a.id === prog.id ? remplacerExercice(cas.jourId, cas.index, nom) : undefined))
        .catch(() => {});
    }
  };
  /** Ajoute un exercice a la suite, en superset : memes series visees, repos apres le dernier du groupe */
  const enchainerApres = (ex: LiveExercise, nom: string, muscle: string, portee: PorteeChangement) => {
    if (!draft) return;
    const h = histPrerempl(nom);
    const n = Math.max(1, ex.objectifSeries ?? ex.sets.length);
    const tenu = EXERCISE_LIBRARY.find((x) => x.name === nom)?.unit === 'time';
    const repsMin = tenu ? 30 : ex.cible && !ex.cible.secondes ? ex.cible.repsMin : 10;
    const repsMax = tenu ? 45 : ex.cible && !ex.cible.secondes ? ex.cible.repsMax : 15;
    const reposSec = ex.cible?.reposSec ?? draft.restSec;
    const sets = makeSets(Array.from({ length: n }, (_, i) => h?.lastSets[Math.min(i, h.lastSets.length - 1)] ?? { weight: 0, reps: repsMin }), !!h);
    const neuf: LiveExercise = { id: uid(), name: nom, muscle, sets, objectifSeries: n, ...(ex.cible || tenu ? { cible: { repsMin, repsMax, reposSec, ...(tenu ? { secondes: true } : {}) } } : {}) };
    const groupe = groupeDe(draft.exercises, ex.id);
    const ancre = groupe[groupe.length - 1] ?? ex;
    update((d) => ({ ...d, exercises: ajouterAuGroupe(d.exercises, ex.id, portee === 'toujours' && d.programme ? { ...neuf, ajoutBloc: true } : neuf) }));
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    const prog = draft.programme;
    if (portee !== 'toujours' || !prog) return;
    const exo: ExoProgramme = { nom, muscle, series: n, repsMin, repsMax, reposSec, ...(tenu ? { secondes: true } : {}) };
    void modifierEnchainements((t) => avecAjout(t, cleJour(prog.id, prog.jourId), ancre.name, exo));
  };
  const choisirChangement = (nom: string, muscle: string, portee: PorteeChangement) => {
    const r = changerFor;
    setChangerFor(null);
    const ex = draft?.exercises.find((e) => e.id === r?.id);
    if (!r || !ex) return;
    if (r.mode === 'enchainer') enchainerApres(ex, nom, muscle, portee);
    else changerPour(ex, nom, muscle, portee);
  };
  /** Sortir du superset : pour cette seance, et retire du programme ce qui y etait garde */
  const sortirDuGroupe = (ex: LiveExercise) => {
    setMenuFor(null);
    if (!draft) return;
    const i = draft.exercises.findIndex((e) => e.id === ex.id);
    const avant = i > 0 && draft.exercises[i - 1].enchaine ? draft.exercises[i - 1].name : null;
    update((d) => ({ ...d, exercises: delier(d.exercises, ex.id) }));
    const prog = draft.programme;
    if (!prog) return;
    const cle = cleJour(prog.id, prog.jourId);
    void modifierEnchainements((t) => {
      let suite = avecLien(t, cle, ex.name, false);
      if (avant) suite = avecLien(suite, cle, avant, false);
      return ex.ajoutBloc ? sansExoDuBloc(suite, cle, ex.name, avant) : suite;
    });
  };

  const addExercise = (name: string, muscle?: string) => {
    setPickerOpen(false);
    const ex = exerciseFrom(name, muscle, histPrerempl(name));
    update((d) => allerAExercice({ ...d, exercises: [...d.exercises, ex] }, ex.id));
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  };

  const setValue = (exId: string, setId: string, patch: Partial<LiveSet>) =>
    updateExercise(exId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }));

  /**
   * 7 décembre 2026 (Houari : corriger une série déjà faite avec les − / +) : une série faite qu'on règle reste cochée,
   * son record est recompté comme à la correction (lib/v2/seances/correctionSerie.ts). Ni repos, ni coach, ni
   * recopie aux séries suivantes (lib/v2/seance/selectionSerie.ts). Une série pas faite change simplement.
   */
  const modifierSerie = (exId: string, setId: string, patch: Partial<LiveSet>) => {
    const ex = draft?.exercises.find((e) => e.id === exId);
    const s = ex?.sets.find((x) => x.id === setId);
    if (!ex || !s || !s.done || (patch.weight === undefined && patch.reps === undefined)) return setValue(exId, setId, patch);
    const h = meilleursDe(ex);
    const r0 = corrigerSerie(ex.sets, setId, { weight: patch.weight ?? s.weight, reps: patch.reps ?? s.reps }, h);
    updateExercise(exId, (e) => {
      const avant = e.sets.find((x) => x.id === setId);
      if (!avant) return e;
      const r = corrigerSerie(e.sets, setId, { weight: patch.weight ?? avant.weight, reps: patch.reps ?? avant.reps }, h);
      // 8 décembre 2026 : les badges « Record battu » restent justes, série après série (lib/v2/seance/recordsSeance.ts)
      return r ? { ...e, sets: recalculerRecords(r.sets, h) } : e;
    });
    // 14 décembre 2026 : la correction bat ton record, doré et vibration ; le repos en cours ne bouge pas
    const apres = r0 ? recalculerRecords(r0.sets, h).find((x) => x.id === setId) : undefined;
    if (recordGagneParCorrection(s, apres)) {
      setFreshRecord(setId);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    }
  };

  /**
   * 8 décembre 2026 (Houari : « j'ai corrigé ma première série, ça a repris mon repos à zéro ») : retirer une coche.
   * La série qui vient d'être validée arrête le repos qu'elle a lancé ; une ancienne série se décoche pour être
   * corrigée, le repos en cours ne bouge pas (lib/v2/seance/correctionRepos.ts).
   */
  // 14 décembre 2026 : la coche verte d'une série faite la met en correction (repos intact) ; seul « Annuler » la retire
  const decocher = (exId: string, setId: string, depuis: 'annuler' | 'coche' = 'annuler') => update((d) => decocherSerie(d, exId, setId, depuis));

  /**
   * Recocher une série décochée pour la corriger : elle redevient faite, ses records sont recomptés en silence.
   * Ni repos, ni coach, ni son, ni recopie aux séries suivantes, ni changement d'exercice ou de page.
   */
  const recocher = (ex: LiveExercise, index: number) => {
    const set = ex.sets[index];
    if (!set || set.reps <= 0) return;
    const h = meilleursDe(ex);
    const recP = typeof set.plaques === 'number'
      ? recordPlaquesBattu(reperesDe(indexRep, ex.name).recordPlaques ?? null, ex.sets.filter((x, j) => x.done && j < index && x.type !== 'warmup'), set)
      : undefined;
    updateExercise(ex.id, (e) => {
      const i = e.sets.findIndex((x) => x.id === set.id);
      return i < 0 ? e : { ...e, sets: recocherSerie(e.sets, i, h, recP).sets };
    });
    // 14 décembre 2026 : la série corrigée bat ton record : doré et vibration de réussite, sans toucher au repos
    const apres = recocherSerie(ex.sets, index, h, recP).sets[index];
    if (recordGagneParCorrection(set, apres)) {
      setFreshRecord(set.id);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    } else {
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    }
  };
  // 7 décembre 2026 : la série choisie d'un toucher dans la liste (la rangée − / + passe dessous), une seule pour
  // tout l'écran. Un toucher ailleurs, ou une série cochée, la rend à la série en cours.
  const [serieChoisie, setSerieChoisie] = useState<{ exId: string; setId: string } | null>(null);

  /** valide la série ; renvoie vrai si c'est un record (11 décembre 2026 : le message du bas le dit en liste) */
  const validate = (ex: LiveExercise, index: number): boolean => {
    if (!draft) return false;
    const set = ex.sets[index];
    if (!set || set.reps <= 0) return false;
    // 8 décembre 2026 : une série déjà faite, décochée pour la corriger, se recoche sans repos ni coach
    if (estCorrection(ex.sets, index)) {
      recocher(ex, index);
      return false;
    }
    const h = meilleursDe(ex);
    const earlier = ex.sets.filter((s, i) => s.done && i !== index);
    let record = false;
    if (h && set.weight > 0) {
      const bestW = Math.max(h.bestWeight, ...earlier.map((s) => s.weight));
      const bestE = Math.max(h.bestE1rm, ...earlier.map((s) => epley(s.weight, s.reps)));
      record = set.weight > bestW + 0.001 || epley(set.weight, set.reps) > bestE + 0.01;
    }
    // 3 novembre 2026 : en plaques, le record se compte en plaques (plus de plaques, ou autant et plus de repetitions)
    if (!record && typeof set.plaques === 'number') record = recordPlaquesBattu(reperesDe(indexRep, ex.name).recordPlaques ?? null, earlier.filter((s) => s.type !== 'warmup'), set);
    // 17 novembre 2026 (retour de Houari, 20 kg puis 40 kg affiches) : les series suivantes pas encore faites
    // reprennent les valeurs de celle-ci, qu'il y ait une derniere fois ou non (lib/v2/seances/seriesSaisie.ts)
    // 7 décembre 2026 : une progression prévue par le coach (forme du jour, ressenti) se garde (lib/v2/seance/direct.ts)
    const marquees = ex.sets.map((s, i) => (i === index ? { ...s, done: true, record } : s));
    const recopiees = reporterAvecProgression(marquees, index, pasDeCharge(unite)) ?? reporterSerie(marquees, index);
    // 8 décembre 2026 (Houari : « le coach me dit rajoute 1 de plus, mais mon tableau affiche 10 comme la
    // précédente ») : le coach et le tableau disent la même chose. Coach actif (pas Off, séance en direct) :
    // son verdict sur la série (plus, pile, moins) et ce qu'il annonce pour la suivante, préremplie avec cette
    // valeur (lib/v2/seance/objectifCoach.ts). Ça passe avant le préremplissage choisi dans les réglages (« comme
    // la dernière fois ») : ce réglage décide des valeurs au lancement, le coach ajuste pendant la séance.
    // Coach sur Off : la recopie habituelle, rien de plus.
    const coachActif = niveauCoach !== 'off' && !draft.form && !draft.editId;
    const comparaison = typeof set.plaques === 'number'
      ? (typeof set.prevPlaques === 'number' ? comparerSerie(set.plaques, set.reps, set.prevPlaques, set.prevReps) : null)
      : comparerSerie(set.weight, set.reps, set.prevWeight, set.prevReps);
    const sets = coachActif
      ? coacherApresSerie(recopiees, index, { comparaison, vise: viseeDe(ex.sets, index), secondes: serieEnDuree(sansPrise(ex.name).base, ex.cible) }).sets
      : recopiees;
    update((d) => {
      const exercises = d.exercises.map((e) => (e.id === ex.id ? { ...e, sets } : e));
      // 31 octobre 2026 : superset, A puis B sans repos, le repos apres le dernier puis retour au premier (superset.ts)
      const suite = d.form ? { suivantId: null, repos: true } : apresSerie(exercises, ex.id);
      // seance de programme : le repos prevu pour cet exercice ; drop set suivi d'un autre drop set : pas de repos
      // 30 octobre 2026 : minuteur de repos coupe, pas de repos du tout (lib/v2/seances/minuteurRepos.ts)
      // 17 novembre 2026 : le repos de cet exercice (reposDe, la meme regle que l'ile et la montre)
      const reposSerie = reposApresSerie({ sansRepos: d.sansRepos, pasDeRepos: d.form || ex.sets[index + 1]?.type === 'dropset' || !suite.repos, secondes: reposDe(d, exercises.find((e) => e.id === ex.id) ?? ex), maintenant: Date.now() });
      // 8 décembre 2026 (Houari : « quand je change d'exercice, 30 secondes pour décharger et charger les poids ») :
      // dernière série de l'exercice, le repos propose le temps de changer les poids, ou l'ajoute tout seul
      // (« Toujours ajouter »). Rien après une série qui n'est pas la dernière (lib/v2/seance/changementPoids.ts).
      const chgt = changementApresSerie({ propose: !d.form && proposerChangementPoids(exercises, ex.id, suite.suivantId), setId: set.id, reglage: reglageChgtPoids, ...reposSerie });
      const repos = { restEndsAt: chgt.restEndsAt, restTotal: chgt.restTotal };
      return {
        ...d,
        exercises,
        derniereSerie: Date.now(),
        ...(suite.suivantId ? { currentId: suite.suivantId } : {}),
        ...repos,
        changementPoids: chgt.changementPoids,
        // 8 décembre 2026 : seule cette série, retirée tout de suite, arrête ce repos (lib/v2/seance/correctionRepos.ts)
        derniereValidee: { id: set.id, repos: repos.restEndsAt !== null },
      };
    });
    if (record) {
      setFreshRecord(set.id);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    } else {
      impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
    }
    // 7 décembre 2026 (Hevy) : le son du record en direct, ou le petit son de série s'il est activé
    jouerApresSerie(record).catch(() => {});
    // 3 novembre 2026 : la derniere serie prevue validee, le sticker « validé » arrive avec un rebond
    if (etatExo({ ...ex, sets }).etat === 'valide' && etatExo(ex).etat !== 'valide') setValidePop(ex.id);
    return record;
  };

  /** Enregistre la correction : la serie reste validee, sans repos ni pre-remplissage, la serie en cours ne bouge pas */
  const enregistrerCorrection = () => {
    if (!draft || !correction) return;
    const ex = draft.exercises.find((e) => e.id === correction.exId);
    const avant = ex?.sets.find((x) => x.id === correction.setId);
    if (!ex || !avant) return setCorrection(null);
    const h = meilleursDe(ex);
    const essai = corrigerSerie(ex.sets, correction.setId, correction, h);
    if (!essai) return;
    const { setId, weight, reps, plaques } = correction;
    // 3 novembre 2026 : une serie en plaques se corrige en plaques, son record se compte en plaques
    const recP = typeof plaques === 'number' ? recordPlaquesBattu(reperesDe(indexRep, ex.name).recordPlaques ?? null, ex.sets.filter((x) => x.done && x.id !== setId && x.type !== 'warmup'), { plaques, reps }) : false;
    updateExercise(ex.id, (e) => {
      const l = corrigerSerie(e.sets, setId, { weight, reps }, h)?.sets ?? e.sets;
      // 8 décembre 2026 : les badges « Record battu » restent justes, série après série (lib/v2/seance/recordsSeance.ts)
      return { ...e, sets: typeof plaques === 'number' ? l.map((x) => (x.id === setId ? { ...x, plaques, record: x.record || recP } : x)) : recalculerRecords(l, h) };
    });
    setCorrection(null);
    if ((essai.record || recP) && !avant.record) {
      setFreshRecord(setId);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
      jouerRecordDirect().catch(() => {});
    } else {
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    }
    setSerieCorrigee(setId);
    if (minuteurCorrige.current) clearTimeout(minuteurCorrige.current);
    minuteurCorrige.current = setTimeout(() => setSerieCorrigee(null), DUREE_PASTILLE_MS);
  };

  /**
   * Drop set (26 octobre 2026, retour utilisateur : goupille, changement de charge instantane) : une serie
   * juste apres la derniere faite, charge baissee d'environ 20 %, sans temps de repos quand tu la valides.
   */
  const addDropSet = (ex: LiveExercise) => {
    const faites = ex.sets.filter((x) => x.done);
    const ref = faites[faites.length - 1] ?? ex.sets[0];
    if (!ref) return;
    const pas = unite === 'lb' ? 2.268 : 2.5;
    const charge = ref.weight > 0 ? Math.max(pas, Math.round((ref.weight * 0.8) / pas) * pas) : 0;
    // en plaques : environ 20 % de plaques en moins, au moins une de moins
    const pl = typeof ref.plaques === 'number' && ex.plaques ? Math.max(0, Math.min(ref.plaques - 1, Math.round(ref.plaques * 0.8))) : null;
    const s: LiveSet = pl !== null
      ? { id: uid(), weight: kgDePlaques(pl, ex.plaques?.kgParPlaque), plaques: pl, reps: ref.reps, done: false, type: 'dropset' }
      : { id: uid(), weight: Math.round(charge * 100) / 100, reps: ref.reps, done: false, type: 'dropset' };
    updateExercise(ex.id, (e) => {
      const i = e.sets.findIndex((x) => !x.done);
      const sets = [...e.sets];
      sets.splice(i < 0 ? sets.length : i, 0, s);
      return { ...e, sets, laisse: false };
    });
    // le repos en cours s'arrete : on enchaine tout de suite
    update((d) => ({ ...d, restEndsAt: null }));
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  };

  const addSet = (ex: LiveExercise) => {
    const last = ex.sets[ex.sets.length - 1];
    // 30 octobre 2026 (H3) : la serie d'avant, ou les repetitions de l'objectif si elle n'en a pas
    const s: LiveSet = { id: uid(), ...nouvelleSerie(last, ex.cible?.repsMin ?? ex.objectifReps), done: false, ...(ex.plaques ? { plaques: typeof last?.plaques === 'number' ? last.plaques : 0 } : {}) };
    updateExercise(ex.id, (e) => ({ ...e, sets: [...e.sets, s] }));
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    // chaque ajout se voit, meme deux d'affilee : la pastille repart avec la nouvelle serie
    setSerieAjoutee(s.id);
    if (minuteurAjout.current) clearTimeout(minuteurAjout.current);
    minuteurAjout.current = setTimeout(() => setSerieAjoutee(null), DUREE_PASTILLE_MS);
  };

  /**
   * Fin de seance (16 octobre 2026) : valide d'un coup les series restantes qui ont des repetitions,
   * avec la meme detection de record que la validation une par une, sans lancer de repos.
   */
  const validateAll = () => {
    let anyRecord = false;
    update((d) => ({
      ...d,
      exercises: d.exercises.map((ex) => {
        // exercice laisse : ses series prevues non faites ne sont pas validees
        if (ex.laisse) return ex;
        const h = meilleursDe(ex);
        const sets: LiveSet[] = [];
        for (const s of ex.sets) {
          if (s.done || s.reps <= 0) {
            sets.push(s);
            continue;
          }
          const earlier = sets.filter((x) => x.done);
          let record = false;
          if (h && s.weight > 0) {
            const bestW = Math.max(h.bestWeight, ...earlier.map((x) => x.weight));
            const bestE = Math.max(h.bestE1rm, ...earlier.map((x) => epley(x.weight, x.reps)));
            record = s.weight > bestW + 0.001 || epley(s.weight, s.reps) > bestE + 0.01;
          }
          if (!record && typeof s.plaques === 'number') record = recordPlaquesBattu(reperesDe(indexRep, ex.name).recordPlaques ?? null, earlier.filter((x) => x.type !== 'warmup'), s);
          if (record) anyRecord = true;
          sets.push({ ...s, done: true, record });
        }
        return { ...ex, sets };
      }),
    }));
    // 6 décembre 2026 (Houari : « quand c'est validé, le bouton change de forme et je le sens dans la main ») :
    // toujours la vibration de réussite, et la carte jaune devient verte « Toutes tes séries sont validées »
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    setToutValide(true);
  };
  const [toutValide, setToutValide] = useState(false);
  const [enregistree, setEnregistree] = useState(false);
  useEffect(() => {
    if (!toutValide) return;
    const t = setTimeout(() => setToutValide(false), 2600);
    return () => clearTimeout(t);
  }, [toutValide]);

  /** Ferme la feuille de fin sur le premier exercice qui a une serie a valider */
  const showPending = () => {
    const ex = draft?.exercises.find((e) => seriesRestantes(e) > 0);
    if (ex) update((d) => allerAExercice(d, ex.id));
    setFinishOpen(false);
  };

  /* 30 octobre 2026 (H1) : supprimer une serie d'un geste, sans fenetre ; remplie, « Annuler » quelques secondes.
     Il reste toujours au moins une serie (lib/v2/seances/seriesSaisie.ts). */
  const [annulable, setAnnulable] = useState<{ exId: string; serie: LiveSet; index: number } | null>(null);
  useEffect(() => {
    if (!annulable) return;
    const t = setTimeout(() => setAnnulable(null), 5000);
    return () => clearTimeout(t);
  }, [annulable]);
  const supprimerSerie = (ex: LiveExercise, index: number) => {
    const serie = ex.sets[index];
    if (!serie || ex.sets.length <= 1) return;
    updateExercise(ex.id, (e) => ({ ...e, sets: sansSerie(e.sets, index) }));
    setAnnulable(etatSerie(serie) === 'vide' ? null : { exId: ex.id, serie, index });
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
  };
  const annulerSuppression = () => {
    const a = annulable;
    setAnnulable(null);
    if (a) updateExercise(a.exId, (e) => ({ ...e, sets: remettreSerie(e.sets, a.serie, a.index) }));
  };
  const askSetAction = (ex: LiveExercise, index: number) => supprimerSerie(ex, index);

  /**
   * 12 décembre 2026 (Hevy 3.5.0) : en séance de programme, monter ou descendre un exercice demande une fois
   * « Garder ce nouvel ordre pour les prochaines séances ? ». Oui : l'ordre est gardé pour ce jour du programme, et
   * les changements suivants de la séance aussi. Seulement aujourd'hui : plus de question pour cette séance.
   */
  const [ordreChoix, setOrdreChoix] = useState<null | 'question' | 'garder' | 'aujourdhui'>(null);
  const ordreNoms = draft?.exercises.map((e) => e.name).join('\u0001') ?? '';
  useEffect(() => {
    if (ordreChoix !== 'garder' || !draft?.programme) return;
    void garderOrdre(draft.programme.id, draft.programme.jourId, ordreNoms.split('\u0001'));
  }, [ordreChoix, ordreNoms, draft?.programme?.id, draft?.programme?.jourId]); // eslint-disable-line react-hooks/exhaustive-deps
  const repondreOrdre = (choix: 'garder' | 'aujourdhui') => {
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    setOrdreChoix(choix);
  };

  const moveExercise = (id: string, dir: -1 | 1) => {
    if (draft?.programme && ordreChoix === null) setOrdreChoix('question');
    deplacerExercice(id, dir);
  };
  const deplacerExercice = (id: string, dir: -1 | 1) =>
    update((d) => {
      const i = d.exercises.findIndex((e) => e.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.exercises.length) return d;
      const list = [...d.exercises];
      [list[i], list[j]] = [list[j], list[i]];
      return { ...d, exercises: nettoyerEnchaines(list) };
    });

  // 6 décembre 2026 (règle 1 de la vidéo « app premium ») : plus de fenêtre « Supprimer ? ». L'exercice part tout
  // de suite et « Annuler » reste 5 secondes en bas de l'écran pour le remettre exactement comme avant.
  const removeExercise = (id: string) => {
    const avant = draft?.exercises ?? null;
    const avantId = draft?.currentId ?? null;
    const nomRetire = draft?.exercises.find((e) => e.id === id)?.name;
    setMenuFor(null);
    // revue du 30 octobre 2026 : un cardio retire pendant que son chrono tourne ne sonne plus (cardioFin.ts)
    if (suiteFinCardio(draft?.exercises.find((e) => e.id === id)?.cardio, Date.now(), false).annuler) void annulerFinCardio();
    update((d) => {
      // 31 octobre 2026 : un exercice retire sort d'abord de son superset
      const list = nettoyerEnchaines(delier(d.exercises, id).filter((e) => e.id !== id));
      return { ...d, exercises: list, currentId: d.currentId === id ? list[0]?.id ?? null : d.currentId };
    });
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    montrerToast(
      nomRetire ? traduire('{0} retiré', sansTiret(traduire(nomFr(sansPrise(nomRetire).base)))) : traduire('Exercice retiré'),
      'ok',
      avant ? { libelle: traduire('Annuler'), faire: () => update((d) => ({ ...d, exercises: avant, currentId: avantId })) } : undefined,
    );
  };

  // repos affiche : celui de l'exercice en cours dans un programme, sinon ton reglage
  // (24 octobre 2026 : aussi pour une seance guidee sans programme, « Je choisis mes zones » : la cible decide)
  const guidee = !!draft?.programme || !!draft?.exercises.some((e) => e.cible);
  // 17 novembre 2026 : le repos de l'exercice en cours (reposConseille.ts) ; sans exercice, ton reglage d'avant
  const reposAffiche = draft && current ? reposDe(draft, current) : guidee && !draft?.reposManuel && current?.cible ? current.cible.reposSec : draft?.restSec ?? 90;

  const changeRest = (delta: number) => {
    if (!draft) return;
    const v = Math.min(REPOS_MAX, Math.max(REPOS_MIN, reposAffiche + delta));
    if (current && !current.cardio) {
      // 17 novembre 2026 : ton repos pour cet exercice, garde et repris les fois suivantes
      updateExercise(current.id, (e) => ({ ...e, repos: { sec: v, raison: 'toi' } }));
      setCtxRepos((x) => (x ? { ...x, retenus: avecRetenu(x.retenus, current.name, v) } : x));
      void retenirReposExo(current.name, v);
      return;
    }
    // seance de programme : regle a la main, ton repos remplace celui du programme jusqu'a la fin
    update((d) => ({ ...d, restSec: v, ...(guidee ? { reposManuel: true } : {}) }));
    // dans une seance guidee, le reglage reste pour cette seance : ton repos habituel n'est pas touche
    if (!guidee) saveRestPref(v);
  };

  // Resume pour la feuille de fin
  const summary = useMemo(() => {
    const done = (draft?.exercises ?? []).flatMap((e) => e.sets.filter((s) => s.done));
    // 30 octobre 2026 (H2) : une serie vide est ignoree, elle ne compte pas comme oubliee
    const pending = (draft?.exercises ?? []).reduce((n, e) => n + (e.laisse ? 0 : seriesAFaire(e.sets)), 0);
    // series restantes qui ont des repetitions : les seules que « Tout valider » peut valider
    const pendingValid = (draft?.exercises ?? []).reduce((n, e) => n + (e.laisse ? 0 : e.sets.filter((s) => !s.done && s.reps > 0).length), 0);
    return {
      sets: done.length,
      pending,
      pendingValid,
      // regle unique du tonnage (lib/v2/trainingWeek) : series terminees, charge x repetitions, poids du corps exclu
      tonnage: tonnageOfSets(done.filter((s) => s.type !== 'warmup').map((s) => ({ weight: Number(s.weight) || 0, reps: Number(s.reps) || 0 }))),
      records: done.filter((s) => s.record).length,
    };
  }, [draft]);

  // 24 octobre 2026 : la seance en direct sur l'ecran verrouille et dans la Dynamic Island (lib/v2/widgets/activiteSeance.ts)
  const etatLive = useMemo((): EtatSeance | null => {
    if (!draft || draft.form || draft.editId) return null;
    const cur = draft.exercises.find((e) => e.id === draft.currentId) ?? draft.exercises[0];
    const titre = traduire(draftTitle(draft));
    if (!cur) return { titre, debutMs: draft.startedAt, libelle: titre, finReposMs: null, reposTotalS: 0, ensuite: '' };
    const i = cur.sets.findIndex((x) => !x.done);
    const nom = sansTiret(traduire(nomFr(cur.name)));
    const libelle = i >= 0 ? traduire('{0}, série {1} sur {2}', nom, i + 1, cur.sets.length) : traduire('{0}, bouclé', nom);
    const suivant = i >= 0 ? null : draft.exercises.find((e) => e.id !== cur.id && seriesRestantes(e) > 0);
    const ensuite = i >= 0 ? traduire('Ensuite : {0}, série {1}', nom, i + 1) : suivant ? traduire('Ensuite : {0}', sansTiret(traduire(nomFr(suivant.name)))) : traduire('Dernier effort, bravo');
    // 25 octobre 2026 : boutons « Série faite » et « +15 s » dans la Dynamic Island (lib/v2/seance/actionsIle.ts)
    const textes: TextesIle = {
      serie: traduire('{0}, série {1} sur {2}'),
      ensuite: traduire('Ensuite : {0}, série {1}'),
      ensuiteExo: traduire('Ensuite : {0}'),
      fini: traduire('Séance bouclée'),
      bouton: traduire('Série faite'),
      plus15: traduire('+15 s'),
      reposFini: traduire('Repos terminé'),
    };
    const plan = planIle(draft, textes, (e) => sansTiret(traduire(nomFr(e.name))), rappelIle);
    // 28 octobre 2026 : la charge et les repetitions de la prochaine serie de chaque exercice, pour l'Apple Watch
    const charges = draft.exercises.map((e) => {
      const st = e.sets.find((x) => !x.done) ?? e.sets[e.sets.length - 1];
      // 12 décembre 2026 : ton record sur l'exercice (historique et séries du jour), fêté sur la montre quand tu le bats
      const record = recordExoMontre(meilleursDe(e), e.sets);
      return { kg: Number(st?.weight) || 0, reps: Number(st?.reps) || e.cible?.repsMin || Number(st?.prevReps) || 0, ...(record ? { record } : {}) };
    });
    return { titre, debutMs: draft.startedAt, libelle, finReposMs: draft.restEndsAt ?? null, reposTotalS: draft.restTotal, ensuite, plan, charges };
  }, [draft, rappelIle, hist]); // eslint-disable-line react-hooks/exhaustive-deps
  useActiviteSeance(etatLive);
  /**
   * 11 décembre 2026 (Houari : « les records ne s'affichent plus quand je les note ») : une série validée depuis la
   * Dynamic Island ou la montre n'était jamais comparée à ton record. Elle l'est maintenant (recordsSeance.ts), avec
   * la même fête qu'à l'écran : la vibration de réussite, le son du record et le message du bas.
   */
  const recordsFetes = useRef(new Set<string>());
  const avecRecordsIle = (avant: MuscuDraft, apres: MuscuDraft): MuscuDraft => {
    const t = tamponnerRecords(avant.exercises, apres.exercises, (nom) => meilleursDe(apres.exercises.find((e) => e.name === nom) ?? { name: nom, sets: [] }));
    const neufs = t.records.filter((id) => !recordsFetes.current.has(id));
    if (neufs.length) {
      for (const id of neufs) recordsFetes.current.add(id);
      setTimeout(() => {
        setFreshRecord(neufs[neufs.length - 1]);
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        jouerRecordDirect().catch(() => {});
        montrerToast(`🏆 ${traduire('Nouveau record !')}`, 'ok');
      }, 0);
    }
    return t.records.length ? { ...apres, exercises: t.exercises } : apres;
  };
  // l'écouteur de l'île est posé une fois : il lit toujours la dernière version (l'historique arrive après)
  const avecRecordsIleRef = useRef(avecRecordsIle);
  avecRecordsIleRef.current = avecRecordsIle;
  // les appuis faits dans la Dynamic Island arrivent ici quand l'écran est ouvert (lib/v2/widgets/synchro.ts)
  const draftIle = useRef(draft);
  draftIle.current = draft;
  useEffect(
    () =>
      ecouterActionsIle((actions) => {
        const d = draftIle.current;
        // séance pas encore chargée ou saisie après coup : les appuis vont au brouillon enregistré
        if (!d || d.form || d.editId) return false;
        // 8 décembre 2026 : même règle que Valider dans l'écran pour le temps de changer les poids
        // 11 décembre 2026 : les séries validées depuis l'île ou la montre comptent aussi pour les records
        update((x) => avecRecordsIleRef.current(x, appliquerActionsIle(x, actions, changementPoidsReglage())));
        return true;
      }),
    [update],
  );
  // 7 novembre 2026 : les appuis de la montre arrivés pendant le chargement de la séance (lib/v2/seance/actionsIle.ts)
  const rattrape = useRef(false);
  useEffect(() => {
    if (!draft || draft.form || draft.editId || rattrape.current) return;
    rattrape.current = true;
    const l = prendreActionsHorsEcran(draft.startedAt);
    if (l.length) update((x) => avecRecordsIle(x, appliquerActionsIle(x, l, changementPoidsReglage())));
  }, [!!draft]); // eslint-disable-line react-hooks/exhaustive-deps

  const autoMuscles = useMemo(
    () => Array.from(new Set((draft?.exercises ?? []).filter((e) => e.sets.some((s) => s.done)).map((e) => muscleId(e.muscle)).filter((m): m is string => !!m && MUSCLES.some((x) => x.id === m)))),
    [draft?.exercises],
  );
  const shownMuscles = draft?.muscles ?? autoMuscles;
  const toggleMuscle = (id: string) =>
    update((d) => {
      const cur = d.muscles ?? autoMuscles;
      return { ...d, muscles: cur.includes(id) ? cur.filter((m) => m !== id) : [...cur, id] };
    });
  const setDetails = (patch: Partial<SessionDetails>) => update((d) => (d.details ? { ...d, details: { ...d.details, ...patch } } : d));

  const abandon = () => {
    if (draft?.form) {
      appAlert(draft.editId ? traduire('Quitter sans enregistrer ?') : traduire('Annuler cette saisie ?'), traduire('Tes changements ne seront pas gardés.'), [
        { text: traduire('Rester'), style: 'cancel' },
        { text: traduire('Quitter'), style: 'destructive', onPress: () => { finished.current = true; setFinishOpen(false); void effacerSaisie(draft); router.back(); } },
      ]);
      return;
    }
    notificationAsync(NotificationFeedbackType.Warning).catch(() => {});
    appAlert(traduire('Abandonner la séance ?'), traduire('Rien ne sera enregistré.'), [
      { text: traduire('Continuer la séance'), style: 'cancel' },
      {
        text: traduire('Abandonner'),
        style: 'destructive',
        onPress: async () => {
          finished.current = true;
          setFinishOpen(false);
          mesurerAbandon(draft);
          await clearDraft();
          void annulerFinCardio();
          terminerActiviteSeance();
          router.back();
        },
      },
    ]);
  };

  const save = async () => {
    if (!draft || savingRef.current || saving || (summary.sets === 0 && !draft.form)) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const records: SeanceRecord[] = [];
      const exercises: Exercise[] = draft.exercises
        .map((e) => {
          const done = e.sets.filter((s) => s.done);
          if (done.length === 0) return null;
          // 3 novembre 2026 : une serie en plaques garde ses plaques ; son weight reste en kilos (0 sans poids de plaque)
          const setsData = done.map((s) => ({ weight: s.weight, reps: s.reps, ...(s.type ? { type: s.type } : {}), ...(typeof s.plaques === 'number' ? { plaques: s.plaques } : {}) }));
          const best = bestSet(setsData)!;
          const recs = done.filter((s) => s.record);
          if (recs.length > 0) {
            const top = [...recs].sort((a, b) => epley(b.weight, b.reps) - epley(a.weight, a.reps))[0];
            const h = meilleursDe(e);
            const topP = recs.filter((s) => typeof s.plaques === 'number').sort((a, b) => (b.plaques! - a.plaques!) || (b.reps - a.reps))[0];
            if (topP && !(top.weight > 0)) records.push({ name: e.name, weight: 0, reps: topP.reps, kind: 'charge', plaques: topP.plaques });
            else records.push({ name: e.name, weight: top.weight, reps: top.reps, kind: h && top.weight > h.bestWeight ? 'charge' : 'max' });
          }
          const out: Exercise = { ...(e.orig ?? {}), name: e.name, muscle_group: e.muscle, weight: best.weight, reps: best.reps, sets: setsData.length, setsData };
          // 1er novembre 2026 : lié au suivant (superset, crunch puis roue), gardé pour que l'app apprenne tes habitudes
          if (e.enchaine) (out as Exercise & { enchaine?: true }).enchaine = true;
          else delete (out as Exercise & { enchaine?: true }).enchaine;
          // 3 novembre 2026 : l'exercice note en plaques, et le poids d'une plaque seulement si tu l'as donne (plaques.ts)
          const enP = out as Exercise & { unite_charge?: 'plaques'; kg_par_plaque?: number };
          if (setsData.some((s) => typeof s.plaques === 'number')) {
            enP.unite_charge = 'plaques';
            if (e.plaques?.kgParPlaque) enP.kg_par_plaque = e.plaques.kgParPlaque;
            else delete enP.kg_par_plaque;
          } else {
            delete enP.unite_charge;
            delete enP.kg_par_plaque;
          }
          // la note, et pour le cardio la duree reelle (minutes) et la distance (lib/v2/seances/exerciceEnregistre.ts)
          return completerExercice(out, e, done[0]?.reps ?? 0);
        })
        .filter((e): e is Exercise => e !== null);

      const start = new Date(draft.startedAt);
      const muscles = draft.muscles ?? autoMuscles;
      const det = draft.details;
      finished.current = true;
      const result = await saveSeance(
        {
          ...(det ? trainingFromDetails(det) : {}),
          sport: draft.sport,
          date: draft.form && det ? det.date : isoDay(start),
          start_time: draft.form && det ? timeOf(det.startMin) : hhmm(start),
          duration_minutes: draft.form && det ? det.duration : Math.max(1, Math.round(Math.floor((Date.now() - draft.startedAt) / 1000) / 60)),
          exercises: exercises.length ? exercises : undefined,
          muscles: muscles.length ? muscles.join(',') : undefined,
          notes: draft.notes.trim() || undefined,
          intensity: draft.intensity ?? undefined,
          source: 'manual',
          // 7 novembre 2026 : les kcal mesurees par la montre sur le cardio repris (source 'appareil' ou 'sante')
          ...(!draft.editId ? kcalDesCardiosMontre(draft.exercises) ?? {} : {}),
        },
        { slotId: draft.slotId, title: draft.editId ? getSportName(draft.sport) : draftTitle(draft), records, editId: draft.editId, methode: 'live' },
      );
      setFinishOpen(false);
      // 26 octobre 2026 : la seance est enregistree, le brouillon part tout de suite (sinon, app fermee juste
      // apres, elle reapparaissait « en cours » et pouvait etre enregistree deux fois)
      if (!draft.form) await clearDraft();
      else void effacerSaisie(draft);
      void annulerFinCardio();
      // 7 décembre 2026 : d'où vient la séance, pour « Dernière fois dans ce programme » (preremplissage.ts)
      if (!draft.editId) void retenirOrigine(result.id, cadreDe(draft));
      if (draft.programme && !draft.editId) await marquerJourFait(draft.programme.id, draft.programme.jourId, result.id, draft.form && det ? det.date : undefined).catch(() => {});
      if (draft.maSeance && !draft.editId && exercises.length > 0) await marquerFaite(draft.maSeance, draft.form && det ? det.date : undefined).catch(() => {});
      if (draft.editId) {
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        router.back();
        return;
      }
      terminerActiviteSeance();
      // 6 décembre 2026 : le bouton devient « Séance enregistrée ✓ » et la main le sent, puis l'écran de fin s'ouvre
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
      setEnregistree(true);
      await new Promise((r) => setTimeout(r, 550));
      router.replace({ pathname: '/seance/fin' as any, params: { id: String(result.id), ...(draft.maSeance ? { maSeance: draft.maSeance } : {}) } });
    } catch (err) {
      finished.current = false;
      logger.error('Enregistrement de la seance impossible', err);
      appAlert(traduire('Oups'), traduire('La séance n’a pas pu être enregistrée. Elle reste en cours, réessaie.'));
      savingRef.current = false;
      setSaving(false);
    }
  };

  // hors programme : la meme double progression que les programmes (calcul garde en memoire, pas a chaque seconde)
  const libreNom = current && !current.cible && !draft?.editId ? current.name : null;
  const libre = useMemo(() => (libreNom ? proposerLibre(seancesDeLExo(toutesSeances, libreNom, 2), libreNom) : null), [libreNom, toutesSeances]);
  // 5 décembre 2026 : le coach scientifique, une ligne sous l'exercice (lib/v2/coach/coachPartout.ts) : la dernière
  // fois, puis la charge à tenter ou la répétition à aller chercher ; rien si l'historique est trop court
  const coachNom = current && !current.cardio && !current.plaques && !draft?.editId && !draft?.form ? current.name : null;
  const coachCible = current?.cible;
  const coachMuscle = current?.muscle;
  const coachProgramme = draft?.programme?.id ?? null;
  const coachInfo = useMemo(() => {
    if (!coachNom) return null;
    const dernieres = seancesDeLExo(toutesSeances, coachNom, 4);
    const progObjectif = (coachProgramme ? programmeParId(coachProgramme)?.objectif : null) ?? ctxRepos?.programme ?? null;
    const objectif = objectifCoach({ objectifs: objectifsDuProfil(ctxRepos?.onboarding ?? []), programme: progObjectif });
    const base = { nom: coachNom, dernieres, unite, pasPile: unite === 'lb' ? null : petitPasDe(petitsPas, coachNom), objectif };
    if (coachCible) {
      if (coachCible.secondes) return null;
      const raison = coachCible.raison === 'allegee' ? 'legere' : coachCible.raison ?? 'premiere';
      const conseil = conseilExo({ ...base, programme: { raison, nouvelleCharge: coachCible.nouvelleCharge, repsMax: coachCible.repsMax } });
      return conseil ? { conseil, dernieres, haut: coachCible.repsMax } : null;
    }
    const fourchette = ctxRepos ? repsConseillees(coachNom, coachMuscle, objectifRepos({ programme: ctxRepos.programme, onboarding: ctxRepos.onboarding })) : null;
    const conseil = conseilExo({ ...base, fourchette });
    return conseil ? { conseil, dernieres, haut: fourchette?.max ?? null } : null;
  }, [coachNom, coachCible, coachMuscle, coachProgramme, toutesSeances, ctxRepos, unite, petitsPas]);
  const coachExo = coachInfo?.conseil ?? null;
  // 5 décembre 2026 (assistant) : « Pourquoi ? » sous la ligne du coach, la raison sur tes vrais chiffres (pourquoiCoach.ts)
  const [pourquoiCoach, setPourquoiCoach] = useState<RaisonCoach | null>(null);
  // 28 octobre 2026 : coach vocal, une voix dans les écouteurs (lib/v2/coachVocal)
  useCoachVocal(draft, toutesSeances, femme);
  // 2 novembre 2026 : record, max de la derniere fois et cran en haut de l'exercice (lib/v2/seances/reperesExo.ts)
  const indexRep = useMemo(() => indexReperes(toutesSeances as unknown as Parameters<typeof indexReperes>[0]), [toutesSeances]);
  const grandEcran = useGrandEcran();

  if (!draft) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, justifyContent: 'center', paddingHorizontal: 20 }}>
        <Stack.Screen options={{ gestureEnabled: !!ouvertureRatee }} />
        {ouvertureRatee ? (
          <EtatVide
            sticker="kabu_pardon"
            titre={traduire('La séance n’a pas pu s’ouvrir')}
            texte={traduire('Rien n’est perdu : tes séances enregistrées sont intactes. Reviens en arrière et relance la.')}
            action={{ libelle: traduire('Revenir'), onPress: () => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never)) }}
          />
        ) : null}
      </View>
    );
  }

  const title = draftTitle(draft);
  const restOn = !!draft.restEndsAt;
  // en direct : la barre d'action fixe du bas (valider, exercice suivant, terminer) prend sa place
  const cardioActif = !!current?.cardio && activeIndex >= 0;
  // 7 décembre 2026 : pendant l'étape d'échauffement, ses propres boutons ; la barre revient au premier exercice
  const modeListe = !draft.form && vueListe && !!current;
  // 14 décembre 2026 : les exercices pas finis, ceux dépassés sans être faits, et ceux passés au dessus de l'écran
  const idEnCoursListe = modeListe ? exerciceEnCoursListe(draft.exercises, current?.id ?? null) : null;
  const restantsSeance = exosRestants(draft.exercises);
  const oubliesListe = modeListe ? exosOublies(draft.exercises, idEnCoursListe) : new Set<string>();
  const rappelHaut = modeListe ? rappelRestants(restantsSeance, auDessus) : [];
  const nomCourt = (r: ExoRestant) => sansTiret(traduire(nomFr(sansPrise(r.name).base)));
  const listeManque = (l: readonly ExoRestant[]) => l.map((r) => (r.etat === 'partiel' ? `${nomCourt(r)} (${traduire('{0} sur {1} séries', r.faites, r.total)})` : nomCourt(r))).join(', ');
  /** Va à un exercice pas fait : il devient l'exercice en cours, la page s'y pose */
  const allerVers = (id: string) => {
    update((d) => allerAExercice(d, id));
    if (!vueListe) setVueListe(true);
    allerEnHautDe(id);
  };
  /** « Ouvrir le cardio » : un exercice de musculation pas fait le dit avant (Y aller, ou Plus tard et le cardio s'ouvre) */
  const ouvrirCardio = (id: string) => {
    const ouvrir = () => { update((d) => allerAExercice(d, id)); setVueListe(false); };
    const manque = exosRestants(draft.exercises, { muscu: true });
    if (!manque.length) return ouvrir();
    appAlert(
      traduire('Tu n’as pas fait : {0}', listeManque(manque)),
      manque.length > 1 ? traduire('Tu les fais avant le cardio ?') : traduire('Tu le fais avant le cardio ?'),
      [
        { text: traduire('Plus tard'), style: 'cancel', onPress: ouvrir },
        { text: traduire('Y aller'), style: 'primary', onPress: () => allerVers(manque[0].id) },
      ],
    );
  };
  /** « Terminer » : ce qui manque est listé avant (Y aller, ou Terminer quand même) */
  const demanderFin = () => {
    const manque = draft.form ? [] : restantsSeance;
    if (!manque.length) return setFinishOpen(true);
    appAlert(
      traduire('Tu n’as pas fait : {0}', listeManque(manque)),
      manque.length > 1 ? traduire('Tu les fais avant de terminer ?') : traduire('Tu le fais avant de terminer ?'),
      [
        { text: traduire('Terminer quand même'), style: 'cancel', onPress: () => setFinishOpen(true) },
        { text: traduire('Y aller'), style: 'primary', onPress: () => allerVers(manque[0].id) },
      ],
    );
  };
  /** Supprimer un exercice pas fait (ou pas fini) se confirme d'un toucher ; un exercice fait part tout de suite */
  const supprimerExercice = (ex: LiveExercise) => {
    setMenuFor(null);
    const etat = etatExoListe(ex);
    if (etat === 'fini' || !ex.sets.some((x) => x.type !== 'warmup')) return removeExercise(ex.id);
    appAlert(
      traduire('Supprimer {0} ?', sansTiret(traduire(nomFr(sansPrise(ex.name).base)))),
      etat === 'partiel' ? traduire('Tu ne l’as pas fini.') : traduire('Tu ne l’as pas encore fait.'),
      [
        { text: traduire('Garder'), style: 'cancel' },
        { text: traduire('Supprimer'), style: 'destructive', onPress: () => removeExercise(ex.id) },
      ],
    );
  };
  // 14 décembre 2026 : ton but (profil, programme de force), pour dire pourquoi l'objectif de répétitions
  const butReps = butDeObjectif(objectifCoach({ objectifs: objectifsDuProfil(ctxRepos?.onboarding ?? []), programme: (draft.programme?.id ? programmeParId(draft.programme.id)?.objectif : null) ?? ctxRepos?.programme ?? null }));
  const barreOn = !draft.form && !restOn && !cardioActif && !(vueFocus && etapeEchauffement) && !modeListe;
  // 7 décembre 2026 (Houari : « en validant ma série, ça m'a fait sauter tout en bas de la page ») : en liste, la marge du
  // bas ne bouge plus avec le repos. Avant elle passait de 30 à 420 points au début du repos et revenait à 30 à sa fin :
  // la page perdait 390 points d'un coup, et iOS la ramenait en butée, tout en bas. Elle garde maintenant la place
  // de la barre de repos réduite, que le repos soit lancé ou non (le grand repos est une fenêtre par dessus).
  const bottomSpace = insets.bottom + (modeListe ? 116 : restOn ? (draft.form ? 110 : 420) : barreOn ? 130 : 30);
  const hCurrent = current ? hist.map.get(normName(current.name)) : undefined;
  const repTous = current ? reperesDe(indexRep, current.name) : null;
  // 3 novembre 2026 : exercice en plaques, record et derniere fois en plaques (jamais les kilos d'un autre jour)
  const enPlaques = !!current?.plaques;
  const rep = repTous && enPlaques
    ? {
        record: repTous.recordPlaques ? { weight: 0, reps: repTous.recordPlaques.reps, plaques: repTous.recordPlaques.plaques } : null,
        derniere: repTous.dernierePlaques ? { date: repTous.dernierePlaques.date, max: { weight: 0, reps: repTous.dernierePlaques.max.reps, plaques: repTous.dernierePlaques.max.plaques } } : null,
      }
    : repTous;
  const chargeRepere = (r: { weight: number; reps: number; plaques?: number }) => (r.plaques ? libellePlaques(r.plaques) : r.weight > 0 ? libelleCharge(r.weight, unite) : traduire('{0} répétitions', r.reps));
  const recordNeuf = !!rep?.record && !!current && !draft.form && (enPlaques ? recordPlaquesBattuEnSeance(repTous?.recordPlaques, current.sets) : recordBattu(rep.record, current.sets));
  // 30 octobre 2026 (C) : l'objectif de series de l'exercice (lib/v2/seances/objectifExo.ts)
  const objectif = current ? objectifExo(current) : null;
  // objectif atteint en direct : l'exercice est boucle, une serie ajoutee en plus reste possible sans etre poussee
  const enPlus = !draft.form && !!objectif?.atteint && activeIndex >= 0;
  const currentDone = current ? (current.sets.length > 0 && current.sets.every((s) => s.done)) || enPlus : false;
  // 3 novembre 2026 (Houari) : validé seulement si toutes les series prevues sont faites (lib/v2/seances/etatExo.ts).
  // Il en manque (serie sautee, ou supprimee sous l'objectif) : avertissement et serie mise en evidence.
  const etatCourant = current && !current.cardio ? etatExo(current) : null;
  const derniereFaite = current ? current.sets.reduce((m, s, i) => (s.done ? i : m), -1) : -1;
  const manqueVisible = !!etatCourant && etatCourant.etat === 'incomplet' && (draft.form || activeIndex < 0 || etatCourant.indexManquants.some((i) => i < derniereFaite));
  const serieManquante = (i: number) => manqueVisible && !!etatCourant?.indexManquants.includes(i);
  basMasque.current = Math.max(0, bottomSpace - 14);
  // 26 octobre 2026 : un exercice laisse (passe apres au moins une serie) n'est plus repropose
  // 31 octobre 2026 : la regle est dans lib/v2/seances/cardioSeance.ts (testee : abdos en superset, puis le cardio)
  const nextEx = current ? exerciceSuivant(draft.exercises, current.id) : undefined;
  // 1er décembre 2026 : exercice au poids du corps (« Poids du corps » au lieu de 0 kg)
  const pdcEnCours = !!current && (current.cible?.raison === 'poids_du_corps' || (seFaitAvec(current.name, 'corps') && !seFaitAvec(current.name, 'machine')));
  // 1er décembre 2026, Houari : un bravo à chaque exercice terminé, puis on passe au suivant
  const finis = draft.exercises.filter((e) => e.sets.length > 0 && e.sets.every((x) => x.done)).length;
  const menuEx = draft.exercises.find((e) => e.id === menuFor) ?? null;
  const noteEx = draft.exercises.find((e) => e.id === noteFor) ?? null;
  const priseEx = draft.exercises.find((e) => e.id === priseFor) ?? null;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ gestureEnabled: false }} />

      {/* En-tete : retour (la seance reste en cours), titre, chrono, Terminer */}
      <View style={{ paddingTop: Math.max(insets.top, 24) + 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {draft.form ? (
          <Pressable onPress={abandon} accessibilityRole="button" accessibilityLabel={traduire("Fermer sans enregistrer")} style={[carteBlanche(c.surface, c.divider), { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }]}>
            <Icon name="close" size={18} strokeWidth={2.6} />
          </Pressable>
        ) : (
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={traduire("Réduire, la séance reste en cours")} style={[carteBlanche(c.surface, c.divider), { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }]}>
            <Icon name="down" size={20} strokeWidth={2.6} />
          </Pressable>
        )}
        {draft.form && draft.details ? (
          <Pressable onPress={() => setFinishOpen(true)} accessibilityRole="button" accessibilityLabel={traduire("Changer le jour et la durée")} style={{ flex: 1 }}>
            <Ink size={14} weight="bold" color={c.textSecondary} numberOfLines={1}>{draft.editId ? traduire('Modifier ta séance') : title}</Ink>
            <Ink size={22} weight="black" tight numberOfLines={1}>{dayLabel(draft.details.date)}, {fmtMinutes(draft.details.duration)}</Ink>
          </Pressable>
        ) : (
          <View style={{ flex: 1 }}>
            <Ink size={15} weight="extraBold" color={c.textSecondary} numberOfLines={2}>{traduire(title)}</Ink>
          </View>
        )}
        {/* 7 décembre 2026 : l'écran qui ne s'éteint pas, à côté du coach vocal */}
        {!draft.form ? <BoutonEcranAllume /> : null}
        {!draft.form ? <BoutonCoachVocal /> : null}
        <BoutonPrincipal onPress={demanderFin} hauteur={46} rayon={16} compact tailleTexte={15} lignes={1} label={draft.form ? traduire('Enregistrer') : traduire('Terminer')} />
      </View>

      <FicheExercice exo={apercu?.fiche ?? null} onClose={() => setApercu(null)}>
        {/* 7 décembre 2026 (Houari : « voir la suite pendant le repos sans changer d'exercice ») : revenir est l'action
            principale ; changer d'exercice reste possible, en second */}
        {apercu && apercu.id !== current?.id ? (
          <View style={{ gap: 8 }}>
            <Pressable onPress={() => setApercu(null)} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 54, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.accentText : c.primary })}>
              <Ink size={16} weight="black" color={c.onPrimary}>{traduire('Revenir à ma série')}</Ink>
            </Pressable>
            <Ink size={12.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Ton exercice en cours ne change pas.')}</Ink>
            <Pressable onPress={() => { const id = apercu.id; setApercu(null); update((d) => allerAExercice(d, id)); }} accessibilityRole="button" hitSlop={6} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Faire cet exercice maintenant')}</Ink>
            </Pressable>
          </View>
        ) : null}
      </FicheExercice>
      <Modal visible={!!bravo} transparent animationType="fade" onRequestClose={() => setBravo(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(10,14,30,0.45)', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <View style={[carteBlanche(c.surface, c.divider), { width: '100%', maxWidth: 380, padding: 24, alignItems: 'center', gap: 10 }]}>
            <Ink size={44}>🎉</Ink>
            <Ink size={26} weight="black" tight style={{ textAlign: 'center' }}>{traduire('Bravo !')}</Ink>
            <Ink size={16} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>
              {bravo && bravo.n === 1 ? traduire('Premier exercice terminé.') : traduire('{0} exercices sur {1} terminés.', bravo?.n ?? 0, bravo?.total ?? 0)}
            </Ink>
            <Pressable
              onPress={() => {
                setBravo(null);
                if (!draft || !current) return;
                const suite = exerciceSuivant(draft.exercises, current.id);
                if (suite) update((d) => allerAExercice(d, suite.id));
              }}
              accessibilityRole="button"
              style={({ pressed }) => ({ marginTop: 8, alignSelf: 'stretch', minHeight: 54, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.accentText : c.primary })}
            >
              <Ink size={16} weight="black" color={c.onPrimary}>{traduire('Exercice suivant')}</Ink>
            </Pressable>
            <Pressable onPress={() => setBravo(null)} accessibilityRole="button" hitSlop={8} style={{ minHeight: 40, justifyContent: 'center' }}>
              <Ink size={14} weight="extraBold" color={c.textSecondary}>{traduire('Rester sur cet exercice')}</Ink>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 30 novembre 2026 (Houari : « un gros chrono au milieu, et combien d'exercices il me reste ») */}
      {!draft.form ? (
        <View style={{ alignItems: 'center', marginTop: 8, gap: 6 }}>
          {/* 1er décembre 2026 : la vidéo de l'exercice en cours toujours visible en haut, à côté du chrono */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <ChronoSeance debut={draft.startedAt} taille={vueFocus ? 30 : 52} />
          </View>
          {vueFocus ? null : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center', paddingHorizontal: 16 }}>
            <PastilleDebut debut={draft.startedAt} onPress={ouvrirDebut} />
            {draft.exercises.length > 0 ? (() => {
              const reste = draft.exercises.filter((e) => !(e.sets.length > 0 && e.sets.every((s) => s.done))).length;
              // 1er décembre 2026 : la place de l'exercice en cours, plus parlant que les exercices pas encore finis
              const rang = Math.max(1, draft.exercises.findIndex((e) => e.id === current?.id) + 1);
              return (
                <View style={{ minHeight: 28, paddingHorizontal: 10, borderRadius: 11, justifyContent: 'center', backgroundColor: c.accentTint }}>
                  <Ink size={13} weight="extraBold" color={c.accent} numberOfLines={1}>
                    {reste === 0 ? traduire('Tous les exercices sont faits') : rang === draft.exercises.length ? traduire('Dernier exercice') : traduire('Exercice {0} sur {1}', rang, draft.exercises.length)}
                  </Ink>
                </View>
              );
            })() : null}
          </View>}
        </View>
      ) : null}

      {/* Avancement : une barre par exercice (pas en liste : tout est déjà sous tes yeux) */}
      {draft.exercises.length > 0 && !modeListe ? (
        <View style={{ flexDirection: 'row', gap: 5, paddingHorizontal: 16, marginTop: 10 }} accessibilityLabel={traduire("Exercice {0} sur {1}", draft.exercises.indexOf(current!) + 1, draft.exercises.length)}>
          {draft.exercises.map((e) => {
            const isCur = e.id === current?.id;
            const all = e.sets.length > 0 && e.sets.every((s) => s.done);
            return (
              <Pressable key={e.id} onPress={() => update((d) => allerAExercice(d, e.id))} accessibilityLabel={traduire("Aller à {0}", e.name)} style={{ flex: 1, paddingVertical: 8 }}>
                <View style={{ height: 5, borderRadius: 3, backgroundColor: isCur ? c.detail : all ? c.onPrimary : c.fillSubtle }} />
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <ScrollView ref={scrollRef} onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; majAuDessus(); }} onContentSizeChange={(_w, h) => { contenuH.current = h; }} scrollEventThrottle={32} onLayout={(e) => { vueH.current = e.nativeEvent.layout.height; const y = e.nativeEvent.layout.y; if (y !== hautListe) setHautListe(y); }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottomSpace, gap: 12 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}>
        {!draft.form && !vueListe && current ? (
          <Pressable onPress={() => setVueListe(true)} accessibilityRole="button" accessibilityLabel={traduire('Tous les exercices')} hitSlop={6} style={({ pressed }) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: pressed ? c.border : c.accentTint })}>
            <Icon name="back" size={14} color={c.accentText} strokeWidth={2.6} />
            <Ink size={13.5} weight="extraBold" color={c.accentText}>{traduire('Tous les exercices')}</Ink>
          </Pressable>
        ) : null}
        {!current ? (
          <EmptyStart
            image={sportImage(draft.sport, femme, 1)}
            recent={hist.recent.map((k) => hist.map.get(k)!).filter((h) => h && !ecartes.has(sansPrise(h.name).base)).slice(0, 8)}
            onPick={(h) => addExercise(h.name, h.muscle)}
            onLibrary={() => setPickerOpen(true)}
          />
        ) : modeListe ? (
          // 7 décembre 2026 : la séance en une liste, comme Hevy. Chaque exercice : sa vignette et son nom (un toucher
          // ouvre la fiche et la vidéo), ses séries en tableau, la coche. Rien d'autre à apprendre.
          // Un toucher ailleurs que sur un bouton rend la rangée − / + à la série en cours.
          <Pressable accessible={false} disabled={!serieChoisie} onPress={() => setSerieChoisie(null)} onLayout={(ev) => { listeY.current = ev.nativeEvent.layout.y; }} style={{ gap: 14 }}>
            {etapeEchauffement ? (() => {
              const exM = draft.exercises.find((e) => e.sets.some((x) => x.type === 'warmup')) ?? null;
              return (
                <CarteEchauffement
                  e={etapeEchauffement}
                  libelleFait={traduire('Échauffement fini, on attaque')}
                  libellePasser={traduire('Passer l’échauffement')}
                  onFait={() => update((d) => ({ ...d, echauffement: 'fait', exercises: d.exercises.map((e) => ({ ...e, sets: e.sets.map((x) => (x.type === 'warmup' ? { ...x, done: true } : x)) })) }))}
                  onPasser={() => update((d) => ({ ...d, echauffement: 'passe', exercises: d.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => x.type !== 'warmup' || x.done) })) }))}
                >
                  {exM ? <MonteeEchauffement nom={sansTiret(traduire(nomFr(sansPrise(exM.name).base)))} sets={exM.sets.filter((x) => x.type === 'warmup')} unite={unite} onCocher={(id, fait) => setValue(exM.id, id, { done: fait })} /> : null}
                </CarteEchauffement>
              );
            })() : null}
            {draft.exercises.map((e, _k, tous) => {
              // 7 décembre 2026 (Houari : « l'exercice en cours, agrandis le pour qu'on voie où on en est ») : l'exercice en
              // cours (celui ouvert s'il n'est pas fini, sinon le premier pas fini) a une carte plus grande et encadrée
              // (la même règle vise la carte au retour du repos : lib/v2/seances/retourExoEnCours.ts)
              const idEnCours = exerciceEnCoursListe(tous, current?.id ?? null);
              const enCoursE = e.id === idEnCours;
              const travailE = e.sets.filter((x) => x.type !== 'warmup');
              const faitesE = travailE.filter((x) => x.done).length;
              const fini = travailE.length > 0 && faitesE === travailE.length;
              const actifE = e.sets.findIndex((x) => !x.done && x.type !== 'warmup');
              const titre = sansTiret(traduire(nomFr(sansPrise(e.name).base)));
              // 11 décembre 2026 (Houari, après sa séance : « quand un exercice est fini, je suis perdu dans la liste ») :
              // l'exercice fini se voit en vert, avec une coche, et se replie en une ligne ; un toucher le rouvre
              const avE = avancementSeries(e.sets);
              const replie = fini && !e.cardio && !finisOuverts.includes(e.id);
              const vertFini = theme.isDark ? '#3FAF74' : '#2E9E5B';
              const fondFini = theme.isDark ? 'rgba(143,224,180,0.10)' : '#F1FAF4';
              // 14 décembre 2026 : dépassé sans être fini, il garde un contour orange doux et « Pas encore fait »
              const oublie = !enCoursE && !fini && oubliesListe.has(e.id);
              const orangeDoux = theme.isDark ? '#F0A58C' : '#F2A07B';
              return (
                <View key={e.id} onLayout={(ev) => { cartesListe.current[e.id] = { y: ev.nativeEvent.layout.y, h: ev.nativeEvent.layout.height }; }} style={[carteBlanche(c.surface, c.divider), { padding: enCoursE ? 14 : 12, gap: 10, borderRadius: 24 }, enCoursE ? { borderWidth: 2.5, borderColor: c.accent, shadowColor: c.accent, shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 } : fini ? { backgroundColor: fondFini, borderWidth: 1.5, borderColor: vertFini } : oublie ? { borderWidth: 2, borderColor: orangeDoux } : null]}>
                  {enCoursE ? (
                    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: c.accent }}>
                      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFFFF' }} />
                      <Ink size={11} weight="black" color="#FFFFFF" style={{ letterSpacing: 1 }}>{traduire('EN COURS')}</Ink>
                    </View>
                  ) : oublie ? (
                    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: ton('peche').fond }}>
                      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: orangeDoux }} />
                      <Ink size={11.5} weight="black" color={ton('peche').encre}>{traduire('Pas encore fait')}</Ink>
                    </View>
                  ) : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Pressable onPress={() => ouvrirApercu(e)} accessibilityRole="button" accessibilityLabel={traduire('Voir {0}', titre)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: enCoursE ? 12 : 10 }}>
                      <View>
                        <VignetteExo nom={sansPrise(e.name).base} muscle={e.muscle} cardio={!!e.cardio} taille={enCoursE ? 84 : fini ? 42 : 50} />
                        {fini ? (
                          <View style={{ position: 'absolute', right: -6, bottom: -6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: vertFini, borderWidth: 2, borderColor: c.surface }}>
                            <Icon name="check" size={13} color="#FFFFFF" strokeWidth={3.4} />
                          </View>
                        ) : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Ink size={enCoursE ? 21 : fini ? 14.5 : 16} weight="black" color={fini ? vertFini : c.accentText} numberOfLines={2}>{titre}</Ink>
                        <Ink size={12.5} weight={fini ? 'extraBold' : 'bold'} color={fini ? vertFini : c.textSecondary}>
                          {e.cardio ? traduire('Cardio') : fini ? `✓ ${traduire('Terminé · {0} séries', faitesE)}` : enCoursE ? traduire('Repos {0}', fmtClock(reposDe(draft, e))) : traduire('{0} sur {1} séries · repos {2}', faitesE, travailE.length, fmtClock(reposDe(draft, e)))}
                        </Ink>
                        {/* 14 décembre 2026 : le record à battre, celui qui fait passer la case en or */}
                        {!e.cardio && !fini && !e.plaques && hist.map.get(normName(e.name))?.meilleureSerie ? (
                          <Ink size={12} weight="extraBold" color={theme.isDark ? '#E8C66A' : '#A87A0C'} numberOfLines={1}>{`🏆 ${traduire('Record : {0}', setLabel(hist.map.get(normName(e.name))!.meilleureSerie!, unite))}`}</Ink>
                        ) : null}
                      </View>
                    </Pressable>
                    <Pressable onPress={() => setMenuFor(e.id)} accessibilityRole="button" accessibilityLabel={traduire("Options de l'exercice")} hitSlop={6} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.border : c.fillSoft })}>
                      <Icon name="more" size={18} color={c.textSecondary} />
                    </Pressable>
                  </View>
                  {/* 11 décembre 2026 (Houari : « je ne vois pas à quelle série j'en suis, ni combien je dois en faire ») :
                      « Série 2 sur 4 » en gros et une pastille par série, sur l'exercice en cours (en plus petit sur les autres) */}
                  {!e.cardio && !fini && avE.total > 0 ? <PastillesSeries av={avE} grand={enCoursE} /> : null}
                  {/* exercice fini, replié : une ligne verte, un toucher montre ses séries pour corriger */}
                  {replie ? (
                    <Pressable
                      onPress={() => { selectionAsync().catch(() => {}); setFinisOuverts((l) => [...l, e.id]); }}
                      accessibilityRole="button"
                      accessibilityLabel={traduire('Voir les séries')}
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 4, opacity: pressed ? 0.7 : 1 })}
                    >
                      <View style={{ flex: 1, flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                        {avE.pastilles.map((p, k) => (
                          <View key={k} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: p === 'record' ? '#D9A21B' : vertFini }} />
                        ))}
                      </View>
                      <Ink size={13} weight="extraBold" color={vertFini}>{traduire('Voir les séries')}</Ink>
                      <Icon name="down" size={14} color={vertFini} strokeWidth={2.6} sticker={false} />
                    </Pressable>
                  ) : null}
                  {/* 11 décembre 2026 (Houari : « les crans ont disparu ») : en liste aussi, le cran de la machine ou de la
                      poulie, prérempli avec celui de la dernière fois (lib/v2/seances/reglagesMachine.ts) */}
                  {!e.cardio && !replie ? (() => {
                    const typeE = machineDe(machinesEnMemoire(), sansPrise(e.name).base) ? 'ouvert' : typeReglage(e.name);
                    const hauteurE = libelleHauteurPoulie(e.name);
                    const avantE = cranAvant(cransAvant, e.name);
                    const valeurE = e.cran !== undefined ? e.cran : avantE;
                    if (typeE === 'aucun' && valeurE == null && !hauteurE) return null;
                    const ouvertE = typeE !== 'aucun' || valeurE != null || !!hauteurE || reglageOuvert.includes(e.id);
                    if (!ouvertE) {
                      return (
                        <Pressable onPress={() => setReglageOuvert((l) => [...l, e.id])} accessibilityRole="button" hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 4 }}>
                          <StickerSinon nom="reglage_machine" taille={24} />
                          <Ink size={13} weight="extraBold" color={c.textSecondary}>{traduire('Noter le réglage de la machine')}</Ink>
                        </Pressable>
                      );
                    }
                    return (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: c.fillSoft }}>
                        <StickerSinon nom="reglage_machine" taille={30} />
                        <View style={{ flex: 1 }}>
                          <Ink size={14} weight="extraBold">{traduire('Cran de la machine')}</Ink>
                          {avantE != null ? (
                            <Ink size={12} weight="extraBold" color={c.accentText}>{traduire('Dernière fois : cran {0}', avantE)}</Ink>
                          ) : hauteurE ? (
                            <Ink size={12} weight="bold" color={c.accentText} numberOfLines={2}>{traduire(hauteurE)}</Ink>
                          ) : (
                            <Ink size={12} weight="bold" color={c.textMuted}>{traduire('Note le, il sera là la prochaine fois')}</Ink>
                          )}
                        </View>
                        <Stepper value={valeurE ?? 0} step={1} min={0} max={CRAN_MAX} unit={traduire('cran')} size={18} button={36} format={(v) => (v > 0 ? traduire('cran {0}', v) : traduire('Aucun'))} onChange={(v) => changerCran(e, v)} />
                      </View>
                    );
                  })() : null}
                  {/* 7 décembre 2026 (Houari : « lourd avec 8, ou je me concentre sur les répétitions ? Les utilisateurs aussi, il
                      faut les guider ») : l'objectif de répétitions, et comment choisir sa charge, à un toucher */}
                  {!e.cardio && !fini && e.cible && e.cible.repsMax > 0 ? (
                    // 14 décembre 2026 (Houari : « dis pourquoi selon mon but ») : la fourchette et pourquoi, selon ton but ;
                    // un toucher ouvre les 4 buts, le tien en avant (lib/v2/seance/butRepetitions.ts)
                    <Pressable
                      onPress={() => setButsFor({ repsMin: e.cible!.repsMin, repsMax: e.cible!.repsMax })}
                      accessibilityRole="button"
                      accessibilityLabel={`${traduire(phraseBandeau(butReps, e.cible.repsMin, e.cible.repsMax), e.cible.repsMin, e.cible.repsMax)} ${traduire(LIGNE_RESERVE)}`}
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: pressed ? c.border : ton('creme').fond })}
                    >
                      <Ink size={15}>🎯</Ink>
                      <View style={{ flex: 1 }}>
                        <Ink size={13.5} weight="black" color={ton('creme').encre}>{traduire(phraseBandeau(butReps, e.cible.repsMin, e.cible.repsMax), e.cible.repsMin, e.cible.repsMax)}</Ink>
                        <Ink size={12} weight="bold" color={ton('creme').encre} style={{ opacity: 0.85 }}>{traduire(LIGNE_RESERVE)}</Ink>
                      </View>
                      <Icon name="chevron" size={14} color={ton('creme').encre} strokeWidth={2.6} sticker={false} />
                    </Pressable>
                  ) : null}
                  {e.notes && !replie ? <Ink size={13} color={c.textSecondary} numberOfLines={2} style={{ paddingHorizontal: 4 }}>{e.notes}</Ink> : null}
                  {replie ? null : e.cardio ? (
                    <BoutonPrincipal label={traduire('Ouvrir le cardio')} hauteur={50} rayon={16} tailleTexte={15} onPress={() => ouvrirCardio(e.id)} />
                  ) : (
                    <ListeSeries
                      nom={sansPrise(e.name).base}
                      enDuree={!e.cardio && serieEnDuree(sansPrise(e.name).base, e.cible) ? { cible: e.cible } : null}
                      sets={e.sets}
                      activeIndex={actifE}
                      aValider={enCoursE}
                      meilleurs={meilleursDe(e)}
                      unite={unite}
                      pas={pasDeCharge(unite)}
                      onModifier={(id, patch) => modifierSerie(e.id, id, patch)}
                      choisie={serieChoisie?.exId === e.id ? serieChoisie.setId : null}
                      onChoisir={(id) => setSerieChoisie(id ? { exId: e.id, setId: id } : null)}
                      onAjouter={() => addSet(e)}
                      onCocher={(i) => {
                        setSerieChoisie(null);
                        // 8 décembre 2026 : une série déjà faite qu'on recoche après correction ne déplace ni
                        // l'exercice en cours, ni la page, ni le repos (lib/v2/seance/correctionRepos.ts)
                        if (estCorrection(e.sets, i)) {
                          recocher(e, i);
                          const idC = e.sets[i]?.id;
                          const numC = e.sets.filter((x, j) => j <= i && x.type !== 'warmup').length;
                          if (idC) montrerToast(traduire('Série {0} corrigée', numC), 'ok', { libelle: traduire('Annuler'), faire: () => decocher(e.id, idC) });
                          return;
                        }
                        update((d) => allerAExercice(d, e.id));
                        const estRecordE = validate(e, i);
                        // l'exercice est fini : la page se pose doucement en haut du suivant (sinon elle ne bouge pas)
                        if (e.sets.every((x, j) => j === i || x.type === 'warmup' || x.done)) {
                          const suivant = draft.exercises.find((x) => x.id !== e.id && !(!x.cardio && x.sets.some((y) => y.type !== 'warmup') && x.sets.every((y) => y.type === 'warmup' || y.done)));
                          if (suivant) allerEnHautDe(suivant.id);
                        }
                        // 7 décembre 2026 (Houari : « il valide sans faire exprès ») : une validation se rattrape d'un toucher
                        const idSerie = e.sets[i]?.id;
                        // 11 décembre 2026 (Houari : « les records ne s'affichent plus ») : un record se dit aussi en bas
                        if (idSerie) montrerToast(estRecordE ? `🏆 ${traduire('Nouveau record !')}` : traduire('Série validée'), 'ok', { libelle: traduire('Annuler'), faire: () => decocher(e.id, idSerie) });
                      }}
                      onDecocher={(id) => decocher(e.id, id, 'coche')}
                    />
                  )}
                  {fini && !e.cardio && !replie ? (
                    <Pressable onPress={() => setFinisOuverts((l) => l.filter((x) => x !== e.id))} accessibilityRole="button" hitSlop={6} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 12 }}>
                      <Icon name="up" size={14} color={vertFini} strokeWidth={2.6} sticker={false} />
                      <Ink size={13} weight="extraBold" color={vertFini}>{traduire('Replier')}</Ink>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            <Pressable onPress={() => setPickerOpen(true)} accessibilityRole="button" accessibilityLabel={traduire('Ajouter un exercice')} style={({ pressed }) => ({ minHeight: 54, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: pressed ? c.border : c.accentTint })}>
              <Icon name="plus" size={18} color={c.accentText} strokeWidth={2.6} />
              <Ink size={15} weight="extraBold" color={c.accentText}>{traduire('Ajouter un exercice')}</Ink>
            </Pressable>
            <BoutonPrincipal label={traduire('Terminer la séance')} onPress={demanderFin} />
          </Pressable>
        ) : vueFocus ? (
          (() => {
            // 6 décembre 2026 (Houari : « voir la vidéo et en même temps noter le poids ») : l'écran focus tient sur un
            // seul écran : le nom, la vidéo, tes séries, les kilos et les répétitions côte à côte, la phrase du coach.
            // « Valider la série » et la suite restent dans la barre du bas.
            const s = current.sets[activeIndex];
            const travail = current.sets.filter((x) => x.type !== 'warmup');
            const label = s.type === 'warmup'
              ? traduire('Échauffement {0} sur {1}', current.sets.slice(0, activeIndex + 1).filter((x) => x.type === 'warmup').length, current.sets.filter((x) => x.type === 'warmup').length)
              : traduire('Série {0} sur {1}', travail.indexOf(s) + 1, travail.length);
            // 7 décembre 2026 (maquette validée par Houari) : la suite de ta séance en vignettes, ta forme du jour, l'objectif
            const suiteExos: ExoSuite[] = draft.exercises
              .filter((e) => e.id !== current.id && !(e.sets.length > 0 && e.sets.every((x) => x.done)))
              .map((e) => {
                const total = e.sets.filter((x) => x.type !== 'warmup').length;
                const prochaine = e.sets.find((x) => !x.done && x.type !== 'warmup');
                return { id: e.id, nom: sansPrise(e.name).base, titre: sansTiret(traduire(nomFr(sansPrise(e.name).base))), muscle: e.muscle, cardio: !!e.cardio, detail: e.cardio ? undefined : prochaine ? traduire('{0} séries, {1}', total, setLabel(prochaine, unite)) : undefined };
              });
            const voirExo = (id: string) => { const e = draft.exercises.find((x) => x.id === id); if (e) ouvrirApercu(e); };
            if (etapeEchauffement) {
              // l'échauffement, une étape à part avant le premier exercice : les mouvements, puis tes séries de montée
              const exM = draft.exercises.find((e) => e.sets.some((x) => x.type === 'warmup')) ?? null;
              return (
                <View style={{ gap: 14 }}>
                  <CarteEchauffement
                    e={etapeEchauffement}
                    libelleFait={traduire('Échauffement fini, on attaque')}
                    libellePasser={traduire('Passer l’échauffement')}
                    onFait={() => update((d) => ({ ...d, echauffement: 'fait', exercises: d.exercises.map((e) => ({ ...e, sets: e.sets.map((x) => (x.type === 'warmup' ? { ...x, done: true } : x)) })) }))}
                    onPasser={() => update((d) => ({ ...d, echauffement: 'passe', exercises: d.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => x.type !== 'warmup' || x.done) })) }))}
                  >
                    {exM ? <MonteeEchauffement nom={sansTiret(traduire(nomFr(sansPrise(exM.name).base)))} sets={exM.sets.filter((x) => x.type === 'warmup')} unite={unite} onCocher={(id, fait) => setValue(exM.id, id, { done: fait })} /> : null}
                  </CarteEchauffement>
                  <SuiteSeance exos={draft.exercises.map((e) => ({ id: e.id, nom: sansPrise(e.name).base, titre: sansTiret(traduire(nomFr(sansPrise(e.name).base))), muscle: e.muscle, cardio: !!e.cardio }))} onVoir={voirExo} />
                </View>
              );
            }
            const cibleJour = current.cible;
            const nbTravail = travail.length;
            const objectifJour = cibleJour
              ? cibleJour.secondes
                ? traduire('Aujourd’hui : {0} séries de {1} à {2} secondes.', nbTravail, cibleJour.repsMin, cibleJour.repsMax)
                : cibleJour.repsMin === cibleJour.repsMax
                  ? traduire('Aujourd’hui : {0} séries de {1} répétitions.', nbTravail, cibleJour.repsMin)
                  : traduire('Aujourd’hui : {0} séries de {1} à {2} répétitions.', nbTravail, cibleJour.repsMin, cibleJour.repsMax)
              : null;
            const conseilJour = coachExo && !enPlaques && !current.sets.some((x) => x.done && x.type !== 'warmup') ? phraseConseilExo(coachExo, unite) : null;
            const changerForme = (f: Forme) => update((d) => ({ ...d, forme: f, exercises: d.exercises.map((e) => (e.cardio ? e : { ...e, sets: appliquerForme(e.sets, f, pasDeCharge(unite)) })) }));
            return (
              <View style={{ gap: 10 }}>
                {draft.exercises.length > 1 ? (
                  // 7 décembre 2026 (Houari : « j'ai mis exercice suivant sans faire exprès, je n'arrive pas à revenir ») :
                  // « Précédent » à côté du numéro de l'exercice
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
                    <Ink size={12.5} weight="black" color={c.accent} style={{ flex: 1, letterSpacing: 0.6 }}>{traduire('EXERCICE {0} SUR {1}', draft.exercises.indexOf(current) + 1, draft.exercises.length)}</Ink>
                    {draft.exercises.indexOf(current) > 0 ? (
                      <Pressable
                        onPress={() => { const prec = draft.exercises[draft.exercises.indexOf(current) - 1]; if (prec) { selectionAsync().catch(() => {}); update((d) => allerAExercice(d, prec.id)); } }}
                        accessibilityRole="button"
                        accessibilityLabel={traduire('Exercice précédent')}
                        hitSlop={8}
                        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: pressed ? c.border : c.fillSoft })}
                      >
                        <Icon name="back" size={13} color={c.accentText} strokeWidth={2.6} />
                        <Ink size={12.5} weight="extraBold" color={c.accentText}>{traduire('Précédent')}</Ink>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
                  <Ink size={22} weight="black" tight numberOfLines={2} style={{ flex: 1 }}>{sansTiret(traduire(nomFr(sansPrise(current.name).base)))}</Ink>
                  <Pressable onPress={() => ouvrirApercu(current)} accessibilityRole="button" accessibilityLabel={traduire('Conseils et technique')} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.accentTint })}>
                    <Ink size={17} weight="black" color={c.accentText}>i</Ink>
                  </Pressable>
                </View>

                {aUneVideo(sansPrise(current.name).base) ? (
                  <Pressable onPress={() => ouvrirApercu(current)} accessibilityRole="button" accessibilityLabel={traduire('Vidéo de l’exercice, toucher pour les conseils')}>
                    <VideoExo nom={sansPrise(current.name).base} hauteur={Math.round(Math.max(hVideo, Math.min(largeurEcran - 32, hauteurEcran * 0.42)))} arrondi={24} />
                  </Pressable>
                ) : null}

                {/* 7 décembre 2026 : le coach en direct, l'objectif du jour, ta forme (les charges suivent), sa phrase du moment */}
                <CoachEnDirect draft={draft} femme={femme} unite={unite} sports={sportsCoach} objectif={[objectifJour, conseilJour].filter(Boolean).join(' ') || null} onForme={changerForme} />

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
                  <Ink size={13.5} weight="black" color={s.type === 'warmup' ? ton('peche').encre : c.accent}>{label}</Ink>
                  <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
                    {current.sets.map((x, k) => (
                      <View key={x.id} style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: x.done ? (theme.isDark ? '#8FE0B4' : '#1C6B45') : k === activeIndex ? c.accent : c.fillSoft }} />
                    ))}
                  </View>
                </View>

                <Reanimated.View key={s.id} entering={FadeInDown.duration(260)} style={{ flexDirection: 'row', borderRadius: 24, backgroundColor: c.surface, paddingVertical: 12, paddingHorizontal: 8 }}>
                  <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                    {choixUnite(current, true)}
                    {current.plaques ? (
                      <Stepper value={s.plaques ?? 0} step={1} max={PLAQUES_MAX} unit={traduire('plaques')} size={32} button={44} onChange={(v) => setValue(current.id, s.id, { plaques: v, weight: kgDePlaques(v, current.plaques?.kgParPlaque) })} />
                    ) : (
                      <Stepper value={saisieDepuisKg(s.weight, unite)} step={lb ? 2 : 1} fine={0.1} saut={lb ? 20 : 10} max={lb ? 1100 : 500} decimals unit={lb ? traduire('livres') : traduire('kilos')} size={32} button={44} onChange={(v) => setValue(current.id, s.id, { weight: kgDepuisSaisie(v, unite) })} />
                    )}
                  </View>
                  <View style={{ width: 1, marginVertical: 6, backgroundColor: c.divider }} />
                  <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                    <View style={{ height: 24, justifyContent: 'center' }}>
                      <Ink size={11.5} weight="black" color={c.textSecondary} style={{ letterSpacing: 0.8 }}>{traduire('RÉPÉTITIONS')}</Ink>
                    </View>
                    <Stepper value={s.reps} step={1} max={200} unit={traduire('répétitions')} size={32} button={44} onChange={(v) => setValue(current.id, s.id, { reps: v })} />
                  </View>
                </Reanimated.View>

                {/* 7 décembre 2026 (Houari : « je n'ai plus accès au cran, c'était ce qui faisait la différence ») : dans l'écran
                    focus aussi, le cran de la machine, la hauteur de poulie, le repos, l'objectif et ta note, en une carte compacte */}
                {(() => {
                  const type = machineDe(machinesEnMemoire(), sansPrise(current.name).base) ? 'ouvert' : typeReglage(current.name);
                  const hauteur = libelleHauteurPoulie(current.name);
                  const avant = cranAvant(cransAvant, current.name);
                  const valeur = current.cran !== undefined ? current.cran : avant;
                  const avecCran = type !== 'aucun' || valeur != null || reglageOuvert.includes(current.id);
                  const avecRepos = minuteurOn !== false && !!current.repos;
                  const cible = current.cible;
                  const ligne = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, minHeight: 44 };
                  const sep = { height: 1, backgroundColor: c.divider };
                  return (
                    <View style={[carteBlanche(c.surface, c.divider), { paddingVertical: 6, paddingHorizontal: 14, gap: 4 }]}>
                      {avecCran ? (
                        <View style={ligne}>
                          <StickerSinon nom="reglage_machine" taille={30} />
                          <View style={{ flex: 1 }}>
                            <Ink size={14} weight="extraBold">{traduire('Cran de la machine')}</Ink>
                            {avant != null ? <Ink size={12} weight="extraBold" color={c.accentText}>{traduire('Dernière fois : cran {0}', avant)}</Ink> : hauteur ? <Ink size={12} weight="bold" color={c.accentText}>{traduire(hauteur)}</Ink> : null}
                          </View>
                          <Stepper value={valeur ?? 0} step={1} min={0} max={CRAN_MAX} unit={traduire('cran')} size={18} button={36} format={(v) => (v > 0 ? traduire('cran {0}', v) : traduire('Aucun'))} onChange={(v) => changerCran(current, v)} />
                        </View>
                      ) : (
                        <Pressable onPress={() => setReglageOuvert((l) => [...l, current.id])} accessibilityRole="button" style={[ligne, { minHeight: 40 }]}>
                          <StickerSinon nom="reglage_machine" taille={26} />
                          <Ink size={13.5} weight="extraBold" color={c.textSecondary} style={{ flex: 1 }}>{hauteur ? traduire(hauteur) : traduire('Noter le réglage de la machine')}</Ink>
                        </Pressable>
                      )}
                      {avecRepos ? (
                        <>
                          <View style={sep} />
                          <View style={ligne}>
                            <Icon name="clock" size={20} color={c.textSecondary} />
                            <View style={{ flex: 1 }}>
                              <Ink size={14} weight="extraBold">{traduire('Repos {0}', libelleDureeRepos(reposAffiche))}</Ink>
                              {cible ? (
                                <Ink size={12} weight="extraBold" color={c.accent}>
                                  {cible.secondes ? traduire('Objectif : {0} à {1} secondes', cible.repsMin, cible.repsMax) : cible.repsMin === cible.repsMax ? traduire('Objectif : {0} répétitions', cible.repsMin) : traduire('Objectif : {0} à {1} répétitions', cible.repsMin, cible.repsMax)}
                                </Ink>
                              ) : null}
                            </View>
                            <Pressable onPress={() => changeRest(-15)} accessibilityLabel={traduire('Moins 15 secondes de repos')} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 19, backgroundColor: pressed ? c.border : c.fillSoft, alignItems: 'center', justifyContent: 'center' })}>
                              <Icon name="minus" size={15} strokeWidth={2.8} />
                            </Pressable>
                            <Pressable onPress={() => changeRest(15)} accessibilityLabel={traduire('Plus 15 secondes de repos')} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 19, backgroundColor: pressed ? c.border : c.fillSoft, alignItems: 'center', justifyContent: 'center' })}>
                              <Icon name="plus" size={15} strokeWidth={2.8} />
                            </Pressable>
                          </View>
                        </>
                      ) : null}
                      <View style={sep} />
                      <Pressable onPress={() => setNoteFor(current.id)} accessibilityRole="button" style={[ligne, { minHeight: 40 }]}>
                        <Icon name="pencil" size={18} color={c.textSecondary} />
                        <Ink size={13.5} weight={current.notes ? 'bold' : 'extraBold'} color={current.notes ? c.ink : c.textSecondary} numberOfLines={2} style={{ flex: 1 }}>{current.notes ? current.notes : traduire('Ajouter une note')}</Ink>
                      </Pressable>
                    </View>
                  );
                })()}

                {/* 7 décembre 2026 : tes séries de travail conseillées, modifiables, jamais mélangées à l'échauffement */}
                <ListeSeries
                  nom={sansPrise(current.name).base}
                  enDuree={!current.cardio && serieEnDuree(sansPrise(current.name).base, current.cible) ? { cible: current.cible } : null}
                  sets={current.sets}
                  activeIndex={activeIndex}
                  meilleurs={meilleursDe(current)}
                  unite={unite}
                  pas={pasDeCharge(unite)}
                  onModifier={(id, patch) => modifierSerie(current.id, id, patch)}
                  onAjouter={() => addSet(current)}
                  onCocher={(i) => validate(current, i)}
                  // 7 décembre 2026 (Houari : « j'ai validé sans faire exprès, je ne peux pas revenir en arrière ») :
                  // la coche se retire, la série redevient à faire, et le repos lancé par erreur s'arrête
                  // 8 décembre 2026 : une ancienne série se décoche pour être corrigée, le repos en cours continue
                  onDecocher={(id) => decocher(current.id, id, 'coche')}
                />

                {/* 7 décembre 2026 : la suite de ta séance ; un toucher ouvre l'aperçu, ton exercice en cours ne change pas */}
                <SuiteSeance exos={suiteExos} onVoir={voirExo} />

              </View>
            );
          })()
        ) : (
          <>
            {/* 7 novembre 2026 : un cardio de la séance est sur ta montre, mais tu es sur un autre exercice */}
            {banniere && banniere.exoId !== current.id && banniere.w.activite ? (
              <BanniereMontre
                texte={phraseBanniere(banniere.w.activite, banniere.w.dureeSec)}
                onOui={() => {
                  const b = banniere;
                  update((d) => allerAExercice(d, b.exoId));
                  appliquerMontre(b.exoId, b.w);
                }}
                onNon={ignorerBanniere}
              />
            ) : null}
            {etapeEchauffement ? (
              <CarteEchauffement e={etapeEchauffement} onFait={() => update((d) => ({ ...d, echauffement: 'fait' }))} onPasser={() => update((d) => ({ ...d, echauffement: 'passe' }))} />
            ) : null}
            {etapeEtirements ? (
              <CarteEtirements e={etapeEtirements} onFait={() => update((d) => ({ ...d, etirements: 'fait' }))} onPasser={() => update((d) => ({ ...d, etirements: 'passe' }))} />
            ) : null}
            {/* 25 octobre 2026 : le coach en direct, une phrase qui change à chaque moment (lib/v2/seance/coachSeance.ts) */}
            <CoachDirect draft={draft} femme={femme} unite={unite} sports={sportsCoach} />
            {/* 31 octobre 2026 : superset ou circuit en cours, les exercices lies et celui ou tu en es (superset.ts) */}
            {draft.form ? null : <EnTeteSuperset exercises={draft.exercises} currentId={current.id} onAller={(id) => update((d) => ({ ...d, currentId: id }))} />}
            <View onLayout={(e) => { carteY.current = e.nativeEvent.layout.y; }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 4, marginTop: 4 }}>
              <View style={{ flex: 1, gap: 4 }}>
                {draft.exercises.length > 1 ? (
                  <Ink size={13} weight="extraBold" color={c.accent}>{traduire('EXERCICE {0} SUR {1}', draft.exercises.indexOf(current) + 1, draft.exercises.length)}</Ink>
                ) : null}
                <Ink size={30} weight="black" tight>{sansTiret(traduire(current.name))}</Ink>
                {/* 2 novembre 2026 (Houari) : ton record, le max de la derniere fois et le cran, cote a cote sous le nom.
                    Deux lignes au plus, rien de coupe : le record et le cran (courts) d'abord, puis « Dernière fois ». */}
                {current.cardio || !rep ? null : (
                  <>
                    {!rep.record && !rep.derniere ? (
                      <Ink size={14} color={c.textSecondary}>{enPlaques ? traduire('Première fois en plaques sur cet exercice. Ce que tu fais aujourd’hui devient ta référence.') : traduire('Première fois sur cet exercice. Ce que tu fais aujourd’hui devient ta référence.')}</Ink>
                    ) : null}
                  </>
                )}
                {libre && !enPlaques && !coachExo ? (
                  <Ink size={13} weight="bold" color={libre.raison === 'monte' ? c.accent : c.textSecondary}>
                    {libre.raison === 'monte'
                      ? lb
                        ? traduire('{0} répétitions sur toutes tes séries deux fois de suite : essaie {1} livres aujourd’hui.', libre.reps, fmtNum(saisieDepuisKg(libre.charge, unite)))
                        : traduire('{0} répétitions sur toutes tes séries deux fois de suite : essaie {1} kilos aujourd’hui.', libre.reps, fmtNum(saisieDepuisKg(libre.charge, unite)))
                      : lb
                        ? traduire('Objectif du jour : {0} répétitions sur chaque série à {1} livres.', libre.reps, fmtNum(saisieDepuisKg(libre.charge, unite)))
                        : traduire('Objectif du jour : {0} répétitions sur chaque série à {1} kilos.', libre.reps, fmtNum(saisieDepuisKg(libre.charge, unite)))}
                  </Ink>
                ) : null}
                {/* 30 octobre 2026 (E) : machine occupee, pas dans ta salle, ou qui te fait mal ; 31 octobre 2026 : « Changer »,
                    une autre machine ou une recherche par nom, aussi apres une serie faite (elle reste sur l'exercice d'origine) */}
                {!draft.form && (current.cardio ? !current.sets.some((x) => x.done) : activeIndex >= 0) ? (
                  <Pressable onPress={() => ouvrirRemplacer(current)} accessibilityRole="button" accessibilityLabel={traduire('Changer {0}', sansTiret(traduire(nomFr(current.name))))} hitSlop={8} style={{ alignSelf: 'flex-start', minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <StickerOuIcone sticker="refresh" icon="sync" size={22} />
                    <Ink size={13} weight="extraBold" color={c.accentText}>{traduire('Changer')}</Ink>
                  </Pressable>
                ) : null}
              </View>
              <Pressable onPress={() => setMenuFor(current.id)} accessibilityRole="button" accessibilityLabel={traduire("Options de l'exercice")} style={[carteBlanche(c.surface, c.divider), { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }]}>
                <Icon name="more" size={20} />
              </Pressable>
            </View>

            {/* 4 décembre 2026 (Houari : « tout est important, même le cran ») : tes repères en pleine largeur, puis le cran,
                avant la vidéo : ton record, ta meilleure série de la dernière fois et sa date, toutes tes séries de ce jour là */}
            {!vueFocus && !draft.form && !current.cardio && rep ? (
              <CarteReperes
                grand={grandEcran}
                record={rep.record ? { valeur: chargeRepere(rep.record), neuf: recordNeuf } : null}
                derniere={rep.derniere ? { max: setLabel(rep.derniere.max, unite), date: rep.derniere.date } : null}
                series={!enPlaques && rep.derniere && hCurrent && hCurrent.lastDate === rep.derniere.date.slice(0, 10) ? (hCurrent.travail ?? hCurrent.lastSets).map((x) => setLabel(x, unite)) : []}
              />
            ) : null}

            {/* 5 décembre 2026 : le coach, une ligne pour cet exercice (double progression, Plotkin 2022) */}
            {coachExo && !draft.form && !enPlaques ? (
              <View style={[carteBlanche(c.surface, c.divider), { marginHorizontal: 4, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                <StickerSinon nom="coach" taille={36} />
                <View style={{ flex: 1, gap: 6 }}>
                  <TexteColore texte={phraseConseilExo(coachExo, unite)} taille={14.5} couleur={c.ink} style={{ lineHeight: 20 }} />
                  {coachInfo ? <LienPourquoi onPress={() => setPourquoiCoach(pourquoiConseilExo(coachExo, { dernieres: coachInfo.dernieres, haut: coachInfo.haut, unite }))} /> : null}
                </View>
              </View>
            ) : null}
            <FeuillePourquoiCoach raison={pourquoiCoach} onClose={() => setPourquoiCoach(null)} />

            {/* 30 octobre 2026 (D) : le cran de la machine ou de la poulie, et la hauteur de la poulie quand elle est standard */}
            {(() => {
              if (draft.form || current.cardio) return null;
              // 31 octobre 2026 : une de tes machines (machinesPerso.ts) a toujours son reglage
              const type = machineDe(machinesEnMemoire(), sansPrise(current.name).base) ? 'ouvert' : typeReglage(current.name);
              const hauteur = libelleHauteurPoulie(current.name);
              const avant = cranAvant(cransAvant, current.name);
              const valeur = current.cran !== undefined ? current.cran : avant;
              if (type === 'aucun' && valeur == null && !hauteur) return null;
              // 6 décembre 2026 (Houari : « des exercices ont des crans et tu me le proposes pas ») : ouvert dès qu'une machine ou une poulie peut servir
              const ouvert = type !== 'aucun' || valeur != null || !!hauteur || reglageOuvert.includes(current.id);
              if (!ouvert) {
                return (
                  <Pressable onPress={() => setReglageOuvert((l) => [...l, current.id])} accessibilityRole="button" hitSlop={6} style={{ alignSelf: 'flex-start', marginHorizontal: 4, minHeight: 36, justifyContent: 'center' }}>
                    <Ink size={13} weight="extraBold" color={c.textSecondary}>{traduire('Noter le réglage de la machine')}</Ink>
                  </Pressable>
                );
              }
              return (
                <View style={[carteBlanche(c.surface, c.divider), { marginHorizontal: 4, paddingVertical: 10, paddingHorizontal: 14, gap: 6 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <StickerSinon nom="reglage_machine" taille={36} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Ink size={15} weight="extraBold">{traduire('Cran de la machine')}</Ink>
                      {avant != null ? <Ink size={13} weight="extraBold" color={c.accentText}>{traduire('Dernière fois : cran {0}', avant)}</Ink> : <Ink size={12} weight="bold" color={c.textMuted}>{traduire('Note le, il sera là la prochaine fois')}</Ink>}
                    </View>
                    <Stepper value={valeur ?? 0} step={1} min={0} max={CRAN_MAX} unit={traduire('cran')} size={20} button={38} format={(v) => (v > 0 ? traduire('cran {0}', v) : traduire('Aucun'))} onChange={(v) => changerCran(current, v)} />
                  </View>
                  {hauteur ? <Ink size={13} weight="bold" color={c.accentText}>{traduire(hauteur)}</Ink> : null}
                </View>
              );
            })()}

            {/* 1er décembre 2026 : une seule vidéo, en grand sous le nom de l'exercice ; la toucher ouvre la fiche */}
            {!vueFocus && aUneVideo(sansPrise(current.name).base) ? (
              <Pressable onPress={() => ouvrirApercu(current)} accessibilityRole="button" accessibilityLabel={traduire('Vidéo de l’exercice')}>
                <VideoExo nom={sansPrise(current.name).base} hauteur={230} arrondi={22} style={{ marginHorizontal: 4 }} />
              </Pressable>
            ) : null}

            {/* 30 octobre 2026 : position, mouvement, à éviter, en trois lignes (lib/v2/programmes/explications.ts) */}
            {!vueFocus ? <GuideExo nom={sansPrise(current.name).base} sansVideo style={{ marginHorizontal: 4 }} /> : null}

            {/* 17 novembre 2026 : repos conseille pour cet exercice et son pourquoi, reglable ici (reposConseille.ts) */}
            {!vueFocus && !draft.form && minuteurOn !== false && current.repos && !current.cardio ? (
              <View style={[carteBlanche(c.surface, c.divider), { marginHorizontal: 4, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
                <Icon name="clock" size={20} color={c.textSecondary} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Ink size={15} weight="extraBold">{titreRepos({ sec: reposAffiche, raison: current.repos.raison })}</Ink>
                  <Ink size={12} weight="bold" color={c.textMuted}>{raisonRepos(current.repos.raison)}</Ink>
                  {/* 1er décembre 2026 : quand tu changes le repos, le conseil reste écrit, avec de quoi y revenir */}
                  {current.repos.raison === 'toi' && ctxRepos ? (() => {
                    const obj = objectifRepos({ programme: (draft.programme ? programmeParId(draft.programme.id)?.objectif : null) ?? ctxRepos.programme, onboarding: ctxRepos.onboarding });
                    const conseil = reposConseille({ nom: current.name, muscle: current.muscle, objectif: obj, reposProgramme: current.cible?.reposSec, reposDefaut: reposFixe });
                    if (conseil.sec === reposAffiche) return null;
                    return (
                      <Pressable onPress={() => { updateExercise(current.id, (e) => ({ ...e, repos: conseil })); setCtxRepos((x) => (x ? { ...x, retenus: avecRetenu(x.retenus, current.name, conseil.sec) } : x)); void retenirReposExo(current.name, conseil.sec); }} accessibilityRole="button" hitSlop={6}>
                        <Ink size={13} weight="extraBold" color={c.accentText}>{conseil.raison === 'defaut' ? traduire('Par défaut : {0}, touche pour y revenir', libelleDureeRepos(conseil.sec)) : traduire('Conseillé : {0}, touche pour y revenir', libelleDureeRepos(conseil.sec))}</Ink>
                      </Pressable>
                    );
                  })() : null}
                  {/* 30 novembre 2026 : sans programme, les répétitions conseillées selon ton objectif (reposConseille.ts) */}
                  {!current.cible && ctxRepos ? (() => {
                    const obj = objectifRepos({ programme: ctxRepos.programme, onboarding: ctxRepos.onboarding });
                    const r = repsConseillees(current.name, current.muscle, obj);
                    return r ? <Ink size={13} weight="extraBold" color={c.accent}>{phraseReps(r, obj)}</Ink> : null;
                  })() : null}
                </View>
                <Pressable onPress={() => changeRest(-15)} accessibilityLabel={traduire("Moins 15 secondes de repos")} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: pressed ? c.border : c.fillSoft, alignItems: 'center', justifyContent: 'center' })}>
                  <Icon name="minus" size={16} strokeWidth={2.8} />
                </Pressable>
                <Pressable onPress={() => changeRest(15)} accessibilityLabel={traduire("Plus 15 secondes de repos")} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: pressed ? c.border : c.fillSoft, alignItems: 'center', justifyContent: 'center' })}>
                  <Icon name="plus" size={16} strokeWidth={2.8} />
                </Pressable>
              </View>
            ) : null}

            {!vueFocus && current.cible ? (
              <View style={{ marginHorizontal: 4, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.accentTint, gap: 3 }}>
                <Ink size={13} weight="extraBold" color={c.accent}>
                  {current.cible.secondes
                    ? traduire('Objectif : tenir {0} à {1} secondes. Note les secondes dans la colonne Répétitions.', current.cible.repsMin, current.cible.repsMax)
                    : current.cible.repsMin === current.cible.repsMax
                    ? traduire('Objectif : {0} répétitions', current.cible.repsMin)
                    : traduire('Objectif : {0} à {1} répétitions', current.cible.repsMin, current.cible.repsMax)}
                </Ink>
                {current.cible.raison === 'monte' && current.cible.nouvelleCharge && !enPlaques && !coachExo ? (
                  <Ink size={13} color={c.textSecondary}>{lb ? traduire('Haut de la fourchette deux fois de suite : on monte à {0} livres.', fmtNum(saisieDepuisKg(current.cible.nouvelleCharge, unite))) : traduire('Haut de la fourchette deux fois de suite : on monte à {0} kilos.', fmtNum(saisieDepuisKg(current.cible.nouvelleCharge, unite)))}</Ink>
                ) : current.cible.raison === 'garde' && !coachExo ? (
                  <Ink size={13} color={c.textSecondary}>{traduire('Même charge que la dernière fois, vise une répétition de plus.')}</Ink>
                ) : current.cible.raison === 'allegee' ? (
                  <Ink size={13} color={c.textSecondary}>{traduire('Séance allégée : moitié moins de séries, même charge. Tu récupères sans perdre tes acquis.')}</Ink>
                ) : current.cible.raison === 'legere' ? (
                  <Ink size={13} color={c.textSecondary}>{traduire('Semaine légère : moitié moins de séries, même charge. Ton corps récupère pour repartir plus fort.')}</Ink>
                ) : current.cible.raison === 'poids_du_corps' ? (
                  <Ink size={13} color={c.textSecondary}>{current.cible.secondes ? traduire('Vise quelques secondes de plus que la dernière fois.') : traduire('Au poids du corps : vise une répétition de plus que la dernière fois.')}</Ink>
                ) : current.cible.raison === 'variante' ? (
                  <Ink size={13} color={c.textSecondary}>{current.cible.variante ? traduire('Haut de la fourchette deux fois de suite : la prochaine fois, passe à {0}.', sansTiret(traduire(nomFr(current.cible.variante)))) : traduire('Haut de la fourchette deux fois de suite : passe à une version plus dure.')}</Ink>
                ) : current.cible.raison === 'plus_facile' && current.cible.variante ? (
                  <Ink size={13} color={c.textSecondary}>{traduire('Deux séances sous la fourchette : passe à {0} le temps de prendre de la force, puis reviens.', sansTiret(traduire(nomFr(current.cible.variante))))}</Ink>
                ) : current.cible.raison === 'baisse' && current.cible.nouvelleCharge && !enPlaques && !coachExo ? (
                  <Ink size={13} color={c.textSecondary}>{lb ? traduire('Deux séances sous la fourchette : on allège à {0} livres pour repartir propre.', fmtNum(saisieDepuisKg(current.cible.nouvelleCharge, unite))) : traduire('Deux séances sous la fourchette : on allège à {0} kilos pour repartir propre.', fmtNum(saisieDepuisKg(current.cible.nouvelleCharge, unite)))}</Ink>
                ) : current.cible.raison === 'premiere' ? (
                  <Ink size={13} color={c.textSecondary}>{traduire('Choisis une charge qui te laisse 2 ou 3 répétitions en réserve.')}</Ink>
                ) : null}
                {current.cible.conseil ? <Ink size={12} color={c.textMuted}>{traduire(current.cible.conseil)}</Ink> : null}
              </View>
            ) : null}

            {!vueFocus && current.notes ? (
              <Pressable onPress={() => setNoteFor(current.id)} style={{ marginHorizontal: 4, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: ton('creme').fond }}>
                <Ink size={13} color={c.textSecondary}>{current.notes}</Ink>
              </Pressable>
            ) : null}

            {current.cardio ? (
              <CarteCardioEnDirect
                chrono={current.cardio}
                fait={current.sets.every((x) => x.done)}
                dureeFaite={current.sets[0]?.reps ?? 0}
                onDemarrer={() => demarrerCardio(current)}
                onPause={() => pauseCardio(current)}
                onTerminer={() => terminerCardio(current)}
                onManuel={(min) => changerCardio(current.id, (x) => ({ ...x, manuelMin: min > 0 ? min : undefined }))}
                onDistance={(km) => changerCardio(current.id, (x) => ({ ...x, distanceKm: km > 0 ? km : undefined }))}
                onKcal={(k) => changerCardio(current.id, (x) => ({ ...x, kcalMachine: k > 0 ? k : undefined }))}
                zone2={zone2}
                lectureFc={lectureFc === current.id}
                onChoisir={() => setChoixCardioFor(current.id)}
                onValeur={(v) => valeurCardio(current, v)}
                onSegment={() => segmentCardio(current)}
                onRetirerSegment={() => retirerSegmentCardio(current)}
                onParler={(oui) => changerCardio(current.id, (x) => ({ ...x, parler: oui }))}
                onSuite={(suite, prochain) => suiteCardio(current, suite, prochain)}
                nom={current.name}
                bandeauMontre={bandeauMontre(current)}
                boutonMontre={surIphone() ? <BoutonMontre lecture={etatMontre?.exoId === current.id && etatMontre.etat === 'lecture'} onPress={() => void recupererMontre(current)} /> : null}
              />
            ) : (<>
            {/* 3 novembre 2026 (Houari) : sur une machine sans poids ecrit, la charge en plaques de la pile (lib/v2/seances/plaques.ts) */}
            {current.plaques ? (
              <View style={[carteBlanche(c.surface, c.divider), { marginHorizontal: 4, paddingVertical: 10, paddingHorizontal: 12, gap: 8 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <StickerSinon nom="reglage_machine" taille={30} />
                  <Ink size={15} weight="extraBold" style={{ flex: 1 }} numberOfLines={1}>{traduire('Charge en')}</Ink>
                  <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: c.fillSoft, gap: 3 }}>
                    {([null, 'plaques'] as const).map((u) => {
                      const actif = u ? !!current.plaques : !current.plaques;
                      return (
                        <Pressable
                          key={u ?? 'kg'}
                          onPress={() => (actif ? undefined : changerUniteCharge(current, u ? { kgParPlaque: null } : null))}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: actif }}
                          accessibilityLabel={u ? traduire('Compter en plaques de la pile') : lb ? traduire('Compter en livres') : traduire('Compter en kilos')}
                          style={{ minHeight: 38, minWidth: 64, paddingHorizontal: 12, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: actif ? c.primary : 'transparent' }}
                        >
                          <Ink size={14} weight="black" color={actif ? c.onPrimary : c.ink}>{u ? traduire('Plaques') : lb ? traduire('LB') : traduire('KG')}</Ink>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
                {current.plaques ? (
                  current.plaques.kgParPlaque || poidsPlaqueOuvert.includes(current.id) ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Ink size={13} weight="extraBold">{traduire('Poids d’une plaque')}</Ink>
                        <Ink size={12} weight="bold" color={c.textSecondary}>{current.plaques.kgParPlaque ? traduire('Tes séries comptent aussi en kilos.') : traduire('Facultatif. Sans lui, rien ne compte en kilos.')}</Ink>
                      </View>
                      <Stepper value={current.plaques.kgParPlaque ?? 0} step={0.5} min={0} max={KG_PAR_PLAQUE_MAX} decimals unit={traduire('kilos par plaque')} size={18} button={36} format={(v) => (v > 0 ? libelleKgParPlaque(v) : traduire('Inconnu'))} onChange={(v) => changerKgParPlaque(current, v)} />
                    </View>
                  ) : (
                    <Pressable onPress={() => setPoidsPlaqueOuvert((l) => [...l, current.id])} accessibilityRole="button" hitSlop={6} style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
                      <Ink size={13} weight="extraBold" color={c.accentText}>{traduire('Tu connais le poids d’une plaque ? Ajoute le')}</Ink>
                    </Pressable>
                  )
                ) : null}
              </View>
            ) : null}
            {manqueVisible && etatCourant ? (
              <AlerteManquantes
                n={etatCourant.manquantes}
                detail={etatCourant.indexManquants.length > 0 ? (etatCourant.indexManquants.length === 1 ? traduire('Série {0} pas validée', etatCourant.indexManquants[0] + 1) : traduire('Séries {0} pas validées', etatCourant.indexManquants.map((i) => i + 1).join(', '))) : traduire('Ajoute une série pour atteindre ton objectif.')}
                style={{ marginHorizontal: 4 }}
              />
            ) : null}
            {vueFocus ? null : <View style={{ flexDirection: 'row', paddingHorizontal: 8, marginTop: 6 }}>
              <Ink size={12} weight="bold" color={c.textMuted} style={{ width: 44 }}>{traduire("Série")}</Ink>
              <Ink size={12} weight="bold" color={c.textMuted} style={{ flex: 1, textAlign: 'center' }}>{current.plaques ? traduire('PLAQUES') : lb ? traduire('LB') : traduire('KG')}</Ink>
              <Ink size={12} weight="bold" color={c.textMuted} style={{ flex: 1, textAlign: 'center' }}>{traduire("Répétitions")}</Ink>
              <View style={{ width: current.sets.length > 1 ? 82 : 48 }} />
            </View>}

            {current.sets.map((s, i) => {
              // vue focus : seulement la série en cours
              if (vueFocus && i !== activeIndex) return null;
              if (i === activeIndex) {
                return (
                  <Reanimated.View key={s.id} entering={FadeInDown.duration(280).springify().damping(18)} layout={LinearTransition.duration(220)}>
                  <View key={s.id} onLayout={(e) => { serieBas.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height; }} style={{ borderRadius: 24, backgroundColor: c.surface, borderWidth: 2, borderColor: serieManquante(i) ? intensite(4).fill : etatSerie(s) === 'moitie' ? intensite(3).text : c.primary, padding: 14, gap: 12, shadowColor: c.shadow, shadowOpacity: 0.07, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
                      <View style={{ minWidth: 32, height: 32, paddingHorizontal: 8, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                        <Ink size={15} weight="black" color={c.onPrimary}>{String(i + 1)}</Ink>
                      </View>
                      <View style={{ flex: 1, gap: 1 }}>
                        <Ink size={16} weight="black">{s.type === 'warmup' ? traduire('Échauffement {0} sur {1}', current.sets.slice(0, i + 1).filter((x) => x.type === 'warmup').length, current.sets.filter((x) => x.type === 'warmup').length) : s.type === 'dropset' ? traduire('Drop set, charge baissée') : !draft.form && objectif ? texteSerie(objectif, i + 1 - current.sets.slice(0, i).filter((x) => x.type === 'warmup' || x.type === 'dropset').length) : traduire("Série {0}", i + 1)}</Ink>
                        {/* 30 octobre 2026 (C) : les repetitions visees, seulement quand le programme ou ta seance les donne */}
                        {s.type === 'warmup' ? <Ink size={13} weight="extraBold" color={c.accent}>{traduire('Série légère pour te préparer, elle ne compte pas')}</Ink> : !draft.form && objectif && texteReps(objectif) ? <Ink size={13} weight="extraBold" color={c.accent}>{texteReps(objectif)}</Ink> : null}
                      </View>
                      {s.prevWeight !== undefined ? <Ink size={12} weight="bold" color={c.textMuted} numberOfLines={1}>{traduire("la dernière fois {0}", setLabel({ weight: s.prevWeight, reps: s.prevReps ?? 0, ...(s.prevPlaques !== undefined ? { plaques: s.prevPlaques } : {}) }, unite))}</Ink> : null}
                      {current.sets.length > 1 ? (
                        <Pressable onPress={() => supprimerSerie(current, i)} accessibilityRole="button" accessibilityLabel={traduire('Supprimer la série')} hitSlop={8} style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : 'transparent' })}>
                          <Icon name="close" size={14} color={c.textMuted} strokeWidth={2.6} />
                        </Pressable>
                      ) : null}
                    </View>
                    {/* 30 octobre 2026 (H2) : une charge sans repetitions se voit, sans rien bloquer d'autre */}
                    {etatSerie(s) === 'moitie' ? (
                      <View style={{ alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, backgroundColor: intensite(3).tint }}>
                        <Ink size={13} weight="extraBold" color={intensite(3).text}>{traduire('Il manque les répétitions')}</Ink>
                      </View>
                    ) : null}
                    {/* (H4) la derniere fois au haut de l'objectif : un palier de plus, sans chiffre de kilos */}
                    {(() => {
                      if (draft.form || i !== 0 || current.sets.some((x) => x.done) || enPlaques) return null;
                      if (current.cible?.raison === 'monte' || current.cible?.raison === 'variante' || libre?.raison === 'monte') return null;
                      const objectifReps = current.cible ? { repsMax: current.cible.repsMax, secondes: current.cible.secondes } : current.objectifReps ? { repsMax: current.objectifReps } : null;
                      const enc = encouragement(hCurrent?.travail ?? hCurrent?.lastSets, objectifReps);
                      if (!enc) return null;
                      const charge = enc.weight > 0 ? (lb ? traduire('{0} lb', fmtNum(saisieDepuisKg(enc.weight, unite))) : traduire('{0} kg', fmtNum(enc.weight))) : null;
                      return (
                        <Ink size={13} weight="bold" color={c.accentText}>
                          {charge ? traduire('La dernière fois : {0} × {1}. Essaie un palier de plus.', charge, enc.reps) : traduire('La dernière fois : {0} répétitions. Essaie un palier de plus.', enc.reps)}
                        </Ink>
                      );
                    })()}
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        {current.plaques ? (
                          <Stepper layout="stack" value={s.plaques ?? 0} step={1} saut={5} max={PLAQUES_MAX} unit={traduire('plaques')} size={38} button={50} hint={motPlaques(s.plaques ?? 0)} onChange={(v) => setValue(current.id, s.id, { plaques: v, weight: kgDePlaques(v, current.plaques?.kgParPlaque) })} />
                        ) : null}
                        {current.plaques ? (
                          <View style={{ alignItems: 'center', marginTop: 8 }}>{choixUnite(current, false)}</View>
                        ) : (
                          (() => {
                            // 6 décembre 2026 : l'ancien choix de pile n'est plus proposé ; le petit pas écrit le remplace
                            const pas: number | null = null;
                            // 1er décembre 2026 : au poids du corps, on ne montre pas « 0 kg » seul
                            const pdc = current.cible?.raison === 'poids_du_corps' || (seFaitAvec(current.name, 'corps') && !seFaitAvec(current.name, 'machine'));
                            return (
                              <>
                                <Stepper layout="stack" hint={pdc ? (s.weight > 0 ? traduire('de lest en plus de ton poids') : traduire('Poids du corps, ajoute du lest si tu veux')) : undefined} value={saisieDepuisKg(s.weight, unite)} step={pas ?? (lb ? 2 : 1)} fine={pas ? undefined : 0.1} saut={pas ? pas * 4 : lb ? 20 : 10} max={lb ? 1100 : 500} decimals unit={lb ? traduire('livres') : traduire('kilos')} size={38} button={50} uniteForte={lb ? traduire('LB') : traduire('KG')} onChange={(v) => setValue(current.id, s.id, { weight: pas ? surLaPile(kgDepuisSaisie(v, unite), pas) : kgDepuisSaisie(v, unite) })} />
                                <View style={{ alignItems: 'center', marginTop: 8 }}>{choixUnite(current, false)}</View>
                              </>
                            );
                          })()
                        )}
                      </View>
                      <View style={{ width: 1, backgroundColor: c.divider, marginVertical: 6 }} />
                      <View style={{ flex: 1 }}>
                        <Stepper layout="stack" value={s.reps} step={1} max={200} unit={traduire("répétitions")} size={38} button={50} hint={i > 0 && s.prevReps === undefined && s.type !== 'warmup' && current.sets[i - 1]?.type !== 'warmup' ? traduire("comme la série {0}", i) : traduire('répétitions')} onChange={(v) => setValue(current.id, s.id, { reps: v })} />
                      </View>
                    </View>
                    {/* en saisie apres coup, le bouton reste dans la carte ; en direct, il est dans la barre fixe du bas,
                        7 décembre 2026 : une série en plus se valide aussi dans la barre du bas */}
                    {draft.form ? (
                      <BoutonPrincipal
                        onPress={() => validate(current, i)}
                        disabled={s.reps <= 0}
                        accessibilityLabel={traduire("Valider la série {0}", i + 1)}
                        label={traduire("Valider la série")}
                        hauteur={58}
                        rayon={20}
                        tailleTexte={17}
                        icone={(col) => <Icon name="check" size={24} color={col} strokeWidth={3} />}
                      />
                    ) : null}
                  </View>
                  </Reanimated.View>
                );
              }
              // 31 octobre 2026 : une serie validee touchee s'ouvre en correction ici, les autres lignes restent visibles
              if (s.done && correction && correction.exId === current.id && correction.setId === s.id) {
                return (
                  <View key={s.id} style={{ borderRadius: 24, backgroundColor: c.surface, borderWidth: 2, borderColor: ton('menthe').encre, padding: 14, gap: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
                      <View style={{ minWidth: 32, height: 32, paddingHorizontal: 8, borderRadius: 12, backgroundColor: ton('menthe').fond, alignItems: 'center', justifyContent: 'center' }}>
                        <Ink size={15} weight="black" color={ton('menthe').encre}>{String(i + 1)}</Ink>
                      </View>
                      <Ink size={16} weight="black" style={{ flex: 1 }}>{traduire('Corriger la série {0}', i + 1)}</Ink>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        {typeof correction.plaques === 'number' ? (
                          <Stepper layout="stack" value={correction.plaques} step={1} saut={5} max={PLAQUES_MAX} unit={traduire('plaques')} size={38} button={50} hint={motPlaques(correction.plaques)} onChange={(v) => setCorrection((x) => (x ? { ...x, plaques: v, weight: kgDePlaques(v, current.plaques?.kgParPlaque) } : x))} />
                        ) : (
                          <Stepper layout="stack" value={saisieDepuisKg(correction.weight, unite)} step={lb ? 2 : 1} fine={lb ? 1 : 0.5} saut={lb ? 20 : 10} max={lb ? 1100 : 500} decimals unit={lb ? traduire('livres') : traduire('kilos')} size={38} button={50} uniteForte={lb ? traduire('LB') : traduire('KG')} onChange={(v) => setCorrection((x) => (x ? { ...x, weight: kgDepuisSaisie(v, unite) } : x))} />
                        )}
                      </View>
                      <View style={{ width: 1, backgroundColor: c.divider, marginVertical: 6 }} />
                      <View style={{ flex: 1 }}>
                        <Stepper layout="stack" value={correction.reps} step={1} max={200} unit={traduire('répétitions')} size={38} button={50} hint={traduire('répétitions')} onChange={(v) => setCorrection((x) => (x ? { ...x, reps: v } : x))} />
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <Pressable onPress={() => setCorrection(null)} accessibilityRole="button" accessibilityLabel={traduire('Annuler')} style={({ pressed }) => ({ minHeight: 58, paddingHorizontal: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.fillSoft })}>
                        <Ink size={15} weight="extraBold" color={c.textSecondary}>{traduire('Annuler')}</Ink>
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <BoutonPrincipal
                          onPress={enregistrerCorrection}
                          disabled={!correctionPossible(correction)}
                          accessibilityLabel={traduire('Enregistrer la correction de la série {0}', i + 1)}
                          label={traduire('Enregistrer')}
                          hauteur={58}
                          rayon={20}
                          tailleTexte={17}
                          icone={(col) => <Icon name="check" size={24} color={col} strokeWidth={3} />}
                        />
                      </View>
                    </View>
                  </View>
                );
              }
              const pending = !s.done;
              // 31 octobre 2026 : les series prevues apres celle en cours se voient toutes, en petit, sous la carte
              // (avant : une phrase grise « Puis encore 3 series prevues ») ; celle qu'on vient d'ajouter arrive animee
              if (pending && !draft.form) {
                const detail = typeof s.plaques === 'number' && s.plaques > 0 ? libelleSeriePlaques(s.plaques, s.reps) : s.weight > 0 ? `${fmtNum(saisieDepuisKg(s.weight, unite))} ${lb ? traduire('LB') : traduire('KG')} × ${s.reps}` : s.reps > 0 ? traduire('{0} répétitions', s.reps) : undefined;
                return (
                  <SeriePrevue
                    key={s.id}
                    numero={i + 1}
                    titre={s.type === 'warmup' ? traduire('Échauffement {0}', current.sets.slice(0, i + 1).filter((x) => x.type === 'warmup').length) : traduire('Série {0}', i + 1)}
                    detail={detail}
                    nouvelle={serieAjoutee === s.id}
                    alerte={serieManquante(i)}
                    accessibilityLabel={traduire('Série {0} prévue, {1}', i + 1, setLabel(s, unite))}
                    onLongPress={() => askSetAction(current, i)}
                  />
                );
              }
              return (
                <Reanimated.View key={s.id} entering={FadeIn.duration(240)} layout={LinearTransition.duration(220)}>
                <Pressable
                  key={s.id}
                  onPress={() => {
                    // 31 octobre 2026 : plus de « devalidation » (la serie redevenait celle en cours et, pendant le repos,
                    // plus aucun bouton pour la revalider) : elle s'ouvre en correction, la serie en cours ne bouge pas
                    if (s.done) setCorrection({ exId: current.id, setId: s.id, weight: s.weight, reps: s.reps, ...(typeof s.plaques === 'number' ? { plaques: s.plaques } : {}) });
                  }}
                  onLongPress={() => askSetAction(current, i)}
                  accessibilityRole="button"
                  accessibilityLabel={s.done ? traduire("Série {0} validée, {1}. Toucher pour la modifier", i + 1, setLabel(s, unite)) : traduire("Série {0} prévue, {1}", i + 1, setLabel(s, unite))}
                  style={[pending ? (serieManquante(i) ? { backgroundColor: intensite(4).tint, borderWidth: 2, borderColor: intensite(4).fill } : { backgroundColor: c.fillSoft }) : { backgroundColor: ton('menthe').fond }, { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 8, borderRadius: 18 }]}
                >
                  <Ink size={16} weight="extraBold" color={c.textSecondary} style={{ width: 44, textAlign: 'center' }}>{i + 1}</Ink>
                  {/* 30 octobre 2026 (F) : l'unite en gros, aux deux tiers du chiffre */}
                  {typeof s.plaques === 'number' ? (
                    <Ink size={20} weight={pending ? 'bold' : 'black'} color={pending ? c.textMuted : c.ink} style={{ flex: 1, textAlign: 'center' }}>{s.plaques}<Ink size={14} weight="black" color={pending ? c.textMuted : c.ink}>{` ${motPlaques(s.plaques)}`}</Ink></Ink>
                  ) : (
                    pdcEnCours && !(s.weight > 0) ? (
                      <Ink size={14} weight="black" color={pending ? c.textMuted : c.ink} style={{ flex: 1, textAlign: 'center' }}>{traduire('Poids du corps')}</Ink>
                    ) : (
                    <Ink size={20} weight={pending ? 'bold' : 'black'} color={pending ? c.textMuted : c.ink} style={{ flex: 1, textAlign: 'center' }}>{fmtNum(saisieDepuisKg(s.weight, unite))}<Ink size={14} weight="black" color={pending ? c.textMuted : c.ink}>{` ${lb ? traduire('LB') : traduire('KG')}`}</Ink></Ink>
                    )
                  )}
                  <Ink size={20} weight={pending ? 'bold' : 'black'} color={pending ? c.textMuted : c.ink} style={{ flex: 1, textAlign: 'center' }}>{s.reps}</Ink>
                  <View style={{ width: 48, alignItems: 'center' }}>
                    {s.done ? (
                      s.record ? (
                        <Hanko size={30} animate={freshRecord === s.id} />
                      ) : (
                        <View style={{ width: 32, height: 32, borderRadius: 12, backgroundColor: ton('menthe').fond, alignItems: 'center', justifyContent: 'center' }}>
                          <Icon name="check" size={16} color={ton('menthe').encre} strokeWidth={3} />
                        </View>
                      )
                    ) : null}
                  </View>
                  {current.sets.length > 1 ? (
                    <Pressable onPress={() => supprimerSerie(current, i)} accessibilityRole="button" accessibilityLabel={traduire('Supprimer la série {0}', i + 1)} hitSlop={6} style={({ pressed }) => ({ width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? blancA(0.7) : 'transparent' })}>
                      <Icon name="close" size={13} color={c.textMuted} strokeWidth={2.6} />
                    </Pressable>
                  ) : null}
                  {serieCorrigee === s.id ? (
                    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -14, zIndex: 2, alignItems: 'center' }}>
                      <PastilleAjout cle={`corrigee-${s.id}`} texte={traduire('Série {0} corrigée', i + 1)} />
                    </View>
                  ) : null}
                </Pressable>
                </Reanimated.View>
              );
            })}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              {/* pastille par-dessus, sans pousser le bouton : un deuxieme appui tombe au meme endroit */}
              {serieAjoutee && current.sets.some((x) => x.id === serieAjoutee) ? (
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -22, zIndex: 2, alignItems: 'center' }}>
                  <PastilleAjout cle={serieAjoutee} texte={traduire('Série {0} ajoutée', current.sets.findIndex((x) => x.id === serieAjoutee) + 1)} />
                </View>
              ) : null}
              <Pressable onPress={() => addSet(current)} accessibilityRole="button" accessibilityLabel={traduire("Ajouter une série")} style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.primary : c.accentTint })}>
                <Icon name="plus" size={18} color={c.accentText} strokeWidth={2.6} />
                <Ink size={15} weight="extraBold" color={c.accentText}>{traduire("Ajouter une série")}</Ink>
              </Pressable>
              {!draft.form && current.sets.some((x) => x.done) ? (
                <Pressable onPress={() => addDropSet(current)} accessibilityRole="button" accessibilityLabel={traduire('Drop set : une série tout de suite, charge baissée')} style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 16, borderRadius: 18, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: ton('lilas').fond, opacity: pressed ? 0.85 : 1 })}>
                  <Icon name="down" size={16} color={ton('lilas').encre} strokeWidth={2.6} />
                  <Ink size={15} weight="extraBold" color={ton('lilas').encre}>{traduire('Drop set')}</Ink>
                </Pressable>
              ) : null}
            </View>

            {/* 31 octobre 2026 : le bloc abdos, un deuxieme exercice a la suite (crunch puis roue abdominale) */}
            {!draft.form && abdosEnCours ? (
              <AjoutAuBloc exercises={draft.exercises} id={current.id} onPress={() => setChangerFor({ id: current.id, mode: 'enchainer' })} />
            ) : null}

            <AideBarre
              nom={sansPrise(current.name).base}
              chargeKg={(current.sets.find((x) => !x.done) ?? current.sets[current.sets.length - 1])?.weight}
              debut={!current.sets.some((x) => x.done)}
              unite={unite}
            />
            </>)}


            {currentDone ? (
              <View style={{ marginTop: 6, padding: 16, borderRadius: 22, backgroundColor: manqueVisible ? intensite(4).tint : ton('menthe').fond, gap: 12 }}>
                {/* 3 novembre 2026 : le grand sticker « validé » au milieu, seulement si toutes les series prevues sont faites */}
                {etatCourant?.etat === 'valide' ? <TamponValide taille={104} anime={validePop === current.id} style={{ alignSelf: 'center' }} /> : null}
                {manqueVisible && etatCourant ? (
                  <Ink size={17} weight="black" color={intensite(4).text}>{texteManquantes(etatCourant.manquantes)}</Ink>
                ) : (
                  <Ink size={17} weight="black" color={ton('menthe').encre} style={etatCourant?.etat === 'valide' ? { textAlign: 'center' } : undefined}>{traduire("Exercice bouclé.")}</Ink>
                )}
                {nextEx ? (
                  <Pressable onPress={() => update((d) => allerAExercice(d, nextEx.id))} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 52, borderRadius: 18, backgroundColor: pressed ? blancA(0.7) : c.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 })}>
                    <Ink size={15} weight="black" color={ton('menthe').encre} numberOfLines={1} style={{ flexShrink: 1 }}>{traduire("Suivant : {0}", nextEx.name)}</Ink>
                    <Icon name="chevron" size={18} color={ton('menthe').encre} />
                  </Pressable>
                ) : (
                  <Pressable onPress={() => setPickerOpen(true)} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 52, borderRadius: 18, backgroundColor: pressed ? blancA(0.7) : c.surface, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' })}>
                    <PlusPastille />
                    <Ink size={15} weight="black" color={c.onPrimary}>{traduire("Ajouter un exercice")}</Ink>
                  </Pressable>
                )}
              </View>
            ) : null}

            {/* La suite de la seance */}
            {draft.exercises.length > 1 ? (
              <View style={{ marginTop: 14, gap: 8 }}>
                <Ink size={18} weight="black" tight style={{ paddingHorizontal: 4 }}>{traduire("Ta séance")}</Ink>
                {draft.exercises.map((e, i) => {
                  if (e.id === current.id) return null;
                  const doneCount = e.sets.filter((s) => s.done).length;
                  // 3 novembre 2026 : « fait » seulement si toutes les series prevues sont faites ; laisse en route, il
                  // n'est plus grise comme fini, il dit combien de series manquent et lesquelles (lib/v2/seances/etatExo.ts)
                  const et = e.cardio ? null : etatExo(e);
                  const all = et ? et.etat === 'valide' : doneCount === e.sets.length && e.sets.length > 0;
                  const manque = !!et && et.etat === 'incomplet';
                  return (
                    // 6 décembre 2026 (Houari) : un toucher montre l'exercice (aperçu), il ne fait plus passer à cet exercice.
                    // « Faire cet exercice maintenant » est dans l'aperçu.
                    <Pressable key={e.id} onPress={() => ouvrirApercu(e)} accessibilityRole="button" accessibilityLabel={traduire('Voir {0}', sansTiret(traduire(e.name)))} style={({ pressed }) => [carteBlanche(c.surface, c.divider), { minHeight: 104, flexDirection: 'row', alignItems: 'center', padding: 12, gap: 14, opacity: all ? 0.6 : pressed ? 0.85 : 1 }]}>
                      <VignetteExo nom={sansPrise(e.name).base} muscle={e.muscle} cardio={!!e.cardio} taille={84} numero={i + 1} />
                      <View style={{ flex: 1, gap: 3 }}>
                        <Ink size={15.5} weight="black" tight color={all ? c.textMuted : c.ink} numberOfLines={2}>{sansTiret(traduire(e.name))}</Ink>
                        <PastilleGroupe exercises={draft.exercises} id={e.id} />
                        {manque && et ? (
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
                            <AlerteManquantes n={et.manquantes} compact />
                            {e.sets.map((s, k) => (s.type === 'warmup' || s.type === 'dropset' ? null : (
                              <View key={s.id} style={{ minWidth: 22, height: 22, paddingHorizontal: 4, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? ton('menthe').fond : intensite(4).tint, borderWidth: s.done ? 0 : 2, borderColor: intensite(4).fill }}>
                                <Ink size={11} weight="black" color={s.done ? ton('menthe').encre : intensite(4).text}>{String(k + 1)}</Ink>
                              </View>
                            )))}
                          </View>
                        ) : null}
                      </View>
                      {manque ? null : <Ink size={13} weight="bold" color={all ? c.successText : c.textMuted}>{all ? traduire('fait') : doneCount > 0 ? traduire("{0} sur {1}", doneCount, e.sets.length) : traduire("{0} séries", e.sets.length)}</Ink>}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {/* un seul bouton Ajouter un exercice a la fois : celui de la carte Exercice boucle quand il n'y a pas de suite */}
            {currentDone && !nextEx ? null : <Pressable onPress={() => setPickerOpen(true)} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 4, height: 60, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: pressed ? c.primaryPressed : c.primary })}>
              <View style={{ width: 30, height: 30, borderRadius: 11, backgroundColor: blancA(0.7), alignItems: 'center', justifyContent: 'center' }}>
                <PlusPastille />
              </View>
              <Ink size={16} weight="black" color={c.onPrimary}>{traduire("Ajouter un exercice")}</Ink>
            </Pressable>}
          </>
        )}

        {/* 6 décembre 2026 (Houari : « reste focus sur l'exercice ») : les réglages de la séance (pesées, minuteur,
            sonnerie, repos, note) sont rangés derrière ce bouton, dans une feuille */}
        <Pressable onPress={() => setReglagesSeanceOuverts(true)} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 10, minHeight: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: pressed ? c.fillSubtle : c.fillSoft })}>
          <Icon name="clock" size={16} color={c.textSecondary} />
          <Ink size={14} weight="extraBold" color={c.textSecondary}>{minuteurOn !== false && !draft.form ? traduire('Réglages de la séance · repos {0}', fmtClock(reposAffiche)) : traduire('Réglages de la séance')}</Ink>
        </Pressable>
        {/* 7 décembre 2026 (Hevy) : l'Horloge, un minuteur et un chronomètre libres pendant la séance */}
        {!draft.form ? (
          <Pressable onPress={() => setHorlogeOuverte(true)} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 8, minHeight: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: pressed ? c.fillSubtle : c.fillSoft })}>
            <Icon name="clock" size={16} color={c.textSecondary} />
            <Ink size={14} weight="extraBold" color={c.textSecondary}>{traduire('Horloge : minuteur et chronomètre')}</Ink>
          </Pressable>
        ) : null}
      </ScrollView>

      {/* 14 décembre 2026 (Houari : « j'ai laissé un exercice sans le voir ») : plus bas dans la liste, les exercices pas
          finis restés au dessus de l'écran se rappellent en haut ; un toucher y remonte */}
      {modeListe && rappelHaut.length > 0 ? (
        <Pressable
          onPress={() => { selectionAsync().catch(() => {}); allerEnHautDe(rappelHaut[0].id); }}
          accessibilityRole="button"
          accessibilityLabel={traduirePluriel(rappelHaut.length, rappelHaut.length > 1, 'Il te reste {0} exercice : {1}', 'Il te reste {0} exercices : {1}', rappelHaut.length, rappelHaut.map(nomCourt).join(', '))}
          style={({ pressed }) => ({ position: 'absolute', top: hautListe + 6, left: 16, right: 16, zIndex: 20, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 16, opacity: pressed ? 0.8 : 1, backgroundColor: ton('peche').fond, shadowColor: '#1D2033', shadowOpacity: 0.14, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 })}
        >
          <Icon name="up" size={15} color={ton('peche').encre} strokeWidth={2.8} sticker={false} />
          <Ink size={13.5} weight="black" color={ton('peche').encre} numberOfLines={1} style={{ flex: 1 }}>
            {traduirePluriel(rappelHaut.length, rappelHaut.length > 1, 'Il te reste {0} exercice : {1}', 'Il te reste {0} exercices : {1}', rappelHaut.length, rappelHaut.map(nomCourt).join(', '))}
          </Ink>
        </Pressable>
      ) : null}

      {/* 24 octobre 2026 : la barre d'action fixe, toujours visible (Houari : « pour passer a l'exercice suivant c'est chaud a voir ») */}
      {barreOn ? (
        <BarreAction
          bottom={insets.bottom}
          etape={
            !current
              ? { quoi: 'ajouter' }
              // 7 décembre 2026 (Houari : « quand j'ajoute une série, je ne peux pas la valider ») : une série ajoutée
              // après l'objectif se valide comme les autres ; « Passer » au-dessus mène à l'exercice suivant
              : activeIndex >= 0
                ? { quoi: 'valider', serie: activeIndex + 1, total: Math.max(objectif?.total ?? current.sets.length, activeIndex + 1), detail: setLabel(current.sets[activeIndex], unite), possible: current.sets[activeIndex].reps > 0 || (etatSerie(current.sets[activeIndex]) === 'vide' && current.sets.length > 1) }
                : nextEx
                  ? { quoi: 'suivant', nom: sansTiret(traduire(nomFr(nextEx.name))) }
                  : { quoi: 'terminer' }
          }
          aSuivre={activeIndex >= 0 && nextEx ? sansTiret(traduire(nomFr(nextEx.name))) : null}
          onValider={() => {
            if (!current || activeIndex < 0) return;
            // 30 octobre 2026 (H2) : une serie vide est ignoree (retiree), la suivante prend sa place
            if (etatSerie(current.sets[activeIndex]) === 'vide' && current.sets.length > 1) return supprimerSerie(current, activeIndex);
            validate(current, activeIndex);
          }}
          onSuivant={() => {
            if (!nextEx || !current) return;
            // 7 décembre 2026 : passer à l'exercice suivant se rattrape d'un toucher
            const depuis = current.id;
            update((d) => allerAExercice(d, nextEx.id));
            montrerToast(traduire('Exercice suivant : {0}', sansTiret(traduire(nomFr(sansPrise(nextEx.name).base)))), 'ok', { libelle: traduire('Annuler'), faire: () => update((d) => allerAExercice(d, depuis)) });
          }}
          onApercu={() => nextEx && ouvrirApercu(nextEx)}
          vignette={nextEx ? <VignetteExo nom={sansPrise(nextEx.name).base} muscle={nextEx.muscle} cardio={!!nextEx.cardio} taille={40} /> : null}
          onTerminer={demanderFin}
          onAjouter={() => setPickerOpen(true)}
        />
      ) : null}

      {restOn && draft.restEndsAt ? (
        <RestBar
          endsAt={draft.restEndsAt}
          total={draft.restTotal}
          bottom={insets.bottom + 12}
          silencieux={reposSurMontre}
          grand={!draft.form}
          onAdd={(sec) => update((d) => ({ ...d, restEndsAt: (d.restEndsAt ?? Date.now()) + sec * 1000, restTotal: d.restTotal + sec }))}
          // 8 décembre 2026 : « +30 s pour changer les poids », une seule fois par changement d'exercice ; la fin du
          // repos bouge comme avec +15 s, la Dynamic Island et la montre la suivent (etatLive lit restEndsAt)
          changement={(() => {
            const cp = draft.form ? null : changementEnCours(draft);
            return cp ? { secondes: cp.secondes, ajoute: cp.ajoute, auto: cp.auto, toujours: reglageChgtPoids.toujours } : null;
          })()}
          onChangement={() => update((d) => ajouterChangementPoids(d))}
          onToujoursChangement={(v) => {
            setReglageChgtPoids({ toujours: v });
            // cocher « Toujours ajouter » ajoute aussi le temps à ce repos
            if (v) update((d) => ajouterChangementPoids(d));
          }}
          onSkip={() => update((d) => ({ ...d, restEndsAt: null }))}
          onFinish={(enRetard) => {
            // seul le repos qui vient de finir part : un repos relance entre temps reste (lib/v2/seances/finRepos.ts)
            const fin = draft.restEndsAt;
            if (!enRetard) return void setTimeout(() => update((d) => retirerReposFini(d, fin)), 1500);
            update((d) => ({ ...d, restEndsAt: null }));
            setReposFiniVu(true);
            impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
          }}
        >
          {/* 7 décembre 2026 (maquette validée par Houari) : pendant le repos, la série qui vient avec sa charge conseillée,
              ton ressenti sur celle d'avant (le coach ajuste la suivante), une phrase, et la suite de ta séance à voir */}
          {!draft.form && current ? (() => {
            const encre = '#1D2029';
            const travailR = current.sets.filter((x) => x.type !== 'warmup');
            const faitesR = current.sets.map((x, i) => ({ x, i })).filter(({ x }) => x.done && x.type !== 'warmup');
            const derniere = faitesR[faitesR.length - 1];
            // 11 décembre 2026 (Houari : « les records ne s'affichent plus ») : le record se lit sur la série qui vient
            // d'être validée, où qu'elle soit. Avant, seulement sur l'exercice en cours : un record sur la dernière série
            // d'un exercice (souvent la plus lourde) ne se voyait pas, l'exercice en cours étant déjà le suivant.
            const dvR = serieDerniereValidee(draft.exercises, draft.derniereValidee?.id);
            const xDv = dvR ? dvR.ex.sets[dvR.i] : null;
            const recordR = dvR && xDv?.done && xDv.record
              ? { x: xDv, encore: encoreUnRecord(dvR.ex.sets, dvR.i), autreExo: dvR.ex.id !== current.id ? sansTiret(traduire(nomFr(sansPrise(dvR.ex.name).base))) : null }
              : derniere?.x.record ? { x: derniere.x, encore: encoreUnRecord(current.sets, derniere.i), autreExo: null as string | null } : null;
            const prochaine = activeIndex >= 0 ? current.sets[activeIndex] : null;
            const ensuite = prochaine
              ? traduire('ENSUITE · SÉRIE {0} SUR {1}, {2}', travailR.indexOf(prochaine) + 1, travailR.length, setLabel(prochaine, unite))
              : nextEx ? traduire('ENSUITE · {0}', sansTiret(traduire(nomFr(sansPrise(nextEx.name).base)))) : null;
            const monte = prochaine && derniere && prochaine.weight > derniere.x.weight + 0.001;
            // 8 décembre 2026 : avec un objectif du coach, la ligne « Objectif du coach » le dit déjà ; « vise les
            // mêmes répétitions » le contredisait quand il venait d'annoncer une répétition de plus
            const objProchaine = prochaine?.objectifCoach && !prochaine.done ? prochaine.objectifCoach : null;
            const pourquoi = !prochaine || !derniere ? null : monte ? traduire('Le coach monte la charge : tu as tenu la précédente.') : prochaine.weight < derniere.x.weight - 0.001 ? traduire('Le coach baisse un peu pour garder une technique propre.') : objProchaine ? null : traduire('Même charge : vise les mêmes répétitions, ou une de plus.');
            // la phrase du coach : record, dernière série de l'exercice, sinon son verdict (félicite, valide, encourage)
            const verdictR = derniere?.x.verdictCoach && !derniere.x.record && !recordR && prochaine ? derniere.x.verdictCoach : null;
            const suiteR = draft.exercises
              .filter((e) => e.id !== current.id && !(e.sets.length > 0 && e.sets.every((x) => x.done)))
              .map((e) => ({ id: e.id, nom: sansPrise(e.name).base, titre: sansTiret(traduire(nomFr(sansPrise(e.name).base))), muscle: e.muscle, cardio: !!e.cardio }));
            return (
              <View style={{ gap: 12 }}>
                {/* 7 décembre 2026 (Houari : « pendant mon repos, aucun texte du coach pour m'encourager ») : la phrase du coach */}
                {/* 7 décembre 2026 (Houari : « les records sont d'actualité ou pas ? ») : un record battu se voit en grand pendant le repos */}
                {recordR ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#FFF3C4', borderWidth: 1.5, borderColor: '#F2C14E' }} accessibilityLiveRegion="polite">
                    <Ink size={24}>🏆</Ink>
                    <View style={{ flex: 1 }}>
                      <Ink size={12} weight="black" color="#8A5A00" style={{ letterSpacing: 1 }}>{recordR.encore ? traduire('ENCORE UN RECORD') : traduire('NOUVEAU RECORD')}</Ink>
                      <Ink size={16} weight="black" color="#5C3B00">{setLabel(recordR.x, unite)}</Ink>
                      {recordR.autreExo ? <Ink size={12.5} weight="bold" color="#8A5A00" numberOfLines={1}>{recordR.autreExo}</Ink> : null}
                    </View>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <StickerSinon nom="coach" taille={30} />
                  <Ink size={14} weight="extraBold" color={encre} style={{ flex: 1, lineHeight: 19 }}>{verdictR ? phraseVerdict(verdictR, faitesR.length) : phraseApresSerie(faitesR.length, { derniere: !prochaine, record: !!recordR, encore: !!recordR?.encore })}</Ink>
                  {/* 7 décembre 2026 (Houari : « ce serait génial de pouvoir réécouter l'audio ») : le coach redit ses phrases */}
                  {(() => {
                    if (!derniere) return null;
                    const x = derniere.x;
                    const comparaison = typeof x.plaques === 'number'
                      ? (typeof x.prevPlaques === 'number' ? comparerSerie(x.plaques, x.reps, x.prevPlaques, x.prevReps) : null)
                      : comparerSerie(x.weight, x.reps, x.prevWeight, x.prevReps);
                    const clips = clipsSerieValidee({ n: faitesR.length, record: !!x.record, encore: encoreUnRecord(current.sets, derniere.i), derniereExo: !prochaine, comparaison, restantes: travailR.filter((y) => !y.done).length, verdict: x.verdictCoach ?? null, dispo: peutDire });
                    if (!peutDire(clips[0])) return null;
                    return (
                      <Pressable
                        onPress={() => { selectionAsync().catch(() => {}); taire(); setTimeout(() => { void direSuite(clips); }, 120); }}
                        accessibilityRole="button"
                        accessibilityLabel={traduire('Réécouter le coach')}
                        hitSlop={8}
                        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, height: 36, borderRadius: 18, backgroundColor: pressed ? 'rgba(255,255,255,0.6)' : '#FFFFFF' })}
                      >
                        <Ink size={14}>🔊</Ink>
                        <Ink size={12.5} weight="extraBold" color={encre}>{traduire('Réécouter')}</Ink>
                      </Pressable>
                    );
                  })()}
                </View>
                {/* 7 décembre 2026 (Houari : « que le coach me dise un peu plus de choses ») : ta série face à la dernière
                    fois, ce qui reste, et un conseil de technique pour la série qui vient */}
                {(() => {
                  const lignes = derniere ? bilanSerie({
                    poids: derniere.x.weight,
                    reps: derniere.x.reps,
                    avantPoids: derniere.x.prevWeight,
                    avantReps: derniere.x.prevReps,
                    charge: (kg) => (unite === 'lb' ? traduire('{0} lb', fmtNum(saisieDepuisKg(kg, unite))) : traduire('{0} kg', fmtNum(kg))),
                    restantes: travailR.filter((x) => !x.done).length,
                  }) : [];
                  const exoConseil = prochaine ? current : nextEx;
                  const fiche = exoConseil ? ficheDe(sansPrise(exoConseil.name).base) : undefined;
                  const conseil = fiche && fiche.consignes.length ? fiche.consignes[faitesR.length % fiche.consignes.length] : null;
                  if (!lignes.length && !conseil) return null;
                  return (
                    <View style={{ gap: 6, paddingLeft: 40 }}>
                      {lignes.map((l) => <Ink key={l} size={13} weight="bold" color={encre} style={{ opacity: 0.85, lineHeight: 18 }}>{l}</Ink>)}
                      {conseil ? <Ink size={13} weight="bold" color={encre} style={{ lineHeight: 18 }}>{`💡 ${prochaine ? '' : traduire('Pour {0} : ', sansTiret(traduire(nomFr(sansPrise(exoConseil!.name).base))))}${traduire(conseil)}`}</Ink> : null}
                    </View>
                  );
                })()}
                {prochaine ? (
                  // 7 décembre 2026 (Houari : « c'est chiant de naviguer pendant mon repos pour ajouter du poids ») : la série
                  // qui vient se règle ici, sans quitter le repos : charge et répétitions avec moins et plus
                  // 8 décembre 2026 (Houari : « de 1 en 1, comme avant, pas 2,5 ») : 1 kg ou 1 lb par appui
                  <View style={{ borderRadius: 18, backgroundColor: blancA(0.85), padding: 12, gap: 8 }}>
                    <Ink size={12} weight="black" color={encre} style={{ letterSpacing: 0.8 }} numberOfLines={1}>{traduire('ENSUITE · SÉRIE {0} SUR {1}', travailR.indexOf(prochaine) + 1, travailR.length)}</Ink>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      {([
                        ...(prochaine.weight > 0 || derniere?.x.weight
                          ? [{ cle: 'kg', valeur: fmtNum(saisieDepuisKg(prochaine.weight, unite)), unite: unite === 'lb' ? 'lb' : 'kg', moins: () => setValue(current.id, prochaine.id, { weight: Math.max(0, kgDepuisSaisie(Math.round(saisieDepuisKg(prochaine.weight, unite) * 10) / 10 - 1, unite)) }), plus: () => setValue(current.id, prochaine.id, { weight: kgDepuisSaisie(Math.round(saisieDepuisKg(prochaine.weight, unite) * 10) / 10 + 1, unite) }) }]
                          : []),
                        { cle: 'reps', valeur: String(prochaine.reps), unite: traduire('rép.'), moins: () => setValue(current.id, prochaine.id, { reps: Math.max(1, prochaine.reps - 1) }), plus: () => setValue(current.id, prochaine.id, { reps: prochaine.reps + 1 }) },
                      ] as const).map((r) => (
                        <View key={r.cle} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, borderRadius: 14, backgroundColor: '#FFFFFF', padding: 4 }}>
                          <Pressable onPress={() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); r.moins(); }} accessibilityRole="button" accessibilityLabel={r.cle === 'kg' ? traduire('Baisser la charge') : traduire('Une répétition de moins')} hitSlop={4} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(29,32,41,0.12)' : 'rgba(29,32,41,0.06)' })}>
                            <Ink size={20} weight="black" color={encre}>−</Ink>
                          </Pressable>
                          {(() => {
                            // 8 décembre 2026 : les répétitions annoncées par le coach ressortent (couleur d'accent, badge « +1 »)
                            const obj = r.cle === 'reps' && objProchaine ? objProchaine : null;
                            const badge = obj ? badgeObjectif(prochaine) : null;
                            return (
                              <View style={{ alignItems: 'center' }} accessible accessibilityLabel={r.cle === 'reps' ? a11yReps(prochaine) : `${r.valeur} ${r.unite}`}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                  <Ink size={20} weight="black" color={obj ? c.accentText : encre} style={{ fontVariant: ['tabular-nums'] }}>{r.valeur}</Ink>
                                  {badge ? (
                                    <Reanimated.View entering={mouvementReduit === false ? ZoomIn.springify().damping(12) : undefined} style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8, backgroundColor: c.accent }}>
                                      <Ink size={11} weight="black" color="#FFFFFF">{badge}</Ink>
                                    </Reanimated.View>
                                  ) : null}
                                </View>
                                <Ink size={10.5} weight="extraBold" color={encre} style={{ opacity: 0.6 }}>{r.unite}</Ink>
                              </View>
                            );
                          })()}
                          <Pressable onPress={() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); r.plus(); }} accessibilityRole="button" accessibilityLabel={r.cle === 'kg' ? traduire('Monter la charge') : traduire('Une répétition de plus')} hitSlop={4} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(29,32,41,0.12)' : 'rgba(29,32,41,0.06)' })}>
                            <Ink size={20} weight="black" color={encre}>+</Ink>
                          </Pressable>
                        </View>
                      ))}
                    </View>
                    {objProchaine ? <Ink size={12.5} weight="black" color={c.accentText}>{traduire('Objectif du coach : {0}', objProchaine.reps)}</Ink> : null}
                    {pourquoi ? <Ink size={12.5} weight="bold" color={encre} style={{ opacity: 0.75 }}>{pourquoi}</Ink> : null}
                  </View>
                ) : ensuite ? (
                  <View style={{ borderRadius: 16, backgroundColor: blancA(0.7), paddingHorizontal: 12, paddingVertical: 10, gap: 2 }}>
                    <Ink size={13} weight="black" color={encre}>{ensuite}</Ink>
                  </View>
                ) : null}
                {derniere ? (
                  <ChoixRessenti
                    choisi={derniere.x.ressenti}
                    onChoix={(r: Ressenti) => updateExercise(current.id, (e) => ({ ...e, sets: appliquerRessenti(e.sets, derniere.i, r, { pas: pasDeCharge(unite), repsMin: e.cible?.repsMin }) }))}
                  />
                ) : null}
                <SuiteSeance exos={suiteR} onVoir={(id) => { const e = draft.exercises.find((x) => x.id === id); if (e) ouvrirApercu(e); }} taille={76} encre={encre} />
              </View>
            );
          })() : null}
        </RestBar>
      ) : null}

      {cardioFiniVu ? (
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', alignSelf: 'center', bottom: insets.bottom + 150, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 18, backgroundColor: ton('menthe').fond, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 }}>
          <Ink size={14} weight="extraBold" color={ton('menthe').encre}>{traduire('Cardio terminé')}</Ink>
        </View>
      ) : null}

      {annulable ? (
        <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 150, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingLeft: 16, paddingRight: 8, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, shadowColor: c.shadow, shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
          <Ink size={14} weight="bold" style={{ flex: 1 }}>{traduire('Série supprimée')}</Ink>
          <Pressable onPress={annulerSuppression} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.accentTint })}>
            <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Annuler')}</Ink>
          </Pressable>
        </View>
      ) : null}

      {ordreChoix === 'question' ? (
        <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + (annulable ? 214 : 150), gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, shadowColor: c.shadow, shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accentTint }}>
              <Icon name="up" size={18} color={c.accentText} strokeWidth={2.6} />
            </View>
            <Ink size={15} weight="extraBold" style={{ flex: 1 }}>{traduire('Garder ce nouvel ordre pour les prochaines séances ?')}</Ink>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => repondreOrdre('aujourdhui')} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : 'transparent', borderWidth: 1, borderColor: c.border })}>
              <Ink size={14} weight="bold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{traduire('Seulement aujourd’hui')}</Ink>
            </Pressable>
            <Pressable onPress={() => repondreOrdre('garder')} accessibilityRole="button" accessibilityLabel={traduire('Oui, garder ce nouvel ordre')} style={({ pressed }) => ({ flex: 1, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.accentTint })}>
              <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Oui')}</Ink>
            </Pressable>
          </View>
        </View>
      ) : null}

      {reposFiniVu ? (
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', alignSelf: 'center', bottom: insets.bottom + 150, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 18, backgroundColor: ton('menthe').fond, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 }}>
          <Ink size={14} weight="extraBold" color={ton('menthe').encre}>{traduire('Repos terminé')}</Ink>
        </View>
      ) : null}

      <ExercisePicker
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={addExercise}
        history={hist.map}
        recent={hist.recent}
        already={draft.exercises.map((e) => e.name)}
      />

      {/* 31 octobre 2026 : changer d'exercice (autre machine, recherche, ta machine) ou en enchainer un (superset) */}
      {(() => {
        const ex = changerFor ? draft.exercises.find((e) => e.id === changerFor.id) : null;
        return (
          <ChangerExercice
            visible={!!ex}
            onClose={() => setChangerFor(null)}
            mode={changerFor?.mode ?? 'changer'}
            nom={ex?.name ?? ''}
            muscle={ex?.muscle}
            deja={draft.exercises.map((e) => e.name)}
            history={hist.map}
            portees={changerFor?.mode === 'changer' || !!draft.programme}
            dansProgramme={!!draft.programme}
            onChoisir={choisirChangement}
          />
        );
      })()}

      {/* Options d'un exercice */}
      {/* 7 novembre 2026 : plusieurs entrainements de la montre vont avec ce cardio */}
      <FeuilleChoixMontre visible={!!choixMontre} liste={choixMontre?.liste ?? []} onChoisir={(w) => choixMontre && appliquerMontre(choixMontre.exoId, w)} onClose={() => setChoixMontre(null)} />
      {/* 7 novembre 2026 : « J'ai commencé plus tôt » */}
      {!draft.form ? <FeuilleDebut visible={debutOuvert} debut={draft.startedAt} maintenant={Date.now()} suggestions={suggDebut.liste} lecture={suggDebut.lecture} onValider={changerDebut} onClose={() => setDebutOuvert(false)} /> : null}
      {/* 31 octobre 2026 : « Ton cardio », type, duree, ou passer (components/yoroi/v2/seance/cardio/FeuilleChoixCardio.tsx) */}
      <FeuilleChoixCardio visible={!!exoChoixCardio} depart={departCardio} onValider={validerChoixCardio} onPasser={passerCardio} onFermer={() => setChoixCardioFor(null)} />

      {!draft.form ? <HorlogeSeance visible={horlogeOuverte} onClose={() => setHorlogeOuverte(false)} etat={horloge} setEtat={setHorloge} /> : null}

      <Sheet visible={reglagesSeanceOuverts} onClose={() => setReglagesSeanceOuverts(false)} title={traduire('Réglages de la séance')}>
        {pageReglages === 'sons' ? (
          <View style={{ gap: 12 }}>
            <RetourReglages titre={traduire('Sons')} onRetour={() => setPageReglages('liste')} />
            <ReglagesSons />
          </View>
        ) : pageReglages === 'repos' ? (
          <View style={{ gap: 12 }}>
            <RetourReglages titre={traduire('Repos par défaut')} onRetour={() => setPageReglages('liste')} />
            <ReposParDefaut />
          </View>
        ) : pageReglages === 'series' ? (
          <View style={{ gap: 12 }}>
            <RetourReglages titre={traduire('Valeurs des séances précédentes')} onRetour={() => setPageReglages('liste')} />
            <Preremplissage />
          </View>
        ) : pageReglages === 'barre' ? (
          <View style={{ gap: 12 }}>
            <RetourReglages titre={traduire('Ma barre et mes disques')} onRetour={() => setPageReglages('liste')} />
            <MaBarreDisques unite={unite === 'lb' ? 'lb' : 'kg'} />
          </View>
        ) : (
        <View style={{ gap: 12 }}>
          {/* 1er novembre 2026 (AT) : pesee avant et apres seance, perte d'eau (components/yoroi/v2/corps/PeseeSeance.tsx) */}
          {!draft.form ? <PeseeSeanceRapide debut={hhmm(new Date(draft.startedAt))} /> : null}
          {/* 30 octobre 2026 (B) : coupe, aucun repos ne se lance apres une serie, donc ni son ni notification */}
          {!draft.form ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {illus.stickers ? <Image source={illus.img('sablier')} style={{ width: 30, height: 30, marginVertical: -4 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : <Icon name="clock" size={20} color={c.textSecondary} />}
              <Ink size={15} weight="bold" style={{ flex: 1 }}>{traduire('Minuteur de repos')}</Ink>
              <Interrupteur value={minuteurOn !== false} onValueChange={changerMinuteur} accessibilityLabel={traduire('Minuteur de repos')} />
            </View>
          ) : null}
          {/* 31 octobre 2026 : sonnerie de fin de repos, alarme du systeme quand le telephone le permet (lib/v2/seances/alarmeRepos.ts) */}
          {!draft.form && minuteurOn !== false ? <SonnerieFinRepos /> : null}
          {!draft.form && minuteurOn !== false ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {illus.stickers ? <Image source={illus.img('chrono')} style={{ width: 30, height: 30, marginVertical: -4 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : <Icon name="clock" size={20} color={c.textSecondary} />}
            <Ink size={15} weight="bold" style={{ flex: 1 }}>{traduire("Repos entre les séries")}</Ink>
            <Pressable onPress={() => changeRest(-15)} accessibilityLabel={traduire("Moins 15 secondes de repos")} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.fillSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="minus" size={16} strokeWidth={2.8} />
            </Pressable>
            <Ink size={17} weight="black" style={{ minWidth: 48, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{fmtClock(reposAffiche)}</Ink>
            <Pressable onPress={() => changeRest(15)} accessibilityLabel={traduire("Plus 15 secondes de repos")} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.fillSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="plus" size={16} strokeWidth={2.8} />
            </Pressable>
          </View> : null}
          {/* 7 décembre 2026 (Hevy) : repos par défaut, conseillé par YOROI ou durée fixe (lib/v2/seances/reposDefaut.ts) */}
          {!draft.form && minuteurOn !== false ? (
            <LigneReglage
              titre={traduire('Repos par défaut')}
              valeur={resumeReposDefaut(reposDefautR)}
              onPress={() => setPageReglages('repos')}
              icone={illus.stickers ? <Image source={illus.img('sablier')} style={{ width: 30, height: 30, marginVertical: -4 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : <Icon name="clock" size={20} color={c.textSecondary} />}
            />
          ) : null}
          {/* 7 décembre 2026 (Hevy) : d'où viennent les valeurs préremplies des séries (preremplissage.ts) */}
          {!draft.form ? (
            <LigneReglage
              titre={traduire('Valeurs des séances précédentes')}
              valeur={resumePrerempl(modeP)}
              onPress={() => setPageReglages('series')}
              icone={<Icon name="pencil" size={20} color={c.textSecondary} />}
            />
          ) : null}
          {/* 7 décembre 2026 (Houari, d'après Hevy) : les sons de la séance et ta barre, dans la même feuille */}
          {!draft.form ? (
            <LigneReglage
              titre={traduire('Sons')}
              valeur={resumeSons(sonsSeanceR)}
              onPress={() => setPageReglages('sons')}
              icone={illus.stickers ? <Image source={illus.img('haut_parleur')} style={{ width: 30, height: 30, marginVertical: -4 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : <Icon name="play" size={20} color={c.textSecondary} />}
            />
          ) : null}
          {!draft.form ? (
            <LigneReglage
              titre={traduire('Ma barre et mes disques')}
              valeur={resumeBarre(maBarreR.barre, unite === 'lb' ? 'lb' : 'kg')}
              onPress={() => setPageReglages('barre')}
              icone={illus.stickers ? <Image source={illus.img('barre')} style={{ width: 30, height: 30, marginVertical: -4 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : <Icon name="bolt" size={20} color={c.textSecondary} />}
            />
          ) : null}
          <TextInput
            value={draft.notes}
            onChangeText={(t) => update((d) => ({ ...d, notes: t }))}
            placeholder={traduire("Une note sur ta séance")}
            placeholderTextColor={c.textMuted}
            multiline
            accessibilityLabel={traduire("Note sur la séance")}
            style={[fontStyle('medium'), { minHeight: 44, fontSize: 15, color: c.ink, paddingVertical: 8 }]}
          />
        </View>
        )}
      </Sheet>

      {/* 30 novembre 2026 : le pas de la pile de la machine, garde pour cet exercice (lib/v2/seances/pasPile.ts) */}
      <Sheet visible={pasPileOuvert && !!current} onClose={() => setPasPileOuvert(false)} title={traduire('Les chiffres de ta machine')}>
        {current ? (
          <View style={{ gap: 12 }}>
            <Ink size={14} color={c.textSecondary}>{traduire('Choisis l’écart entre deux plaques de la pile. Les boutons moins et plus suivront exactement les chiffres écrits sur la machine.')}</Ink>
            <ChoiceRow
              options={[{ value: 0, label: traduire('Normal, 0,5 kg') }, ...PAS_PILE.map((p) => ({ value: p, label: p === 2.25 ? traduire('Pile en livres : 2,3, 4,5, 6,8 kg') : p === 4.5 ? traduire('Pile en livres : 4,5, 9, 13,5 kg') : traduire('{0} kg', fmtNum(p)) }))]}
              columns={1}
              value={pasDe(pasPile, current.name) ?? 0}
              onChange={(v) => {
                const pas = v ? Number(v) : null;
                setPasPileOuvert(false);
                void enregistrerPasPile(current.name, pas).then(setPasPile);
                if (pas) updateExercise(current.id, (e) => ({ ...e, sets: e.sets.map((x) => (x.done ? x : { ...x, weight: surLaPile(x.weight, pas) })) }));
              }}
            />
          </View>
        ) : null}
      </Sheet>

      <Sheet visible={!!menuEx} onClose={() => setMenuFor(null)} title={traduire(menuEx?.name)}>
        {menuEx ? (
          <View style={{ gap: 8 }}>
            {/* 8 décembre 2026 (Houari : « je n'ai plus l'option pour changer d'exercice s'il n'est pas dispo ») : la séance
                en liste n'avait plus le lien « Changer » de la vue d'avant ; il est remis ici, en premier */}
            {!draft.form ? (
              <MenuRow icon="swap" label={traduire('Remplacer l’exercice')} onPress={() => { setMenuFor(null); ouvrirRemplacer(menuEx); }} />
            ) : null}
            <MenuRow icon="up" label={traduire("Monter dans la séance")} onPress={() => moveExercise(menuEx.id, -1)} disabled={draft.exercises[0]?.id === menuEx.id} />
            <MenuRow icon="down" label={traduire("Descendre dans la séance")} onPress={() => moveExercise(menuEx.id, 1)} disabled={draft.exercises[draft.exercises.length - 1]?.id === menuEx.id} />
            <MenuRow icon="pencil" label={menuEx.notes ? traduire('Modifier la note') : traduire('Ajouter une note')} onPress={() => { setMenuFor(null); setNoteFor(menuEx.id); }} />
            {/* 31 octobre 2026 : superset, pour tous les exercices (l'entree visible est dans le bloc abdos) */}
            {!draft.form && !menuEx.cardio ? <MenuRow icon="plus" label={traduire('Enchaîner un exercice')} onPress={() => { setMenuFor(null); setChangerFor({ id: menuEx.id, mode: 'enchainer' }); }} /> : null}
            {!draft.form && estEnGroupe(draft.exercises, menuEx.id) ? (
              <MenuRow icon="close" label={traduire('Sortir du superset')} onPress={() => sortirDuGroupe(menuEx)} />
            ) : !draft.form && !menuEx.cardio && draft.exercises[draft.exercises.length - 1]?.id !== menuEx.id && !draft.exercises[draft.exercises.findIndex((e) => e.id === menuEx.id) + 1]?.cardio ? (
              <MenuRow icon="lien" label={traduire('Lier à l’exercice suivant')} onPress={() => { setMenuFor(null); update((d) => ({ ...d, exercises: lierAuSuivant(d.exercises, menuEx.id) })); }} />
            ) : null}
            <MenuRow icon="swap" label={sansPrise(menuEx.name).prise ? traduire('Prise : {0}', traduire(PRISES.find((x) => x.id === sansPrise(menuEx.name).prise)?.label ?? '')) : traduire('Prise')} onPress={() => { setMenuFor(null); setPriseFor(menuEx.id); }} />
            {/* 30 novembre 2026 : « Je n'aime pas cet exercice » : il ne t'est plus proposé, et tu choisis par quoi le remplacer */}
            {!draft.form && !menuEx.cardio ? (
              <MenuRow icon="close" label={traduire('Je n’aime pas cet exercice')} onPress={() => {
                const nom = sansPrise(menuEx.name).base;
                setMenuFor(null);
                void ecarterExercice(nom, 'naime').then((l) => setEcartes(nomsEcartes(l)));
                setChangerFor({ id: menuEx.id, mode: 'changer' });
              }} />
            ) : null}
            <MenuRow icon="trash" label={traduire("Supprimer l’exercice")} danger onPress={() => supprimerExercice(menuEx)} />
          </View>
        ) : null}
      </Sheet>

      {/* 26 octobre 2026 : la prise sur la meme machine (lib/v2/seance/prise.ts), suivie comme un exercice a part */}
      <Sheet visible={!!priseEx} onClose={() => setPriseFor(null)} title={traduire('Prise')}>
        {priseEx ? (
          <View style={{ gap: 10 }}>
            <Ink size={14} color={c.textSecondary}>{traduire(EXPLICATION_PRISE)}</Ink>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {PRISES.map((x) => {
                const on = sansPrise(priseEx.name).prise === x.id;
                return (
                  <Pressable key={x.id} onPress={() => choisirPrise(priseEx, on ? null : x.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 16, borderRadius: 14, justifyContent: 'center', backgroundColor: on ? c.primary : pressed ? c.fillSubtle : c.fillSoft })}>
                    <Ink size={15} weight="extraBold" color={on ? c.onPrimary : c.ink}>{traduire(x.label)}</Ink>
                  </Pressable>
                );
              })}
            </View>
            {sansPrise(priseEx.name).prise ? (
              <Pressable onPress={() => choisirPrise(priseEx, null)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                <Ink size={14} weight="extraBold" color={c.accent}>{traduire('Sans prise précise')}</Ink>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </Sheet>

      {/* 14 décembre 2026 : combien de répétitions et pourquoi, les 4 buts, le tien en avant */}
      <Sheet visible={!!butsFor} onClose={() => setButsFor(null)} title={traduire('Combien de répétitions, et pourquoi')} scroll>
        {butsFor ? <ButsRepetitions but={butReps} repsMin={butsFor.repsMin} repsMax={butsFor.repsMax} /> : null}
      </Sheet>
      {/* 30 octobre 2026 (E) : remplacer un exercice, la raison puis une alternative a la fois */}
      <Sheet visible={!!remplacerFor} onClose={() => setRemplacerFor(null)} title={traduire('Remplacer l’exercice')}>
        {(() => {
          const r = remplacerFor;
          const ex = r ? draft.exercises.find((e) => e.id === r.id) : null;
          if (!r || !ex) return null;
          const garder = (
            <Pressable onPress={() => setRemplacerFor(null)} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={14} weight="extraBold" color={c.textSecondary} numberOfLines={1}>{traduire('Garder {0}', sansTiret(traduire(nomFr(ex.name))))}</Ink>
            </Pressable>
          );
          if (!r.raison) {
            const raisons: { id: 'occupee' | 'salle' | 'douleur'; label: string; sub: string; sticker: 'sablier' | 'barre' | 'recuperation'; icon: 'timer' | 'dumbbell' | 'heart' }[] = [
              { id: 'occupee', label: traduire('Machine occupée'), sub: traduire('Pour cette séance seulement'), sticker: 'sablier', icon: 'timer' },
              { id: 'salle', label: traduire('Pas dans ma salle'), sub: traduire('Il ne te sera plus proposé'), sticker: 'barre', icon: 'dumbbell' },
              { id: 'douleur', label: traduire('Ça me fait mal'), sub: traduire('Il ne te sera plus proposé'), sticker: 'recuperation', icon: 'heart' },
            ];
            return (
              <View style={{ gap: 8 }}>
                {raisons.map((x) => (
                  <Pressable key={x.id} onPress={() => choisirRaison(x.id)} accessibilityRole="button" accessibilityLabel={`${x.label}, ${x.sub}`} style={({ pressed }) => ({ minHeight: 64, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, backgroundColor: pressed ? c.fillSubtle : c.fillSoft })}>
                    <StickerOuIcone sticker={x.sticker} icon={x.icon} size={38} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Ink size={15} weight="extraBold">{x.label}</Ink>
                      <Ink size={12.5} color={c.textSecondary}>{x.sub}</Ink>
                    </View>
                  </Pressable>
                ))}
                {garder}
              </View>
            );
          }
          if (r.liste.length === 0) {
            return (
              <View style={{ gap: 10 }}>
                <Ink size={14} color={c.textSecondary}>{traduire('Pas d’autre exercice du même muscle à te proposer.')}</Ink>
                {garder}
              </View>
            );
          }
          const nom = r.liste[r.i % r.liste.length];
          return (
            <View style={{ gap: 12 }}>
              <View style={{ alignItems: 'center', gap: 8 }}>
                <ExoDemo nom={nom} taille={120} arrondi={20} />
                <Ink size={20} weight="black" tight style={{ textAlign: 'center' }}>{sansTiret(traduire(nomFr(nom)))}</Ink>
                <Ink size={12.5} weight="bold" color={c.textMuted}>{traduire('{0} sur {1}', (r.i % r.liste.length) + 1, r.liste.length)}</Ink>
              </View>
              <BoutonPrincipal onPress={() => prendreAlternative(nom)} label={traduire('Je prends')} rayon={20} tailleTexte={16} />
              {r.liste.length > 1 ? (
                <Pressable onPress={() => setRemplacerFor({ ...r, i: r.i + 1 })} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.fillSoft })}>
                  <Ink size={15} weight="extraBold">{traduire('Suivante')}</Ink>
                </Pressable>
              ) : null}
              {garder}
            </View>
          );
        })()}
      </Sheet>

      {/* Note d'un exercice */}
      <Sheet visible={!!noteEx} onClose={() => setNoteFor(null)} title={traduire("Note de l’exercice")}>
        {noteEx ? (
          <View style={{ gap: 12 }}>
            <TextInput
              value={noteEx.notes ?? ''}
              onChangeText={(t) => updateExercise(noteEx.id, (e) => ({ ...e, notes: t }))}
              placeholder={traduire("Réglage du banc, sensation, consigne du coach")}
              placeholderTextColor={c.textMuted}
              multiline
              autoFocus
              style={[fontStyle('medium'), { minHeight: 90, fontSize: 16, color: c.ink, padding: 14, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, textAlignVertical: 'top' }]}
            />
            <BoutonPrincipal onPress={() => setNoteFor(null)} label={traduire("Valider")} rayon={20} tailleTexte={16} />
          </View>
        ) : null}
      </Sheet>

      {/* Fin de seance */}
      {/* 6 décembre 2026 (Houari : « une bonne pop-up bien au milieu, plus belle ») : fenêtre centrée, médaille en haut, chiffres en grand */}
      <Sheet centre visible={finishOpen} onClose={() => setFinishOpen(false)} title={draft.editId ? traduire('Enregistrer les changements ?') : draft.form ? traduire('Enregistrer la séance ?') : summary.sets > 0 ? traduire('Bien joué !') : traduire('Terminer la séance ?')} scroll>
        <View style={{ alignItems: 'center', gap: 4, marginTop: -2 }}>
          {summary.sets > 0 ? <StickerSinon nom={summary.records > 0 ? 'medaille_or' : 'medaille_argent'} taille={72} /> : null}
          <Ink size={14.5} weight="extraBold" color={c.textSecondary} numberOfLines={1}>
            {draft.label && sansTiret(draft.label) !== getSportName(draft.sport) ? sansTiret(traduire(draft.label)) : traduire(getSportName(draft.sport))}
          </Ink>
        </View>
        {/* 6 décembre 2026 : juste après « Tout valider », la confirmation verte qui se pose avec un petit rebond */}
        {toutValide && summary.pending === 0 ? (
          <Reanimated.View entering={ZoomIn.springify().damping(13)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, backgroundColor: theme.isDark ? 'rgba(95,192,143,0.18)' : '#E3F5EA' }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.isDark ? '#8FE0B4' : '#1C6B45' }}>
              <Icon name="check" size={18} color="#FFFFFF" strokeWidth={3} />
            </View>
            <Ink size={15.5} weight="black" color={theme.isDark ? '#8FE0B4' : '#1C6B45'} style={{ flex: 1 }}>{traduire('Toutes tes séries sont validées')}</Ink>
          </Reanimated.View>
        ) : null}
        {/* series pas encore validees : en haut, avec de quoi agir (16 octobre 2026) */}
        {summary.pending > 0 ? (
          <View style={{ gap: 10, padding: 14, borderRadius: 18, backgroundColor: intensite(3).tint }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="clock" size={20} color={intensite(3).text} strokeWidth={2.6} />
              <Ink size={15} weight="extraBold" color={intensite(3).text} style={{ flex: 1 }}>
                {summary.pending === 1 ? traduire('Une série pas encore validée') : traduire("{0} séries pas encore validées", summary.pending)}
              </Ink>
            </View>
            <Ink size={13} color={c.textSecondary}>
              {summary.pending === 1 ? traduire('Elle ne comptera pas tant que tu ne la valides pas.') : traduire('Elles ne comptent pas tant que tu ne les valides pas.')}
              {summary.pendingValid < summary.pending ? traduire(' Celles à 0 répétition restent de côté.') : ''}
            </Ink>
            {/* 3 novembre 2026 : exercice par exercice, combien de series manquent (lib/v2/seances/etatExo.ts) */}
            {draft.exercises.map((e) => {
              const et = e.cardio ? null : etatExo(e);
              if (!et || et.etat !== 'incomplet') return null;
              return (
                <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ink size={14} weight="extraBold" style={{ flex: 1 }} numberOfLines={1}>{sansTiret(traduire(nomFr(e.name)))}</Ink>
                  <AlerteManquantes n={et.manquantes} compact />
                </View>
              );
            })}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {summary.pendingValid > 0 ? (
                <BoutonPrincipal onPress={validateAll} haptique="light" accessibilityLabel={summary.pendingValid === 1 ? traduire('Valider la série restante') : traduire("Valider les {0} séries restantes", summary.pendingValid)} label={traduire("Tout valider")} hauteur={46} rayon={14} tailleTexte={14} lignes={1} compact style={{ flex: 1 }} />
              ) : null}
              <Pressable onPress={showPending} accessibilityRole="button" accessibilityLabel={traduire("Voir les séries à valider")} style={({ pressed }) => ({ flex: 1, minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : blancA(0.75), borderWidth: 1, borderColor: c.border })}>
                <Ink size={14} weight="extraBold">{traduire("Voir")}</Ink>
              </Pressable>
            </View>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <StatDuree debut={draft.startedAt} minutes={draft.form && draft.details ? draft.details.duration : null} />
          <Stat ton="ciel" label={traduire("séries")} value={String(summary.sets)} />
          {/* pas de « 0 kg soulevés » : le tonnage n'apparait que s'il y en a un (poids du corps exclu) */}
          {summary.tonnage > 0 ? <Stat ton="peche" label={accordSouleve(summary.tonnage, unite)} value={formatTonnage(summary.tonnage, unite)} /> : null}
        </View>
        {summary.records > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: ton('peche').fond }}>
            <Hanko size={34} />
            <Ink size={15} weight="extraBold" style={{ flex: 1 }}>{summary.records === 1 ? traduire('Un record battu aujourd’hui') : traduire("{0} records battus aujourd’hui", summary.records)}</Ink>
          </View>
        ) : null}
        <Ink size={14} weight="bold" color={c.textSecondary} style={{ paddingHorizontal: 4 }}>{traduire("Comment c’était ?")}</Ink>
        <ChoiceRow options={INTENSITIES} value={draft.intensity ?? null} onChange={(v) => update((d) => ({ ...d, intensity: v }))} columns={4} niveau={niveauRpe} />
        {/* 24 octobre 2026 : l'essentiel d'abord ; muscles, lieu et note replies (Houari : « mettre de l'ordre ») */}
        {!draft.form ? (
          <Pressable onPress={() => setPlusOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: plusOpen }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
            <Ink size={14} weight="extraBold" color={c.accent} style={{ flex: 1 }}>{plusOpen ? traduire('Moins de détails') : traduire('Plus de détails : muscles, lieu, note')}</Ink>
            <Icon name={plusOpen ? 'up' : 'down'} size={16} color={c.accent} />
          </Pressable>
        ) : null}
        {draft.form || plusOpen ? (
        <>
        {/* muscles devines depuis les exercices : replies, on les ouvre pour corriger */}
        <Pressable onPress={() => setMusclesOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: musclesOpen }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: blancA(0.75), borderWidth: 1, borderColor: c.border }}>
          <View style={{ flex: 1 }}>
            <Ink size={14} weight="bold" color={c.textSecondary}>{traduire("Muscles travaillés")}</Ink>
            {!musclesOpen && shownMuscles.length > 0 ? <Ink size={13} weight="bold" numberOfLines={2}>{MUSCLES.filter((m) => shownMuscles.includes(m.id)).map((m) => m.name).join(', ')}</Ink> : null}
          </View>
          <Icon name={musclesOpen ? 'up' : 'down'} size={16} color={c.textMuted} />
        </Pressable>
        {musclesOpen ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {MUSCLES.map((m) => {
              const on = shownMuscles.includes(m.id);
              return (
                <Pressable key={m.id} onPress={() => toggleMuscle(m.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ minHeight: 40, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center', backgroundColor: on ? c.primary : c.fillSoft }}>
                  <Ink size={13} weight="bold" color={on ? c.onPrimary : c.ink}>{sansTiret(traduire(m.name))}</Ink>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {draft.details ? <SessionDetailsForm value={draft.details} onChange={setDetails} sport={draft.sport} showWhen={!!draft.form} /> : null}
        </>
        ) : null}
        {summary.sets === 0 && !draft.form ? (
          <Ink size={14} color={c.textSecondary} style={{ paddingHorizontal: 4 }}>{traduire("Valide au moins une série pour enregistrer ta séance.")}</Ink>
        ) : null}
        <BoutonPrincipal onPress={save} disabled={!enregistree && (saving || (summary.sets === 0 && !draft.form))} loading={saving && !enregistree} reussi={enregistree ? traduire('Séance enregistrée') : false} label={draft.editId ? traduire('Enregistrer les changements') : traduire('Enregistrer la séance')} />
        {/* 7 décembre 2026 (Houari : « fais mieux les boutons pour terminer ou abandonner ») : deux vrais boutons.
            Continuer referme la fenêtre ; Abandonner est un bouton rouge bien visible (il demande encore confirmation) */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <BoutonMorph onPress={() => setFinishOpen(false)} couleur={c.accent} cadre={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={traduire('Continuer')} style={({ pressed }) => ({ flex: 1, minHeight: 54, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.surface, borderWidth: 1.5, borderColor: c.divider })}>
            <Icon name="play" size={18} color={c.ink} />
            <Ink size={15} weight="extraBold" color={c.ink}>{traduire('Continuer')}</Ink>
          </BoutonMorph>
          <BoutonMorph onPress={abandon} couleur={theme.isDark ? '#E5484D' : '#D92D20'} cadre={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={draft.form ? traduire('Quitter') : traduire('Abandonner')} style={({ pressed }) => ({ flex: 1, minHeight: 54, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? (theme.isDark ? '#4A1F22' : '#F9D6D6') : theme.isDark ? '#3A1A1D' : '#FDECEC', borderWidth: 1.5, borderColor: theme.isDark ? '#7A2E33' : '#F4B4B4' })}>
            <Icon name="trash" size={18} color={theme.isDark ? '#FF9B9B' : '#B42318'} />
            <Ink size={15} weight="extraBold" color={theme.isDark ? '#FF9B9B' : '#B42318'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{draft.form ? traduire('Quitter') : traduire('Abandonner')}</Ink>
          </BoutonMorph>
        </View>
      </Sheet>
    </View>
  );
}

type Etape =
  | { quoi: 'valider'; serie: number; total: number; detail: string; possible: boolean }
  | { quoi: 'suivant'; nom: string }
  | { quoi: 'terminer' }
  | { quoi: 'ajouter' };

/** La barre fixe du bas : une seule grande action a la fois, et l'exercice suivant toujours a portee */
function BarreAction({ bottom, etape, aSuivre, onValider, onSuivant, onApercu, vignette, onTerminer, onAjouter }: { bottom: number; etape: Etape; aSuivre: string | null; onValider: () => void; onSuivant: () => void; onApercu: () => void; vignette: React.ReactNode; onTerminer: () => void; onAjouter: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  // 7 décembre 2026 (Houari) : comme partout depuis la vidéo « app premium », valider une série resserre le bouton
  // en rond vert avec la coche, un court instant, puis il revient pour la série suivante
  // 7 décembre 2026 (Houari : « quand je valide, l'animation qu'on avait discutée ») : la série ne part qu'une fois
  // le rond vert affiché (DUREE_MORPH_MS) ; avant, le repos s'ouvrait aussitôt par dessus et cachait l'animation
  const [serieOk, marquerSerieOk] = useReussi(DUREE_MORPH_MS + 450);
  const enCours = React.useRef(false);
  const validerAvecRond = () => {
    if (enCours.current) return;
    enCours.current = true;
    marquerSerieOk();
    setTimeout(() => {
      enCours.current = false;
      onValider();
    }, DUREE_MORPH_MS);
  };
  const principal =
    etape.quoi === 'valider'
      ? { label: traduire('Valider la série {0} sur {1}', etape.serie, etape.total), sous: etape.detail, icon: 'check' as const, onPress: validerAvecRond, fond: c.primary, texte: c.onPrimary, actif: etape.possible }
      : etape.quoi === 'suivant'
        ? { label: traduire('Exercice suivant'), sous: etape.nom, icon: 'chevron' as const, onPress: onSuivant, fond: ton('menthe').fond, texte: ton('menthe').encre, actif: true }
        : etape.quoi === 'terminer'
          ? { label: traduire('Terminer la séance'), sous: traduire('Tout est fait, bravo'), icon: 'check' as const, onPress: onTerminer, fond: c.primary, texte: c.onPrimary, actif: true }
          : { label: traduire('Ajouter un exercice'), sous: '', icon: 'plus' as const, onPress: onAjouter, fond: c.primary, texte: c.onPrimary, actif: true };
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 10, paddingBottom: bottom + 10, backgroundColor: c.background, gap: 8 }}>
      {aSuivre ? (
        // 6 décembre 2026 (Houari) : toucher le nom montre l'exercice suivant (aperçu) ; seul « Passer » fait passer
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable onPress={onApercu} accessibilityRole="button" accessibilityLabel={traduire('Voir {0}', aSuivre)} hitSlop={6} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
            {vignette}
            <View style={{ flex: 1 }}>
              <Ink size={11.5} weight="bold" color={c.textMuted}>{traduire('À suivre')}</Ink>
              <Ink size={14} weight="extraBold" color={c.ink} numberOfLines={1}>{aSuivre}</Ink>
            </View>
          </Pressable>
          <Pressable onPress={onSuivant} accessibilityRole="button" accessibilityLabel={traduire('Passer à {0}', aSuivre)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40, paddingHorizontal: 10, borderRadius: 999, backgroundColor: c.surface }}>
            <Ink size={12.5} weight="extraBold" color={c.accentText}>{traduire('Passer')}</Ink>
            <Icon name="chevron" size={14} color={c.accentText} />
          </Pressable>
        </View>
      ) : null}
      {principal.fond === c.primary ? (
        // 28 octobre 2026 : l'action principale (valider, terminer, ajouter) prend le bouton principal partage
        <BoutonPrincipal
          onPress={principal.onPress}
          disabled={!principal.actif}
          reussi={serieOk ? traduire('Série validée') : false}
          accessibilityLabel={principal.sous ? `${principal.label}, ${principal.sous}` : principal.label}
          hauteur={etape.quoi === 'valider' ? 72 : 64}
          rayon={etape.quoi === 'valider' ? 26 : 22}
          styleBouton={{ justifyContent: 'flex-start', gap: 12, paddingHorizontal: 16 }}
        >
          {(col) => etape.quoi === 'valider' ? (
            // 7 décembre 2026 (Houari : « le bouton valider, plus beau ») : la coche dans un rond blanc, la série en
            // petit, la charge en grand, et les points des séries à droite
            <>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: principal.actif ? '#FFFFFF' : blancA(0.7), alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: principal.actif ? 0.18 : 0, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } }}>
                <Icon name="check" size={24} color={principal.actif ? c.primary : c.textMuted} strokeWidth={3.4} />
              </View>
              <View style={{ flex: 1 }}>
                <Ink size={11.5} weight="black" color={col} style={{ letterSpacing: 1, opacity: 0.85 }} numberOfLines={1}>{traduire('VALIDER LA SÉRIE {0} SUR {1}', etape.serie, etape.total)}</Ink>
                <Ink size={21} weight="black" color={col} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontVariant: ['tabular-nums'] }}>{etape.detail || traduire('Valider la série')}</Ink>
              </View>
              {etape.total > 1 && etape.total <= 8 ? (
                <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  {Array.from({ length: etape.total }, (_, i) => (
                    <View key={i} style={{ width: i === etape.serie - 1 ? 16 : 7, height: 7, borderRadius: 4, backgroundColor: col, opacity: i < etape.serie - 1 ? 0.95 : i === etape.serie - 1 ? 1 : 0.3 }} />
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <>
              <View style={{ width: 38, height: 38, borderRadius: 14, backgroundColor: principal.actif ? 'rgba(255,255,255,0.18)' : blancA(0.7), alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={principal.icon} size={22} color={col} strokeWidth={3} />
              </View>
              <View style={{ flex: 1 }}>
                <Ink size={17} weight="black" color={col} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{principal.label}</Ink>
                {principal.sous ? <Ink size={13} weight="bold" color={col} style={{ opacity: 0.82 }} numberOfLines={1}>{principal.sous}</Ink> : null}
              </View>
            </>
          )}
        </BoutonPrincipal>
      ) : (
    <Pressable
          onPress={() => {
            if (!principal.actif) return;
            impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
            principal.onPress();
          }}
          disabled={!principal.actif}
          accessibilityRole="button"
          accessibilityLabel={principal.sous ? `${principal.label}, ${principal.sous}` : principal.label}
          style={({ pressed }) => ({ minHeight: 64, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, backgroundColor: !principal.actif ? c.fillSoft : principal.fond, opacity: pressed ? 0.85 : 1 })}
        >
          <View style={{ width: 38, height: 38, borderRadius: 14, backgroundColor: blancA(0.7), alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={principal.icon} size={22} color={principal.actif ? principal.texte : c.textMuted} strokeWidth={3} />
          </View>
          <View style={{ flex: 1 }}>
            <Ink size={17} weight="black" color={principal.actif ? principal.texte : c.textMuted} numberOfLines={1}>{principal.label}</Ink>
            {principal.sous ? <Ink size={13} weight="bold" color={principal.actif ? principal.texte : c.textMuted} style={{ opacity: 0.8 }} numberOfLines={1}>{principal.sous}</Ink> : null}
          </View>
        </Pressable>
      )}
    </View>
  );
}

/*
 * 1er novembre 2026 (audit de performance) : ce qui bouge chaque seconde a sa propre horloge.
 * Avant, useNow(1000) en haut de l'ecran redessinait toutes les cartes et toutes les series chaque seconde.
 */
const ChronoSeance = React.memo(function ChronoSeance({ debut, taille = 26 }: { debut: number; taille?: number }) {
  const now = useNow(1000);
  return <Ink size={taille} weight="black" tight style={{ fontVariant: ['tabular-nums'], textAlign: taille > 26 ? 'center' : 'left' }}>{fmtClock(Math.floor((now - debut) / 1000))}</Ink>;
});

/** duree de la feuille de fin : fixe pour une seance saisie, en direct sinon */
const StatDuree = React.memo(function StatDuree({ debut, minutes }: { debut: number; minutes: number | null }) {
  const now = useNow(1000, minutes === null);
  return <Stat ton="creme" label={traduire("durée")} value={fmtMinutes(minutes !== null ? minutes : Math.floor((now - debut) / 1000) / 60)} />;
});

/** 25 octobre 2026 : le coach en direct, une phrase qui change a chaque moment (lib/v2/seance/coachSeance.ts) */
const CoachDirect = React.memo(function CoachDirect({ draft, femme, unite, sports }: { draft: MuscuDraft; femme: boolean; unite: ReturnType<typeof useUnitePoids>; sports?: FamilleCombat | null }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const now = useNow(1000, !draft.form);
  const lb = unite === 'lb';
  const mot = draft.form ? null : coachSeance(draft, {
    femme,
    maintenant: now,
    charge: (kg) => (lb ? traduire('{0} lb', fmtNum(saisieDepuisKg(kg, unite))) : traduire('{0} kg', fmtNum(kg))),
    nom: (n) => sansTiret(traduire(nomFr(n))),
    famille: sports ?? null,
    muscle: (() => { const ex = draft.exercises.find((e) => e.id === draft.currentId) ?? draft.exercises[0]; return ex ? musclePour(ex.name, { muscle: ex.muscle, perso: machinesEnMemoire() }) : null; })(),
  });
  if (!mot) return null;
  const fort = mot.moment === 'derniere' || mot.moment === 'fin' || mot.moment === 'moitie';
  const sport = mot.moment === 'sport';
  return (
    <Reanimated.View key={mot.texte} entering={FadeIn.duration(320)} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: fort ? ton('lilas').fond : sport ? ton('peche').fond : c.accentTint }}>
      <StickerSinon nom="coach" taille={30} />
      <View style={{ flex: 1 }}>
        <TexteColore texte={mot.texte} taille={14.5} couleur={c.ink} style={{ lineHeight: 20 }} />
      </View>
    </Reanimated.View>
  );
});

/**
 * 7 décembre 2026 (maquette validée par Houari) : le coach en direct de l'écran de série. L'objectif du jour, ta
 * forme, et sa phrase : juste après une série, une phrase qui motive (le record en or) ; si tu traînes après le
 * repos, « ne relâche pas » ; sinon la phrase du moment (coachSeance). Jamais de « frérot ».
 */
const CoachEnDirect = React.memo(function CoachEnDirect({ draft, femme, unite, sports, objectif, onForme }: { draft: MuscuDraft; femme: boolean; unite: ReturnType<typeof useUnitePoids>; sports?: FamilleCombat | null; objectif: string | null; onForme: (f: Forme) => void }) {
  const now = useNow(1000, !draft.form);
  const lb = unite === 'lb';
  const ex = draft.exercises.find((e) => e.id === draft.currentId) ?? draft.exercises[0];
  const mot = draft.form ? null : coachSeance(draft, {
    femme,
    maintenant: now,
    charge: (kg) => (lb ? traduire('{0} lb', fmtNum(saisieDepuisKg(kg, unite))) : traduire('{0} kg', fmtNum(kg))),
    nom: (n) => sansTiret(traduire(nomFr(n))),
    famille: sports ?? null,
    muscle: ex ? musclePour(ex.name, { muscle: ex.muscle, perso: machinesEnMemoire() }) : null,
  });
  const faites = draft.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done && x.type !== 'warmup').length, 0);
  const derniere = draft.derniereSerie ?? null;
  const lent = !draft.restEndsAt && enRetard(derniere, draft.restTotal || draft.restSec, now);
  const recent = !!derniere && now - derniere < 25_000;
  const tous = draft.exercises.flatMap((e) => e.sets).filter((x) => x.done && x.type !== 'warmup');
  const record = recent && !!tous.length && !!draft.exercises.some((e) => e.sets.some((x) => x.done && x.record && x.type !== 'warmup' && e.sets.filter((y) => y.done).slice(-1)[0]?.id === x.id));
  const finiExo = !!ex && ex.sets.length > 0 && ex.sets.every((x) => x.done);
  const message = lent ? phraseLenteur(faites) : recent ? phraseApresSerie(faites, { record, derniere: finiExo }) : mot?.texte ?? null;
  return <CarteCoachDirect objectif={objectif} message={message} forme={draft.forme ?? 'normal'} onForme={onForme} record={record} alerte={lent} />;
});

/** la carte cardio garde son horloge a la seconde, seule */
function CarteCardioEnDirect(p: Omit<React.ComponentProps<typeof CarteCardio>, 'maintenant'>) {
  const maintenant = useNow(1000);
  return <CarteCardio {...p} maintenant={maintenant} />;
}

function Stat({ label, value, ton: t }: { label: string; value: string; ton: TonSeance }) {
  const p = ton(t);
  // 6 décembre 2026 : le chiffre en grand, centré, dans la couleur de la case
  return (
    <View style={{ flex: 1, minWidth: 0, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 20, backgroundColor: p.fond, gap: 2, alignItems: 'center' }}>
      <Ink size={26} weight="black" tight color={p.encre} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{value}</Ink>
      <Ink size={12} weight="extraBold" color={p.encre} numberOfLines={1} style={{ opacity: 0.8 }}>{label.charAt(0).toUpperCase() + label.slice(1)}</Ink>
    </View>
  );
}

// 30 octobre 2026 : le sticker a la place de l'icone quand il y en a un (reglage Illustrations sur Stickers)
type IconeMenu = 'up' | 'down' | 'pencil' | 'trash' | 'swap' | 'plus' | 'close' | 'lien';
const STICKER_MENU: Partial<Record<IconeMenu, NomSticker>> = { up: 'fleches_haut_bas', down: 'fleches_haut_bas', pencil: 'crayon', trash: 'corbeille', plus: 'repeter', close: 'quitter', lien: 'chaine' };

function MenuRow({ icon, label, onPress, danger, disabled }: { icon: IconeMenu; label: string; onPress: () => void; danger?: boolean; disabled?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const sticker = STICKER_MENU[icon];
  const color = disabled ? c.textMuted : danger ? c.danger : c.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 54, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, backgroundColor: pressed ? c.fillSubtle : c.fillSoft, opacity: disabled ? 0.5 : 1 })}>
      {sticker ? <StickerSinon nom={sticker} taille={30}><Icon name={icon === 'lien' ? 'route' : icon} size={20} color={color} /></StickerSinon> : <Icon name={icon === 'lien' ? 'route' : icon} size={20} color={color} />}
      <Ink size={15} weight="bold" color={color}>{label}</Ink>
    </Pressable>
  );
}

function EmptyStart({ image, recent, onPick, onLibrary }: { image: ReturnType<typeof sportImage>; recent: ExerciseHistory[]; onPick: (h: ExerciseHistory) => void; onLibrary: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ gap: 14, marginTop: 10 }}>
      <View style={{ height: 230, borderRadius: 26, backgroundColor: ton('ciel').fond, overflow: 'hidden', padding: 20 }}>
        {image ? <Image source={image} style={{ position: 'absolute', right: -20, bottom: -40, width: 200, height: 266 }} resizeMode="contain" /> : null}
        <View style={{ maxWidth: '62%', gap: 6 }}>
          <Ink size={26} weight="black" tight>{traduire("Premier exercice ?")}</Ink>
          <Ink size={14} color={c.textSecondary}>{traduire("Choisis cet exercice : tes séries arrivent déjà remplies avec ta dernière fois.")}</Ink>
        </View>
        <Pressable onPress={onLibrary} accessibilityRole="button" style={({ pressed }) => ({ position: 'absolute', left: 20, bottom: 20, minHeight: 48, paddingHorizontal: 18, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: pressed ? blancA(0.75) : c.surface })}>
          <PlusPastille />
          <Ink size={15} weight="black" color={c.onPrimary}>{traduire("Choisir un exercice")}</Ink>
        </Pressable>
      </View>
      {recent.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Ink size={14} weight="bold" color={c.textSecondary} style={{ paddingHorizontal: 4 }}>{traduire("Tes exercices récents")}</Ink>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {recent.map((h) => (
              <Pressable key={h.name} onPress={() => onPick(h)} accessibilityRole="button" accessibilityLabel={traduire("Ajouter {0}", h.name)} style={({ pressed }) => [carteBlanche(c.surface, c.divider), { minHeight: 48, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, justifyContent: 'center', opacity: pressed ? 0.85 : 1 }]}>
                <Ink size={14} weight="extraBold">{sansTiret(traduire(h.name))}</Ink>
                <Ink size={11} color={c.textMuted}>{niceGroup(h.muscle)}</Ink>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
