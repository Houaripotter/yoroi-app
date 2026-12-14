/**
 * components/messenger/JeuxDuo2.tsx : d'autres jeux à deux (15 novembre 2026, Houari)
 *
 *  · « Bataille navale » : chacun a trois bateaux cachés sur une grille de 6 x 6,
 *    on tire chacun son tour, le premier qui coule toute la flotte de l'autre gagne ;
 *  · « Chasse aux mines » : une grille de 8 x 8 avec 11 mines. Chacun ouvre une case
 *    à son tour. Trouver une mine rapporte un point et fait rejouer. Le premier à 6 gagne ;
 *  · « Qui suis-je ? » : un médicament des fiches de YOROI, les indices arrivent un par
 *    un (indication, classe, présentation). Le premier qui trouve gagne le point ;
 *  · « Calcul de dose » : une présentation réelle des fiches de YOROI et une quantité
 *    à préparer ; combien de mL ? C'est un exercice de calcul, pas une prescription.
 *
 * Comme les autres jeux : avec un vrai contact, chaque coup part comme un message
 * « jeu » caché du fil ; avec le robot de test, tout se joue sur le téléphone.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import * as api from '@/lib/messenger/api';
import { ROBOT_ID } from '@/lib/messenger/MessengerContext';
import type { Message, Profil } from '@/lib/messenger/types';
import { EMOS } from '@/components/messenger/Emoticones';
import { Jaune, Xb } from '@/components/messenger/fenetre';
import { MEDICATIONS, getDrugClassLabel } from '@/lib/messenger/jeuxSoignantsAbsents';
import { H, M, P, R, vivants } from '@/components/messenger/habillage';
import { aTraduire } from '@/lib/i18n/marqueur';

type Props = { id: string; moi: Profil; autre?: Profil; jeux: Message[]; ajouter: (m: Message) => void };

const local = (id: string, auteur: string, donnees: Record<string, unknown>): Message => ({
  id: `local_${Date.now()}_${Math.random()}`, conversation_id: id, auteur, type: 'jeu', corps: '', donnees,
  repond_a: null, epingle: false, risque_patient: false, cree_le: new Date().toISOString(), expire_le: '',
});
const hasard = <T,>(l: T[]): T => l[Math.floor(Math.random() * l.length)];
const melanger = <T,>(l: T[]): T[] => [...l].sort(() => Math.random() - 0.5);

/** l'état courant d'un jeu : le dernier message de la partie en cours (ou la nouvelle partie locale) */
function useEtat(jeux: Message[], cle: string) {
  const coups = jeux.filter((x) => x.donnees?.jeu === cle);
  const [nouvelle, setNouvelle] = useState<Record<string, unknown> | null>(null);
  const der = coups[coups.length - 1];
  const partie = String(nouvelle?.partie ?? der?.donnees?.partie ?? '');
  const duJeu = coups.filter((x) => String(x.donnees?.partie) === partie);
  const etat = (duJeu[duJeu.length - 1]?.donnees ?? (nouvelle && String(nouvelle.partie) === partie ? nouvelle : null)) as Record<string, unknown> | null;
  return { etat, partie, setNouvelle, coups };
}

function Score({ a, b, nomAutre }: { a: number; b: number; nomAutre: string }) {
  return (
    <View style={s.score}>
      <Image source={EMOS.coeur} style={{ width: 22, height: 22 }} />
      <AppText noTranslate style={s.scoreTxt}>{`Toi ${a}  ·  ${b} ${nomAutre}`}</AppText>
      <Image source={EMOS.etoile} style={{ width: 22, height: 22 }} />
    </View>
  );
}

/* ================================================================== bataille navale */
const NC = 6;
const BATEAUX = [3, 2, 2];
function flotte(): number[] {
  for (let essai = 0; essai < 200; essai++) {
    const pris = new Set<number>();
    let ok = true;
    for (const t of BATEAUX) {
      let place = false;
      for (let k = 0; k < 60 && !place; k++) {
        const hor = Math.random() < 0.5;
        const l = Math.floor(Math.random() * (hor ? NC : NC - t + 1));
        const c = Math.floor(Math.random() * (hor ? NC - t + 1 : NC));
        const cases = Array.from({ length: t }, (_, i) => (hor ? l * NC + c + i : (l + i) * NC + c));
        // pas de bateaux collés, comme à la récré
        const voisin = (i: number) => [i, i - 1, i + 1, i - NC, i + NC].some((v) => pris.has(v) && Math.abs((v % NC) - (i % NC)) <= 1);
        if (cases.some(voisin)) continue;
        cases.forEach((i) => pris.add(i));
        place = true;
      }
      if (!place) { ok = false; break; }
    }
    if (ok) return [...pris];
  }
  return [0, 1, 2, 12, 13, 30, 31];
}

