/**
 * « Ramène tout » depuis ton ancienne app de muscu (18 novembre 2026). Le parcours complet, le meme depuis
 * l'onboarding (premier ecran, components/yoroi/v2/onboarding/Accroche.tsx) et depuis l'onglet Seances (Importer,
 * app/reprise-hevy.tsx) :
 *  1. le choix de ton app (Hevy, Strong, FitNotes, ou un autre fichier) et son chemin d'export, illustres avec nos
 *     stickers. Les noms d'apps suivent lib/v2/import/apps.ts (AFFICHER_NOMS_APPS). Dans l'onboarding, appDepart
 *     (l'app choisie a la question « Tu utilises déjà une app pour tes séances ? ») ouvre directement le guide de
 *     cette app, avec son nom ; sans app choisie : guide general et fichier reconnu tout seul ;
 *  2. le fichier choisi (selecteur de documents : YOROI ne recoit pas encore un fichier partage directement) ; un
 *     fichier d'une app inconnue : tu choisis les colonnes (date, exercice, charge, repetitions, duree, distance) ;
 *  3. la verification : le total, ta routine (decocher, renommer, ou juste l'historique), tes exercices (refuser une
 *     correspondance, choisir le muscle d'un exercice a toi), et tout ce qui n'a pas pu etre repris, avec sa raison ;
 *  4. l'enregistrement : historique sans doublon, exercices a toi en machines, routine (jamais a la place de ton
 *     programme en cours sans te demander) ;
 *  5. Bienvenue : ce qui est revenu, ce qui manque, et « Ajoute d'autres machines d'un coup ».
 *  6. 5 décembre 2026 : le bilan après import (app/bilan-import.tsx, lib/v2/coach/bilanImport.ts) est calculé et gardé
 *     juste après l'enregistrement, et s'ouvre tout de suite (hors onboarding : une carte « Ton bilan est prêt » sur
 *     Bienvenue). « Revoir mon dernier bilan » reste au guide. À la vérification, « J'ai repéré N exercices que tu viens
 *     de commencer » (lib/v2/import/changementsRoutine.ts) : cochés d'office, décochables.
 * Rien n'est envoye nulle part : le fichier est lu sur le telephone (lib/v2/import/carnet.ts, repriseHevy.ts, purs).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BigButton, Glass } from '@/components/yoroi/v2/seances/ui';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { AjoutListe } from './AjoutListe';
import { CarteInvitation } from '@/components/yoroi/v2/accueil/CarteInvitation';
import { appliquerPropositions, changementsRecents, choixCle, propositions } from '@/lib/v2/import/changementsRoutine';
import { lireDernierBilan, preparerEtGarderBilan } from '@/lib/v2/coach/bilanImportApp';
import { devinerColonnes, lireCarnet, lireCsv, lireCsvColonnes } from '@/lib/v2/import/carnet';
import type { Colonnes, ResultatLecture, SeanceLue } from '@/lib/v2/import/carnet';
import { reconnaitreExo } from '@/lib/v2/import/vocabulaire';
import {
  appliquerChoix,
  avecSemainesAB,
  bilanReprise,
  correspondances,
  estAToi,
  MUSCLES_CHOIX,
  nomFinal,
  nonRepris,
  placementPropose,
  placerJour,
  prochaineSeanceRoutine,
  reconnaitreHevy,
  reconstruireRoutine,
  refusParDefaut,
  SEUIL_SUR,
  versProgrammeHevy,
} from '@/lib/v2/import/repriseHevy';
import { libelleDureeRepos } from '@/lib/v2/seances/reposConseille';
import type { BilanReprise, Correspondance, NonRepris, Placement, Routine } from '@/lib/v2/import/repriseHevy';
import { APPS, appDuFormat, guideDe, nomDuFormat, nomsVisibles, origineDe } from '@/lib/v2/import/apps';
import type { AppOrigine, IdApp } from '@/lib/v2/import/apps';
import { enregistrerCarnet } from '@/lib/v2/import/enregistrerCarnet';
import { ajouterExosAToi, autreProgrammeEnCours, enregistrerRoutine, muscleBibliotheque, routineHevyExistante } from '@/lib/v2/import/enregistrerReprise';
import { programmeParId } from '@/lib/v2/programmes/catalogue';
import { idDuJourPerso } from '@/lib/v2/programmes/monProgramme';
import type { ProgrammePerso } from '@/lib/v2/programmes/monProgramme';
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import type { ExoCherchable } from '@/lib/v2/seance/rechercheExo';
import { niceGroup } from '@/lib/v2/seance/format';
import { logger } from '@/lib/security/logger';
import { LANG, LOCALE, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { aTraduire } from '@/lib/i18n/marqueur';

let BIBLIO: ExoCherchable[] | null = null;
const biblio = (): ExoCherchable[] =>
  (BIBLIO ??= EXERCISE_LIBRARY.filter((e) => e.category === 'musculation' || e.unit === 'reps' || e.unit === 'time' || e.category === 'cardio').map((e, rang) => ({ name: e.name, autre: nomFr(e.name) !== e.name ? nomFr(e.name) : undefined, muscle: e.muscle, rang })));
const reconnaitre = (n: string) => reconnaitreHevy(n, (x) => reconnaitreExo(x, biblio()), biblio());

/** texte sur le bleu de l'accent (onPrimary est le bleu nuit du bouton pastel) */
const BLANC = '#FFFFFF';

/**
 * Ce que l'onboarding garde de l'import : tes jours de seance (0 = lundi), le nombre de seances lues.
 * 22 novembre 2026 : aussi le nombre d'exercices differents (les memes chiffres que l'ecran Bienvenue, bilanReprise)
 * et l'app d'origine reconnue (null pour un tableur quelconque), pour la confirmation et la ligne du paywall.
 */
export type FinReprise = { jours: number[]; seances: number; exercices?: number; app?: AppOrigine | null };

/** « lundi » (16 novembre 2026 est un lundi) */
const nomJour = (d: number) => new Date(2026, 10, 16 + d, 12).toLocaleDateString(LOCALE, { weekday: 'long' });
const dateCourte = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
const nomExo = (n: string) => sansTiret(traduire(nomFr(n)));
const separateur = (t: string) => {
  const p = t.replace(/^﻿/, '').split(/\r?\n/, 1)[0];
  return p.split(';').length > p.split(',').length ? ';' : ',';
};

const CHAMPS: { cle: keyof Colonnes; label: string; requis?: boolean }[] = [
  { cle: 'date', label: 'Date', requis: true },
  { cle: 'exercice', label: 'Exercice', requis: true },
  { cle: 'charge', label: 'Charge' },
  { cle: 'reps', label: aTraduire('Répétitions') },
  { cle: 'secondes', label: aTraduire('Durée (secondes)') },
  { cle: 'distanceKm', label: aTraduire('Distance (km)') },
  { cle: 'titre', label: aTraduire('Nom de la séance') },
];

