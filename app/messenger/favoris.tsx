/**
 * app/messenger/favoris.tsx : mes messages en favori (18 novembre 2026, Houari)
 * Gardés sur ce téléphone. Toucher un favori ouvre sa conversation. Appui long pour le retirer.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { Fenetre } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';
import { dialogue } from '@/components/messenger/Dialogue';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import { lireFavoris, retirerFavori, type Favori } from '@/lib/messenger/favoris';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

const APERCU: Partial<Record<Favori['type'], string>> = { photo: 'Photo', vocal: 'Message vocal', fichier: 'Fichier', dessin: 'Dessin', wizz: 'Wizz !' };

export default function Favoris() {
  const m = useMessenger();
  const [l, setL] = useState<Favori[] | null>(null);
  useEffect(() => { void lireFavoris().then(setL); }, []);
  const nomConv = (conv: string) => {
    const c = m.convs.find((x) => x.id === conv);
    return c ? (c.type === 'groupe' ? c.titre ?? '' : c.autre?.pseudo ?? '') : '';
  };
  const nomAuteur = (id: string | null) => (id === m.moi?.id ? 'Toi' : (id && m.contacts.find((c) => c.id === id)?.pseudo) || '');
  const retirer = (f: Favori) => dialogue('Retirer des favoris ?', '', [
    { text: 'Retirer', style: 'destructive', onPress: () => void retirerFavori(f.id).then(() => setL((x) => (x ?? []).filter((y) => y.id !== f.id))) },
    { text: 'Annuler', style: 'cancel' },
  ], 'star-outline');

  return (
    <Fenetre titre="Favoris">
      <ScrollView contentContainerStyle={{ ...COLONNE_LECTURE, padding: 16, gap: 10, paddingBottom: 40 }}>
        {l && l.length === 0 ? (
          <View style={s.vide}>
            <Ionicons name="star-outline" size={34} color={M.pale} />
            <AppText style={s.videTxt}>Appuie longtemps sur un message, puis sur « Favori », pour le retrouver ici.</AppText>
          </View>
        ) : null}
        {(l ?? []).map((f) => (
          <PressableDoux key={f.id} onPress={() => router.push(`/messenger/conversation/${f.conv}`)} onLongPress={() => retirer(f)} delayLongPress={350} style={({ pressed }) => [s.carte, pressed && { backgroundColor: M.teinte }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="star" size={14} color="#F2C14E" />
              <AppText noTranslate style={s.qui} numberOfLines={1}>{nomAuteur(f.auteur)}{nomConv(f.conv) ? ` · ${nomConv(f.conv)}` : ''}</AppText>
              <AppText noTranslate style={s.date}>{new Date(f.cree_le).toLocaleDateString()}</AppText>
            </View>
            <AppText noTranslate style={s.corps} numberOfLines={6}>{f.corps || APERCU[f.type] || ''}</AppText>
          </PressableDoux>
        ))}
      </ScrollView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  vide: { alignItems: 'center' as const, gap: 10, marginTop: 40 },
  videTxt: { ...P(), color: M.pale, textAlign: 'center' as const, fontSize: 14 },
  carte: { padding: 12, borderRadius: 10, backgroundColor: M.carte, borderWidth: 1, borderColor: M.bord, gap: 6 },
  qui: { ...P(), flex: 1, fontWeight: '800' as const, color: M.encre, fontSize: 13 },
  date: { ...P(), color: M.pale, fontSize: 12 },
  corps: { ...P(), color: M.encre, fontSize: 15 },
}));
