/**
 * Fil social (étape 3, 5 décembre 2026) : publier.
 * Un texte court, ta dernière séance en résumé (facultatif) et une photo (facultative).
 * La photo est recompressée sur le téléphone avant l'envoi, ce qui retire sa position GPS.
 * Le résumé de séance ne contient aucune donnée de santé (ni fréquence cardiaque, ni calories, ni poids du corps).
 * 8 décembre 2026 (groupes, étape 5) : avec ?groupe=<id>, la publication part dans le fil du groupe (publierDansGroupe),
 * visible par ses membres seulement, jamais dans le fil principal ni dans INRO.
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KeyboardAvoidingView, PixelRatio, Platform, Pressable, ScrollView, Switch, View, useWindowDimensions } from 'react-native';
import { Globe, Lock } from 'lucide-react-native';
import { captureRef } from 'react-native-view-shot';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync, requestMediaLibraryPermissionsAsync } from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Champ, Message } from '@/components/yoroi/v2/classements/kit';
import { SocialPasPret, demanderRegles, usePretSocial } from '@/components/yoroi/v2/fil/commun';
import { getTrainings } from '@/lib/database';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { blocageDe } from '@/lib/v2/partage/ouPublier';
import { LONGUEUR_TEXTE, partagerDansInro, preparerPhoto, publier, publierDansGroupe, resumeDeSeance } from '@/lib/v2/social/fil';
import { erreurGroupe, estIdGroupe } from '@/lib/v2/social/groupesLogique';
import { messageGroupe } from '@/components/yoroi/v2/groupes/textesGroupes';
import { avecRecords } from '@/lib/v2/social/enTeteSeance';
import { EnTeteSeancePub } from '@/components/yoroi/v2/fil/EnTeteSeancePub';
import { lireProfilInro } from '@/lib/v2/social/photoProfil';
import type { ResumePublication } from '@/lib/v2/social/fil';
import { CarteClassiqueVue, cartesDisponibles, ORDRE_FONDS } from '@/components/yoroi/v2/partage/CartesClassiques';
import type { CarteClassique, FondClassique } from '@/components/yoroi/v2/partage/CartesClassiques';
import { chargerSeanceClassique } from '@/lib/v2/partage/seanceClassique';
import type { SeanceClassique } from '@/lib/v2/partage/seanceClassique';
import { useCardIdentity } from '@/lib/v2/partage/identity';
import { borneRatioEntier } from '@/lib/v2/social/filCache';

const CLE_BROUILLON = 'yoroi.fil.brouillon';

/** Le choix « Partager aussi dans INRO » revient la fois suivante */
const CLE_AUSSI_INRO = 'yoroi.fil.aussiInro';

