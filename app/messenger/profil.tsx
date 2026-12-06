/**
 * app/messenger/profil.tsx : mon profil, ma confidentialité, mon compte
 *
 * Pseudo décoré, message perso, image perso ; qui peut m'ajouter et me
 * wizzer ; sons ; exporter mes données ; supprimer mon compte (Apple 5.1.1(v)).
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@/components/IoniconsRTL';
import { AppState, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { dialogue } from '@/components/messenger/Dialogue';
import { AppText } from '@/components/AppText';
import { tOutsideReact } from '@/utils/i18n';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import * as ImagePicker from 'expo-image-picker';
import { envoyerPhotoProfil } from '@/lib/messenger/medias';
import { useUserProfile } from '@/context/UserProfileContext';
import { DECORS } from '@/lib/messenger/statuts';
import { IMAGES_PERSO_DESSINEES, NOMS_IMAGES_PERSO, TOUTES_IMAGES_PERSO } from '@/components/messenger/imagesPerso';
import { reglerSons, sonsActifs } from '@/lib/messenger/sons';
import { chargerReglagesAlertes, reglerAlerte, type Alerte } from '@/lib/messenger/reglagesAlertes';
import { accesMusique, demanderAccesMusique, ecouteAutoPossible, lireEcouteAuto, ouvrirReglagesMusique, reglerEcouteAuto } from '@/lib/messenger/ecouteAuto';
import type { Profil } from '@/lib/messenger/types';
import { ChoixScene, FondScene, estScene } from '@/components/messenger/Scenes';
import { COULEURS_FENETRE, reglerCouleurFenetre, useChoixCouleurFenetre } from '@/lib/messenger/couleurFenetre';
import { Avatar, Bouton, Carte, Champ, Ecran, Entete, M } from '@/components/messenger/ui';
import { vivants, R, P, H, HABILLAGES, choisirHabillage } from '@/components/messenger/habillage';
import { reglerGardeNuit, useModeGardeNuit } from '@/lib/messenger/gardeNuit';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

export default function MonProfil() {
  const m = useMessenger();
  const moi = m.moi as Profil;
  const choixCouleur = useChoixCouleurFenetre();
  const [pseudo, setPseudo] = useState(moi?.pseudo ?? '');
  const [perso, setPerso] = useState(moi?.message_perso ?? '');
  const [ecoute, setEcoute] = useState(moi?.ecoute ?? '');
  const [image, setImage] = useState(moi?.image_perso ?? 'stethoscope');
  const [ajout, setAjout] = useState(moi?.qui_peut_ajouter ?? 'tous');
  const [wizz, setWizz] = useState(moi?.qui_peut_wizzer ?? 'contacts');
  const [sons, setSons] = useState(true);
  const gardeNuit = useModeGardeNuit();
  const [alertes, setAlertes] = useState<Record<Alerte, boolean>>({ vibration: true, secousse: true, fenetres: true });
  const [charge, setCharge] = useState<string | null>(null);
  const [info, setInfo] = useState('');
  // 14 novembre 2026 (Houari) : une vraie photo de profil, ou celle déjà mise dans YOROI
  const photoInro = useUserProfile().profile?.photoUri;
  // 14 novembre 2026 (Houari) : les dernières photos importées restent là, prêtes à reprendre d'un appui
  const CLE_RECENTES = 'inro_messenger_photos_recentes';
  const [recentes, setRecentes] = useState<string[]>([]);
  useEffect(() => { void AsyncStorage.getItem(CLE_RECENTES).then((v) => { if (v) setRecentes(JSON.parse(v)); }).catch(() => undefined); }, []);
  const garderRecente = (url: string) => setRecentes((l) => {
    const n = [url, ...l.filter((x) => x !== url)].slice(0, 8);
    void AsyncStorage.setItem(CLE_RECENTES, JSON.stringify(n)).catch(() => undefined);
    return n;
  });
  /** Une image choisie s'applique tout de suite, sans bouton à valider */
  const appliquerImage = async (n: string) => {
    void Haptics.selectionAsync();
    setImage(n);
    m.setMoi({ ...moi, image_perso: n });
    try { await api.majProfil({ image_perso: n }); } catch (e) { setInfo(api.raisonErreur(e)); }
  };
  /** Les textes s'enregistrent tout seuls quand on quitte le champ */
  const enregistrerTextes = async () => {
    if (pseudo.trim().length < 2) return;
    if (pseudo.trim() === moi.pseudo && perso.trim() === (moi.message_perso ?? '') && ecoute.trim() === (moi.ecoute ?? '')) return;
    m.setMoi({ ...moi, pseudo: pseudo.trim(), message_perso: perso.trim(), ecoute: ecoute.trim() });
    try { await api.majProfil({ pseudo: pseudo.trim(), message_perso: perso.trim(), ecoute: ecoute.trim() }); } catch (e) { setInfo(api.raisonErreur(e)); }
  };
  const prendreAvecCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { setInfo('Autorise la caméra dans les réglages pour prendre ta photo.'); return; }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, exif: false, cameraType: ImagePicker.CameraType.front });
    if (r.canceled || !r.assets?.[0]) return;
    await prendrePhoto(r.assets[0].uri);
  };
  const prendrePhoto = async (uri?: string) => {
    setCharge('photo'); setInfo('');
    try {
      let source = uri;
      if (!source) {
        const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.8, exif: false });
        if (r.canceled || !r.assets?.[0]) return;
        source = r.assets[0].uri;
      }
      setInfo('Envoi de ta photo…');
      const url = await envoyerPhotoProfil(source, source.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
      setImage(url);
      garderRecente(url);
      m.setMoi({ ...moi, image_perso: url });
      await api.majProfil({ image_perso: url });
      setInfo('');
    } catch (e) { setInfo(api.raisonErreur(e)); } finally { setCharge(null); }
  };

  useEffect(() => { void sonsActifs().then(setSons); void chargerReglagesAlertes().then(setAlertes); }, []);
  const basculer = (a: Alerte, v: boolean) => { setAlertes((x) => ({ ...x, [a]: v })); void reglerAlerte(a, v); };

  // 14 novembre 2026 : « Afficher ce que j'écoute automatiquement », désactivé par défaut
  const [auto, setAuto] = useState(false);
  const [accesOk, setAccesOk] = useState(true);
  useEffect(() => {
    if (!ecouteAutoPossible) return;
    void lireEcouteAuto().then((v) => { setAuto(v); setAccesOk(accesMusique() === 'ok'); });
    // de retour des réglages d'Android : on relance si l'accès vient d'être donné
    const sub = AppState.addEventListener('change', (e) => {
      if (e !== 'active') return;
      const ok = accesMusique() === 'ok';
      setAccesOk(ok);
      void lireEcouteAuto().then((v) => { if (v && ok) void reglerEcouteAuto(true); });
    });
    return () => sub.remove();
  }, []);
  // la ligne remplie toute seule s'affiche aussi dans le champ
  useEffect(() => { if (auto) setEcoute(moi?.ecoute ?? ''); }, [auto, moi?.ecoute]);
  const expliquerAndroid = () => dialogue(
    tOutsideReact('Un accès à donner'),
    tOutsideReact('Pour voir ta musique, Android demande d’activer YOROI dans « Accès aux notifications ». Android te prévient alors qu’YOROI pourrait lire tes notifications : YOROI lit seulement le titre et l’artiste du morceau en cours, rien d’autre.'),
    [
      { text: tOutsideReact('Plus tard'), style: 'cancel' },
      { text: tOutsideReact('Ouvrir les réglages'), onPress: () => { ouvrirReglagesMusique(); } },
    ],
    'musical-notes-outline',
  );
  const basculerAuto = async (v: boolean) => {
    void Haptics.selectionAsync();
    if (!v) {
      setAuto(false);
      await reglerEcouteAuto(false);
      setEcoute('');
      m.setMoi({ ...moi, ecoute: '' });
      void api.majEcoute('').catch(() => undefined);
      return;
    }
    let acces = accesMusique();
    if (acces !== 'ok' && Platform.OS === 'ios') acces = await demanderAccesMusique();
    setAuto(true);
    setAccesOk(acces === 'ok');
    await reglerEcouteAuto(true);
    if (acces === 'ok') return;
    if (Platform.OS === 'android') expliquerAndroid();
    else dialogue(tOutsideReact('Accès refusé'), tOutsideReact('Autorise YOROI à accéder à Apple Music dans les réglages de ton iPhone.'), [
      { text: tOutsideReact('Annuler'), style: 'cancel' },
      { text: tOutsideReact('Ouvrir les réglages'), onPress: () => { ouvrirReglagesMusique(); } },
    ], 'musical-notes-outline');
  };
  if (!moi) return null;

  const exporter = async () => {
    setCharge('export');
    try { const d = await api.exporterMesDonnees(); await Share.share({ message: JSON.stringify(d, null, 2) }); } catch (e) { setInfo(api.raisonErreur(e)); } finally { setCharge(null); }
  };

  const supprimer = () => {
    dialogue(
      tOutsideReact('Supprimer ton compte ?'),
      tOutsideReact('Ton profil, tes contacts et tes messages seront effacés pour de bon. Le reste de YOROI ne bouge pas.'),
      [
        { text: tOutsideReact('Annuler'), style: 'cancel' },
        { text: tOutsideReact('Supprimer'), style: 'destructive', onPress: async () => { try { await api.supprimerMonCompte(); router.replace('/messenger'); } catch (e) { setInfo(api.raisonErreur(e)); } } },
      ],
    );
  };

  return (
    <Ecran>
      <Entete titre="Mon profil" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          {/* 15 novembre 2026 (Houari) : toucher sa photo permet de la changer */}
          <PressableDoux
            onPress={() => dialogue('Mon image', undefined, [
              { text: 'Prendre une photo', onPress: () => { void prendreAvecCamera(); } },
              { text: 'Choisir dans mes photos', onPress: () => { void prendrePhoto(); } },
              { text: 'Annuler', style: 'cancel' },
            ], 'image-outline')}
            style={({ pressed }) => [{ alignSelf: 'center', alignItems: 'center', gap: 4 }, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
            accessibilityLabel="Changer mon image"
          >
            <Avatar image={image} taille={96} statutId={moi.statut} />
            <AppText style={s.sousTitre}>{charge === 'photo' ? 'Envoi…' : 'Changer mon image'}</AppText>
          </PressableDoux>

          <Carte style={{ gap: 12 }}>
            <Champ label="Pseudo" value={pseudo} onChangeText={(t) => setPseudo(t.slice(0, 40))} onEndEditing={() => void enregistrerTextes()} />
            <View style={s.decors}>
              {DECORS.map((d) => (
                <PressableDoux key={d} onPress={() => { void Haptics.selectionAsync(); setPseudo((p) => `${p} ${d}`.slice(0, 40)); setTimeout(() => void enregistrerTextes(), 0); }} style={s.decor}>
                  <AppText noTranslate style={{ fontSize: 20, color: M.accent }}>{d}</AppText>
                </PressableDoux>
              ))}
            </View>
            <Champ label="Message perso" value={perso} onChangeText={(t) => setPerso(t.slice(0, 120))} placeholder="De garde ce week-end :soleil:" onEndEditing={() => void enregistrerTextes()} />
            <Champ label="J'écoute (le titre s'affiche avec un petit casque)" value={ecoute} onChangeText={(t) => setEcoute(t.slice(0, 80))} placeholder="Daft Punk : One More Time" onEndEditing={() => void enregistrerTextes()} />
            {ecouteAutoPossible ? (
              <View style={{ gap: 6 }}>
                <View style={s.ligne}>
                  <AppText style={[s.ligneTxt, { flex: 1, paddingRight: 10 }]}>Afficher ce que j'écoute automatiquement</AppText>
                  <Switch value={auto} onValueChange={(v) => void basculerAuto(v)} trackColor={{ true: M.accent }} />
                </View>
                <AppText style={s.aide}>{Platform.OS === 'ios' ? 'Avec l’appli Musique d’Apple. Pour Spotify et les autres applis, écris le titre toi-même.' : 'Avec ton appli de musique, Spotify compris.'} La ligne se vide quand la musique s'arrête.</AppText>
                {auto && !accesOk ? (
                  <PressableDoux onPress={() => (Platform.OS === 'android' ? expliquerAndroid() : ouvrirReglagesMusique())} hitSlop={6}>
                    <AppText style={s.lienAide}>Accès pas encore donné : ouvrir les réglages</AppText>
                  </PressableDoux>
                ) : null}
              </View>
            ) : null}
          </Carte>

          {/* 15 novembre 2026 : la scène, le bandeau derrière ta photo et ton pseudo */}
          <Carte style={{ gap: 10 }}>
            <AppText style={s.h}>Ma scène</AppText>
            <View style={{ height: 70, borderRadius: R(10), overflow: 'hidden', borderWidth: 1, borderColor: M.sep, justifyContent: 'center', paddingHorizontal: 12 }}>
              {estScene(moi.scene) ? <FondScene id={moi.scene} voile={0.2} /> : null}
              <AppText noTranslate style={[s.h, { fontSize: 17 }]} numberOfLines={1}>{moi.pseudo}</AppText>
            </View>
            <ChoixScene
              valeur={estScene(moi.scene) ? moi.scene : null}
              onChoix={(scene) => {
                m.setMoi({ ...moi, scene });
                api.majProfil({ scene }).catch((e) => setInfo(api.raisonErreur(e)));
              }}
            />
            {/* 15 novembre 2026 : « Colorer ma fenêtre » */}
            <AppText style={s.sousTitre}>Couleur de mes fenêtres</AppText>
            <View style={s.couleurs}>
              {([['normale', 'Normale'], ['scene', 'Assortie à ma scène']] as const).map(([v, l]) => (
                <PressableDoux key={v} onPress={() => reglerCouleurFenetre(v)} style={[s.choixCouleur, choixCouleur === v && s.choixCouleurOn]} accessibilityRole="button">
                  <AppText style={[s.choixCouleurTxt, choixCouleur === v && { color: '#FFFFFF' }]}>{l}</AppText>
                </PressableDoux>
              ))}
            </View>
            <View style={s.couleurs}>
              {COULEURS_FENETRE.map((c) => (
                <PressableDoux key={c} onPress={() => reglerCouleurFenetre(c)} style={[s.pastille, { backgroundColor: c }, choixCouleur === c && s.pastilleOn]} accessibilityRole="button" accessibilityLabel={`Couleur ${c}`} />
              ))}
            </View>
          </Carte>

          <Carte style={{ gap: 10 }}>
            <AppText style={s.h}>Image perso</AppText>
            <Bouton label="Choisir une photo" ton="clair" icone="image-outline" onPress={() => void prendrePhoto()} chargement={charge === 'photo'} />
            {photoInro ? <Bouton label="Reprendre ma photo de YOROI" ton="clair" icone="person-circle-outline" onPress={() => void prendrePhoto(photoInro)} disabled={charge === 'photo'} /> : null}
            {recentes.length ? (
              <>
                <AppText style={s.sousTitre}>Photos récentes</AppText>
                <View style={s.images}>
                  {recentes.map((u) => (
                    <PressableDoux key={u} onPress={() => void appliquerImage(u)} style={[s.imageCase, image === u && { borderColor: M.accent, backgroundColor: M.teinte }]} accessibilityLabel="Reprendre cette photo">
                      <Avatar image={u} taille={48} />
                    </PressableDoux>
                  ))}
                </View>
                <AppText style={s.sousTitre}>Images perso</AppText>
              </>
            ) : null}
            {/* 15 novembre 2026 : la liste d'époque, l'image et son nom, une par ligne */}
            <AppText style={s.sousTitre}>Choisis une image qui te représente dans tes conversations</AppText>
            <ScrollView style={s.listeImages} nestedScrollEnabled>
              {Object.keys(IMAGES_PERSO_DESSINEES).map((n) => (
                <PressableDoux key={n} onPress={() => void appliquerImage(n)} style={({ pressed }) => [s.ligneImage, image === n && s.ligneImageOn, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button" accessibilityLabel={NOMS_IMAGES_PERSO[n] ?? n}>
                  <Avatar image={n} taille={52} />
                  <AppText noTranslate style={[s.ligneImageTxt, image === n && { color: '#FFFFFF' }]}>{NOMS_IMAGES_PERSO[n] ?? n}</AppText>
                </PressableDoux>
              ))}
            </ScrollView>
            <AppText style={s.sousTitre}>Les dessins de YOROI</AppText>
            <View style={s.images}>
              {TOUTES_IMAGES_PERSO.filter((n) => !IMAGES_PERSO_DESSINEES[n]).map((n) => (
                <PressableDoux key={n} onPress={() => void appliquerImage(n)} style={[s.imageCase, image === n && { borderColor: M.accent, backgroundColor: M.teinte }]}>
                  <Avatar image={n} taille={48} />
                </PressableDoux>
              ))}
            </View>
          </Carte>

          <Carte style={{ gap: 10 }}>
            <View style={s.ligne}>
              <AppText style={s.ligneTxt}>Sons de la messagerie</AppText>
              <Switch value={sons} onValueChange={(v) => { setSons(v); void reglerSons(v); }} trackColor={{ true: M.accent }} />
            </View>
            {/* 15 novembre 2026 (Houari) : chacun choisit comment la messagerie le prévient */}
            <View style={s.ligne}>
              <AppText style={s.ligneTxt}>Vibration du téléphone</AppText>
              <Switch value={alertes.vibration} onValueChange={(v) => basculer('vibration', v)} trackColor={{ true: M.accent }} />
            </View>
            <View style={s.ligne}>
              <AppText style={s.ligneTxt}>L'écran tremble au wizz</AppText>
              <Switch value={alertes.secousse} onValueChange={(v) => basculer('secousse', v)} trackColor={{ true: M.accent }} />
            </View>
            <View style={s.ligne}>
              <AppText style={s.ligneTxt}>Petites fenêtres (connexions et messages)</AppText>
              <Switch value={alertes.fenetres} onValueChange={(v) => basculer('fenetres', v)} trackColor={{ true: M.accent }} />
            </View>
            {/* Les notifications quand YOROI est fermée se règlent dans le téléphone lui même */}
            <PressableDoux onPress={() => void Linking.openSettings()} style={s.ligne} accessibilityRole="button">
              <AppText style={[s.ligneTxt, { flex: 1 }]}>Notifications quand YOROI est fermée</AppText>
              <AppText style={[s.ligneTxt, { color: M.accent }]}>Régler</AppText>
            </PressableDoux>
            {/* 16 novembre 2026 (maquette v9) : le mode garde de nuit */}
            <AppText style={s.ligneTxt}>Mode garde de nuit (l'écran s'assombrit)</AppText>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {([['non', 'Non'], ['oui', 'Oui'], ['auto', 'De 21 h à 7 h']] as const).map(([v, l]) => (
                <PressableDoux key={v} onPress={() => { void Haptics.selectionAsync(); void reglerGardeNuit(v); }} style={[s.puce, gardeNuit === v && { backgroundColor: M.accent, borderColor: M.accent }]} accessibilityRole="button">
                  <AppText style={[s.puceTxt, gardeNuit === v && { color: '#FFFFFF' }]}>{l}</AppText>
                </PressableDoux>
              ))}
            </View>
            <Bouton label="Confidentialité" ton="clair" icone="lock-closed-outline" onPress={() => router.push('/messenger/confidentialite')} />
            <AppText style={s.ligneTxt}>Style de la messagerie</AppText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {HABILLAGES.map((h) => (
                <PressableDoux key={h.id} onPress={() => { void Haptics.selectionAsync(); choisirHabillage(h.id); }} style={[s.puce, H.id === h.id && { backgroundColor: M.accent, borderColor: M.accent }]}>
                  <AppText style={[s.puceTxt, H.id === h.id && { color: '#FFFFFF' }]}>{h.nom}</AppText>
                </PressableDoux>
              ))}
            </View>
            <AppText style={{ ...P(), fontSize: 14, color: M.pale }}>Mes émoticônes perso (photo ou dessin) : bientôt.</AppText>
          </Carte>

          {info ? <AppText style={s.info}>{info}</AppText> : null}
          <AppText style={s.auto}>Tout s'enregistre tout seul.</AppText>

          {/* 14 novembre 2026 (Houari) : une simple liste, comme un menu d'époque, au lieu de gros boutons */}
          <View style={s.liste}>
            <LigneCompte icone="document-text-outline" label="Règles de la messagerie" onPress={() => router.push('/messenger/cgu')} />
            <LigneCompte icone="download-outline" label="Exporter mes données" onPress={() => void exporter()} charge={charge === 'export'} />
            <LigneCompte icone="log-out-outline" label="Me déconnecter" onPress={async () => { await api.deconnexion(); router.replace('/messenger'); }} />
            <LigneCompte icone="trash-outline" label="Supprimer mon compte" onPress={supprimer} danger dernier />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Ecran>
  );
}

function LigneCompte({ icone, label, onPress, danger, charge, dernier }: { icone: string; label: string; onPress: () => void; danger?: boolean; charge?: boolean; dernier?: boolean }) {
  return (
    <PressableDoux onPress={onPress} style={({ pressed }) => [s.ligneCompte, !dernier && s.ligneCompteSep, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button">
      <Ionicons name={icone as never} size={19} color={danger ? M.danger : M.encre2} />
      <AppText style={[s.ligneCompteTxt, danger && { color: M.danger }]}>{label}</AppText>
      {charge ? null : <Ionicons name="chevron-forward" size={16} color={M.pale} />}
    </PressableDoux>
  );
}

function Choix({ titre, valeur, options, onChange }: { titre: string; valeur: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <AppText style={s.ligneTxt}>{titre}</AppText>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {options.map(([v, l]) => (
          <PressableDoux key={v} onPress={() => { void Haptics.selectionAsync(); onChange(v); }} style={[s.puce, valeur === v && { backgroundColor: M.accent, borderColor: M.accent }]}>
            <AppText style={[s.puceTxt, valeur === v && { color: '#FFFFFF' }]}>{l}</AppText>
          </PressableDoux>
        ))}
      </View>
    </View>
  );
}

const s = vivants(() => ({
  page: { padding: 16, gap: 14, paddingBottom: 48, ...COLONNE_LECTURE },
  h: { ...P(), fontSize: 18, fontWeight: '900', color: M.encre },
  decors: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  decor: { width: 40, height: 40, borderRadius: R(12), backgroundColor: M.doux, alignItems: 'center', justifyContent: 'center' },
  images: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  imageCase: { padding: 4, borderRadius: R(16), borderWidth: 2, borderColor: 'transparent' },
  // 15 novembre 2026 : la liste image + nom, sélection bleue comme à l'époque
  couleurs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choixCouleur: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: R(10), borderWidth: 1, borderColor: M.bord, backgroundColor: M.fond3 },
  choixCouleurOn: { backgroundColor: M.accent, borderColor: M.accent },
  choixCouleurTxt: { ...P(), fontSize: 14.5, fontWeight: '700', color: M.encre },
  pastille: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#FFFFFF' },
  pastilleOn: { borderColor: M.encre, transform: [{ scale: 1.12 }] },
  listeImages: { maxHeight: 330, borderWidth: 1, borderColor: M.sep, borderRadius: R(8), backgroundColor: '#FFFFFF' },
  ligneImage: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 5 },
  ligneImageOn: { backgroundColor: '#316AC5' },
  ligneImageTxt: { ...P(), fontSize: 16.5, color: M.encre },
  ligne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ligneTxt: { ...P(), fontSize: 16, fontWeight: '800', color: M.encre },
  puce: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: R(999), borderWidth: 1.5, borderColor: M.bord, backgroundColor: M.surface },
  puceTxt: { ...P(), fontSize: 14.5, fontWeight: '800', color: M.encre },
  info: { ...P(), textAlign: 'center', fontWeight: '800', color: M.accent, fontSize: 15 },
  sousTitre: { ...P(), fontSize: 13.5, fontWeight: '800', color: M.encre2, marginTop: 4 },
  auto: { ...P(), textAlign: 'center', fontSize: 13.5, color: M.pale },
  liste: { backgroundColor: M.surface, borderRadius: R(14), borderWidth: 1, borderColor: M.bord, overflow: 'hidden' },
  ligneCompte: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  ligneCompteSep: { borderBottomWidth: 1, borderBottomColor: M.sep },
  ligneCompteTxt: { ...P(), flex: 1, fontSize: 15.5, color: M.encre },
  aide: { ...P(), fontSize: 14, color: M.encre2, lineHeight: 19 },
  lienAide: { ...P(), fontSize: 14.5, color: M.lien, textDecorationLine: 'underline' },
}));
