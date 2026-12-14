/**
 * app/messenger/activites/[id].tsx : les activités d'une conversation (14 novembre 2026)
 *
 * Comme à l'époque, « Activités » et « Jeux » sont deux boutons différents :
 * les jeux ont leur fenêtre, les activités sont tout ce qu'on fait à deux sans
 * score (dessiner, échanger des photos, offrir un cadeau, proposer une pause).
 * Toucher une activité referme la liste et la lance dans la conversation.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React from 'react';
import { DeviceEventEmitter, Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@/components/IoniconsRTL';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { Fenetre } from '@/components/messenger/fenetre';
import { M, P, R, vivants } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';
import { aTraduire } from '@/lib/i18n/marqueur';

export const EVENEMENT_ACTIVITE = 'INRO_MSN_ACTIVITE';
export type QuoiActivite = 'photo' | 'pdf' | 'vocal' | 'fonds' | 'cadeaux' | 'police' | 'cafe' | 'recherche' | 'clins';

type Activite = { id: string; titre: string; sous: string; icone: string; couleur: string; quoi?: QuoiActivite; route?: (id: string) => string };

const ACTIVITES: Activite[] = [
  { id: 'dessin', titre: 'Dessiner ensemble', sous: aTraduire('Un tableau pour griffonner et l’envoyer'), icone: 'brush', couleur: '#E879A6', route: (id) => `/messenger/dessin/${id}` },
  { id: 'photo', titre: aTraduire('Échange de photos'), sous: aTraduire('Montre une photo, sans patient dessus'), icone: 'images', couleur: '#3FB54A', quoi: 'photo' },
  { id: 'pdf', titre: aTraduire('Partager un document'), sous: aTraduire('Un PDF : protocole, planning, fiche'), icone: 'document-text', couleur: '#E8935A', quoi: 'pdf' },
  { id: 'vocal', titre: 'Message vocal', sous: aTraduire('Parle au lieu d’écrire, une minute au plus'), icone: 'mic', couleur: '#E04646', quoi: 'vocal' },
  { id: 'clins', titre: aTraduire('Clins d’œil'), sous: aTraduire('Une petite animation en plein écran'), icone: 'happy', couleur: '#F0A020', quoi: 'clins' },
  { id: 'cadeau', titre: aTraduire('Offrir un cadeau'), sous: aTraduire('Un café, des croissants, une étoile'), icone: 'gift', couleur: '#D9534F', quoi: 'cadeaux' },
  { id: 'cafe', titre: aTraduire('Proposer une pause café'), sous: aTraduire('Envoie l’invitation d’un geste'), icone: 'cafe', couleur: '#8B5A2B', quoi: 'cafe' },
  { id: 'fonds', titre: aTraduire('Changer le fond'), sous: aTraduire('Habille la fenêtre de la conversation'), icone: 'color-palette', couleur: '#2F6FD6', quoi: 'fonds' },
  { id: 'police', titre: aTraduire('Ma police et ma couleur'), sous: aTraduire('Ton écriture, comme tu l’aimes'), icone: 'text', couleur: '#1B3F8F', quoi: 'police' },
  { id: 'recherche', titre: aTraduire('Chercher un message'), sous: aTraduire('Retrouver un mot dans la conversation'), icone: 'search', couleur: '#4F86C9', quoi: 'recherche' },
];

export default function Activites() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lancer = (a: Activite) => {
    void Haptics.selectionAsync();
    if (a.route) { router.replace(a.route(id) as never); return; }
    router.back();
    // la conversation écoute et ouvre la bonne fenêtre une fois revenue au premier plan
    setTimeout(() => DeviceEventEmitter.emit(EVENEMENT_ACTIVITE, { conv: id, quoi: a.quoi }), 60);
  };
  return (
    <Fenetre titre="Activités">
      <ScrollView contentContainerStyle={s.page}>
        <AppText style={s.intro}>Choisis une activité à faire avec ton contact.</AppText>
        <View style={s.liste}>
          {ACTIVITES.map((a, k) => (
            <PressableDoux key={a.id} onPress={() => lancer(a)} style={({ pressed }) => [s.ligne, k > 0 && s.sep, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button" accessibilityLabel={a.titre}>
              <View style={[s.icone, { backgroundColor: `${a.couleur}1F` }]}><Ionicons name={a.icone as never} size={24} color={a.couleur} /></View>
              <View style={{ flex: 1 }}>
                <AppText style={s.titre}>{a.titre}</AppText>
                <AppText style={s.sous}>{a.sous}</AppText>
              </View>
              <Ionicons name="chevron-forward" size={16} color={M.pale} />
            </PressableDoux>
          ))}
        </View>
      </ScrollView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  page: { padding: 12, gap: 10, paddingBottom: 30, ...COLONNE_LECTURE },
  intro: { ...P(), fontSize: 15, color: M.encre2 },
  liste: { borderWidth: 1, borderColor: M.bord, borderRadius: R(10), backgroundColor: M.surface, overflow: 'hidden' },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 11 },
  sep: { borderTopWidth: 1, borderTopColor: M.sep },
  icone: { width: 42, height: 42, borderRadius: R(10), alignItems: 'center', justifyContent: 'center' },
  titre: { ...P(), fontSize: 16, fontWeight: '700', color: M.encre },
  sous: { ...P(), fontSize: 13, color: M.encre2, marginTop: 1 },
}));
