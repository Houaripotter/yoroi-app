/**
 * app/messenger/signaler.tsx : signaler un message ou une personne, et la bloquer
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@/components/IoniconsRTL';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import * as Chiffre from '@/lib/messenger/chiffrement/messagerie';
import type { Message } from '@/lib/messenger/types';
import { Bouton, Carte, Champ, Ecran, Entete, M, Texte } from '@/components/messenger/ui';
import { vivants, R, P } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

const MOTIFS: [api.Motif, string][] = [
  ['patient', 'Il y a une info patient'],
  ['harcelement', 'Harcèlement ou insultes'],
  ['choquant', 'Contenu choquant'],
  ['spam', 'Publicité ou spam'],
  ['autre', 'Autre chose'],
];

export default function Signaler() {
  const p = useLocalSearchParams<{ message?: string; personne?: string; copie?: string }>();
  // 17 novembre 2026 : message chiffré, on montre exactement ce qui partira
  const [apercu, setApercu] = useState<string | null>(null);
  useEffect(() => { if (p.message) void Chiffre.preuveSignalement(p.message).then((x) => setApercu(x?.lisible ?? null)).catch(() => undefined); }, [p.message]);
  const m = useMessenger();
  const [motif, setMotif] = useState<api.Motif | null>(null);
  const [details, setDetails] = useState('');
  const [bloquer, setBloquer] = useState(false);
  const [charge, setCharge] = useState(false);
  const [fait, setFait] = useState(false);
  const [erreur, setErreur] = useState('');

  const envoyer = async () => {
    if (!motif) return;
    setCharge(true); setErreur('');
    try {
      const msg = p.message ? ({ id: p.message, auteur: p.personne ?? null, corps: p.copie ?? '' } as Message) : undefined;
      await api.signaler({ message: msg, personne: p.personne || undefined }, motif, details);
      if (bloquer && p.personne) await api.bloquer(p.personne);
      await m.rafraichir();
      setFait(true);
    } catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };

  return (
    <Ecran>
      <Entete titre="Signaler" />
      <ScrollView contentContainerStyle={{ ...COLONNE_LECTURE, padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        {fait ? (
          <Carte style={{ alignItems: 'center', gap: 10 }}>
            <Ionicons name="checkmark-circle" size={48} color={M.ok} />
            <AppText style={s.h}>Merci, c'est envoyé</AppText>
            <Texte centre>L'équipe YOROI va le lire. {bloquer ? 'Cette personne est bloquée.' : ''}</Texte>
            <Bouton label="Retour" onPress={() => (bloquer ? router.replace('/messenger') : router.back())} style={{ alignSelf: 'stretch' }} />
          </Carte>
        ) : (
          <>
            {apercu ? (
              <Carte style={{ gap: 6 }}>
                <AppText style={s.motifTxt}>Seront envoyés à l'équipe YOROI, et seulement eux : ce message et les 5 précédents de la conversation.</AppText>
                <AppText noTranslate style={s.copie}>{apercu}</AppText>
              </Carte>
            ) : p.copie ? <Carte><AppText noTranslate style={s.copie} numberOfLines={4}>« {p.copie} »</AppText></Carte> : null}
            <Carte style={{ gap: 6 }}>
              {MOTIFS.map(([id, label]) => (
                <PressableDoux key={id} onPress={() => { void Haptics.selectionAsync(); setMotif(id); }} style={[s.motif, motif === id && { backgroundColor: M.teinte, borderColor: M.accent }]}>
                  <View style={[s.radio, motif === id && { borderColor: M.accent, backgroundColor: M.accent }]} />
                  <AppText style={s.motifTxt}>{label}</AppText>
                </PressableDoux>
              ))}
            </Carte>
            <Champ label="Précisions (facultatif)" value={details} onChangeText={(t) => setDetails(t.slice(0, 500))} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} />
            {p.personne ? (
              <PressableDoux onPress={() => setBloquer(!bloquer)} style={s.motif}>
                <View style={[s.radio, { borderRadius: 7 }, bloquer && { borderColor: M.danger, backgroundColor: M.danger }]} />
                <AppText style={s.motifTxt}>Bloquer aussi cette personne</AppText>
              </PressableDoux>
            ) : null}
            {erreur ? <AppText style={{ color: M.danger, fontWeight: '800', textAlign: 'center' }}>{erreur}</AppText> : null}
            <Bouton label="Envoyer le signalement" icone="flag" onPress={envoyer} disabled={!motif} chargement={charge} />
          </>
        )}
      </ScrollView>
    </Ecran>
  );
}

const s = vivants(() => ({
  h: { ...P(), fontSize: 20, fontWeight: '900', color: M.encre },
  copie: { ...P(), fontSize: 15.5, color: M.encre2, fontStyle: 'italic' },
  motif: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 12, borderRadius: R(14), borderWidth: 1.5, borderColor: 'transparent' },
  radio: { width: 22, height: 22, borderRadius: R(11), borderWidth: 2, borderColor: M.pale },
  motifTxt: { ...P(), fontSize: 16.5, fontWeight: '700', color: M.encre, flex: 1 },
}));
