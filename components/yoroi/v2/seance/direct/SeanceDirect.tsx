/**
 * 7 décembre 2026 (maquette validée par Houari : « Voilà magnifique ») : les morceaux de la séance en direct.
 * CarteCoachDirect : le coach en crème, l'objectif du jour, ta forme (faible, normal, en forme) et sa phrase.
 * ListeSeries : tes séries de travail en tableau (série, précédent, charge, répétitions, coche), modifiables
 * directement, la coche qui se retire, le record en or, les disques de chaque côté pour la barre.
 * SuiteSeance : la suite de ta séance en vignettes ; un toucher ouvre l'aperçu, l'exercice en cours ne change pas.
 * MonteeEchauffement : tes séries de montée en charge, cochées une à une, dans l'étape d'échauffement.
 * ChoixRessenti : facile, correct, dur, après une série, pendant le repos.
 * La logique est dans lib/v2/seance/direct.ts.
 */
import React from 'react';
import { AppState, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { fontFamilies } from '@/components/yoroi/fonts';
import Reanimated, { Easing, FadeIn, ZoomIn, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { ton } from '@/components/yoroi/v2/seance/pastel';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { impactAsync, ImpactFeedbackStyle, selectionAsync } from '@/lib/v2/vibrations';
import { appuiFin, appuiReglage, etiquettePas, grosPasMaintenu, lireSaisie, pasDuReglage, PAS_FIN, type CleReglage } from '@/lib/v2/seance/pasReglage';
import { delaiRepetition, heureAppui, RAFALE_VIDE, REPETITION_GROS_MS, REPETITION_MS, valeurSuivante, type Rafale } from '@/lib/v2/seances/pasRapide';
import { fmtNum } from '@/lib/v2/seance/format';
import { kgDepuisSaisie, saisieDepuisKg } from '@/lib/v2/unitePoids';
import { disquesParCote, type MonMateriel } from '@/lib/v2/seance/disques';
import { useMaBarre } from '@/lib/v2/seance/maBarre';
import { barreOlympique } from '@/lib/v2/programmes/materiel';
import type { Forme, Ressenti } from '@/lib/v2/seance/direct';
import type { LiveSet } from '@/lib/v2/seance/model';
import { traduire } from '@/lib/i18n/tr';
import { dureeCibleSerie } from '@/lib/v2/seance/horloge';
import { ChronoSerie } from '@/components/yoroi/v2/seance/horloge/ChronoSerie';
import { changementsReglage, serieCiblee, toucherCase, type CleSerie } from '@/lib/v2/seance/selectionSerie';
import { a11yReps, badgeObjectif } from '@/lib/v2/seance/objectifCoach';
import { recordEnVue as battraitRecord } from '@/lib/v2/seance/recordsSeance';
import type { Meilleurs } from '@/lib/v2/seances/correctionSerie';

const OR = { fond: '#FFF1C9', encre: '#8A6200', vif: '#D9A21B' };
const VERT = '#1C6B45';
const tic = () => { selectionAsync().catch(() => {}); };

type Unite = 'kg' | 'lb';
const charge = (kg: number, unite: Unite) => (unite === 'lb' ? traduire('{0} lb', fmtNum(Math.round(saisieDepuisKg(kg, unite)))) : traduire('{0} kg', fmtNum(kg)));

function Puce({ label, actif, onPress }: { label: string; actif: boolean; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={() => { tic(); onPress(); }}
      accessibilityRole="button"
      accessibilityState={{ selected: actif }}
      style={({ pressed }) => ({ flex: 1, minHeight: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, backgroundColor: actif ? c.ink : pressed ? c.fillSoft : c.surface })}
    >
      <Ink size={13} weight="extraBold" color={actif ? c.surface : c.ink} numberOfLines={1}>{label}</Ink>
    </Pressable>
  );
}

/** le coach en direct : l'objectif du jour, ta forme, et la phrase du moment */
export function CarteCoachDirect({ objectif, message, forme, onForme, record, alerte }: { objectif: string | null; message: string | null; forme: Forme; onForme?: (f: Forme) => void; record?: boolean; alerte?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const t = ton('creme');
  return (
    <View style={{ borderRadius: 24, backgroundColor: record ? OR.fond : t.fond, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <StickerSinon nom="coach" taille={34} />
        <View style={{ flex: 1 }}>
          <Ink size={11.5} weight="black" color={record ? OR.encre : t.encre} style={{ letterSpacing: 0.8 }}>{traduire('TON COACH EN DIRECT')}</Ink>
          {objectif ? <TexteColore texte={objectif} taille={14} couleur={c.ink} lignes={3} /> : null}
        </View>
      </View>
      {message ? (
        <Reanimated.View key={message} entering={FadeIn.duration(320)} accessibilityLiveRegion="polite" style={{ borderRadius: 16, borderTopLeftRadius: 4, backgroundColor: alerte ? ton('peche').fond : c.surface, paddingVertical: 10, paddingHorizontal: 12 }}>
          <TexteColore texte={message} taille={14.5} couleur={c.ink} style={{ lineHeight: 20 }} />
        </Reanimated.View>
      ) : null}
      {onForme ? (
        <View style={{ gap: 6 }}>
          <Ink size={12} weight="extraBold" color={c.textSecondary}>{traduire('Comment tu te sens aujourd’hui ?')}</Ink>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Puce label={traduire('Faible')} actif={forme === 'faible'} onPress={() => onForme('faible')} />
            <Puce label={traduire('Normal')} actif={forme === 'normal'} onPress={() => onForme('normal')} />
            <Puce label={traduire('En forme')} actif={forme === 'forme'} onPress={() => onForme('forme')} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** les disques de chaque côté, pour une barre olympique */
export function texteDisques(nom: string, kg: number, unite: Unite, materiel?: MonMateriel): string | null {
  if (!barreOlympique(nom) || !(kg > 0)) return null;
  const total = Math.round(saisieDepuisKg(kg, unite) * 100) / 100;
  // 7 décembre 2026 : ta barre et tes disques s'ils sont réglés (lib/v2/seance/maBarre.ts)
  const d = materiel ? disquesParCote(total, unite, materiel.barre, materiel.disques) : disquesParCote(total, unite);
  if (!d || (!d.cote.length && !(d.reste > 0))) return null;
  // 7 décembre 2026 (relecture) : comme AideBarre, ce qui manque quand tes disques ne tombent pas juste
  const u = unite === 'lb' ? 'lb' : 'kg';
  const manque = Math.round((d.reste / 2) * 100) / 100;
  if (!d.cote.length) return traduire('Il manque {0} {1} de chaque côté', fmtNum(manque), u);
  const base = traduire('De chaque côté : {0}', d.cote.map((x) => fmtNum(x)).join(' + '));
  return manque > 0 ? `${base}, ${traduire('il manque {0} {1} de chaque côté', fmtNum(manque), u)}` : base;
}

/**
 * Tes séries de travail, en tableau comme Hevy (7 décembre 2026, Houari : « j'ai validé sans faire exprès, je ne
 * peux pas revenir en arrière ; Hevy le fait bien, je préfère voir comme ça »).
 * Une ligne par série : le numéro, ce que tu as fait la dernière fois, la charge et les répétitions qu'on tape
 * directement, et la coche. Toucher une coche verte la retire : la série redevient à faire et se corrige.
 * Les séries d'échauffement n'y sont jamais (elles ont leur étape).
 */
function CaseNombre({ valeur, onValeur, label, actif, fait, choisie, saisie, onToucher, onFinSaisie, entier, objectif, record = false }: {
  valeur: number;
  /**
   * 11 décembre 2026 (Houari : « quand je monte au dessus de mon record, la case doit passer en doré tout de suite ») :
   * la valeur saisie bat ton record, la case passe en or pendant la saisie, avant même de valider.
   */
  record?: boolean;
  /**
   * 8 décembre 2026 (Houari : « mets le +1, avec une couleur, encourage ») : la valeur annoncée par le coach.
   * La case passe à la couleur d'accent (celle de la coche qui pulse), le badge « +1 » à côté du nombre, et le
   * lecteur d'écran dit « 11 répétitions, objectif du coach ».
   */
  objectif?: { badge: string | null; a11y: string } | null;
  onValeur: (v: number) => void;
  label: string;
  actif: boolean;
  fait: boolean;
  /** la série porte la rangée − / + (la case est encadrée) */
  choisie?: boolean;
  /** la case est ouverte au clavier */
  saisie?: boolean;
  /** un toucher (long : appui long, le clavier tout de suite) */
  onToucher?: (long: boolean) => void;
  onFinSaisie?: () => void;
  /** plaques : un nombre entier */
  entier?: boolean;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const texte = fmtNum(valeur);
  const fond = record ? OR.fond : fait ? 'transparent' : actif || choisie ? c.surface : c.fillSoft;
  const cadre = record ? 2 : choisie || (actif && !fait) || objectif ? 1.5 : 0;
  const couleurCadre = record ? OR.vif : c.accent;
  const mouvementReduit = useMouvementReduit();
  // 7 décembre 2026 (Houari : « pas le clavier, les gros − / + ») : la case n'ouvre plus le clavier au premier
  // toucher. Elle choisit la série (la rangée − / + vient dessous) ; le clavier vient au deuxième toucher.
  if (saisie) {
    return (
      <TextInput
        defaultValue={texte}
        autoFocus
        keyboardType={entier ? 'number-pad' : 'decimal-pad'}
        selectTextOnFocus
        returnKeyType="done"
        accessibilityLabel={label}
        onEndEditing={(e) => {
          // 31,5 ou 31.5 : la virgule et le point décimal sont acceptés (lireSaisie, pasReglage.ts)
          const v = lireSaisie(String(e.nativeEvent.text));
          if (v !== null && v !== valeur) onValeur(entier ? Math.round(v) : Math.round(v * 100) / 100);
          onFinSaisie?.();
        }}
        style={{ flex: 1, minHeight: 40, borderRadius: 12, textAlign: 'center', fontFamily: fontFamilies.black, fontSize: 16, color: c.ink, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.accent, paddingVertical: 0 }}
      />
    );
  }
  return (
    <Pressable
      onPress={() => { selectionAsync().catch(() => {}); onToucher?.(false); }}
      onLongPress={() => { selectionAsync().catch(() => {}); onToucher?.(true); }}
      delayLongPress={380}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: objectif ? objectif.a11y : texte }}
      accessibilityHint={choisie ? traduire('Touche encore pour taper une valeur') : traduire('Touche pour régler avec moins et plus')}
      hitSlop={2}
      style={({ pressed }) => ({ flex: 1, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.border : fond, borderWidth: cadre, borderColor: couleurCadre })}
    >
      <Ink size={16} weight="black" color={record ? OR.encre : objectif ? c.accentText : undefined} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontVariant: ['tabular-nums'] }}>{entier ? traduire('{0} plq', texte) : texte}</Ink>
      {objectif?.badge ? (
        <Reanimated.View
          key={objectif.badge}
          entering={mouvementReduit === false ? ZoomIn.springify().damping(12) : undefined}
          style={{ position: 'absolute', top: -7, right: -5, minWidth: 24, paddingHorizontal: 5, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent }}
        >
          <Ink size={10.5} weight="black" color="#FFFFFF">{objectif.badge}</Ink>
        </Reanimated.View>
      ) : null}
      {record ? (
        <Reanimated.View
          entering={mouvementReduit === false ? ZoomIn.springify().damping(12) : undefined}
          style={{ position: 'absolute', top: -8, right: -6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: OR.vif }}
        >
          <Ink size={11}>🏆</Ink>
        </Reanimated.View>
      ) : null}
    </Pressable>
  );
}

/**
 * 7 décembre 2026 (Houari : « c'est compliqué à noter, il faut leur faciliter avec plus et moins ») : sous la série
 * en cours, deux gros réglages − / + (charge et répétitions). Le clavier reste possible en touchant la case.
 * 8 décembre 2026 (Houari : « ça doit monter de 1 en 1, comme avant, puis accélérer, 5, 10 ») : pas de 1, et
 * l'accélération du Stepper (lib/v2/seance/pasReglage.ts) en appuis rapprochés comme en appui maintenu. Une
 * vibration légère à chaque pas (réglage Vibrations respecté par lib/v2/vibrations), un choc un peu plus marqué
 * et une bulle « +5 », « +10 » quand le pas change. `nombre` et `onValeur` : dans l'unité affichée.
 */
function Reglage({ libelle, nombre, format, cle, max, onValeur, nomA11y, pasBase, lb = false, fin = false, record = false }: { /** 11 décembre 2026 : la charge bat ton record, le nombre passe en or */ record?: boolean; libelle: string; nombre: number; format: (v: number) => string; cle: CleReglage; max: number; onValeur: (v: number) => void; nomA11y: string; /** un pas imposé, sans accélération (5 secondes) */ pasBase?: number; /** en livres : le saut est de 20 */ lb?: boolean; /** les petits boutons −0,1 et +0,1 sous les gros (la charge, commit 0cbf87ce0) */ fin?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const valeurRef = React.useRef(nombre);
  React.useEffect(() => { valeurRef.current = nombre; }, [nombre]);
  // le dernier onValeur (les séries changent pendant un appui maintenu)
  const onValeurRef = React.useRef(onValeur);
  onValeurRef.current = onValeur;
  const rafale = React.useRef<Rafale>(RAFALE_VIDE);
  const heureTape = React.useRef(0);
  const minuteur = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [bulle, setBulle] = React.useState<string | null>(null);
  const finBulle = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const arreter = () => {
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = null;
  };
  React.useEffect(() => () => { arreter(); if (finBulle.current) clearTimeout(finBulle.current); }, []);
  const montrerBulle = (t: string | null) => {
    if (finBulle.current) clearTimeout(finBulle.current);
    setBulle(t);
    if (t) finBulle.current = setTimeout(() => setBulle(null), 900);
  };
  /** applique une valeur ; changePas : le pas vient de changer (choc plus marqué, bulle) */
  const poser = (v: number, dir: 1 | -1, gros: number | null, changePas: boolean) => {
    if (v === valeurRef.current) return false;
    valeurRef.current = v;
    onValeurRef.current(v);
    if (changePas) {
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      montrerBulle(etiquettePas(dir, gros));
    } else tic();
    return true;
  };
  const appui = (dir: 1 | -1) => {
    const avant = rafale.current;
    const r = appuiReglage(avant, cle, dir, valeurRef.current, heureTape.current || Date.now(), max, pasBase, lb);
    rafale.current = r.rafale;
    const grosAvant = avant.bouton === r.rafale.bouton && r.rafale.compte > 1 ? grosPasMaintenu(cle, r.rafale.compte - 1, pasBase, lb) : null;
    poser(r.valeur, dir, r.gros, r.gros !== grosAvant);
  };
  const maintenir = (dir: 1 | -1) => {
    arreter();
    rafale.current = RAFALE_VIDE;
    let rang = 0;
    let avant: number | null = null;
    const pas = () => {
      rang += 1;
      const gros = grosPasMaintenu(cle, rang, pasBase, lb);
      const v = valeurSuivante(valeurRef.current, dir, pasDuReglage(cle, pasBase).pas, gros, 0, max);
      const change = gros !== avant;
      avant = gros;
      if (!poser(v, dir, gros, change)) return arreter();
      minuteur.current = setTimeout(pas, cle === 'reps' ? delaiRepetition(rang) : gros ? REPETITION_GROS_MS : REPETITION_MS);
    };
    pas();
  };
  // −0,1 / +0,1 : jamais d'accélération, l'appui maintenu répète 0,1 toutes les 150 ms (comme le Stepper)
  const appuiPetit = (dir: 1 | -1) => {
    rafale.current = RAFALE_VIDE;
    poser(appuiFin(valeurRef.current, dir, max), dir, null, false);
  };
  const maintenirPetit = (dir: 1 | -1) => {
    arreter();
    rafale.current = RAFALE_VIDE;
    const pas = () => {
      if (!poser(appuiFin(valeurRef.current, dir, max), dir, null, false)) return arreter();
      minuteur.current = setTimeout(pas, REPETITION_MS);
    };
    pas();
  };
  // petits boutons discrets, mais 44 points de zone de toucher (32 + 6 en haut et en bas)
  const petit = (dir: 1 | -1) => (
    <Pressable
      key={`fin${dir}`}
      onPress={() => appuiPetit(dir)}
      onLongPress={() => maintenirPetit(dir)}
      onPressOut={arreter}
      delayLongPress={280}
      accessibilityRole="button"
      // phrases déjà traduites (celles du Stepper) : « Plus 0,1 kg »
      accessibilityLabel={`${dir > 0 ? traduire('Plus') : traduire('Moins')} ${fmtNum(PAS_FIN)} ${libelle}`}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => ({ flex: 1, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border, backgroundColor: pressed ? c.fillSoft : 'transparent' })}
    >
      <Ink size={13} weight="bold" color={c.textSecondary} style={{ fontVariant: ['tabular-nums'] }}>{`${dir > 0 ? '+' : '\u2212'}${fmtNum(PAS_FIN)}`}</Ink>
    </Pressable>
  );
  const bouton = (icone: 'minus' | 'plus', dir: 1 | -1, a11y: string) => (
    <Pressable
      onPressIn={(e) => { heureTape.current = heureAppui(e); }}
      onPress={() => appui(dir)}
      onLongPress={() => maintenir(dir)}
      onPressOut={arreter}
      delayLongPress={280}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={6}
      style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.accent : c.surface, transform: [{ scale: pressed ? 0.92 : 1 }] })}
    >
      {({ pressed }) => <Icon name={icone} size={20} color={pressed ? '#FFFFFF' : c.accentText} strokeWidth={3} />}
    </Pressable>
  );
  const rangee = (
    <View style={{ flex: fin ? undefined : 1, alignSelf: fin ? 'stretch' : undefined, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {bouton('minus', -1, traduire('Moins : {0}', nomA11y))}
      <View style={{ flex: 1, alignItems: 'center', alignSelf: 'stretch', justifyContent: 'center', borderRadius: 12, backgroundColor: record ? OR.fond : 'transparent' }}>
        <Ink size={17} weight="black" color={record ? OR.encre : undefined} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{format(nombre)}</Ink>
        <Ink size={10.5} weight="extraBold" color={c.textSecondary}>{libelle}</Ink>
        {bulle ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: -14, paddingHorizontal: 7, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent }}>
            <Ink size={11} weight="black" color="#FFFFFF">{bulle}</Ink>
          </View>
        ) : null}
      </View>
      {bouton('plus', 1, traduire('Plus : {0}', nomA11y))}
    </View>
  );
  if (!fin) return rangee;
  return (
    <View style={{ flex: 1, gap: 6 }}>
      {rangee}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {petit(-1)}
        {petit(1)}
      </View>
    </View>
  );
}

/**
 * 8 décembre 2026 (Houari : « il faut qu'on voie que c'est CE bouton là qu'il doit valider ») : la coche de la série
 * en cours, la seule à valider maintenant. Couleur d'accent de l'app (le vert reste aux séries faites), coche blanche,
 * un peu plus grande, ombre douce, et une pulsation discrète (environ 4 %, un cycle toutes les 1,6 s). La pulsation
 * s'arrête avec « Réduire les animations », quand l'écran n'est plus affiché et quand l'app passe en arrière plan.
 */
function CocheAValider({ numero, onPress }: { numero: number; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const mouvementReduit = useMouvementReduit();
  const [ecranVu, setEcranVu] = React.useState(true);
  const [appActive, setAppActive] = React.useState(AppState.currentState === 'active');
  // l'écran affiché ou non : seulement pour démarrer et arrêter l'animation
  useFocusEffect(
    React.useCallback(() => {
      setEcranVu(true);
      return () => setEcranVu(false);
    }, []),
  );
  React.useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setAppActive(st === 'active'));
    return () => sub.remove();
  }, []);
  const echelle = useSharedValue(1);
  const pulse = mouvementReduit === false && ecranVu && appActive;
  React.useEffect(() => {
    if (!pulse) {
      cancelAnimation(echelle);
      echelle.value = 1;
      return;
    }
    const doux = Easing.inOut(Easing.sin);
    echelle.value = withRepeat(withSequence(withTiming(1.04, { duration: 800, easing: doux }), withTiming(1, { duration: 800, easing: doux })), -1, false);
    return () => {
      cancelAnimation(echelle);
      echelle.value = 1;
    };
  }, [pulse, echelle]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: echelle.value }] }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: false }}
      accessibilityLabel={traduire('Valider la série {0}', numero)}
      hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, marginHorizontal: -2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] })}
    >
      <Reanimated.View style={[{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, shadowColor: c.accent, shadowOpacity: 0.32, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 }, style]}>
        <Icon name="check" size={22} color="#FFFFFF" strokeWidth={3.4} />
      </Reanimated.View>
    </Pressable>
  );
}