/** La route de la seance en direct (app/seance/muscu.tsx), comme routeDuJour (lib/v2/programmes/lancer.ts) */
export type RouteSeance = { pathname: string; params: Record<string, string> };
type Prochaine = { titre: string; exos: number; dans: number; jour: number; route: RouteSeance };
type Fin = { bilan: BilanReprise; dejaLa: number; routine: 'ab' | 'semaine' | null; nbRoutine: number; manques: NonRepris[]; jours: number[]; prochaine: Prochaine | null };

/** La seance du jour (ou la prochaine) de la routine enregistree, prete a lancer */
function prochaineDe(pp: ProgrammePerso, maintenant = new Date()): Prochaine | null {
  const x = prochaineSeanceRoutine(pp, maintenant);
  if (!x) return null;
  const id = idDuJourPerso(pp, x.jour, x.b);
  if (!id) return null;
  return { titre: x.seance.titre ?? '', exos: x.seance.exos.length, dans: x.dans, jour: x.jour, route: { pathname: '/seance/muscu', params: { programme: pp.id, jour: id, sport: 'musculation' } } };
}
const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
type Etape = 'choix' | 'guide' | 'colonnes' | 'verif' | 'enregistrement' | 'bienvenue';

/**
 * apercu : rien n'est lu ni ecrit (apercu du Studio, mode createur). demo : un export deja lu, pour les rendus et
 * l'apercu (l'ecran s'ouvre a l'etape demandee, sans rien enregistrer).
 */
