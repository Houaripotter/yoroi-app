/**
 * app/messenger/groupe.tsx : créer et rejoindre un groupe (maquette v9, écran 6)
 *
 * « Créer un groupe » : le nom, puis le code d'invitation donné par le serveur.
 * « Invitation » : avec un code, on voit le nom du groupe, son nombre de membres
 * et qui l'a créé, puis Plus tard ou Rejoindre.
 */
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Share, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@/components/IoniconsRTL';
import { AppText } from '@/components/AppText';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import { Fenetre, Panneau, Xb } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';
import { tg } from '@/utils/i18n';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

export default function Groupe() {
  const m = useMessenger();
  // pour : la conversation à deux d'où vient « Inviter » ; le code du groupe y part tout seul
  const p = useLocalSearchParams<{ code?: string; pour?: string }>();
  const [titre, setTitre] = useState('');
  const [cree, setCree] = useState<{ id: string; code: string } | null>(null);
  const [code, setCode] = useState((p.code ?? '').toUpperCase());
  const [apercu, setApercu] = useState<{ titre: string; membres: number; createur: string | null } | null>(null);
  const [erreur, setErreur] = useState('');
  const [charge, setCharge] = useState(false);

  const creer = async () => {
    setCharge(true); setErreur('');
    try {
      const id = await api.creerGroupe(titre.trim(), 'autre');
      await m.rafraichir();
      const conv = (await api.mesConversations()).find((c) => c.id === id);
      setCree({ id, code: conv?.code_invitation ?? '' });
      if (p.pour && conv?.code_invitation) {
        await api.envoyer(p.pour, 'texte', `Je t'invite dans mon groupe « ${titre.trim()} ». Dans la messagerie, touche Rejoindre un groupe et tape le code ${conv.code_invitation}`);
      }
    } catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };

  const voir = async () => {
    setCharge(true); setErreur(''); setApercu(null);
    try {
      const a = await api.apercuGroupe(code);
      if (!a) setErreur('Aucun groupe avec ce code.'); else setApercu(a);
    } catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };

  const rejoindre = async () => {
    setCharge(true); setErreur('');
    try { const id = await api.rejoindreGroupe(code); await m.rafraichir(); router.replace(`/messenger/conversation/${id}`); }
    catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };

  return (
    <Fenetre titre="Yoroi Chat">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          {erreur ? <AppText style={s.erreur}>{erreur}</AppText> : null}

          <Panneau icone={<Ionicons name="people" size={46} color="#6A9BE0" />} titre="Créer un groupe">
            <AppText style={s.texte}>Crée un groupe pour ton service ou ta promo. Tout le monde pourra discuter et s'organiser : dispos, alertes, plannings.</AppText>
            {cree ? (
              <>
                <View style={s.ligne}>
                  <AppText style={s.texte}>Code d'invitation</AppText>
                  <AppText noTranslate style={s.code}>{cree.code}</AppText>
                </View>
                <View style={s.boutons}>
                  <Xb label="Partager le code" onPress={() => void Share.share({ message: tg('Veux-tu rejoindre mon groupe « {0} » sur Yoroi Chat ? Code : {1}', titre.trim(), cree.code) })} />
                  <Xb label="Ouvrir" fort onPress={() => router.replace(`/messenger/conversation/${cree.id}`)} />
                </View>
              </>
            ) : (
              <>
                <TextInput value={titre} onChangeText={(t) => setTitre(t.slice(0, 60))} placeholder="PROMO 2026 2029" placeholderTextColor={M.pale} style={s.champ} />
                <AppText style={s.petit}>Le code d'invitation est donné à la création.</AppText>
                <View style={s.boutons}>
                  <Xb label="Annuler" onPress={() => router.back()} />
                  <Xb label={charge ? '…' : 'Créer'} fort onPress={() => { if (titre.trim().length >= 2 && !charge) void creer(); }} />
                </View>
              </>
            )}
          </Panneau>

          <Panneau icone={apercu ? <View style={s.lettre}><AppText noTranslate style={s.lettreTxt}>{apercu.titre.charAt(0).toUpperCase()}</AppText></View> : <Ionicons name="mail-open" size={34} color="#4F86C9" />} titre="Invitation">
            {apercu ? (
              <>
                <AppText style={s.question}>Veux-tu rejoindre mon groupe ?</AppText>
                <AppText noTranslate style={s.texte}>{apercu.titre} · {apercu.membres} membre{apercu.membres > 1 ? 's' : ''}</AppText>
                {apercu.createur ? <AppText noTranslate style={s.texte}>{apercu.createur}</AppText> : null}
                <View style={s.boutons}>
                  <Xb label="Plus tard" onPress={() => { setApercu(null); setCode(''); }} />
                  <Xb label="Rejoindre" fort onPress={() => { if (!charge) void rejoindre(); }} />
                </View>
              </>
            ) : (
              <>
                <AppText style={s.texte}>Un collègue t'a donné le code de son groupe ? Tape-le ici.</AppText>
                <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} autoCapitalize="characters" placeholder="CODE" placeholderTextColor={M.pale} style={[s.champ, { letterSpacing: 4, fontWeight: '800' }]} />
                <View style={s.boutons}>
                  <Xb label={charge ? '…' : 'Voir le groupe'} fort onPress={() => { if (code.length === 6 && !charge) void voir(); }} />
                </View>
              </>
            )}
          </Panneau>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  page: { padding: 16, gap: 18, paddingBottom: 48, ...COLONNE_LECTURE },
  erreur: { ...P(), color: M.danger, fontSize: 15.5, fontWeight: '700', textAlign: 'center' },
  texte: { ...P(), fontSize: 16.5, color: M.encre, lineHeight: 23 },
  petit: { ...P(), fontSize: 14, color: M.pale },
  question: { ...P(), fontSize: 20, color: '#1E56B8' },
  champ: { ...P(), height: 48, borderWidth: 1, borderColor: M.cadreBord, borderRadius: 3, paddingHorizontal: 12, fontSize: 17, color: M.encre, backgroundColor: '#FFFFFF' },
  ligne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { fontSize: 24, fontWeight: '900', letterSpacing: 4, color: '#1B4FB0', fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  boutons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  lettre: { width: 56, height: 56, borderRadius: 6, borderWidth: 2, borderColor: M.cadreBord, backgroundColor: '#6FC0DA', alignItems: 'center', justifyContent: 'center' },
  lettreTxt: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
}));
