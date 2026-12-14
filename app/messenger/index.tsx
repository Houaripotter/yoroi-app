/**
 * app/messenger/index.tsx : l'entrée d'Yoroi Chat
 *
 * Quatre états, dans l'ordre :
 *  1. le service n'est pas encore branché : on présente la messagerie, « bientôt » ;
 *  2. pas connecté : mail puis code à 6 chiffres (pas de mot de passe) ;
 *  3. connecté sans profil : pseudo, image perso, 18 ans et CGU ;
 *  4. la liste des contacts et des groupes, comme à l'époque.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import { FlashOrange } from '@/components/messenger/FlashOrange';
import { LogoGoogle } from '@/components/messenger/LogoGoogle';
import { FondScene, estScene } from '@/components/messenger/Scenes';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Share, TextInput, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams, usePathname, type Href } from 'expo-router';
import { COLONNE_LECTURE, DansBarreLaterale, ouvrirDepuisBarre, useModeLarge } from '@/lib/messenger/disposition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { accesMusique, demanderAccesMusique, ecouteAutoPossible, ouvrirReglagesMusique, reglerEcouteAuto } from '@/lib/messenger/ecouteAuto';
import { Ionicons } from '@/components/IoniconsRTL';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { ApercuMessenger, ROBOT_ID, enLigne, statutDe, useMessenger } from '@/lib/messenger/MessengerContext';
import { CATEGORIE_DEFAUT, LONGUEUR_MAX, deplacerContact, fusionner, garderCategories, lireCategories, nettoyer, renommerDansLaBase } from '@/lib/messenger/categories';
import { dialogue } from '@/components/messenger/Dialogue';
import * as api from '@/lib/messenger/api';
import * as Chiffre from '@/lib/messenger/chiffrement/messagerie';
import * as ImagePicker from 'expo-image-picker';
import { envoyerPhotoProfil } from '@/lib/messenger/medias';
import { useUserProfile } from '@/context/UserProfileContext';
import { IMAGES_PERSO, STATUTS, libelleStatut, statut } from '@/lib/messenger/statuts';
import { tOutsideReact, tg } from '@/utils/i18n';
import { TOUTES_IMAGES_PERSO } from '@/components/messenger/imagesPerso';
import type { ConvListe, Message, Profil, StatutId } from '@/lib/messenger/types';
import { Avatar, Bouton, BoutonHabillage, Carte, Champ, Ecran, Entete, H, M, Sticker, Texte, Titre } from '@/components/messenger/ui';
import { EMOS, TexteAvecEmos } from '@/components/messenger/Emoticones';
import { Cadre, ConnexionEnCours, Fenetre, IconeStatut, PetitI, Taches, Xb } from '@/components/messenger/fenetre';
import { vivants, R, P, HABILLAGES, choisirHabillage } from '@/components/messenger/habillage';
import { useMiseAJourObligatoire } from '@/lib/messenger/versionMin';
import { useCompteEquipe } from '@/lib/messenger/equipe';
import { track } from '@/lib/messenger/suivi';
import { BadgeCompte } from '@/components/messenger/BadgeCompte';
import { suivreRappelInvite } from '@/lib/messenger/rappelInvite';
import { aTraduire } from '@/lib/i18n/marqueur';

/** 14 novembre 2026 : le statut choisi à l'écran de connexion, appliqué une fois connecté */
const CLE_STATUT_CONNEXION = 'inro_messenger_statut_connexion';

/** 20 novembre 2026 (Houari) : mode créateur, voir Yoroi Chat comme un nouvel utilisateur. Rien n'est envoyé ni enregistré. */
const EnApercu = React.createContext(false);
type EtapeApercu = 'connexion' | 'profil' | 'liste';
function Apercu({ etape }: { etape: EtapeApercu }) {
  const m = useMessenger();
  const vide = useMemo(() => ({ ...m, convs: [], contacts: [], demandes: [], invitationsGroupe: [], presence: {}, joignables: [] }), [m]);
  return (
    <EnApercu.Provider value>
      <View style={{ flex: 1 }}>
        <View style={s.apercuBandeau}>
          <AppText style={s.apercuTxt}>Aperçu d'un nouveau compte. Rien n'est envoyé ni enregistré.</AppText>
          <PressableDoux onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer l'aperçu">
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </PressableDoux>
        </View>
        {etape === 'connexion' ? <Connexion />
          : etape === 'profil' ? <CreationProfil />
          : m.moi ? <ApercuMessenger valeur={vide}><Liste /></ApercuMessenger>
          : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}><AppText style={s.vide}>Connecte-toi d'abord à Yoroi Chat pour voir cet écran.</AppText></View>}
      </View>
    </EnApercu.Provider>
  );
}
function bloqueEnApercu(actif: boolean): boolean {
  if (actif) dialogue(tOutsideReact('Aperçu'), tOutsideReact('En aperçu, rien n’est envoyé ni enregistré.'));
  return actif;
}

export default function MessengerAccueil() {
  const m = useMessenger();
  const miseAJour = useMiseAJourObligatoire(m.configuree);
  const { apercu } = useLocalSearchParams<{ apercu?: string }>();
  const large = useModeLarge();
  if (apercu === 'connexion' || apercu === 'profil' || apercu === 'liste') return <Apercu etape={apercu} />;
  if (!m.configuree) return <Bientot />;
  if (miseAJour) return <MiseAJour />;
  if (!m.pret) return <ConnexionEnCours />;
  if (!m.connecte) return <Connexion />;
  if (!m.moi) return <CreationProfil />;
  if (large) return <RienDOuvert />;
  return <Liste />;
}

/* ------------------------------------------------------------------ 1. bientôt */
function Bientot() {
  return (
    <Ecran>
      <Entete titre="Yoroi Chat" />
      <ScrollView contentContainerStyle={s.page}>
        <View style={s.stickers}>
          <Sticker nom="coeur" taille={70} />
          <Sticker nom="bulle" taille={92} />
          <Sticker nom="stethoscope" taille={70} />
        </View>
        <Titre centre>Bientôt dans YOROI</Titre>
        <Texte centre>Une messagerie pour ta promo et ton service : qui est dispo ce soir, les affectations de stage, le cours décalé, les fiches YOROI à partager.</Texte>
        <Carte style={{ gap: 10 }}>
          <Ligne icone="flash" texte="Le wizz, les clins d'œil et les statuts, comme à l'époque" />
          <Ligne icone="people" texte="Des groupes pour ta promo et ton service" />
          <Ligne icone="shield-checkmark" texte="Jamais de nom de patient : YOROI te prévient avant l'envoi" />
          <Ligne icone="time" texte="Tes messages restent tant que tu ne les effaces pas" />
        </Carte>
      </ScrollView>
    </Ecran>
  );
}

/* ------------------------------------------------------------------ mise à jour obligatoire */
const LIEN_STORE = Platform.OS === 'ios'
  ? 'https://apps.apple.com/app/id6757306612'
  : 'https://play.google.com/store/apps/details?id=com.houari.yoroi';

/** 18 novembre 2026 (Houari) : inviter un collègue en un geste (message prêt, code ami et liens des deux stores) */
const LIEN_APPLE = 'https://apps.apple.com/app/id6757306612';
const LIEN_GOOGLE = 'https://play.google.com/store/apps/details?id=com.houari.yoroi';
/** 1er décembre 2026 : la fenêtre « Ajoute ton premier collègue », montrée une fois après l'inscription */
const CLE_PREMIER_COLLEGUE = 'inro_chat_premier_collegue';

async function inviterCollegue(code?: string) {
  const message = [
    tg('Rejoins-moi sur Yoroi Chat, la messagerie gratuite et chiffrée entre soignants, dans l’app YOROI. Mon code ami : {0}', code ?? ''),
    // 1er décembre 2026 (Houari) : un lien direct, qui installe l'app ou ouvre l'ajout avec le code
    ...(code ? [`https://inro-app.fr/ami/?c=${code}`] : []),
    `iPhone : ${LIEN_APPLE}`,
    `Android : ${LIEN_GOOGLE}`,
  ].join('\n');
  try {
    const r = await Share.share({ message });
    if (r.action === Share.sharedAction) void track('msn_invitation');
  } catch { /* partage annulé */ }
}

function MiseAJour() {
  return (
    <Ecran>
      <Entete titre="Yoroi Chat" />
      <ScrollView contentContainerStyle={s.page}>
        <View style={s.stickers}>
          <Sticker nom="bulle" taille={92} />
        </View>
        <Titre centre>Mets à jour YOROI</Titre>
        <Texte centre>La messagerie a évolué. Installe la dernière version de YOROI pour continuer à discuter avec tes contacts. Tes réglages sont gardés.</Texte>
        <Bouton label="Mettre à jour" icone="download" onPress={() => { void Linking.openURL(LIEN_STORE); }} />
      </ScrollView>
    </Ecran>
  );
}

function Ligne({ icone, texte }: { icone: string; texte: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={s.puce}><Ionicons name={icone as never} size={18} color={M.accent} /></View>
      <AppText style={{ flex: 1, fontSize: 16, color: M.encre, fontWeight: '600' }}>{texte}</AppText>
    </View>
  );
}

