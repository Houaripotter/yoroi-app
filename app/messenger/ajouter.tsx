/**
 * app/messenger/ajouter.tsx : ajouter un contact, créer ou rejoindre un groupe
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import { Bouton, Carte, Champ, Ecran, Entete, M, Sticker, Texte } from '@/components/messenger/ui';
import { vivants, R, P } from '@/components/messenger/habillage';
import { dialogue } from '@/components/messenger/Dialogue';
import { tg } from '@/utils/i18n';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

/** Le code reçu par un lien d'invitation, gardé le temps de créer son profil */
export const CLE_CODE_LIEN = 'inro_chat_code_lien';

export default function Ajouter() {
  const m = useMessenger();
  const [code, setCode] = useState('');
  const [mot, setMot] = useState('');
  const [titre, setTitre] = useState('');
  const [genre, setGenre] = useState<'promo' | 'service' | 'autre'>('promo');
  const [codeGroupe, setCodeGroupe] = useState('');
  const [charge, setCharge] = useState<string | null>(null);
  const [info, setInfo] = useState<{ ok: boolean; t: string } | null>(null);

  // 15 novembre 2026 (Houari) : le message de résultat est en haut de la page, on y remonte pour qu'il soit vu
  const defile = useRef<ScrollView>(null);
  const faire = async (cle: string, f: () => Promise<void>) => {
    setCharge(cle); setInfo(null);
    try { await f(); } catch (e) { const r = api.raisonErreur(e); setInfo({ ok: false, t: r }); if (cle === 'ami') dialogue('Demande non envoyée', r, [{ text: 'OK' }], 'alert-circle'); } finally { setCharge(null); defile.current?.scrollTo({ y: 0, animated: true }); }
  };

  const [scan, setScan] = useState(false);
  const [scanMsg, setScanMsg] = useState('');
  const dejaLu = useRef(false);
  const [perm, demanderPerm] = useCameraPermissions();
  const ouvrirScan = async () => {
    if (!perm?.granted) {
      const r = await demanderPerm();
      if (!r.granted) { setInfo({ ok: false, t: 'Autorise la caméra dans les réglages pour scanner un code.' }); return; }
    }
    dejaLu.current = false; setScanMsg('');
    setScan(true);
  };
  // 15 novembre 2026 (Houari) : une vraie fenêtre qui dit à qui la demande est partie
  const envoyerDemande = async (c: string) => {
    const pseudo = await api.demanderParCode(c, mot);
    setCode(''); setMot('');
    setInfo({ ok: true, t: 'Demande envoyée.' });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    dialogue(
      pseudo ? `Demande envoyée à ${pseudo}` : 'Demande envoyée',
      pseudo ? `${pseudo} doit maintenant l'accepter. Tu seras en contact dès que la demande sera acceptée.` : "Ton collègue doit maintenant l'accepter.",
      [{ text: 'Super' }],
      'person-add',
    );
  };

  // 15 novembre 2026 (Houari) : le scan envoie directement la demande, et dit clairement ce qui se passe.
  // Avant, il remplissait seulement le champ, et le message restait caché en haut de la page.
  const lu = (data: string) => {
    if (dejaLu.current) return;
    // 17 novembre 2026 (Houari) : les QR portent « INROCHAT: », les anciens « INROMSN: » restent lus
    const c = data.trim().toUpperCase().replace(/^(INROCHAT|INROMSN):/, '');
    if (!/^[0-9A-Z]{6}$/.test(c)) { setScanMsg("Ce QR code n'est pas un code Yoroi Chat."); return; }
    dejaLu.current = true;
    setScan(false);
    void Haptics.selectionAsync();
    if (c === m.moi?.code_ami) { setInfo({ ok: false, t: "C'est ton propre code : scanne celui de ton collègue." }); defile.current?.scrollTo({ y: 0, animated: true }); return; }
    setCode(c);
    // 16 novembre 2026 (Houari) : d'abord « Ajouter Karim ? » avec son nom, puis la demande part
    void faire('ami', async () => {
      const qui = await api.apercuCodeAmi(c);
      if (!qui) { dialogue('Code introuvable', 'Ce code ne correspond à personne, ou cette personne n’accepte pas de demande.', [{ text: 'OK' }], 'alert-circle'); return; }
      dialogue(
        `Ajouter ${qui.pseudo} ?`,
        `Veux-tu envoyer une demande d'ajout à ${qui.pseudo} ? Tu seras en contact dès qu'elle sera acceptée.`,
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Ajouter', onPress: () => void faire('ami', async () => { await envoyerDemande(c); }) },
        ],
        'person-add',
      );
    });
  };

  // 1er décembre 2026 (Houari) : le lien d'invitation inro-app.fr/ami?c=CODE ouvre ici avec le code.
  // Sans profil Yoroi Chat, le code est gardé et repris juste après l'inscription.
  const { code: codeLien } = useLocalSearchParams<{ code?: string }>();
  const lienTraite = useRef(false);
  useEffect(() => {
    const c = String(codeLien ?? '').trim().toUpperCase();
    if (lienTraite.current || !/^[0-9A-Z]{6}$/.test(c)) return;
    lienTraite.current = true;
    if (!m.moi) {
      void AsyncStorage.setItem(CLE_CODE_LIEN, c).catch(() => undefined);
      router.replace('/messenger');
      return;
    }
    lu(c);
  }, [codeLien, m.moi]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Ecran>
      <Entete titre="Ajouter" />
      <Modal visible={scan} animationType="none" onRequestClose={() => setScan(false)}>
        <View style={{ flex: 1, backgroundColor: '#000000' }}>
          {scan ? <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={(r) => lu(r.data)} /> : null}
          <View style={s.scanBas}>
            <AppText style={s.scanTxt}>{scanMsg || 'Vise le QR code de ton collègue'}</AppText>
            <Bouton label="Annuler" ton="clair" onPress={() => setScan(false)} />
          </View>
        </View>
      </Modal>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView ref={defile} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          {info ? <AppText style={[s.info, { color: info.ok ? '#15803D' : M.danger }]}>{info.t}</AppText> : null}

          <Carte style={{ gap: 12, alignItems: 'center' }}>
            {/* 14 novembre 2026 : un vrai QR code, que le collègue scanne avec « Scanner un code » */}
            {m.moi?.code_ami ? (
              <View style={s.qr}><QRCode value={`INROCHAT:${m.moi.code_ami}`} size={150} color="#000000" backgroundColor="#FFFFFF" /></View>
            ) : <Sticker nom="qr_code" taille={64} />}
            <AppText style={s.h}>Ton code ami</AppText>
            <AppText noTranslate style={s.code}>{m.moi?.code_ami}</AppText>
            <Bouton label="Partager mon code" ton="clair" icone="share-outline" style={{ alignSelf: 'stretch' }}
              onPress={() => void Share.share({ message: tg('Ajoute-moi sur Yoroi Chat avec mon code : {0}', m.moi?.code_ami ?? '') })} />
          </Carte>

          <Carte style={{ gap: 12 }}>
            <AppText style={s.h}>Ajouter un contact</AppText>
            <Bouton label="Scanner son QR code" ton="clair" icone="qr-code-outline" onPress={() => void ouvrirScan()} />
            <Champ label="Son code ami" value={code} onChangeText={(t) => setCode(t.toUpperCase().slice(0, 6))} autoCapitalize="characters" placeholder="AB12CD" />
            <Champ label="Un petit mot (facultatif)" value={mot} onChangeText={(t) => setMot(t.slice(0, 120))} placeholder="C'est Hana, de la promo 2027" />
            <Bouton label="Envoyer la demande" icone="person-add" disabled={code.length < 6} chargement={charge === 'ami'}
              onPress={() => faire('ami', async () => { await envoyerDemande(code); })} />
          </Carte>

          <Carte style={{ gap: 12 }}>
            <AppText style={s.h}>Créer un groupe</AppText>
            <Champ label="Nom du groupe" value={titre} onChangeText={(t) => setTitre(t.slice(0, 60))} placeholder="Promo 2027 · IFSI" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['promo', 'service', 'autre'] as const).map((g) => (
                <PressableDoux key={g} onPress={() => { void Haptics.selectionAsync(); setGenre(g); }} style={[s.choix, genre === g && { borderColor: M.accent, backgroundColor: M.teinte }]}>
                  <Sticker nom={g === 'promo' ? 'diplome' : g === 'service' ? 'ambulance' : 'bulle'} taille={36} />
                  <AppText style={[s.choixTxt, genre === g && { color: M.accent }]}>{g === 'promo' ? 'Promo' : g === 'service' ? 'Service' : 'Autre'}</AppText>
                </PressableDoux>
              ))}
            </View>
            <Bouton label="Créer le groupe" icone="people" disabled={titre.trim().length < 2} chargement={charge === 'groupe'}
              onPress={() => faire('groupe', async () => { const id = await api.creerGroupe(titre, genre); await m.rafraichir(); router.replace(`/messenger/conversation/${id}`); })} />
          </Carte>

          <Carte style={{ gap: 12 }}>
            <AppText style={s.h}>Rejoindre un groupe</AppText>
            <Champ label="Code d'invitation" value={codeGroupe} onChangeText={(t) => setCodeGroupe(t.toUpperCase().slice(0, 6))} autoCapitalize="characters" placeholder="PR2027" />
            <Bouton label="Rejoindre" icone="enter-outline" disabled={codeGroupe.length < 6} chargement={charge === 'rejoindre'}
              onPress={() => faire('rejoindre', async () => { const id = await api.rejoindreGroupe(codeGroupe); await m.rafraichir(); router.replace(`/messenger/conversation/${id}`); })} />
          </Carte>
          <Texte centre pale>Le code d'un groupe se trouve en haut de sa conversation. Seuls les membres voient les messages.</Texte>
        </ScrollView>
      </KeyboardAvoidingView>
    </Ecran>
  );
}

const s = vivants(() => ({
  page: { padding: 16, gap: 14, paddingBottom: 48, ...COLONNE_LECTURE },
  info: { ...P(), fontSize: 15.5, fontWeight: '800', textAlign: 'center' },
  h: { ...P(), fontSize: 18, fontWeight: '900', color: M.encre },
  qr: { padding: 10, borderRadius: R(10), backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: M.bord },
  scanBas: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingBottom: 44, gap: 12, backgroundColor: 'rgba(0,0,0,0.55)' },
  scanTxt: { ...P(), fontSize: 17, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  code: { ...P(), fontSize: 34, fontWeight: '900', letterSpacing: 6, color: M.accent },
  choix: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: R(16), borderWidth: 2, borderColor: M.bord, backgroundColor: M.surface },
  choixTxt: { ...P(), fontSize: 14.5, fontWeight: '800', color: M.encre },
}));
