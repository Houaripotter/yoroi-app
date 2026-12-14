/**
 * Onboarding YOROI, vague 27 : 17 ecrans courts, moins de 2 minutes, puis l'accueil.
 * Vague 45 : 18 ecrans, « Ton univers » (Japon, Classique ou Sans personnage) juste apres Toi.
 * 14 octobre 2026 : ecran 7 (Affirmation), la discipline et les rappels a la demande (components/yoroi/v2/onboarding/Discipline.tsx).
 * 14 octobre 2026 : 19 ecrans, « Relie Apple Sante » (ou Health Connect) apres les sports : l'explication puis la fenetre
 *   du systeme, seulement si Sante existe et n'est pas encore relie ; refus ou Plus tard : la carte de l'Accueil revient (lib/v2/sante/demande.ts).
 * Accroche (vague 29 : titres qui tournent, cartes qui defilent, avis reels), prenom, toi, ton univers, objectif, ce qui t'a freine, affirmation, sports, poids du jour (vraie pesee),
 * taille, cap (fourchette d'arrivee honnete, vague 28), tes jours d'entrainement, quand tu te peses (combien, quels jours, quel moment), demonstration, tout au meme endroit,
 * preparation (enregistrement final, une seule fois), ton plan, Premium.
 * Barre de progression : 50 % des que le prenom est donne, puis de plus en plus douce jusqu'au plan.
 * Chaque reponse est gardee dans un brouillon (reprise au bon ecran si l'app est fermee).
 * 26 octobre 2026 : 20 ecrans, « Ta tranche d'âge » (facultatif) juste apres Toi ; Toi propose aussi « Autre »
 *   (avec un repere homme ou femme pour les seuls calculs lies au sexe, lib/v2/onboarding/draft.ts genreDeCalcul).
 * Mode apercu : /onboarding?preview=true&page=N (N de 0 a 19, rien n'est enregistre, aucun achat possible).
 * En mode createur, une barre d'apercu permet de passer d'un ecran a l'autre (Studio YOROI).
 * La decision d'afficher l'onboarding reste dans app/index.tsx (lib/v2/onboarding/etatOuverture.ts).
 * 18 octobre 2026 (INSTALLATION) : apres une reinstallation, ce qui existe deja (trousseau, base) preremplit les reponses ;
 *   l'enregistrement final fusionne sans rien effacer (lib/v2/onboarding/fusion.ts).
 * 7 novembre 2026 (audit valide par Houari) : « Où as-tu connu YOROI » passe juste apres Ton plan, avant Sante et
 *   Premium ; la reponse est posee en quittant l'ecran (enregistrerSourceConnu), jamais en apercu ni en mode createur
 *   sans ecriture. Moment ne demande plus « combien de fois » : le nombre suit les jours touches, comme Rythme.
 * 26 octobre 2026 (revue complete) : jours en couleurs avec tes sports (Rythme, Ton plan), « Tout au meme endroit »
 *   environ 40 % plus rapide, la preparation dit ce qu'elle prepare vraiment (lignes ci dessous), Ton plan compare
 *   sport, alimentation et les deux (sources.ts) et montre un apercu gamifie. Tes objectifs, tes jours et tes sports
 *   sont repris par le coach (lib/v2/programmes/profilCoach.ts) : il ne les redemande pas.
 * 26 octobre 2026 (soir) : la fin mene a l'accueil et a la visite guidee ; le coach est propose ensuite, une fois.
 * 28 octobre 2026 : mode retour de la 3.0 (/onboarding?mode=retour, lib/v2/onboarding/retour.ts) : un utilisateur existant
 *   revoit l'onboarding une fois, tout est prerempli avec ses vraies donnees, rien n'est ecrit sauf ce qu'il change,
 *   « Plus tard » en haut de chaque ecran, Sante seulement si jamais demandee, Premium seulement s'il n'est pas abonne.
 * 31 octobre 2026 : « Où as-tu entendu parler de YOROI ? » (facultatif, vrais logos) juste apres Ta tranche d'age,
 *   numero SOURCE a la fin pour ne decaler aucun ecran ; jamais en mode retour (components/yoroi/v2/onboarding/Source.tsx).
 * 18 novembre 2026 : « Tu viens d'une autre app de muscu ? Ramène tout » sur le premier ecran, sans aucun nom d'app (components/yoroi/v2/import/RepriseHevy.tsx) :
 *   guide, fichier, verification, Bienvenue, puis un onboarding court (Draft.viaHevy) : prenom, poids, preparation et
 *   Premium. Tes sports (musculation) et tes jours viennent de ton import ; le reste garde ses valeurs par defaut.
 *   Jamais en apercu ni en mode createur sans ecriture (la reprise ecrit tes seances).
 * 3 novembre 2026 : en mode createur, rien ne compte (lib/v2/creator/onboardingCreateur.ts) : aucune mesure, et hors vue
 *   « Nouvel utilisateur » (deja un bac a sable) aucune ecriture, comme l'apercu. L'ordre du Studio : lib/v2/onboarding/ordreEcrans.ts.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Modal, Platform, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';
import { DATE_FNS_LOCALE as fr } from '@/lib/i18n/dateLocale';
import Animated, { FadeInLeft, FadeInRight, FadeOutLeft, FadeOutRight } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi';
import { tap } from '@/components/yoroi/v2/accueil/kit';
import { getUserSettings, saveUserSettings } from '@/lib/storage';
import { getProfile } from '@/lib/database';
import { brouillonPrerempli } from '@/lib/v2/onboarding/fusion';
import { importDataFromJSON } from '@/lib/exportService';
import { ListeSauvegardes } from '@/components/yoroi/v2/sauvegarde/ListeSauvegardes';
import { RepriseHevy } from '@/components/yoroi/v2/import/RepriseHevy';
import type { FinReprise } from '@/components/yoroi/v2/import/RepriseHevy';
import type { Trouvee } from '@/lib/v2/sauvegarde/retrouver';
import { markTourSeen, markVisiteDone } from '@/components/yoroi/v2/tour/keys';
import { markWhatsNewSeen } from '@/components/WhatsNewModal';
import { logger } from '@/lib/security/logger';
import { safeOpenURL, validators } from '@/lib/security/validators';
import { soundManager } from '@/lib/sounds';
import { syncArmure } from '@/lib/v2/armure';
import { askExtendedAccess, getSanteSource } from '@/lib/v2/sante/data';
import { PreviewBar } from '@/components/yoroi/v2/studio/PreviewBar';
import { useCreatorMode } from '@/lib/v2/creator/CreatorModeContext';
import { holdPurchasePreview } from '@/lib/v2/creator/purchasePreview';
import { regleOnboarding, vueNouvelUtilisateurActive } from '@/lib/v2/creator/onboardingCreateur';
import { CLE_VUE_NOUVEL_UTILISATEUR } from '@/lib/v2/creator/nouvelUtilisateur';
import type { HealthDay } from '@/lib/v2/pesee/health';
import { EMPTY_DRAFT, clearDraft, loadDraft, saveDraft } from '@/lib/v2/onboarding/draft';
import { genreDeCalcul } from '@/lib/v2/onboarding/draft';
import type { Draft, Goal } from '@/lib/v2/onboarding/draft';
import { toggleFrein } from '@/lib/v2/onboarding/freins';
import { objectifPrincipal, objectifsDuBrouillon, sensDe } from '@/lib/v2/onboarding/objectifs';
import { ouvrirPresentation } from '@/lib/v2/silhouette';
import { progressOf } from '@/lib/v2/onboarding/plan';
import { ecranApercuDemande } from '@/lib/v2/onboarding/ordreEcrans';
import { planifierRappelPesee } from '@/lib/v2/pesee/rappelHabitude';
import { preparerProposition } from '@/lib/v2/onboarding/propositionCoach';
import { choixOnboarding, onboardingEvent, setApercuOnboarding } from '@/lib/v2/onboarding/events';
import {
  LEGAL_ACCEPTED_KEY,
  ONBOARDING_DONE_KEY,
  categoriesOf,
  categorySportOf,
  connectHealth,
  enregistrerSourceConnu,
  healthName,
  latestHealthWeighIn,
  saveOnboarding,
  saveOnboardingWeighIn,
} from '@/lib/v2/onboarding/save';
// vague 29 : l'accroche remplace l'ouverture (Ouverture.tsx garde l'ancienne version)
import { Accroche } from '@/components/yoroi/v2/onboarding/Accroche';
// 23 novembre 2026 (Houari) : la premiere page aux photos qui tournent, avant l'Accroche
import { Entree } from '@/components/yoroi/v2/onboarding-neuf/Entree';
import { teinteOnboarding } from '@/lib/v2/dojo/teintesBase';
import { Prenom } from '@/components/yoroi/v2/onboarding/Prenom';
import { Toi } from '@/components/yoroi/v2/onboarding/Toi';
import { Age } from '@/components/yoroi/v2/onboarding/Age';
import { Source } from '@/components/yoroi/v2/onboarding/Source';
import { Univers } from '@/components/yoroi/v2/onboarding/Univers';
import { rangNom } from '@/lib/v2/dojo/univers';
import type { ChoixUnivers } from '@/lib/v2/dojo/choisirUnivers';
import { Objectif } from '@/components/yoroi/v2/onboarding/Objectif';
import { ChoixScene, sceneParDefaut } from '@/components/yoroi/v2/onboarding/ChoixScene';
import { saveEspace } from '@/lib/v2/espace';
import type { SceneId } from '@/lib/v2/espace';
import { Sport } from '@/components/yoroi/v2/onboarding/Sport';
import { Poids } from '@/components/yoroi/v2/onboarding/Poids';
import { Cap } from '@/components/yoroi/v2/onboarding/Cap';
import { Rythme, suggestedSessions } from '@/components/yoroi/v2/onboarding/Rythme';
import { Frein } from '@/components/yoroi/v2/onboarding/Frein';
import { Affirmation } from '@/components/yoroi/v2/onboarding/Affirmation';
import { appliquerChoixRappels } from '@/lib/v2/notifications/rappels';
import { Taille } from '@/components/yoroi/v2/onboarding/Taille';
import { Sante } from '@/components/yoroi/v2/onboarding/Sante';
import { demanderAccesSante, passerAccesSante } from '@/lib/v2/sante/demandeActions';
import { NOUVEAUTES_30_KEY } from '@/lib/v2/onboarding/parcours';
import { Moment } from '@/components/yoroi/v2/onboarding/Moment';
import { Demo } from '@/components/yoroi/v2/onboarding/Demo';
import { Comparaison } from '@/components/yoroi/v2/onboarding/Comparaison';
import { Forge, type ChiffrePreparation, type LignePreparation } from '@/components/yoroi/v2/onboarding/Forge';
import { estimerArrivee, fourchetteDates } from '@/lib/v2/pesee/estimation';
import { Resultat } from '@/components/yoroi/v2/onboarding/Resultat';
import { PaywallEnchaine } from '@/components/yoroi/v2/onboarding-neuf/PaywallEnchaine';
import type { Nav } from '@/components/yoroi/v2/onboarding/types';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { kg } from '@/components/yoroi/v2/onboarding/ui';
import { ecrireIllustrations, forcerIllustrations } from '@/components/yoroi/v2/stickers';
import { Retour } from '@/components/yoroi/v2/onboarding/Retour';
import { brouillonRetour, enregistrerRetour, marquerRetourVu, peseeRetourAEcrire } from '@/lib/v2/onboarding/retour';
import { chargerSourcesRetour, portsRetourAppareil } from '@/lib/v2/onboarding/retourAppareil';
import { getDemandeSante } from '@/lib/v2/sante/demande';
import { usePremium } from '@/context/PremiumContext';
import { ONBOARDING_NEUF_ACTIF } from '@/lib/v2/onboarding/interrupteur';
import { OnboardingNeufEcran } from '@/components/yoroi/v2/onboarding-neuf';
import { aTraduire } from '@/lib/i18n/marqueur';

const APPLE_EULA_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

// Ecrans
const OUVERTURE = 0;
const PRENOM = 1;
const TOI = 2;
// 26 octobre 2026 : ta tranche d'age, juste apres le genre (les ecrans suivants sont decales d'un cran)
const AGE = 3;
// Vague 45 : Ton univers, juste apres le genre (les ecrans suivants sont decales d'un cran)
const UNIVERS = 4;
const OBJECTIF = 5;
const FREIN = 6;
const AFFIRMATION = 7;
const SPORT = 8;
// 14 octobre 2026 : Apple Sante ou Health Connect, l'explication avant la fenetre du systeme
const SANTE = 9;
const POIDS = 10;
const TAILLE = 11;
const CAP = 12;
const RYTHME = 13;
const MOMENT = 14;
const DEMO = 15;
const COMPARAISON = 16;
const FORGE = 17;
const RESULTAT = 18;
const PREMIUM = 19;
// PREMIUM reste le dernier ecran du parcours
// 27 octobre 2026 (Houari) : Ta scene, juste apres Ton univers ; numero a la fin pour ne pas decaler les autres ecrans
const SCENE = 20;
// 28 octobre 2026 : l'accueil du mode retour de la 3.0, en tete (hors apercu du Studio)
const ACCUEIL_RETOUR = 21;
// 31 octobre 2026 : ou tu as entendu parler de YOROI (numero a la fin, rien n'est decale).
// 7 novembre 2026 : juste apres Ton plan, avant Sante et Premium (lib/v2/onboarding/ordreEcrans.ts)
const SOURCE = 22;
const NUMERO_MAX = SOURCE;
/** l'ordre reel du parcours (Ta scene apres Ton univers, Source puis Sante apres Ton plan), pour le sens de l'animation et la mesure */
const ordreDe = (p: number) => (p === ACCUEIL_RETOUR ? -1 : p === SOURCE ? SPORT + 0.5 : p === SCENE ? UNIVERS + 0.5 : p === SANTE ? RESULTAT + 0.5 : p);
const NAMES = ['ouverture', 'prenom', 'toi', 'age', 'univers', 'objectif', 'frein', 'affirmation', 'sport', 'sante', 'poids', 'taille', 'cap', 'rythme', 'moment_pesee', 'demonstration', 'comparaison', 'preparation', 'plan', 'premium', 'scene', 'retour_accueil', 'source'];

