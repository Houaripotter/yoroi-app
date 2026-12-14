/**
 * Detail d'un programme (24 octobre 2026) : pour qui, comment le suivre, chaque jour avec ses exercices,
 * et les etudes sur lesquelles il repose. Commencer, changer de programme ou l'arreter se fait ici.
 * 26 octobre 2026 (Houari : « on se perd, il y a deux façons d'afficher les séances ») : une seule façon de parcourir
 * les séances, des pastilles Upper A, Lower A... au dessus des mêmes cartes d'exercices ; la prochaine séance est
 * choisie au départ. Les guides (charge, poids de départ) sont regroupés sous le conseil du coach.
 * 1er novembre 2026 (Houari : « J'aimerais me projeter : je clique sur mardi, je vois tout ce que j'ai à faire mardi.
 * Des fonctionnalités sont cachées en bas, il faut les mettre en avant ») : ton programme en cours se lit jour par
 * jour (components/yoroi/v2/programmes/JourParJour.tsx), du haut vers le bas :
 *  1. la bande des 7 jours (séance, lettre A ou B, tampon validé, aujourd'hui), semaine suivante ou précédente ;
 *  2. le jour choisi en grand : exercices, charges, abdos et cardio, Commencer, Séance express, Échanger, Changer ;
 *  3. ta semaine travaille : la carte rouge des muscles, 2 fois sur 2, et la suggestion douce ;
 *  4. tes progrès du programme : séances faites (reliées à tes vraies séances, seancesFaites.ts), charges, taille ;
 *  5. les réglages en lignes : A et B, tes jours, abdos et cardio, durée, rappel, ma salle, semaine mixte, garder ;
 *  6. comprendre : conseil du coach, guides, questions, études, PAR Q+ ;
 *  7. « Arrêter ce programme », discret.
 * Avant de commencer, la page reste celle du 26 octobre. L'ancienne page en cours :
 * _archive_ancien_design_2026-10-09/programme_page_2026-11-01/.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { aUneVideo } from '@/components/yoroi/v2/programmes/VideoExo';
import { DeviceEventEmitter, Image, Pressable, ScrollView, View } from 'react-native';
import { illustration } from '@/components/yoroi/v2/stickers';
import { OMBRE_CARTE, carteBlanche, tonDuRang } from '@/components/yoroi/v2/seance/pastel';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BigButton, Glass, SectionTitle, Stat, tap } from '@/components/yoroi/v2/seances/ui';
import { Icon } from '@/components/yoroi/v2/seances/Icon';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { getActiveInjuries, getMeasurements, getProfile, getTrainings, getWeights } from '@/lib/database';
import type { Measurement, Training, Weight } from '@/lib/database';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { saisieDepuisKg } from '@/lib/v2/unitePoids';
import { fmtNum } from '@/lib/v2/seance/format';
import { corpsDepuis, gainMoyen, progresDesCharges, regularite } from '@/lib/v2/programmes/progres';
import { DATA_CHANGED_EVENT } from '@/lib/v2/useWeightData';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { sportImage } from '@/lib/v2/seance/sportVisuals';
import { libelleMateriel, libelleNiveau, libelleRepos, programmeParId, sportDuProgramme } from '@/lib/v2/programmes/catalogue';
import { PRECISION_EXO, musclesDeExo } from '@/lib/v2/programmes/musclesExos';
import { cardioDeLaSemaine, resumeDuJour, routeDuJour } from '@/lib/v2/programmes/lancer';
// 31 octobre 2026 : le cardio de fin de seance choisi pour ce jour, son vrai type
import { libelleCardio } from '@/lib/v2/seances/cardioJour';
import { raisonRemplacement } from '@/lib/v2/programmes/materiel';
import { LIBELLE_REGION, regionsDesBlessures, unirRegions } from '@/lib/v2/programmes/blessures';
import { estProgrammePerso } from '@/lib/v2/programmes/registrePerso';
import { chargerProgrammesPerso } from '@/lib/v2/programmes/monProgramme';
import { QuestionsCoach } from '@/components/yoroi/v2/programmes/QuestionsCoach';
import { jourPourToi } from '@/lib/v2/programmes/perso';
import type { ExoPerso } from '@/lib/v2/programmes/perso';
import { ChangerExercice } from '@/components/yoroi/v2/seance/ChangerExercice';
import { MaSalle } from '@/components/yoroi/v2/programmes/MaSalle';
import { BoutonRond, CarteConseil, EnTeteRond, HeroJour, LigneEtudes, Pastille, SemaineRonds, TitreSection, TuilesStats, musclesDuJour, nomCourt, rondsDeLaSemaine, salutation, tuileCharge, usePaletteProgramme, type Tuile } from '@/components/yoroi/v2/programmes/Habillage';
import { avecVersion } from '@/lib/v2/programmes/alternance';
import { buildExerciseHistory } from '@/lib/v2/seance/history';
import type { ExoProtege, Region } from '@/lib/v2/programmes/blessures';
import type { Equipement } from '@/lib/v2/programmes/materiel';
import { ExoDemo } from '@/components/yoroi/v2/seance/ExoDemo';
import { FicheTechnique } from '@/components/yoroi/v2/programmes/FicheTechnique';
import { ExplicationExo } from '@/components/yoroi/v2/programmes/ExplicationExo';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { FicheExercice } from '@/components/yoroi/v2/programmes/FicheExercice';
import { noterDetailsPage } from '@/lib/v2/nav/RouvrirDernierePage';
import { prendreDetailRestaure } from '@/lib/v2/nav/dernierePage';
import { ficheDe } from '@/lib/v2/programmes/fiches';
// 5 décembre 2026 (assistant) : « Le temps que j'ai » remplace la séance express (lib/v2/coach/tempsDispo.ts)
import { FeuilleTemps, LeTempsQueJai } from '@/components/yoroi/v2/coach/LeTempsQueJai';
import { PROGRAMME_CHANGED_EVENT, arreterProgramme, basculerFavori, chargerFavoris, chargerMachines, chargerMateriel, chargerProgrammeActif, demarrerProgramme, enregistrerFin, faitsCetteSemaine, prochainJour, remplacerExercice, joursConseilles, joursDuProgramme, planEffectif, semaineDeLaFin, semaineDuProgramme, semainesDuProgramme, enregistrerDuree, estTemporaire, garderTemporaire } from '@/lib/v2/programmes/suivi';
import { DUREES, jourDuProgramme, joursDeLaLigne, planDepuisSemaine, seancesDeLaLigne, semaineUtile } from '@/lib/v2/programmes/semaineLibre';
import type { SemaineLibre } from '@/lib/v2/programmes/semaineLibre';
import { ChoixDuree, GarderMonProgramme, PointRegularite } from '@/components/yoroi/v2/programmes/GarderProgramme';
import { joursDuPlan, planParDefaut } from '@/lib/v2/programmes/planJours';
import { lireProfilCoach } from '@/lib/v2/programmes/profilCoach';
import { messageCoach } from '@/lib/v2/programmes/coach';
import { infosHero } from '@/lib/v2/programmes/heroJour';
import { CarteDeuxFois } from '@/components/yoroi/v2/frequence/CarteDeuxFois';
import { EntreeProchaines } from '@/components/yoroi/v2/programmes/ProchainesSeances';
import { TesJours, TesJoursEnCours, semaineAffichee } from '@/components/yoroi/v2/programmes/TesJours';
import { RappelSeance } from '@/components/yoroi/v2/programmes/RappelSeance';
import { BandeauMixte, BoutonSemaineMixte } from '@/components/yoroi/v2/programmes/Mixte';
import { ChoisirCharge } from '@/components/yoroi/v2/programmes/ChoisirCharge';
import { CartePoidsDeDepart } from '@/components/yoroi/v2/programmes/PoidsDeDepart';
import { CarteFinDeSeance, FeuilleFinDeSeance } from '@/components/yoroi/v2/programmes/FinDeSeance';
import { SuggestionHabitude } from '@/components/yoroi/v2/programmes/SuggestionHabitude';
import { aDesJoursMarche, aDesJoursMuscu, estJourMuscu, joursRetires } from '@/lib/v2/programmes/finSeance';
import type { FinSeance } from '@/lib/v2/programmes/finSeance';
import type { ExoModule } from '@/lib/v2/programmes/modules';
import { guideCharge } from '@/lib/v2/programmes/charge';
import type { ProgrammeActif } from '@/lib/v2/programmes/suivi';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
// 1er novembre 2026 : la page jour par jour
import { ordreDeLaSeance } from '@/lib/v2/programmes/ordreSeance';
import { useProchaines, vueDuJour } from '@/app/programmes/prochaines';
import { BandeJours, FeuilleReglage, JourChoisi, LienDeuxSemaines, ProgresProgramme, ReglagesProgramme, TitrePartie } from '@/components/yoroi/v2/programmes/JourParJour';
import type { LigneProgres, ReglageLigne } from '@/components/yoroi/v2/programmes/JourParJour';
import { MusclesPrevus } from '@/components/yoroi/v2/programmes/ProchainesSeances';
import type { ExoVu, VueJour } from '@/components/yoroi/v2/programmes/ProchainesSeances';
import type { PorteeChangement } from '@/components/yoroi/v2/seance/ChangerExercice';
import { texteFin } from '@/components/yoroi/v2/programmes/FinDeSeance';
import { Colonne, LargeurPage, Rangee } from '@/components/yoroi/v2/PageLarge';
import { usePageLarge } from '@/lib/v2/nav/useGrandEcran';
import { bilanSeances, bornesDecalage, jourParDefaut, lettreDeLaSemaine, semaineBCopieCatalogue, semaineVue } from '@/lib/v2/programmes/pageProgramme';
import { ajouterExerciceSuggere, basculerAlternance, echangerCetteSemaine, unifierSemaineBCopie } from '@/lib/v2/programmes/prochainesActions';
import { couverturePrevue, suggestionsSemaine } from '@/lib/v2/programmes/prochainesSeances';
import type { JourPrevu } from '@/lib/v2/programmes/prochainesSeances';
import { alternanceAffichee, seanceDeBase } from '@/lib/v2/programmes/alternance';
import { avecAB } from '@/lib/v2/programmes/semaineLibre';
import { compteARebours, joursAvant } from '@/lib/v2/programmes/camp';
import { localISO } from '@/lib/v2/accueil/hydration';
import { changerExerciceLe, enregistrerSemaine, peutGarder, semaineEffective } from '@/lib/v2/programmes/suivi';
import type { ProgrammePerso } from '@/lib/v2/programmes/monProgramme';
import { musclesDesExercices } from '@/lib/v2/seances/musclesExercices';
import { estExoCardio } from '@/lib/v2/programmes/briques';
import type { ExoProgramme, JourProgramme } from '@/lib/v2/programmes/types';
import { sansTiret } from '@/lib/v2/texte/sansTiret';

export default function ProgrammeDetail() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  // 27 octobre 2026 : ton programme construit (« Je construis le mien ») est lu du téléphone, puis trouvé comme les autres
  const [persoLu, setPersoLu] = useState(0);
  const perso = estProgrammePerso(typeof id === 'string' ? id : undefined);
  // 30 octobre 2026 : un programme à toi archivé (supprimé, ou semaine mixte temporaire) ne s'ouvre jamais dans « Je construis le mien »
  const [archive, setArchive] = useState(false);
  useEffect(() => {
    if (!perso) return;
    let vivant = true;
    const relire = () => { void chargerProgrammesPerso().then((l) => { if (vivant) { setArchive(!!l.find((x) => x.id === id)?.archive); setPersoLu((n) => n + 1); } }); };
    relire();
    const sub = DeviceEventEmitter.addListener(PROGRAMME_CHANGED_EVENT, relire);
    return () => { vivant = false; sub.remove(); };
  }, [perso, id]);
  const p = useMemo(() => programmeParId(typeof id === 'string' ? id : undefined), [id, persoLu]); // eslint-disable-line react-hooks/exhaustive-deps
  const [actif, setActif] = useState<ProgrammeActif | null>(null);
  const [femme, setFemme] = useState(false);
  const [nom, setNom] = useState('');
  // 26 octobre 2026, maquette D aux couleurs de E (Habillage.tsx)
  const pal = usePaletteProgramme();
  // la séance affichée sous les pastilles ; null : la prochaine
  const [jourVu, setJourVu] = useState<string | null>(null);
  const [charge, setCharge] = useState(false);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [materiel, setMateriel] = useState<Equipement[] | null>(null);
  // 26 octobre 2026 : Ma salle (machines precises) et « Changer » un exercice du programme en cours
  const [machines, setMachines] = useState<string[] | null>(null);
  const [salleOpen, setSalleOpen] = useState(false);
  const [aChanger, setAChanger] = useState<{ jourId: string; index: number; muscle: string; original: string; nom: string } | null>(null);
  const historique = useMemo(() => buildExerciseHistory(trainings), [trainings]);
  const [pesees, setPesees] = useState<Weight[]>([]);
  // douleurs declarees dans l'infirmerie : les exercices qui chargent la zone sont remplaces ou signales
  const [regions, setRegions] = useState<Region[]>([]);
  const [mesures, setMesures] = useState<Measurement[]>([]);
  const unite = useUnitePoids();
  const [favoris, setFavoris] = useState<string[]>([]);
  // 26 octobre 2026 : fin de seance (abdos, cardio). « depart » : demandee une fois au demarrage du programme
  const [finOuverte, setFinOuverte] = useState<'page' | 'depart' | null>(null);
  const defilement = useRef<ScrollView>(null);
  // la tuile « Charge » descend jusqu'à « Tes progrès »
  const progresY = useRef<number | null>(null);
  // 25 octobre 2026 : tes jours d'entraînement (0 = lundi), choisis avant de commencer, modifiables ensuite
  const [jours, setJours] = useState<number[]>(() => joursConseilles(p?.joursParSemaine ?? 3));
  useEffect(() => {
    if (p && actif?.id === p.id) setJours(joursDuProgramme(actif, p));
  }, [p, actif]);
  // 27 octobre 2026 : avant de commencer, le jour de chaque séance (Tes jours, planJours.ts) ; tes jours de l'onboarding
  // s'ils sont aussi nombreux que les séances, sinon les jours conseillés
  const [planAvant, setPlanAvant] = useState<number[] | null>(() => (p ? planParDefaut(p, null, joursConseilles) : null));
  // 28 octobre 2026 : ta semaine libre et ta durée, choisies avant de commencer (TesJours.tsx, GarderProgramme.tsx)
  const [semaineAvant, setSemaineAvant] = useState<SemaineLibre | null>(null);
  const [dureeAvant, setDureeAvant] = useState<number | undefined>(undefined);
  const tesJoursY = useRef<number | null>(null);
  useEffect(() => {
    if (!p) return;
    let vivant = true;
    lireProfilCoach()
      .then((pc) => {
        const pl = planParDefaut(p, pc.jours, joursConseilles);
        if (!vivant || !pl || pc.jours.length === 0) return;
        if (joursDuPlan(pl).join(',') !== [...pc.jours].sort((a, b) => a - b).join(',')) return;
        setPlanAvant(pl);
        setJours(joursDuPlan(pl));
      })
      .catch(() => {});
    return () => {
      vivant = false;
    };
  }, [p]);

  useEffect(() => {
    const charger = () =>
      chargerProgrammeActif()
        .then(setActif)
        .catch(() => setActif(null))
        .finally(() => setCharge(true));
    charger();
    const lireMateriel = () => {
      chargerMateriel().then(setMateriel).catch(() => setMateriel(null));
      chargerMachines().then(setMachines).catch(() => setMachines(null));
    };
    lireMateriel();
    const subMateriel = DeviceEventEmitter.addListener(PROGRAMME_CHANGED_EVENT, lireMateriel);
    getProfile().then((pr) => { setFemme(pr?.avatar_gender === 'femme'); setNom(pr?.name ?? ''); }).catch(() => {});
    const lireSeances = () => {
      getTrainings().then((t) => setTrainings(t ?? [])).catch(() => {});
      // ton corps depuis le debut du programme : poids moyen et tour de taille
      getWeights(400).then((w) => setPesees(w ?? [])).catch(() => {});
      getMeasurements(400).then((m) => setMesures(m ?? [])).catch(() => {});
      getActiveInjuries().then((b) => setRegions(regionsDesBlessures(b ?? []))).catch(() => setRegions([]));
    };
    lireSeances();
    const lireFavoris = () => chargerFavoris().then(setFavoris).catch(() => setFavoris([]));
    lireFavoris();
    const subFavoris = DeviceEventEmitter.addListener(PROGRAMME_CHANGED_EVENT, lireFavoris);
    const sub = DeviceEventEmitter.addListener(PROGRAMME_CHANGED_EVENT, charger);
    const subSeances = DeviceEventEmitter.addListener(DATA_CHANGED_EVENT, lireSeances);
    return () => {
      sub.remove();
      subSeances.remove();
      subMateriel.remove();
      subFavoris.remove();
    };
  }, []);

  // 1er novembre 2026 : la page jour par jour (programme en cours)
  const page = usePageLarge(false);
  const { d: donnees, pret: donneesPretes } = useProchaines();
  const [decalage, setDecalage] = useState(0);
  const [choisi, setChoisi] = useState<number | null>(null);
  const [feuille, setFeuille] = useState<null | 'jours' | 'duree' | 'rappel' | 'garder'>(null);
  // 5 décembre 2026 (assistant) : la séance du jour raccourcie au temps choisi, avant de commencer
  const [tempsJour, setTempsJour] = useState<{ jourId: string; exos: ExoProgramme[]; minutes: number } | null>(null);
  const [aChangerJour, setAChangerJour] = useState<{ v: VueJour; e: ExoVu } | null>(null);
  const [occupeAB, setOccupeAB] = useState(false);
  const [ajoutes, setAjoutes] = useState<string[]>([]);
  const [pps, setPps] = useState<ProgrammePerso[]>([]);
  useEffect(() => {
    let vivant = true;
    const lire = () => { void chargerProgrammesPerso().then((l) => { if (vivant) setPps(l); }).catch(() => {}); };
    lire();
    const sub = DeviceEventEmitter.addListener(PROGRAMME_CHANGED_EVENT, lire);
    return () => { vivant = false; sub.remove(); };
  }, []);
  // « Semaines A et B » d'avant avec une semaine B copie de la A, sur un programme du catalogue : il devient
  // « Alterner A et B », comme l'unification l'a prévu (pageProgramme.ts, prochainesActions.ts), une seule fois
  const unifie = useRef(false);
  useEffect(() => {
    if (unifie.current || !p || !actif || actif.id !== p.id || !semaineBCopieCatalogue(actif, p)) return;
    unifie.current = true;
    void unifierSemaineBCopie()
      .then((nid) => { if (nid && nid !== p.id) router.replace({ pathname: '/programmes/[id]' as any, params: { id: nid } }); })
      .catch(() => {});
  }, [p, actif, router]);

  if (!p) {
    // ton programme construit pas encore lu : page vide un instant, pas « introuvable »
    if (perso && persoLu === 0) return <View style={{ flex: 1, backgroundColor: c.background }} />;
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 8, paddingHorizontal: 22 }}>
        <EnTete titre={traduire('Programme introuvable')} repli="/programmes" style={{ marginHorizontal: -22, marginTop: -8 }} />
      </View>
    );
  }

  const enCours = actif?.id === p.id;
  // 30 octobre 2026 : ta semaine mixte lancée sans programme : un programme temporaire, archivé, avec une fin
  const temporaire = enCours && estTemporaire(actif);
  // tes douleurs de l'infirmerie, et celles dites au Guide pour ce programme (27 octobre 2026)
  const regionsVues = unirRegions(regions, enCours ? actif?.douleurs : null);
  const favori = favoris.includes(p.id);
  // l'étoile ronde : pleine et indigo quand le programme est dans tes favoris
  const etoile = (
    <BoutonRond
      icone="star"
      actif={favori}
      onPress={() => { tap(); setFavoris((l) => (l.includes(p.id) ? l.filter((x) => x !== p.id) : [p.id, ...l])); void basculerFavori(p.id); }}
      label={traduire(favori ? 'Retirer des favoris' : 'Ajouter aux favoris')}
    />
  );
  // semaine du plan (course) : celle du programme en cours, sinon la premiere
  const semaine = enCours && actif ? semaineDuProgramme(actif) : 1;
  // fin de seance du programme en cours : abdo et cardio ajoutes, seances de marche retirees
  // 1er novembre 2026 : avec le programme, pour lire le cardio choisi pour ce jour (« programme|jour ») et son type
  const ctxFin = enCours && actif ? { fin: actif.fin, materiel: p.materiel, programme: p } : null;
  const retires = enCours && actif ? joursRetires(p, actif.fin) : [];
  const finPossible = aDesJoursMuscu(p) || aDesJoursMarche(p);
  // 30 octobre 2026 : les séances de musculation de ta semaine (semaine mixte et semaine B comprises), pour choisir la fin jour par jour
  const seancesFin = (() => {
    const s = enCours && actif && semaineUtile(actif.semaine) ? actif.semaine : null;
    const liste = s ? [...seancesDeLaLigne(s, p, 'a'), ...(s.b ? seancesDeLaLigne(s, p, 'b') : [])] : p.jours;
    const vus = new Set<string>();
    return liste.filter((j): j is NonNullable<typeof j> => !!j && estJourMuscu(j) && !vus.has(j.id) && !!vus.add(j.id));
  })();
  const img = sportImage(sportDuProgramme(p), femme, 1);
  // la prochaine séance (tes jours, ton matériel, tes douleurs et tes modules appliqués), ou le jour 1 avant de commencer
  // 28 octobre 2026 : la séance du jour peut venir d'un autre programme (ta semaine libre) : index -1
  const suiteProchaine = enCours && actif ? prochainJour(actif) : null;
  const iProchain = suiteProchaine && suiteProchaine.index >= 0 ? suiteProchaine.index : 0;
  const jBrutProchain = suiteProchaine?.jour ?? p.jours[iProchain];
  const jProchain = jourPourToi(jBrutProchain, materiel, regionsVues, machines, enCours ? actif?.remplacements : null, ctxFin);
  // 1er novembre 2026, soir : la vraie version du jour quand tes séances alternent (« Push B »)
  const titreProchain = avecVersion(traduire(jProchain.titre), jProchain);
  // la séance des pastilles : celle que tu as touchée, sinon la prochaine
  const iVuBrut = jourVu ? p.jours.findIndex((x) => x.id === jourVu) : -1;
  const iVu = iVuBrut >= 0 ? iVuBrut : iProchain;
  const jBrutVu = iVuBrut >= 0 ? p.jours[iVu] : jBrutProchain;
  const jVu = iVuBrut < 0 || jBrutVu === jBrutProchain ? jProchain : jourPourToi(jBrutVu, materiel, regionsVues, machines, enCours ? actif?.remplacements : null, ctxFin);
  const message = enCours && actif ? messageCoach({ programme: p, actif, jours, prochaineSeance: titreProchain, femme, fixe: !!planEffectif(actif, p) }) : null;
  // 26 octobre 2026 : la carte dit quel programme, pourquoi cette séance et la suite (lib/v2/programmes/heroJour.ts)
  const hero = enCours && actif && message ? infosHero({ programme: p, actif, jour: jProchain, jours, message, semaine }) : null;
  const infosDuJour = (j: typeof jProchain) =>
    j.exos.length && !j.rounds && !j.cardio
      ? `${traduirePluriel(j.exos.length, j.exos.length > 1, '{0} exercice', '{0} exercices', j.exos.length)} · ${traduire('{0} min', p.dureeMin)}`
      : resumeDuJour(j, semaine);
  const pastilleCoach = !message
    ? ''
    : message.etat === 'rattrape'
      ? traduire('On rattrape aujourd’hui')
      : message.etat === 'repos'
        ? traduire('Jour de repos')
        : message.etat === 'fait'
          ? traduire('Séance faite')
          : traduire('Aujourd’hui');
  // les trois tuiles : en cours, tes chiffres ; avant de commencer, ceux du programme
  const tuiles: Tuile[] = enCours && actif
    ? [
        // 29 novembre 2026 : un camp de combat montre le compte à rebours jusqu'au combat (camp.ts)
        actif.camp?.date && p.camp
          ? { label: traduire('Combat'), valeur: compteARebours(actif.camp.date, localISO()), accessibilityLabel: traduire('{0} jours avant ton combat', Math.max(0, joursAvant(actif.camp.date, localISO()))) }
          : { label: traduire('Semaine'), valeur: String(semaineDuProgramme(actif)), sur: semainesDuProgramme(actif, p) ? String(semainesDuProgramme(actif, p)) : undefined },
        { label: traduire('Séances'), valeur: String(faitsCetteSemaine(actif)), sur: String(jours.length), accessibilityLabel: traduire('{0} séances sur {1} cette semaine', faitsCetteSemaine(actif), jours.length) },
        tuileCharge(gainMoyen(progresDesCharges(p, trainings, actif.debut, actif)), pal, () => {
          if (progresY.current !== null) defilement.current?.scrollTo({ y: Math.max(0, progresY.current - insets.top - 8), animated: true });
        }),
      ]
    : [
        { label: traduire('Semaines'), valeur: String(p.semaines) },
        { label: traduire('Par semaine'), valeur: String(p.joursParSemaine), unite: traduire('j') },
        { label: traduire('Séance'), valeur: String(p.dureeMin), unite: traduire('min') },
      ];

  // 5 décembre 2026 (assistant) : `temps`, la séance du jour raccourcie au temps choisi (app/seance/muscu.tsx)
  const lancerJour = (jourId: string, temps?: number) => {
    const j = jourDuProgramme(p, jourId);
    if (!j) return;
    tap();
    const r = routeDuJour(p, j, semaine);
    router.push({ pathname: r.pathname as any, params: temps ? { ...r.params, temps: String(temps) } : r.params });
  };

  // pas le temps : la seance raccourcie, avec ce qui est garde et ce qui est reporte, avant de commencer
  const proposerExpress = (j: JourProgramme, minutes: number) => {
    // le meme calcul que la seance lancee (app/seance/muscu.tsx) : ton materiel et tes douleurs d'abord, puis le temps
    const protege = jourPourToi(j, materiel, regionsVues, machines, enCours ? actif?.remplacements : null, ctxFin);
    setTempsJour({ jourId: j.id, exos: protege.exos, minutes });
  };
  const feuilleTemps = (
    <FeuilleTemps exos={tempsJour?.exos ?? []} minutes={tempsJour?.minutes ?? null} onClose={() => setTempsJour(null)} onCommencer={(m) => { const id = tempsJour?.jourId; setTempsJour(null); if (id) lancerJour(id, m); }} />
  );

  const demarrer = async (fin?: FinSeance) => {
    const a = await demarrerProgramme(p.id, planAvant ? joursDuPlan(planAvant) : jours, fin, undefined, planAvant, { semaine: semaineAvant, duree: dureeAvant });
    lancerJour((a ? prochainJour(a)?.jour.id : undefined) ?? p.jours[a?.prochain ?? 0].id);
  };

  const commencerProgramme = async () => {
    // la fin de seance est demandee une fois, avant la premiere seance
    const go = async () => {
      if (finPossible) setFinOuverte('depart');
      else await demarrer();
    };
    if (actif && actif.id !== p.id) {
      const ancien = programmeParId(actif.id);
      appAlert(traduire('Changer de programme ?'), traduire('Tu suis « {0} ». Tes séances déjà faites restent dans ton historique.', traduire(ancien?.titre ?? '')), [
        { text: traduire('Annuler'), style: 'cancel' },
        { text: traduire('Changer'), onPress: () => void go() },
      ]);
      return;
    }
    await go();
  };

  const arreter = () => {
    appAlert(traduire('Arrêter ce programme ?'), traduire('Tes séances déjà faites restent dans ton historique.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Arrêter'), style: 'destructive', onPress: () => void arreterProgramme() },
    ]);
  };

  // la seance choisie s'ouvre ; le programme n'avance que si tu l'enregistres
  const faireCeJour = (index: number) => lancerJour(p.jours[index].id);

  /* ------------------------------------------------------------------------------------------------
   * 1er novembre 2026 : ton programme en cours, jour par jour (JourParJour.tsx)
   * ---------------------------------------------------------------------------------------------- */
  const dd = enCours && actif && donnees && donnees.p.id === p.id ? donnees : null;
  // le temps de lire tes séances : la page vide un instant, jamais l'ancienne présentation
  if (enCours && actif && !dd && !donneesPretes) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  if (enCours && actif && dd) {
    const maintenant = new Date();
    const auj = `${maintenant.getFullYear()}-${String(maintenant.getMonth() + 1).padStart(2, '0')}-${String(maintenant.getDate()).padStart(2, '0')}`;
    const bornes = bornesDecalage(actif, maintenant);
    const jps: JourPrevu[] = semaineVue(dd.actif, dd.p, decalage, dd.trainings, maintenant);
    const vues = jps.map((jp) => vueDuJour(dd, jp));
    const k = Math.min(6, Math.max(0, choisi ?? jourParDefaut(jps, auj)));
    const v = vues[k];
    // la couleur de chaque séance : son rang dans le programme (sa version B garde celle de sa séance A)
    const autresTitres: string[] = [];
    const rangs = vues.map((x) => {
      const j = x.jp.jour;
      if (!j) return -1;
      const r = p.jours.findIndex((y) => y.id === seanceDeBase(p.jours, j).id);
      if (r >= 0) return r;
      if (!autresTitres.includes(j.titre)) autresTitres.push(j.titre);
      return p.jours.length + autresTitres.indexOf(j.titre);
    });
    const ouvrable = (x: VueJour) => !!x.jp.jour && x.jp.statut !== 'faite' && x.jp.statut !== 'repos';
    // un jour de repos : la prochaine séance (cette semaine, sinon la suivante)
    const prochaine = !v.jp.jour
      ? vues.slice(k + 1).find((x) => ouvrable(x) && x.jp.statut !== 'ratee')
        ?? (decalage < bornes.max + 1 ? semaineVue(dd.actif, dd.p, decalage + 1, dd.trainings, maintenant).map((jp) => vueDuJour(dd, jp)).find((x) => ouvrable(x) && x.jp.statut !== 'ratee') : undefined)
        ?? null
      : null;
    const autres = decalage === 0 && ouvrable(v) && v.jp.statut !== 'ratee'
      ? vues.filter((x) => x.jp.date !== v.jp.date && ouvrable(x) && x.jp.statut !== 'ratee')
      : [];
    const training = v.jp.trainingId !== undefined ? dd.trainings.find((t) => t.id === v.jp.trainingId) ?? null : null;
    // ta semaine travaille : les séances de musculation de la semaine affichée
    const avecMuscu = vues.filter((x) => x.jp.jour && x.muscu);
    const couverture = couverturePrevue(avecMuscu.map((x) => ({ date: x.jp.date, exos: x.exos })), dd.perso);
    const bilanMuscles = musclesDesExercices(avecMuscu.flatMap((x) => x.exos.filter((e) => !estExoCardio(e)).map((e) => ({ name: e.nom, muscle_group: e.muscle, sets: e.series, reps: e.repsMin }))), dd.perso);
    const suggestions = suggestionsSemaine(jps, (jp) => vues.find((x) => x.jp.date === jp.date)?.exos ?? [], { ecartes: dd.ecartes, perso: dd.perso });
    // tes progrès
    const bilan = bilanSeances(dd.actif, dd.p, dd.trainings, maintenant);
    const corps = corpsDepuis(actif.debut, pesees, mesures);
    const kg = (x: number) => (unite === 'lb' ? traduire('{0} lb', fmtNum(saisieDepuisKg(x, unite))) : traduire('{0} kg', fmtNum(x)));
    const lignesProgres: LigneProgres[] = [
      ...progresDesCharges(p, trainings, actif.debut, actif).map((x) => ({ cle: `c${x.nom}`, titre: sansTiret(traduire(nomFr(x.nom))), detail: `${kg(x.debutKg)} → ${kg(x.actuelKg)}`, valeur: x.gainPct > 0 ? `+${x.gainPct} %` : `${x.gainPct} %`, bon: x.gainPct > 0 })),
      ...(corps.tailleDebut !== null && corps.tailleActuelle !== null
        ? [{ cle: 'taille', titre: traduire('Tour de taille'), detail: traduire('{0} cm → {1} cm', fmtNum(corps.tailleDebut), fmtNum(corps.tailleActuelle)), valeur: `${corps.tailleActuelle - corps.tailleDebut > 0 ? '+' : ''}${fmtNum(Math.round((corps.tailleActuelle - corps.tailleDebut) * 10) / 10)} cm`, bon: corps.tailleActuelle < corps.tailleDebut }]
        : []),
      ...(corps.poidsDebut !== null && corps.poidsActuel !== null
        ? [{ cle: 'poids', titre: traduire('Poids, moyenne de la semaine'), detail: `${kg(corps.poidsDebut)} → ${kg(corps.poidsActuel)}`, valeur: `${corps.poidsActuel - corps.poidsDebut > 0 ? '+' : ''}${fmtNum(Math.round((saisieDepuisKg(corps.poidsActuel, unite) - saisieDepuisKg(corps.poidsDebut, unite)) * 10) / 10)}` }]
        : []),
    ];
    // A et B
    const pp = perso ? pps.find((x) => x.id === p.id) ?? null : null;
    const semLibre = semaineEffective(actif, p, false);
    const abOn = pp ? alternanceAffichee(pp) === 'ab' : !!semLibre?.ab && !!semLibre?.b;
    const garder = !perso && peutGarder(actif, p);
    const allerA = (nid: string | null) => { if (nid && nid !== p.id) router.replace({ pathname: '/programmes/[id]' as any, params: { id: nid } }); };
    const basculerAB = () => {
      const fin = () => setOccupeAB(false);
      if (pp) {
        setOccupeAB(true);
        void basculerAlternance(!abOn).then(allerA).catch(() => {}).finally(fin);
        return;
      }
      if (abOn && semLibre) {
        void enregistrerSemaine(avecAB(semLibre, false));
        return;
      }
      if (garder) {
        appAlert(traduire('Alterner A et B'), traduire('Ton choix fait de ce programme le tien : tes séances faites et tes charges suivent.'), [
          { text: traduire('Annuler'), style: 'cancel' },
          { text: traduire('Alterner'), onPress: () => { setOccupeAB(true); void basculerAlternance(true).then(allerA).catch(() => {}).finally(fin); } },
        ]);
        return;
      }
      if (semLibre) void enregistrerSemaine(avecAB(semLibre, true));
    };
    const NOMS_COURTS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
    const dureeVue = actif.duree ?? (DUREES.includes(p.semaines as 8) ? p.semaines : undefined);
    const lignesReglages: ReglageLigne[] = [
      ...(!temporaire ? [{ cle: 'ab', sticker: 'repeter' as const, teinte: 'bleu' as const, titre: traduire('Alterner A et B'), interrupteur: abOn, occupe: occupeAB, onPress: basculerAB }] : []),
      {
        cle: 'jours', sticker: 'calendrier', teinte: 'lilas', titre: temporaire ? traduire('Modifier cette semaine') : traduire('Tes jours'),
        valeur: [...jours].sort((a, b) => a - b).map((x) => traduire(NOMS_COURTS[x] ?? '')).join(' '),
        onPress: () => (temporaire ? router.push({ pathname: '/programme-mixte' as any, params: { mode: 'temporaire' } }) : setFeuille('jours')),
      },
      ...(perso && !temporaire && !archive ? [{ cle: 'modifier', sticker: 'crayon' as const, teinte: 'lilas' as const, titre: traduire('Modifier mon programme'), onPress: () => router.push({ pathname: '/coach-construire' as any, params: { id: p.id } }) }] : []),
      ...(finPossible ? [{ cle: 'fin', sticker: 'abdos' as const, teinte: 'creme' as const, titre: traduire('Abdos et cardio en fin de séance'), sous: texteFin(actif.fin), onPress: () => setFinOuverte('page') }] : []),
      ...(!temporaire ? [{ cle: 'duree', sticker: 'sablier' as const, teinte: 'peche' as const, titre: traduire('Durée du programme'), valeur: dureeVue === 0 ? traduire('Sans fin') : dureeVue ? traduirePluriel(dureeVue, dureeVue > 1, '{0} semaine', '{0} semaines', dureeVue) : '', onPress: () => setFeuille('duree') }] : []),
      { cle: 'rappel', sticker: 'rappels', teinte: 'bleu', titre: traduire('Rappel de séance'), onPress: () => setFeuille('rappel') },
      { cle: 'salle', sticker: 'reglage_machine', teinte: 'menthe', titre: traduire('Ma salle'), valeur: traduire('Machines, exercices écartés'), onPress: () => setSalleOpen(true) },
      ...(!temporaire ? [{ cle: 'mixte', sticker: 'grille' as const, teinte: 'peche' as const, titre: traduire('Semaine mixte'), valeur: traduire('Pour quelques jours'), onPress: () => router.push({ pathname: '/programme-mixte' as any, params: { mode: 'ponctuel' } }) }] : []),
      ...(garder ? [{ cle: 'garder', sticker: 'marque_page' as const, teinte: 'menthe' as const, titre: traduire('Garder comme mon programme'), onPress: () => setFeuille('garder') }] : []),
      ...(temporaire
        ? [{
            cle: 'garderTemp', sticker: 'marque_page' as const, teinte: 'menthe' as const, titre: traduire('Garder comme mon programme'), valeur: traduire('Il rejoint Mes programmes, sans fin'),
            onPress: () => appAlert(traduire('Garder comme mon programme ?'), traduire('Ta semaine mixte devient ton programme, sans fin, dans Mes programmes. Tes séances faites et tes charges restent.'), [
              { text: traduire('Annuler'), style: 'cancel' },
              { text: traduire('Garder'), onPress: () => { void garderTemporaire().then((a) => { if (!a) appAlert(traduire('Oups'), traduire('Réessaie dans un instant.')); }).catch(() => appAlert(traduire('Oups'), traduire('Réessaie dans un instant.'))); } },
            ]),
          }]
        : []),
    ];

    const jourChoisi = (
      <JourChoisi
        v={v}
        unite={unite}
        largeur={page.grand ? Math.round((page.largeur - 24) * 0.6) : Math.min(720, page.largeur)}
        colonnes={page.grand ? 2 : 1}
        perso={dd.perso}
        training={training}
        prochaine={prochaine}
        onDetail={(tid) => router.push({ pathname: '/workout-detail', params: { id: String(tid) } } as any)}
        onFaireProchaine={prochaine?.jp.jour ? () => lancerJour(prochaine.jp.jour!.id) : undefined}
        actions={{
          onCommencer: ouvrable(v) ? () => lancerJour(v.jp.jour!.id) : undefined,
          onExpress: ouvrable(v) ? (m) => proposerExpress(v.jp.jour!, m) : undefined,
          autres,
          onEchanger: autres.length ? (o) => void echangerCetteSemaine(v.jp.date, o.jp.date) : undefined,
          onChanger: ouvrable(v) ? (e) => setAChangerJour({ v, e }) : undefined,
        }}
      />
    );
    const semaineTravaille = avecMuscu.length ? (
      <View style={{ gap: 12 }}>
        <TitrePartie titre={traduire('Ta semaine travaille')} sticker="muscle" teinte="peche" />
        <MusclesPrevus
          couverture={couverture}
          loads={bilanMuscles.loads}
          zones={bilanMuscles.zones}
          largeur={(page.grand ? Math.round((page.largeur - 24) * 0.4) : Math.min(720, page.largeur)) - 32}
          suggestions={decalage >= 0 ? suggestions : []}
          semaines={[]}
          semaine={0}
          onSemaine={() => {}}
          ajoutes={ajoutes}
          onAjouter={(sg, nom, muscle) => {
            setAjoutes((l) => [...l, `${sg.cible.jourId}|${nom}`]);
            void ajouterExerciceSuggere(sg.cible.jourId, sg.cible.date, nom, muscle)
              .then(() => chargerProgrammeActif())
              .then((a) => allerA(a?.id ?? null))
              .catch(() => {});
          }}
        />
      </View>
    ) : null;
    const progres = (
      <View style={{ gap: 12 }} onLayout={(ev) => { progresY.current = ev.nativeEvent.layout.y; }}>
        <TitrePartie titre={traduire('Tes progrès du programme')} sticker="courbe_hausse" teinte="menthe" />
        <PointRegularite programme={p} actif={actif} gain={gainMoyen(progresDesCharges(p, trainings, actif.debut, actif))} onChanger={() => setFeuille('jours')} />
        <ProgresProgramme
          faites={bilan.faites}
          prevues={bilan.prevues}
          depuisDebut={bilan.depuisDebut}
          regularite={bilan.regularite}
          lignes={lignesProgres}
          mesurer={corps.tailleDebut === null || corps.tailleActuelle === null}
          onMesurer={() => router.push('/measurements' as any)}
        />
      </View>
    );
    const reglages = (
      <View style={{ gap: 12 }}>
        <TitrePartie titre={traduire('Réglages du programme')} sticker="engrenage" teinte="lilas" />
        {finPossible ? <SuggestionHabitude programme={p} actif={actif} trainings={trainings} /> : null}
        <ReglagesProgramme lignes={lignesReglages} />
      </View>
    );
    const comprendre = (
      <View style={{ gap: 12 }}>
        <TitrePartie titre={traduire('Comprendre')} sticker="aide" teinte="creme" />
        <CarteConseil principes={p.principes} />
        {p.jours.some((x) => x.exos.length) ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <ChoisirCharge tuile />
            <CartePoidsDeDepart tuile />
          </View>
        ) : null}
        {p.jours.some((x) => x.exos.length) ? <QuestionsCoach /> : null}
        <LigneEtudes sources={p.sources} />
        <Ink size={12} color={c.textMuted} style={{ paddingHorizontal: 4 }}>
          {traduire('Si tu as un problème de santé, une douleur ou une blessure, demande l’avis d’un médecin avant de commencer. Le questionnaire PAR Q+ t’aide à savoir si c’est nécessaire.')}
        </Ink>
      </View>
    );
    const largeurGauche = Math.round((page.largeur - 24) * 0.6);
    const largeurDroite = page.largeur - 24 - largeurGauche;

    return (
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <LargeurPage actif={page.grand} largeur={page.largeur}>
          <ScrollView ref={defilement} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: page.grand ? page.marge : 16, paddingBottom: insets.bottom + 56, gap: 16, width: '100%', ...(page.grand ? {} : { maxWidth: 720, alignSelf: 'center' as const }) }} showsVerticalScrollIndicator={false}>
            <EnTeteRond salut={salutation(nom)} titre={traduire('Ton programme')} droite={perso ? undefined : etoile} repli="/programmes" />
            <Ink size={14} weight="extraBold" color={c.textSecondary} style={{ marginTop: -8, paddingHorizontal: 4 }} numberOfLines={1}>{`${traduire(p.titre)} · ${traduire('Semaine {0}', semaine)}${semainesDuProgramme(actif, p) ? ` ${traduire('sur {0}', semainesDuProgramme(actif, p)!)}` : ''}`}</Ink>
            <BandeauMixte />

            {/* 1. la bande des 7 jours */}
            <BandeJours
              vues={vues}
              rangs={rangs}
              choisi={k}
              onChoisir={setChoisi}
              decalage={decalage}
              lettre={lettreDeLaSemaine(jps)}
              aujourdhui={auj}
              peutAvant={decalage > bornes.min}
              peutApres={decalage < bornes.max}
              onAvant={() => { setDecalage((x) => Math.max(bornes.min, x - 1)); setChoisi(null); }}
              onApres={() => { setDecalage((x) => Math.min(bornes.max, x + 1)); setChoisi(null); }}
            />

            {/* 2. le jour choisi ; 3. ta semaine travaille ; 4. tes progrès */}
            {page.grand ? (
              <Rangee actif espace={24}>
                <Colonne actif largeur={largeurGauche} espace={16}>{jourChoisi}</Colonne>
                <Colonne actif largeur={largeurDroite} espace={16}>
                  {semaineTravaille}
                  {progres}
                </Colonne>
              </Rangee>
            ) : (
              <>
                {jourChoisi}
                <LienDeuxSemaines onPress={() => router.push('/programmes/prochaines' as any)} />
                {semaineTravaille}
                {progres}
              </>
            )}
            {page.grand ? <LienDeuxSemaines onPress={() => router.push('/programmes/prochaines' as any)} /> : null}

            {/* 5. réglages ; 6. comprendre */}
            {page.grand ? (
              <Rangee actif espace={24}>
                <Colonne actif largeur={largeurGauche} espace={16}>{reglages}</Colonne>
                <Colonne actif largeur={largeurDroite} espace={16}>{comprendre}</Colonne>
              </Rangee>
            ) : (
              <>
                {reglages}
                {comprendre}
              </>
            )}

            {/* 7. arrêter, discret */}
            <Pressable onPress={arreter} accessibilityRole="button" style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
              <Ink size={13.5} weight="bold" color={c.textMuted}>{traduire('Arrêter ce programme')}</Ink>
            </Pressable>
          </ScrollView>
        </LargeurPage>

        <FeuilleReglage visible={feuille === 'jours'} titre={traduire('Tes jours')} onClose={() => setFeuille(null)}>
          <TesJoursEnCours programme={p} />
        </FeuilleReglage>
        <FeuilleReglage visible={feuille === 'duree'} titre={traduire('Durée du programme')} onClose={() => setFeuille(null)}>
          <View style={{ backgroundColor: pal.carte, borderRadius: 24, padding: 18 }}>
            <ChoixDuree valeur={dureeVue} onChange={(dx) => void enregistrerDuree(dx)} />
          </View>
        </FeuilleReglage>
        <FeuilleReglage visible={feuille === 'rappel'} titre={traduire('Rappel de séance')} onClose={() => setFeuille(null)}>
          <RappelSeance programme={p} actif={actif} jours={jours} />
        </FeuilleReglage>
        <FeuilleReglage visible={feuille === 'garder'} titre={traduire('Garder comme mon programme')} onClose={() => setFeuille(null)}>
          <GarderMonProgramme programme={p} actif={actif} onGarde={(nouveau) => { setFeuille(null); router.replace({ pathname: '/programmes/[id]' as any, params: { id: nouveau } }); }} />
        </FeuilleReglage>
        {aChangerJour ? (
          <ChangerExercice
            visible
            onClose={() => setAChangerJour(null)}
            mode="changer"
            nom={aChangerJour.e.nom}
            muscle={aChangerJour.e.muscle}
            deja={aChangerJour.v.exos.map((e) => e.nom)}
            dansProgramme
            onChoisir={(nomChoisi: string, _m: string, portee: PorteeChangement) => {
              const x = aChangerJour;
              setAChangerJour(null);
              const j = x.v.jp.jour;
              if (!j || x.e.index === undefined) return;
              const original = j.exos[x.e.index]?.nom;
              if (portee === 'toujours') void remplacerExercice(j.id, x.e.index, nomChoisi, original);
              else void changerExerciceLe(x.v.jp.date, j.id, x.e.index, nomChoisi, original);
            }}
          />
        ) : null}
        <MaSalle visible={salleOpen} onClose={() => setSalleOpen(false)} />
        {feuilleTemps}
        <FeuilleFinDeSeance
          visible={finOuverte !== null}
          programme={p}
          seances={seancesFin}
          semaine={semaineDeLaFin(actif, p)}
          valeur={actif.fin}
          bouton={traduire('Valider')}
          onClose={() => setFinOuverte(null)}
          onValider={(f) => { setFinOuverte(null); void enregistrerFin(f); }}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* 30 octobre 2026 : la page défile jusqu'en bas (le bouton Commencer ne s'étire plus, BoutonPrincipal.tsx),
          marge basse pour la zone sûre, contenu limité à 720 points et centré sur iPad et Mac */}
      <ScrollView ref={defilement} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: insets.bottom + 56, gap: 18, width: '100%', maxWidth: 720, alignSelf: 'center' }} showsVerticalScrollIndicator={false}>
        {/* 26 octobre 2026 : maquette D aux couleurs de E (Houari : « je préfère D mais avec les couleurs de E ») */}
        <EnTeteRond salut={salutation(nom)} titre={enCours ? traduire('Ton programme') : traduire('Programme')} droite={perso ? undefined : etoile} repli="/programmes" />

        {/* 1. LA SÉANCE DU JOUR EN GRAND : le nom, les muscles, « Commencer » ; avant de commencer, le programme */}
        {enCours && message ? (
          <HeroJour
            pastille={pastilleCoach}
            nom={nomCourt(titreProchain)}
            muscles={musclesDuJour(titreProchain, jProchain.exos)}
            infos={infosDuJour(jProchain)}
            {...(hero ? { ligne: hero.ligne, pourquoi: hero.pourquoi, ensuite: hero.ensuite, ajouts: hero.ajouts } : {})}
            image={img}
            bouton={
              message.seanceDuJour
                ? { label: traduire('Commencer'), onPress: () => faireCeJour(iProchain), accessibilityLabel: `${traduire('Commencer')}, ${titreProchain}` }
                : { label: traduire('Faire maintenant'), discret: true, onPress: () => faireCeJour(iProchain), accessibilityLabel: traduire('Faire la prochaine séance maintenant') }
            }
          />
        ) : (
          <HeroJour
            pastille={traduire(libelleNiveau(p.niveau))}
            nom={traduire(p.titre)}
            petitNom
            muscles={traduire(p.accroche)}
            infos={`${traduire(libelleMateriel(p.materiel))} · ${traduirePluriel(p.semaines, p.semaines > 1, '{0} semaine', '{0} semaines', p.semaines)}`}
            image={img}
            bouton={{ label: traduire('Commencer'), onPress: () => void commencerProgramme(), accessibilityLabel: traduire('Commencer ce programme') }}
          />
        )}

        {/* 30 octobre 2026 : une semaine mixte ponctuelle tourne : jusqu'à quand, et « Annuler » (Mixte.tsx) */}
        {enCours ? <BandeauMixte /> : null}

        {/* 2. TES CHIFFRES : semaine, séances de la semaine, charge (moyenne réelle de tes gains) */}
        <TuilesStats tuiles={tuiles} />

        {/* 3. TA SEMAINE : fait, prochaine séance, repos */}
        <SemaineRonds ronds={rondsDeLaSemaine(p, enCours ? actif : null, planAvant && !enCours ? joursDuPlan(planAvant) : jours, undefined, enCours ? undefined : planAvant, enCours ? undefined : semaineAvant)} />

        {/* 1er novembre 2026 : tes prochaines séances, jour par jour, A et B au choix (app/programmes/prochaines.tsx) */}
        {enCours ? <EntreeProchaines onPress={() => router.push('/programmes/prochaines' as any)} /> : null}

        {/* 30 octobre 2026 : chaque muscle 2 fois par semaine, le coach le rappelle à partir du jeudi (CarteDeuxFois.tsx) */}
        {enCours ? <CarteDeuxFois /> : null}

        {/* 28 octobre 2026 : à la fin de chaque cycle, ta régularité, sans rien bloquer */}
        {enCours ? (
          <PointRegularite
            programme={p}
            actif={actif}
            gain={gainMoyen(progresDesCharges(p, trainings, actif!.debut, actif))}
            onChanger={() => { if (tesJoursY.current !== null) defilement.current?.scrollTo({ y: Math.max(0, tesJoursY.current - insets.top - 8), animated: true }); }}
          />
        ) : null}

        {/* 27 octobre 2026 : Tes jours, la séance de chaque jour (Push lundi, Pull mardi...), modifiable à tout moment */}
        {/* ton programme construit : ses exercices se changent dans « Je construis le mien » */}
        {/* 30 octobre 2026 : ton programme à toi en cours : ta semaine se change ici aussi (TesJours.tsx), tes exercices dans « Modifier mon programme » */}
        {perso && enCours && !temporaire ? (
          <View onLayout={(e) => { tesJoursY.current = e.nativeEvent.layout.y; }}>
            <TesJoursEnCours programme={p} />
          </View>
        ) : null}
        {perso && enCours && !temporaire ? <BoutonSemaineMixte /> : null}
        {perso && temporaire ? (
          <View style={{ gap: 12 }}>
            {/* ta semaine mixte temporaire : elle se change dans son écran, mêmes dates ; ou elle devient ton programme */}
            <Pressable
              onPress={() => { tap(); router.push({ pathname: '/programme-mixte' as any, params: { mode: 'temporaire' } }); }}
              accessibilityRole="button"
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? pal.teinte : pal.carte }, OMBRE_CARTE]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Ink size={15} weight="black" color={pal.texte}>{traduire('Modifier cette semaine')}</Ink>
                <Ink size={12} weight="bold" color={pal.texte2}>{traduire('La séance de chaque jour, mêmes dates')}</Ink>
              </View>
              <Icon name="chevron" size={16} color={pal.texte3} />
            </Pressable>
            <Pressable
              onPress={() => {
                tap();
                appAlert(traduire('Garder comme mon programme ?'), traduire('Ta semaine mixte devient ton programme, sans fin, dans Mes programmes. Tes séances faites et tes charges restent.'), [
                  { text: traduire('Annuler'), style: 'cancel' },
                  {
                    text: traduire('Garder'),
                    onPress: () => {
                      void garderTemporaire()
                        .then((a) => { if (!a) appAlert(traduire('Oups'), traduire('Réessaie dans un instant.')); })
                        .catch(() => appAlert(traduire('Oups'), traduire('Réessaie dans un instant.')));
                    },
                  },
                ]);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? pal.teinte : pal.carte }, OMBRE_CARTE]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Ink size={15} weight="black" color={pal.texte}>{traduire('Garder comme mon programme')}</Ink>
                <Ink size={12} weight="bold" color={pal.texte2}>{traduire('Il rejoint Mes programmes, sans fin')}</Ink>
              </View>
              <Icon name="chevron" size={16} color={pal.texte3} />
            </Pressable>
          </View>
        ) : perso ? (
          archive ? null : (
          <Pressable
            onPress={() => { tap(); router.push({ pathname: '/coach-construire' as any, params: { id: p.id } }); }}
            accessibilityRole="button"
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? pal.teinte : pal.carte }, OMBRE_CARTE]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Ink size={15} weight="black" color={pal.texte}>{traduire('Modifier mon programme')}</Ink>
              <Ink size={12} weight="bold" color={pal.texte2}>{traduire('Tes jours, tes exercices, ton rappel')}</Ink>
            </View>
            <Icon name="chevron" size={16} color={pal.texte3} />
          </Pressable>
          )
        ) : enCours ? (
          <View style={{ gap: 18 }} onLayout={(e) => { tesJoursY.current = e.nativeEvent.layout.y; }}>
            <TesJoursEnCours programme={p} />
            {/* 30 octobre 2026 : PPL, Upper Lower, Full body pour quelques jours, ton programme reprend après */}
            <BoutonSemaineMixte />
            <View style={{ backgroundColor: pal.carte, borderRadius: 24, padding: 18 }}>
              <ChoixDuree valeur={actif?.duree ?? (DUREES.includes(p.semaines as 8) ? p.semaines : undefined)} onChange={(d) => void enregistrerDuree(d)} />
            </View>
            <GarderMonProgramme programme={p} actif={actif} onGarde={(nouveau) => router.replace({ pathname: '/programmes/[id]' as any, params: { id: nouveau } })} />
          </View>
        ) : (
          <View style={{ gap: 18 }}>
            {(() => {
              const v = semaineAffichee(null, p, planAvant, jours);
              return (
                <TesJours
                  programme={p}
                  semaine={semaineAvant ?? v.semaine}
                  enBoucle={!semaineAvant && v.enBoucle}
                  onSemaine={(sv) => {
                    setSemaineAvant(sv);
                    const pl = planDepuisSemaine(p, sv);
                    if (pl) setPlanAvant(pl);
                    const j = joursDeLaLigne(sv, p, 'a');
                    if (j.length) setJours(j);
                  }}
                />
              );
            })()}
            <View style={{ backgroundColor: pal.carte, borderRadius: 24, padding: 18 }}>
              <ChoixDuree valeur={dureeAvant ?? (DUREES.includes(p.semaines as 8) ? p.semaines : undefined)} onChange={setDureeAvant} />
            </View>
          </View>
        )}

        {/* 4. LES SÉANCES : une pastille par séance, les mêmes cartes d'exercices ; la prochaine au départ */}
        <TitreSection titre={traduire('Les séances')} action={traduire('Ma salle')} onAction={() => setSalleOpen(true)} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginTop: -8 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {p.jours.map((jx, index) => {
            const on = jx.id === jVu.id;
            const prochaine = jx.id === jBrutProchain.id;
            const retire = retires.includes(jx.id);
            return (
              <Pressable
                key={jx.id}
                onPress={() => { tap(); setJourVu(jx.id); }}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${traduire('Jour {0}, {1}', index + 1, traduire(jx.titre))}${prochaine && enCours ? `, ${traduire('Prochaine séance')}` : ''}`}
                style={({ pressed }) => ({ minHeight: 46, paddingHorizontal: 16, borderRadius: 23, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: on ? c.primary : pressed ? c.fillSubtle : pal.carte, opacity: retire ? 0.55 : 1, ...(on ? {} : OMBRE_CARTE) })}
              >
                {prochaine && enCours ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? '#FFFFFF' : pal.orange }} /> : null}
                <Ink size={14} weight={on ? 'black' : 'extraBold'} color={on ? c.onPrimary : pal.texte} numberOfLines={1}>{avecVersion(nomCourt(traduire(jx.titre)), jx)}</Ink>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -6, paddingHorizontal: 4 }}>
          {jVu.id === jBrutProchain.id && enCours ? <Pastille texte={traduire('Prochaine séance')} accent /> : null}
          <Ink size={13} weight="bold" color={pal.texte2} style={{ flex: 1 }} numberOfLines={2}>{`${traduire(jVu.titre)} · ${resumeDuJour(jVu, semaine)}`}</Ink>
        </View>
        {retires.includes(jVu.id) ? (
          <Pressable onPress={() => { tap(); setFinOuverte('page'); }} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? pal.teinte : pal.carte, borderRadius: 22, padding: 14 })}>
            <Image source={illustration('cardio_zone2')} style={{ width: 50, height: 50 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <Ink size={14} weight="bold" color={pal.texte} style={{ flex: 1 }}>{traduire('Retirée de ton programme. Touche pour la remettre.')}</Ink>
          </Pressable>
        ) : (
          <View style={{ gap: 10 }}>
            {enCours && jVu.exos.length ? <Ink size={12} weight="bold" color={pal.texte3} style={{ paddingHorizontal: 4 }}>{traduire('Un exercice ne te va pas ? Touche « Changer » pour en choisir un autre.')}</Ink> : null}
            {/* 14 décembre 2026 : l'ordre réel de la séance, le même que la séance (ordreSeance.ts) : supersets gardés,
                postes, gros mouvements d'abord, puis l'ordre que tu as gardé. Chaque exercice garde sa case pour « Changer ». */}
            {ordreDeLaSeance(jVu.exos.map((e, caseJour) => ({ ...e, caseJour })), { blocs: donnees?.blocs, ordres: donnees?.ordres, programme: p.id, jour: jVu.id }).map(({ caseJour, ajoutBloc: _a, ...e }, rang) => {
              const k = typeof caseJour === 'number' ? caseJour : -1;
              return (
                <LigneExo
                  key={`${jVu.id}${e.nom}${rang}`}
                  carte
                  k={rang}
                  e={e}
                  premier={rang === 0}
                  raison={e.remplace && materiel && !e.zone ? raisonRemplacement(e.remplace, materiel) : ''}
                  onChanger={enCours && k >= 0 && k < jBrutVu.exos.length ? () => { tap(); setAChanger({ jourId: jVu.id, index: k, muscle: jBrutVu.exos[k]?.muscle ?? e.muscle, original: jBrutVu.exos[k]?.nom ?? e.nom, nom: e.nom }); } : undefined}
                  onRevenir={enCours && e.perso && k >= 0 ? () => { tap(); void remplacerExercice(jVu.id, k, null); } : undefined}
                />
              );
            })}
            {jVu.finCardio ? (
              <CarteEnPlus icone="steps" k={1} surtitre={traduire('Puis, en fin de séance')} titre={libelleCardio(jVu.finCardioType ?? 'marche_inclinee', jVu.finCardio.minutes)} texte={traduire(jVu.finCardio.consigne)} />
            ) : null}
            {jVu.rounds ? (
              <CarteEnPlus icone="glove" k={0} surtitre={traduire('Repos de {0} entre les rounds.', libelleRepos(jVu.rounds.reposSec))} titre={resumeDuJour(jVu, semaine)}>
                {jVu.rounds.consignes.map((txt, k) => (
                  <View key={k} style={{ flexDirection: 'row', gap: 10, paddingTop: 8, borderTopWidth: k === 0 ? 0 : 1, borderColor: pal.anneau }}>
                    <Ink size={13} weight="black" color={pal.accent} style={{ width: 62 }}>{traduire('Round {0}', k + 1)}</Ink>
                    <Ink size={13} weight="bold" color={pal.texte} style={{ flex: 1 }}>{traduire(txt)}</Ink>
                  </View>
                ))}
              </CarteEnPlus>
            ) : null}
            {jVu.cardio ? (
              <CarteEnPlus
                icone="steps"
                k={2}
                surtitre={jVu.cardio.semaines?.length ? traduire('SEMAINE {0}', Math.min(semaine, jVu.cardio.semaines.length)) : undefined}
                titre={resumeDuJour(jVu, semaine)}
                texte={traduire(cardioDeLaSemaine(jVu.cardio, semaine).consigne)}
                note={jVu.cardio.semaines?.length && !enCours ? traduire('La sortie change chaque semaine : YOROI te donne celle de ta semaine.') : undefined}
              />
            ) : null}
            {enCours ? (
              <BigButton label={iVu === iProchain ? traduire('Commencer cette séance') : traduire('Faire cette séance maintenant')} icon="play" tone={iVu === iProchain ? 'accent' : 'soft'} onPress={() => faireCeJour(iVu)} />
            ) : null}
            {/* 5 décembre 2026 (assistant) : « Le temps que j'ai », complet, 45, 30 ou 20 minutes (tempsDispo.ts) */}
            {enCours && jVu.exos.length ? (
              <LeTempsQueJai exos={jVu.exos} onLancer={(m) => lancerJour(p.jours[iVu].id, m ?? undefined)} />
            ) : null}
          </View>
        )}

        {/* 5. LE CONSEIL DU COACH : la règle de progression, « Comment le suivre » en entier d'un toucher */}
        <CarteConseil principes={p.principes} />

        {/* les guides, regroupés : choisir ta charge, ton poids de départ */}
        {p.jours.some((x) => x.exos.length) ? (
          <View style={{ gap: 10 }}>
            <TitreSection titre={traduire('Guides')} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ChoisirCharge tuile />
              <CartePoidsDeDepart tuile />
            </View>
          </View>
        ) : null}

        {/* 1er novembre 2026 : ce que tu fais vraiment après ta séance, proposé sans rien forcer (habitudesFin.ts) */}
        {enCours && actif && finPossible ? <SuggestionHabitude programme={p} actif={actif} trainings={trainings} /> : null}
        {enCours && actif && finPossible ? <CarteFinDeSeance fin={actif.fin} femme={femme} onPress={() => setFinOuverte('page')} /> : null}

        {enCours && actif ? <RappelSeance programme={p} actif={actif} jours={jours} /> : null}

        {enCours && actif ? (() => {
          const sem = semaineDuProgramme(actif);
          const reg = regularite(p, actif, sem);
          const charges = progresDesCharges(p, trainings, actif.debut, actif).slice(0, 6);
          const corps = corpsDepuis(actif.debut, pesees, mesures);
          const kg = (v: number) => (unite === 'lb' ? traduire('{0} lb', fmtNum(saisieDepuisKg(v, unite))) : traduire('{0} kg', fmtNum(v)));
          return (
            <>
              <View onLayout={(ev) => { progresY.current = ev.nativeEvent.layout.y; }}>
                <SectionTitle title={traduire('Tes progrès')} sub={traduire('depuis le début du programme, semaine {0}', sem)} />
              </View>
              <Glass style={{ gap: 12, backgroundColor: pal.carte, borderColor: 'transparent' }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Stat value={String(actif.faits.filter((f) => f.date >= actif.debut).length)} label={traduire('Séances faites')} />
                  {reg ? <Stat value={`${Math.round((reg.faites / reg.prevues) * 100)}`} unit="%" label={traduire('Régularité')} /> : null}
                </View>
                {reg ? <Ink size={12} color={c.textMuted}>{traduire('{0} séances sur {1} prévues pendant les semaines terminées.', reg.faites, reg.prevues)}</Ink> : null}
                {corps.poidsDebut !== null && corps.poidsActuel !== null ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ flex: 1, gap: 1 }}>
                      <Ink size={14} weight="extraBold">{traduire('Poids, moyenne de la semaine')}</Ink>
                      <Ink size={12} color={c.textSecondary}>{`${kg(corps.poidsDebut)} → ${kg(corps.poidsActuel)}`}</Ink>
                    </View>
                    <Ink size={16} weight="black" color={c.textSecondary}>{`${corps.poidsActuel - corps.poidsDebut > 0 ? '+' : ''}${fmtNum(Math.round((saisieDepuisKg(corps.poidsActuel, unite) - saisieDepuisKg(corps.poidsDebut, unite)) * 10) / 10)}`}</Ink>
                  </View>
                ) : null}
                {corps.tailleDebut !== null && corps.tailleActuelle !== null ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: 1, borderColor: c.divider }}>
                    <View style={{ flex: 1, gap: 1 }}>
                      <Ink size={14} weight="extraBold">{traduire('Tour de taille')}</Ink>
                      <Ink size={12} color={c.textSecondary}>{traduire('{0} cm → {1} cm', fmtNum(corps.tailleDebut), fmtNum(corps.tailleActuelle))}</Ink>
                    </View>
                    <Ink size={16} weight="black" color={corps.tailleActuelle < corps.tailleDebut ? c.accent : c.textSecondary}>{`${corps.tailleActuelle - corps.tailleDebut > 0 ? '+' : ''}${fmtNum(Math.round((corps.tailleActuelle - corps.tailleDebut) * 10) / 10)} cm`}</Ink>
                  </View>
                ) : (
                  <Pressable onPress={() => { tap(); router.push('/measurements' as any); }} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                    <Ink size={13} weight="extraBold" color={c.accent}>{traduire('Mesure ton tour de taille chaque semaine : c’est là que le résultat se voit en premier.')}</Ink>
                  </Pressable>
                )}
                {charges.length > 0 ? (
                  charges.map((x, k) => (
                    <View key={x.nom} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: k === 0 ? 0 : 1, borderColor: c.divider }}>
                      <View style={{ flex: 1, gap: 1 }}>
                        <Ink size={14} weight="extraBold" numberOfLines={1}>{sansTiret(traduire(nomFr(x.nom)))}</Ink>
                        <Ink size={12} color={c.textSecondary}>{`${kg(x.debutKg)} → ${kg(x.actuelKg)}`}</Ink>
                      </View>
                      <Ink size={16} weight="black" color={x.gainPct > 0 ? pal.vert : c.textSecondary}>{x.gainPct > 0 ? `+${x.gainPct} %` : `${x.gainPct} %`}</Ink>
                    </View>
                  ))
                ) : (
                  <Ink size={13} color={c.textSecondary}>{traduire('Tes charges apparaîtront ici après deux séances sur un même exercice.')}</Ink>
                )}
              </Glass>
            </>
          );
        })() : null}

        {/* « Prouvé par N études » : en bas, replié (Houari : « mets ça en bas, ça marche ») */}
        {!enCours ? <BigButton label={traduire('Commencer ce programme')} icon="play" onPress={() => void commencerProgramme()} /> : null}

        {/* « Prouvé par N études » : une ligne discrète tout en bas, « Voir » ouvre le détail */}
        <LigneEtudes sources={p.sources} />

        {/* 27 octobre 2026 : « Une question ? », venues de l'accueil du coach (poids de départ, séries, charge, ton but) */}
        {p.jours.some((x) => x.exos.length) ? <QuestionsCoach /> : null}

        <Ink size={12} color={c.textMuted} style={{ paddingHorizontal: 4 }}>
          {traduire('Si tu as un problème de santé, une douleur ou une blessure, demande l’avis d’un médecin avant de commencer. Le questionnaire PAR Q+ t’aide à savoir si c’est nécessaire.')}
        </Ink>
        {enCours ? (
          <Pressable onPress={arreter} accessibilityRole="button" style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Ink size={14} weight="extraBold" color={c.danger}>{traduire('Arrêter ce programme')}</Ink>
          </Pressable>
        ) : null}
      </ScrollView>

      {/* 31 octobre 2026 : « Changer », les equivalents du meme muscle (autre machine d'abord), une recherche par nom
          et ta machine (components/yoroi/v2/seance/ChangerExercice.tsx) ; le choix est garde dans la case du programme */}
      <ChangerExercice
        visible={!!aChanger}
        onClose={() => setAChanger(null)}
        mode="changer"
        nom={aChanger?.nom ?? ''}
        muscle={aChanger?.muscle}
        history={historique.map}
        portees={false}
        onChoisir={(nom) => {
          const x = aChanger;
          setAChanger(null);
          if (x) void remplacerExercice(x.jourId, x.index, nom, x.original);
        }}
      />
      <MaSalle visible={salleOpen} onClose={() => setSalleOpen(false)} />
      <FeuilleFinDeSeance
        visible={finOuverte !== null}
        programme={p}
        seances={seancesFin}
        semaine={enCours && actif ? semaineDeLaFin(actif, p) : null}
        valeur={finOuverte === 'page' && enCours ? actif?.fin : null}
        bouton={finOuverte === 'depart' ? traduire('Commencer le programme') : traduire('Valider')}
        onClose={() => setFinOuverte(null)}
        onValider={(f) => {
          const mode = finOuverte;
          setFinOuverte(null);
          if (mode === 'depart') void demarrer(f);
          else void enregistrerFin(f);
        }}
      />
    </View>
  );
}

/**
 * Un exercice, une ligne (26 octobre 2026, Houari : « trop de texte, ça rend fou ») :
 * le nom, « 3 × 8 à 12 », le repos et les muscles en petites puces. La réserve, la consigne,
 * le remplacement, « Changer » et la technique s'ouvrent d'un toucher sur la ligne.
 */
function LigneExo({ e, premier, raison, onChanger, onRevenir, carte, k = 0 }: { e: ExoProtege & ExoPerso & ExoModule; premier: boolean; raison: string; onChanger?: () => void; onRevenir?: () => void; carte?: boolean; k?: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const pal = usePaletteProgramme();
  const [deplie, setDeplie] = useState(false);
  const [technique, setTechnique] = useState(false);
  // 1er novembre 2026 : en carte, un toucher ouvre la fiche de l'exercice (components/yoroi/v2/programmes/FicheExercice.tsx)
  // 2 novembre 2026 (derniere page) : la fiche ouverte quand l'app a ete fermee se rouvre une fois (lib/v2/nav/RouvrirDernierePage.tsx)
  const ici = usePathname();
  const [fiche, setFicheEtat] = useState(() => !!carte && prendreDetailRestaure('fiche', e.nom));
  const setFiche = (o: boolean) => {
    setFicheEtat(o);
    noterDetailsPage(ici, o ? { fiche: e.nom } : {});
  };
  useEffect(() => {
    if (fiche) noterDetailsPage(ici, { fiche: e.nom });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const aFiche = !!ficheDe(e.nom);
  const reps = e.repsMin === e.repsMax ? `${e.repsMin}` : traduire('{0} à {1}', e.repsMin, e.repsMax);
  const volume = e.secondes ? `${e.series} × ${reps} s` : `${e.series} × ${reps}`;
  // la phrase complète reste pour le lecteur d'écran
  const phrase = e.secondes
    ? traduire('{0} séries de {1} secondes, repos {2}', e.series, reps, libelleRepos(e.reposSec))
    : traduire('{0} séries de {1} répétitions, repos {2}', e.series, reps, libelleRepos(e.reposSec));
  const g = guideCharge(e);
  const mu = musclesDeExo(e.nom);
  const precision = PRECISION_EXO[e.nom];
  const liste = (l: string[]) => l.map((x) => traduire(x)).join(', ');
  // un signe discret sur la ligne quand l'exercice a été changé, ajouté, ou ne se fait pas
  const signe = e.impossible
    ? <Pastille texte={traduire('À passer')} danger />
    : e.perso
      ? <Pastille texte={traduire('Remplacé par toi')} accent />
      : e.module
        ? <Pastille texte={traduire('Ajouté')} accent />
        : e.fin
        ? <Pastille texte={traduire('Ajouté en fin de séance')} accent />
        : e.remplace
          ? <Pastille texte={traduire('Adapté')} accent />
          : null;
  const details = deplie ? (
    <View style={{ gap: 8, padding: 14, borderRadius: 16, backgroundColor: carte ? pal.page : c.fillSoft }}>
      {carte && aUneVideo(e.nom) ? <ExoDemo nom={e.nom} taille={88} arrondi={16} /> : null}
      {/* 30 octobre 2026 : position, mouvement, à éviter, en trois lignes (lib/v2/programmes/explications.ts) */}
      <ExplicationExo nom={e.nom} />
      {g.niveau === 'tenu' ? null : (
        <Ink size={13} weight="bold" style={{ lineHeight: 19 }}>
          {g.libelle ? traduire('Charge : {0}. Garde {1} répétitions en réserve.', g.libelle, traduire(g.reserve)) : traduire('Garde {0} répétitions en réserve.', traduire(g.reserve))}
        </Ink>
      )}
      {mu && (mu.principaux.length > 2 || mu.aussi.length) ? (
        <Ink size={13} color={c.textSecondary} style={{ lineHeight: 19 }}>
          {traduire('Travaille : {0}', liste(mu.principaux))}
          {mu.aussi.length ? `. ${traduire('Aussi : {0}', liste(mu.aussi))}` : ''}
        </Ink>
      ) : null}
      {precision ? <Ink size={13} color={c.textSecondary} style={{ lineHeight: 19 }}>{traduire(precision)}</Ink> : null}
      {e.conseil && !e.remplace ? <Ink size={13} color={c.textSecondary} style={{ lineHeight: 19 }}>{traduire(e.conseil)}</Ink> : null}
      <NoteMateriel e={e} raison={raison} />
      {onChanger || (onRevenir && e.perso) || aFiche ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
          {aFiche ? <ActionExo label={traduire(technique ? 'Masquer la technique' : 'Voir la technique')} onPress={() => { tap(); setTechnique((o) => !o); }} etat={technique} /> : null}
          {onChanger ? <ActionExo label={traduire('Changer')} onPress={onChanger} accessibilityLabel={traduire('Changer {0}', sansTiret(traduire(nomFr(e.nom))))} /> : null}
          {onRevenir && e.perso ? <ActionExo label={traduire('Revenir à {0}', sansTiret(traduire(nomFr(e.perso))))} onPress={onRevenir} /> : null}
        </View>
      ) : null}
      {technique && aFiche ? <FicheTechnique nom={e.nom} /> : null}
    </View>
  ) : null;

  // 26 octobre 2026, maquette D : « Au programme », une carte par exercice, carré d'icône coloré, séries en grand
  if (carte) {
    const muscle = mu?.principaux[0] ? traduire(mu.principaux[0]) : traduire(e.muscle.charAt(0) + e.muscle.slice(1).toLocaleLowerCase());
    return (
      <View style={[carteBlanche(pal.carte, c.divider), { paddingVertical: 12, paddingHorizontal: 12, gap: 10 }]}>
        <Pressable
          onPress={() => { tap(); setFiche(true); }}
          accessibilityRole="button"
          accessibilityLabel={`${sansTiret(traduire(nomFr(e.nom)))}. ${phrase}`}
          accessibilityHint={traduire('Ouvrir la fiche de {0}', sansTiret(traduire(nomFr(e.nom))))}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, opacity: pressed ? 0.75 : 1 })}
        >
          {/* 1er novembre 2026 : la vignette de l'exercice (machine ou sticker du muscle), son numero sur le coin */}
          <VignetteExo nom={e.nom} muscle={e.muscle} cardio={!!e.minutes} taille={56} numero={k + 1} />
          <View style={{ flex: 1, gap: 3 }}>
            <Ink size={15} weight="extraBold" color={pal.texte} numberOfLines={2}>{sansTiret(traduire(nomFr(e.nom)))}</Ink>
            <Ink size={12} weight="bold" color={pal.texte2} numberOfLines={1}>{`${muscle} · ${traduire('{0} de repos', libelleRepos(e.reposSec))}`}</Ink>
            {signe ? <View style={{ flexDirection: 'row', marginTop: 2 }}>{signe}</View> : null}
          </View>
          <Ink size={17} weight="black" color={c.accentText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ maxWidth: '34%' }}>{volume}</Ink>
        </Pressable>
        <FicheExercice
          exo={fiche ? e : null}
          charge={g.niveau === 'tenu' || !g.libelle ? null : g.libelle}
          onClose={() => setFiche(false)}
          onChanger={onChanger}
        >
          {g.niveau === 'tenu' ? null : <Ink size={13} weight="bold" style={{ lineHeight: 19, paddingHorizontal: 4 }}>{traduire('Garde {0} répétitions en réserve.', traduire(g.reserve))}</Ink>}
          {precision ? <Ink size={13} color={c.textSecondary} style={{ lineHeight: 19, paddingHorizontal: 4 }}>{traduire(precision)}</Ink> : null}
          {e.conseil && !e.remplace ? <Ink size={13} color={c.textSecondary} style={{ lineHeight: 19, paddingHorizontal: 4 }}>{traduire(e.conseil)}</Ink> : null}
          <NoteMateriel e={e} raison={raison} />
          {(onRevenir && e.perso) || aFiche ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {aFiche ? <ActionExo label={traduire(technique ? 'Masquer la technique' : 'Voir la technique')} onPress={() => { tap(); setTechnique((o) => !o); }} etat={technique} /> : null}
              {onRevenir && e.perso ? <ActionExo label={traduire('Revenir à {0}', sansTiret(traduire(nomFr(e.perso))))} onPress={() => { setFiche(false); onRevenir(); }} /> : null}
            </View>
          ) : null}
          {technique && aFiche ? <FicheTechnique nom={e.nom} /> : null}
        </FicheExercice>
      </View>
    );
  }

  return (
    <View style={{ paddingTop: premier ? 0 : 12, borderTopWidth: premier ? 0 : 1, borderColor: c.divider, gap: 10 }}>
      <Pressable
        onPress={() => { tap(); setDeplie((o) => !o); }}
        accessibilityRole="button"
        accessibilityState={{ expanded: deplie }}
        accessibilityLabel={`${sansTiret(traduire(nomFr(e.nom)))}. ${phrase}`}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, opacity: pressed ? 0.75 : 1 })}
      >
        {aUneVideo(e.nom) ? <ExoDemo nom={e.nom} taille={56} arrondi={14} /> : null}
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <Ink size={15} weight="extraBold" style={{ flex: 1 }} numberOfLines={2}>{sansTiret(traduire(nomFr(e.nom)))}</Ink>
            <Ink size={15} weight="black" color={c.accent}>{volume}</Ink>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pastille icone="timer" texte={libelleRepos(e.reposSec)} />
            {mu ? mu.principaux.slice(0, 2).map((m) => <Pastille key={m} texte={traduire(m)} />) : null}
            {signe}
          </View>
        </View>
        <View style={{ transform: [{ rotate: deplie ? '-90deg' : '90deg' }] }}><Icon name="chevron" size={15} color={c.textMuted} /></View>
      </Pressable>
      {details}
    </View>
  );
}

/** Ce qui n'est pas un exercice (fin de séance cardio, rounds, sortie), dans le même style de carte */
function CarteEnPlus({ icone, k, surtitre, titre, texte, note, children }: { icone: 'steps' | 'glove'; k: number; surtitre?: string; titre: string; texte?: string; note?: string; children?: React.ReactNode }) {
  const { theme } = useYoroiTheme();
  const pal = usePaletteProgramme();
  const t = tonDuRang(k);
  return (
    <View style={[carteBlanche(pal.carte, theme.colors.divider), { paddingVertical: 12, paddingHorizontal: 14, gap: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Image source={illustration(icone === 'glove' ? 'gants' : 'sport_marche')} style={{ width: 50, height: 50 }} resizeMode="contain" accessibilityIgnoresInvertColors />
        <View style={{ flex: 1, gap: 2 }}>
          {surtitre ? <Ink size={11} weight="extraBold" color={t.encre}>{surtitre}</Ink> : null}
          <Ink size={15} weight="extraBold" color={pal.texte}>{titre}</Ink>
        </View>
      </View>
      {texte ? <Ink size={13} weight="bold" color={pal.texte2} style={{ lineHeight: 19 }}>{texte}</Ink> : null}
      {children}
      {note ? <Ink size={12} color={pal.texte3}>{note}</Ink> : null}
    </View>
  );
}

/** Petit bouton d'action sous un exercice déplié */
function ActionExo({ label, onPress, etat, accessibilityLabel }: { label: string; onPress: () => void; etat?: boolean; accessibilityLabel?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={etat === undefined ? undefined : { expanded: etat }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 14, justifyContent: 'center', backgroundColor: pressed ? c.primary : c.accentTint })}
    >
      <Ink size={13} weight="extraBold" color={c.accentText}>{label}</Ink>
    </Pressable>
  );
}

/** « Remplace Développé couché (barre), sans barre et disques » ; « Matériel manquant » si rien ne remplace */
function NoteMateriel({ e, raison }: { e: ExoProtege; raison: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  if (e.zone && e.impossible) return <Ink size={12} weight="bold" color={c.danger}>{traduire('Tu as signalé une douleur : {0}. Passe cet exercice, et demande l’avis d’un professionnel si elle dure.', traduire(LIBELLE_REGION[e.zone]))}</Ink>;
  if (e.zone && e.remplace) return <Ink size={12} weight="bold" color={c.accent}>{traduire('Remplace {0} pour ménager {1}', sansTiret(traduire(nomFr(e.remplace))), traduire(LIBELLE_REGION[e.zone]))}</Ink>;
  if (e.remplace) {
    return <Ink size={12} weight="bold" color={c.accent}>{raison ? `${traduire('Remplace {0}', sansTiret(traduire(nomFr(e.remplace))))} · ${traduire(raison)}` : traduire('Remplace {0}', sansTiret(traduire(nomFr(e.remplace))))}</Ink>;
  }
  if (e.impossible) return <Ink size={12} weight="bold" color={c.danger}>{traduire('Ton matériel ne permet pas cet exercice : passe le, ou change Mon matériel.')}</Ink>;
  return null;
}
