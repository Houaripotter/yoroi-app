/**
 * app/messenger/partager.tsx : envoyer une fiche de YOROI à un collègue (16 novembre 2026)
 *
 * Ouvert depuis le bouton « Envoyer à un collègue » d'une fiche (médicament,
 * dilution, protocole, pathologie, glossaire, cours, score, outil...).
 * On choisit une conversation, la fiche part comme une carte. Le collègue
 * l'ouvre dans son YOROI. Jamais de donnée patient dans le message.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Sticker } from '@/components/Sticker';
import { AppText } from '@/components/AppText';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import { NOM_GENRE, STICKER_GENRE, lirePartage } from '@/lib/messenger/partage';
import { Cadre, Fenetre, Jaune } from '@/components/messenger/fenetre';
import { M, P, R, vivants } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

export default function PartagerFiche() {
  const m = useMessenger();
  const p = useLocalSearchParams<{ lien?: string; titre?: string; sous?: string; genre?: string }>();
  const el = lirePartage({ partage: { lien: p.lien, titre: p.titre, sous: p.sous || undefined, genre: p.genre } });
  const [envoi, setEnvoi] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const convs = [...m.convs].sort((a, b) => ((b.dernier?.cree_le ?? '') > (a.dernier?.cree_le ?? '') ? 1 : -1));

  const envoyer = async (id: string) => {
    if (!el || envoi) return;
    setEnvoi(id);
    setErreur(null);
    try {
      // le texte sert aux anciennes versions de YOROI et aux notifications : on y dit que c'est une fiche
      await api.envoyer(id, 'fiche', `${NOM_GENRE[el.genre]} : ${el.titre}`, { partage: el });
      router.replace(`/messenger/conversation/${id}`);
    } catch {
      setErreur('Ça n’a pas marché. Réessaie dans un instant.');
      setEnvoi(null);
    }
  };

  if (!m.connecte || !m.moi) {
    return (
      <Fenetre titre="Envoyer à un collègue">
        <View style={{ padding: 12, gap: 10 }}>
          <Jaune style={{ marginHorizontal: 0 }}>Connecte toi à Yoroi Chat pour envoyer des fiches à tes collègues.</Jaune>
          <PressableDoux onPress={() => router.replace('/messenger')} accessibilityRole="button">
            <AppText style={s.lien}>Ouvrir la messagerie</AppText>
          </PressableDoux>
        </View>
      </Fenetre>
    );
  }

  return (
    <Fenetre titre="Envoyer à un collègue">
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ ...COLONNE_LECTURE, padding: 12, gap: 8, paddingBottom: 24 }}>
        {el ? (
          <View style={s.apercu}>
            <Sticker nom={STICKER_GENRE[el.genre]} taille={40} />
            <View style={{ flex: 1 }}>
              <AppText style={s.genre}>{NOM_GENRE[el.genre]}</AppText>
              <AppText noTranslate style={s.titre} numberOfLines={2}>{el.titre}</AppText>
              {el.sous ? <AppText noTranslate style={s.sous} numberOfLines={2}>{el.sous}</AppText> : null}
            </View>
          </View>
        ) : <Jaune style={{ marginHorizontal: 0 }}>Cette fiche ne peut pas être envoyée.</Jaune>}
        <AppText style={s.intro}>À qui veux-tu l’envoyer ? Ton collègue l’ouvrira dans son YOROI. N’ajoute jamais de nom ni de détail sur un patient.</AppText>
        {erreur ? <Jaune style={{ marginHorizontal: 0 }}>{erreur}</Jaune> : null}
        {el && convs.length === 0 ? <Jaune style={{ marginHorizontal: 0 }}>Tu n’as pas encore de conversation. Ajoute un collègue dans la messagerie, puis reviens ici.</Jaune> : null}
        {el ? convs.map((c) => {
          const groupe = c.type === 'groupe';
          const nom = groupe ? (c.titre ?? 'Groupe') : (c.autre?.pseudo ?? '…');
          return (
            <PressableDoux key={c.id} onPress={() => void envoyer(c.id)} disabled={!!envoi} style={({ pressed }) => [s.ligne, { opacity: envoi && envoi !== c.id ? 0.5 : pressed ? 0.8 : 1 }]} accessibilityRole="button" accessibilityLabel={`Envoyer à ${nom}`}>
              <Cadre image={groupe ? undefined : c.autre?.image_perso} taille={46} />
              <View style={{ flex: 1 }}>
                <AppText noTranslate style={s.nom} numberOfLines={1}>{nom}</AppText>
                <AppText style={s.sousLigne}>{groupe ? `Groupe · ${c.membres.length} membres` : 'Conversation à deux'}</AppText>
              </View>
              <AppText style={s.action}>{envoi === c.id ? 'Envoi…' : 'Envoyer'}</AppText>
            </PressableDoux>
          );
        }) : null}
      </ScrollView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  apercu: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: M.sep, borderRadius: R(12), backgroundColor: M.surface },
  genre: { ...P(), fontSize: 12.5, fontWeight: '800', color: M.accent, letterSpacing: 0.4 },
  titre: { ...P(), fontSize: 16.5, fontWeight: '800', color: M.encre, marginTop: 2 },
  sous: { ...P(), fontSize: 14, color: M.pale, marginTop: 2 },
  intro: { ...P(), fontSize: 15, color: M.encre, lineHeight: 21, marginVertical: 4 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderWidth: 1, borderColor: M.sep, borderRadius: 10, backgroundColor: M.surface },
  nom: { ...P(), fontSize: 16, fontWeight: '800', color: M.encre },
  sousLigne: { ...P(), fontSize: 13.5, color: M.pale, marginTop: 2 },
  action: { ...P(), fontSize: 14.5, fontWeight: '800', color: M.accent },
  lien: { ...P(), fontSize: 15.5, color: M.lien, textDecorationLine: 'underline' },
}));
