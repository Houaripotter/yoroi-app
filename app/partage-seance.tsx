/**
 * Partager ma séance (1er décembre 2026, Houari : « des cartes pareilles, dans le même style, tout en haut,
 * parce que c'est ce que les utilisateurs utilisent »). Les cartes classiques défilent une par une, un point
 * par carte ; en bas : le fond, Partager (Stories, Snapchat, messages...), Enregistrer, le texte.
 * « Plus de cartes » ouvre l'atelier YOROI (app/carte.tsx). Paramètre : id de la séance.
 */
import React, { createRef, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native';
import type { View as VueRN } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon, RoundButton } from '@/components/yoroi/v2/espace/ui';
import type { IconName } from '@/components/yoroi/v2/espace/ui';
import { CarteClassiqueVue, cartesDisponibles } from '@/components/yoroi/v2/partage/CartesClassiques';
import type { FondClassique } from '@/components/yoroi/v2/partage/CartesClassiques';
import { chargerSeanceClassique, dureeTexte, milliers } from '@/lib/v2/partage/seanceClassique';
import type { SeanceClassique } from '@/lib/v2/partage/seanceClassique';
import { saveCard, shareCard } from '@/lib/v2/partage/capture';
import { partagerTexte } from '@/lib/v2/partage/texte';
import { useCardIdentity } from '@/lib/v2/partage/identity';
import { traduire } from '@/lib/i18n/tr';

const ORDRE_FONDS: FondClassique[] = ['nuit', 'noir', 'transparent'];

export default function PartageSeance() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const ident = useCardIdentity();
  const [s, setS] = useState<SeanceClassique | null>(null);
  const [page, setPage] = useState(0);
  const [fond, setFond] = useState<FondClassique>('nuit');
  const taille = Math.min(width - 40, 420);

  useEffect(() => {
    const n = Number(id);
    if (n > 0) void chargerSeanceClassique(n).then(setS);
  }, [id]);

  const cartes = useMemo(() => (s ? cartesDisponibles(s) : []), [s]);
  const refs = useRef<Record<string, React.RefObject<VueRN | null>>>({});
  const refDe = (k: string) => (refs.current[k] ??= createRef<VueRN | null>());
  const pseudo = (ident.name || '').replace(/\s+/g, '').toLowerCase();
  const actuelle = cartes[page];

  const texte = () => {
    if (!s) return;
    const lignes = [s.titre, `${traduire('Durée')} : ${dureeTexte(s.dureeMin)}`, `${traduire('Volume')} : ${milliers(s.volumeKg)} kg`, ...s.exercices.map((e) => `${e.series}x ${e.nom}`)];
    partagerTexte({ source: 'derniere_seance', message: lignes.join('\n'), titre: s.titre });
  };

  const Action = ({ icone, label, onPress }: { icone: IconName; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ alignItems: 'center', gap: 6, width: 76 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icone} size={22} color={c.ink} />
      </View>
      <Ink size={12} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{label}</Ink>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 8 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 }}>
        <RoundButton icon="back" label={traduire('Retour')} onPress={() => router.back()} />
        <Ink size={17} weight="black">{traduire('Partager')}</Ink>
        <View style={{ width: 44 }} />
      </View>

      {s && cartes.length ? (
        <>
          <FlatList
            data={cartes}
            keyExtractor={(k) => k}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
            style={{ flexGrow: 0, marginTop: 12 }}
            renderItem={({ item }) => (
              <View style={{ width, alignItems: 'center' }}>
                <View ref={refDe(item)} collapsable={false} style={{ borderRadius: 34 }}>
                  <CarteClassiqueVue s={s} carte={item} taille={taille} pseudo={pseudo} fond={fond} />
                </View>
              </View>
            )}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 7, marginTop: 16 }}>
            {cartes.map((k, i) => <View key={k} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i === page ? c.accent : c.border }} />)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4, marginTop: 26, paddingHorizontal: 12 }}>
            <Action icone="image" label={traduire('Arrière plan')} onPress={() => setFond(ORDRE_FONDS[(ORDRE_FONDS.indexOf(fond) + 1) % ORDRE_FONDS.length])} />
            <Action icone="share" label={traduire('Partager')} onPress={() => actuelle && void shareCard(refDe(actuelle), traduire('Partager ma séance'), undefined, 'derniere_seance')} />
            <Action icone="download" label={traduire('Enregistrer')} onPress={() => actuelle && void saveCard(refDe(actuelle))} />
            <Action icone="text" label={traduire('Copier le texte')} onPress={texte} />
          </View>
          <Pressable onPress={() => router.push(`/carte?moment=seance&id=${id}` as never)} accessibilityRole="button" accessibilityLabel={traduire('Plus de cartes')} style={{ alignSelf: 'center', marginTop: 22, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
            <Ink size={15} weight="extraBold" color={c.accentText}>{traduire('Plus de cartes')}</Ink>
          </Pressable>
        </>
      ) : (
        <View style={{ padding: 24 }}>
          <Ink size={15} color={c.textSecondary}>{s ? traduire('Cette séance n’a pas encore de chiffres à montrer.') : traduire('Chargement…')}</Ink>
        </View>
      )}
    </View>
  );
}
