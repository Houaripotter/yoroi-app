/**
 * app/messenger/nouveautes.tsx : Quoi de neuf (maquette v9, écran 11)
 *
 * Qui a changé son message perso, son image perso, qui a rejoint un groupe.
 * Comme le fil de l'époque. Les nouvelles partent au bout de 7 jours.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppText } from '@/components/AppText';
import { tg } from '@/utils/i18n';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import type { Nouvelle, Profil } from '@/lib/messenger/types';
import { EMOS } from '@/components/messenger/Emoticones';
import { BasFenetre, Cadre, Fenetre, Jaune } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';
import { aTraduire } from '@/lib/i18n/marqueur';

function ilYa(d: string) {
  const min = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (min < 1) return 'à l\'instant';
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  return j === 1 ? 'hier' : `il y a ${j} jours`;
}

/** La phrase d'une nouvelle, en morceaux : \u0000 = le pseudo, \u0001 = le détail */
function phrase(n: Nouvelle, moi: boolean): string[] {
  const modele =
    n.quoi === 'message_perso' ? (moi ? aTraduire('Tu as changé ton message perso : « {1} »') : aTraduire('{0} a changé son message perso : « {1} »'))
      : n.quoi === 'image_perso' ? (moi ? aTraduire('Tu as changé ton image perso') : aTraduire('{0} a changé son image perso'))
        : n.quoi === 'arrivee_groupe' ? (moi ? aTraduire('Tu as rejoint {1}') : '{0} a rejoint {1}')
          : '{0}';
  return tg(modele, '\u0000', '\u0001').split(/([\u0000\u0001])/).filter((x) => x !== '');
}

const PICTOS = ['lettre', 'ordi', 'reveil', 'lune', 'fete', 'etoile'];

export default function Nouveautes() {
  const m = useMessenger();
  const [liste, setListe] = useState<Nouvelle[]>([]);
  const [qui, setQui] = useState<Record<string, Profil>>({});
  const [maj, setMaj] = useState(new Date());

  const charger = useCallback(async () => {
    const n = await api.nouvelles();
    setListe(n);
    const ps = await api.profils(Array.from(new Set(n.map((x) => x.qui))));
    setQui(Object.fromEntries(ps.map((p) => [p.id, p])));
    setMaj(new Date());
  }, []);
  useFocusEffect(useCallback(() => { void charger(); }, [charger]));

  return (
    <Fenetre titre="Quoi de neuf">
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ ...COLONNE_LECTURE, padding: 12, gap: 8, paddingBottom: 20 }}>
        {liste.length === 0 ? <Jaune style={{ marginHorizontal: 0 }}>Rien de neuf pour l'instant. Quand tes contacts changent leur message perso ou leur image, ou rejoignent un groupe, ça s'affiche ici.</Jaune> : null}
        {liste.map((n, i) => {
          const p = qui[n.qui];
          const nom = n.qui === m.moi?.id ? 'Tu' : p?.pseudo ?? '…';
          return (
            <PressableDoux key={n.id} onPress={() => { if (n.conversation_id) router.push(`/messenger/conversation/${n.conversation_id}`); }} style={s.neuf}>
              <Cadre image={p?.image_perso} taille={50} />
              <View style={{ flex: 1 }}>
                {/* 21 novembre 2026 : la phrase entière est traduite, le pseudo et le groupe restent en gras à leur place */}
                <AppText noTranslate style={s.texte}>
                  {phrase(n, n.qui === m.moi?.id).map((x, k) =>
                    x === '\u0000' ? <AppText key={k} noTranslate style={s.gras}>{nom}</AppText>
                      : x === '\u0001' ? (n.quoi === 'arrivee_groupe' ? <AppText key={k} noTranslate style={s.gras}>{n.detail}</AppText> : n.detail.replace(/:[a-z]+:/g, ''))
                        : x,
                  )}
                </AppText>
                <AppText style={s.quand}>{ilYa(n.cree_le)}</AppText>
              </View>
              <Image source={EMOS[PICTOS[i % PICTOS.length]]} style={{ width: 26, height: 26 }} />
            </PressableDoux>
          );
        })}
      </ScrollView>
      <BasFenetre etat={tg('Mis à jour à {0}.', maj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))} onAnnuler={() => router.back()} onOk={() => router.back()} />
    </Fenetre>
  );
}

const s = vivants(() => ({
  neuf: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderWidth: 1, borderColor: M.sep, borderRadius: 10, backgroundColor: M.surface },
  texte: { ...P(), fontSize: 16, color: M.encre, lineHeight: 22 },
  gras: { ...P(), fontWeight: '800', color: M.encre },
  quand: { ...P(), fontSize: 13.5, color: M.pale, marginTop: 2 },
}));
