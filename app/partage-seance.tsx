/**
 * Partager (1er décembre 2026, refait le 7 décembre 2026 d'après la maquette « Partager ta séance, comme Hevy
 * en mieux », validée par Houari : « Oui vas-y, c'est ok pour moi »).
 * Deux onglets : Séance (les cartes d'une séance) et Mois (le bilan du mois, fait pour être posé sur une photo).
 * Les cartes défilent une par une, une rangée de vignettes permet de sauter à une carte. En dessous : six fonds
 * (dont Ta photo), Cacher mes charges, puis Fil YOROI, Partager, Enregistrer, Copier le texte.
 * Paramètres : id (la séance, sinon la dernière), onglet=mois (ouvre le bilan du mois).
 */
import React, { createRef, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, Switch, View, useWindowDimensions } from 'react-native';
import type { View as VueRN } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon, RoundButton } from '@/components/yoroi/v2/espace/ui';
import type { IconName } from '@/components/yoroi/v2/espace/ui';
import { CarteClassiqueVue, cartesDisponibles, NOMS_CARTES, NOMS_FONDS, ORDRE_FONDS } from '@/components/yoroi/v2/partage/CartesClassiques';
import type { FondClassique } from '@/components/yoroi/v2/partage/CartesClassiques';
import { CarteMoisVue, cartesMoisDisponibles, NOMS_CARTES_MOIS } from '@/components/yoroi/v2/partage/CartesMois';
import { chargerSeanceClassique, dureeTexte, milliers } from '@/lib/v2/partage/seanceClassique';
import type { SeanceClassique } from '@/lib/v2/partage/seanceClassique';
import { bilanDuMois, moisAvant } from '@/lib/v2/partage/moisClassique';
import type { MoisClassique } from '@/lib/v2/partage/moisClassique';
import { pickCardPhoto, saveCard, shareCard } from '@/lib/v2/partage/capture';
import { partagerTexte } from '@/lib/v2/partage/texte';
import { useCardIdentity } from '@/lib/v2/partage/identity';
import { getTrainings } from '@/lib/database';
import type { Training } from '@/lib/database';
import { dedupeTrainings } from '@/lib/v2/seances/dedupe';
import { todayLocalIso } from '@/lib/v2/trainingWeek';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';

const CLE_FOND = 'yoroi.partage.fond';
const CLE_CACHER = 'yoroi.partage.cacher';

type Onglet = 'seance' | 'mois';
type Element = { cle: string; nom: string; dessin: (taille: number) => React.ReactNode };

