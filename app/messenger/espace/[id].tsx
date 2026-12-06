/**
 * app/messenger/espace/[id].tsx : l'espace du groupe (maquette v9, écran 7)
 *
 * Fichiers : ce que le groupe garde (messages épinglés, dispos, alertes).
 * Photos : pas encore. Membres : qui est là, en ligne ou non, avec le code
 * d'invitation à partager.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, View, useWindowDimensions } from 'react-native';
import { FichierVue, PhotoVue } from '@/components/messenger/Medias';
import { lireMedia } from '@/lib/messenger/medias';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Sticker } from '@/components/messenger/ui';
import { enLigne, statutDe, useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import { statut } from '@/lib/messenger/statuts';
import type { Message, Profil } from '@/lib/messenger/types';
import { Cadre, Fenetre, IconeStatut, Jaune, Onglets, Xb } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';
import { tg } from '@/utils/i18n';

type Onglet = 'fichiers' | 'photos' | 'membres';

function quand(d: string) {
  const j = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`;
}

export default function Espace() {
  const { id, onglet: depart } = useLocalSearchParams<{ id: string; onglet?: Onglet }>();
  const m = useMessenger();
  const conv = m.convs.find((c) => c.id === id);
  const [onglet, setOnglet] = useState<Onglet>(depart ?? 'fichiers');
  const [liste, setListe] = useState<Message[]>([]);
  const [profils, setProfils] = useState<Record<string, Profil>>({});
  const [invites, setInvites] = useState<Set<string>>(new Set());
  const [erreurInvit, setErreurInvit] = useState('');
  const inviter = async (personne: string) => {
    if (!id) return;
    setErreurInvit('');
    try { await api.inviterAuGroupe(id, personne); setInvites((s) => new Set(s).add(personne)); }
    catch (e) { setErreurInvit(api.raisonErreur(e)); }
  };
  const { width } = useWindowDimensions();

  useEffect(() => {
    if (!id || !conv) return;
    void api.messages(id).then(setListe);
    void api.profils(conv.membres.map((x) => x.membre)).then((ps) => setProfils(Object.fromEntries(ps.map((p) => [p.id, p]))));
  }, [id, conv]);

  if (!conv) return <Fenetre titre="Espace"><View /></Fenetre>;
  const dansGroupe = new Set(conv.membres.map((x) => x.membre));
  const aInviter = conv.type === 'groupe' ? m.contacts.filter((c) => !dansGroupe.has(c.id)) : [];
  const gardes = liste.filter((x) => x.epingle || x.type === 'dispo' || x.type === 'alerte_materiel').reverse();
  const fichiers = liste.filter((x) => x.type === 'fichier').reverse();
  const photos = liste.filter((x) => x.type === 'photo').reverse();
  const membres = conv.membres.map((x) => ({ ...x, p: profils[x.membre] })).filter((x) => x.p)
    .sort((a, b) => Number(enLigne(b.p, m.presence)) - Number(enLigne(a.p, m.presence)));

  return (
    <Fenetre titre={`Espace · ${conv.titre ?? ''}`}>
      <Onglets<Onglet> valeur={onglet} onChange={setOnglet} options={[['fichiers', 'Fichiers'], ['photos', 'Photos'], ['membres', `Membres (${conv.membres.length})`]]} />
      <ScrollView style={{ flex: 1, backgroundColor: M.panneau }} contentContainerStyle={{ paddingBottom: 40 }}>
        {onglet === 'fichiers' && fichiers.length > 0 ? (
          <View style={{ padding: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: M.sep }}>
            {fichiers.map((x) => { const md = lireMedia(x.donnees); return md ? <FichierVue key={x.id} media={md} /> : null; })}
          </View>
        ) : null}
        {onglet === 'fichiers' ? (
          gardes.length === 0 && fichiers.length === 0 ? (
            <Jaune style={{ margin: 12 }}>Rien de gardé pour l'instant. Épingle un message (appui long) ou lance un « Dispo ce soir ? » : il apparaîtra ici.</Jaune>
          ) : gardes.map((x) => (
            <View key={x.id} style={s.ligne}>
              <Sticker nom={x.type === 'dispo' ? 'calendrier' : x.type === 'alerte_materiel' ? 'moniteur' : 'document'} taille={42} />
              <View style={{ flex: 1 }}>
                <AppText noTranslate style={s.titre} numberOfLines={1}>{x.type === 'dispo' ? tg('Dispo ce soir ? · {0}', x.corps) : x.type === 'alerte_materiel' ? `Alerte · ${x.corps}` : x.corps}</AppText>
                <AppText noTranslate style={s.sous}>{profils[x.auteur ?? '']?.pseudo ?? ''} · {x.epingle ? 'épinglé' : quand(x.cree_le)}</AppText>
              </View>
              <PressableDoux onPress={() => router.push(`/messenger/conversation/${id}`)} hitSlop={8}><AppText style={s.lien}>{x.type === 'alerte_materiel' ? 'Voir' : 'Ouvrir'}</AppText></PressableDoux>
            </View>
          ))
        ) : null}

        {onglet === 'photos' ? (
          <View style={{ padding: 12, gap: 12 }}>
            <AppText style={s.h}>Dernières photos</AppText>
            {photos.length === 0 ? <AppText style={s.sous}>Pas encore de photo. Envoie-en une depuis la conversation (bouton Fichiers).</AppText> : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {photos.map((x) => { const md = lireMedia(x.donnees); return md ? <PhotoVue key={x.id} media={md} largeur={Math.floor((width - 24 - 16 - 24) / 3)} /> : null; })}
              </View>
            )}
            <Jaune style={{ marginHorizontal: 0 }}>Pas de photo de patient ni de dossier.</Jaune>
          </View>
        ) : null}

        {onglet === 'membres' ? (
          <>
            <View style={[s.ligne, { justifyContent: 'space-between' }]}>
              <AppText style={s.sous}>Code d'invitation : <AppText noTranslate style={s.titre}>{conv.code_invitation}</AppText></AppText>
              <Xb label="Inviter" fort onPress={() => void Share.share({ message: tg('Veux-tu rejoindre mon groupe « {0} » sur Yoroi Chat ? Code : {1}', conv.titre ?? '', conv.code_invitation ?? '') })} />
            </View>
            {/* 16 novembre 2026 (maquette v9) : inviter directement un contact, il reçoit « Veux-tu rejoindre mon groupe ? » */}
            {aInviter.length > 0 ? (
              <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: M.sep, paddingBottom: 12 }}>
                <AppText style={s.h}>Inviter un contact</AppText>
                {aInviter.map((c) => (
                  <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Cadre image={c.image_perso} taille={36} />
                    <AppText noTranslate style={[s.titre, { flex: 1, fontSize: 15.5 }]} numberOfLines={1}>{c.pseudo}</AppText>
                    {invites.has(c.id) ? <AppText style={s.sous}>Invité</AppText> : <Xb label="Inviter" onPress={() => void inviter(c.id)} />}
                  </View>
                ))}
                {erreurInvit ? <AppText style={[s.sous, { color: M.danger }]}>{erreurInvit}</AppText> : null}
              </View>
            ) : null}
            {membres.map((x) => {
              const on = enLigne(x.p, m.presence);
              return (
                <View key={x.membre} style={s.ligne}>
                  <Cadre image={x.p.image_perso} taille={46} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <IconeStatut statutId={statutDe(x.p, m.presence)} enLigne={on} taille={16} />
                      <AppText noTranslate style={s.titre} numberOfLines={1}>{x.p.pseudo}</AppText>
                      {x.role === 'admin' ? <AppText style={s.admin}>admin</AppText> : null}
                    </View>
                    <AppText style={s.sous}>{on ? statut(statutDe(x.p, m.presence)).label : 'Hors ligne'}</AppText>
                  </View>
                  {x.membre !== m.moi?.id ? (
                    <PressableDoux onPress={() => router.push({ pathname: '/messenger/signaler', params: { personne: x.membre } })} hitSlop={8}><AppText style={[s.lien, { color: M.danger }]}>Signaler</AppText></PressableDoux>
                  ) : null}
                </View>
              );
            })}
          </>
        ) : null}
      </ScrollView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: M.sep },
  h: { ...P(), fontSize: 16.5, fontWeight: '700', color: M.encre },
  titre: { ...P(), fontSize: 17, fontWeight: '800', color: M.encre },
  sous: { ...P(), fontSize: 14.5, color: M.encre2 },
  lien: { ...P(), fontSize: 17, color: M.lien },
  admin: { ...P(), fontSize: 12, fontWeight: '800', color: M.lien, borderWidth: 1, borderColor: M.cadreBord, borderRadius: 4, paddingHorizontal: 5 },
}));