const round1 = (v: number) => Math.round(v * 10) / 10;

/**
 * 21 novembre 2026 (Houari) : le nouvel onboarding et son paywall en 3 temps, sur le modele d'INRO
 * (components/yoroi/v2/onboarding-neuf). L'interrupteur ONBOARDING_NEUF_ACTIF (lib/v2/onboarding/interrupteur.ts)
 * choisit le parcours ; l'ancien (AncienOnboarding, ci-dessous) reste en place, rien n'est supprime.
 * Le mode retour des utilisateurs existants (?mode=retour) garde toujours l'ancien parcours.
 */
export default function OnboardingScreen() {
  const params = useLocalSearchParams<{ mode?: string; etape?: string; preview?: string }>();
  // 23 novembre 2026 : l'apercu d'un ecran du parcours INRO (Studio) reste possible avec l'onboarding de base
  if ((ONBOARDING_NEUF_ACTIF && params.mode !== 'retour') || (params.preview === 'true' && !!params.etape)) return <OnboardingNeufEcran />;
  return <AncienOnboarding />;
}

/** L'onboarding d'avant le 21 novembre 2026, garde tel quel derriere l'interrupteur */
function AncienOnboarding() {
  const { theme } = useYoroiTheme();
  const params = useLocalSearchParams<{ preview?: string; page?: string; mode?: string }>();
  const isPreview = params.preview === 'true';
  // 28 octobre 2026 : mode retour de la 3.0 (jamais en apercu)
  const retour = params.mode === 'retour' && !isPreview;
  const { isPremium, restore } = usePremium();
  // 23 novembre 2026 : la page aux photos qui tournent passe avant l'Accroche (pas au retour ni en apercu d'un ecran)
  const [entreeVue, setEntreeVue] = useState(false);
  const { isCreator, ready: createurPret } = useCreatorMode();
  // 3 novembre 2026 : mode createur, la vue « Nouvel utilisateur » est un bac a sable (tes donnees sont remises au retour)
  const [vueNouvel, setVueNouvel] = useState<boolean | null>(isPreview ? false : null);
  useEffect(() => {
    if (isPreview || !createurPret) return;
    if (!isCreator) {
      setVueNouvel(false);
      return;
    }
    let alive = true;
    AsyncStorage.getItem(CLE_VUE_NOUVEL_UTILISATEUR)
      .then((v) => alive && setVueNouvel(vueNouvelUtilisateurActive(v)))
      .catch(() => alive && setVueNouvel(false));
    return () => {
      alive = false;
    };
  }, [isPreview, isCreator, createurPret]);
  const regle = regleOnboarding({ apercu: isPreview, createur: isCreator, vueNouvelUtilisateur: !!vueNouvel });
  // tant que le mode n'est pas connu, rien n'est mesure ni ecrit (l'ecran reste vide une fraction de seconde)
  const regleConnue = isPreview || (createurPret && vueNouvel !== null);
  const sansEcriture = !regleConnue || !regle.ecritures;
  setApercuOnboarding(!regleConnue || !regle.mesure);
  useEffect(() => () => setApercuOnboarding(false), []);
  // en apercu, aucun achat ni restauration ne passe, quel que soit l'ecran
  useEffect(() => (isPreview ? holdPurchasePreview() : undefined), [isPreview]);
  // 3 novembre 2026 : tout ecran du parcours s'ouvre en apercu, Ou as-tu connu YOROI (22) compris (avant : borne a 20)
  const startPage = ecranApercuDemande(parseInt(params.page ?? '0', 10) || 0);

  const [loaded, setLoaded] = useState(isPreview);
  const [page, setPage] = useState(isPreview ? startPage : OUVERTURE);
  const [dir, setDir] = useState(1);
  const [d, setD] = useState<Draft>(
    isPreview ? { ...EMPTY_DRAFT, name: 'Houari', gender: 'homme', trancheAge: '25_34', goal: 'lose', goals: ['lose'], freins: [], sports: ['jjb', 'musculation'], weight: 82, height: 178, target: 77, sessions: 3, jours: [0, 2, 4], peseeMoment: 'reveil', peseeJours: [0, 2, 4], univers: 'japon' } : EMPTY_DRAFT,
  );
  const draftRef = useRef<Draft>(d);
  // vague 29 : pendant l'onboarding (et son paywall), les personnages gardent le dessin classique
  const [fermerPresentation] = useState(() => ouvrirPresentation());
  useEffect(() => fermerPresentation, [fermerPresentation]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finished = useRef(false);
  // mode retour : les reponses de depart (tes vraies donnees), pour n'ecrire que ce que tu changes
  const departRef = useRef<Draft | null>(null);
  // mode retour : le poids n'est enregistre que si tu as bouge la regle
  const poidsTouche = useRef(false);
  // mode retour : Sante n'est proposee que si elle n'a jamais ete demandee
  const [santeJamais, setSanteJamais] = useState(false);

  // Ecran Poids
  const [healthAvailable, setHealthAvailable] = useState(false);
  // Sante existe mais n'est pas encore relie : l'ecran SANTE est propose
  const [santeOff, setSanteOff] = useState(false);
  const [santeBusy, setSanteBusy] = useState(false);
  const [healthDay, setHealthDay] = useState<HealthDay | null>(null);
  const [reading, setReading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [savingWeight, setSavingWeight] = useState(false);
  const [showReward, setShowReward] = useState(false);
  // Resultat
  // Vague 45 : l'index du rang, son nom suit l'univers choisi (rangNom)
  const [armure, setArmure] = useState<{ rankIndex: number; plates: number }>({ rankIndex: 0, plates: 0 });
  // la preparation ne se joue qu'une fois : au retour depuis le plan, on la saute
  const [forged, setForged] = useState(false);
  const [restoring, setRestoring] = useState(false);
  // 7 novembre 2026 : premier lancement (rien sur le telephone), la sauvegarde iCloud la plus recente et entiere
  // est proposee sur le premier ecran (lib/v2/sauvegarde/retrouver.ts). Jamais bloquant : l'ecran est deja la.
  const [offre, setOffre] = useState<Trouvee | null>(null);
  useEffect(() => {
    if (isPreview || retour || !regleConnue || sansEcriture || Platform.OS !== 'ios') return;
    let vivant = true;
    (async () => {
      try {
        const r = await import('@/lib/v2/sauvegarde/retrouver');
        if (!(await r.telephoneVide())) return;
        const t = await r.chercherSauvegardeICloud();
        if (vivant && t) setOffre(t);
      } catch {
        // rien a proposer
      }
    })();
    return () => {
      vivant = false;
    };
  }, [isPreview, retour, regleConnue, sansEcriture]);

  // ===== Brouillon =====
  const persist = useCallback(
    (next: Draft) => {
      // mode retour : aucun brouillon (il est refait a partir de tes vraies donnees a chaque ouverture)
      if (sansEcriture || retour || finished.current) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => void saveDraft(next), 250);
    },
    [sansEcriture, retour],
  );

  const patch = useCallback(
    (p: Partial<Draft>) => {
      const next = { ...draftRef.current, ...p };
      draftRef.current = next;
      setD(next);
      persist(next);
    },
    [persist],
  );

  useEffect(() => {
    if (isPreview) return;
    let alive = true;
    (async () => {
      if (retour) {
        // 28 octobre 2026 : mode retour, tout est prerempli avec tes vraies donnees ; rien n'est ecrit ici
        try {
          const src = await chargerSourcesRetour();
          if (!alive) return;
          const pre = brouillonRetour(src);
          departRef.current = pre;
          draftRef.current = { ...pre, page: ACCUEIL_RETOUR };
          setD(draftRef.current);
          setPage(ACCUEIL_RETOUR);
          getDemandeSante()
            .then((x) => alive && setSanteJamais(x.statut === 'jamais' && !x.fenetreSysteme))
            .catch(() => undefined);
          onboardingEvent('reprise', { ecran: 'retour_accueil' });
        } catch (e) {
          // lecture impossible : rien n'est ecrit ni marque, la decision est refaite au prochain lancement
          logger.warn('[Onboarding] mode retour : lecture impossible, accueil', e);
          finished.current = true;
          router.replace('/(tabs)');
          return;
        }
        if (alive) setLoaded(true);
        return;
      }
      const saved = await loadDraft();
      if (!alive) return;
      if (saved && saved.page > OUVERTURE) {
        // la preparation se refait : l'enregistrement final est sans doublon
        // 7 novembre 2026 : un brouillon garde sur Source vient de l'ancien ordre (apres Ta tranche d'age) : reprise a Ton univers.
        // Dans le nouvel ordre, Source suit la preparation, et le brouillon est deja efface a ce moment-la.
        const p0 = saved.page === SOURCE ? UNIVERS : saved.page >= FORGE && saved.page !== SCENE && saved.page !== SANTE ? COMPARAISON : saved.page;
        // 8 decembre 2026 : un brouillon garde sur un ecran retire reprend a l'ecran qui le suit
        const p = p0 === AFFIRMATION ? SPORT : p0 === COMPARAISON || p0 === SANTE ? DEMO : p0;
        const next = { ...saved, page: p };
        draftRef.current = next;
        setD(next);
        setPage(p);
        onboardingEvent('reprise', { ecran: NAMES[p] });
      } else {
        // 18 octobre 2026 (INSTALLATION) : reinstallation (profil reste dans le trousseau) ou Studio sur tes vraies
        // donnees : prenom, genre, taille, cap et objectif preremplis. Rien n'est lu du jeton ni du cache d'abonnement,
        // rien n'est enregistre ici (seulement le brouillon, des que tu avances).
        try {
          const [settings, profile] = await Promise.all([getUserSettings().catch(() => null), getProfile().catch(() => null)]);
          if (!alive) return;
          const pre = brouillonPrerempli(draftRef.current, { settings, profile });
          draftRef.current = pre;
          setD(pre);
        } catch {
          // rien a preremplir
        }
      }
      if (!alive) return;
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, [isPreview, retour]);

  // ecran affiche
  useEffect(() => {
    if (!loaded || !regleConnue) return;
    onboardingEvent('ecran', { ecran: NAMES[page], numero: page + 1 });
  }, [page, loaded, regleConnue]);

  // abandon : l'app passe en arriere-plan avant la fin
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background' && !finished.current) onboardingEvent('abandon', { ecran: NAMES[draftRef.current.page] });
    });
    return () => sub.remove();
  }, []);

  // la sante n'est proposee que si elle existe vraiment (jamais dans Expo Go ni sur le web)
  useEffect(() => {
    let alive = true;
    getSanteSource()
      .then((s) => {
        if (!alive) return;
        setHealthAvailable(s.mode === 'off' || s.mode === 'live');
        setSanteOff(s.mode === 'off');
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // ===== Navigation =====
  const goTo = useCallback(
    (p: number) => {
      const target = Math.max(0, Math.min(NUMERO_MAX, p));
      // mesure : les choix de l'ecran quitte partent seulement quand on avance
      if (ordreDe(target) > ordreDe(draftRef.current.page)) choixOnboarding(NAMES[draftRef.current.page], draftRef.current);
      setDir(ordreDe(target) >= ordreDe(draftRef.current.page) ? 1 : -1);
      setPage(target);
      setNotice(null);
      if (target !== POIDS) setShowReward(false);
      const next = { ...draftRef.current, page: target };
      draftRef.current = next;
      setD(next);
      persist(next);
    },
    [persist],
  );

  const prevOf = (p: number): number => {
    // 27 octobre 2026 : Sante passe a la fin, juste avant Premium
    if (p === PRENOM && retour) return ACCUEIL_RETOUR;
    // 8 decembre 2026 (Houari) : sans Affirmation, Tout au meme endroit ni Apple Sante ; Source apres les sports
    if (p === POIDS) return draftRef.current.viaHevy ? PRENOM : retour ? SPORT : SOURCE;
    if (p === SPORT) return FREIN;
    if (p === FORGE) return DEMO;
    // 18 novembre 2026 : venu de Hevy, Premium suit la preparation, juste apres le poids
    if (p === PREMIUM && draftRef.current.viaHevy) return POIDS;
    // 7 novembre 2026 : Source juste apres Ton plan (jamais en mode retour), puis Sante
    if (p === SANTE) return retour ? RESULTAT : SOURCE;
    if (p === SCENE) return UNIVERS;
    if (p === SOURCE) return SPORT;
    if (p === UNIVERS) return AGE;
    if (p === OBJECTIF) return SCENE;
    if (p === RYTHME) return sensDe(objectifsDuBrouillon(draftRef.current)) === 'stable' ? TAILLE : CAP;
    if (p === RESULTAT) return DEMO;
    return p - 1;
  };
  const back = () => goTo(prevOf(page));
  const closePreview = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === FORGE || page === ACCUEIL_RETOUR) return true;
      if (page > OUVERTURE) {
        goTo(prevOf(page));
        return true;
      }
      return !isPreview;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, isPreview]);

  const answer = (nom: string, p: Partial<Draft>) => {
    onboardingEvent('reponse', { ecran: NAMES[page], question: nom });
    patch(p);
  };
  const skip = (p: Partial<Draft>, to: number) => {
    onboardingEvent('passer', { ecran: NAMES[page] });
    patch(p);
    goTo(to);
  };

  // ===== Mode retour : « Plus tard », le drapeau seulement, rien d'autre n'est ecrit =====
  const plusTard = () => {
    if (!retour) return;
    // apres la preparation, tes changements et le drapeau sont deja enregistres : on rejoint l'accueil
    if (finished.current) {
      router.replace('/(tabs)');
      return;
    }
    finished.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    onboardingEvent('passer', { ecran: NAMES[draftRef.current.page] });
    if (sansEcriture) {
      router.replace('/(tabs)');
      return;
    }
    void marquerRetourVu({ setItem: (k, v) => AsyncStorage.setItem(k, v) }).finally(() => router.replace('/(tabs)'));
  };

  const firstAnswered = validators.username(d.name.trim()).valid;
  const nav = (opts: { back?: boolean; skip?: () => void } = {}): Nav => ({
    progress: progressOf(page, firstAnswered, PRENOM, RESULTAT),
    onBack: opts.back === false ? undefined : back,
    onSkip: opts.skip,
    onClose: isPreview ? closePreview : undefined,
    onPlusTard: retour ? plusTard : undefined,
  });

  // 26 octobre 2026 : « autre » suit son repere (homme ou femme) pour le personnage et les calculs
  const genreCalcul = genreDeCalcul(d);
  const genre: 'h' | 'f' = genreCalcul === 'femme' ? 'f' : 'h';
  // Vague 45 : univers choisi a l'ecran 4, suivi par les ecrans qui montrent le personnage
  const univers: ChoixUnivers = d.univers ?? 'japon';
  const weight = d.weight ?? (genreCalcul === 'femme' ? 62 : 75);
  // 27 octobre 2026 (retour de Houari) : des l'ecran Ton univers, les illustrations suivent l'univers choisi
  // (Japon : l'encre japonaise ; Classique ou sans personnage : les stickers). A la sortie, le reglage reprend la main.
  useEffect(() => {
    forcerIllustrations(page >= UNIVERS ? (univers === 'japon' ? 'encre' : 'stickers') : null);
  }, [page, univers]);
  useEffect(() => () => forcerIllustrations(null), []);
  // 23 novembre 2026 : le personnage choisi a l'ecran Toi (africain, asiatique...) suit tous les ecrans suivants
  useEffect(() => {
    if (!retour) teinteOnboarding(d.teinte ?? null);
  }, [d.teinte, retour]);
  useEffect(() => () => teinteOnboarding(undefined), []);

  // ===== Ouverture =====
  // 23 novembre 2026 : « Restaurer mes achats » de la page aux photos (meme message que l'Accroche)
  const restaurerAchatsEntree = async () => {
    if (isPreview) {
      appAlert(traduire('Aperçu'), traduire('Aperçu, aucun achat possible.'));
      return;
    }
    const res = await restore().catch(() => ({ success: false, restored: false, error: traduire('Réessaie dans un instant.') }));
    if (res.success && res.restored) appAlert(traduire('Ton Premium est de retour'), traduire('Ton abonnement est actif. Termine ton profil, tout sera ouvert.'));
    else if (res.success) appAlert(traduire('Aucun achat trouvé'), traduire('Aucun abonnement actif n’est associé à ce compte {0}.', Platform.OS === 'android' ? 'Google Play' : 'App Store'));
    else appAlert(traduire('Restauration impossible'), res.error ?? traduire('Réessaie dans un instant.'));
  };
  const start = async () => {
    if (!sansEcriture) await AsyncStorage.setItem(LEGAL_ACCEPTED_KEY, 'true').catch(() => {});
    onboardingEvent('reponse', { ecran: 'ouverture', question: 'commencer' });
    goTo(PRENOM);
  };

  // 7 novembre 2026 : « J'ai déjà une sauvegarde » ouvre la liste de tes copies (iCloud, ou dossier relie sur Android),
  // la meme que dans les Reglages. Le selecteur de fichiers seulement si iCloud (ou le dossier) n'est pas disponible.
  const [listeOuverte, setListeOuverte] = useState(false);
  // 18 novembre 2026 : la reprise depuis Hevy, en plein ecran par dessus le premier ecran
  const [hevyOuvert, setHevyOuvert] = useState(false);
  const viaHevy = d.viaHevy === true;
  const ouvrirHevy = () => {
    onboardingEvent('reponse', { ecran: 'ouverture', question: 'hevy' });
    setHevyOuvert(true);
  };
  const apresHevy = async (r: FinReprise) => {
    setHevyOuvert(false);
    if (!sansEcriture) await AsyncStorage.setItem(LEGAL_ACCEPTED_KEY, 'true').catch(() => {});
    const cur = draftRef.current;
    const jours = r.jours.length ? r.jours : cur.jours;
    patch({
      viaHevy: true,
      sports: cur.sports.includes('musculation') ? cur.sports : [...cur.sports, 'musculation'],
      jours,
      sessions: jours.length || cur.sessions,
    });
    goTo(PRENOM);
  };
  const handleRestoreBackup = async () => {
    if (restoring || isPreview) return;
    let liste = false;
    try {
      const { sourceDuTelephone } = await import('@/lib/v2/sauvegarde/restaurerListe');
      liste = !!(await sourceDuTelephone()?.disponible());
    } catch {
      liste = false;
    }
    if (liste) setListeOuverte(true);
    else void restaurer();
  };

  // 7 novembre 2026 : « Retrouver » sur la carte du premier lancement remet directement la sauvegarde trouvee
  const retrouverOffre = () => {
    if (!offre) return;
    void restaurer(offre.chemin);
  };

  const restaurer = async (cheminTrouve?: string) => {
    if (restoring || isPreview) return;
    setRestoring(true);
    try {
      // 7 novembre 2026 : la liste des copies iCloud passe avant (handleRestoreBackup) ; ici, la sauvegarde trouvee
      // au premier lancement, ou le selecteur de fichiers quand iCloud n'est pas disponible
      const ok = await importDataFromJSON(cheminTrouve);
      if (!ok) {
        setRestoring(false);
        return;
      }
      await terminerRestauration();
    } catch (error) {
      logger.error('Onboarding restore failed', error);
      const msg = error instanceof Error ? error.message : String(error);
      appAlert(traduire('Restauration impossible'), msg);
      setRestoring(false);
    }
  };

  /** Apres une restauration reussie (fichier, sauvegarde trouvee, ou liste des copies) : onboarding termine */
  const terminerRestauration = async () => {
    try {
      await AsyncStorage.setItem(LEGAL_ACCEPTED_KEY, 'true');
      await AsyncStorage.setItem(ONBOARDING_DONE_KEY, 'true');
      try {
        await saveUserSettings({ onboardingCompleted: true });
      } catch {}
      // le Dojo est deja repris par la restauration (journal de la sauvegarde ou rattrapage unique)
      // Utilisateur existant qui restaure : pas de tour de decouverte
      await AsyncStorage.setItem('@yoroi_onboarding_tour_done', 'true').catch(() => {});
      // 14 octobre 2026 : pas de « Nouveautes de la 3.0 » non plus ; Sante sera proposee par la carte de l'Accueil
      await AsyncStorage.setItem(NOUVEAUTES_30_KEY, 'true').catch(() => {});
      // 28 octobre 2026 : pas de mode retour juste apres une restauration
      await marquerRetourVu({ setItem: (k, v) => AsyncStorage.setItem(k, v) });
      // il passe par l'onboarding : pas de visite guidee ni de nouveautes en plus
      // 30 octobre 2026 : la visite lit VISITE_DONE_KEY, pas l'ancienne cle des diapositives (sinon elle part toute seule)
      await Promise.all([markTourSeen(), markVisiteDone(), markWhatsNewSeen()]);
      finished.current = true;
      await clearDraft();
      onboardingEvent('fin', { par: 'restauration' });
      logger.info('Onboarding completed via backup restore');
      setListeOuverte(false);
      router.replace('/(tabs)');
    } catch (error) {
      logger.error('Onboarding restore failed', error);
      const msg = error instanceof Error ? error.message : String(error);
      appAlert(traduire('Restauration impossible'), msg);
      setRestoring(false);
    }
  };

  // ===== Objectif et cap =====
  // vague 29 : le sens du poids decoule de la combinaison d'objectifs (lib/v2/onboarding/objectifs.ts)
  const presetTarget = (goals: Goal[]): number | null => {
    const w = draftRef.current.weight ?? weight;
    const sens = sensDe(goals);
    const cat = goals.includes('combat')
      ? categoriesOf(categorySportOf(draftRef.current.sports), genreDeCalcul(draftRef.current)).find((x) => x.id === draftRef.current.category)
      : undefined;
    const catMax = cat && cat.maxWeight < 999 ? cat.maxWeight : null;
    if (sens === 'baisse') return catMax != null && catMax < w ? catMax : Math.max(30, Math.round(w - 5));
    // recomposition : une baisse plus douce
    if (sens === 'recompo') return catMax != null && catMax < w ? catMax : Math.max(30, Math.round(w - 3));
    if (sens === 'hausse') return Math.round(w + 3);
    if (sens === 'categorie') return catMax ?? Math.round(w);
    return null;
  };
  const goalsDe = (x: Draft) => objectifsDuBrouillon(x);
  /**
   * 27 octobre 2026 (Houari : « objectif perdre du poids, et on me montre 5 kg à prendre ») : le poids vise doit aller
   * dans le sens de l'objectif. Un cap repris d'un ancien profil (reinstallation, Studio) ou regle dans l'autre sens
   * est ignore : null, et le cap preregle prend sa place.
   */
  const cibleCoherente = (x: Draft, depart: number): number | null => {
    const t = x.target;
    if (t == null) return null;
    const sens = sensDe(goalsDe(x));
    if (sens === 'baisse' || sens === 'recompo') return t < depart - 0.05 ? t : null;
    if (sens === 'hausse') return t > depart + 0.05 ? t : null;
    if (sens === 'stable') return null;
    return t;
  };
  /** Le cap montre partout apres l'ecran Cap : coherent, sinon le cap preregle (null si poids stable) */
  const capVu = (x: Draft, depart: number): number | null => {
    if (sensDe(goalsDe(x)) === 'stable') return null;
    return cibleCoherente(x, depart) ?? presetTarget(goalsDe(x));
  };

  // 18 novembre 2026 : venu de Hevy, la preparation suit le poids (une seule fois), puis Premium
  const afterWeight = () => (draftRef.current.viaHevy ? goTo(forged ? PREMIUM : FORGE) : goTo(TAILLE));

  const afterHeight = () => {
    const cur = draftRef.current;
    if (sensDe(goalsDe(cur)) === 'stable') {
      patch({ target: null });
      goTo(RYTHME);
      return;
    }
    // mode retour : un cap deja enregistre n'est jamais remplace d'office (seulement si tu bouges la regle)
    if (cibleCoherente(cur, cur.weight ?? weight) == null && !(retour && cur.target != null)) patch({ target: presetTarget(goalsDe(cur)) });
    goTo(CAP);
  };

  // apres les sports : Sante (si elle existe et n'est pas reliee), puis le poids
  // 27 octobre 2026 (Houari) : Sante est demandee a la fin (apres ton plan), plus apres les sports
  // 8 decembre 2026 (Houari) : sans Affirmation, Tout au meme endroit ni Apple Sante ; Source apres les sports
  const afterSport = () => goTo(retour ? POIDS : SOURCE);

  // aucun nombre de seances choisi d'avance : l'utilisateur decide sur l'ecran Rythme
  const toRythme = () => goTo(RYTHME);

  // ===== Poids =====
  const reprendreSante = async () => {
    if (isPreview) {
      setNotice(traduire('Aperçu : rien n’est lu ni enregistré.'));
      return;
    }
    onboardingEvent('reponse', { ecran: 'poids', question: 'reprendre_sante' });
    setReading(true);
    setNotice(null);
    try {
      const src = await getSanteSource();
      if (src.mode !== 'live') {
        // 3 novembre 2026 : mode createur sans bac a sable, pas de nouvelle connexion (elle importerait dans tes donnees)
        if (sansEcriture) {
          setNotice(traduire('Mode créateur : rien n’est relié ni enregistré.'));
          return;
        }
        const ok = await connectHealth();
        if (!ok) {
          appAlert(traduire('Autorisation requise'), traduire("Autorise {0} pour reprendre tes pesées. Tu peux aussi régler ton poids à la main.", healthName()));
          return;
        }
      }
      const day = await latestHealthWeighIn();
      if (!day?.weight) {
        setNotice(traduire("Aucune pesée trouvée dans {0} ces 31 derniers jours. Règle ton poids à la main.", healthName()));
        return;
      }
      setHealthDay(day);
      tap('success');
      poidsTouche.current = true;
      patch({ weight: day.weight, weightOrigin: 'health', healthDate: day.date });
    } catch (e) {
      logger.warn('[Onboarding] lecture de la derniere pesee impossible', e);
      setNotice(traduire('Lecture impossible pour le moment. Règle ton poids à la main.'));
    } finally {
      setReading(false);
    }
  };

  // ===== Sante : la fenetre du systeme, apres l'explication =====
  const connecterSante = async (avance = false) => {
    onboardingEvent('reponse', { ecran: 'sante', question: 'autoriser' });
    // apercu et mode createur : aucune demande au systeme, rien n'est note
    if (sansEcriture) {
      versPremium();
      return;
    }
    setSanteBusy(true);
    try {
      // a la fin : ton profil est deja enregistre, Sante remplit ton suivi (pesees, pas, seances) a partir de maintenant
      const ok = await demanderAccesSante();
      if (ok) setSanteOff(false);
      // 27 octobre 2026 : les mesures avancees, seulement si la case est cochee (types deja declares, lib/v2/sante/typesSante.ts)
      if (ok && avance) await askExtendedAccess().catch(() => false);
    } catch (e) {
      logger.warn('[Onboarding] demande Sante', e);
    } finally {
      setSanteBusy(false);
    }
    versPremium();
  };

  // 7 novembre 2026 : apres « Où as-tu connu YOROI » (jamais en mode retour) : Sante si elle n'est pas reliee, sinon Premium
  const apresSource = () => (santeOff ? goTo(SANTE) : versPremium());

  // mode retour : Premium seulement si tu n'es pas abonne
  const versPremium = () => {
    if (retour && isPremium) finish('premium');
    else goTo(PREMIUM);
  };

  const healthLabel = d.weightOrigin === 'health' && d.healthDate
    ? traduire("Pesée du {0}, {1}", format(new Date(`${d.healthDate}T12:00:00`), 'd MMMM', { locale: fr }), healthDay?.sourceLabel ?? healthName())
    : null;

  const validateWeight = async () => {
    const cur = draftRef.current;
    const w = round1(cur.weight ?? weight);
    if (cur.weight == null) patch({ weight: w });
    onboardingEvent('reponse', { ecran: 'poids', question: 'poids' });
    // apercu et mode createur : aucune pesee enregistree
    if (sansEcriture) {
      afterWeight();
      return;
    }
    // mode retour : aucune nouvelle pesee si tu n'as pas change la valeur
    if (retour && !cur.weighIn && !peseeRetourAEcrire(departRef.current?.weight ?? null, cur.weight, poidsTouche.current)) {
      afterWeight();
      return;
    }
    // deja enregistree avec la meme valeur : rien a refaire
    if (cur.weighIn && Math.abs(cur.weighIn.weight - w) < 0.05) {
      afterWeight();
      return;
    }
    setSavingWeight(true);
    try {
      const res = await saveOnboardingWeighIn({ weight: w, origin: cur.weightOrigin, health: healthDay, previous: cur.weighIn });
      const reward = res.reward && res.reward.total > 0 ? res.reward : null;
      patch({ weighIn: res.done, reward: reward ?? cur.reward });
      if (reward) {
        setShowReward(true);
        try {
          await soundManager.initialize();
          soundManager.playLevelUp();
        } catch {}
        tap('success');
      } else {
        afterWeight();
      }
    } catch (e) {
      logger.error('[Onboarding] pesee non enregistree', e);
      appAlert(traduire('Enregistrement impossible'), traduire('Ton profil n’a pas pu être enregistré. Réessaie.'));
    } finally {
      setSavingWeight(false);
    }
  };

  // ===== Preparation : l'enregistrement final =====
  const runFinal = async () => {
    // apercu et mode createur : ni profil, ni reglages, ni espace, ni rappels, ni brouillon
    if (sansEcriture) {
      await new Promise((r) => setTimeout(r, 200));
      if (!isPreview) {
        finished.current = true;
        setForged(true);
      }
      return;
    }
    if (retour && departRef.current) {
      // 28 octobre 2026 : seulement les champs que tu as changes (lib/v2/onboarding/retour.ts)
      const ch = await enregistrerRetour(departRef.current, draftRef.current, portsRetourAppareil());
      logger.info('[Onboarding] mode retour enregistre', { champs: ch.join(',') || 'aucun' });
      const snapR = await syncArmure(true).catch(() => null);
      if (snapR) {
        const pl = snapR.state.plates;
        setArmure({ rankIndex: snapR.state.rank.index ?? 0, plates: pl ? pl.progress * pl.total : 0 });
      }
      finished.current = true;
      setForged(true);
      return;
    }
    const cur = draftRef.current;
    if (!cur.weighIn && cur.weight) {
      const res = await saveOnboardingWeighIn({ weight: round1(cur.weight), origin: 'manual', health: null, previous: null });
      patch({ weighIn: res.done });
    }
    await saveOnboarding(draftRef.current);
    // 27 octobre 2026 : la scene choisie a l'ecran Ta scene (seulement une scene ouverte, jamais une scene Premium)
    const sc = draftRef.current.scene;
    // sans choix : la scene par defaut de l'ecran (la Salle d'armes au Japon), celle montree dans Ton plan
    await saveEspace({ scene: (sc ?? sceneParDefaut(draftRef.current.univers ?? 'japon')) as SceneId }).catch(() => undefined);
    // 27 octobre 2026 (Houari : « s'il choisit le thème Japon mets lui Japon ») : le reglage Illustrations suit l'univers
    // choisi, Japon : Encre japonaise, Classique ou sans personnage : Stickers. Modifiable ensuite dans Reglages.
    await ecrireIllustrations((draftRef.current.univers ?? 'japon') === 'japon' ? 'encre' : 'stickers').catch(() => undefined);
    // 14 octobre 2026 : les rappels choisis a l'ecran 7, et seulement eux (rien d'allume sinon)
    await appliquerChoixRappels(draftRef.current.rappels, { joursEntrainement: draftRef.current.jours }).catch(() => undefined);
    const snap = await syncArmure(true).catch(() => null);
    if (snap) {
      const pl = snap.state.plates;
      setArmure({ rankIndex: snap.state.rank.index ?? 0, plates: pl ? pl.progress * pl.total : 0 });
    }
    finished.current = true;
    setForged(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    await clearDraft();
  };

  // 30 octobre 2026 (Houari : « le gong du paywall dure trop longtemps ») : gong.mp3 resonne 54 s et passait sous
  // Ton plan et le paywall. Il s'arrete a 3 s avec un fondu de 400 ms ; l'ecran ferme avant, le son et le minuteur partent.
  const arretGong = useRef<(() => void) | null>(null);
  const playGong = async () => {
    try {
      await soundManager.initialize();
      arretGong.current?.();
      arretGong.current = soundManager.playGongCourt();
    } catch {}
  };
  useEffect(() => () => {
    arretGong.current?.();
    arretGong.current = null;
  }, []);

  // ===== Fin =====
  const finish = (how: 'free' | 'premium') => {
    onboardingEvent('fin', { par: how });
    if (isPreview) {
      closePreview();
      return;
    }
    // mode createur hors bac a sable : aucun rappel ni proposition du coach, retour a l'accueil
    if (sansEcriture) {
      router.replace('/(tabs)');
      return;
    }
    // rappel doux de la pesee : programme seulement si les notifications sont deja autorisees
    void planifierRappelPesee();
    if (retour) {
      router.replace('/(tabs)');
      return;
    }
    // 26 octobre 2026 (soir, Houari : « il vient de télécharger l'app, ne le noie pas ») : l'accueil, ou la visite
    // guidee part d'elle-meme. Le coach n'est propose qu'apres, une seule fois, par une carte de l'accueil
    // (lib/v2/onboarding/propositionCoach.ts). Rien ne lance une seance.
    void preparerProposition()
      .catch(() => undefined)
      .finally(() => router.replace('/(tabs)'));
  };

  // ===== Preparation : ce qui est vraiment pret a la fin (26 octobre 2026) =====
  // 28 octobre 2026 : chaque ligne avec son sticker (ecran de preparation refait)
  const lignesPreparation = (): LignePreparation[] => {
    const cur = draftRef.current;
    const cap = capVu(cur, cur.weighIn?.weight ?? cur.weight ?? weight);
    const stable = cap == null;
    const n = cur.jours.length || cur.sessions || 0;
    const r = cur.rappels;
    const rappels = !!(r && (r.seance.actif || r.pesee.actif || r.eau.actif || r.bilan.actif));
    return [
      { texte: stable ? traduire('Ton suivi de poids') : traduire('Ton chemin vers {0} kg', kg(cap as number)), sticker: 'torii' },
      { texte: n ? traduirePluriel(n, n > 1, aTraduire('Ta semaine : {0} séance'), aTraduire('Ta semaine : {0} séances'), n) : traduire('Ta semaine d’entraînement'), sticker: 'calendrier' },
      ...(cur.univers !== 'aucun' ? [{ texte: traduire('Ton personnage et ses rangs'), sticker: 'kabuto' as const }] : []),
      ...(rappels ? [{ texte: traduire('Tes rappels'), sticker: 'rappels' as const }] : []),
      { texte: traduire('Ton écran d’accueil'), sticker: 'lanterne' },
    ];
  };

  /** 28 octobre 2026 : les chiffres de ton plan qui apparaissent pendant la preparation (seulement tes reponses et l'estimation) */
  const chiffresPreparation = (): ChiffrePreparation[] => {
    const cur = draftRef.current;
    const depart = cur.weighIn?.weight ?? cur.weight ?? weight;
    const cap = capVu(cur, depart);
    const n = cur.jours.length || cur.sessions || 0;
    const out: ChiffrePreparation[] = [];
    out.push(cap != null ? { label: traduire('Ton cap'), valeur: `${kg(cap)} kg`, famille: 'bleu' } : { label: traduire('Ton poids'), valeur: `${kg(depart)} kg`, famille: 'bleu' });
    if (n) out.push({ label: traduire('Par semaine'), valeur: traduirePluriel(n, n > 1, '{0} séance', '{0} séances', n), famille: 'lilas' });
    if (cap != null) {
      const e = estimerArrivee({ start: depart, target: cap, sessions: n || null, heightCm: cur.height, recompo: sensDe(goalsDe(cur)) === 'recompo' && cap < depart });
      if (e.kind === 'ok') out.push({ label: traduire('Arrivée prévue'), valeur: fourchetteDates(e.earliest, e.latest), famille: 'creme' });
    }
    return out;
  };

  // ===== Rendu =====
  const render = () => {
    switch (page) {
      case ACCUEIL_RETOUR:
        return <Retour name={d.name} onContinue={() => { onboardingEvent('reponse', { ecran: 'retour_accueil', question: 'continuer' }); goTo(PRENOM); }} onPlusTard={plusTard} />;
      case OUVERTURE:
        if (!entreeVue && !retour) {
          return (
            <Entree
              onStart={() => {
                onboardingEvent('reponse', { ecran: 'ouverture', question: 'entree' });
                setEntreeVue(true);
              }}
              onSauvegarde={handleRestoreBackup}
              onRestaurerAchats={() => void restaurerAchatsEntree()}
              onConditions={() => (Platform.OS === 'ios' ? void safeOpenURL(APPLE_EULA_URL) : router.push('/terms' as any))}
              onConfidentialite={() => router.push('/privacy-policy' as any)}
              onClose={isPreview ? closePreview : undefined}
              restauration={restoring}
              offre={offre ? { modifiedAt: offre.modifiedAt, onRetrouver: retrouverOffre, onZero: () => setOffre(null) } : undefined}
            />
          );
        }
        return (
          <Accroche
            sansAvis
            genre={genre}
            preview={isPreview}
            onStart={start}
            onRestoreBackup={handleRestoreBackup}
            restoringBackup={restoring}
            onOpenTerms={() => (Platform.OS === 'ios' ? void safeOpenURL(APPLE_EULA_URL) : router.push('/terms' as any))}
            onOpenPrivacy={() => router.push('/privacy-policy' as any)}
            onClose={isPreview ? closePreview : undefined}
            offre={offre && entreeVue ? undefined : offre ? { modifiedAt: offre.modifiedAt, onRetrouver: retrouverOffre, onZero: () => setOffre(null) } : undefined}
            onHevy={retour ? undefined : ouvrirHevy}
          />
        );
      case PRENOM:
        return <Prenom nav={nav()} name={d.name} onChange={(v) => patch({ name: v })} onNext={() => { onboardingEvent('reponse', { ecran: 'prenom', question: 'prenom' }); goTo(viaHevy ? POIDS : TOI); }} />;
      case TOI:
        return (
          <Toi
            nav={nav({ skip: () => skip({ gender: null, genreRepere: null }, AGE) })}
            name={d.name}
            gender={d.gender}
            repere={d.genreRepere}
            onPick={(g) => answer('genre', { gender: g, ...(g === 'autre' ? {} : { genreRepere: null }) })}
            onRepere={(r) => answer('genre_repere', { genreRepere: r })}
            teinte={d.teinte ?? null}
            onTeinte={(t) => patch({ teinte: t })}
            onNext={() => goTo(AGE)}
          />
        );
      case AGE:
        return <Age nav={nav({ skip: () => skip({ trancheAge: null }, UNIVERS) })} value={d.trancheAge} onPick={(t) => answer('tranche_age', { trancheAge: t })} onNext={() => goTo(UNIVERS)} onNonDit={() => skip({ trancheAge: null }, UNIVERS)} />;
      case SOURCE:
        // 7 novembre 2026 : apres Ton plan. Le profil est deja enregistre : la reponse est posee ici, en quittant l'ecran
        return (
          <Source
            nav={nav()}
            value={d.source ?? null}
            onPick={(s) => answer('source', { source: s })}
            onNext={() => {
              if (!sansEcriture) void enregistrerSourceConnu(draftRef.current.source);
              goTo(POIDS);
            }}
            onSkip={() => {
              if (!sansEcriture) void enregistrerSourceConnu(null);
              skip({ source: null }, POIDS);
            }}
          />
        );
      case UNIVERS:
        return <Univers nav={nav()} genre={genre} genreConnu={genreCalcul != null} value={univers} onPick={(v) => answer('univers', { univers: v, ...(v !== draftRef.current.univers ? { scene: null } : {}) })} onNext={() => goTo(SCENE)} />;
      case SCENE:
        return (
          <ChoixScene
            nav={{ ...nav(), progress: progressOf(UNIVERS, firstAnswered, PRENOM, RESULTAT) }}
            univers={univers}
            genre={genre}
            value={d.scene ?? null}
            onPick={(id) => answer('scene', { scene: id })}
            onNext={() => goTo(OBJECTIF)}
          />
        );
      case FREIN:
        return (
          <Frein
            nav={nav({ skip: () => skip({ freins: [] }, SPORT) })}
            value={d.freins}
            onToggle={(id) => answer('frein', { freins: toggleFrein(draftRef.current.freins, id) })}
            onNext={() => goTo(SPORT)}
          />
        );
      case AFFIRMATION:
        // 14 octobre 2026 : sous l'affirmation, la discipline et les rappels a la demande (appliques a la preparation)
        return (
          <Affirmation
            nav={nav()}
            name={d.name}
            freins={d.freins}
            genre={d.gender === 'femme' ? 'f' : d.gender === 'homme' ? 'h' : null}
            rappels={d.rappels}
            onRappels={(r) => answer('rappels', { rappels: r })}
            apercu={isPreview}
            onNext={() => goTo(SPORT)}
          />
        );
      case OBJECTIF:
        return (
          <Objectif
            nav={nav()}
            name={d.name}
            goals={goalsDe(d)}
            onChange={(list) => {
              // le cap preregle est refait seulement si le sens du poids change
              const memeSens = sensDe(list) === sensDe(goalsDe(draftRef.current));
              answer('objectif', { goals: list, goal: objectifPrincipal(list), target: memeSens ? draftRef.current.target : null });
            }}
            onNext={() => goTo(FREIN)}
          />
        );
      case SPORT:
        return (
          <Sport
            nav={nav({ skip: () => skip({}, POIDS) })}
            genre={genre}
            sports={d.sports}
            onToggle={(id) => {
              const list = draftRef.current.sports;
              const nextList = list.includes(id) ? list.filter((s) => s !== id) : [...list, id];
              const keepCat = categorySportOf(nextList) === categorySportOf(list);
              answer('sports', { sports: nextList, category: keepCat ? draftRef.current.category : null });
            }}
            combat={goalsDe(d).includes('combat')}
            category={d.category}
            onCategory={(id) => answer('categorie', { category: id, target: null })}
            onNext={afterSport}
          />
        );
      case SANTE:
        return (
          <Sante
            nav={{ ...nav(), progress: 1 }}
            busy={santeBusy}
            onConnect={(avance) => void connecterSante(avance)}
            onLater={() => {
              onboardingEvent('passer', { ecran: 'sante' });
              if (!sansEcriture) void passerAccesSante();
              versPremium();
            }}
          />
        );
      case POIDS:
        return (
          <Poids
            nav={nav()}
            value={weight}
            onChange={(v, fromUser) => {
              if (fromUser) poidsTouche.current = true;
              patch({ weight: v, ...(fromUser ? { weightOrigin: 'manual' as const } : {}) });
            }}
            origin={d.weightOrigin}
            healthLabel={healthLabel}
            healthAvailable={healthAvailable}
            healthName={healthName()}
            onUseHealth={reprendreSante}
            reading={reading}
            notice={notice}
            saving={savingWeight}
            reward={showReward ? d.reward : null}
            univers={univers}
            onValidate={validateWeight}
            onNext={afterWeight}
          />
        );
      case TAILLE:
        return (
          <Taille
            nav={nav({ skip: () => { onboardingEvent('passer', { ecran: 'taille' }); patch({ height: null }); afterHeight(); } })}
            height={d.height}
            weight={weight}
            genre={genre}
            onHeight={(v) => patch({ height: v })}
            onNext={() => {
              onboardingEvent('reponse', { ecran: 'taille', question: 'taille' });
              afterHeight();
            }}
          />
        );
      case CAP:
        return (
          <Cap
            nav={nav({ skip: () => skip({ target: null }, RYTHME) })}
            start={weight}
            target={cibleCoherente(d, weight) ?? presetTarget(goalsDe(d)) ?? weight}
            sens={sensDe(goalsDe(d))}
            goal={d.goal}
            recompo={sensDe(goalsDe(d)) === 'recompo'}
            height={d.height}
            onTarget={(v) => patch({ target: round1(v) })}
            onNext={() => {
              if (cibleCoherente(draftRef.current, weight) == null && !(retour && draftRef.current.target != null)) patch({ target: presetTarget(goalsDe(draftRef.current)) ?? weight });
              onboardingEvent('reponse', { ecran: 'cap', question: 'cap' });
              toRythme();
            }}
          />
        );
      case RYTHME:
        return (
          <Rythme
            nav={nav()}
            goal={d.goal}
            days={d.jours}
            sports={d.sports}
            onToggle={(j) => {
              const cur = draftRef.current.jours;
              const next = cur.includes(j) ? cur.filter((x) => x !== j) : [...cur, j].sort((a, b) => a - b);
              // vague 28 : le nombre de seances decoule des jours choisis
              answer('seances', { jours: next, sessions: next.length || null });
            }}
            onNext={() => {
              if (draftRef.current.jours.length) goTo(MOMENT);
            }}
          />
        );
      case MOMENT:
        return (
          <Moment
            nav={nav({ skip: () => skip({ peseeMoment: null, peseeJours: [], peseeHeure: null }, DEMO) })}
            value={d.peseeMoment}
            jours={d.peseeJours}
            heure={d.peseeHeure}
            onPick={(m) => answer('moment_pesee', { peseeMoment: m, ...(m === 'heure' && !draftRef.current.peseeHeure ? { peseeHeure: '07:00' } : {}) })}
            onJours={(j) => answer('jours_pesee', { peseeJours: j })}
            onHeure={(h) => patch({ peseeHeure: h })}
            onNext={() => goTo(DEMO)}
          />
        );
      case DEMO:
        return (
          <Demo
            nav={nav()}
            start={d.weighIn?.weight ?? weight}
            target={capVu(d, d.weighIn?.weight ?? weight)}
            goal={d.goal}
            recompo={sensDe(goalsDe(d)) === 'recompo'}
            sessions={d.sessions ?? 0}
            days={d.jours}
            sports={d.sports}
            genre={genre}
            onNext={() => goTo(forged ? RESULTAT : FORGE)}
          />
        );
      case COMPARAISON:
        return <Comparaison nav={nav()} genre={genre} univers={univers} onNext={() => goTo(forged ? RESULTAT : FORGE)} />;
      case FORGE:
        return <Forge nav={{ progress: progressOf(page, true, PRENOM, RESULTAT), onClose: isPreview ? closePreview : undefined }} genre={genre} univers={univers} lignes={lignesPreparation()} chiffres={chiffresPreparation()} scene={d.scene ?? null} run={runFinal} onSound={playGong} onDone={() => goTo(viaHevy ? PREMIUM : RESULTAT)} />;
      case RESULTAT:
        return (
          <Resultat
            nav={nav()}
            name={d.name}
            genre={genre}
            univers={univers}
            rankName={rangNom(armure.rankIndex, univers === 'japon' ? 'japon' : 'classique')}
            rankIndex={armure.rankIndex}
            pesees={d.peseeJours.length}
            start={d.weighIn?.weight ?? d.weight}
            target={capVu(d, d.weighIn?.weight ?? weight)}
            goal={d.goal}
            goals={goalsDe(d)}
            sessions={d.sessions}
            days={d.jours}
            height={d.height}
            sports={d.sports}
            scene={d.scene ?? null}
            onNext={() => versPremium()}
          />
        );
      default:
        // 8 decembre 2026 (Houari) : l'onboarding de base, avec le nouveau paywall (ton plan, rappel, offre, rattrapage)
        return (
          <PaywallEnchaine
            apercu={isPreview}
            genre={genre}
            plan={{ start: d.weighIn?.weight ?? d.weight, target: capVu(d, d.weighIn?.weight ?? weight), sessions: d.jours.length || d.sessions || null, heightCm: d.height, sens: sensDe(goalsDe(d)) }}
            onFinish={finish}
            onOpenPrivacy={() => router.push('/privacy-policy' as any)}
            onRetour={back}
          />
        );
    }
  };

  if (!loaded || !regleConnue) return <View style={{ flex: 1, backgroundColor: theme.colors.background }} />;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* vague 30 : l'apercu du Studio se loge dans la barre du haut des ecrans, jamais sur les titres */}
      <PreviewBar enabled={isPreview && isCreator} page={page} onGo={goTo} onClose={closePreview}>
        <Animated.View
          key={page}
          entering={(dir > 0 ? FadeInRight : FadeInLeft).duration(300)}
          exiting={(dir > 0 ? FadeOutLeft : FadeOutRight).duration(180)}
          style={StyleSheet.absoluteFill}
        >
          {render()}
        </Animated.View>
      </PreviewBar>
      {/* 7 novembre 2026 : « J'ai déjà une sauvegarde », la liste de tes copies (la meme que dans les Reglages) */}
      {listeOuverte ? (
        <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setListeOuverte(false)}>
          <ListeSauvegardes onRetour={() => setListeOuverte(false)} onRestauree={() => void terminerRestauration()} />
        </Modal>
      ) : null}
      {/* 18 novembre 2026 : « Tu viens d'une autre app de muscu ? Ramène tout » ; en apercu et en mode createur, rien n'est lu ni ecrit */}
      {hevyOuvert ? (
        <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setHevyOuvert(false)}>
          <RepriseHevy depuisOnboarding apercu={sansEcriture} onFermer={() => setHevyOuvert(false)} onFini={(r) => void apresHevy(r)} />
        </Modal>
      ) : null}
    </View>
  );
}