export function ListeSeries({ nom, sets, activeIndex, unite, pas, onModifier, onAjouter, onCocher, onDecocher, enDuree, choisie: choisieProp, onChoisir, aValider = true, recordEnVue = false, meilleurs }: {
  nom: string;
  /**
   * 11 décembre 2026 : ton meilleur historique sur cet exercice. Donné, chaque série pas encore faite dont la charge
   * battrait ton record (historique et séries déjà faites aujourd'hui) passe en or pendant la saisie, dès le + .
   */
  meilleurs?: Meilleurs;
  /**
   * 8 décembre 2026 (Houari : « je monte à 80 kg, ça ne me dit pas que je bats mon record une deuxième fois ») :
   * les valeurs de la série en cours battent ton record (historique et séries déjà faites aujourd'hui),
   * le petit signal « Nouveau record en vue » sous la série, avant de la valider (lib/v2/seance/recordsSeance.ts).
   */
  recordEnVue?: boolean;
  /**
   * 8 décembre 2026 : la coche de la série en cours ressort (CocheAValider). En liste, seulement dans la carte
   * « EN COURS » : les autres exercices gardent leurs coches grises. Vrai par défaut.
   */
  aValider?: boolean;
  /**
   * 7 décembre 2026 (Hevy) : la série se note en secondes (gainage, chaise...). La colonne des répétitions devient
   * celle des secondes, et la série en cours a son chronomètre (ChronoSerie). `cible` : l'objectif du programme.
   */
  enDuree?: { cible?: { secondes?: boolean; repsMin?: number } | null } | null;
  sets: readonly LiveSet[];
  activeIndex: number;
  unite: Unite;
  /** le pas de charge en kilos (gardé pour les appels existants) */
  pas?: number;
  onModifier: (setId: string, patch: Partial<LiveSet>) => void;
  onAjouter: () => void;
  /** valider la série à cet index */
  onCocher: (index: number) => void;
  /** retirer la validation d'une série faite par erreur */
  onDecocher: (setId: string) => void;
  /**
   * 7 décembre 2026 : la série choisie d'un toucher (la rangée − / + passe dessous). Tenue par l'écran pour qu'un
   * toucher ailleurs la rende à la série en cours ; sans ces deux props, le tableau la garde lui même.
   */
  choisie?: string | null;
  onChoisir?: (setId: string | null) => void;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const travail = sets.map((s, i) => ({ s, i })).filter((x) => x.s.type !== 'warmup');
  const lb = unite === 'lb';
  const materiel = useMaBarre(unite);
  const vertFond = theme.isDark ? 'rgba(143,224,180,0.14)' : '#E6F4EC';
  const vertCoche = theme.isDark ? '#3FAF74' : '#2E9E5B';
  // 8 décembre 2026 : `pas` n'est plus utilisé par les − / + (pas de 1 et accélération, lib/v2/seance/pasReglage.ts)
  void pas;
  // la série choisie (lib/v2/seance/selectionSerie.ts) et la case ouverte au clavier
  const [choisieLocale, setChoisieLocale] = React.useState<string | null>(null);
  const controle = onChoisir !== undefined;
  const choisie = controle ? choisieProp ?? null : choisieLocale;
  const choisir = (id: string | null) => (controle ? onChoisir!(id) : setChoisieLocale(id));
  const [saisie, setSaisie] = React.useState<{ id: string; cle: CleSerie } | null>(null);
  // la sélection est rendue ailleurs (toucher ailleurs, série cochée) : le clavier se referme avec elle
  React.useEffect(() => {
    if (saisie && saisie.id !== choisie) setSaisie(null);
  }, [choisie]); // eslint-disable-line react-hooks/exhaustive-deps
  const cible = serieCiblee(sets, activeIndex, choisie);
  const toucher = (id: string, cle: CleSerie, long: boolean) => {
    const e = toucherCase({ choisie, saisie }, id, cle, long);
    if (e.choisie !== choisie) choisir(e.choisie);
    setSaisie(e.saisie);
  };
  /**
   * Un − ou un + : sur la série en cours, les séries suivantes pas faites qui avaient la même valeur suivent (tu
   * montes à 62,5 kg sur la série 1, les séries 2 et 3 suivent). Sur une autre série, faite ou à venir, elle seule
   * change : une série faite reste cochée, sans repos ni coach.
   */
  const regler = (id: string, cle: CleSerie, apres: number) => {
    for (const ch of changementsReglage(sets, activeIndex, id, cle, apres)) onModifier(ch.id, ch.patch as Partial<LiveSet>);
  };
  const enTete = (t: string, flex: number, centre = true) => (
    <Ink size={10.5} weight="black" color={c.textSecondary} style={{ flex, letterSpacing: 0.8, textAlign: centre ? 'center' : 'left' }}>{t}</Ink>
  );
  return (
    <View style={{ borderRadius: 22, backgroundColor: c.surface, paddingVertical: 8, paddingHorizontal: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, paddingBottom: 6 }}>
        {enTete(traduire('SÉRIE'), 0.55)}
        {enTete(traduire('PRÉCÉDENT'), 1.5)}
        {enTete(lb ? 'LB' : 'KG', 1)}
        {enTete(enDuree ? traduire('SEC') : traduire('RÉPS'), 1)}
        <View style={{ width: 40, alignItems: 'center' }}><Icon name="check" size={13} color={c.textSecondary} strokeWidth={2.6} /></View>
      </View>
      {travail.map(({ s, i }, k) => {
        const enCours = i === activeIndex;
        const avecReglage = s.id === cible;
        const choisieIci = s.id === choisie;
        const enPlaques = typeof s.plaques === 'number';
        const disques = avecReglage ? texteDisques(nom, s.weight, unite, materiel) : null;
        // 11 décembre 2026 : la charge saisie bat ton record, la ligne et la case passent en or avant la validation
        const enVue = !s.done && (meilleurs !== undefined ? battraitRecord(sets, i, meilleurs) : recordEnVue && enCours);
        const fond = s.done ? (s.record ? OR.fond : vertFond) : enVue ? OR.fond : enCours ? c.accentTint : 'transparent';
        const precedent = typeof s.prevWeight === 'number' && typeof s.prevReps === 'number'
          ? (s.prevWeight > 0 ? traduire('{0} × {1}', charge(s.prevWeight, unite), s.prevReps) : enDuree ? traduire('{0} s', s.prevReps) : traduire('{0} rép.', s.prevReps))
          : '—';
        const maxReps = enDuree ? 3600 : 200;
        const pasReps = enDuree ? 5 : 1;
        return (
          // 11 décembre 2026 (Houari : « je ne vois pas à quelle série j'en suis ») : la série en cours encadrée
          <View key={s.id} style={{ borderRadius: 14, backgroundColor: fond, paddingHorizontal: 4, paddingVertical: 5, marginBottom: 2, borderWidth: enCours && aValider ? 2 : choisieIci && !enCours ? 1.5 : 0, borderColor: enVue ? OR.vif : c.accent }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ flex: 0.55, alignItems: 'center' }}>
                <View style={{ width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: enCours ? c.accent : c.fillSoft }}>
                  <Ink size={12} weight="black" color={enCours ? '#FFFFFF' : c.textSecondary}>{String(k + 1)}</Ink>
                </View>
              </View>
              <Ink size={12.5} weight="bold" color={c.textSecondary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flex: 1.5, textAlign: 'center' }}>{precedent}</Ink>
              {enPlaques ? (
                <CaseNombre
                  entier
                  valeur={s.plaques ?? 0}
                  label={traduire('Plaques de la série {0}', k + 1)}
                  actif={enCours}
                  fait={s.done}
                  choisie={choisieIci}
                  saisie={saisie?.id === s.id && saisie.cle === 'plaques'}
                  onToucher={(long) => toucher(s.id, 'plaques', long)}
                  onFinSaisie={() => setSaisie(null)}
                  onValeur={(v) => regler(s.id, 'plaques', v)}
                />
              ) : (
                <CaseNombre
                  record={enVue}
                  valeur={lb ? Math.round(saisieDepuisKg(s.weight, unite) * 10) / 10 : s.weight}
                  label={traduire('Charge de la série {0}', k + 1)}
                  actif={enCours}
                  fait={s.done}
                  choisie={choisieIci}
                  saisie={saisie?.id === s.id && saisie.cle === 'weight'}
                  onToucher={(long) => toucher(s.id, 'weight', long)}
                  onFinSaisie={() => setSaisie(null)}
                  onValeur={(v) => regler(s.id, 'weight', lb ? kgDepuisSaisie(v, unite) : v)}
                />
              )}
              <CaseNombre
                objectif={s.objectifCoach && !s.done ? { badge: badgeObjectif(s), a11y: a11yReps(s, !!enDuree) } : null}
                valeur={s.reps}
                label={enDuree ? traduire('Secondes de la série {0}', k + 1) : traduire('Répétitions de la série {0}', k + 1)}
                actif={enCours}
                fait={s.done}
                choisie={choisieIci}
                saisie={saisie?.id === s.id && saisie.cle === 'reps'}
                onToucher={(long) => toucher(s.id, 'reps', long)}
                onFinSaisie={() => setSaisie(null)}
                onValeur={(v) => regler(s.id, 'reps', Math.max(0, Math.min(maxReps, Math.round(v))))}
              />
              {enCours && !s.done && aValider ? (
                <CocheAValider
                  numero={k + 1}
                  onPress={() => {
                    selectionAsync().catch(() => {});
                    // cocher rend la rangée − / + à la série en cours
                    setSaisie(null);
                    if (choisie) choisir(null);
                    onCocher(i);
                  }}
                />
              ) : (
              <Pressable
                onPress={() => {
                  selectionAsync().catch(() => {});
                  // cocher ou décocher rend la rangée − / + à la série en cours
                  setSaisie(null);
                  if (choisie) choisir(null);
                  if (s.done) onDecocher(s.id); else onCocher(i);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: s.done }}
                accessibilityLabel={s.done ? traduire('Retirer la validation de la série {0}', k + 1) : traduire('Valider la série {0}', k + 1)}
                hitSlop={4}
                style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? (s.record ? OR.vif : vertCoche) : pressed ? c.border : c.fillSoft, transform: [{ scale: pressed ? 0.94 : 1 }] })}
              >
                {/* 7 décembre 2026 (Houari : « l'animation quand je valide ») : la coche arrive en rebondissant */}
                {s.done ? (
                  <Reanimated.View key="fait" entering={ZoomIn.springify().damping(9).stiffness(220)}>
                    <Icon name="check" size={20} color="#FFFFFF" strokeWidth={3.2} />
                  </Reanimated.View>
                ) : (
                  <Icon name="check" size={18} color={c.textMuted} strokeWidth={3} />
                )}
              </Pressable>
              )}
            </View>
            {avecReglage ? (
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: 8, paddingBottom: 2, paddingHorizontal: 2 }}>
                {enPlaques ? (
                  <Reglage
                    libelle={traduire('plaques')}
                    nomA11y={traduire('plaques')}
                    cle="plaques"
                    max={200}
                    nombre={s.plaques ?? 0}
                    format={(v) => String(v)}
                    onValeur={(v) => regler(s.id, 'plaques', v)}
                  />
                ) : (
                  <Reglage
                    libelle={lb ? 'lb' : 'kg'}
                    nomA11y={traduire('charge')}
                    cle="weight"
                    lb={lb}
                    fin
                    record={enVue}
                    max={lb ? 1100 : 500}
                    nombre={lb ? Math.round(saisieDepuisKg(s.weight, unite) * 10) / 10 : s.weight}
                    format={fmtNum}
                    onValeur={(v) => regler(s.id, 'weight', lb ? kgDepuisSaisie(v, unite) : v)}
                  />
                )}
                {enDuree ? (
                  <Reglage
                    libelle={traduire('s')}
                    nomA11y={traduire('secondes')}
                    cle="reps"
                    max={maxReps}
                    nombre={s.reps}
                    format={(v) => String(v)}
                    // en secondes, le pas de 5 reste (un pas de 1 seconde n'a pas de sens au gainage)
                    pasBase={pasReps}
                    onValeur={(v) => regler(s.id, 'reps', v)}
                  />
                ) : (
                  <Reglage
                    libelle={traduire('rép.')}
                    nomA11y={traduire('répétitions')}
                    cle="reps"
                    max={maxReps}
                    nombre={s.reps}
                    format={(v) => String(v)}
                    onValeur={(v) => regler(s.id, 'reps', v)}
                  />
                )}
              </View>
            ) : null}
            {/* 8 décembre 2026 : ce que le coach annonce pour cette série, en clair sous la ligne */}
            {s.objectifCoach && !s.done && (enCours || avecReglage) ? (
              <Ink size={12} weight="black" color={c.accentText} style={{ paddingLeft: 8, paddingTop: 4 }}>{traduire('Objectif du coach : {0}', s.objectifCoach.reps)}</Ink>
            ) : null}
            {/* 7 décembre 2026 (Hevy) : série tenue, le chronomètre remplit la durée (horloge/ChronoSerie.tsx) */}
            {enDuree && enCours && !s.done ? (
              <ChronoSerie cible={dureeCibleSerie({ cible: enDuree.cible, prevu: s.reps })} onFini={(sec) => regler(s.id, 'reps', sec)} />
            ) : null}
            {s.done && s.record ? <Ink size={11.5} weight="black" color={OR.encre} style={{ paddingLeft: 8, paddingTop: 3 }}>{traduire('🏆 Record battu')}</Ink> : null}
            {enVue ? <Ink size={11.5} weight="black" color={OR.encre} accessibilityLiveRegion="polite" style={{ paddingLeft: 8, paddingTop: 3 }}>{`🏆 ${traduire('Nouveau record en vue !')}`}</Ink> : null}
            {disques ? <Ink size={12} weight="bold" color={c.textSecondary} style={{ paddingLeft: 8, paddingTop: 3 }}>{disques}</Ink> : null}
          </View>
        );
      })}
      <Pressable onPress={onAjouter} accessibilityRole="button" accessibilityLabel={traduire('Ajouter une série')} hitSlop={4} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 42, marginTop: 4, borderRadius: 12, backgroundColor: pressed ? c.border : c.fillSoft })}>
        <Icon name="plus" size={15} color={c.accentText} strokeWidth={2.6} />
        <Ink size={13.5} weight="extraBold" color={c.accentText}>{traduire('Ajouter une série')}</Ink>
      </Pressable>
    </View>
  );
}

