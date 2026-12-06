/**
 * app/messenger/securite/[id].tsx : Vérifier la sécurité avec un contact
 *
 * 17 novembre 2026 (Houari) : chiffrement de bout en bout, plan partie 7.
 * Les deux téléphones calculent le même code de 60 chiffres à partir des clés des deux comptes.
 * On le compare de vive voix ou côte à côte : s'il est identique, personne ne s'est glissé
 * au milieu, pas même le serveur. La conversation affiche alors « Vérifié ».
 * Si la clé change plus tard (nouveau téléphone, réinstallation), l'alerte revient.
 */
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as Chiffre from '@/lib/messenger/chiffrement/messagerie';
import { Fenetre, Xb } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

export default function Securite() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = useMessenger();
  const contact = m.contacts.find((c) => c.id === id);
  const [code, setCode] = useState<string | null | undefined>(undefined);
  const [etat, setEtat] = useState<{ changee: boolean; verifie: boolean } | null>(null);

  useEffect(() => {
    if (!id) return;
    void Chiffre.codeSecurite(id).then(setCode).catch(() => setCode(null));
    void Chiffre.etatCle(id).then(setEtat).catch(() => undefined);
  }, [id]);

  const verifier = async () => {
    if (!id) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await Chiffre.marquerVerifie(id);
    setEtat({ changee: false, verifie: true });
  };

  const nom = contact?.pseudo ?? '';
  return (
    <Fenetre titre="Vérifier la sécurité">
      <ScrollView contentContainerStyle={{ ...COLONNE_LECTURE, padding: 16, gap: 14, paddingBottom: 40 }}>
        <View style={s.entete}>
          <Ionicons name="lock-closed" size={30} color={M.accent} />
          <AppText noTranslate style={s.titre}>{nom}</AppText>
        </View>

        {code === undefined ? <AppText style={s.texte}>Calcul du code…</AppText> : null}
        {code === null ? <AppText style={s.texte}>Le code n'est pas encore disponible. Échangez d'abord un message, puis reviens ici.</AppText> : null}
        {code ? (
          <>
            <AppText style={s.texte}>Comparez ce code avec celui affiché chez l'autre personne, de vive voix ou côte à côte. S'il est identique, personne ne peut lire vos messages à votre place, pas même YOROI.</AppText>
            <View style={s.code}>
              {Chiffre.codeLisible(code).split(' ').map((g, i) => (
                <AppText key={i} noTranslate style={s.groupe}>{g}</AppText>
              ))}
            </View>
            {etat?.changee ? <AppText style={[s.texte, { color: '#B4570E', fontWeight: '700' }]}>La clé a changé depuis votre dernier échange (nouveau téléphone ou réinstallation). Vérifie le code avant de partager quoi que ce soit d'important.</AppText> : null}
            {etat?.verifie ? (
              <View style={s.ok}>
                <Ionicons name="checkmark-circle" size={20} color="#1E7D3A" />
                <AppText style={[s.texte, { color: '#1E7D3A', fontWeight: '800' }]}>Vérifié</AppText>
              </View>
            ) : (
              <Xb label="Nous avons le même code" fort onPress={verifier} />
            )}
          </>
        ) : null}
        <Xb label="Fermer" onPress={() => router.back()} />
      </ScrollView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  entete: { alignItems: 'center', gap: 6, marginTop: 6 },
  titre: { ...P(), fontSize: 18, fontWeight: '800', color: M.encre },
  texte: { ...P(), fontSize: 14.5, lineHeight: 21, color: M.encre2 },
  code: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, borderColor: M.sep, backgroundColor: M.surface },
  groupe: { ...P(), fontSize: 20, fontWeight: '700', letterSpacing: 2, color: M.encre, fontVariant: ['tabular-nums'], width: 84, textAlign: 'center' },
  ok: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center' },
}));