export function BatailleNavale({ id, moi, autre, jeux, ajouter }: Props) {
  const { width } = useWindowDimensions();
  const robot = autre?.id === ROBOT_ID;
  const autreId = autre?.id ?? 'autre';
  const { etat, partie, setNouvelle } = useEtat(jeux, 'navale');
  const flottes = (etat?.flottes ?? {}) as Record<string, number[]>;
  const tirs = (etat?.tirs ?? {}) as Record<string, number[]>;
  const j1 = String(etat?.j1 ?? moi.id);
  const mesTirs = tirs[moi.id] ?? [];
  const sesTirs = tirs[autreId] ?? [];
  const saFlotte = flottes[autreId] ?? [];
  const maFlotte = flottes[moi.id] ?? [];
  const coule = (f: number[], t: number[]) => f.length > 0 && f.every((i) => t.includes(i));
  const gagne = coule(saFlotte, mesTirs) ? moi.id : coule(maFlotte, sesTirs) ? autreId : null;
  const nb1 = (tirs[j1] ?? []).length;
  const nb2 = (tirs[j1 === moi.id ? autreId : moi.id] ?? []).length;
  const aQui = nb1 === nb2 ? j1 : j1 === moi.id ? autreId : moi.id;
  const monTour = !!etat && !gagne && aQui === moi.id;

  const envoyer = async (d: Record<string, unknown>, auteur = moi.id) => {
    ajouter(local(id, auteur, d));
    if (!robot && auteur === moi.id) { try { await api.envoyer(id, 'jeu', '', d); } catch {} }
  };
  const lancer = () => {
    const d = { jeu: 'navale', partie: String(Date.now()), j1: moi.id, flottes: { [moi.id]: flotte(), [autreId]: flotte() }, tirs: { [moi.id]: [], [autreId]: [] } };
    setNouvelle(d);
    void envoyer(d);
  };
  const tirer = (i: number) => {
    if (!monTour || mesTirs.includes(i)) return;
    void Haptics.selectionAsync();
    void envoyer({ jeu: 'navale', partie, j1, flottes, tirs: { ...tirs, [moi.id]: [...mesTirs, i] } });
  };

  // le robot vise à côté de ses touches, sinon au hasard
  useEffect(() => {
    if (!robot || !etat || gagne || aQui !== ROBOT_ID) return;
    const t = setTimeout(() => {
      const libres = Array.from({ length: NC * NC }, (_, i) => i).filter((i) => !sesTirs.includes(i));
      const touches = sesTirs.filter((i) => maFlotte.includes(i));
      const pres = libres.filter((i) => touches.some((h) => (Math.abs(h - i) === 1 && Math.floor(h / NC) === Math.floor(i / NC)) || Math.abs(h - i) === NC));
      const i = pres.length ? hasard(pres) : hasard(libres);
      ajouter(local(id, ROBOT_ID, { jeu: 'navale', partie, j1, flottes, tirs: { ...tirs, [ROBOT_ID]: [...sesTirs, i] } }));
    }, 800);
    return () => clearTimeout(t);
  }, [robot, etat, gagne, aQui, sesTirs, maFlotte, partie, j1, flottes, tirs, id, ajouter]);

  const nomAutre = autre?.pseudo ?? 'L’autre';
  if (!etat) return (
    <View style={{ gap: 12, alignItems: 'center' }}>
      <AppText style={s.regle}>Chacun a trois bateaux cachés. Tirez chacun votre tour. Le premier qui coule toute la flotte de l’autre gagne.</AppText>
      <Xb label="C'est parti" fort onPress={lancer} />
    </View>
  );
  const grand = Math.floor(Math.min(48, (width - 48) / NC));
  const petit = Math.floor(grand * 0.55);
  const grille = (taille: number, contenu: (i: number) => React.ReactNode, onPress?: (i: number) => void, fond?: (i: number) => string) => (
    <View style={[s.mer, { alignSelf: 'center' }]}>
      {Array.from({ length: NC }, (_, l) => (
        <View key={l} style={{ flexDirection: 'row' }}>
          {Array.from({ length: NC }, (_, c) => {
            const i = l * NC + c;
            return (
              <PressableDoux key={c} disabled={!onPress} onPress={() => onPress?.(i)} style={[s.caseMer, { width: taille, height: taille, backgroundColor: fond?.(i) ?? '#DCEBFF' }]} accessibilityLabel={`Case ${String.fromCharCode(65 + l)}${c + 1}`}>
                {contenu(i)}
              </PressableDoux>
            );
          })}
        </View>
      ))}
    </View>
  );
  const phrase = gagne ? (gagne === moi.id ? aTraduire('Tu as coulé toute sa flotte !') : `${nomAutre} a coulé ta flotte !`) : monTour ? aTraduire('À toi : tire sur sa grille') : `${nomAutre} vise…`;
  return (
    <View style={{ gap: 10 }}>
      <AppText style={s.sousTitre}>{`La mer de ${nomAutre}`}</AppText>
      {grille(grand, (i) => (mesTirs.includes(i) ? (saFlotte.includes(i) ? <Ionicons name="flame" size={grand * 0.6} color="#E04646" /> : <View style={s.plouf} />) : gagne && saFlotte.includes(i) ? <View style={s.bateauVu} /> : null), tirer)}
      <AppText style={s.phrase}>{phrase}</AppText>
      <AppText style={s.sousTitre}>Ta flotte</AppText>
      {grille(petit, (i) => (sesTirs.includes(i) ? (maFlotte.includes(i) ? <Ionicons name="flame" size={petit * 0.7} color="#E04646" /> : <View style={[s.plouf, { width: 6, height: 6 }]} />) : null), undefined, (i) => (maFlotte.includes(i) ? '#7F9FCB' : '#DCEBFF'))}
      <View style={{ alignItems: 'center' }}><Xb label="Nouvelle partie" onPress={lancer} /></View>
    </View>
  );
}

