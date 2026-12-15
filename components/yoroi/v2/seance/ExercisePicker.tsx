/**
 * Choix d'un exercice : recherche, recents en premier, filtre par groupe musculaire.
 * 16 octobre : noms francais affiches, recherche dans toutes les categories des la premiere lettre
 * (nom francais, nom anglais, mots de salle, muscle), voir lib/v2/seance/rechercheExo.ts.
 * 24 octobre 2026 : grand champ de recherche en tete, liste « Tous » rangee par muscle avec un titre par muscle,
 * « Ajouter « xxx » comme exercice » quand rien ne correspond. Les recherches sans resultat sont gardees en local
 * (lib/v2/seance/recherchesIntrouvables.ts) pour ajouter les exercices manquants a la prochaine mise a jour.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { DeviceEventEmitter, FlatList, Image, Modal, Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { fontStyle } from '@/components/yoroi/fonts';
import { MUSCLE_ORDER, bestSet, normName, setLabel, strengthLibrary } from '@/lib/v2/seance/history';
import { chercherExos, construireCatalogue, nomFr, seFaitAvecLigne } from '@/lib/v2/seance/rechercheExo';
import type { ExerciseHistory } from '@/lib/v2/seance/history';
import { niceGroup, relativeDay } from '@/lib/v2/seance/format';
import { Icon } from './Icon';
import { MachineFinder, MachineFinderButton } from './MachineFinder';
import { OMBRE_CARTE, ton } from '@/components/yoroi/v2/seance/pastel';
import { fondAjouter, PlusPastille } from '@/components/yoroi/v2/accueil/kit';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { traduire } from '@/lib/i18n/tr';
import { noterRecherche } from '@/lib/v2/seance/recherchesIntrouvables';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { chargerEcartes, ecarterExercice, ecartesEnBas, remettreExercice } from '@/lib/v2/seances/exercicesEcartes';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { sansPrise } from '@/lib/v2/seance/prise';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import { CreerExercice } from './CreerExercice';
import { chargerMachinesPerso, EXOS_PERSO_CHANGES, machinesEnMemoire } from '@/lib/v2/seances/machinesPerso';
import type { MachinePerso } from '@/lib/v2/seances/machinesPerso';
import { FILTRES_MATERIEL, type MaterielFiltre } from '@/lib/v2/seance/materielBiblio';

// en toutes lettres pour que chaque libellé soit traduit
function libelleMateriel(id: MaterielFiltre): string {
  switch (id) {
    case 'barre': return traduire('Barre');
    case 'halteres': return traduire('Haltères');
    case 'machine': return traduire('Machine');
    case 'poulie': return traduire('Poulie');
    case 'corps': return traduire('Sans matériel');
    case 'kettlebell': return traduire('Kettlebell');
    case 'elastique': return traduire('Élastique');
    case 'sangles': return traduire('Sangles TRX');
    case 'accessoire': return traduire('Petit matériel');
  }
}

type Item = { key: string; name: string; autre?: string; noms?: string[]; muscle: string; history?: ExerciseHistory; count?: number; rang?: number };
type Ligne = { kind: 'titre'; key: string; muscle: string; n: number } | { kind: 'exo'; key: string; item: Item };
/** 5 décembre 2026 : deux exercices par rangée, en grandes cartes */
type Rangee = { kind: 'titre'; key: string; muscle: string; n: number } | { kind: 'paire'; key: string; items: Item[] };

/** temps de pause apres la derniere lettre avant de garder une recherche sans resultat */
const PAUSE_RECHERCHE_MS = 1200;

type Props = {
  visible: boolean;
  onClose: () => void;
  onPick: (name: string, muscle?: string) => void;
  history: Map<string, ExerciseHistory>;
  recent: string[];
  /** exercices deja dans la seance, signales d'une coche */
  already: string[];
  /** 26 octobre 2026 : changer un exercice de programme, le muscle de l'exercice remplace s'ouvre en premier */
  muscleDepart?: string;
  /** titre du haut, « Ajouter un exercice » par defaut */
  titre?: string;
};