export type ExoSuite = { id: string; nom: string; titre: string; muscle?: string; cardio?: boolean; detail?: string; fini?: boolean };

/** la suite de ta séance, en vignettes : un toucher ouvre l'aperçu, rien ne change dans ton exercice en cours */
export function SuiteSeance({ exos, onVoir, taille = 112, encre }: { exos: readonly ExoSuite[]; onVoir: (id: string) => void; taille?: number; /** couleur du texte sur un fond pastel (le repos) */ encre?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  if (!exos.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Ink size={11.5} weight="black" color={encre ?? c.textSecondary} style={{ letterSpacing: 0.8, paddingHorizontal: 4 }}>{traduire('LA SUITE DE TA SÉANCE · TOUCHE POUR VOIR')}</Ink>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 2 }}>
        {exos.map((e) => (
          <Pressable key={e.id} onPress={() => { tic(); onVoir(e.id); }} accessibilityRole="button" accessibilityLabel={traduire('Voir {0}', e.titre)} style={({ pressed }) => ({ width: taille, gap: 6, opacity: e.fini ? 0.5 : pressed ? 0.8 : 1 })}>
            <VignetteExo nom={e.nom} muscle={e.muscle} cardio={!!e.cardio} taille={taille} arrondi={18} />
            <Ink size={12.5} weight="extraBold" color={encre} numberOfLines={2}>{e.titre}</Ink>
            {e.detail ? <Ink size={11.5} weight="bold" color={encre ?? c.textSecondary} numberOfLines={1}>{e.detail}</Ink> : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/** tes séries de montée en charge du premier exercice, cochées une à une dans l'étape d'échauffement */
export function MonteeEchauffement({ nom, sets, unite, onCocher }: { nom: string; sets: readonly LiveSet[]; unite: Unite; onCocher: (id: string, fait: boolean) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const t = ton('peche');
  if (!sets.length) return null;
  return (
    <View style={{ gap: 6 }}>
      <Ink size={12} weight="black" color={t.encre} style={{ letterSpacing: 0.8 }}>{traduire('MONTÉE EN CHARGE, {0}', nom.toUpperCase())}</Ink>
      {sets.map((s) => (
        <Pressable key={s.id} onPress={() => { tic(); onCocher(s.id, !s.done); }} accessibilityRole="checkbox" accessibilityState={{ checked: s.done }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 10, borderRadius: 14, backgroundColor: pressed ? c.fillSoft : c.surface })}>
          <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: s.done ? 0 : 2, borderColor: c.border, backgroundColor: s.done ? VERT : 'transparent' }}>
            {s.done ? <Icon name="check" size={13} color="#FFFFFF" strokeWidth={3} /> : null}
          </View>
          <Ink size={14} weight="extraBold" color={s.done ? c.textMuted : c.ink} style={{ flex: 1 }}>{s.weight > 0 ? traduire('{0} × {1}', charge(s.weight, unite), s.reps) : traduire('{0} répétitions', s.reps)}</Ink>
        </Pressable>
      ))}
    </View>
  );
}

/** ton ressenti sur la série que tu viens de faire ; le coach ajuste la suivante */
export function ChoixRessenti({ choisi, onChoix }: { choisi?: Ressenti; onChoix: (r: Ressenti) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const b = (r: Ressenti, label: string) => (
    <Pressable
      key={r}
      onPress={() => { tic(); onChoix(r); }}
      accessibilityRole="button"
      accessibilityState={{ selected: choisi === r }}
      style={({ pressed }) => ({ flex: 1, minHeight: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: choisi === r ? '#1D2029' : pressed ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.92)' })}
    >
      <Ink size={13.5} weight="extraBold" color={choisi === r ? '#FFFFFF' : '#1D2029'}>{label}</Ink>
    </Pressable>
  );
  return (
    <View style={{ gap: 6 }}>
      <Ink size={12} weight="extraBold" color="#1D2029">{traduire('Ta série, c’était comment ?')}</Ink>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {b('facile', traduire('Facile'))}
        {b('correct', traduire('Correct'))}
        {b('dur', traduire('Dur'))}
      </View>
    </View>
  );
}