export default function PublierScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const social = usePretSocial();
  const params = useLocalSearchParams<{ seance?: string; id?: string; carte?: string; fond?: string; cacher?: string; photo?: string; groupe?: string; nomGroupe?: string; image?: string; joindre?: string }>();
  // 8 décembre 2026 (groupes, étape 5) : publier dans un groupe
  const groupe = typeof params.groupe === 'string' && estIdGroupe(params.groupe) ? params.groupe : null;
  const nomGroupe = typeof params.nomGroupe === 'string' ? params.nomGroupe.slice(0, 40) : '';
  const cleBrouillon = groupe ? `${CLE_BROUILLON}.groupe.${groupe}` : CLE_BROUILLON;
  const [texte, setTexte] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  // proportions de la photo choisie (une carte en Story est haute) : l'aperçu la montre en entier
  const [ratioPhoto, setRatioPhoto] = useState(4 / 5);
  const [resume, setResume] = useState<ResumePublication | null>(null);
  const [joindre, setJoindre] = useState(params.seance === '1' || params.joindre === '1');
  const [occupe, setOccupe] = useState(false);
  // 7 décembre 2026 (Houari : « que je puisse partager une carte que je choisis, au lieu d'un truc léger ») :
  // les cartes de « Partager ma séance », la carte choisie part en image sur le fil (et dans INRO)
  const { width: largeurEcran } = useWindowDimensions();
  const ident = useCardIdentity();
  const [seanceCarte, setSeanceCarte] = useState<SeanceClassique | null>(null);
  const [carte, setCarte] = useState<CarteClassique | null>(null);
  const vueCarte = useRef<View>(null);
  const tailleCarte = Math.min(largeurEcran - 64, 420);
  // 7 décembre 2026 : depuis l'écran Partager, la carte arrive avec son fond, sa photo et « Cacher mes charges »
  const fondCarte: FondClassique = params.fond && (ORDRE_FONDS as string[]).includes(params.fond) && (params.fond !== 'photo' || params.photo) ? (params.fond as FondClassique) : 'nuit';
  const photoFond = fondCarte === 'photo' ? params.photo ?? null : null;
  const cacherCarte = params.cacher === '1';
  // 7 décembre 2026 (Houari : « je mets une photo, normalement elle va avec la carte ») : une photo choisie ici passe
  // derrière la carte, comme le fond « Ta photo » de l'écran Partager. Sans carte, la photo part seule.
  const fondVu: FondClassique = photo ? 'photo' : fondCarte;
  const photoVue = photo ?? photoFond;
  const cartes = seanceCarte ? cartesDisponibles(seanceCarte, cacherCarte) : [];
  // 11 décembre 2026 : le nom choisi dans « Nom sur tes cartes » (prénom, @pseudo ou rien), comme l'écran Partager
  const pseudoCarte = ident.nomCarte;
  const [erreur, setErreur] = useState<string | null>(null);
  // 6 décembre 2026 (compte commun) : partager aussi dans le fil d'INRO, seulement si tu as un profil INRO
  const [aInro, setAInro] = useState(false);
  const [aussiInro, setAussiInro] = useState(false);
  useEffect(() => {
    let vivant = true;
    void lireProfilInro().then((p) => vivant && setAInro(!!p));
    AsyncStorage.getItem(CLE_AUSSI_INRO).then((v) => vivant && setAussiInro(v === '1')).catch(() => {});
    return () => {
      vivant = false;
    };
  }, []);
  const changerAussiInro = (v: boolean) => {
    setAussiInro(v);
    AsyncStorage.setItem(CLE_AUSSI_INRO, v ? '1' : '0').catch(() => {});
  };

  // 6 décembre 2026 (audit « casse ton app ») : le texte est gardé en brouillon. Sans réseau, ou si tu quittes,
  // tu le retrouves en revenant ; il s'efface une fois publié.
  const brouillonLu = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(cleBrouillon)
      .then((t) => { if (t && !brouillonLu.current) setTexte(t); })
      .catch(() => undefined)
      .finally(() => { brouillonLu.current = true; });
  }, []);
  useEffect(() => {
    if (!brouillonLu.current) return;
    const t = setTimeout(() => { (texte.trim() ? AsyncStorage.setItem(cleBrouillon, texte) : AsyncStorage.removeItem(cleBrouillon)).catch(() => undefined); }, 400);
    return () => clearTimeout(t);
  }, [texte]);

  // la dernière séance des 7 derniers jours, pour la joindre en résumé
  useEffect(() => {
    getTrainings(7, 1)
      .then((t) => {
        setResume(t?.[0] ? resumeDeSeance(t[0] as Parameters<typeof resumeDeSeance>[0]) : null);
        const id = Number(params.id) > 0 ? Number(params.id) : Number((t?.[0] as { id?: number } | undefined)?.id);
        if (id > 0) {
          void chargerSeanceClassique(id).then((x) => {
            setSeanceCarte(x);
            // 8 décembre 2026 (passe premium) : les records battus pendant CETTE séance passent dans le résumé
            // (badge « Record » sur la publication). Seulement si c'est bien la séance jointe en résumé.
            const idResume = Number((t?.[0] as { id?: number } | undefined)?.id);
            if (x?.records.length && id === idResume) setResume((r) => (r ? avecRecords(r, x.records) : r));
            // depuis la fin de séance : la première carte est déjà choisie
            if (x && params.seance === '1') {
              const dispo = cartesDisponibles(x, cacherCarte);
              setCarte(dispo.find((k) => k === params.carte) ?? dispo[0] ?? null);
            }
          }).catch((e) => logger.warn('[fil] cartes', e));
        }
      })
      .catch((e) => logger.warn('[fil] dernière séance', e));
  }, []);

  // 8 décembre 2026 (Houari : « je ne peux pas la partager dans le fil d'actualité ») : depuis « Ta carte », la carte
  // arrive déjà en image (paramètre image) : elle devient la photo de la publication, recompressée comme les autres.
  const imageLue = useRef(false);
  useEffect(() => {
    if (imageLue.current || typeof params.image !== 'string' || !params.image) return;
    imageLue.current = true;
    preparerPhoto(params.image, 1080)
      .then((p) => setPhoto(p))
      .catch((e) => {
        logger.warn('[fil] carte reçue', e);
        setErreur(traduire('Cette photo ne s’ouvre pas. Essaie une autre.'));
      });
  }, []);

  const choisirPhoto = async (camera: boolean) => {
    try {
      const perm = camera ? await requestCameraPermissionsAsync() : await requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const r = camera
        ? await launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
        : await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, selectionLimit: 1 });
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      setPhoto(await preparerPhoto(a.uri, a.width));
    } catch (e) {
      logger.warn('[fil] photo', e);
      setErreur(traduire('Cette photo ne s’ouvre pas. Essaie une autre.'));
    }
  };

  const envoyer = async () => {
    if (!(await demanderRegles())) {
      // 14 décembre 2026 : plus de « non » muet
      setErreur(blocageDe('regles').message);
      return false;
    }
    setOccupe(true);
    setErreur(null);
    try {
      // la carte choisie devient l'image de la publication
      let image = photo;
      if (carte && vueCarte.current) {
        const brut = await captureRef(vueCarte.current, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
        image = await preparerPhoto(brut, Math.round(tailleCarte * PixelRatio.get()));
      }
      if (groupe) {
        // dans le groupe seulement : ni le fil principal, ni INRO
        await publierDansGroupe({ groupe, texte, resume: joindre ? resume : null, photoUri: image });
      } else {
        const idYoroi = await publier({ texte, resume: joindre ? resume : null, photoUri: image });
        // 8 décembre 2026 : la copie INRO est reliée, elle part quand la publication YOROI est effacée
        if (aInro && aussiInro) await partagerDansInro({ texte, resume: joindre ? resume : null, photoUri: image, postYoroi: idYoroi });
      }
      await AsyncStorage.removeItem(cleBrouillon).catch(() => undefined);
      // 7 décembre 2026 (Houari : « quand j'appuie sur Publier, pas la belle animation ») : on laisse le rond vert
      // « C'est publié » se dessiner avant de quitter l'écran
      setTimeout(() => router.back(), 1100);
      return true;
    } catch (e) {
      const code = codeErreur(e);
      const motGroupe = groupe ? erreurGroupe({ message: code }) : 'inconnu';
      // 14 décembre 2026 : « trop_frequent » disait « Ta semaine vient d'être envoyée » (le message des classements)
      setErreur(code === 'photo_trop_lourde' ? traduire('La photo est trop lourde. Essaie une autre.') : motGroupe !== 'inconnu' ? messageGroupe(motGroupe) : code === 'trop_frequent' || code === 'non_connecte' || code === 'profil_absent' ? blocageDe(code).message : messageErreur(code));
    } finally {
      setOccupe(false);
    }
  };

  const vide = !texte.trim() && !photo && !carte && !(joindre && resume);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <EnTete
          titre={groupe ? traduire('Publier dans le groupe') : traduire('Publier')}
          onRetour={() => {
            if (vide) return router.back();
            appAlert(traduire('Abandonner la publication ?'), undefined, [
              { text: traduire('Continuer'), style: 'cancel' },
              { text: traduire('Abandonner'), style: 'destructive', onPress: () => router.back() },
            ]);
          }}
          repli={groupe ? `/groupe/${groupe}` : '/fil'}
          zoneSure="insets"
          style={{ marginHorizontal: -16 }}
        />
        {social.etape === 'pas_pret' || social.etape === 'hors_ligne' ? (
          <SocialPasPret etat={social} pourPublier={!groupe} />
        ) : social.etape === 'pret' ? (
          <>
            <Carte>
              <Champ
                value={texte}
                onChangeText={(t) => setTexte(t.slice(0, LONGUEUR_TEXTE))}
                placeholder={traduire('Raconte ta séance')}
                multiline
                maxLength={LONGUEUR_TEXTE}
                autoCorrect
                style={{ minHeight: 120, fontSize: 16, fontWeight: '600', textAlign: 'left', paddingVertical: 14, textAlignVertical: 'top' }}
                accessibilityLabel={traduire('Texte de la publication')}
              />
              <Ink size={12} weight="bold" color={c.textMuted} style={{ textAlign: 'right' }}>
                {`${texte.length} / ${LONGUEUR_TEXTE}`}
              </Ink>
            </Carte>

            {resume && Object.keys(resume).length > 0 ? (
              <Carte style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Ink size={15.5} weight="black">
                      {traduire('Joindre ma dernière séance')}
                    </Ink>
                    <Ink size={12.5} weight="medium" color={c.textSecondary}>
                      {traduire('Sport, durée, exercices. Jamais tes données de santé.')}
                    </Ink>
                  </View>
                  <Switch value={joindre} onValueChange={setJoindre} accessibilityLabel={traduire('Joindre ma dernière séance')} />
                </View>
                {/* 8 décembre 2026 (passe premium) : l'aperçu exact de ce que tes amis verront (sport, chiffres, records) */}
                {joindre ? <EnTeteSeancePub resume={resume} /> : null}
              </Carte>
            ) : null}

            {seanceCarte && cartes.length ? (
              <Carte style={{ gap: 12 }}>
                <View>
                  <Ink size={15.5} weight="black">{traduire('Choisis ta carte')}</Ink>
                  <Ink size={12.5} weight="medium" color={c.textSecondary}>{traduire('La carte de ta dernière séance enregistrée part sur le fil, en grand.')}</Ink>
                  {/* 7 décembre 2026 : la séance d'où viennent les cartes, pour ne pas se tromper (une séance en cours n'y est pas encore) */}
                  <Ink size={12.5} weight="extraBold" color={c.accentText}>{traduire('Séance : {0}', seanceCarte.titre)}</Ink>
                </View>
                {carte ? (
                  <View ref={vueCarte} collapsable={false} style={{ alignSelf: 'center', borderRadius: 28, overflow: 'hidden' }}>
                    <CarteClassiqueVue s={seanceCarte} carte={carte} taille={tailleCarte} pseudo={pseudoCarte} fond={fondVu} photo={photoVue} cacher={cacherCarte} />
                  </View>
                ) : null}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 2 }}>
                  <Pressable
                    onPress={() => setCarte(null)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: !carte }}
                    style={{ width: 96, height: 96, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: !carte ? c.accent : c.border, backgroundColor: c.fillSoft }}
                  >
                    <Ink size={13} weight="extraBold" color={c.textSecondary}>{traduire('Sans carte')}</Ink>
                  </Pressable>
                  {cartes.map((k) => (
                    <Pressable
                      key={k}
                      onPress={() => setCarte(k)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: carte === k }}
                      accessibilityLabel={traduire('Choisir cette carte')}
                      style={{ borderRadius: 18, borderWidth: 2.5, borderColor: carte === k ? c.accent : 'transparent', overflow: 'hidden' }}
                    >
                      <View pointerEvents="none" style={{ width: 91, height: 91, overflow: 'hidden' }}>
                        <CarteClassiqueVue s={seanceCarte} carte={k} taille={91} pseudo={pseudoCarte} fond={fondVu} photo={photoVue} cacher={cacherCarte} />
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </Carte>
            ) : null}

            <Carte style={{ gap: 10 }}>
              {photo && carte ? (
                <View style={{ gap: 4, alignItems: 'center' }}>
                  <Ink size={14} weight="extraBold" color={c.ink}>{traduire('Ta photo est derrière ta carte')}</Ink>
                  <Ink size={12.5} color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Choisis « Sans carte » pour publier la photo seule.')}</Ink>
                  <BoutonTexte label={traduire('Retirer la photo')} danger onPress={() => setPhoto(null)} />
                </View>
              ) : photo ? (
                <View style={{ gap: 8 }}>
                  {/* 8 décembre 2026, soir : la photo (ou ta carte) en entier, à ses vraies proportions, jamais recadrée */}
                  <View style={{ borderRadius: 20, overflow: 'hidden', aspectRatio: ratioPhoto, backgroundColor: c.fillSoft }}>
                    <Image
                      source={{ uri: photo }}
                      style={{ flex: 1 }}
                      contentFit="contain"
                      accessibilityLabel={traduire('Ta photo')}
                      onLoad={(e) => {
                        const r = borneRatioEntier(e.source?.width ?? 0, e.source?.height ?? 0);
                        if (r && Math.abs(r - ratioPhoto) > 0.01) setRatioPhoto(r);
                      }}
                    />
                  </View>
                  <BoutonTexte label={traduire('Retirer la photo')} danger onPress={() => setPhoto(null)} />
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {[
                    { l: traduire('Galerie'), cam: false },
                    { l: traduire('Appareil photo'), cam: true },
                  ].map((b) => (
                    <Pressable
                      key={b.l}
                      onPress={() => void choisirPhoto(b.cam)}
                      accessibilityRole="button"
                      style={({ pressed }) => ({ flex: 1, minHeight: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : theme.isDark ? 'rgba(255,255,255,0.05)' : c.background })}
                    >
                      <Ink size={15} weight="extraBold" color={c.accentText}>
                        {b.l}
                      </Ink>
                    </Pressable>
                  ))}
                </View>
              )}
              <Ink size={12} weight="medium" color={c.textMuted} style={{ textAlign: 'center', lineHeight: 17 }}>
                {traduire('La position GPS de la photo est retirée avant l’envoi.')}
              </Ink>
            </Carte>

            {aInro && !groupe ? (
              <Carte style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Ink size={15.5} weight="black">{traduire('Partager aussi dans INRO')}</Ink>
                    <Ink size={12.5} weight="medium" color={c.textSecondary}>{traduire('Tes amis INRO la verront dans leur fil.')}</Ink>
                  </View>
                  <Switch value={aussiInro} onValueChange={changerAussiInro} accessibilityLabel={traduire('Partager aussi dans INRO')} />
                </View>
              </Carte>
            ) : null}

            <Message texte={erreur} erreur />
            <BoutonPrincipal label={traduire('Publier')} confirmer={traduire('C’est publié')} onPress={envoyer} loading={occupe} disabled={occupe || vide} />
            {/* 8 décembre 2026 (passe premium, confiance) : qui verra la publication, juste sous le bouton, discret et vrai */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: -2 }} accessible accessibilityRole="text">
              {social.moi.private_account === false && !groupe ? <Globe size={14} color={c.textSecondary} strokeWidth={2.4} /> : <Lock size={14} color={c.textSecondary} strokeWidth={2.4} />}
              <Ink size={13} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 19, flexShrink: 1 }}>
                {groupe
                  ? nomGroupe
                    ? traduire('Visible par les membres du groupe {0} seulement.', nomGroupe)
                    : traduire('Visible par les membres du groupe seulement.')
                  : social.moi.private_account === false
                  ? traduire('Compte public : visible par tous les membres YOROI.')
                  : traduire('Visible par tes amis et les abonnés que tu as acceptés seulement.')}
              </Ink>
            </View>
            <Ink size={12} weight="medium" color={c.textMuted} style={{ textAlign: 'center', lineHeight: 17 }}>
              {traduire('Jamais ton poids ni tes données santé.')}
            </Ink>
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
