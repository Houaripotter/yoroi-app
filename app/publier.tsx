/**
 * Fil social (étape 3, 5 décembre 2026) : publier.
 * Un texte court, ta dernière séance en résumé (facultatif) et une photo (facultative).
 * La photo est recompressée sur le téléphone avant l'envoi, ce qui retire sa position GPS.
 * Le résumé de séance ne contient aucune donnée de santé (ni fréquence cardiaque, ni calories, ni poids du corps).
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync, requestMediaLibraryPermissionsAsync } from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { Pastille, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Champ, Message } from '@/components/yoroi/v2/classements/kit';
import { SocialPasPret, demanderRegles, usePretSocial } from '@/components/yoroi/v2/fil/commun';
import { getTrainings } from '@/lib/database';
import { getSportName } from '@/lib/sports';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { LONGUEUR_TEXTE, partagerDansInro, preparerPhoto, publier, resumeDeSeance } from '@/lib/v2/social/fil';
import { lireProfilInro } from '@/lib/v2/social/photoProfil';
import type { ResumePublication } from '@/lib/v2/social/fil';

const CLE_BROUILLON = 'yoroi.fil.brouillon';

/** Le choix « Partager aussi dans INRO » revient la fois suivante */
const CLE_AUSSI_INRO = 'yoroi.fil.aussiInro';

export default function PublierScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const menthe = useTeinte('menthe');
  const social = usePretSocial();
  const params = useLocalSearchParams<{ seance?: string }>();
  const [texte, setTexte] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [resume, setResume] = useState<ResumePublication | null>(null);
  const [joindre, setJoindre] = useState(params.seance === '1');
  const [occupe, setOccupe] = useState(false);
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
    AsyncStorage.getItem(CLE_BROUILLON)
      .then((t) => { if (t && !brouillonLu.current) setTexte(t); })
      .catch(() => undefined)
      .finally(() => { brouillonLu.current = true; });
  }, []);
  useEffect(() => {
    if (!brouillonLu.current) return;
    const t = setTimeout(() => { (texte.trim() ? AsyncStorage.setItem(CLE_BROUILLON, texte) : AsyncStorage.removeItem(CLE_BROUILLON)).catch(() => undefined); }, 400);
    return () => clearTimeout(t);
  }, [texte]);

  // la dernière séance des 7 derniers jours, pour la joindre en résumé
  useEffect(() => {
    getTrainings(7, 1)
      .then((t) => setResume(t?.[0] ? resumeDeSeance(t[0] as Parameters<typeof resumeDeSeance>[0]) : null))
      .catch((e) => logger.warn('[fil] dernière séance', e));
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
    if (!(await demanderRegles())) return false;
    setOccupe(true);
    setErreur(null);
    try {
      await publier({ texte, resume: joindre ? resume : null, photoUri: photo });
      if (aInro && aussiInro) await partagerDansInro({ texte, resume: joindre ? resume : null, photoUri: photo });
      await AsyncStorage.removeItem(CLE_BROUILLON).catch(() => undefined);
      router.back();
      return true;
    } catch (e) {
      const code = codeErreur(e);
      setErreur(code === 'photo_trop_lourde' ? traduire('La photo est trop lourde. Essaie une autre.') : messageErreur(code));
    } finally {
      setOccupe(false);
    }
  };

  const vide = !texte.trim() && !photo && !(joindre && resume);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <EnTete
          titre={traduire('Publier')}
          onRetour={() => {
            if (vide) return router.back();
            appAlert(traduire('Abandonner la publication ?'), undefined, [
              { text: traduire('Continuer'), style: 'cancel' },
              { text: traduire('Abandonner'), style: 'destructive', onPress: () => router.back() },
            ]);
          }}
          repli="/fil"
          zoneSure="insets"
          style={{ marginHorizontal: -16 }}
        />
        {social.etape === 'pas_pret' || social.etape === 'hors_ligne' ? (
          <SocialPasPret etat={social} />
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
                {joindre ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {resume.sport ? <Pastille texte={getSportName(resume.sport)} fond={menthe.fond} couleur={menthe.texte} /> : null}
                    {resume.minutes ? <Pastille texte={traduire('{0} min', resume.minutes)} fond={menthe.fond} couleur={menthe.texte} /> : null}
                    {resume.exercices ? <Pastille texte={traduire('{0} exercices', resume.exercices)} fond={menthe.fond} couleur={menthe.texte} /> : null}
                    {resume.tonnage_kg ? <Pastille texte={traduire('{0} kg soulevés', resume.tonnage_kg.toLocaleString())} fond={menthe.fond} couleur={menthe.texte} /> : null}
                  </View>
                ) : null}
              </Carte>
            ) : null}

            <Carte style={{ gap: 10 }}>
              {photo ? (
                <View style={{ gap: 8 }}>
                  <View style={{ borderRadius: 20, overflow: 'hidden', aspectRatio: 4 / 5, backgroundColor: c.fillSoft }}>
                    <Image source={{ uri: photo }} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={traduire('Ta photo')} />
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

            {aInro ? (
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

            <Ink size={13} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 19 }}>
              {social.moi.private_account === false
                ? traduire('Ton compte est public : tous les membres YOROI pourront voir cette publication.')
                : traduire('Visible par tes amis et les abonnés que tu as acceptés.')}
            </Ink>
            <Message texte={erreur} erreur />
            <BoutonPrincipal label={traduire('Publier')} confirmer={traduire('C’est publié')} onPress={envoyer} loading={occupe} disabled={occupe || vide} />
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