/* ------------------------------------------------------------------ 2. connexion par code */
function Connexion() {
  const enApercuSocial = useContext(EnApercu);
  const [mail, setMail] = useState('');
  const [code, setCode] = useState('');
  const [envoye, setEnvoye] = useState(false);
  // 15 novembre 2026 (Houari) : le code peut tarder ou tomber dans les indésirables. On peut le redemander au bout de 60 secondes.
  const [attente, setAttente] = useState(0);
  useEffect(() => {
    if (attente <= 0) return;
    const t = setTimeout(() => setAttente((a) => a - 1), 1000);
    return () => clearTimeout(t);
  }, [attente]);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const mailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim());
  const [statutConnexion, setStatutConnexion] = useState<StatutId>('en_ligne');
  useEffect(() => { void AsyncStorage.getItem(CLE_STATUT_CONNEXION).then((v) => { if (v && STATUTS.some((x) => x.id === v)) setStatutConnexion(v as StatutId); }).catch(() => undefined); }, []);
  const choisirStatutConnexion = () => dialogue('Statut à la connexion', undefined, [
    ...STATUTS.map((x) => ({ text: x.label, onPress: () => { setStatutConnexion(x.id); void AsyncStorage.setItem(CLE_STATUT_CONNEXION, x.id).catch(() => undefined); } })),
    { text: 'Annuler', style: 'cancel' as const },
  ], 'person-outline');
  // 14 novembre 2026 : Apple et Google d'abord, le mail en secours
  const [apple, setApple] = useState(false);
  const [chargeSocial, setChargeSocial] = useState<'apple' | 'google' | null>(null);
  useEffect(() => { void api.appleDisponible().then(setApple); }, []);
  const social = async (qui: 'apple' | 'google') => {
    if (bloqueEnApercu(enApercuSocial)) return;
    setChargeSocial(qui); setErreur('');
    try { if (qui === 'apple') await api.connexionApple(); else await api.connexionGoogle(); }
    catch (e) { setErreur(api.raisonErreur(e)); }
    finally { setChargeSocial(null); }
  };

  const envoyer = async () => {
    if (bloqueEnApercu(enApercuSocial)) return;
    setCharge(true); setErreur('');
    try { await api.envoyerCode(mail); setEnvoye(true); setAttente(60); } catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };
  const verifier = async () => {
    if (bloqueEnApercu(enApercuSocial)) return;
    setCharge(true); setErreur('');
    try { await api.verifierCode(mail, code); } catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };

  return (
    <Ecran>
      <Entete titre="Yoroi Chat" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          {/* 14 novembre 2026 : le grand cadre avec la silhouette, comme à l'écran de connexion d'époque */}
          <View style={s.cadreConnexion}><Ionicons name="person" size={92} color="#B9C3D3" /></View>
          <Titre centre>{envoye ? 'Ton code' : 'Entre dans la messagerie'}</Titre>
          <Texte centre>
            {envoye ? `On vient d'envoyer un code à 6 chiffres à ${mail.trim()}.` : apple ? 'Un appui avec Apple ou Google, ou ton adresse mail. Jamais de mot de passe à retenir.' : 'Un appui avec Google, ou ton adresse mail. Jamais de mot de passe à retenir.'}
          </Texte>
          {!envoye ? (
            <View style={s.sociaux}>
              {apple ? (
                <PressableDoux onPress={() => void social('apple')} disabled={!!chargeSocial} style={({ pressed }) => [s.social, s.socialApple, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel="Continuer avec Apple">
                  {chargeSocial === 'apple' ? <ActivityIndicator color="#FFFFFF" /> : <><Ionicons name="logo-apple" size={21} color="#FFFFFF" /><AppText style={[s.socialTxt, { color: '#FFFFFF' }]}>Continuer avec Apple</AppText></>}
                </PressableDoux>
              ) : null}
              <PressableDoux onPress={() => void social('google')} disabled={!!chargeSocial} style={({ pressed }) => [s.social, s.socialGoogle, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel="Continuer avec Google">
                {chargeSocial === 'google' ? <ActivityIndicator color="#1D2033" /> : <><LogoGoogle taille={20} /><AppText style={[s.socialTxt, { color: '#1D2033' }]}>Continuer avec Google</AppText></>}
              </PressableDoux>
              <View style={s.ouLigne}><View style={s.ouTrait} /><AppText style={s.ouTxt}>ou avec ton adresse mail</AppText><View style={s.ouTrait} /></View>
            </View>
          ) : null}
          {!envoye ? (
            <Champ label="Adresse mail" value={mail} onChangeText={setMail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="prenom@exemple.fr" returnKeyType="send" onSubmitEditing={() => mailOk && void envoyer()} />
          ) : (
            <Champ label="Code reçu par mail" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" placeholder="123456" style={{ fontSize: 26, letterSpacing: 8, textAlign: 'center' }} />
          )}
          {/* 14 novembre 2026 : « Statut : En ligne ▾ » choisi avant de se connecter */}
          <PressableDoux onPress={choisirStatutConnexion} style={s.statutConnexion} accessibilityRole="button">
            <AppText style={s.statutConnexionTxt}>Statut : </AppText>
            <IconeStatut statutId={statutConnexion} enLigne={statutConnexion !== 'hors_ligne'} taille={18} />
            <AppText style={s.statutConnexionTxt}>{libelleStatut(statutConnexion)}</AppText>
            <Ionicons name="caret-down" size={12} color={M.encre2} />
          </PressableDoux>
          {erreur ? <AppText style={s.erreur}>{erreur}</AppText> : null}
          {!envoye ? (
            <Bouton label="Recevoir mon code" onPress={envoyer} disabled={!mailOk} chargement={charge} />
          ) : (
            <>
              <Bouton label="Valider" onPress={verifier} disabled={code.length !== 6} chargement={charge} />
              <Texte centre pale>Pas reçu ? Regarde dans tes courriers indésirables, il arrive parfois avec une minute de retard.</Texte>
              <Bouton label={attente > 0 ? `Renvoyer le code (${attente} s)` : 'Renvoyer le code'} ton="clair" disabled={attente > 0 || charge} onPress={() => void envoyer()} />
              <Bouton label="Changer d'adresse" ton="clair" onPress={() => { setEnvoye(false); setCode(''); }} />
            </>
          )}
          <Texte centre pale>La messagerie est réservée aux 18 ans et plus. Le reste de YOROI marche toujours sans compte.</Texte>
        </ScrollView>
      </KeyboardAvoidingView>
    </Ecran>
  );
}

/* ------------------------------------------------------------------ 3. création du profil */
function CreationProfil() {
  const m = useMessenger();
  const enApercuProfil = useContext(EnApercu);
  const [pseudo, setPseudo] = useState('');
  const [image, setImage] = useState<string>(() => {
    // 22 novembre 2026 (Houari) : une image tirée au hasard, pour que tout le monde n'ait pas la même
    const l: readonly string[] = IMAGES_PERSO;
    return l[Math.floor(Math.random() * l.length)] ?? 'stethoscope';
  });
  const [majeur, setMajeur] = useState(false);
  const [cgu, setCgu] = useState(false);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const ok = pseudo.trim().length >= 2 && majeur && cgu;
  // 17 novembre 2026 (Houari) : la photo de profil de YOROI est prise d'office, et on peut en choisir une autre
  const photoInro = useUserProfile().profile?.photoUri;
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoTouchee, setPhotoTouchee] = useState(false);
  useEffect(() => { if (photoInro && !photoTouchee) setPhoto(photoInro); }, [photoInro, photoTouchee]);
  const choisirPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, exif: false });
    if (r.canceled || !r.assets?.[0]) return;
    setPhotoTouchee(true);
    setPhoto(r.assets[0].uri);
  };

  const creer = async () => {
    if (bloqueEnApercu(enApercuProfil)) return;
    setCharge(true); setErreur('');
    try {
      const cree = await api.creerProfil(pseudo, image);
      m.setMoi(cree);
      if (photo) {
        // si l'envoi de la photo échoue, le profil garde l'image dessinée
        try {
          const url = await envoyerPhotoProfil(photo, photo.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
          await api.majProfil({ image_perso: url });
          m.setMoi({ ...cree, image_perso: url });
        } catch (e) {
          // 18 novembre 2026 : image dessinée conservée, mais on dit pourquoi la photo n'est pas passée
          dialogue(tOutsideReact('Ta photo n’est pas passée'), api.raisonErreur(e) + ' ' + tOutsideReact('Tu pourras la changer dans ton profil.'));
        }
      }
      // 20 novembre 2026 (Houari) : l'équipe YOROI dit bonjour tout de suite, pour ne pas arriver sur une liste vide
      try { await api.ecrireAEquipe(); } catch { /* équipe pas encore en place : tant pis */ }
      // 1er décembre 2026 (Houari) : juste après l'inscription, on propose d'ajouter un premier collègue
      void AsyncStorage.setItem(CLE_PREMIER_COLLEGUE, 'oui').catch(() => undefined);
      await m.rafraichir();
    } catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };

  return (
    <Ecran>
      <Entete titre="Ton profil" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center' }}>
            {photo
              ? <Image source={{ uri: photo }} style={{ width: 96, height: 96, borderRadius: 48 }} resizeMode="cover" accessibilityIgnoresInvertColors />
              : <Avatar image={image} taille={96} statutId="en_ligne" />}
          </View>
          <Champ label="Ton pseudo" value={pseudo} onChangeText={(t) => setPseudo(t.slice(0, 40))} placeholder="Hana ★ de garde" />
          <AppText style={s.section}>TON IMAGE PERSO</AppText>
          <Bouton label="Choisir une photo" ton="clair" icone="image-outline" onPress={() => void choisirPhoto()} />
          {photoInro && photo !== photoInro ? <Bouton label="Reprendre ma photo de YOROI" ton="clair" icone="person-circle-outline" onPress={() => { setPhotoTouchee(true); setPhoto(photoInro); }} /> : null}
          <View style={s.images}>
            {TOUTES_IMAGES_PERSO.map((n) => (
              <PressableDoux key={n} onPress={() => { void Haptics.selectionAsync(); setPhotoTouchee(true); setPhoto(null); setImage(n); }} style={[s.imageCase, !photo && image === n && { borderColor: M.accent, backgroundColor: M.teinte }]}>
                <Avatar image={n} taille={52} />
              </PressableDoux>
            ))}
          </View>
          <AppText style={s.section}>TON STYLE DE MESSAGERIE</AppText>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {HABILLAGES.map((h) => (
              <PressableDoux key={h.id} onPress={() => { void Haptics.selectionAsync(); if (!enApercuProfil) choisirHabillage(h.id); }} style={[s.style, H.id === h.id && { borderColor: M.accent, backgroundColor: M.teinte }]}>
                <Ionicons name={h.id === 'epoque' ? 'desktop-outline' : 'phone-portrait-outline'} size={26} color={M.accent} />
                <AppText style={[s.styleTxt, H.id === h.id && { color: M.accent }]}>{h.nom}</AppText>
              </PressableDoux>
            ))}
          </View>
          <AppText style={s.vide}>Tu pourras changer à tout moment avec le bouton palette ou dans ton profil.</AppText>
          <Coche on={majeur} onPress={() => setMajeur(!majeur)} texte="J'ai 18 ans ou plus" />
          <Coche on={cgu} onPress={() => setCgu(!cgu)} texte="J'accepte les règles de la messagerie" lien={() => router.push('/messenger/cgu')} />
          {erreur ? <AppText style={s.erreur}>{erreur}</AppText> : null}
          <Bouton label="C'est parti" onPress={creer} disabled={!ok} chargement={charge} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Ecran>
  );
}

function Coche({ on, onPress, texte, lien }: { on: boolean; onPress: () => void; texte: string; lien?: () => void }) {
  return (
    <PressableDoux onPress={() => { void Haptics.selectionAsync(); onPress(); }} style={s.coche} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
      <View style={[s.case, on && { backgroundColor: M.accent, borderColor: M.accent }]}>{on ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}</View>
      <AppText style={{ flex: 1, fontSize: 16, color: M.encre, fontWeight: '600' }}>{texte}</AppText>
      {lien ? <PressableDoux onPress={lien} hitSlop={8}><AppText style={{ color: M.accent, fontWeight: '800', fontSize: 15 }}>Lire</AppText></PressableDoux> : null}
    </PressableDoux>
  );
}

/* ------------------------------------------------------------------ 4. la liste (maquette v9, écran 1) */
/** 20 novembre 2026 (Houari) : sur iPad et Mac, la liste reste à gauche en barre latérale */
export function ListeLaterale() {
  return <DansBarreLaterale.Provider value><Liste /></DansBarreLaterale.Provider>;
}

/** Grand écran, rien d'ouvert à droite : une invitation à choisir */
function RienDOuvert() {
  // 21 novembre 2026 (Houari) : la partie droite a sa barre de titre, alignée sur celle des contacts,
  // et le sticker bulle à la place de l'icône
  return (
    <Fenetre titre={tOutsideReact('Conversation')} onFermer={() => router.replace('/')}>
      <View style={s.rienOuvert}>
        <View style={s.rienCarte}>
          <Sticker nom="bulle" taille={96} />
          <AppText style={{ ...P(), fontSize: 20, fontWeight: '800', color: M.encre, textAlign: 'center' }}>Yoroi Chat</AppText>
          <AppText style={{ ...P(), fontSize: 15.5, color: M.encre2, textAlign: 'center', lineHeight: 22 }}>Choisis une conversation à gauche pour l’ouvrir ici.</AppText>
        </View>
      </View>
    </Fenetre>
  );
}

function Liste() {
  const enBarre = useContext(DansBarreLaterale);
  const { width: largeurEcran } = useWindowDimensions();
  const aller = (h: Href) => (enBarre ? ouvrirDepuisBarre(h) : router.push(h));
  const m = useMessenger();
  const moi = m.moi as Profil;
  const [recherche, setRecherche] = useState('');
  // 18 novembre 2026 (Houari) : la recherche trouve aussi les messages, dans toutes les conversations
  const [trouves, setTrouves] = useState<Message[]>([]);
  useEffect(() => {
    const t = recherche.trim();
    if (t.length < 2) { setTrouves([]); return; }
    const h = setTimeout(() => { void api.chercherMessages(t).then(setTrouves).catch(() => setTrouves([])); }, 350);
    return () => clearTimeout(h);
  }, [recherche]);
  const [replies, setReplies] = useState<Record<string, boolean>>({});
  const [menuStatut, setMenuStatut] = useState(false);
  const [voirDemandes, setVoirDemandes] = useState(false);
  const equipeId = useCompteEquipe();
  // 18 novembre 2026 (Houari) : l'équipe YOROI et le robot, à ajouter en un appui
  const [officiels, setOfficiels] = useState<api.CompteOfficiel[]>([]);
  const [ajoutEnCours, setAjoutEnCours] = useState<string | null>(null);
  useEffect(() => { void api.comptesOfficiels().then(setOfficiels).catch(() => undefined); }, []);
  const officielsAAjouter = officiels.filter((c) => c.id !== moi?.id && !m.contacts.some((x) => x.id === c.id));
  const enApercuListe = useContext(EnApercu);
  // 20 novembre 2026 (Houari) : sans vrai collègue, un rappel « Invite ton binôme » un jour plus tard, une seule fois
  const aUnCollegue = m.contacts.some((c) => c.id !== ROBOT_ID && c.id !== equipeId);
  useEffect(() => {
    if (enApercuListe || !m.pret || !equipeId) return;
    void suivreRappelInvite(aUnCollegue);
  }, [enApercuListe, m.pret, equipeId, aUnCollegue]);
  // 1er décembre 2026 : arrivé par un lien d'invitation avant d'avoir son profil, on reprend le code
  useEffect(() => {
    if (enApercuListe || !m.pret || !moi) return;
    void AsyncStorage.getItem('inro_chat_code_lien').then((c) => {
      if (!c) return;
      void AsyncStorage.removeItem('inro_chat_code_lien').catch(() => undefined);
      void AsyncStorage.removeItem(CLE_PREMIER_COLLEGUE).catch(() => undefined);
      aller({ pathname: '/messenger/ajouter', params: { code: c } } as Href);
    }).catch(() => undefined);
  }, [enApercuListe, m.pret, moi]); // eslint-disable-line react-hooks/exhaustive-deps
  const [premierCollegue, setPremierCollegue] = useState(false);
  useEffect(() => {
    if (enApercuListe || !m.pret || !equipeId) return;
    void AsyncStorage.multiGet([CLE_PREMIER_COLLEGUE, 'inro_chat_code_lien']).then(([[, v], [, lien]]) => {
      if (v !== 'oui' || lien) return;
      void AsyncStorage.removeItem(CLE_PREMIER_COLLEGUE).catch(() => undefined);
      if (!aUnCollegue) setPremierCollegue(true);
    }).catch(() => undefined);
  }, [enApercuListe, m.pret, equipeId, aUnCollegue]);
  const ajouterOfficiel = async (c: api.CompteOfficiel) => {
    if (ajoutEnCours || bloqueEnApercu(enApercuListe)) return;
    setAjoutEnCours(c.id);
    try {
      const conv = await api.ajouterOfficiel(c);
      await m.rafraichir();
      if (conv) aller(`/messenger/conversation/${conv}`);
    } catch (e) { dialogue(tOutsideReact('Oups'), api.raisonErreur(e)); }
    finally { setAjoutEnCours(null); }
  };

  // 17 novembre 2026 : rappel de sauvegarde, si le chiffrement est en service et rien depuis 30 jours
  const [rappelSauvegarde, setRappelSauvegarde] = useState(false);
  useEffect(() => {
    void (async () => {
      if (!(await Chiffre.chiffrementActif())) return;
      const d = await Chiffre.derniereSauvegarde();
      setRappelSauvegarde(!d || Date.now() - Date.parse(d) > 30 * 24 * 3600 * 1000);
    })().catch(() => undefined);
  }, []);
  const [ouvreEquipe, setOuvreEquipe] = useState(false);
  const ecrireEquipe = () => {
    if (ouvreEquipe) return;
    dialogue('Écrire à l’équipe YOROI', 'L’équipe YOROI lit ce que tu lui écris, pour te répondre. Ça ne concerne que cette conversation : tes conversations avec tes collègues restent privées. Jamais de nom ni de détail sur un patient.', [
      { text: 'Annuler', style: 'cancel' },
      { text: aTraduire('Écrire'), onPress: async () => {
        setOuvreEquipe(true);
        try { const conv = await api.ecrireAEquipe(); await m.rafraichir(); aller(`/messenger/conversation/${conv}`); }
        catch (e) { dialogue('Équipe YOROI', api.raisonErreur(e), [{ text: 'OK' }], 'alert-circle'); }
        finally { setOuvreEquipe(false); }
      } },
    ], 'chatbubbles');
  };
  // 16 novembre 2026 : rejoindre ou refuser une invitation dans un groupe
  const repondreInvitation = async (idInvit: string, accepter: boolean) => {
    try {
      const conv = await api.repondreInvitationGroupe(idInvit, accepter);
      await m.rafraichir();
      if (conv) aller(`/messenger/conversation/${conv}`);
    } catch (e) { dialogue('Invitation', api.raisonErreur(e), [{ text: 'OK' }], 'alert-circle'); }
  };
  // la fenêtre « Veux-tu rejoindre mon groupe ? » s'ouvre une fois par invitation
  const invitationsVues = React.useRef<Set<string>>(new Set());
  useEffect(() => {
    const x = m.invitationsGroupe.find((i) => !invitationsVues.current.has(i.id));
    if (!x) return;
    invitationsVues.current.add(x.id);
    dialogue(
      x.profil?.pseudo ? `${x.profil.pseudo} t'invite` : 'Invitation',
      `Veux-tu rejoindre mon groupe ?\n${x.titre ?? 'Groupe'} · ${x.nb_membres} membre${x.nb_membres > 1 ? 's' : ''}`,
      [{ text: 'Plus tard', style: 'cancel' }, { text: 'Rejoindre', onPress: () => void repondreInvitation(x.id, true) }],
      'people',
    );
  }, [m.invitationsGroupe]); // eslint-disable-line react-hooks/exhaustive-deps
  const [triNom, setTriNom] = useState(false);
  const [ouverture, setOuverture] = useState<string | null>(null);

  const directs = useMemo(() => {
    const parAutre: Record<string, ConvListe> = {};
    m.convs.filter((c) => c.type === 'direct' && c.autre).forEach((c) => { parAutre[c.autre!.id] = c; });
    return parAutre;
  }, [m.convs]);
  // 20 novembre 2026 : dans la barre latérale (iPad, Mac), la conversation ouverte à droite est surlignée
  const chemin = usePathname();
  const convActive = enBarre ? /\/conversation\/([^/?#]+)/.exec(chemin)?.[1] : undefined;
  // 18 novembre 2026 (Houari) : conversations archivées (rangées en bas), épinglées (en haut), en sourdine
  const tousGroupes = m.convs.filter((c) => c.type === 'groupe');
  const groupes = tousGroupes.filter((g) => !g.moi?.archivee);
  const groupesArchives = tousGroupes.filter((g) => g.moi?.archivee);
  const estArchive = (c: { id: string }) => !!directs[c.id]?.moi?.archivee;
  const estEpingle = (c: { id: string }) => !!directs[c.id]?.moi?.epinglee;
  const reglerConv = async (conv: ConvListe, r: Parameters<typeof api.reglerConversation>[1]) => {
    try { await api.reglerConversation(conv.id, r); await m.rafraichir(); } catch (e) { dialogue('Oups', api.raisonErreur(e)); }
  };
  const menuSourdine = (conv: ConvListe) => {
    const dans = (h: number) => new Date(Date.now() + h * 3600 * 1000).toISOString();
    dialogue('Sourdine', 'Plus de son ni de notification pour cette conversation. Tu restes prévenu si quelqu’un te mentionne avec @.', [
      { text: '8 heures', onPress: () => void reglerConv(conv, { sourdine_jusqua: dans(8) }) },
      { text: '1 semaine', onPress: () => void reglerConv(conv, { sourdine_jusqua: dans(24 * 7) }) },
      { text: 'Toujours', onPress: () => void reglerConv(conv, { sourdine_jusqua: api.SOURDINE_TOUJOURS }) },
      { text: 'Annuler', style: 'cancel' as const },
    ], 'notifications-off-outline');
  };
  const optionsConv = (conv?: ConvListe) => conv ? [
    { text: conv.moi?.epinglee ? aTraduire('Désépingler') : aTraduire('Épingler en haut'), onPress: () => void reglerConv(conv, { epinglee: !conv.moi?.epinglee }) },
    api.enSourdine(conv)
      ? { text: aTraduire('Réactiver le son'), onPress: () => void reglerConv(conv, { sourdine_jusqua: null }) }
      : { text: 'Sourdine…', onPress: () => menuSourdine(conv) },
    { text: conv.moi?.archivee ? aTraduire('Désarchiver') : 'Archiver', onPress: () => void reglerConv(conv, { archivee: !conv.moi?.archivee }) },
  ] : [];
  const menuGroupe = (g: ConvListe) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    dialogue(g.titre ?? 'Groupe', '', [
      { text: 'Ouvrir', onPress: () => aller(`/messenger/conversation/${g.id}`) },
      ...optionsConv(g),
      { text: 'Annuler', style: 'cancel' as const },
    ], 'people-outline');
  };
  const LigneGroupe = ({ g }: { g: ConvListe }) => (
    <PressableDoux onPress={() => aller(`/messenger/conversation/${g.id}`)} onLongPress={() => menuGroupe(g)} delayLongPress={350} style={({ pressed }) => [s.ct, convActive === g.id && s.ctActif, pressed && { backgroundColor: M.teinte }]}>
      {/* 8 décembre 2026 (groupes, étape 4) : la conversation d'un groupe porte le petit logo de son app d'origine */}
      {g.groupeApp ? (
        <Image source={g.groupeApp === 'yoroi' ? LOGO_YOROI : LOGO_INRO} style={s.logoGroupe} accessibilityLabel={g.groupeApp === 'yoroi' ? tOutsideReact('Groupe YOROI') : tOutsideReact('Groupe INRO')} />
      ) : (
        <Ionicons name="people" size={20} color="#4F86C9" />
      )}
      <AppText noTranslate style={s.ctLigne} numberOfLines={1}>
        <AppText noTranslate style={s.ctNom}>{g.titre}</AppText>
        <AppText style={s.ctSt}> ({g.membres.filter((x) => m.presence[x.membre]).length}/{g.membres.length})</AppText>
      </AppText>
      {g.moi?.epinglee ? <Ionicons name="pin" size={13} color={M.pale} accessibilityLabel="Épinglée" /> : null}
      {api.enSourdine(g) ? <Ionicons name="notifications-off" size={13} color={M.pale} accessibilityLabel="En sourdine" /> : null}
      {g.nonLus > 0 ? <View style={s.badge}><AppText style={s.badgeTxt}>{g.nonLus}</AppText></View> : null}
    </PressableDoux>
  );
  const q = recherche.trim().toLowerCase();
  const contacts = m.contacts.filter((c) => !q || c.pseudo.toLowerCase().includes(q));
  // 14 novembre 2026 : les catégories gérables, vides comprises (gardées dans le téléphone)
  const [mesCategories, setMesCategories] = useState<string[]>([]);
  useEffect(() => { void lireCategories(moi.id).then(setMesCategories); }, [moi.id]);
  const toutesCategories = fusionner(mesCategories, m.contacts.map((c) => c.categorie));
  const categories = q ? Array.from(new Set(contacts.map((c) => c.categorie))) : toutesCategories;
  /** la fenêtre où l'on tape un nom de catégorie (créer, renommer) */
  const [saisieCat, setSaisieCat] = useState<{ titre: string; valeur: string; ok: (nom: string) => void } | null>(null);
  const majCategories = (l: string[]) => { setMesCategories(l); void garderCategories(moi.id, l); };
  const creerCategorie = (puis?: (nom: string) => void) => setSaisieCat({
    titre: aTraduire('Nouvelle catégorie'),
    valeur: '',
    ok: (nom) => { if (!toutesCategories.includes(nom)) majCategories([...toutesCategories, nom]); puis?.(nom); },
  });
  const renommerCategorie = (ancien: string) => setSaisieCat({
    titre: aTraduire('Renommer la catégorie'),
    valeur: ancien,
    ok: async (nom) => {
      if (nom === ancien) return;
      majCategories(toutesCategories.map((c) => (c === ancien ? nom : c)).filter((c, i, l) => l.indexOf(c) === i));
      try { await renommerDansLaBase(ancien, nom); await m.rafraichir(); } catch (e) { dialogue('Oups', api.raisonErreur(e)); }
    },
  });
  const supprimerCategorie = (cat: string) => {
    const dedans = m.contacts.filter((c) => c.categorie === cat).length;
    dialogue(`Supprimer « ${cat} » ?`, dedans ? `Les ${dedans} contact${dedans > 1 ? 's' : ''} de ce groupe retournent dans « ${CATEGORIE_DEFAUT} ». Personne n'est supprimé.` : 'Ce groupe est vide.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        const reste = toutesCategories.filter((c) => c !== cat);
        majCategories(dedans && !reste.includes(CATEGORIE_DEFAUT) ? [...reste, CATEGORIE_DEFAUT] : reste);
        if (dedans) { try { await renommerDansLaBase(cat, CATEGORIE_DEFAUT); await m.rafraichir(); } catch (e) { dialogue('Oups', api.raisonErreur(e)); } }
      } },
    ], 'trash-outline');
  };
  const menuCategorie = (cat: string) => dialogue(cat, undefined, [
    { text: 'Renommer', onPress: () => renommerCategorie(cat) },
    { text: aTraduire('Supprimer la catégorie'), style: 'destructive', onPress: () => supprimerCategorie(cat) },
    { text: aTraduire('Nouvelle catégorie'), onPress: () => creerCategorie() },
    { text: 'Annuler', style: 'cancel' },
  ], 'folder-open-outline');
  const deplacer = async (c: Profil, cat: string) => {
    try { await deplacerContact(c.id, cat); if (!toutesCategories.includes(cat)) majCategories([...toutesCategories, cat]); await m.rafraichir(); }
    catch (e) { dialogue('Oups', api.raisonErreur(e)); }
  };
  const menuContact = (c: Profil & { categorie: string }) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    dialogue(c.pseudo, `Dans « ${c.categorie} »`, [
      { text: aTraduire('Envoyer un message'), onPress: () => void ouvrir(c) },
      ...optionsConv(directs[c.id]),
      { text: aTraduire('Déplacer vers…'), onPress: () => dialogue('Déplacer vers…', `Où ranger ${c.pseudo} ?`, [
        ...toutesCategories.filter((x) => x !== c.categorie).map((x) => ({ text: x, onPress: () => void deplacer(c, x) })),
        { text: aTraduire('+ Nouvelle catégorie'), onPress: () => creerCategorie((nom) => void deplacer(c, nom)) },
        { text: 'Annuler', style: 'cancel' as const },
      ], 'folder-outline') },
      { text: 'Annuler', style: 'cancel' },
    ], 'person-outline');
  };
  const recues = m.demandes.filter((d) => d.pour === moi.id);
  const ouvertes = m.convs.filter((c) => c.dernier).slice(0, 2);
  // 14 novembre 2026 : les onglets de gauche ouvrent la dernière conversation au lieu de « bientôt »
  const derniereConv = [...m.convs].filter((c) => c.dernier).sort((a, b) => (b.dernier!.cree_le > a.dernier!.cree_le ? 1 : -1))[0] ?? m.convs[0];
  const versDerniere = (suite: '' | 'jeux' | 'espace' | 'activites') => {
    if (!derniereConv) { aller('/messenger/ajouter'); return; }
    if (suite === 'jeux') aller(`/messenger/jeux/${derniereConv.id}`);
    else if (suite === 'activites') aller(`/messenger/activites/${derniereConv.id}` as never);
    else if (suite === 'espace' && derniereConv.type === 'groupe') aller({ pathname: '/messenger/espace/[id]', params: { id: derniereConv.id } });
    else aller(`/messenger/conversation/${derniereConv.id}`);
  };

  const ouvrir = async (p: Profil) => {
    const c = directs[p.id];
    if (c) { aller(`/messenger/conversation/${c.id}`); return; }
    setOuverture(p.id);
    try { const id = await api.ouvrirDirect(p.id); await m.rafraichir(); aller(`/messenger/conversation/${id}`); } catch {} finally { setOuverture(null); }
  };

  const changerStatut = async (st: StatutId) => {
    setMenuStatut(false);
    const avant = moi.statut;
    m.setMoi({ ...moi, statut: st });
    try {
      await api.majStatut(st);
      // 15 novembre 2026 (Houari) : je reviens de « hors ligne », mes contacts sont prévenus que je me connecte
      if (avant === 'hors_ligne' && st !== 'hors_ligne') void api.annoncerConnexion().catch(() => undefined);
    } catch {}
  };
  // 14 novembre 2026 (Houari) : au premier lancement, on propose d'afficher sa musique (rien sans un « Oui »)
  useEffect(() => {
    if (!ecouteAutoPossible) return;
    void AsyncStorage.getItem('inro_messenger_ecoute_question').then((v) => {
      if (v) return;
      void AsyncStorage.setItem('inro_messenger_ecoute_question', '1').catch(() => undefined);
      setTimeout(() => dialogue('Afficher ta musique ?', Platform.OS === 'ios'
        ? 'Le titre que tu écoutes dans l’appli Musique d’Apple s’affichera sous ton pseudo, avec un petit casque.'
        : 'Le titre que tu écoutes dans ton appli de musique s’affichera sous ton pseudo, avec un petit casque.', [
        { text: aTraduire('Non merci'), style: 'cancel' },
        { text: 'Oui', onPress: async () => {
          let acces = accesMusique();
          if (acces !== 'ok' && Platform.OS === 'ios') acces = await demanderAccesMusique();
          await reglerEcouteAuto(true);
          if (acces !== 'ok' && Platform.OS === 'android') dialogue('Un accès à donner', 'Active YOROI dans « Accès aux notifications ». YOROI lit seulement le titre et l’artiste du morceau en cours.', [
            { text: 'Plus tard', style: 'cancel' },
            { text: 'Ouvrir les réglages', onPress: () => { ouvrirReglagesMusique(); } },
          ], 'musical-notes-outline');
        } },
      ], 'musical-notes-outline'), 9000);
    }).catch(() => undefined);
  }, []);

  // le statut choisi à l'écran de connexion, une seule fois
  useEffect(() => {
    void AsyncStorage.getItem(CLE_STATUT_CONNEXION).then((v) => {
      if (!v) return;
      void AsyncStorage.removeItem(CLE_STATUT_CONNEXION).catch(() => undefined);
      if (v !== moi.statut && STATUTS.some((x) => x.id === v)) void changerStatut(v as StatutId);
    }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const MENU = [
    { label: 'Fichier', onPress: () => aller('/messenger/profil') },
    { label: 'Contacts', onPress: () => aller('/messenger/ajouter') },
    { label: 'Actions', onPress: () => setMenuStatut(true) },
    { label: 'Outils', onPress: () => aller('/messenger/confidentialite') },
    { label: 'Aide', onPress: () => aller('/messenger/cgu') },
  ];

  return (
    <Fenetre titre="Yoroi Chat" menu={MENU} droite={<BoutonHabillage compact={enBarre || largeurEcran < 520} />} onFermer={enBarre ? () => router.replace('/') : undefined}>
      {/* moi */}
      <View style={[s.profil, estScene(moi.scene) && { overflow: 'hidden' }]}>
        {/* 15 novembre 2026 : ta scène en bandeau, derrière ta photo et ton pseudo */}
        {estScene(moi.scene) ? <FondScene id={moi.scene} voile={0.3} /> : null}
        <PressableDoux onPress={() => aller('/messenger/profil')}><Cadre image={moi.image_perso} taille={H.bulles ? 76 : 84} statutId={moi.statut} /></PressableDoux>
        <View style={{ flex: 1, gap: 3 }}>
          {/* 15 novembre 2026 (Houari) : le nom ouvre ton profil (changer ton pseudo), le statut ouvre la liste des statuts */}
          <View style={s.ligneNom}>
            <PressableDoux onPress={() => aller('/messenger/profil')} style={{ flexShrink: 1 }} hitSlop={{ top: 8, bottom: 8 }} accessibilityRole="button" accessibilityLabel="Changer mon pseudo">
              <AppText noTranslate style={s.moiPseudo} numberOfLines={1}>{moi.pseudo}</AppText>
            </PressableDoux>
            <PressableDoux onPress={() => setMenuStatut(true)} style={s.ligneNom} hitSlop={{ top: 8, bottom: 8, right: 8 }} accessibilityRole="button" accessibilityLabel="Changer mon statut">
              <AppText style={s.moiStatut} numberOfLines={1}>({libelleStatut(moi.statut)})</AppText>
              <Ionicons name="caret-down" size={12} color={M.encre2} />
            </PressableDoux>
          </View>
          {/* 16 novembre 2026 : sur le compte de l'équipe, son badge s'affiche aussi sous son propre nom */}
          {moi.id === equipeId ? <View style={{ flexDirection: 'row', marginLeft: -6 }}><BadgeCompte id={moi.id} /></View> : null}
          <PressableDoux onPress={() => aller('/messenger/profil')} style={s.ligneNom}>
            {moi.message_perso ? <View style={{ flexShrink: 1 }}><TexteAvecEmos texte={moi.message_perso} couleur={M.encre2} taille={15} /></View> : <AppText style={s.moiPerso}>‹ Ton message perso ›</AppText>}
            <Ionicons name="caret-down" size={12} color={M.encre2} />
          </PressableDoux>
          {/* 14 novembre 2026 : ce que j'écoute, avec le petit casque */}
          {moi.ecoute ? (
            <PressableDoux onPress={() => aller('/messenger/profil')} style={s.ligneNom}>
              <Ionicons name="headset" size={14} color="#3A7BD5" />
              <AppText noTranslate style={s.ecoute} numberOfLines={1}>{moi.ecoute}</AppText>
              <Ionicons name="caret-down" size={12} color={M.encre2} />
            </PressableDoux>
          ) : null}
          <View style={s.icobar}>
            <PressableDoux onPress={() => setVoirDemandes(!voirDemandes)} style={s.icoPaire} hitSlop={6}>
              <Ionicons name="mail-outline" size={20} color="#4F86C9" />
              <AppText noTranslate style={s.icoTxt}>({recues.length})</AppText>
            </PressableDoux>
            <PressableDoux onPress={() => setMenuStatut(true)} hitSlop={6} accessibilityLabel="Mon statut"><IconeStatut statutId={moi.statut} taille={18} /></PressableDoux>
            <PressableDoux onPress={() => aller('/messenger/nouveautes')} hitSlop={6}><Ionicons name="newspaper-outline" size={20} color="#8A94A6" /></PressableDoux>
            <PressableDoux onPress={() => aller('/messenger/groupe')} hitSlop={6}><Ionicons name="people" size={20} color="#4F86C9" /></PressableDoux>
            <PressableDoux onPress={() => versDerniere('espace')} hitSlop={6}><Ionicons name="folder" size={20} color="#F2C14E" /></PressableDoux>
            <PressableDoux onPress={() => aller('/messenger/profil')} hitSlop={6}><Ionicons name="brush" size={19} color="#E879A6" /></PressableDoux>
          </View>
        </View>
      </View>

      {/* rechercher, ajouter, trier */}
      <View style={s.rech}>
        <Ionicons name="people" size={20} color="#4F86C9" />
        <TextInput value={recherche} onChangeText={setRecherche} placeholder={tOutsideReact('Rechercher un contact…')} placeholderTextColor={M.pale} style={s.champRech} />
        <PressableDoux onPress={() => aller('/messenger/ajouter')} hitSlop={6} accessibilityLabel="Ajouter un contact"><Ionicons name="person-add" size={21} color="#3FB54A" /></PressableDoux>
        <PressableDoux onPress={() => setTriNom(!triNom)} hitSlop={6} accessibilityLabel="Trier"><Ionicons name="swap-vertical" size={22} color="#3FB54A" /></PressableDoux>
      </View>

      {recues.length > 0 ? (
        <PressableDoux onPress={() => setVoirDemandes(!voirDemandes)} style={s.info}>
          <PetitI />
          <AppText style={s.lien}>Tu as {recues.length} demande{recues.length > 1 ? 's' : ''} en attente.</AppText>
        </PressableDoux>
      ) : null}
      {voirDemandes ? recues.map((d) => (
        <View key={d.id} style={s.demande}>
          <Cadre image={d.profil?.image_perso} taille={40} />
          <AppText style={{ flex: 1, fontSize: 15, color: M.encre, ...P() }} numberOfLines={2}><AppText noTranslate style={{ fontWeight: '800', ...P() }}>{d.profil?.pseudo ?? '…'}</AppText> veut t'ajouter</AppText>
          <Xb label="Refuser" onPress={async () => { await api.refuserDemande(d.id); await m.rafraichir(); }} />
          <Xb label="Accepter" fort onPress={async () => { await api.accepterDemande(d.id); await m.rafraichir(); }} />
        </View>
      )) : null}

      {/* 16 novembre 2026 (Houari) : tout le monde peut écrire à l'équipe YOROI */}
      {equipeId && equipeId !== moi.id ? (
        <PressableDoux onPress={ecrireEquipe} style={s.info} accessibilityRole="button">
          <Sticker nom="bulle" taille={26} />
          <AppText style={[s.lien, { flex: 1 }]}>{ouvreEquipe ? 'Ouverture…' : 'Écrire à l’équipe YOROI : une question, une idée, un bug ?'}</AppText>
        </PressableDoux>
      ) : null}

      {/* 18 novembre 2026 (Houari) : ajouter l'équipe YOROI et le robot en un appui, avec leur image */}
      {officielsAAjouter.length ? (
        <View style={s.offCarte}>
          <AppText style={s.offTitre}>Pour essayer Yoroi Chat</AppText>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {officielsAAjouter.map((c) => (
              <PressableDoux key={c.id} onPress={() => void ajouterOfficiel(c)} style={s.offTuile} accessibilityRole="button" accessibilityLabel={tOutsideReact('Ajouter') + ' ' + c.pseudo}>
                <Cadre image={c.image_perso ?? undefined} taille={56} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText noTranslate style={s.offNom} numberOfLines={1}>{c.pseudo}</AppText>
                  <AppText noTranslate style={s.offPerso} numberOfLines={2}>{c.message_perso ?? ''}</AppText>
                  <AppText style={s.offBouton}>{ajoutEnCours === c.id ? 'Ajout…' : c.genre === 'equipe' ? 'Ajouter et écrire' : 'Ajouter'}</AppText>
                </View>
              </PressableDoux>
            ))}
          </View>
        </View>
      ) : null}

      {/* 17 novembre 2026 (Houari) : un rappel doux de sauvegarder, pour ne rien perdre (jamais obligatoire) */}
      {rappelSauvegarde ? (
        <PressableDoux onPress={() => aller('/messenger/sauvegarde')} style={s.info} accessibilityRole="button">
          <Ionicons name="cloud-upload-outline" size={22} color={M.accent} />
          <AppText style={[s.lien, { flex: 1 }]}>Tes messages ne sont que sur ce téléphone. Fais une sauvegarde pour ne rien perdre.</AppText>
        </PressableDoux>
      ) : null}

      {/* 16 novembre 2026 (maquette v9, écran 6) : les invitations à rejoindre un groupe */}
      {m.invitationsGroupe.map((x) => (
        <View key={x.id} style={s.demande}>
          <Cadre image={x.profil?.image_perso} taille={40} />
          <AppText style={{ flex: 1, fontSize: 15, color: M.encre, ...P() }} numberOfLines={3}>
            <AppText noTranslate style={{ fontWeight: '800', ...P() }}>{x.profil?.pseudo ?? '…'}</AppText>{` t'invite dans `}<AppText noTranslate style={{ fontWeight: '800', ...P() }}>{x.titre ?? tOutsideReact('un groupe')}</AppText>{` · ${x.nb_membres} membre${x.nb_membres > 1 ? 's' : ''}`}
          </AppText>
          <Xb label="Refuser" onPress={() => void repondreInvitation(x.id, false)} />
          <Xb label="Rejoindre" fort onPress={() => void repondreInvitation(x.id, true)} />
        </View>
      ))}

      {/* onglets à gauche, liste à droite */}
      <View style={s.corps}>
        <View style={s.vtabs}>
          {/* 14 novembre 2026 : chaque onglet a son rôle (avant, deux ouvraient la même chose) */}
          <PressableDoux style={s.vtab} onPress={() => aller('/messenger/groupe')} accessibilityLabel="Groupes"><Ionicons name="people" size={20} color="#4F86C9" /></PressableDoux>
          <PressableDoux style={s.vtab} onPress={() => aller('/messenger/profil')} accessibilityLabel="Mon profil et mon image"><Image source={EMOS.sourire} style={{ width: 24, height: 24 }} /></PressableDoux>
          <PressableDoux style={s.vtab} onPress={() => versDerniere('activites')} accessibilityLabel="Activités"><Image source={EMOS.coeur} style={{ width: 24, height: 24 }} /></PressableDoux>
          <PressableDoux style={s.vtab} onPress={() => versDerniere('jeux')} accessibilityLabel="Jeux"><Ionicons name="game-controller" size={20} color="#4F86C9" /></PressableDoux>
          <PressableDoux style={s.vtab} onPress={() => aller('/messenger/nouveautes')} accessibilityLabel="Nouveautés"><Ionicons name="notifications" size={20} color="#F2C14E" /></PressableDoux>
        </View>
        <Modal visible={premierCollegue} transparent animationType="fade" onRequestClose={() => setPremierCollegue(false)}>
          <View style={s.pcVoile}>
            <View style={s.pcBoite}>
              <View style={{ alignItems: 'center' }}><Sticker nom="bulle" taille={84} /></View>
              <AppText style={s.pcTitre}>Ajoute ton premier collègue</AppText>
              <AppText style={s.pcTexte}>Yoroi Chat prend vie avec tes collègues : qui est dispo ce soir, le planning, les fiches à partager.</AppText>
              <Bouton label="Inviter un collègue" icone="paper-plane" onPress={() => { setPremierCollegue(false); void inviterCollegue(moi.code_ami); }} />
              <Bouton label="Créer le groupe de mon service ou de ma promo" ton="clair" icone="people" onPress={() => { setPremierCollegue(false); aller('/messenger/groupe'); }} />
              <Bouton label="J'ai un code" ton="clair" icone="qr-code-outline" onPress={() => { setPremierCollegue(false); aller('/messenger/ajouter'); }} />
              <PressableDoux onPress={() => setPremierCollegue(false)} hitSlop={10} style={{ alignSelf: 'center', paddingVertical: 6 }} accessibilityRole="button">
                <AppText style={s.pcPlusTard}>Plus tard</AppText>
              </PressableDoux>
            </View>
          </View>
        </Modal>
        <ScrollView style={s.liste} contentContainerStyle={{ paddingBottom: 10 }}>
          {m.contacts.length === 0 && groupes.length === 0 ? (
            <View style={{ padding: 14, gap: 10 }}>
              <AppText style={s.vide}>Ajoute tes collègues avec leur code ami. Le tien : <AppText noTranslate style={{ fontWeight: '900', color: M.encre }}>{moi.code_ami}</AppText></AppText>
              <AppText style={s.vide}>Pour essayer tout de suite, ajoute le robot de test avec le code <AppText noTranslate style={{ fontWeight: '900', color: M.encre }}>ROBOT1</AppText>.</AppText>
            </View>
          ) : null}
          {/* 18 novembre 2026 : tant qu'on n'a aucun vrai collègue dans ses contacts, on propose de l'inviter */}
          {!q && !m.contacts.some((c) => c.id !== ROBOT_ID && c.id !== equipeId) ? (
            <PressableDoux onPress={() => void inviterCollegue(moi.code_ami)} style={s.invite} accessibilityRole="button">
              <Ionicons name="paper-plane" size={22} color="#FFFFFF" />
              <View style={{ flex: 1 }}>
                <AppText style={s.inviteTitre}>Invite ton binôme</AppText>
                <AppText style={s.inviteTxt}>Yoroi Chat, c'est mieux à plusieurs. Envoie-lui l'app et ton code en un geste.</AppText>
              </View>
            </PressableDoux>
          ) : null}
          {/* 1er décembre 2026 (Houari) : tant qu'on n'a aucun groupe, on propose celui du service ou de la promo */}
          {!q && groupes.length === 0 ? (
            <PressableDoux onPress={() => aller('/messenger/groupe')} style={[s.invite, s.inviteGroupe]} accessibilityRole="button">
              <Ionicons name="people" size={22} color="#FFFFFF" />
              <View style={{ flex: 1 }}>
                <AppText style={s.inviteTitre}>Crée le groupe de ton service</AppText>
                <AppText style={s.inviteTxt}>Ou de ta promo. Partage le code, et tout le monde se retrouve au même endroit.</AppText>
              </View>
            </PressableDoux>
          ) : null}
          {trouves.length ? (
            <View>
              <View style={s.grp}>
                <Ionicons name="chatbubbles-outline" size={13} color={M.encre2} />
                <AppText style={s.grpTxt}>Messages ({trouves.length})</AppText>
              </View>
              {trouves.slice(0, 20).map((x) => {
                const c = m.convs.find((y) => y.id === x.conversation_id);
                const nom = c ? (c.type === 'groupe' ? c.titre ?? '' : c.autre?.pseudo ?? '') : '';
                return (
                  <PressableDoux key={x.id} onPress={() => aller(`/messenger/conversation/${x.conversation_id}`)} style={({ pressed }) => [s.ct, pressed && { backgroundColor: M.teinte }]}>
                    <View style={{ flex: 1 }}>
                      <AppText noTranslate style={s.ctNom} numberOfLines={1}>{nom} · {new Date(x.cree_le).toLocaleDateString()}</AppText>
                      <AppText noTranslate style={s.ctPm} numberOfLines={2}>{x.corps}</AppText>
                    </View>
                  </PressableDoux>
                );
              })}
            </View>
          ) : null}
          {categories.map((cat) => {
            const liste = contacts.filter((c) => c.categorie === cat && !estArchive(c));
            const enl = liste.filter((c) => enLigne(c, m.presence));
            const tri0 = triNom ? [...liste].sort((a, b) => a.pseudo.localeCompare(b.pseudo)) : [...enl, ...liste.filter((c) => !enLigne(c, m.presence))];
            const tri = [...tri0.filter(estEpingle), ...tri0.filter((c) => !estEpingle(c))];
            const replie = !!replies[cat];
            return (
              <View key={cat}>
                <PressableDoux onPress={() => setReplies({ ...replies, [cat]: !replie })} onLongPress={() => menuCategorie(cat)} delayLongPress={350} style={({ pressed }) => [s.grp, pressed && s.grpAppui]} accessibilityHint="Appui long pour renommer ou supprimer">
                  <Ionicons name={replie ? 'caret-forward' : 'caret-down'} size={12} color={M.encre2} />
                  <AppText noTranslate style={[s.grpTxt, { flex: 1 }]} numberOfLines={1}>{cat} ({enl.length}/{liste.length})</AppText>
                  <PressableDoux onPress={() => menuCategorie(cat)} hitSlop={8} accessibilityLabel={`Gérer la catégorie ${cat}`}><Ionicons name="ellipsis-horizontal" size={16} color={M.pale} /></PressableDoux>
                </PressableDoux>
                {replie ? null : liste.length === 0 ? <AppText style={s.glisse}>Glisse un contact dans ce groupe</AppText> : tri.map((c) => {
                  const on = enLigne(c, m.presence);
                  const st = statutDe(c, m.presence);
                  const conv = directs[c.id];
                  return (
                    <PressableDoux key={c.id} onPress={() => ouvrir(c)} onLongPress={() => menuContact(c)} delayLongPress={350} style={({ pressed }) => [s.ct, !!convActive && directs[c.id]?.id === convActive && s.ctActif, pressed && { backgroundColor: M.teinte }]}>
                      {/* 15 novembre 2026 : un message pas lu de ce contact, la ligne s'allume en orange */}
                      <FlashOrange actif={!!conv?.nonLus} cle={conv?.nonLus} rayon={6} />
                      {/* 16 novembre 2026 (Houari) : la photo du contact à côté de son nom, avec son statut en petit */}
                      <View>
                        <Cadre image={c.image_perso} taille={38} statutId={st} enLigne={on} />
                        <View style={{ position: 'absolute', right: -4, bottom: -3 }}><IconeStatut statutId={st} enLigne={on} taille={14} /></View>
                      </View>
                      {/* 16 novembre 2026 (Houari) : le nom, puis le message perso en entier (on le fait glisser
                          sur le côté s'il est long), puis ce qu'il écoute sur une ligne à part */}
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <AppText noTranslate style={[s.ctLigne, { flex: 0, flexShrink: 1, flexBasis: 'auto' }]} numberOfLines={1}>
                            <AppText noTranslate style={[s.ctNom, !on && { color: M.pale }]}>{c.pseudo}</AppText>
                            {on && st !== 'en_ligne' ? <AppText style={s.ctSt}> ({libelleStatut(st)})</AppText> : null}
                            {!on ? <AppText style={s.ctSt}>{m.joignables.includes(c.id) ? ' (Sur mobile)' : ' (Hors ligne)'}</AppText> : null}
                          </AppText>
                          {/* 16 novembre 2026 : badge « Officiel » (équipe YOROI) ou « Robot », impossible à imiter */}
                          <BadgeCompte id={c.id} petit />
                          {conv?.moi?.epinglee ? <Ionicons name="pin" size={13} color={M.pale} style={{ marginLeft: 4 }} accessibilityLabel="Épinglée" /> : null}
                          {api.enSourdine(conv) ? <Ionicons name="notifications-off" size={13} color={M.pale} style={{ marginLeft: 4 }} accessibilityLabel="En sourdine" /> : null}
                        </View>
                        {c.message_perso ? (
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 12 }}>
                            <PressableDoux onPress={() => ouvrir(c)} onLongPress={() => menuContact(c)} delayLongPress={350}>
                              <AppText noTranslate style={s.ctPm} numberOfLines={1}>{c.message_perso.replace(/:[a-z]+:/g, '')}</AppText>
                            </PressableDoux>
                          </ScrollView>
                        ) : null}
                        {c.ecoute ? (
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 12 }}>
                            <PressableDoux onPress={() => ouvrir(c)} onLongPress={() => menuContact(c)} delayLongPress={350}>
                              <AppText noTranslate style={s.ctEcoute} numberOfLines={1}>♫ {c.ecoute}</AppText>
                            </PressableDoux>
                          </ScrollView>
                        ) : null}
                      </View>
                      {ouverture === c.id ? <ActivityIndicator color={M.accent} /> : conv?.nonLus ? <View style={s.badge}><AppText style={s.badgeTxt}>{conv.nonLus}</AppText></View> : null}
                    </PressableDoux>
                  );
                })}
              </View>
            );
          })}
          {!q ? (
            <PressableDoux onPress={() => creerCategorie()} style={s.nouvCat} accessibilityRole="button">
              <Ionicons name="add-circle-outline" size={16} color={M.lien} />
              <AppText style={s.nouvCatTxt}>Créer une catégorie</AppText>
            </PressableDoux>
          ) : null}
          {groupes.length > 0 ? (
            <View>
              <PressableDoux onPress={() => setReplies({ ...replies, __groupes: !replies.__groupes })} style={s.grp}>
                <Ionicons name={replies.__groupes ? 'caret-forward' : 'caret-down'} size={12} color={M.encre2} />
                <AppText style={s.grpTxt}>Groupes ({groupes.length})</AppText>
              </PressableDoux>
              {replies.__groupes ? null : groupes.map((g) => (
                <LigneGroupe key={g.id} g={g} />
              ))}
            </View>
          ) : null}
          {groupesArchives.length + contacts.filter(estArchive).length > 0 ? (
            <View>
              <PressableDoux onPress={() => setReplies({ ...replies, __archives: !replies.__archives })} style={s.grp}>
                <Ionicons name={replies.__archives ? 'caret-down' : 'caret-forward'} size={12} color={M.encre2} />
                <Ionicons name="archive-outline" size={14} color={M.encre2} />
                <AppText style={s.grpTxt}>Archivées ({groupesArchives.length + contacts.filter(estArchive).length})</AppText>
              </PressableDoux>
              {replies.__archives ? (
                <>
                  {contacts.filter(estArchive).map((c) => (
                    <PressableDoux key={c.id} onPress={() => ouvrir(c)} onLongPress={() => menuContact(c)} delayLongPress={350} style={({ pressed }) => [s.ct, !!convActive && directs[c.id]?.id === convActive && s.ctActif, pressed && { backgroundColor: M.teinte }]}>
                      <Cadre image={c.image_perso} taille={30} statutId={statutDe(c, m.presence)} enLigne={enLigne(c, m.presence)} />
                      <AppText noTranslate style={[s.ctNom, { flex: 1 }]} numberOfLines={1}>{c.pseudo}</AppText>
                      {directs[c.id]?.nonLus ? <View style={s.badge}><AppText style={s.badgeTxt}>{directs[c.id].nonLus}</AppText></View> : null}
                    </PressableDoux>
                  ))}
                  {groupesArchives.map((g) => <LigneGroupe key={g.id} g={g} />)}
                </>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </View>

      <View style={s.ajouterLigne}>
        <PressableDoux onPress={() => aller('/messenger/ajouter')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="person-add" size={19} color="#3FB54A" />
          <AppText style={s.lien}>Ajouter un contact</AppText>
        </PressableDoux>
        <PressableDoux onPress={() => aller('/messenger/favoris' as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' }} accessibilityLabel="Favoris">
          <Ionicons name="star" size={18} color="#F2C14E" />
          <AppText style={s.lien}>Favoris</AppText>
        </PressableDoux>
        <PressableDoux onPress={() => aller('/messenger/groupe')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 16 }}>
          <Ionicons name="people" size={19} color="#4F86C9" />
          <AppText style={s.lien}>Groupe</AppText>
        </PressableDoux>
      </View>
      <View style={s.pied}>
        <Image source={EMOS.etoile} style={{ width: 30, height: 30 }} />
        <View style={{ flex: 1 }}>
          <AppText style={s.piedTitre}>Ton code ami : <AppText noTranslate style={s.piedTitre}>{moi.code_ami}</AppText></AppText>
          <AppText style={s.piedTxt}>Donne-le à tes collègues pour qu'ils t'ajoutent.</AppText>
        </View>
        <PressableDoux onPress={() => void inviterCollegue(moi.code_ami)} style={s.inviteBtn} accessibilityRole="button" accessibilityLabel="Inviter un collègue">
          <Ionicons name="paper-plane" size={15} color="#FFFFFF" />
          <AppText style={s.inviteBtnTxt}>Inviter</AppText>
        </PressableDoux>
      </View>

      <Taches items={ouvertes.map((c) => ({
        id: c.id,
        titre: c.type === 'groupe' ? c.titre ?? '' : `${c.autre?.pseudo ?? ''} · ${tOutsideReact('Conversation')}`,
        clignote: c.nonLus > 0,
        onPress: () => aller(`/messenger/conversation/${c.id}`),
      }))} />

      {/* le nom d'une catégorie */}
      <Modal visible={!!saisieCat} transparent animationType="none" onRequestClose={() => setSaisieCat(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <PressableDoux style={[s.voile, { justifyContent: 'center', paddingTop: 0 }]} onPress={() => setSaisieCat(null)}>
            <PressableDoux style={s.boiteCat} onPress={() => {}}>
              <AppText style={s.boiteCatTitre}>{saisieCat?.titre}</AppText>
              <TextInput
                value={saisieCat?.valeur ?? ''}
                onChangeText={(t) => setSaisieCat((x) => (x ? { ...x, valeur: t.slice(0, LONGUEUR_MAX) } : x))}
                placeholder={tOutsideReact("Collègues, Promo, Famille…")}
                placeholderTextColor={M.pale}
                style={s.champCat}
                autoFocus
                maxLength={LONGUEUR_MAX}
                returnKeyType="done"
                onSubmitEditing={() => { const n = nettoyer(saisieCat?.valeur ?? ''); if (n && saisieCat) { const ok = saisieCat.ok; setSaisieCat(null); ok(n); } }}
              />
              <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
                <Xb label="Annuler" onPress={() => setSaisieCat(null)} />
                <Xb label="OK" fort onPress={() => { const n = nettoyer(saisieCat?.valeur ?? ''); if (n && saisieCat) { const ok = saisieCat.ok; setSaisieCat(null); ok(n); } }} />
              </View>
            </PressableDoux>
          </PressableDoux>
        </KeyboardAvoidingView>
      </Modal>

      {/* menu des statuts (maquette, écran 4) */}
      <Modal visible={menuStatut} transparent animationType="none" onRequestClose={() => setMenuStatut(false)}>
        <PressableDoux style={s.voile} onPress={() => setMenuStatut(false)}>
          <View style={s.menu}>
            {STATUTS.map((st, k) => {
              const choisi = moi.statut === st.id;
              const note = st.id === 'au_dechoc' ? 'sans wizz' : st.id === 'en_garde' || st.id === 'pause_cafe' ? 'soignant' : '';
              return (
                <View key={st.id}>
                  {st.id === 'en_garde' || st.id === 'hors_ligne' ? <View style={s.menuSep} /> : null}
                  <PressableDoux onPress={() => changerStatut(st.id)} style={[s.menuLigne, choisi && { backgroundColor: '#316AC5' }]}>
                    <IconeStatut statutId={st.id} enLigne={st.id !== 'hors_ligne'} />
                    <AppText style={[s.menuTxt, choisi && { color: '#FFFFFF' }]}>{libelleStatut(st.id)}</AppText>
                    {note ? <AppText style={[s.menuNote, choisi && { color: '#FFFFFF' }]}>{note}</AppText> : null}
                  </PressableDoux>
                  {k === STATUTS.length - 1 ? (
                    <PressableDoux onPress={async () => { setMenuStatut(false); await api.deconnexion(); }} style={s.menuLigne}>
                      <IconeStatut enLigne={false} />
                      <AppText style={s.menuTxt}>Se déconnecter</AppText>
                    </PressableDoux>
                  ) : null}
                  {__DEV__ && k === STATUTS.length - 1 && m.contacts.some((c) => c.id === ROBOT_ID) ? (
                    <PressableDoux onPress={() => { setMenuStatut(false); m.simulerConnexion(); }} style={s.menuLigne}>
                      <Ionicons name="flash-outline" size={18} color="#2F6FD6" />
                      <AppText style={s.menuTxt}>Simuler une connexion (robot)</AppText>
                    </PressableDoux>
                  ) : null}
                  {__DEV__ && k === STATUTS.length - 1 && m.contacts.some((c) => c.id === ROBOT_ID) ? (
                    <PressableDoux onPress={() => { setMenuStatut(false); m.basculerSimulation(); }} style={s.menuLigne}>
                      <Ionicons name={m.simulation ? 'stop-circle-outline' : 'play-circle-outline'} size={18} color={m.simulation ? '#E04646' : '#2F6FD6'} />
                      <AppText style={s.menuTxt}>{m.simulation ? 'Arrêter la simulation' : 'Simulation toutes les 5 secondes'}</AppText>
                    </PressableDoux>
                  ) : null}
                </View>
              );
            })}
          </View>
        </PressableDoux>
      </Modal>
    </Fenetre>
  );
}

/** 8 décembre 2026 (groupes, étape 4) : les logos des apps d'où viennent les groupes */
const LOGO_YOROI = require('@/assets/logo d\'app/yoroi-logo2.png');
const LOGO_INRO = require('@/assets/stickers/inro.webp');

const s = vivants(() => ({
  logoGroupe: { width: 20, height: 20, borderRadius: 6 },
  ecoute: { ...P(), fontSize: 14.5, color: '#3A7BD5', flexShrink: 1 },
  ctEcoute: { ...P(), fontSize: 14, color: '#3A7BD5' },
  sociaux: { gap: 10, alignSelf: 'stretch' },
  social: { minHeight: 52, borderRadius: R(14), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 16 },
  socialApple: { backgroundColor: '#000000' },
  socialGoogle: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8DCE6' },
  socialTxt: { ...P(), fontSize: 17, fontWeight: '700' },
  ouLigne: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  ouTrait: { flex: 1, height: 1, backgroundColor: M.bord },
  ouTxt: { ...P(), fontSize: 13, color: M.pale },
  style: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: R(14), borderWidth: 2, borderColor: M.bord, backgroundColor: M.surface },
  styleTxt: { ...P(), fontSize: 15, fontWeight: '800', color: M.encre },
  profil: { flexDirection: 'row', gap: 14, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: H.bulles ? 'transparent' : M.panneau, borderBottomWidth: H.bulles ? 0 : 1, borderBottomColor: M.sep },
  ligneNom: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  moiStatut: { ...P(), fontSize: 16, color: M.encre2 },
  icobar: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 },
  icoPaire: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  icoTxt: { ...P(), fontSize: 15, color: M.encre },
  rech: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: H.bulles ? 'transparent' : M.fond2, borderBottomWidth: H.bulles ? 0 : 1, borderBottomColor: M.sep },
  champRech: { ...P(), flex: 1, height: H.bulles ? 42 : 38, borderWidth: H.bulles ? 0 : 1, borderColor: M.bord, borderRadius: H.bulles ? 999 : 8, backgroundColor: H.bulles ? 'rgba(255,255,255,0.75)' : '#FFFFFF', paddingHorizontal: 12, fontSize: 16, color: M.encre, letterSpacing: 0 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8 },
  offCarte: { marginHorizontal: 10, marginVertical: 6, padding: 12, gap: 10, borderRadius: H.bulles ? 16 : 10, borderWidth: 1, borderColor: M.sep, backgroundColor: M.surface },
  offTitre: { ...P(), fontSize: 14, fontWeight: '800', color: M.encre },
  offTuile: { flexGrow: 1, flexBasis: 260, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: H.bulles ? 14 : 8, backgroundColor: M.doux },
  offNom: { ...P(), fontSize: 15, fontWeight: '800', color: M.encre },
  offPerso: { ...P(), fontSize: 12.5, color: M.encre2 },
  offBouton: { ...P(), fontSize: 13.5, fontWeight: '800', color: M.lien, marginTop: 2 },
  lien: { ...P(), fontSize: 16, color: M.lien, textDecorationLine: 'underline' },
  demande: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 10, marginBottom: 6, padding: 10, borderWidth: 1, borderColor: M.sep, borderRadius: H.bulles ? 16 : 10, backgroundColor: M.surface },
  corps: { flex: 1, flexDirection: 'row', borderTopWidth: H.bulles ? 0 : 1, borderTopColor: M.sep },
  vtabs: { width: 48, alignItems: 'center', gap: 10, paddingVertical: 12, backgroundColor: H.bulles ? 'transparent' : M.fond1, borderRightWidth: H.bulles ? 0 : 1, borderRightColor: M.sep },
  vtab: { width: 36, height: 36, borderRadius: H.bulles ? 12 : 8, borderWidth: 1, borderColor: H.bulles ? M.bord : M.sep, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#1E2A5A', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  liste: { flex: 1, backgroundColor: H.bulles ? 'rgba(255,255,255,0.45)' : M.panneau, borderTopLeftRadius: H.bulles ? 18 : 0 },
  grp: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 6 },
  cadreConnexion: { alignSelf: 'center', width: 130, height: 130, borderRadius: R(14), borderWidth: 1, borderColor: M.cadreBord, backgroundColor: '#EEF2F8', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', marginTop: 4 },
  statutConnexion: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  statutConnexionTxt: { ...P(), fontSize: 16, color: M.encre },
  grpAppui: { backgroundColor: H.bulles ? M.teinte : '#DCE8F8' },
  grpTxt: { ...P(), fontSize: 16.5, fontWeight: '700', color: M.encre },
  glisse: { ...P(), fontSize: 14.5, color: M.pale, paddingLeft: 28, paddingVertical: 4 },
  nouvCat: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 4 },
  nouvCatTxt: { ...P(), fontSize: 15, color: M.lien, textDecorationLine: 'underline' },
  boiteCat: { alignSelf: 'center', width: '100%', maxWidth: 420, backgroundColor: M.surface, borderRadius: H.bulles ? 22 : 10, padding: 18, gap: 12, shadowColor: '#1D2033', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  boiteCatTitre: { ...P(), fontSize: 18, fontWeight: '800', color: M.encre },
  champCat: { ...P(), height: 46, borderWidth: 1, borderColor: M.bord, borderRadius: H.bulles ? 14 : 8, backgroundColor: '#FFFFFF', paddingHorizontal: 12, fontSize: 16, color: M.encre, letterSpacing: 0 },
  ct: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 12, paddingVertical: 8, marginHorizontal: H.bulles ? 6 : 4, borderRadius: H.bulles ? 14 : 6 },
  ctLigne: { ...P(), flex: 1, fontSize: 16, color: M.encre },
  ctNom: { ...P(), fontSize: 16.5, fontWeight: '700', color: M.encre },
  officiel: { ...P(), fontSize: 13, fontWeight: '800', color: '#1E56B8' },
  ctSt: { ...P(), fontSize: 15.5, color: M.pale },
  ctPm: { ...P(), fontSize: 15, color: M.pale, fontStyle: 'italic' },
  invite: { flexDirection: 'row', alignItems: 'center', gap: 12, margin: 10, padding: 14, borderRadius: 14, backgroundColor: '#3FA35B' },
  inviteTitre: { ...P(), color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  inviteTxt: { ...P(), color: '#FFFFFF', fontSize: 13, marginTop: 2 },
  inviteGroupe: { backgroundColor: '#3A7BD5', marginTop: 0 },
  pcVoile: { flex: 1, backgroundColor: 'rgba(10,20,40,0.45)', justifyContent: 'center', padding: 22 },
  pcBoite: { alignSelf: 'center', width: '100%', maxWidth: 440, backgroundColor: M.surface, borderRadius: 20, padding: 20, gap: 12 },
  pcTitre: { ...P(), fontSize: 21, fontWeight: '800', color: M.encre, textAlign: 'center' },
  pcTexte: { ...P(), fontSize: 15, color: M.encre2, textAlign: 'center', lineHeight: 21 },
  pcPlusTard: { ...P(), fontSize: 15, color: M.encre2, fontWeight: '600' },
  inviteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#3FA35B' },
  inviteBtnTxt: { ...P(), color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  ajouterLigne: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: H.bulles ? 0 : 1, borderTopColor: M.sep, backgroundColor: H.bulles ? 'transparent' : M.panneau },
  pied: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 10, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 10, borderWidth: H.bulles ? 0 : 1, borderColor: H.bulles ? 'transparent' : '#F1E3B8', borderRadius: H.bulles ? 16 : 10, backgroundColor: H.bulles ? 'rgba(255,255,255,0.75)' : '#FFFBEF' },
  piedTitre: { ...P(), fontSize: 16, fontWeight: '700', color: M.encre },
  piedTxt: { ...P(), fontSize: 14.5, color: M.encre2 },
  menuSep: { height: 1, backgroundColor: M.sep, marginVertical: 4, marginHorizontal: 12 },
  menuTxt: { ...P(), flex: 1, fontSize: 17, color: M.encre },
  menuNote: { ...P(), fontSize: 13, color: M.pale },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  page: { padding: 20, gap: 16, paddingBottom: 48, ...COLONNE_LECTURE },
  stickers: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 6, marginTop: 6 },
  puce: { width: 34, height: 34, borderRadius: R(12), backgroundColor: M.teinte, alignItems: 'center', justifyContent: 'center' },
  erreur: { ...P(), color: M.danger, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  section: { ...P(), fontSize: 12.5, fontWeight: '800', letterSpacing: 1.2, color: M.encre2, marginTop: 4 },
  images: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  imageCase: { padding: 4, borderRadius: R(18), borderWidth: 2, borderColor: 'transparent' },
  coche: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  case: { width: 26, height: 26, borderRadius: R(8), borderWidth: 2, borderColor: M.pale, alignItems: 'center', justifyContent: 'center' },
  ajout: { width: 40, height: 40, borderRadius: R(20), backgroundColor: H.retro ? 'rgba(255,255,255,0.22)' : M.accent, borderWidth: H.retro ? 1 : 0, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  moiPseudo: { ...P(), fontSize: 19, fontWeight: '700', color: M.encre, flexShrink: 1 },
  moiPerso: { ...P(), fontSize: 15, color: M.encre2 },
  statutPill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: R(999), backgroundColor: M.doux },
  pastille: { width: 10, height: 10, borderRadius: R(5) },
  statutTxt: { ...P(), fontSize: 14, fontWeight: '800', color: M.encre },
  rappel: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: R(14), backgroundColor: M.rappelFond },
  rappelTxt: { ...P(), fontSize: 14.5, fontWeight: '800', color: M.rappelTexte },
  sectionTete: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 8 },
  sectionTitre: { ...P(), fontSize: 16, fontWeight: '900', color: M.encre },
  sectionCompte: { ...P(), fontSize: 15, fontWeight: '700', color: M.pale },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 9, borderRadius: R(16) },
  groupeIc: { width: 46, height: 46, borderRadius: R(16), backgroundColor: M.teinte, alignItems: 'center', justifyContent: 'center' },
  nom: { ...P(), fontSize: 16.5, fontWeight: '800', color: M.encre },
  perso: { ...P(), fontSize: 13.5, color: M.encre2 },
  ctActif: { backgroundColor: M.teinte, borderLeftWidth: 3, borderLeftColor: M.lien },
  apercuBandeau: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#2A3C8A' },
  apercuTxt: { ...P(), flex: 1, fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  vide: { ...P(), fontSize: 14.5, color: M.encre2, paddingHorizontal: 10, paddingBottom: 10 },
  badge: { minWidth: 24, height: 24, borderRadius: R(12), backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 },
  badgeTxt: { ...P(), color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  mini: { width: 38, height: 38, borderRadius: R(19), alignItems: 'center', justifyContent: 'center' },
  // 21 novembre 2026 (Houari) : le menu des statuts au centre, à taille de fenêtre, même sur iPad et Mac
  voile: { flex: 1, backgroundColor: 'rgba(20,24,45,0.35)', justifyContent: 'center', paddingHorizontal: 24 },
  menu: { alignSelf: 'center', width: '100%', maxWidth: 380, backgroundColor: M.surface, borderRadius: H.bulles ? 22 : 10, paddingVertical: 6, overflow: 'hidden', shadowColor: '#1D2033', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
  menuLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, marginHorizontal: 6, borderRadius: H.bulles ? 14 : 6 },
  rienOuvert: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  rienCarte: { alignItems: 'center', gap: 12, paddingHorizontal: 32, paddingVertical: 28, maxWidth: 420, borderRadius: H.bulles ? 26 : 12, backgroundColor: H.bulles ? 'rgba(255,255,255,0.7)' : M.panneau, borderWidth: H.bulles ? 0 : 1, borderColor: M.sep },
}));