export default function PartageSeance() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string; onglet?: string }>();
  const ident = useCardIdentity();
  const [onglet, setOnglet] = useState<Onglet>(params.onglet === 'mois' ? 'mois' : 'seance');
  const [idSeance, setIdSeance] = useState<number>(Number(params.id) || 0);
  const [s, setS] = useState<SeanceClassique | null>(null);
  const [tous, setTous] = useState<Training[] | null>(null);
  const [mois, setMois] = useState<string>(todayLocalIso().slice(0, 7));
  const [page, setPage] = useState(0);
  const [fond, setFond] = useState<FondClassique>('nuit');
  const [photo, setPhoto] = useState<string | null>(null);
  const [cacher, setCacher] = useState(false);
  const liste = useRef<FlatList<Element>>(null);
  const taille = Math.min(width - 40, 420);

  // les réglages de la dernière fois (le fond Ta photo revient à Nuit : la photo n'est pas gardée)
  useEffect(() => {
    AsyncStorage.multiGet([CLE_FOND, CLE_CACHER])
      .then(([[, f], [, h]]) => {
        if (f && f !== 'photo' && (ORDRE_FONDS as string[]).includes(f)) setFond(f as FondClassique);
        setCacher(h === '1');
      })
      .catch(() => undefined);
  }, []);

  // toutes les séances : la dernière quand aucune n'est donnée, et le bilan des mois
  useEffect(() => {
    getTrainings()
      .then((t) => {
        const l = dedupeTrainings(t ?? []);
        setTous(l);
        if (!idSeance) {
          const derniere = [...l].sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))[0];
          if (derniere?.id) setIdSeance(Number(derniere.id));
        }
        // le mois en cours s'il a déjà une séance, sinon le dernier mois actif
        const ce = todayLocalIso().slice(0, 7);
        if (!l.some((x) => String(x.date ?? '').startsWith(ce))) {
          const dernier = l.map((x) => String(x.date ?? '').slice(0, 7)).filter((x) => /^\d{4}-\d{2}$/.test(x)).sort().pop();
          if (dernier) setMois(dernier);
        }
      })
      .catch((e) => logger.warn('[partage] séances', e));
  }, []);

  useEffect(() => {
    if (idSeance > 0) void chargerSeanceClassique(idSeance).then(setS).catch((e) => logger.warn('[partage] séance', e));
  }, [idSeance]);

  const bilan: MoisClassique | null = useMemo(() => (tous ? bilanDuMois(tous, mois) : null), [tous, mois]);
  const moisActifs = useMemo(() => new Set((tous ?? []).map((x) => String(x.date ?? '').slice(0, 7))), [tous]);
  const pseudo = (ident.name || '').replace(/\s+/g, '').toLowerCase();

  const elements: Element[] = useMemo(() => {
    if (onglet === 'seance') {
      if (!s) return [];
      return cartesDisponibles(s, cacher).map((k) => ({ cle: k, nom: NOMS_CARTES[k], dessin: (t: number) => <CarteClassiqueVue s={s} carte={k} taille={t} pseudo={pseudo} fond={fond} photo={photo} cacher={cacher} /> }));
    }
    if (!bilan) return [];
    return cartesMoisDisponibles(bilan, cacher).map((k) => ({ cle: k, nom: NOMS_CARTES_MOIS[k], dessin: (t: number) => <CarteMoisVue m={bilan} carte={k} taille={t} pseudo={pseudo} fond={fond} photo={photo} cacher={cacher} /> }));
  }, [onglet, s, bilan, cacher, fond, photo, pseudo]);

  const refs = useRef<Record<string, React.RefObject<VueRN | null>>>({});
  const refDe = (k: string) => (refs.current[k] ??= createRef<VueRN | null>());
  const actuelle = elements[Math.min(page, Math.max(0, elements.length - 1))];

  const aller = (i: number) => {
    setPage(i);
    liste.current?.scrollToIndex({ index: i, animated: true });
  };
  const changerOnglet = (o: Onglet) => {
    if (o === onglet) return;
    setOnglet(o);
    setPage(0);
  };

  const choisirFond = async (f: FondClassique) => {
    if (f === 'photo') {
      const p = await pickCardPhoto('gallery', { square: true });
      if (!p) return;
      setPhoto(p.uri);
    }
    setFond(f);
    AsyncStorage.setItem(CLE_FOND, f).catch(() => undefined);
  };
  const changerCacher = (v: boolean) => {
    setCacher(v);
    setPage(0);
    liste.current?.scrollToOffset({ offset: 0, animated: false });
    AsyncStorage.setItem(CLE_CACHER, v ? '1' : '0').catch(() => undefined);
  };

  const texte = () => {
    if (onglet === 'seance' && s) {
      const lignes = [s.titre, `${traduire('Durée')} : ${dureeTexte(s.dureeMin)}`, ...(cacher ? [] : [`${traduire('Volume')} : ${milliers(s.volumeKg)} kg`]), ...s.exercices.map((e) => `${e.series}x ${e.nom}`)];
      partagerTexte({ source: 'derniere_seance', message: lignes.join('\n'), titre: s.titre });
    } else if (bilan) {
      const lignes = [`${traduire('Mon mois de {0}', bilan.nom)} ${bilan.annee}`, `${traduire('Séances')} : ${bilan.seances.valeur}`, `${traduire('Durée')} : ${dureeTexte(bilan.dureeMin.valeur)}`, ...(cacher ? [] : [`${traduire('Volume')} : ${milliers(bilan.volumeKg.valeur)} kg`]), `${traduire('Records')} : ${bilan.records.valeur}`];
      partagerTexte({ source: 'derniere_seance', message: lignes.join('\n'), titre: traduire('Mon mois') });
    }
  };

  const versLeFil = () => {
    if (!actuelle) return;
    const q = [`seance=1`, `id=${idSeance}`, `carte=${actuelle.cle}`, `fond=${fond}`, `cacher=${cacher ? 1 : 0}`];
    if (fond === 'photo' && photo) q.push(`photo=${encodeURIComponent(photo)}`);
    router.push(`/publier?${q.join('&')}` as never);
  };

  const Action = ({ icone, label, onPress, plein }: { icone: IconName; label: string; onPress: () => void; plein?: boolean }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ alignItems: 'center', gap: 6, flex: 1, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: plein ? c.accent : c.surface, borderWidth: plein ? 0 : 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icone} size={22} color={plein ? c.onAccent : c.ink} />
      </View>
      <Ink size={12} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{label}</Ink>
    </Pressable>
  );

  const Pastille = ({ actif, label, onPress }: { actif: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: actif }} accessibilityLabel={label} style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: actif ? c.ink : c.surface, borderWidth: actif ? 0 : 1, borderColor: c.border }}>
      <Ink size={14} weight="extraBold" color={actif ? c.background : c.ink}>{label}</Ink>
    </Pressable>
  );

  const libelleMois = bilan ? `${bilan.nom.charAt(0).toUpperCase()}${bilan.nom.slice(1)} ${bilan.annee}` : '';
  const moisPrec = moisAvant(mois);
  const moisSuiv = moisAvant(mois, -1);
  const premierMois = useMemo(() => [...moisActifs].filter((x) => /^\d{4}-\d{2}$/.test(x)).sort()[0] ?? mois, [moisActifs, mois]);
  const ceMois = todayLocalIso().slice(0, 7);
  const vide = !tous ? traduire('Chargement…') : onglet === 'mois' ? traduire('Pas de séance ce mois-ci.') : s ? traduire('Cette séance n’a pas encore de chiffres à montrer.') : idSeance ? traduire('Chargement…') : traduire('Pas encore de séance à partager.');
  const changerMois = (m: string) => {
    if (m < premierMois || m > ceMois) return;
    setMois(m);
    setPage(0);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 8 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 }}>
        <RoundButton icon="back" label={traduire('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/mes-cartes' as never))} />
        <Ink size={17} weight="black">{traduire('Partager')}</Ink>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 28 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginTop: 6 }}>
          <Pastille actif={onglet === 'seance'} label={traduire('Séance')} onPress={() => changerOnglet('seance')} />
          <Pastille actif={onglet === 'mois'} label={traduire('Mois')} onPress={() => changerOnglet('mois')} />
        </View>

        {onglet === 'mois' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 }}>
            <View style={{ opacity: moisPrec < premierMois ? 0.3 : 1 }}>
              <RoundButton icon="back" label={traduire('Mois d’avant')} onPress={() => changerMois(moisPrec)} />
            </View>
            <Ink size={16} weight="extraBold" style={{ minWidth: 150, textAlign: 'center' }}>{libelleMois || mois}</Ink>
            <View style={{ opacity: moisSuiv > ceMois ? 0.3 : 1 }}>
              <Pressable onPress={() => changerMois(moisSuiv)} accessibilityRole="button" accessibilityLabel={traduire('Mois d’après')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="chevron" size={18} color={c.ink} />
              </Pressable>
            </View>
          </View>
        ) : null}

        {elements.length ? (
          <>
            <FlatList
              key={`${onglet}-${mois}-${cacher}`}
              ref={liste}
              data={elements}
              keyExtractor={(e) => e.cle}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
              style={{ flexGrow: 0, marginTop: 14 }}
              renderItem={({ item }) => (
                <View style={{ width, alignItems: 'center' }}>
                  <View ref={refDe(`${onglet}-${item.cle}`)} collapsable={false} style={{ borderRadius: 34 }}>
                    {item.dessin(taille)}
                  </View>
                </View>
              )}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 }}>
              {elements.map((e, i) => <View key={e.cle} style={{ width: i === page ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === page ? c.accent : c.border }} />)}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20, paddingTop: 16 }}>
              {elements.map((e, i) => (
                <Pressable key={e.cle} onPress={() => aller(i)} accessibilityRole="button" accessibilityLabel={e.nom} accessibilityState={{ selected: i === page }} style={{ alignItems: 'center', gap: 5, width: 68 }}>
                  <View pointerEvents="none" style={{ borderRadius: 12, borderWidth: 2.5, borderColor: i === page ? c.accent : 'transparent', padding: 1.5 }}>
                    {e.dessin(60)}
                  </View>
                  <Ink size={11} weight="bold" color={i === page ? c.ink : c.textSecondary} numberOfLines={1}>{e.nom}</Ink>
                </Pressable>
              ))}
            </ScrollView>

            <View style={{ paddingHorizontal: 20, marginTop: 22, gap: 10 }}>
              <Ink size={12} weight="black" color={c.textSecondary} style={{ letterSpacing: 1.2 }}>{traduire('LE FOND')}</Ink>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {ORDRE_FONDS.map((f) => <Pastille key={f} actif={fond === f} label={NOMS_FONDS[f]} onPress={() => void choisirFond(f)} />)}
              </View>
              {fond === 'photo' ? (
                <Pressable onPress={() => void choisirFond('photo')} accessibilityRole="button" accessibilityLabel={traduire('Changer de photo')} style={{ minHeight: 44, justifyContent: 'center' }}>
                  <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Changer de photo')}</Ink>
                </Pressable>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 16, minHeight: 56, marginTop: 4 }}>
                <View style={{ flex: 1 }}>
                  <Ink size={15} weight="extraBold">{traduire('Cacher mes charges')}</Ink>
                  <Ink size={12} color={c.textSecondary}>{traduire('Les kilos ne s’affichent plus sur la carte')}</Ink>
                </View>
                <Switch value={cacher} onValueChange={changerCacher} accessibilityLabel={traduire('Cacher mes charges')} />
              </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4, marginTop: 24, paddingHorizontal: 12 }}>
              {onglet === 'seance' ? <Action icone="plus" label={traduire('Fil YOROI')} onPress={versLeFil} plein /> : null}
              <Action icone="share" label={traduire('Partager')} onPress={() => actuelle && void shareCard(refDe(`${onglet}-${actuelle.cle}`), traduire('Partager ma carte YOROI'), undefined, 'derniere_seance')} />
              <Action icone="download" label={traduire('Enregistrer')} onPress={() => actuelle && void saveCard(refDe(`${onglet}-${actuelle.cle}`))} />
              <Action icone="text" label={traduire('Copier le texte')} onPress={texte} />
            </View>
            <Ink size={12.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', marginTop: 18 }}>{traduire('Tague @yoroi.app sur tes stories')}</Ink>

            <Pressable onPress={() => router.push((onglet === 'seance' && idSeance ? `/carte?moment=seance&id=${idSeance}` : '/mes-cartes') as never)} accessibilityRole="button" accessibilityLabel={traduire('Plus de cartes')} style={{ alignSelf: 'center', marginTop: 10, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
              <Ink size={15} weight="extraBold" color={c.accentText}>{traduire('Plus de cartes')}</Ink>
            </Pressable>
          </>
        ) : (
          <View style={{ padding: 24 }}>
            <Ink size={15} color={c.textSecondary}>{vide}</Ink>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
