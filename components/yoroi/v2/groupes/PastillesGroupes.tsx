/**
 * Groupes, étape 5 (8 décembre 2026) : les pastilles « Tes groupes » sous les stories, sur le Fil.
 * Une pastille par groupe (photo et nom), avec un point quand un autre membre a publié depuis ton dernier passage.
 * Toucher une pastille ouvre le fil du groupe. Sans groupe (ou serveur sans l'étape 5), rien ne s'affiche.
 * Chargé au montage, relu quand un groupe ou le fil d'un groupe change, jamais au focus.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { FIL_GROUPE_CHANGED_EVENT, GROUPES_CHANGED_EVENT, lireFilsVus, mesGroupesFil } from '@/lib/v2/social/groupes';
import type { GroupeFil } from '@/lib/v2/social/groupes';
import { trierPastilles } from '@/lib/v2/social/groupesLogique';
import { PhotoGroupe } from './PhotoGroupe';

export function PastillesGroupes() {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [liste, setListe] = useState<(GroupeFil & { nouveau: boolean })[]>([]);

  const charger = useCallback(async () => {
    const [groupes, vus] = await Promise.all([mesGroupesFil(), lireFilsVus()]);
    setListe(trierPastilles(groupes, vus));
  }, []);

  useEffect(() => {
    void charger();
    const a = DeviceEventEmitter.addListener(GROUPES_CHANGED_EVENT, () => void charger());
    const b = DeviceEventEmitter.addListener(FIL_GROUPE_CHANGED_EVENT, () => void charger());
    return () => {
      a.remove();
      b.remove();
    };
  }, [charger]);

  if (liste.length === 0) return null;
  return (
    <View style={{ gap: 8 }}>
      <Ink size={13} weight="black" color={c.textSecondary} accessibilityRole="header">{traduire('Tes groupes')}</Ink>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 8 }}>
        {liste.map((g) => (
          <Pressable
            key={g.id}
            onPress={() => {
              tapLeger();
              router.push({ pathname: '/groupe/[id]', params: { id: g.id, pilule: 'fil' } } as never);
            }}
            accessibilityRole="button"
            accessibilityLabel={g.nouveau ? traduire('{0}, du nouveau', g.nom) : g.nom}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingLeft: 5, paddingRight: 12, borderRadius: 999, borderWidth: 1, borderColor: g.nouveau ? c.accent : c.divider, backgroundColor: pressed ? c.fillSoft : c.surface, maxWidth: 220 })}
          >
            <PhotoGroupe chemin={g.photo_path} taille={36} />
            <Ink size={14} weight="extraBold" numberOfLines={1} style={{ flexShrink: 1 }}>{g.nom}</Ink>
            {g.nouveau ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.accent }} /> : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