export function RepriseHevy({ depuisOnboarding = false, apercu = false, demo, appDepart, onFermer, onFini, onLancer, onPasser }: {
  depuisOnboarding?: boolean;
  /** 22 novembre 2026 : l'onboarding, « Passer cette étape » : ferme la reprise et passe a la question suivante */
  onPasser?: () => void;
  /** 18 novembre 2026 : « Lancer ma séance » sur Bienvenue ouvre la seance en direct (hors onboarding) */
  onLancer?: (r: RouteSeance) => void;
  apercu?: boolean;
  demo?: { texte: string; etape: 'choix' | 'guide' | 'verif' | 'bienvenue' | 'colonnes'; app?: IdApp };
  appDepart?: IdApp;
  onFermer: () => void;
  onFini: (r: FinReprise) => void;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const illus = useIllustrations();
  // 22 novembre 2026 : l'app choisie a la question de l'onboarding ouvre directement son guide, avec son nom
  const appChoisie = depuisOnboarding && !!appDepart;
  const avecNoms = nomsVisibles(depuisOnboarding, appChoisie);
  const [app, setApp] = useState<IdApp | null>(appDepart ?? null);
  const [etape, setEtape] = useState<Etape>(avecNoms && !appDepart ? 'choix' : 'guide');
  // 22 novembre 2026 : le guide se lit une etape a la fois
  const [pas, setPas] = useState(0);
  useEffect(() => setPas(0), [app]);
  const [lecture, setLecture] = useState<ResultatLecture | null>(null);
  const [brut, setBrut] = useState<SeanceLue[] | null>(null);
  const [fichier, setFichier] = useState<{ texte: string; entete: string[]; colonnes: Colonnes; livres: boolean } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [lit, setLit] = useState(false);
  const [refus, setRefus] = useState<Set<string>>(new Set());
  const [muscles, setMuscles] = useState<Record<string, string>>({});
  const [decochees, setDecochees] = useState<Set<string>>(new Set());
  const [nom, setNom] = useState<string | null>(null);
  const [garderRoutine, setGarderRoutine] = useState(true);
  const [toutVoir, setToutVoir] = useState(false);
  const [existante, setExistante] = useState<ProgrammePerso | null>(null);
  const [progres, setProgres] = useState({ fait: 0, total: 0 });
  const [fin, setFin] = useState<Fin | null>(null);
  const [placementTouche, setPlacementTouche] = useState<Placement | null>(null);
  // 18 novembre 2026 : un nom deduit des muscles (« Pecs et triceps ») se renomme ici
  const [renoms, setRenoms] = useState<Record<string, string>>({});
  // 5 décembre 2026 : les changements récents de routine que l'utilisateur a décochés (cles choixCle)
  const [refusChangements, setRefusChangements] = useState<Set<string>>(new Set());
  // 5 décembre 2026 : le bilan après import est prêt (Bienvenue), un ancien bilan existe (lien du guide)
  const [bilanPret, setBilanPret] = useState(false);
  const [ancienBilan, setAncienBilan] = useState(false);
  useEffect(() => {
    if (apercu || demo) return;
    let actif = true;
    lireDernierBilan().then((b) => { if (actif) setAncienBilan(!!b && !b.vide); }, () => {});
    return () => { actif = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nomApp = nomDuFormat(lecture?.format, depuisOnboarding, appChoisie);
  const nomRoutine = nom ?? (nomApp ? traduire('Ma routine {0}', nomApp) : traduire('Ma routine'));

  const accepter = (lu: ResultatLecture) => {
    const l = correspondances(lu.seances, reconnaitre, muscleBibliotheque);
    setRefus(refusParDefaut(l));
    setLecture(lu);
    setBrut(lu.seances);
    setEtape('verif');
    if (!apercu) {
      routineHevyExistante(origineDe(lu.format)).then((p) => {
        setExistante(p);
        // un deuxieme import sert d'habitude a l'historique : la routine deja la n'est pas touchee d'office
        if (p) setGarderRoutine(false);
      }, () => {});
    }
  };

  useEffect(() => {
    if (!demo) return;
    if (demo.app) setApp(demo.app);
    if (demo.etape === 'choix' || demo.etape === 'guide') {
      setEtape(demo.etape);
      return;
    }
    if (demo.etape === 'colonnes') {
      const entete = lireCsv(demo.texte, separateur(demo.texte))[0] ?? [];
      setFichier({ texte: demo.texte, entete, colonnes: devinerColonnes(entete), livres: false });
      setEtape('colonnes');
      return;
    }
    accepter(lireCarnet(demo.texte));
    if (demo.etape === 'bienvenue') setEtape('bienvenue');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  const liste: Correspondance[] = useMemo(() => (brut ? correspondances(brut, reconnaitre, muscleBibliotheque) : []), [brut]);
  const finales = useMemo(() => (brut ? appliquerChoix(brut, liste, refus) : []), [brut, liste, refus]);
  const muscleLu = (n: string) => muscleBibliotheque(n) ?? liste.find((x) => nomFinal(x, refus) === n)?.muscle ?? null;
  const routineBrute: Routine = useMemo(() => reconstruireRoutine(finales, { muscleDe: muscleLu }), [finales]); // eslint-disable-line react-hooks/exhaustive-deps
  // 5 décembre 2026 : les exercices que tu viens de commencer (ou de laisser), proposés pour ta routine
  const changements = useMemo(() => changementsRecents(finales), [finales]);
  const props = useMemo(() => propositions(routineBrute, changements), [routineBrute, changements]);
  const choixChangements = useMemo(() => ({
    ajouter: new Set(props.flatMap((p) => p.ajouter.map((n) => choixCle(p.cle, n))).filter((k) => !refusChangements.has(k))),
    retirer: new Set(props.flatMap((p) => p.retirer.map((n) => choixCle(p.cle, n))).filter((k) => !refusChangements.has(k))),
  }), [props, refusChangements]);
  const routineChoisie: Routine = useMemo(() => (props.length ? appliquerPropositions(routineBrute, finales, props, choixChangements) : routineBrute), [routineBrute, finales, props, choixChangements]);
  const routine: Routine = useMemo(() => ({ ...routineChoisie, seances: routineChoisie.seances.map((s) => (renoms[s.cle]?.trim() ? { ...s, titre: renoms[s.cle].trim().slice(0, 40) } : s)) }), [routineChoisie, renoms]);
  // les exercices que YOROI relie (ou propose de relier) a un des siens
  // 18 novembre 2026 : les correspondances incertaines d'abord (« Est-ce bien ça ? »), puis les sures
  const reliees = liste.filter((c2) => !!c2.propose && c2.propose !== c2.saisi).sort((x, y) => Number(x.confiance >= SEUIL_SUR) - Number(y.confiance >= SEUIL_SUR) || y.fois - x.fois);
  const aToi = liste.filter((c2) => estAToi(c2, refus));
  const muscleDe = (c2: Correspondance) => muscles[c2.saisi] ?? c2.muscle;
  const sansMuscle = aToi.filter((c2) => !muscleDe(c2));
  const gardees = routine.seances.filter((s) => !decochees.has(s.cle));
  // 18 novembre 2026 : Ta semaine, toujours construite : la proposition de YOROI, puis tes jours touches
  const placement: Placement = placementTouche ?? placementPropose(routine);
  const manques = useMemo(() => (lecture ? nonRepris(routine, (k) => !decochees.has(k), lecture) : []), [lecture, routine, decochees]);

  // demo : l'ecran Bienvenue avec ce que la reprise aurait enregistre
  useEffect(() => {
    if (demo?.etape !== 'bienvenue' || !finales.length || fin) return;
    const nb = routine.seances.length;
    const pp = versProgrammeHevy(routine, { placement: placementPropose(routine) });
    setFin({ bilan: bilanReprise(finales), dejaLa: 0, routine: pp ? (pp.ab ? 'ab' : 'semaine') : null, nbRoutine: nb, manques, jours: [], prochaine: pp ? prochaineDe(pp) : null });
  }, [demo, finales, routine, fin, manques]);

  const lireTexte = (t: string) => {
    const lu = lireCarnet(t);
    const connu = lu.format === 'hevy' || lu.format === 'strong' || lu.format === 'fitnotes' || lu.seances.some((s) => s.cle.startsWith('hevy:'));
    if (connu && lu.seances.length) return accepter(lu);
    // un tableur d'une autre app : tu choisis les colonnes
    const rows = lireCsv(t, separateur(t));
    if (rows.length >= 2 && rows[0].length >= 2) {
      setFichier({ texte: t, entete: rows[0].map((h) => h.trim()), colonnes: devinerColonnes(rows[0]), livres: false });
      setEtape('colonnes');
      return;
    }
    setErreur(traduire('YOROI ne reconnaît pas ce fichier. Choisis l’export des séances de ton app, en fichier CSV.'));
  };

  const choisirFichier = async () => {
    if (apercu) return;
    setErreur(null);
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'], copyToCacheDirectory: true });
      if (r.canceled || !r.assets?.[0]) return;
      setLit(true);
      lireTexte(await FileSystem.readAsStringAsync(r.assets[0].uri, { encoding: FileSystem.EncodingType.UTF8 }));
    } catch (e) {
      logger.warn('[Reprise] fichier illisible', e);
      setErreur(traduire('Fichier illisible. Réessaie avec le fichier exporté depuis ton app.'));
    } finally {
      setLit(false);
    }
  };

  const lireColonnes = () => {
    if (!fichier) return;
    const lu = lireCsvColonnes(fichier.texte, fichier.colonnes, fichier.livres);
    if (!lu.seances.length) {
      setErreur(traduire('Aucune séance lue avec ces colonnes. Vérifie la date et l’exercice.'));
      return;
    }
    setErreur(null);
    accepter(lu);
  };

  const basculerRefus = (saisi: string) => setRefus((s) => {
    const n = new Set(s);
    if (n.has(saisi)) n.delete(saisi);
    else n.add(saisi);
    return n;
  });

  const toutReprendre = async () => {
    if (!brut || apercu) return;
    const avecProgramme = garderRoutine && gardees.length > 0;
    const muscleFinal = (n: string) => muscleBibliotheque(n) ?? (() => {
      const c2 = liste.find((x) => nomFinal(x, refus) === n);
      return c2 ? muscleDe(c2) : null;
    })();
    const pp = avecProgramme ? versProgrammeHevy(routine, { nom: nomRoutine, garder: (k) => !decochees.has(k), muscleDe: muscleFinal, origine: origineDe(lecture?.format), placement }) : null;
    const lancer = async (suivre: boolean) => {
      setEtape('enregistrement');
      setProgres({ fait: 0, total: finales.length });
      try {
        const b = await enregistrerCarnet(finales, (fait, total) => setProgres({ fait, total }));
        const ajout = await ajouterExosAToi(aToi.map((c2) => ({ nom: nomFinal(c2, refus), muscle: muscleDe(c2) })));
        let quoi: Fin['routine'] = null;
        let nb = 0;
        let jours: number[] = [];
        let prochaine: Prochaine | null = null;
        if (pp) {
          const s = await enregistrerRoutine(pp, { suivre, remplacerId: existante?.id ?? null });
          if (s) {
            quoi = s.ab ? 'ab' : 'semaine';
            nb = gardees.length;
            jours = Array.from(new Set([...s.semaine, ...(s.semaineB ?? [])].map((x, i) => (x ? i % 7 : -1)).filter((d) => d >= 0))).sort();
            prochaine = prochaineDe(s);
          }
        }
        const plus: NonRepris[] = [
          ...ajout.sansMuscle.map((n) => ({ quoi: n, raison: aTraduire('gardé dans ton historique, pas ajouté à tes machines : muscle non choisi') })),
          ...ajout.sansPlace.map((n) => ({ quoi: n, raison: aTraduire('gardé dans ton historique, pas ajouté à tes machines : tu en as déjà 500') })),
          ...(b.echecs ? [{ quoi: traduirePluriel(b.echecs, b.echecs > 1, '{0} séance', '{0} séances', b.echecs), raison: aTraduire('pas enregistrée : erreur du téléphone, réimporte le fichier pour réessayer') }] : []),
        ];
        // 5 décembre 2026 : le bilan de ton entraînement, calculé et gardé tout de suite
        const bil = await preparerEtGarderBilan(finales);
        setFin({ bilan: bilanReprise(finales), dejaLa: b.dejaLa, routine: quoi, nbRoutine: nb, manques: [...manques, ...plus], jours, prochaine });
        setEtape('bienvenue');
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        if (bil && !bil.vide) {
          setBilanPret(true);
          setAncienBilan(true);
          // hors onboarding, il s'ouvre aussitôt (retour : Bienvenue) ; dans l'onboarding, la carte de Bienvenue l'ouvre
          if (!depuisOnboarding) router.push('/bilan-import' as never);
        }
      } catch (e) {
        logger.error('[Reprise] reprise interrompue', e);
        appAlert(traduire('Enregistrement impossible'), traduire('Réessaie dans un instant.'));
        setEtape('verif');
      }
    };
    if (!pp) return void lancer(false);
    // ton programme en cours n'est jamais remplace sans toi
    const autre = await autreProgrammeEnCours(existante?.id);
    if (!autre) return void lancer(true);
    const titre = programmeParId(autre)?.titre ?? '';
    appAlert(traduire('Tu suis déjà un programme'), traduire('Tu suis « {0} ». Ta routine le remplace, ou tu gardes les deux ? Rien n’est effacé.', traduire(titre)), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Garder les deux'), onPress: () => void lancer(false) },
      { text: traduire('Remplacer'), onPress: () => void lancer(true) },
    ]);
  };

  const terminer = () => onFini({ jours: fin?.jours ?? [], seances: fin?.bilan.seances ?? 0, exercices: fin?.bilan.exercices, app: appDuFormat(lecture?.format) });
  const sticker = (n: NomSticker, t = 44) => <Image source={illus.img(n)} style={{ width: t, height: t }} resizeMode="contain" accessibilityIgnoresInvertColors />;

  const phraseRoutine = (): string => {
    const n = gardees.length;
    const noms = gardees.map((s) => s.titre).join(', ');
    if (routine.rythme === 'ab') return traduirePluriel(n, n > 1, 'On a trouvé {0} séance : {1}, en semaine A et semaine B', 'On a trouvé {0} séances : {1}, en semaine A et semaine B', n, noms);
    if (routine.rythme === 'semaine') return traduirePluriel(n, n > 1, 'On a trouvé {0} séance : {1}, chaque semaine', 'On a trouvé {0} séances : {1}, chaque semaine', n, noms);
    return traduirePluriel(n, n > 1, 'On a trouvé {0} séance qui revient : {1}', 'On a trouvé {0} séances qui reviennent : {1}', n, noms);
  };

  const sousSeance = (s: Routine['seances'][number]): string => {
    const quand = s.jour === null ? traduirePluriel(s.fois, s.fois > 1, aTraduire('faite {0} fois'), aTraduire('faite {0} fois'), s.fois) : nomJour(s.jour);
    const semaine = s.semaine === 'A' ? traduire('Semaine A') : s.semaine === 'B' ? traduire('Semaine B') : routine.rythme === 'aucun' ? '' : traduire('Chaque semaine');
    const exos = traduirePluriel(s.exos.length, s.exos.length > 1, '{0} exercice', '{0} exercices', s.exos.length);
    return [semaine, quand, exos].filter(Boolean).join(', ');
  };
  /** Ce que YOROI a decide pour cette seance, dit simplement */
  const decisions = (s: Routine['seances'][number]): string[] => [
    ...(s.reunies?.length ? [traduire('{0} et {1} réunies', s.titre, s.reunies.join(', '))] : []),
    ...(s.versionPrecedente ? [traduire('Dernière fois incomplète : charges et répétitions de la fois d’avant')] : []),
    ...(s.reposReelSec ? [traduire('Repos réglé sur ton rythme : environ {0}', libelleDureeRepos(s.reposReelSec))] : []),
  ];

  const total = (b: { exercices: number; aToi: number }) => traduirePluriel(b.exercices, b.exercices > 1, '{0} machine ou exercice récupéré, dont {1} à toi', '{0} machines et exercices récupérés, dont {1} à toi', b.exercices, b.aToi);

  const carteManques = (l: NonRepris[]) => (l.length ? (
    <Glass style={{ gap: 6, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 2 }}>
        {sticker('info', 36)}
        <Ink size={16} weight="black" tight style={{ flex: 1 }}>{traduirePluriel(l.length, l.length > 1, '{0} chose pas reprise', '{0} choses pas reprises', l.length)}</Ink>
      </View>
      {(toutVoir ? l : l.slice(0, 8)).map((x, k) => (
        <Ink key={k} size={13} color={c.textSecondary} style={{ lineHeight: 18 }}>
          <Ink size={13} weight="extraBold">{x.quoi}</Ink>
          {` : ${traduire(x.raison)}`}
        </Ink>
      ))}
      {l.length > 8 && !toutVoir ? (
        <Pressable onPress={() => setToutVoir(true)} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
          <Ink size={13} weight="extraBold" color={c.accent}>{traduire('Tout voir')}</Ink>
        </Pressable>
      ) : null}
    </Glass>
  ) : null);

  /** ce que les fichiers d'export ne contiennent jamais : dit une fois, toujours */
  const jamaisDansLExport = (
    <Ink size={12} color={c.textMuted} style={{ lineHeight: 17 }}>{traduire('Les fichiers d’export ne contiennent ni les routines elles-mêmes, ni les temps de repos, ni les exercices jamais faits en séance : ajoute ces exercices avec la liste à la fin.')}</Ink>
  );

  /** 5 décembre 2026 : rouvrir le dernier bilan après import, discret */
  const lienBilan = (
    <Pressable onPress={() => router.push('/bilan-import' as never)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', minHeight: 40, justifyContent: 'center', paddingHorizontal: 10 }}>
      <Ink size={14} weight="extraBold" color={c.accent}>{traduire('Revoir mon dernier bilan')}</Ink>
    </Pressable>
  );

  /* ---------------------------------- les ecrans ---------------------------------- */

  const choix = (
    <>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 6 }}>
        {sticker('carnet', 92)}
        <Ink size={26} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Ramène tout depuis ton ancienne app')}</Ink>
        <Ink size={15} color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 21 }}>{traduire('Tes séances, ta routine, tes machines à toi et tes records. Choisis ton app pour voir où trouver l’export.')}</Ink>
      </View>
      <Glass style={{ gap: 4, padding: 10 }}>
        {APPS.map((a) => (
          <Pressable key={a.id} onPress={() => { setApp(a.id); setEtape('guide'); }} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 16, backgroundColor: pressed ? c.fillSubtle : 'transparent' })}>
            {sticker(a.id === 'autre' ? 'tableur' : 'musculation', 34)}
            <Ink size={16} weight="extraBold" style={{ flex: 1 }}>{a.id === 'autre' ? traduire('Une autre app, un tableur') : a.nom}</Ink>
            <Ink size={18} weight="black" color={c.textMuted}>›</Ink>
          </Pressable>
        ))}
      </Glass>
      <Ink size={12} color={c.textMuted} style={{ lineHeight: 17 }}>{traduire('Le fichier ne quitte pas ton téléphone : YOROI le lit ici, sans connexion.')}</Ink>
      {ancienBilan ? lienBilan : null}
    </>
  );

  const nomGuide = avecNoms && app && app !== 'autre' ? APPS.find((a) => a.id === app)?.nom : null;
  const etapesGuide = guideDe(app, depuisOnboarding, appChoisie);
  const pasActuel = etapesGuide[Math.min(pas, etapesGuide.length - 1)];
  const guide = (
    <>
      <View style={{ alignItems: 'center', gap: 8, paddingTop: 6 }}>
        <Ink size={22} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{nomGuide ? traduire('Ramène tout depuis {0}', nomGuide) : traduire('Ramène tout depuis ton ancienne app')}</Ink>
        <View style={{ flexDirection: 'row', gap: 6, paddingTop: 4 }}>
          {etapesGuide.map((_, i) => (
            <View key={i} style={{ width: i === pas ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i <= pas ? c.accent : c.fillSubtle }} />
          ))}
        </View>
      </View>
      <Glass style={{ gap: 16, padding: 22, alignItems: 'center' }}>
        <Ink size={13} weight="extraBold" color={c.accent}>{traduire('Étape {0} sur {1}', pas + 1, etapesGuide.length)}</Ink>
        {sticker(pasActuel.sticker, 110)}
        <Ink size={19} weight="bold" style={{ textAlign: 'center', lineHeight: 26 }}>{traduire(pasActuel.texte)}</Ink>
        {/* le mot du menu est celui de l'app en francais : montre seulement quand YOROI est en francais */}
        {pasActuel.toucher && LANG === 'fr' ? <BoutonAToucher label={pasActuel.toucher} accent={c.accent} /> : null}
      </Glass>
      {pas < etapesGuide.length - 1 ? (
        <Pressable onPress={() => void choisirFichier()} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <Ink size={14} weight="bold" color={c.accent}>{traduire('J’ai déjà le fichier')}</Ink>
        </Pressable>
      ) : null}
      <Ink size={12} color={c.textMuted} style={{ lineHeight: 17 }}>{traduire('Les noms des menus peuvent changer un peu selon la version de ton app. Le fichier ne quitte pas ton téléphone : YOROI le lit ici, sans connexion.')}</Ink>
      {erreur ? <Ink size={14} weight="bold" color={c.danger}>{erreur}</Ink> : null}
      {ancienBilan ? lienBilan : null}
    </>
  );

  const colonnes = fichier ? (
    <>
      <Glass style={{ gap: 8, padding: 18 }}>
        <Ink size={18} weight="black" tight>{traduire('Choisis tes colonnes')}</Ink>
        <Ink size={13} color={c.textSecondary} style={{ lineHeight: 18 }}>{traduire('YOROI ne reconnaît pas l’app de ce fichier. Dis lui quelle colonne porte la date, l’exercice, la charge et les répétitions.')}</Ink>
      </Glass>
      {CHAMPS.map((f) => (
        <View key={f.cle} style={{ gap: 6 }}>
          <Ink size={13} weight="extraBold" color={c.textSecondary}>{traduire(f.label)}{f.requis ? ' *' : ''}</Ink>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {[...(f.requis ? [] : [-1]), ...fichier.entete.map((_, i) => i)].map((i) => {
              const on = (fichier.colonnes[f.cle] ?? -1) === i;
              return (
                <Pressable key={i} onPress={() => setFichier((x) => (x ? { ...x, colonnes: { ...x.colonnes, [f.cle]: i } } : x))} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: on ? c.accent : c.fillSubtle }}>
                  <Ink size={12} weight="extraBold" color={on ? BLANC : c.textSecondary}>{i < 0 ? traduire('Aucune') : fichier.entete[i] || traduire('Colonne {0}', i + 1)}</Ink>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[false, true].map((lb) => (
          <Pressable key={String(lb)} onPress={() => setFichier((x) => (x ? { ...x, livres: lb } : x))} accessibilityRole="radio" accessibilityState={{ selected: fichier.livres === lb }} style={{ flex: 1, minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: fichier.livres === lb ? c.accent : c.border, backgroundColor: fichier.livres === lb ? c.accentTint : 'transparent' }}>
            <Ink size={13} weight="extraBold" color={fichier.livres === lb ? c.accent : c.textSecondary}>{lb ? traduire('Charges en livres') : traduire('Charges en kilos')}</Ink>
          </Pressable>
        ))}
      </View>
      {erreur ? <Ink size={14} weight="bold" color={c.danger}>{erreur}</Ink> : null}
    </>
  ) : null;

  const carteExo = (x: Correspondance) => {
    const relie = !estAToi(x, refus);
    const incertaine = x.confiance < SEUIL_SUR;
    return (
      <View key={x.saisi} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: 1, borderColor: c.divider }}>
        <View style={{ flex: 1, gap: 2 }}>
          {incertaine ? <Ink size={11} weight="black" color={c.accent} style={{ letterSpacing: 0.4 }}>{traduire('EST-CE BIEN ÇA ?')}</Ink> : null}
          <Ink size={14} weight="extraBold" numberOfLines={2}>{x.saisi}</Ink>
          <Ink size={12} color={relie ? c.textSecondary : c.textMuted} numberOfLines={2}>
            {relie ? traduire('relié à {0}', nomExo(x.propose as string)) : traduire('YOROI propose {0}', nomExo(x.propose as string))}
          </Ink>
        </View>
        <Pressable onPress={() => basculerRefus(x.saisi)} accessibilityRole="button" accessibilityState={{ selected: relie }} hitSlop={6} style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 12, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: relie ? c.border : c.accent, backgroundColor: pressed ? c.fillSubtle : 'transparent' })}>
          <Ink size={12} weight="extraBold" color={relie ? c.textSecondary : c.accent}>{relie ? traduire('Garder mon nom') : traduire('Relier')}</Ink>
        </Pressable>
      </View>
    );
  };

  const choixMuscle = (x: Correspondance) => {
    const m = muscleDe(x);
    return (
      <View key={x.saisi} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderColor: c.divider }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ink size={14} weight="extraBold" style={{ flex: 1 }} numberOfLines={2}>{x.saisi}</Ink>
          {m ? <Ink size={12} weight="bold" color={c.accent}>{niceGroup(m)}</Ink> : <Ink size={12} weight="bold" color={c.textMuted}>{traduire('Quel muscle ?')}</Ink>}
        </View>
        {!x.muscle ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {MUSCLES_CHOIX.map((g) => {
              const on = m === g;
              return (
                <Pressable key={g} onPress={() => setMuscles((v) => ({ ...v, [x.saisi]: g }))} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: on ? c.accent : c.fillSubtle }}>
                  <Ink size={12} weight="extraBold" color={on ? BLANC : c.textSecondary}>{niceGroup(g)}</Ink>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>
    );
  };

  /** 5 décembre 2026 : « J'ai repéré N exercices que tu viens de commencer, je les ajoute à ta routine ? » */
  const lignesAjout = props.flatMap((p) => p.ajouter.map((n) => ({ cle: choixCle(p.cle, n), nom: n, titre: p.titre })));
  const lignesRetrait = props.flatMap((p) => p.retirer.map((n) => ({ cle: choixCle(p.cle, n), nom: n, titre: p.titre })));
  const basculerChangement = (k: string) => setRefusChangements((v) => {
    const n = new Set(v);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    return n;
  });
  const ligneChangement = (l: { cle: string; nom: string; titre: string }) => {
    const on = !refusChangements.has(l.cle);
    return (
      <Pressable key={l.cle} onPress={() => basculerChangement(l.cle)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${nomExo(l.nom)}, ${l.titre}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
        <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on ? <Ink size={15} weight="black" color={BLANC}>✓</Ink> : null}
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Ink size={14} weight="extraBold" numberOfLines={2}>{nomExo(l.nom)}</Ink>
          <Ink size={12} color={c.textMuted} numberOfLines={1}>{sansTiret(l.titre)}</Ink>
        </View>
      </Pressable>
    );
  };
  const carteChangements = lignesAjout.length || lignesRetrait.length ? (
    <View style={{ gap: 8, paddingTop: 12, borderTopWidth: 1, borderColor: c.divider }}>
      {lignesAjout.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {sticker('etincelles', 32)}
            <Ink size={14} weight="bold" style={{ flex: 1, lineHeight: 20 }}>
              {traduirePluriel(lignesAjout.length, lignesAjout.length > 1, 'J’ai repéré {0} exercice que tu viens de commencer : {1}. Je l’ajoute à ta routine ?', 'J’ai repéré {0} exercices que tu viens de commencer : {1}. Je les ajoute à ta routine ?', lignesAjout.length, lignesAjout.map((l) => nomExo(l.nom)).join(', '))}
            </Ink>
          </View>
          {lignesAjout.map(ligneChangement)}
        </>
      ) : null}
      {lignesRetrait.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: lignesAjout.length ? 6 : 0 }}>
            {sticker('sablier', 32)}
            <Ink size={14} weight="bold" style={{ flex: 1, lineHeight: 20 }}>
              {traduirePluriel(lignesRetrait.length, lignesRetrait.length > 1, 'Tu ne fais plus {0} depuis 3 semaines. Je le retire de ta routine ?', 'Tu ne fais plus {0} depuis 3 semaines. Je les retire de ta routine ?', lignesRetrait.map((l) => nomExo(l.nom)).join(', '))}
            </Ink>
          </View>
          {lignesRetrait.map(ligneChangement)}
        </>
      ) : null}
      <Ink size={12} color={c.textMuted}>{traduire('Coché : je m’en occupe. Décoche ce que tu ne veux pas.')}</Ink>
    </View>
  ) : null;

  const b0 = bilanReprise(finales);
  const verif = brut ? (
    <>
      <Glass style={{ gap: 6, padding: 18 }}>
        <Ink size={12} weight="black" color={c.accent} style={{ letterSpacing: 0.6 }}>{traduire('CE QUE YOROI A COMPRIS')}</Ink>
        <Ink size={22} weight="black" tight>{total(b0)}</Ink>
        <Ink size={14} weight="bold" color={c.textSecondary}>
          {traduirePluriel(finales.length, finales.length > 1, '{0} séance', '{0} séances', finales.length)}
          {finales.length ? `, ${traduire('du {0} au {1}', dateCourte(finales[0].date), dateCourte(finales[finales.length - 1].date))}` : ''}
        </Ink>
        {(lecture?.avertissements ?? []).map((a, k) => <Ink key={k} size={13} weight="bold" color={c.danger}>{traduire(a)}</Ink>)}
      </Glass>

      <Glass style={{ gap: 10, padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {sticker('calendrier', 40)}
          <Ink size={18} weight="black" tight style={{ flex: 1 }}>{traduire('Ta routine')}</Ink>
        </View>
        {routine.seances.length ? (
          <>
            <Ink size={15} weight="bold" style={{ lineHeight: 21 }}>{phraseRoutine()}</Ink>
            {routine.parSemaine ? <Ink size={13} color={c.textSecondary}>{traduire('{0} séances par semaine en moyenne sur tes 8 dernières semaines d’entraînement', String(routine.parSemaine).replace('.', ','))}</Ink> : null}
            {routine.libres ? <Ink size={12} color={c.textMuted}>{traduirePluriel(routine.libres, routine.libres > 1, '{0} séance unique gardée dans ton historique, pas dans la routine', '{0} séances uniques gardées dans ton historique, pas dans la routine', routine.libres)}</Ink> : null}
            <Ink size={13} color={c.textSecondary} style={{ lineHeight: 18 }}>
              {routine.rythme === 'aucun' ? traduire('Tes jours changent d’une semaine à l’autre : chaque séance est posée le jour où tu la faisais le plus. Touche un jour pour la déplacer.') : traduire('Ta semaine est prête. Touche un jour pour déplacer une séance.')}
            </Ink>
            <Pressable onPress={() => setPlacementTouche(avecSemainesAB(placement, !placement.ab))} accessibilityRole="switch" accessibilityState={{ checked: placement.ab }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
              <View style={{ width: 44, height: 26, borderRadius: 13, padding: 3, backgroundColor: placement.ab ? c.accent : c.fillSubtle, alignItems: placement.ab ? 'flex-end' : 'flex-start' }}>
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: BLANC }} />
              </View>
              <Ink size={14} weight="extraBold" style={{ flex: 1 }}>{traduire('Semaine A et semaine B')}</Ink>
              {routine.confianceAB && placement.ab ? (
                <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: routine.confianceAB === 'sur' ? c.accentTint : c.goldTint }}>
                  <Ink size={11} weight="black" color={routine.confianceAB === 'sur' ? c.accent : c.textSecondary}>{routine.confianceAB === 'sur' ? traduire('sûr') : traduire('à vérifier')}</Ink>
                </View>
              ) : null}
            </Pressable>
            {routine.seances.map((s) => {
              const on = !decochees.has(s.cle);
              return (
                <Pressable key={s.cle} onPress={() => setDecochees((d) => { const n = new Set(d); if (n.has(s.cle)) n.delete(s.cle); else n.add(s.cle); return n; })} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10, borderTopWidth: 1, borderColor: c.divider, opacity: garderRoutine ? 1 : 0.45 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <Ink size={15} weight="black" color={BLANC}>✓</Ink> : null}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    {s.nomDeduit ? (
                      <TextInput value={renoms[s.cle] ?? s.titre} onChangeText={(t) => setRenoms((v) => ({ ...v, [s.cle]: t }))} maxLength={40} style={{ minHeight: 36, borderRadius: 10, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 10, color: c.ink, fontSize: 15, fontWeight: '800' }} accessibilityLabel={traduire('Nom de la séance')} />
                    ) : (
                      <Ink size={15} weight="extraBold" numberOfLines={1}>{s.titre}</Ink>
                    )}
                    <Ink size={12} color={c.textMuted}>{s.nomDeduit ? `${traduire('Sans titre : nom tiré de tes muscles, touche pour renommer')}. ` : ''}{sousSeance(s)}</Ink>
                    {decisions(s).map((d, k) => <Ink key={k} size={12} weight="bold" color={c.accent}>{d}</Ink>)}
                  </View>
                </Pressable>
              );
            }).flatMap((ligne, i) => {
              const s = routine.seances[i];
              if (decochees.has(s.cle) || !garderRoutine) return [ligne];
              const lignes: ('a' | 'b')[] = placement.ab ? ['a', 'b'] : ['a'];
              return [ligne, (
                <View key={`${s.cle}-jours`} style={{ gap: 6, paddingLeft: 38 }}>
                  {lignes.map((l) => (
                    <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      {placement.ab ? <Ink size={11} weight="black" color={c.textMuted} style={{ width: 22 }}>{l === 'a' ? 'A' : 'B'}</Ink> : null}
                      {LETTRES.map((lettre, d) => {
                        const on = (placement.jours[s.cle]?.[l] ?? []).includes(d);
                        return (
                          <Pressable key={d} onPress={() => setPlacementTouche(placerJour(placement, s.cle, l, d))} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${s.titre}, ${nomJour(d)}${placement.ab ? (l === 'a' ? ', A' : ', B') : ''}`} hitSlop={2} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : c.fillSubtle }}>
                            <Ink size={12} weight="black" color={on ? BLANC : c.textSecondary}>{lettre}</Ink>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              )];
            })}
            {garderRoutine ? carteChangements : null}
            {garderRoutine ? (
              <View style={{ gap: 4, paddingTop: 6 }}>
                <Ink size={12} weight="bold" color={c.textSecondary}>{traduire('Nom de ta routine')}</Ink>
                <TextInput value={nomRoutine} onChangeText={setNom} maxLength={40} style={{ minHeight: 46, borderRadius: 14, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surface, paddingHorizontal: 14, color: c.ink, fontSize: 15 }} accessibilityLabel={traduire('Nom de ta routine')} />
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8, paddingTop: 4 }}>
              {[true, false].map((v) => {
                const on = garderRoutine === v;
                const label = v ? (existante ? traduire('Mettre à jour ma routine') : traduire('Créer ma routine')) : traduire('Juste l’historique');
                return (
                  <Pressable key={String(v)} onPress={() => setGarderRoutine(v)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderWidth: 1.5, borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accentTint : 'transparent' }}>
                    <Ink size={13} weight="extraBold" color={on ? c.accent : c.textSecondary} style={{ textAlign: 'center' }}>{label}</Ink>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <Ink size={14} color={c.textSecondary}>{lecture?.format === 'fitnotes' ? traduire('Ce fichier ne nomme pas tes séances : on garde ton historique, tu construiras ta routine ensuite.') : traduire('Pas de séance qui revient sur tes 12 dernières semaines : on garde ton historique, tu construiras ta routine ensuite.')}</Ink>
        )}
      </Glass>

      {reliees.length ? (
        <Glass style={{ gap: 4, padding: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 }}>
            {sticker('musculation', 40)}
            <View style={{ flex: 1 }}>
              <Ink size={18} weight="black" tight>{traduire('Tes exercices')}</Ink>
              <Ink size={12} color={c.textMuted}>{traduire('Relié : ton historique rejoint l’exercice de YOROI. Garder mon nom : il reste à toi.')}</Ink>
            </View>
          </View>
          {(toutVoir ? reliees : reliees.slice(0, 8)).map(carteExo)}
          {reliees.length > 8 && !toutVoir ? (
            <Pressable onPress={() => setToutVoir(true)} accessibilityRole="button" style={{ minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={13} weight="extraBold" color={c.accent}>{traduire('Voir les {0} exercices', reliees.length)}</Ink>
            </Pressable>
          ) : null}
        </Glass>
      ) : null}

      {aToi.length ? (
        <Glass style={{ gap: 4, padding: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 }}>
            {sticker('reglage_machine', 40)}
            <View style={{ flex: 1 }}>
              <Ink size={18} weight="black" tight>{traduirePluriel(aToi.length, aToi.length > 1, '{0} exercice à toi', '{0} exercices à toi', aToi.length)}</Ink>
              <Ink size={12} color={c.textMuted}>{sansMuscle.length ? traduire('Gardés avec ton nom. Choisis le muscle principal de ceux qu’on ne devine pas.') : traduire('Gardés avec ton nom, avec leur historique et leurs records.')}</Ink>
            </View>
          </View>
          {[...sansMuscle, ...aToi.filter((x) => muscleDe(x) && !sansMuscle.includes(x))].slice(0, toutVoir ? 9999 : 12).map(choixMuscle)}
          {aToi.length > 12 && !toutVoir ? (
            <Pressable onPress={() => setToutVoir(true)} accessibilityRole="button" style={{ minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={13} weight="extraBold" color={c.accent}>{traduire('Voir les {0} exercices', aToi.length)}</Ink>
            </Pressable>
          ) : null}
        </Glass>
      ) : null}

      {carteManques(manques)}
      {jamaisDansLExport}
    </>
  ) : null;

  const bienvenue = fin ? (
    <View style={{ gap: 14 }}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 10 }}>
        {sticker('trophee', 104)}
        <Ink size={28} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Bienvenue, tout est là')}</Ink>
      </View>
      {bilanPret && !apercu ? (
        <CarteInvitation
          icone=""
          sticker="bilan"
          titre={traduire('Ton bilan est prêt')}
          texte={traduire('Ce qui marche, ce qu’il faut corriger, et tes prochaines charges.')}
          cases={[]}
          bouton={{ libelle: traduire('Voir mon bilan'), onPress: () => router.push('/bilan-import' as never) }}
        />
      ) : null}
      <Glass style={{ gap: 14, padding: 18 }}>
        {[
          { s: 'musculation' as NomSticker, t: total(fin.bilan) },
          { s: 'carnet' as NomSticker, t: traduirePluriel(fin.bilan.seances, fin.bilan.seances > 1, '{0} séance récupérée', '{0} séances récupérées', fin.bilan.seances) },
          { s: 'records' as NomSticker, t: traduirePluriel(fin.bilan.records, fin.bilan.records > 1, '{0} record', '{0} records', fin.bilan.records) },
          ...(fin.routine ? [{ s: 'calendrier' as NomSticker, t: fin.routine === 'ab' ? traduire('Ta routine en semaine A et B') : traduirePluriel(fin.nbRoutine, fin.nbRoutine > 1, 'Ta routine, {0} séance par semaine', 'Ta routine, {0} séances par semaine', fin.nbRoutine) }] : []),
        ].map((l) => (
          <View key={l.s} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {sticker(l.s, 40)}
            <Ink size={17} weight="extraBold" style={{ flex: 1 }}>{l.t}</Ink>
          </View>
        ))}
      </Glass>
      {fin.prochaine ? (
        <Glass style={{ gap: 10, padding: 18 }}>
          <Ink size={12} weight="black" color={c.accent} style={{ letterSpacing: 0.6 }}>{fin.prochaine.dans === 0 ? traduire('AUJOURD’HUI') : fin.prochaine.dans === 1 ? traduire('DEMAIN') : nomJour(fin.prochaine.jour).toLocaleUpperCase(LOCALE)}</Ink>
          <Ink size={20} weight="black" tight>{traduire('{0}, {1} exercices, prête', fin.prochaine.titre, fin.prochaine.exos)}</Ink>
          <Ink size={13} color={c.textSecondary} style={{ lineHeight: 18 }}>{traduire('Tes exercices dans ton ordre, tes séries et tes charges de la dernière fois.')}</Ink>
          {onLancer && !depuisOnboarding && !apercu ? (
            <BigButton label={traduire('Lancer ma séance')} icon="play" onPress={() => onLancer(fin.prochaine!.route)} />
          ) : depuisOnboarding ? (
            <Ink size={13} weight="bold" color={c.textMuted}>{traduire('Tu la lances depuis l’accueil, dès la fin de ton inscription.')}</Ink>
          ) : null}
        </Glass>
      ) : null}
      {fin.dejaLa > 0 ? <Ink size={13} color={c.textSecondary}>{traduirePluriel(fin.dejaLa, fin.dejaLa > 1, '{0} était déjà dans YOROI, gardée une seule fois.', '{0} étaient déjà dans YOROI, gardées une seule fois.', fin.dejaLa)}</Ink> : null}
      {carteManques(fin.manques)}
      {jamaisDansLExport}
      {apercu && !demo ? null : <AjoutListe />}
    </View>
  ) : null;

  const bas = etape === 'choix'
    ? null
    : etape === 'guide'
      ? (
        <View style={{ gap: 6 }}>
          {pas < etapesGuide.length - 1
            ? <BigButton label={traduire('Suivant')} onPress={() => setPas((p) => p + 1)} />
            : <BigButton label={lit ? traduire('Lecture') : traduire('Choisir le fichier')} icon="download" onPress={() => void choisirFichier()} />}
          {onPasser ? (
            <Pressable onPress={onPasser} accessibilityRole="button" hitSlop={6} style={({ pressed }) => ({ minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, opacity: pressed ? 0.6 : 1 })}>
              <Ink size={16} weight="extraBold" color={c.textSecondary}>{traduire('Passer cette étape')}</Ink>
            </Pressable>
          ) : null}
        </View>
      )
      : etape === 'colonnes'
        ? <BigButton label={traduire('Lire le fichier')} icon="check" onPress={lireColonnes} />
        : etape === 'verif'
          ? <BigButton label={traduire('Tout reprendre')} icon="check" onPress={() => void toutReprendre()} />
          : etape === 'enregistrement'
            ? (
              <View style={{ minHeight: 56, borderRadius: 18, backgroundColor: c.primary, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color={c.onPrimary} />
                <Ink size={16} weight="extraBold" color={c.onPrimary}>{traduire('{0} sur {1}', progres.fait, progres.total)}</Ink>
              </View>
            )
            : <BigButton label={depuisOnboarding ? traduire('Continuer') : traduire('Voir mes séances')} onPress={terminer} />;

  const retour = etape === 'verif' || etape === 'colonnes'
    ? () => setEtape('guide')
    : etape === 'guide' && pas > 0
      ? () => setPas((p) => p - 1)
    : etape === 'guide' && avecNoms && !appDepart
      ? () => setEtape('choix')
      : etape === 'enregistrement'
        ? () => {}
        : etape === 'bienvenue'
          ? terminer
          : onFermer;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 22, paddingBottom: insets.bottom + 120, gap: 14 }} keyboardShouldPersistTaps="handled">
        <EnTete
          titre={etape === 'bienvenue' ? traduire('Reprise terminée') : nomApp ? traduire('Reprise depuis {0}', nomApp) : traduire('Reprendre mes séances')}
          onRetour={retour}
          repli="/(tabs)/seances"
          style={{ marginHorizontal: -22, marginTop: -8 }}
        />
        {etape === 'choix' ? choix : etape === 'guide' ? guide : etape === 'colonnes' ? colonnes : etape === 'bienvenue' ? bienvenue : verif}
      </ScrollView>
      {bas ? <View style={{ position: 'absolute', left: 22, right: 22, bottom: insets.bottom + 16 }}>{bas}</View> : null}
    </View>
  );
}

export default RepriseHevy;

/**
 * 22 novembre 2026 : le bouton a toucher dans l'autre app, redessine a la facon YOROI (une ligne sombre avec son mot,
 * un contour qui bat et un doigt). Ce n'est pas une capture de l'autre app : seul le mot du menu est repris.
 */
function BoutonAToucher({ label, accent }: { label: string; accent: string }) {
  const bat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const boucle = Animated.loop(Animated.sequence([
      Animated.timing(bat, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(bat, { toValue: 0, duration: 700, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]));
    boucle.start();
    return () => boucle.stop();
  }, [bat]);
  const echelle = bat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });
  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center' }} accessibilityLabel={label}>
      <Animated.View style={{ alignSelf: 'stretch', transform: [{ scale: echelle }], borderRadius: 16, borderWidth: 2.5, borderColor: accent, backgroundColor: '#15171C', minHeight: 54, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Ink size={16} weight="extraBold" color="#FFFFFF" style={{ flex: 1 }}>{label}</Ink>
        <Ink size={20} weight="bold" color="rgba(255,255,255,0.6)">›</Ink>
      </Animated.View>
      <Animated.Text style={{ fontSize: 30, marginTop: -8, transform: [{ translateY: bat.interpolate({ inputRange: [0, 1], outputRange: [6, -2] }) }] }}>👆</Animated.Text>
    </View>
  );
}
