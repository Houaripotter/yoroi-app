/**
 * app/messenger/infos/[id].tsx : les infos d'une conversation
 *
 * En groupe : le code d'invitation à partager, les membres en ligne et hors
 * ligne, quitter. À deux : signaler, bloquer.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { partagerFichier } from '@/lib/messenger/partagerFichier';
import { dialogue } from '@/components/messenger/Dialogue';
import { AppText } from '@/components/AppText';
import { tOutsideReact, tg } from '@/utils/i18n';
import { enLigne, statutDe, useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import * as Chiffre from '@/lib/messenger/chiffrement/messagerie';
import { SONS_CONTACT, choisirSonContact, jouer, sonDe, type Son } from '@/lib/messenger/sons';
import type { Profil } from '@/lib/messenger/types';
import { ProfilApercu } from '@/components/social/ProfilApercu';
import { Avatar, Bouton, Carte, Ecran, Entete, M } from '@/components/messenger/ui';
import { vivants, R, P } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

export default function Infos() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = useMessenger();
  const conv = m.convs.find((c) => c.id === id);
  const [membres, setMembres] = useState<Profil[]>([]);
  // 6 décembre 2026 (Houari) : toucher une photo de profil l'ouvre en grand
  const [profilVu, setProfilVu] = useState<Profil | null>(null);

  useEffect(() => {
    if (!conv) return;
    void api.profils(conv.membres.map((x) => x.membre)).then(setMembres);
  }, [conv]);

  // 14 novembre 2026 : « Me prévenir quand il se connecte »
  const ami = conv?.type === 'direct' ? conv.autre?.id : undefined;
  const [alerte, setAlerte] = useState(true);
  useEffect(() => { if (ami) void api.alerteConnexion(ami).then(setAlerte).catch(() => undefined); }, [ami]);
  const [sonAmi, setSonAmi] = useState<Son>('message');
  useEffect(() => { if (ami) void sonDe(ami).then(setSonAmi); }, [ami]);
  const basculerAlerte = async (v: boolean) => {
    if (!ami) return;
    setAlerte(v);
    try { await api.changerAlerteConnexion(ami, v); } catch { setAlerte(!v); }
  };

  // 17 novembre 2026 : « Vérifier la sécurité », seulement quand la conversation est chiffrée
  const [chiffree, setChiffree] = useState(false);
  useEffect(() => { if (conv?.id && conv.type === 'direct') void Chiffre.convChiffree(conv.id).then(setChiffree).catch(() => undefined); }, [conv?.id, conv?.type]);

  if (!conv) return <Ecran><Entete titre="Infos" /></Ecran>;
  const groupe = conv.type === 'groupe';
  const tri = [...membres].sort((a, b) => Number(enLigne(b, m.presence)) - Number(enLigne(a, m.presence)));

  const quitter = () => {
    dialogue(tOutsideReact('Quitter ce groupe ?'), '', [
      { text: tOutsideReact('Annuler'), style: 'cancel' },
      { text: tOutsideReact('Quitter'), style: 'destructive', onPress: async () => {
        // 8 décembre 2026 (groupes, étape 4) : quitter un groupe peut être refusé (seul admin), on le dit
        try { await api.quitterConversation(conv.id); } catch (e) { dialogue(tOutsideReact('Oups'), api.raisonErreur(e)); return; }
        await m.rafraichir(); router.replace('/messenger');
      } },
    ]);
  };

  return (
    <Ecran>
      <Entete titre={groupe ? conv.titre ?? '' : conv.autre?.pseudo ?? ''} sousTitre={groupe ? `${membres.length} membres` : undefined} />
      <ScrollView contentContainerStyle={{ ...COLONNE_LECTURE, padding: 16, gap: 14, paddingBottom: 48 }}>
        {/* 8 décembre 2026 (groupes, étape 4) : la discussion d'un groupe de YOROI ou d'INRO se gère depuis la page du groupe */}
        {groupe && conv.groupeApp ? (
          <Carte style={{ gap: 8 }}>
            <AppText style={s.h}>{conv.groupeApp === 'yoroi' ? 'Discussion d’un groupe YOROI' : 'Discussion d’un groupe INRO'}</AppText>
            <AppText style={s.aide}>On y entre avec le code du groupe. Ses membres, son code et ses réglages sont sur la page du groupe.</AppText>
            {conv.groupeApp === 'yoroi' && conv.groupeId ? (
              <Bouton label="Ouvrir la page du groupe" icone="people-outline" onPress={() => router.push(`/groupe/${conv.groupeId}`)} />
            ) : null}
          </Carte>
        ) : null}
        {groupe && !conv.groupeApp ? (
          <Carte style={{ alignItems: 'center', gap: 8 }}>
            <AppText style={s.h}>Code d'invitation</AppText>
            <AppText noTranslate style={s.code}>{conv.code_invitation}</AppText>
            <Bouton label="Inviter dans le groupe" icone="share-outline" style={{ alignSelf: 'stretch' }}
              onPress={() => void Share.share({ message: tg('Veux-tu rejoindre mon groupe « {0} » sur Yoroi Chat ? Code : {1}', conv.titre ?? '', conv.code_invitation ?? '') })} />
          </Carte>
        ) : null}

        <ProfilApercu profil={profilVu} moi={profilVu?.id === m.moi?.id} onFermer={() => setProfilVu(null)} />
        <Carte style={{ gap: 4 }}>
          <AppText style={[s.h, { marginBottom: 6 }]}>Membres</AppText>
          {tri.map((p) => {
            const on = enLigne(p, m.presence);
            const role = conv.membres.find((x) => x.membre === p.id)?.role;
            return (
              <View key={p.id} style={[s.ligne, !on && { opacity: 0.6 }]}>
                <PressableDoux onPress={() => setProfilVu(p)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Photo de ${p.pseudo}`}>
                  <Avatar image={p.image_perso} taille={42} statutId={statutDe(p, m.presence)} enLigne={on} />
                </PressableDoux>
                <AppText noTranslate style={s.nom} numberOfLines={1}>{p.pseudo}</AppText>
                {role === 'admin' ? <AppText style={s.admin}>admin</AppText> : null}
                {p.id !== m.moi?.id ? (
                  <PressableDoux onPress={() => router.push({ pathname: '/messenger/signaler', params: { personne: p.id } })} hitSlop={8}>
                    <AppText style={s.lien}>Signaler</AppText>
                  </PressableDoux>
                ) : null}
              </View>
            );
          })}
        </Carte>

        {!groupe && ami ? (
          <Carte style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <AppText style={s.h}>Me prévenir quand {conv.autre?.pseudo ?? ''} se connecte</AppText>
              <AppText style={s.aide}>Une notification sur ton téléphone, au plus une fois toutes les 10 minutes.</AppText>
            </View>
            <Switch value={alerte} onValueChange={(v) => void basculerAlerte(v)} accessibilityLabel="Me prévenir quand cette personne se connecte" />
          </Carte>
        ) : null}

        {/* 16 novembre 2026 (maquette v9) : un son différent pour ce contact */}
        {!groupe && ami ? (
          <Carte style={{ gap: 8 }}>
            <AppText style={s.h}>Son quand {conv.autre?.pseudo ?? ''} m'écrit</AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SONS_CONTACT.map((x) => (
                <PressableDoux
                  key={x.son}
                  onPress={() => { setSonAmi(x.son); void choisirSonContact(ami, x.son); void jouer(x.son); }}
                  style={[s.puceSon, sonAmi === x.son && { backgroundColor: M.accent, borderColor: M.accent }]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sonAmi === x.son }}
                >
                  <AppText style={[s.puceSonTxt, sonAmi === x.son && { color: '#FFFFFF' }]}>{x.nom}</AppText>
                </PressableDoux>
              ))}
            </View>
          </Carte>
        ) : null}

        {/* 17 novembre 2026 (Houari) : exporter la conversation, comme sur WhatsApp */}
        <Bouton label="Exporter la conversation" icone="download-outline" onPress={() => {
          dialogue(tOutsideReact('Exporter la conversation ?'), tOutsideReact('Un fichier texte est créé avec les messages gardés sur ce téléphone. Il sort sans chiffrement : choisis bien où tu l’envoies. Jamais de nom ni de détail sur un patient.'), [
            { text: tOutsideReact('Annuler'), style: 'cancel' },
            { text: tOutsideReact('Exporter'), onPress: async () => {
              try {
                const f = await api.exporterConversation(conv.id, (groupe ? conv.titre : conv.autre?.pseudo) ?? 'Yoroi Chat');
                await partagerFichier(f, 'text/plain');
              } catch { dialogue(tOutsideReact('Export impossible'), tOutsideReact('Réessaie dans un instant.')); }
            } },
          ]);
        }} />

 {!groupe && chiffree && conv.autre ? (
          <Bouton label="Vérifier la sécurité" icone="lock-closed-outline" onPress={() => router.push(`/messenger/securite/${conv.autre?.id}`)} />
        ) : null}

        {groupe ? <Bouton label="Quitter le groupe" ton="danger" icone="exit-outline" onPress={quitter} /> : (
          <Bouton label="Bloquer" ton="danger" icone="hand-left-outline" onPress={() => {
            if (!conv.autre) return;
            const qui = conv.autre;
            dialogue(tOutsideReact('Bloquer {{nom}} ?').replace('{{nom}}', qui.pseudo), tOutsideReact('Cette personne ne pourra plus t’écrire ni te voir en ligne. Tu peux la débloquer plus tard.'), [
              { text: tOutsideReact('Annuler'), style: 'cancel' },
              { text: tOutsideReact('Bloquer'), style: 'destructive', onPress: async () => { await api.bloquer(qui.id); await m.rafraichir(); router.replace('/messenger'); } },
            ]);
          }} />
        )}
      </ScrollView>
    </Ecran>
  );
}

const s = vivants(() => ({
  puceSon: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: M.cadreBord, backgroundColor: M.surface },
  puceSonTxt: { ...P(), fontSize: 15, color: M.encre },
  aide: { ...P(), fontSize: 13.5, color: M.pale, marginTop: 3, lineHeight: 18 },
  h: { ...P(), fontSize: 18, fontWeight: '900', color: M.encre },
  code: { ...P(), fontSize: 34, fontWeight: '900', letterSpacing: 6, color: M.accent },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  nom: { ...P(), flex: 1, fontSize: 16.5, fontWeight: '800', color: M.encre },
  admin: { ...P(), fontSize: 12.5, fontWeight: '900', color: M.accent, backgroundColor: M.teinte, paddingHorizontal: 8, paddingVertical: 3, borderRadius: R(8), overflow: 'hidden' },
  lien: { ...P(), fontSize: 14, fontWeight: '800', color: M.danger },
}));
