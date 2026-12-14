/**
 * Reglages (vague 41, nouvelle organisation) : la porte ouverte par le rond de profil de l'accueil.
 * Pense comme les Reglages d'iOS : la carte de profil en haut, puis cinq groupes courts,
 * une petite icone de couleur par ligne et la valeur actuelle a droite.
 * - Ton entrainement : Mes sports, Calendrier et clubs, Objectif de la semaine, Rappels.
 * - Tes reglages (13 octobre, soir : trois sous-pages pour que la page tienne en un ecran et demi) :
 *   Apparence et style (/settings/style : Theme, Ta scene, Ton personnage, Ton accueil, Tes courbes,
 *   Style des widgets, Affichage et icone), Sante et appareils (/settings/appareils : Apple Sante et ta montre,
 *   Balance connectee), Donnees et sauvegardes (/settings/sauvegardes : Sauvegarde, Copies de securite
 *   automatiques, Mes donnees, Coffre photos). Le bouton Sauvegarder reste aussi sur cette page.
 * - YOROI : Abonnement, Aide et questions, Noter l'app, Conditions et confidentialite.
 * Studio YOROI tout en bas, seulement en mode createur (appui long de 1,5 s sur la version, puis le jeton signe).
 * L'ancienne page Apparence (/settings/apparence) renvoie ici : chaque reglage a garde sa fonction.
 * 16 octobre (Houari : « c'est grave caché ») : l'entree « Personnaliser » passe tout en haut, sous le titre, en
 * grande carte visuelle (EntreePersonnaliser) ; la ligne « Apparence et style » de Tes reglages, qui ouvrait le
 * meme ecran, est retiree pour ne pas l'avoir deux fois.
 * 1er novembre 2026 (Houari : « la synchro en premiere ligne, seule, pour donner envie ») : la grande carte
 * EntreeSynchro passe tout en haut, avant Personnaliser, avec le carrousel Mac, iPad, iPhone. La ligne « Synchro
 * entre tes appareils » de Tes reglages est retiree (celle de Donnees et sauvegardes reste).
 * 7 décembre 2026 (Houari, d'après Hevy), rien n'est retiré :
 * - Compte en premier groupe : Ton profil, Compte social (/classements), Abonnement, Notifications (l'ancienne
 *   ligne Rappels) ;
 * - L'app : Unité des charges et Mensurations au premier niveau (même réglage que le Profil, useUnits), Premier
 *   jour de la semaine ;
 * - Confidentialité au premier niveau (/settings/confidentialite, la mesure y est, et reste aussi dans Mes données) ;
 * - Aide à part : Aide et questions, YOROI sur Instagram (adresse déjà dans l'app), Quoi de neuf, Revoir la
 *   présentation, Noter l'app, Conditions et confidentialité. L'ancien groupe « YOROI » est réparti ainsi.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Card, EspaceHeader, Icon } from '@/components/yoroi/v2/espace/ui';
import { personnageImage, personnageNom } from '@/components/yoroi/v2/espace/assets';
import { imageDeTaScene, nomDeTaScene, useEspaceAuRetour } from '@/components/yoroi/v2/espace/apercuScene';
import { aUnPersonnage } from '@/lib/v2/dojo/personnages';
import { ChoiceSheet, MiniAction, ProfileHeader, ValueRow } from '@/components/yoroi/v2/espace/reglages/parts';
import { useUnits } from '@/components/yoroi/v2/espace/reglages/prefs';
import { ObjectifSheet } from '@/components/yoroi/v2/espace/ObjectifSheet';
import { joursTexte } from '@/components/yoroi/v2/espace/JoursPicker';
import { TokenSheet } from '@/components/yoroi/v2/studio/TokenSheet';
import { useCreatorMode } from '@/lib/v2/creator/CreatorModeContext';
import { backupAgeDays, backupWhen, useEspaceStatus } from '@/components/yoroi/v2/espace/reglages/useEspaceStatus';
import { WhatsNewSheet } from '@/components/yoroi/v2/espace/reglages/WhatsNew';
import { QuoiDeNeuf } from '@/components/yoroi/v2/nouveautes/QuoiDeNeuf';
import { TEXTES_QUOI_DE_NEUF, VERSION_NOUVEAUTES } from '@/lib/v2/nouveautes/quoiDeNeuf';
import { APP_VERSION, infosMiseAJour, ligneBuildMiseAJour } from '@/components/yoroi/v2/espace/reglages/version';
import { syncIdentite } from '@/components/yoroi/v2/espace/identite';
import { Embleme } from '@/components/yoroi/v2/accueil/Ornements';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { Groupe, TUILE } from '@/components/yoroi/v2/reglages/kit';
import { EntreePersonnaliser } from '@/components/yoroi/v2/reglages/EntreePersonnaliser';
import { LigneSeDeconnecter } from '@/components/yoroi/v2/reglages/LigneSeDeconnecter';
import { resumePersonnaliser, ROUTES_PERSONNALISER } from '@/lib/v2/personnaliser/acces';
import { usePrefsCourbes } from '@/lib/v2/courbes/prefs';
import { useEspace } from '@/lib/v2/espace/useEspace';
import { objectifVise } from '@/lib/v2/espace';
import { useIdentite } from '@/lib/v2/espace/useIdentite';
import { useYoroiTheme as useModeTheme } from '@/components/yoroi/YoroiThemeProvider';
import { APP_STORE_URL, PLAY_STORE_URL } from '@/constants/partage';
import { useCustomPopup } from '@/components/CustomPopup';
import { safeOpenURL } from '@/lib/security/validators';
import { bilanDernierExport, exportDataToJSON } from '@/lib/exportService';
import { causeDepuisCodeEnLigne, classerErreur, messageCopieCloudRatee, messageEchec, resumeTechnique } from '@/lib/v2/sauvegarde/causeEchec';
import type { ActionEchec, MessageEchec } from '@/lib/v2/sauvegarde/causeEchec';
import { signalerEchecSauvegarde } from '@/lib/v2/sauvegarde/signalerEchec';
import { nomDuCloud } from '@/lib/v2/sauvegarde/copieAuto';
import { useBoutonRapide } from '@/lib/v2/sauvegarde/useBoutonRapide';
import { ouvrirPaywall } from '@/lib/v2/premium/sources';
import { usePremium } from '@/context/PremiumContext';
import { isDemoDataActive } from '@/lib/demoDataService';
import { ecrireBilanAuto, lireBilanAuto } from '@/lib/v2/bilan/reglage';
import { ecrireSonsActifs, lireSonsActifs } from '@/lib/v2/sons/reglage';
import { changerVibrations, chargerVibrations } from '@/lib/v2/vibrations';
import { niveauSuivant, useNiveauCoach } from '@/lib/v2/coachVocal/reglages';
import { detailNiveauCoach, libelleNiveauCoach, remarqueCoach } from '@/components/yoroi/v2/seance/CoachVocal';
import { traduire, traduirePluriel, LOCALE } from '@/lib/i18n/tr';
import { useNiveauSuivi } from '@/lib/v2/mesures/useNiveauSuivi';
import { libelleNiveau } from '@/components/yoroi/v2/corps/libelles';
import { aDesAppareilsAppaires, isPeerSyncAvailable, onSyncStatusChange } from '@/lib/peerSyncService';
import { FeuilleLangue, langueEnCours } from '@/components/yoroi/v2/langue/ChoixLangue';
import { usePageLarge } from '@/lib/v2/nav/useGrandEcran';
import { LargeurPage } from '@/components/yoroi/v2/PageLarge';
import { chargerEcartes } from '@/lib/v2/seances/exercicesEcartes';
import { enregistrerPremierJour, usePremierJour } from '@/lib/v2/semaine/premierJour';


const MODES: { key: string; label: string; court: string; sub: string }[] = [
  { key: 'clair', label: traduire('Clair'), court: traduire('Clair'), sub: traduire('Le papier de riz, de jour comme de nuit') },
  { key: 'sombre', label: traduire('Sombre'), court: traduire('Sombre'), sub: traduire('L’encre de nuit, plus douce le soir') },
  { key: 'auto', label: traduire('Automatique'), court: traduire('Auto'), sub: traduire('Suit le réglage clair ou sombre de ton téléphone') },
];

export default function Reglages() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const illus = useIllustrations();
  const { espace, update } = useEspace();
  const { profile, armure } = useIdentite();
  const { showPopup, PopupComponent } = useCustomPopup();
  const { isPremium, hasActiveSubscription, simulateFreeUser } = usePremium();
  const { status, reload: reloadStatus } = useEspaceStatus();
  const { mode } = useModeTheme();
  const courbes = usePrefsCourbes();

  const [backingUp, setBackingUp] = useState(false);
  // 13 décembre 2026 : le bouton dit l'état réel avant l'appui (Sauvegarder, Me connecter, Activer, Choisir le dossier)
  const { etat: boutonRapide, relire: relireBouton } = useBoutonRapide();
  const [objectifOpen, setObjectifOpen] = useState(false);
  const [langueOpen, setLangueOpen] = useState(false);
  // /settings?objectif=1 : ouvert depuis « Choisir un objectif » (accueil, seances, Dojo)
  const params = useLocalSearchParams<{ objectif?: string }>();
  useEffect(() => {
    if (params.objectif === '1') setObjectifOpen(true);
  }, [params.objectif]);
  const [whatsNew, setWhatsNew] = useState(false);
  // 1er novembre 2026 : revoir « Quoi de neuf dans YOROI 3.0.2 »
  const [quoiDeNeuf, setQuoiDeNeuf] = useState(false);

  const { isCreator: creatorUnlocked } = useCreatorMode();
  const [codeVisible, setCodeVisible] = useState(false);
  const [demoActive, setDemoActive] = useState(false);
  // 16 octobre : la page de bilan apres chaque mesure et chaque seance (active par defaut)
  const [bilanAuto, setBilanAuto] = useState(true);
  // 27 octobre 2026 : couper tous les sons de l'app (badges, rangs, records, chronos), les vibrations restent
  const [sonsOn, setSonsOn] = useState(true);
  // 6 décembre 2026 : couper toutes les vibrations d'un coup (lib/v2/vibrations.ts)
  const [vibrationsOn, setVibrationsOn] = useState(true);
  // 28 octobre 2026 : coach vocal de la seance en direct (lib/v2/coachVocal), chaque appui passe au niveau suivant
  const [coachVocal, setCoachVocal] = useNiveauCoach();
  useEffect(() => {
    lireBilanAuto().then(setBilanAuto).catch(() => {});
    lireSonsActifs().then(setSonsOn).catch(() => {});
    chargerVibrations().then(setVibrationsOn).catch(() => {});
  }, []);

  const loadValues = useCallback(async () => {
    isDemoDataActive().then(setDemoActive).catch(() => {});
  }, []);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('SHOW_WHATS_NEW', () => setWhatsNew(true));
    return () => sub.remove();
  }, []);

  // Une photo ajoutee dans le profil passe le rond sur "Ta photo" tout de suite
  useEffect(() => {
    syncIdentite(profile?.profile_photo ?? null).catch(() => {});
  }, [profile?.profile_photo]);

  // Au retour d'une sous-page ou du studio : on relit l'etat
  const [nbEcartes, setNbEcartes] = useState(0);
  useFocusEffect(
    useCallback(() => {
      chargerEcartes().then((l) => setNbEcartes(l.length), () => {});
      loadValues();
      reloadStatus();
      // 31 octobre 2026 : y a t il un appareil appaire ? lu dans le coffre, sans demarrer la synchro
      if (isPeerSyncAvailable()) aDesAppareilsAppaires().then(setSynchroAppaire, () => setSynchroAppaire(null));
    }, [loadValues, reloadStatus]),
  );

  // Synchro entre tes appareils : « Relié » si un appareil est connecte en ce moment (statut deja en memoire,
  // la synchro n'est jamais demarree d'ici), « Non appairé » si aucun appareil appaire, sinon rien
  const [synchroAppaire, setSynchroAppaire] = useState<boolean | null>(null);
  const [synchroRelie, setSynchroRelie] = useState(false);
  useEffect(() => {
    if (!isPeerSyncAvailable()) return;
    return onSyncStatusChange((s) => {
      setSynchroRelie(s.connectedPeers.length > 0);
    });
  }, []);

  // 13 décembre 2026 : quand la sauvegarde n'aboutit pas, la vraie cause (iPhone plein, dossier perdu, compte
  // déconnecté...) et, si utile, un bouton pour réparer, au lieu de « n'a pas abouti. Réessaie. »
  const optsEchec = { ios: Platform.OS === 'ios', nuage: nomDuCloud(Platform.OS) };
  const montrerEchec = (m: MessageEchec) => {
    const bouton = m.bouton;
    showPopup(
      m.titre,
      m.texte,
      bouton
        ? [
            { text: traduire('Plus tard'), style: 'cancel' },
            { text: bouton.libelle, style: 'primary', onPress: () => void agirSurEchec(bouton.action) },
          ]
        : undefined,
    );
  };
  const agirSurEchec = async (action: ActionEchec) => {
    if (action === 'compte') {
      router.push('/settings/sauvegarde-en-ligne' as any);
      return;
    }
    // rechoisir le dossier : le sélecteur s'ouvre, puis une copie part tout de suite
    const { activerCopieAuto } = await import('@/lib/v2/sauvegarde/copieAuto');
    const r = await activerCopieAuto();
    reloadStatus();
    if (r === 'ok') showPopup(traduire('C’est sauvegardé'), traduire('Le dossier est choisi et la copie est partie. Les prochaines se feront toutes seules.'));
    else if (r === 'echec') {
      const b = bilanDernierExport();
      const cause = b.cause ?? b.cloud ?? 'inconnue';
      signalerEchecSauvegarde('reglages_dossier', cause, b.detail ?? b.detailCloud);
      montrerEchec(messageEchec(cause, optsEchec));
    }
  };

  // Appui sur le bouton rapide : selon l'état, sauvegarder, se connecter (puis sauvegarder), activer ou rechoisir le dossier
  const actionRapide = async () => {
    if (boutonRapide.action === 'activer') { router.push('/settings/sauvegardes' as any); return; }
    if (boutonRapide.action === 'choisir_dossier') { await agirSurEchec('rechoisir_dossier'); relireBouton(); return; }
    if (boutonRapide.action === 'connecter') {
      if (backingUp) return;
      setBackingUp(true);
      let ok = false;
      try {
        const { seConnecter } = await import('@/lib/v2/social/connexion');
        const r = await seConnecter('sauvegarde');
        ok = r.ok;
        if (!r.ok) {
          if (r.raison === 'indisponible') router.push('/settings/sauvegarde-en-ligne' as any);
          else if (r.raison !== 'annule') showPopup(traduire('Connexion impossible'), traduire('La connexion n’a pas abouti. Réessaie.'));
        }
      } catch (e) {
        showPopup(traduire('Connexion impossible'), traduire('La connexion n’a pas abouti. Réessaie.'));
      } finally {
        setBackingUp(false);
        relireBouton();
      }
      // connecté : la sauvegarde part toute seule
      if (ok) await backupNow();
      return;
    }
    await backupNow();
  };

  const backupNow = async () => {
    if (backingUp) return;
    setBackingUp(true);
    try {
      // 6 décembre 2026 (Houari : « la sauvegarde doit être simple ») : plus de fenêtre de partage ici.
      // Avec ton compte : la sauvegarde part dans ton compte. Sans compte : une copie sur le téléphone (et dans ton
      // dossier cloud s'il est choisi), puis on te propose le compte. Exporter un fichier reste dans Données et sauvegardes.
      const { lireInterrupteurSauvegarde } = await import('@/lib/v2/social/supabase');
      let compteDeconnecte = false;
      if (await lireInterrupteurSauvegarde()) {
        const { sauvegarderMaintenant } = await import('@/lib/v2/sauvegarde/enLigne');
        const r = await sauvegarderMaintenant('bouton');
        if (r.ok) {
          notificationAsync(NotificationFeedbackType.Success).catch(() => {});
          showPopup(traduire('C’est sauvegardé'), traduire('Tout est dans ton compte. La prochaine se fera toute seule.'));
          return;
        }
        if (r.erreur === 'annule') return;
        const cause = causeDepuisCodeEnLigne(r.erreur);
        signalerEchecSauvegarde('reglages_compte', cause, r.erreur);
        if (cause !== 'non_connecte') {
          montrerEchec(messageEchec(cause, optsEchec));
          return;
        }
        // 13 décembre 2026 : compte déconnecté (bouton Se déconnecter du 8 décembre, session expirée) alors que la
        // sauvegarde en ligne reste allumée. Avant : « n'a pas abouti » à chaque fois. Maintenant la copie sur le
        // téléphone (et dans ton cloud) se fait quand même, puis on propose de te reconnecter.
        compteDeconnecte = true;
      }
      const ok = await exportDataToJSON({ silent: true });
      const b = bilanDernierExport();
      if (!ok) {
        const cause = b.cause ?? 'inconnue';
        signalerEchecSauvegarde('reglages_telephone', cause, b.detail);
        montrerEchec(messageEchec(cause, optsEchec));
        return;
      }
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
      if (b.cloud) signalerEchecSauvegarde('reglages_cloud', b.cloud, b.detailCloud);
      const cloudRate = b.cloud ? messageCopieCloudRatee(b.cloud, optsEchec) : null;
      if (cloudRate) montrerEchec(cloudRate);
      else if (compteDeconnecte) {
        showPopup(traduire('Sauvegardé sur ton téléphone'), traduire('Ta connexion au compte a expiré : la sauvegarde en ligne n’est pas partie. Reconnecte toi pour qu’elle reparte toute seule.'), [
          { text: traduire('Plus tard'), style: 'cancel' },
          { text: traduire('Me reconnecter'), style: 'primary', onPress: () => router.push('/settings/sauvegarde-en-ligne' as any) },
        ]);
      } else {
        showPopup(traduire('Sauvegardé sur ton téléphone'), traduire('Pour ne jamais rien perdre, même en changeant de téléphone, connecte ton compte : la sauvegarde se fera toute seule.'), [
          { text: traduire('Plus tard'), style: 'cancel' },
          { text: traduire('Connecter mon compte'), style: 'primary', onPress: () => router.push('/settings/sauvegarde-en-ligne' as any) },
        ]);
      }
    } catch (e) {
      const cause = classerErreur(e);
      signalerEchecSauvegarde('reglages', cause, resumeTechnique(e));
      montrerEchec(messageEchec(cause, optsEchec));
    } finally {
      setBackingUp(false);
      reloadStatus();
      relireBouton();
    }
  };

  // Sous la version : le build natif et la mise à jour en direct en cours (expo-updates, 3.0.6)
  const ligneBuild = useMemo(() => {
    return ligneBuildMiseAJour(infosMiseAJour(), traduire, LOCALE);
  }, []);

  // ============================================
  // STUDIO YOROI : appui long sur la version, puis le jeton signe
  // ============================================

  const onVersionLongPress = () => {
    impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
    if (creatorUnlocked) router.push('/creator-mode' as any);
    else setCodeVisible(true);
  };

  const onCreatorUnlocked = () => {
    // navigation directe : le Studio s'ouvre sous la feuille, qui se ferme par-dessus
    router.push('/creator-mode' as any);
    setCodeVisible(false);
  };

  const manageSub = () =>
    safeOpenURL(Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions');
  const rate = () => safeOpenURL(Platform.OS === 'android' ? PLAY_STORE_URL : APP_STORE_URL);

  // ============================================
  // VALEURS AFFICHEES
  // ============================================

  const go = (href: string) => router.push(href as any);
  const niveauSuivi = useNiveauSuivi();
  const premierJourSemaine = usePremierJour();
  // 7 décembre 2026 : les unités, même réglage et même stockage que dans ton Profil (components/yoroi/v2/espace/reglages/prefs.ts)
  const { weightUnit, measurementUnit, setWeightUnit, setMeasurementUnit } = useUnits();
  const [unitePref, setUnitePref] = useState<'poids' | 'mesures' | null>(null);
  // 30 octobre 2026 : en grand ecran (Mac, iPad en grande fenetre), la page centree, sans barre laterale ici
  const page = usePageLarge(false);
  const rankIndex = armure?.rank.index ?? 0;
  const genre: 'h' | 'f' = espace.personnage === 'guerrier_f' ? 'f' : espace.personnage === 'guerrier_h' ? 'h' : profile?.avatar_gender === 'femme' ? 'f' : 'h';
  // avec la scene qui change, la ligne montre ton choix a toi
  // 27 octobre 2026 : l'image est TA scene telle que sur l'accueil (avant : le Dojo pour les scenes recentes), relue
  // au retour sur l'ecran, avec ton personnage
  const vu = useEspaceAuRetour(espace);
  const scene = { nom: nomDeTaScene(vu.sceneFixe ?? vu.scene), image: imageDeTaScene(vu.scene) };
  const nbSports = espace.sportsFavoris.length;
  const obj = objectifVise(espace);
  const modeMeta = MODES.find((m) => m.key === mode) ?? MODES[0];

  // Sauvegarde
  const age = backupAgeDays(status.lastBackup);
  const backupLate = status.lastBackup !== undefined && (age === null || age >= 14);
  // Derniere copie rangee hors du telephone (il n'y a pas de compte : sans copie, un telephone perdu emporte tout)
  const backupSub = status.lastBackup === undefined ? traduire('Une copie de tes données') : status.lastBackup ? traduire("Dans ton cloud : {0}", backupWhen(status.lastBackup)) : traduire('Aucune copie dans ton cloud');

  // Sante

  // Abonnement
  const subValue = simulateFreeUser ? traduire('Gratuit (simulé)') : isPremium ? (creatorUnlocked && !hasActiveSubscription ? traduire('Premium, Studio') : traduire('Premium')) : traduire('Gratuit');

  // Rappels
  const rem = status.reminders;
  const remValue = rem === null ? undefined : rem.length ? traduirePluriel(rem.length, rem.length > 1, '{0} actif', '{0} actifs', rem.length) : traduire('Aucun');

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <LargeurPage actif={page.grand} largeur={page.largeur}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: page.grand ? page.marge : 22, paddingBottom: insets.bottom + 40, gap: 10 }} showsVerticalScrollIndicator={false}>
        <EspaceHeader title={traduire("Réglages")} />

        {/* 7 décembre 2026 (Houari : « réorganise tous les réglages, bien intuitif, bien lisible ») : ton profil et ton
            style en haut, puis cinq groupes courts, rangés par ce que tu viens faire. Rien n'a été retiré. */}
        <View style={{ marginTop: 4 }}>
          <ProfileHeader profile={profile} espace={espace} rankIndex={rankIndex} onPress={() => go('/profile')} onEditPhoto={() => go(ROUTES_PERSONNALISER.photo)} />
        </View>

        <EntreePersonnaliser
          scene={scene.image}
          personnage={aUnPersonnage(vu.personnage) ? personnageImage(vu.personnage, rankIndex, genre) : undefined}
          style={courbes.style}
          resume={resumePersonnaliser({ theme: modeMeta.court, scene: vu.sceneRotation ? traduire('scène qui change') : scene.nom, personnage: personnageNom(vu.personnage), styleCourbe: courbes.style })}
          onPress={() => go(ROUTES_PERSONNALISER.personnaliser)}
        />

        {/* 7 décembre 2026 (Houari, d'après Hevy) : ton compte en premier (profil, compte social, abonnement,
            notifications), puis tes préférences, la confidentialité, tes données, et l'aide à part. Rien n'est retiré. */}
        <Groupe title={traduire("Compte")} />
        <Card>
          <ValueRow first tint={TUILE.indigo} icon="user" sticker="corps" label={traduire("Ton profil")} sub={traduire("Tes infos et tes préférences")} onPress={() => go('/profile')} />
          <ValueRow tint={TUILE.bleu} icon="share" sticker="trois_apps" label={traduire("Compte social")} sub={traduire("Ton pseudo, tes amis, tes classements")} onPress={() => go('/classements')} />
          <ValueRow tint={TUILE.or} icon="crown" sticker="abonnement" label={traduire("Abonnement")} value={subValue} valueColor={isPremium && !simulateFreeUser ? c.goldDeep : undefined} onPress={isPremium && hasActiveSubscription ? manageSub : () => ouvrirPaywall('reglages')} />
          <ValueRow tint={TUILE.or} icon="bell" sticker="rappels" label={traduire("Notifications")} sub={traduire("Ta pesée, tes séances, l’eau, ton rapport mensuel")} value={remValue} onPress={() => go('/notifications')} />
          {/* 8 décembre 2026 (Houari : « on ne peut pas se déconnecter facilement ») : visible seulement quand tu es connecté */}
          <LigneSeDeconnecter />
        </Card>

        <Groupe title={traduire("Au quotidien")} />
        <Card>
          <ValueRow first tint={TUILE.mousse} icon="target" sticker="objectif_semaine" label={traduire("Objectif de la semaine")} sub={espace.joursSemaine?.length ? joursTexte(espace.joursSemaine).replace(/^./, (x) => x.toUpperCase()) : undefined} value={obj ? traduirePluriel(obj, obj > 1, "{0} séance", "{0} séances", obj) : traduire('À choisir')} valueColor={obj ? undefined : c.accent} onPress={() => setObjectifOpen(true)} />
          <ValueRow tint={TUILE.indigo} icon="dumbbell" sticker="mes_sports" label={traduire("Mes sports")} value={nbSports ? traduirePluriel(nbSports, nbSports > 1, "{0} sport", "{0} sports", nbSports) : traduire('À choisir')} valueColor={nbSports ? undefined : c.accent} onPress={() => go('/espace/sports')} />
          <ValueRow tint={TUILE.bleu} icon="calendar" sticker="calendrier" label={traduire("Calendrier et clubs")} onPress={() => go('/planning?tab=mois')} />
        </Card>

        <Groupe title={traduire("Ton entraînement")} />
        <Card>
          <ValueRow first tint={TUILE.mousse} icon="target" sticker="objectifs" label={traduire('Ce que tu suis')} sub={traduire('Essentiel, Sportif ou Athlète')} value={libelleNiveau(niveauSuivi.niveau)} onPress={() => go('/niveau-suivi')} />
          <ValueRow tint={TUILE.indigo} icon="dumbbell" sticker="coach" label={traduire("Coach vocal")} sub={remarqueCoach() ?? detailNiveauCoach(coachVocal)} value={libelleNiveauCoach(coachVocal)} valueColor={coachVocal !== 'off' ? c.successText : undefined} onPress={() => setCoachVocal(niveauSuivant(coachVocal))} />
          {/* 7 décembre 2026 (Houari, d'après Hevy) : minuteur, sonnerie, écran allumé, coach, sons et ta barre (app/settings/seance.tsx) */}
          <ValueRow tint={TUILE.or} icon="dumbbell" sticker="sablier" label={traduire('Séances')} sub={traduire('Minuteur, sons, écran allumé, ta barre et tes disques')} onPress={() => go('/settings/seance')} />
          <ValueRow tint={TUILE.ardoise} icon="dumbbell" sticker="refresh" label={traduire('Exercices écartés')} value={nbEcartes ? String(nbEcartes) : traduire('Aucun')} onPress={() => go('/settings/exercices-ecartes')} />
          <ValueRow tint={TUILE.bleu} icon="pulse" sticker="bilan" label={traduire("Bilan après chaque mesure")} sub={traduire("Pesée, composition, mensurations et séances")} value={bilanAuto ? traduire('Activé') : traduire('Coupé')} valueColor={bilanAuto ? c.successText : undefined} onPress={() => { const n = !bilanAuto; setBilanAuto(n); ecrireBilanAuto(n).catch(() => {}); }} />
        </Card>

        <Groupe title={traduire("L’app")} />
        <Card>
          <ValueRow first tint={TUILE.bleu} icon="globe" sticker="langue" label={traduire('Langue')} value={langueEnCours()} onPress={() => setLangueOpen(true)} />
          {/* 7 décembre 2026 (Hevy) : les unités au premier niveau, le même réglage que dans ton Profil (prefs.ts, useUnits) */}
          <ValueRow tint={TUILE.mousse} icon="dumbbell" sticker="poids" label={traduire("Unité des charges")} value={weightUnit === 'kg' ? 'kg' : traduire('livres')} onPress={() => setUnitePref('poids')} />
          <ValueRow tint={TUILE.mousse} icon="ruler" sticker="metre_ruban" label={traduire("Mensurations")} value={measurementUnit === 'cm' ? 'cm' : traduire('pouces')} onPress={() => setUnitePref('mesures')} />
          {/* 7 décembre 2026 (Hevy) : lundi ou dimanche, pour les calendriers et « ta semaine » (lib/v2/semaine/premierJour.ts) */}
          <ValueRow tint={TUILE.bleu} icon="calendar" sticker="calendrier" label={traduire('Premier jour de la semaine')} sub={traduire('Calendriers et ta semaine')} value={premierJourSemaine === 'dimanche' ? traduire('Dimanche') : traduire('Lundi')} onPress={() => { void enregistrerPremierJour(premierJourSemaine === 'dimanche' ? 'lundi' : 'dimanche'); }} />
          <ValueRow tint={TUILE.or} icon="bell" sticker="gong" label={traduire("Sons de l’app")} sub={traduire("Badges, rangs, records et chronos")} value={sonsOn ? traduire('Activés') : traduire('Coupés')} valueColor={sonsOn ? c.successText : undefined} onPress={() => { const n = !sonsOn; setSonsOn(n); ecrireSonsActifs(n).catch(() => {}); }} />
          <ValueRow tint={TUILE.or} icon="bell" sticker="telephone" label={traduire('Vibrations')} sub={traduire('Le petit retour dans la main à chaque appui')} value={vibrationsOn ? traduire('Activées') : traduire('Coupées')} valueColor={vibrationsOn ? c.successText : undefined} onPress={() => { const n = !vibrationsOn; setVibrationsOn(n); changerVibrations(n).catch(() => {}); }} />
        </Card>

        {/* 7 décembre 2026 (Hevy) : la confidentialité au premier niveau (avant : seulement dans Mes données) */}
        <Groupe title={traduire("Confidentialité")} />
        <Card>
          <ValueRow first tint={TUILE.ardoise} icon="shield" sticker="conditions" label={traduire("Confidentialité")} sub={traduire("Statistiques d’usage et plantages, tes données")} onPress={() => go('/settings/confidentialite')} />
        </Card>

        <Groupe title={traduire("Tes données")} />
        <Card>
          {/* 12 décembre 2026 (Hevy 3.5.0) : Santé, montre, balance, imports, cloud, appareils, Amis et INRO réunis sur une page */}
          <ValueRow first tint={TUILE.bleu} icon="sync" sticker="sante_appareils" label={traduire('Apps et appareils connectés')} sub={Platform.OS === 'android' ? traduire('Health Connect, balance, imports, cloud, Amis') : traduire('Apple Santé, montre, balance, imports, iCloud, Amis')} onPress={() => go('/settings/integrations')} />
          <ValueRow tint={TUILE.ardoise} icon="save" sticker="donnees" label={traduire("Données et sauvegardes")} sub={boutonRapide.sousTitre ?? backupSub} valueColor={boutonRapide.sousTitre ? c.goldDeep : backupLate ? c.accent : undefined} onPress={() => go('/settings/sauvegardes')} action={<MiniAction label={boutonRapide.libelle} onPress={actionRapide} busy={backingUp} />} />
          <ValueRow tint={TUILE.ardoise} icon="info" sticker="info" label={traduire('Mes infos')} sub={traduire('Ton identifiant et ta version, à copier')} onPress={() => go('/settings/mes-infos')} />
        </Card>

        <Groupe title={traduire("Aide")} />
        <Card>
          <ValueRow first tint={TUILE.bleu} icon="info" sticker="aide" label={traduire("Aide et questions")} onPress={() => go('/settings/aide')} />
          {/* l'adresse Instagram de YOROI, déjà utilisée dans l'app (app/partners.tsx, app/health-professionals.tsx) */}
          <ValueRow tint={TUILE.indigo} icon="share" sticker="trois_apps" label={traduire("YOROI sur Instagram")} sub={traduire("Les nouveautés et un message direct")} onPress={() => safeOpenURL('https://www.instagram.com/yoroiapp')} />
          <ValueRow tint={TUILE.or} icon="spark" sticker="etincelles" label={traduire(TEXTES_QUOI_DE_NEUF.reglage)} sub={traduire(TEXTES_QUOI_DE_NEUF.reglageSous, VERSION_NOUVEAUTES)} onPress={() => setQuoiDeNeuf(true)} />
          <ValueRow tint={TUILE.indigo} icon="spark" sticker="presentation" label={traduire("Revoir la présentation")} sub={traduire("Personnage, Santé, scène et visite guidée")} onPress={() => go('/nouveautes?revoir=1')} />
          <ValueRow tint={TUILE.or} icon="star" sticker="noter" label={traduire("Noter l’app")} onPress={rate} />
          <ValueRow tint={TUILE.ardoise} icon="doc" sticker="conditions" label={traduire("Conditions et confidentialité")} onPress={() => go('/settings/legal')} />
        </Card>

        {/* ============ STUDIO : visible seulement quand le mode createur est actif ============ */}
        {creatorUnlocked ? (
          <Pressable
            onPress={() => { impactAsync(ImpactFeedbackStyle.Light).catch(() => {}); go('/creator-mode'); }}
            accessibilityRole="button"
            accessibilityLabel={traduire("Ouvrir le Studio YOROI")}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginTop: 10, borderRadius: 22, backgroundColor: c.carteDouce, overflow: 'hidden', transform: [{ scale: pressed ? 0.99 : 1 }] })}
          >
            {/* 27 octobre 2026 soir : le sticker a gauche, plus de torii fantome qui deborde */}
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Image source={illus.img('cle')} style={{ width: 44, height: 44 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Ink size={17} weight="black" color={c.ink}>{traduire("Studio YOROI")}</Ink>
              <Ink size={12} weight="bold" color={c.textSecondary} numberOfLines={2}>
                {demoActive ? traduire('Profil démo chargé, tes vraies données sont de côté') : traduire('Profils démo, captures, outils de test')}
              </Ink>
            </View>
            <Icon name="chevron" size={16} color={c.textSecondary} stroke={2.4} />
          </Pressable>
        ) : null}

        <Pressable
          onLongPress={onVersionLongPress}
          delayLongPress={1500}
          accessibilityLabel={traduire('Version {0}', APP_VERSION)}
          style={{ alignItems: 'center', paddingVertical: 14, gap: 4 }}
        >
          <Embleme size={34} color={c.textMuted} ring={c.border} />
          <Ink size={13} weight="bold" color={c.textMuted}>{APP_VERSION ? traduire('Version {0}', APP_VERSION) : 'YOROI'}</Ink>
          {ligneBuild ? <Ink size={12} color={c.textMuted}>{ligneBuild}</Ink> : null}
          <Ink size={12} color={c.textMuted}>{traduire("Fait à Marseille, 100 % hors ligne")}</Ink>
        </Pressable>
      </ScrollView>
      </LargeurPage>

      {/* le nombre de seances et, si tu veux, tes jours */}
      <FeuilleLangue visible={langueOpen} onClose={() => setLangueOpen(false)} />
      <ObjectifSheet visible={objectifOpen} onClose={() => setObjectifOpen(false)} espace={espace} onSave={(p) => { update(p).catch(() => {}); }} />

      <ChoiceSheet
        visible={unitePref === 'poids'}
        onClose={() => setUnitePref(null)}
        title={traduire("Unité des charges")}
        options={[{ key: 'kg', label: traduire('Kilos'), sub: traduire('Exemple : 100 kg au squat') }, { key: 'lbs', label: traduire('Livres'), sub: traduire('Exemple : 220 lb au squat. Ton poids de corps reste en kilos') }]}
        value={weightUnit}
        onChange={(v) => setWeightUnit(v as 'kg' | 'lbs')}
      />
      <ChoiceSheet
        visible={unitePref === 'mesures'}
        onClose={() => setUnitePref(null)}
        title={traduire("Mensurations")}
        options={[{ key: 'cm', label: traduire('Centimètres'), sub: traduire('Exemple : 84 cm') }, { key: 'in', label: traduire('Pouces'), sub: traduire('Exemple : 33 in') }]}
        value={measurementUnit}
        onChange={(v) => setMeasurementUnit(v as 'cm' | 'in')}
      />
      <WhatsNewSheet visible={whatsNew} onClose={() => setWhatsNew(false)} />
      <QuoiDeNeuf visible={quoiDeNeuf} onClose={() => setQuoiDeNeuf(false)} />
      <TokenSheet visible={codeVisible} onClose={() => setCodeVisible(false)} onUnlocked={onCreatorUnlocked} />
      <PopupComponent />
    </View>
  );
}