/* ================================================================== chasse aux mines */
const MC = 8;
const NB_MINES = 11;
const voisins = (i: number) => {
  const l = Math.floor(i / MC), c = i % MC, r: number[] = [];
  for (let dl = -1; dl <= 1; dl++) for (let dc = -1; dc <= 1; dc++) {
    if (!dl && !dc) continue;
    const ll = l + dl, cc = c + dc;
    if (ll >= 0 && ll < MC && cc >= 0 && cc < MC) r.push(ll * MC + cc);
  }
  return r;
};

export function ChasseMines({ id, moi, autre, jeux, ajouter }: Props) {
  const { width } = useWindowDimensions();
  const robot = autre?.id === ROBOT_ID;
  const autreId = autre?.id ?? 'autre';
  const { etat, partie, setNouvelle } = useEtat(jeux, 'mines');
  const mines = (etat?.mines ?? []) as number[];
  const ouverts = (etat?.ouverts ?? []) as { i: number; par: string }[];
  const j1 = String(etat?.j1 ?? moi.id);
  const chiffre = (i: number) => voisins(i).filter((v) => mines.includes(v)).length;
  const vus = useMemo(() => new Set(ouverts.map((o) => o.i)), [ouverts]);
  const pts = (q: string) => ouverts.filter((o) => o.par === q && mines.includes(o.i)).length;
  const a = pts(moi.id), b = pts(autreId);
  const but = Math.floor(NB_MINES / 2) + 1;
  const gagne = a >= but ? moi.id : b >= but ? autreId : null;
  // à qui le tour : on rejoue quand on trouve une mine
  const aQui = useMemo(() => {
    let qui = j1;
    const clics = ouverts.filter((o, k) => k === 0 || o.par !== '' );
    for (const o of clics) { if (o.par === '') continue; if (!mines.includes(o.i)) qui = o.par === moi.id ? autreId : moi.id; else qui = o.par; }
    return qui;
  }, [ouverts, mines, j1, moi.id, autreId]);
  const monTour = !!etat && !gagne && aQui === moi.id;

  const envoyer = async (d: Record<string, unknown>, auteur = moi.id) => {
    ajouter(local(id, auteur, d));
    if (!robot && auteur === moi.id) { try { await api.envoyer(id, 'jeu', '', d); } catch {} }
  };
  const ouvrir = (i: number, par: string) => {
    const neuf = [...ouverts, { i, par }];
    if (!mines.includes(i) && chiffre(i) === 0) {
      // les cases vides s'ouvrent en chaîne (sans compter pour personne)
      const pile = [i], deja = new Set([...vus, i]);
      while (pile.length) {
        const x = pile.pop()!;
        for (const v of voisins(x)) {
          if (deja.has(v) || mines.includes(v)) continue;
          deja.add(v); neuf.push({ i: v, par: '' });
          if (chiffre(v) === 0) pile.push(v);
        }
      }
    }
    return { jeu: 'mines', partie, j1, mines, ouverts: neuf };
  };
  const lancer = () => {
    const d = { jeu: 'mines', partie: String(Date.now()), j1: moi.id, mines: melanger(Array.from({ length: MC * MC }, (_, i) => i)).slice(0, NB_MINES), ouverts: [] };
    setNouvelle(d);
    void envoyer(d);
  };
  const toucher = (i: number) => {
    if (!monTour || vus.has(i)) return;
    void Haptics.selectionAsync();
    void envoyer(ouvrir(i, moi.id));
  };

  // le robot : une mine certaine s'il en voit une, sinon une case au hasard
  useEffect(() => {
    if (!robot || !etat || gagne || aQui !== ROBOT_ID) return;
    const t = setTimeout(() => {
      const fermes = Array.from({ length: MC * MC }, (_, i) => i).filter((i) => !vus.has(i));
      let choix: number | undefined;
      for (const o of ouverts) {
        if (mines.includes(o.i)) continue;
        const n = chiffre(o.i);
        const ferm = voisins(o.i).filter((v) => !vus.has(v));
        const trouvees = voisins(o.i).filter((v) => vus.has(v) && mines.includes(v)).length;
        if (ferm.length > 0 && ferm.length === n - trouvees && Math.random() < 0.85) { choix = ferm[0]; break; }
      }
      const i = choix ?? hasard(fermes);
      if (i === undefined) return;
      ajouter(local(id, ROBOT_ID, ouvrir(i, ROBOT_ID)));
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [robot, etat, gagne, aQui, ouverts]);

  const nomAutre = autre?.pseudo ?? 'L’autre';
  if (!etat) return (
    <View style={{ gap: 12, alignItems: 'center' }}>
      <AppText style={s.regle}>{`${NB_MINES} mines sont cachées. Ouvre une case à ton tour : une mine trouvée rapporte un point et tu rejoues. Le premier à ${but} gagne.`}</AppText>
      <Xb label="C'est parti" fort onPress={lancer} />
    </View>
  );
  const cote = Math.floor(Math.min(42, (width - 40) / MC));
  const COULEURS = ['', '#2F6FD6', '#2E9E44', '#E04646', '#1B3F8F', '#9A3412', '#0E7490', '#111111', '#6B7280'];
  const phrase = gagne ? (gagne === moi.id ? aTraduire('Tu as gagné la chasse !') : `${nomAutre} a gagné la chasse !`) : monTour ? aTraduire('À toi : ouvre une case') : `${nomAutre} cherche…`;
  return (
    <View style={{ gap: 10 }}>
      <Score a={a} b={b} nomAutre={nomAutre} />
      <View style={[s.mines, { alignSelf: 'center' }]}>
        {Array.from({ length: MC }, (_, l) => (
          <View key={l} style={{ flexDirection: 'row' }}>
            {Array.from({ length: MC }, (_, c) => {
              const i = l * MC + c;
              const o = ouverts.find((x) => x.i === i);
              const mine = mines.includes(i);
              return (
                <PressableDoux key={c} onPress={() => toucher(i)} style={[s.caseMine, { width: cote, height: cote }, o ? s.caseOuverte : null]} accessibilityLabel={`Case ${l + 1} ${c + 1}`}>
                  {o && mine ? <Image source={o.par === moi.id ? EMOS.coeur : EMOS.etoile} style={{ width: cote - 10, height: cote - 10 }} /> : o && chiffre(i) > 0 ? <AppText noTranslate style={[s.chiffre, { color: COULEURS[chiffre(i)] }]}>{chiffre(i)}</AppText> : null}
                </PressableDoux>
              );
            })}
          </View>
        ))}
      </View>
      <AppText style={s.phrase}>{phrase}</AppText>
      <View style={{ alignItems: 'center' }}><Xb label="Nouvelle partie" onPress={lancer} /></View>
    </View>
  );
}

/* ================================================================== questions en duel */
type QuestionDuel = { titre: string; indices: string[]; choix: string[]; bonne: number; explication: string; source: string };

function nettoyer(t: string, max = 110) {
  const x = t.replace(/\s+/g, ' ').trim();
  return x.length > max ? `${x.slice(0, max - 1).trim()}…` : x;
}

function tirerQuiSuisJe(): QuestionDuel | null {
  const ok = MEDICATIONS.filter((m) => m.dci && m.indication && m.drugClass && m.presentation && !m.variantGroup);
  if (ok.length < 4) return null;
  const m = hasard(ok);
  const nom = m.dci;
  const autres = melanger(ok.filter((x) => x.dci !== nom && x.drugClass === m.drugClass)).map((x) => x.dci);
  const reste = melanger(ok.filter((x) => x.dci !== nom)).map((x) => x.dci);
  const leurres = [...new Set([...autres, ...reste])].filter((x) => x.toLowerCase() !== nom.toLowerCase()).slice(0, 3);
  if (leurres.length < 3) return null;
  const choix = melanger([nom, ...leurres]);
  return {
    titre: aTraduire('Qui suis-je ?'),
    indices: [`On me donne pour : ${nettoyer(m.indication)}`, `Ma classe : ${getDrugClassLabel(m.drugClass)}`, `On me trouve en : ${nettoyer(m.presentation, 80)}`],
    choix, bonne: choix.indexOf(nom), explication: `C’était ${m.name}.`, source: 'Fiches médicaments YOROI',
  };
}

const fr = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
function tirerCalcul(): QuestionDuel | null {
  const cands: { nom: string; dose: number; vol: number; unite: string; label: string }[] = [];
  for (const m of MEDICATIONS) {
    for (const p of m.presentations ?? []) {
      const u = /^\s*[\d.,]+\s*(mg|µg|g|UI)\s*\/\s*mL/i.exec(p.concentrationLabel ?? '');
      if (u && p.totalDose > 0 && p.totalVolume > 0) cands.push({ nom: m.dci || m.name, dose: p.totalDose, vol: p.totalVolume, unite: u[1], label: p.label });
    }
  }
  if (!cands.length) return null;
  const c = hasard(cands);
  const part = hasard([0.25, 0.5, 0.75, 1, 1.5, 2]);
  const voulu = c.dose * part;
  const ml = c.vol * part;
  const faux = [ml * 2, ml / 2, ml * 10, ml + c.vol, Math.max(0.1, ml - c.vol / 2)].map((x) => Math.round(x * 100) / 100).filter((x) => x > 0 && Math.abs(x - ml) > 0.001);
  const choixN = melanger([ml, ...[...new Set(faux)].slice(0, 3)]);
  return {
    titre: aTraduire('Calcul de dose'),
    indices: [`${c.nom} : ampoule de ${c.label}`, `Il faut préparer ${fr(voulu)} ${c.unite}.`, 'Combien de mL prélever ?'],
    choix: choixN.map((x) => `${fr(x)} mL`), bonne: choixN.indexOf(ml),
    explication: `${fr(c.dose)} ${c.unite} dans ${fr(c.vol)} mL, donc ${fr(voulu)} ${c.unite} = ${fr(ml)} mL. Exercice de calcul, ce n’est pas une prescription.`,
    source: 'Présentations des fiches YOROI',
  };
}

function DuelQuestions({ id, moi, autre, jeux, ajouter, cle, tirer, regle, progressif }: Props & { cle: string; tirer: () => QuestionDuel | null; regle: string; progressif: boolean }) {
  const robot = autre?.id === ROBOT_ID;
  const tous = jeux.filter((x) => x.donnees?.jeu === cle);
  const [neuve, setNeuve] = useState<{ partie: string; q: QuestionDuel } | null>(null);
  const der = tous[tous.length - 1];
  const partie = neuve?.partie ?? String(der?.donnees?.partie ?? '');
  const q = (neuve && neuve.partie === partie ? neuve.q : (tous.find((x) => String(x.donnees?.partie) === partie)?.donnees?.q as QuestionDuel | undefined)) ?? null;
  const reps = tous.filter((x) => String(x.donnees?.partie) === partie && x.donnees?.choix !== undefined);
  const maRep = reps.find((x) => x.auteur === moi.id);
  const saRep = reps.find((x) => x.auteur !== moi.id);
  const [vus, setVus] = useState(1);
  useEffect(() => {
    setVus(1);
    if (!progressif) return;
    const t = setInterval(() => setVus((v) => Math.min(3, v + 1)), 4000);
    return () => clearInterval(t);
  }, [partie, progressif]);

  const score = useMemo(() => {
    const parts: Record<string, Message[]> = {};
    tous.forEach((x) => { if (x.donnees?.choix === undefined) return; const k = String(x.donnees?.partie); (parts[k] = parts[k] ?? []).push(x); });
    let a = 0, b = 0;
    Object.values(parts).forEach((l) => {
      const qq = l[0]?.donnees?.q as QuestionDuel | undefined;
      if (!qq) return;
      const j = l.filter((x) => Number(x.donnees?.choix) === qq.bonne).sort((x, y) => Number(x.donnees?.t) - Number(y.donnees?.t));
      if (!j.length) return;
      if (j[0].auteur === moi.id) a += 1; else b += 1;
    });
    return { a, b };
  }, [tous, moi.id]);

  const lancer = () => {
    let qq: QuestionDuel | null = null;
    for (let k = 0; k < 5 && !qq; k++) qq = tirer();
    if (!qq) return;
    const p = String(Date.now());
    setNeuve({ partie: p, q: qq });
    const d = { jeu: cle, partie: p, q: qq };
    ajouter(local(id, moi.id, d));
    if (!robot) void api.envoyer(id, 'jeu', '', d).catch(() => undefined);
  };
  const repondre = async (k: number) => {
    if (!q || maRep) return;
    void Haptics.selectionAsync();
    const d = { jeu: cle, partie, q, choix: k, t: Date.now() };
    ajouter(local(id, moi.id, d));
    if (!robot) { try { await api.envoyer(id, 'jeu', '', d); } catch {} }
  };
  useEffect(() => {
    if (!robot || !q || saRep) return;
    const delai = (progressif ? 5000 : 3000) + Math.random() * 5000;
    const t = setTimeout(() => {
      const choix = Math.random() < 0.7 ? q.bonne : hasard(q.choix.map((_, k) => k).filter((k) => k !== q.bonne));
      ajouter(local(id, ROBOT_ID, { jeu: cle, partie, q, choix, t: Date.now() }));
    }, delai);
    return () => clearTimeout(t);
  }, [robot, q, partie, saRep, id, ajouter, cle, progressif]);

  const nomAutre = autre?.pseudo ?? 'L’autre';
  if (!q) return (
    <View style={{ gap: 12, alignItems: 'center' }}>
      <Score a={score.a} b={score.b} nomAutre={nomAutre} />
      <AppText style={s.regle}>{regle}</AppText>
      <Xb label="C'est parti" fort onPress={lancer} />
    </View>
  );
  const fini = !!maRep && !!saRep;
  const justes = reps.filter((x) => Number(x.donnees?.choix) === q.bonne).sort((x, y) => Number(x.donnees?.t) - Number(y.donnees?.t));
  const g = fini ? justes[0] : undefined;
  const montres = fini || maRep ? q.indices.length : progressif ? vus : q.indices.length;
  return (
    <View style={{ gap: 10 }}>
      <Score a={score.a} b={score.b} nomAutre={nomAutre} />
      <View style={s.carte}>
        <AppText style={s.carteTitre}>{q.titre}</AppText>
        {q.indices.slice(0, montres).map((t, k) => <AppText key={k} noTranslate style={s.indice}>{t}</AppText>)}
        {montres < q.indices.length ? <AppText style={s.attente}>Indice suivant dans un instant…</AppText> : null}
      </View>
      {q.choix.map((c, k) => {
        const moiIci = Number(maRep?.donnees?.choix) === k;
        const luiIci = fini && Number(saRep?.donnees?.choix) === k;
        const fond = fini && k === q.bonne ? '#DCFCE7' : fini && (moiIci || luiIci) ? '#FDE2E2' : moiIci ? M.teinte : M.surface;
        return (
          <PressableDoux key={k} onPress={() => void repondre(k)} style={[s.choix, { backgroundColor: fond }]} accessibilityRole="button">
            <AppText noTranslate style={s.choixTxt}>{c}</AppText>
            {moiIci ? <Image source={EMOS.coeur} style={{ width: 18, height: 18 }} /> : null}
            {luiIci ? <Image source={EMOS.etoile} style={{ width: 18, height: 18 }} /> : null}
          </PressableDoux>
        );
      })}
      {!maRep ? null : !saRep ? <AppText style={s.regle}>{`${nomAutre} réfléchit…`}</AppText> : (
        <>
          <AppText style={s.phrase}>{!g ? 'Personne n’a trouvé.' : g.auteur === moi.id ? 'Point pour toi !' : `Point pour ${nomAutre}`}</AppText>
          <Jaune style={{ marginHorizontal: 0 }}>{q.explication}</Jaune>
          <AppText style={s.source}>Source : {q.source}</AppText>
          <View style={{ alignItems: 'center' }}><Xb label="Question suivante" fort onPress={lancer} /></View>
        </>
      )}
    </View>
  );
}

export function QuiSuisJe(p: Props) {
  return <DuelQuestions {...p} cle="quisuisje" tirer={tirerQuiSuisJe} progressif regle="Un médicament des fiches de YOROI se cache. Les indices arrivent un par un. Le premier qui le trouve gagne le point." />;
}
export function CalculDose(p: Props) {
  return <DuelQuestions {...p} cle="calcul" tirer={tirerCalcul} progressif={false} regle="Une ampoule des fiches de YOROI et une quantité à préparer : combien de mL ? Le premier juste gagne le point." />;
}

const s = vivants(() => ({
  score: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 6, borderRadius: R(12), backgroundColor: M.surface, borderWidth: 1, borderColor: M.bord },
  scoreTxt: { ...P(), fontSize: 16, fontWeight: '900', color: M.encre },
  regle: { ...P(), fontSize: 15.5, color: M.encre2, textAlign: 'center', lineHeight: 21 },
  sousTitre: { ...P(), fontSize: 14, fontWeight: '800', color: M.encre2, textAlign: 'center' },
  phrase: { ...P(), fontSize: 20, color: M.lien, textAlign: 'center' },
  source: { ...P(), fontSize: 13, color: M.pale },
  mer: { padding: 4, borderRadius: R(10), backgroundColor: '#2F6FD6' },
  caseMer: { margin: 1, borderRadius: R(3), alignItems: 'center', justifyContent: 'center' },
  plouf: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7F9FCB' },
  bateauVu: { width: '70%', height: '70%', borderRadius: R(3), backgroundColor: '#7F9FCB' },
  mines: { padding: 4, borderRadius: R(8), backgroundColor: '#9DB6D9' },
  caseMine: { margin: 1, borderRadius: R(3), backgroundColor: '#DCE8F8', borderWidth: 1, borderColor: '#FFFFFF', borderBottomColor: '#7F9FCB', borderRightColor: '#7F9FCB', alignItems: 'center', justifyContent: 'center' },
  caseOuverte: { backgroundColor: '#FFFFFF', borderColor: '#E3ECFA' },
  chiffre: { fontSize: 16, fontWeight: '900' },
  carte: { gap: 6, padding: 14, borderRadius: R(14), borderWidth: H.bulles ? 0 : 1, borderColor: M.cadreBord, backgroundColor: M.surface },
  carteTitre: { ...P(), fontSize: 18, fontWeight: '900', color: M.encre, textAlign: 'center' },
  indice: { ...P(), fontSize: 15.5, color: M.encre, lineHeight: 21 },
  attente: { ...P(), fontSize: 13, color: M.pale, fontStyle: 'italic' },
  choix: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 14, borderRadius: R(12), borderWidth: 1, borderColor: M.bord },
  choixTxt: { ...P(), flex: 1, fontSize: 16, fontWeight: '700', color: M.encre },
}));