/** le temps que la fenetre des machines finisse de se fermer avant de fermer celle ci */
const ATTENTE_FERMETURE_MS = 450;

export function ExercisePicker({ visible, onClose, onPick, history, recent, already, muscleDepart, titre }: Props) {
  const { theme } = useYoroiTheme();
  // 30 octobre 2026 : un sticker sur les listes vides (rien en Encre japonaise, comme avant)
  const illus = useIllustrations();
  const unite = useUnitePoids();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string | null>(recent.length > 0 ? 'recents' : null);
  const [machines, setMachines] = useState(false);
  // 30 novembre 2026 : filtre par matériel, en plus du muscle et de la recherche
  const [materiel, setMateriel] = useState<MaterielFiltre | null>(null);
  // 13 novembre 2026 (ecran noir apres un exercice de poulie) : un exercice choisi dans « Trouve ta machine »
  // fermait les deux fenetres en meme temps (celle des machines, posee sur celle-ci). Sur iPhone, l'app restait
  // bloquee sur un fond noir. On ferme d'abord la fenetre des machines, puis on ajoute l'exercice.
  const [choixMachine, setChoixMachine] = useState<{ name: string; muscle?: string } | null>(null);
  const [focus, setFocus] = useState(false);
  const dejaNote = useRef('');
  // 26 octobre 2026 : « Creer mon exercice » visible tout de suite, pas seulement apres une recherche vide
  const champ = useRef<TextInput>(null);
  const [creation, setCreation] = useState(false);
  // 7 décembre 2026 : « Créer » ouvre la fiche complète (photo, matériel, muscles, type), comme sur Hevy
  const [creer, setCreer] = useState(false);

  // 7 décembre 2026 : tes exercices créés sont dans la liste dès leur création, même jamais faits
  const [perso, setPerso] = useState<MachinePerso[]>(machinesEnMemoire());
  useEffect(() => {
    chargerMachinesPerso().then(setPerso, () => {});
    const sub = DeviceEventEmitter.addListener(EXOS_PERSO_CHANGES, () => setPerso([...machinesEnMemoire()]));
    return () => sub.remove();
  }, []);
  const all = useMemo<Item[]>(() => {
    const cat: Item[] = construireCatalogue(strengthLibrary(), history, normName);
    const cles = new Set(cat.map((i) => i.key));
    for (const m of perso) {
      const key = normName(m.nom);
      if (!cles.has(key)) { cles.add(key); cat.push({ key, name: m.nom, muscle: m.muscle, count: 0 }); }
    }
    return cat;
  }, [history, perso]);

  // nom enregistre pour un exercice de la bibliotheque : celui de ton historique s'il existe, sinon le francais
  const nommer = useMemo(() => {
    const byKey = new Map<string, string>();
    for (const i of all) {
      byKey.set(i.key, i.name);
      if (i.autre) byKey.set(normName(i.autre), i.name);
    }
    return (n: string) => byKey.get(normName(n)) ?? nomFr(n);
  }, [all]);

  const groups = useMemo(() => {
    const present = new Set(all.map((i) => i.muscle));
    const ordered = MUSCLE_ORDER.filter((g) => present.has(g));
    const rest = Array.from(present).filter((g) => !MUSCLE_ORDER.includes(g)).sort();
    return [...ordered, ...rest];
  }, [all]);

  // le muscle de depart s'il existe dans la bibliotheque, a chaque ouverture
  useEffect(() => {
    if (visible && muscleDepart && groups.includes(muscleDepart)) {
      setGroup(muscleDepart);
      setQuery('');
    }
  }, [visible, muscleDepart, groups]);

  const alreadySet = useMemo(() => new Set(already.map(normName)), [already]);

  // 30 octobre 2026 : tes exercices ecartes (Remplacer, en seance) restent choisissables, en bas, marques « Écarté »
  const [ecartes, setEcartes] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!visible) return;
    chargerEcartes().then((l) => setEcartes(new Set(l.map((e) => normName(e.nom)))), () => {});
  }, [visible]);
  const estEcarte = useCallback((i: Item) => ecartes.has(i.key) || ecartes.has(normName(sansPrise(i.name).base)) || (!!i.autre && ecartes.has(normName(i.autre))), [ecartes]);

  // 15 décembre 2026 : tous les noms de la ligne comptent (nom de la bibliothèque, exercices affichés sous le même nom,
  // nom de ton historique avec une prise), sinon un exercice disparaissait du filtre (Abdos + Haltères vide)
  const avecMateriel = useCallback((l: Item[]) => (materiel ? l.filter((i) => seFaitAvecLigne(i, materiel)) : l), [materiel]);

  const list = useMemo<Item[]>(() => {
    // en tapant, on cherche partout : le filtre de muscle ne cache plus rien (le filtre de matériel, lui, reste)
    if (query.trim()) return ecartesEnBas(avecMateriel(chercherExos(all, query)), estEcarte);
    if (group === 'recents') {
      return ecartesEnBas(avecMateriel(recent.map((k) => all.find((i) => i.key === k)).filter((i): i is Item => !!i)).slice(0, 40), estEcarte);
    }
    const base = avecMateriel(group ? all.filter((i) => i.muscle === group) : all);
    return ecartesEnBas([...base].sort((a, b) => (b.history?.count ?? 0) - (a.history?.count ?? 0) || a.name.localeCompare(b.name, 'fr')), estEcarte);
  }, [all, query, group, recent, estEcarte, avecMateriel]);

  // « Tous » sans recherche : un titre par muscle, dans l'ordre des muscles
  const lignes = useMemo<Ligne[]>(() => {
    const exos = (l: Item[]): Ligne[] => l.map((item) => ({ kind: 'exo', key: item.key, item }));
    if (query.trim() || group !== null) return exos(list);
    const parMuscle = new Map<string, Item[]>();
    for (const i of list) {
      const arr = parMuscle.get(i.muscle) ?? [];
      arr.push(i);
      parMuscle.set(i.muscle, arr);
    }
    const out: Ligne[] = [];
    for (const g of groups) {
      const arr = parMuscle.get(g);
      if (!arr?.length) continue;
      out.push({ kind: 'titre', key: `titre-${g}`, muscle: g, n: arr.length }, ...exos(arr));
    }
    return out;
  }, [list, query, group, groups]);

  // 5 décembre 2026 (Houari : « en mettre plein les yeux ») : les exercices deux par deux, en grandes cartes
  const rangees = useMemo<Rangee[]>(() => {
    const out: Rangee[] = [];
    let attente: Item[] = [];
    const vider = () => {
      if (attente.length) out.push({ kind: 'paire', key: attente.map((i) => i.key).join('|'), items: attente });
      attente = [];
    };
    for (const l of lignes) {
      if (l.kind === 'titre') {
        vider();
        out.push(l);
      } else {
        attente.push(l.item);
        if (attente.length === 2) vider();
      }
    }
    vider();
    return out;
  }, [lignes]);
  const { width: largeurEcran } = useWindowDimensions();
  const largeurCarte = Math.min(260, Math.floor((Math.min(largeurEcran, 700) - 44 - 10) / 2));

  // recherche sans resultat : seulement le terme final, apres une pause
  const nbResultats = list.length;
  useEffect(() => {
    const q = query.trim();
    // avec un filtre de matériel, zéro résultat ne veut pas dire que l'exercice manque
    if (q.length < 3 || nbResultats > 0 || materiel) return;
    const t = setTimeout(() => noter(q), PAUSE_RECHERCHE_MS);
    return () => clearTimeout(t);
  }, [query, nbResultats, materiel]);

  function noter(q: string) {
    const k = q.toLowerCase();
    if (dejaNote.current === k) return;
    dejaNote.current = k;
    void noterRecherche(q, 0);
  }

  useEffect(() => {
    if (machines || creer || !choixMachine) return;
    const t = setTimeout(() => {
      setChoixMachine(null);
      pick(choixMachine.name, choixMachine.muscle);
    }, ATTENTE_FERMETURE_MS);
    return () => clearTimeout(t);
  }, [machines, creer, choixMachine]); // eslint-disable-line react-hooks/exhaustive-deps

  const exact = query.trim() && all.some((i) => normName(i.name) === normName(query) || (!!i.autre && normName(i.autre) === normName(query)));

  const pick = (name: string, muscle?: string) => {
    onPick(name, muscle);
    setQuery('');
  };

  // exercice cree a la main : c'est aussi un exercice qui manque a la bibliotheque
  const ajouterPerso = () => {
    const q = query.trim();
    if (!q) return;
    noter(q);
    setCreer(true);
  };

  const chip = (id: string | null, label: string) => {
    // pendant une recherche, c'est « Tous » qui est allume : on cherche dans toutes les categories
    const on = query.trim() ? id === null : group === id;
    return (
      <Pressable key={id ?? 'tous'} onPress={() => { setGroup(id); setQuery(''); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center', backgroundColor: on ? c.primary : c.surface }}>
        <Ink size={13} weight={on ? 'extraBold' : 'bold'} color={on ? c.onPrimary : c.textSecondary}>{label}</Ink>
      </Pressable>
    );
  };

  // une carte d'exercice de la grille
  const carteExo = (item: Item) => {
            const last = item.history ? bestSet(item.history.lastSets) : null;
            const inSession = alreadySet.has(item.key);
            return (
              <Pressable
                key={item.key}
                onPress={() => pick(item.name, item.muscle)}
                // 30 novembre 2026 : appui long, « Je n'aime pas cet exercice » (il passe en bas et n'est plus proposé), ou le remettre
                onLongPress={() => {
                  const nom = sansPrise(item.name).base;
                  const ecarte = estEcarte(item);
                  appAlert(sansTiret(traduire(item.name)), ecarte ? traduire('Il te sera de nouveau proposé.') : traduire('Il ne te sera plus proposé, ni dans tes programmes ni comme remplaçant.'), [
                    { text: traduire('Annuler'), style: 'cancel' },
                    ecarte
                      ? { text: traduire('Le remettre'), onPress: () => { void remettreExercice(nom).then((l) => setEcartes(new Set(l.map((e) => normName(e.nom))))); } }
                      : { text: traduire('Je ne l’aime pas'), style: 'destructive', onPress: () => { void ecarterExercice(nom, 'naime').then((l) => setEcartes(new Set(l.map((e) => normName(e.nom))))); } },
                  ]);
                }}
                accessibilityHint={traduire('Appui long : je n’aime pas cet exercice')}
                accessibilityRole="button"
                accessibilityLabel={traduire("Ajouter {0}", sansTiret(traduire(item.name)))}
                style={({ pressed }) => ({ flex: 1, minWidth: 0, borderRadius: 22, overflow: 'hidden', backgroundColor: pressed ? c.fillSubtle : c.surface, transform: [{ scale: pressed ? 0.98 : 1 }], ...OMBRE_CARTE })}
              >
                {/* 5 décembre 2026 : la grande image de l'exercice en haut de la carte, le nom dessous */}
                <View style={{ backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingTop: 10 }}>
                  <VignetteExo nom={sansPrise(item.name).base} muscle={item.muscle} taille={largeurCarte - 20} arrondi={16} />
                </View>
                <View style={{ gap: 2, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, minHeight: 66 }}>
                  <Ink size={14.5} weight="extraBold" numberOfLines={2} style={{ lineHeight: 18 }}>{sansTiret(traduire(item.name))}</Ink>
                  <Ink size={12} color={c.textMuted} numberOfLines={1}>
                    {estEcarte(item) ? <Ink size={12} weight="extraBold" color={c.textSecondary}>{`${traduire('Écarté')}, `}</Ink> : null}
                    {niceGroup(item.muscle)}
                    {last && item.history ? `, ${setLabel(last, unite)} ${relativeDay(item.history.lastDate)}` : ''}
                  </Ink>
                </View>
                {inSession ? (
                  <View style={{ position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 12, backgroundColor: ton('menthe').fond, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="check" size={16} color={ton('menthe').encre} strokeWidth={3} />
                  </View>
                ) : (
                  <View style={{ position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="plus" size={16} color={c.onPrimary} strokeWidth={3} />
                  </View>
                )}
              </Pressable>
            );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 }}>
          <Ink size={26} weight="black" tight style={{ flex: 1 }}>{titre ?? traduire("Ajouter un exercice")}</Ink>
          <Pressable onPress={() => setCreer(true)} accessibilityRole="button" accessibilityLabel={traduire('Créer un exercice')} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, marginRight: 8, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: fondAjouter(pressed) })}>
            <Icon name="plus" size={16} color={c.accentText} strokeWidth={2.8} />
            <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Créer')}</Ink>
          </Pressable>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={traduire("Fermer")} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={18} strokeWidth={2.6} />
          </Pressable>
        </View>

        <View style={{ marginHorizontal: 22, marginTop: 16, height: 60, borderRadius: 20, backgroundColor: c.surface, borderWidth: focus ? 2 : 0, borderColor: focus ? c.primary : c.border, ...OMBRE_CARTE, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, gap: 12 }}>
          <Icon name="search" size={22} color={focus ? c.onPrimary : c.textMuted} strokeWidth={2.4} />
          <TextInput
            ref={champ}
            value={query}
            onChangeText={setQuery}
            placeholder={creation ? traduire("Nom de ton exercice") : traduire("Développé, squat, tractions...")}
            placeholderTextColor={c.textMuted}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            clearButtonMode="never"
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            accessibilityLabel={traduire("Chercher un exercice")}
            style={[fontStyle('bold'), { flex: 1, fontSize: 18, color: c.ink, paddingVertical: 0 }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={traduire("Effacer la recherche")} hitSlop={6} style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="close" size={14} color={c.textSecondary} strokeWidth={2.8} />
              </View>
            </Pressable>
          ) : null}
        </View>

        <View style={{ height: 58 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingHorizontal: 22, alignItems: 'center' }}>
            {recent.length > 0 ? chip('recents', traduire('Récents')) : null}
            {chip(null, traduire('Tous'))}
            {groups.map((g) => chip(g, niceGroup(g)))}
          </ScrollView>
        </View>

        <View style={{ height: 50, marginTop: -6 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingHorizontal: 22, alignItems: 'center' }}>
            {/* 4 décembre 2026 (retours : « y a pas les exercices à la maison ») : « Sans matériel » en premier */}
            {[...FILTRES_MATERIEL].sort((a, b) => Number(b.id === 'corps') - Number(a.id === 'corps')).map((f) => {
              const on = materiel === f.id;
              return (
                <Pressable key={f.id} onPress={() => setMateriel(on ? null : f.id)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={traduire('Matériel : {0}', libelleMateriel(f.id))} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center', borderWidth: 1.5, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.fillSubtle : 'transparent' }}>
                  <Ink size={12} weight={on ? 'extraBold' : 'bold'} color={on ? c.ink : c.textSecondary}>{libelleMateriel(f.id)}</Ink>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 16 octobre : retrouver l'exercice par l'image de la machine, ou par une photo. Cache pendant la recherche. */}
        {query.trim() ? null : (
          <View style={{ marginHorizontal: 22, marginBottom: 8 }}>
            <MachineFinderButton onPress={() => setMachines(true)} />
          </View>
        )}

        <FlatList
          data={rangees}
          keyExtractor={(l) => l.key}
          // 12 décembre 2026 (fluidité 120 Hz) : la bibliothèque compte des centaines d'exercices avec image ;
          // on rend par petits paquets et on libère ce qui sort de l'écran
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={40}
          windowSize={9}
          removeClippedSubviews={Platform.OS === 'android'}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: insets.bottom + 30, gap: 8 }}
          ListEmptyComponent={
            query.trim() ? (
              <View style={{ paddingVertical: 28, alignItems: 'center', gap: 14 }}>
                {illus.stickers ? <Image source={illus.img('recherche')} style={{ width: 64, height: 64 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
                <View style={{ alignItems: 'center', gap: 4 }}>
                  <Ink size={16} weight="extraBold" style={{ textAlign: 'center' }}>{traduire("Aucun exercice pour « {0} »", query.trim())}</Ink>
                  <Ink size={13} color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire("Essaie un autre mot, en français ou en anglais, ou crée l’exercice tel quel.")}</Ink>
                </View>
                <BoutonPrincipal onPress={ajouterPerso} haptique="none" accessibilityLabel={traduire("Créer l’exercice {0}", query.trim())} label={traduire("Ajouter « {0} » comme exercice", query.trim())} tailleTexte={16} lignes={1} style={{ alignSelf: 'stretch' }} icone={(col) => <Icon name="plus" size={20} color={col} strokeWidth={2.8} />} />
              </View>
            ) : (
              <View style={{ paddingVertical: 40, alignItems: 'center', gap: 12 }}>
                {illus.stickers ? <Image source={illus.img('carnet_vide')} style={{ width: 64, height: 64 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
                <Ink size={15} color={c.textSecondary}>{materiel ? traduire("Aucun exercice avec ce matériel ici.") : traduire("Aucun exercice ici pour l’instant.")}</Ink>
              </View>
            )
          }
          ListHeaderComponent={
            query.trim() ? null : (
              <Pressable onPress={() => { setCreation(true); setCreer(true); }} accessibilityRole="button" accessibilityLabel={traduire('Créer mon exercice')} style={({ pressed }) => ({ minHeight: 54, borderRadius: 18, paddingHorizontal: 16, marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: fondAjouter(pressed) })}>
                <PlusPastille />
                <View style={{ flex: 1 }}>
                  <Ink size={15} weight="extraBold" color={c.accentText}>{traduire('Créer mon exercice')}</Ink>
                  <Ink size={12} color={c.textSecondary}>{traduire('Pas dans la liste ? Crée le tien, avec une photo de la machine')}</Ink>
                </View>
              </Pressable>
            )
          }
          ListFooterComponent={
            query.trim() && !exact && list.length > 0 ? (
              <Pressable onPress={ajouterPerso} accessibilityRole="button" accessibilityLabel={traduire("Créer l’exercice {0}", query.trim())} style={({ pressed }) => ({ minHeight: 56, borderRadius: 18, paddingHorizontal: 16, marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: fondAjouter(pressed) })}>
                <PlusPastille />
                <Ink size={15} weight="extraBold" color={c.accentText} style={{ flex: 1 }} numberOfLines={1}>{traduire("Pas dans la liste ? Ajouter « {0} » comme exercice", query.trim())}</Ink>
              </Pressable>
            ) : null
          }
          renderItem={({ item: ligne }) => {
            if (ligne.kind === 'titre') {
              return (
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingTop: 14, paddingBottom: 2, paddingHorizontal: 4 }} accessibilityRole="header">
                  <Ink size={13} weight="black" color={c.textSecondary}>{niceGroup(ligne.muscle)}</Ink>
                  <Ink size={12} color={c.textMuted}>{ligne.n}</Ink>
                </View>
              );
            }
            return (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {ligne.items.map((item) => carteExo(item))}
                {ligne.items.length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            );
          }}
        />
        <CreerExercice
          visible={creer}
          onClose={() => setCreer(false)}
          nomDepart={query.trim()}
          muscleDepart={group && groups.includes(group) ? group : muscleDepart ?? null}
          onCree={(nom, muscle) => { setChoixMachine({ name: nom, muscle }); setCreer(false); }}
        />
        <MachineFinder visible={machines} onClose={() => setMachines(false)} onPick={(name, muscle) => { setChoixMachine({ name, muscle }); setMachines(false); }} nommer={nommer} />
      </View>
    </Modal>
  );
}
