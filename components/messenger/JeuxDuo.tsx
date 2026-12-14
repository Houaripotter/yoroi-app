/**
 * components/messenger/JeuxDuo.tsx : les jeux à deux ajoutés le 14 novembre 2026 (Houari)
 *
 *  · « Le plus rapide » : une valeur de bio tirée des normes de YOROI (data/bioNorms.ts),
 *    chacun dit si elle est basse, normale ou haute ; le premier juste gagne le point ;
 *  · « Aligne 4 » : la grille de 7 colonnes, on fait tomber ses jetons, le premier
 *    qui en aligne quatre gagne.
 *
 * Avec un vrai contact, chaque coup part comme un message « jeu » (caché du fil).
 * Avec le robot de test, tout se joue sur le téléphone : le robot répond tout seul.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import * as api from '@/lib/messenger/api';
import { ROBOT_ID } from '@/lib/messenger/MessengerContext';
import type { Message, Profil } from '@/lib/messenger/types';
import { EMOS } from '@/components/messenger/Emoticones';
import { Jaune, Xb } from '@/components/messenger/fenetre';
import { BIO_NORMS } from '@/lib/messenger/jeuxSoignantsAbsents';
import { H, M, P, R, vivants } from '@/components/messenger/habillage';
import { aTraduire } from '@/lib/i18n/marqueur';

type Props = { id: string; moi: Profil; autre?: Profil; jeux: Message[]; ajouter: (m: Message) => void };

const local = (id: string, auteur: string, donnees: Record<string, unknown>): Message => ({
  id: `local_${Date.now()}_${Math.random()}`, conversation_id: id, auteur, type: 'jeu', corps: '', donnees,
  repond_a: null, epingle: false, risque_patient: false, cree_le: new Date().toISOString(), expire_le: '',
});

/* ================================================================== le plus rapide */
type QuestionBio = { nom: string; precision: string; valeur: string; unite: string; bonne: 0 | 1 | 2; min: string; max: string; source: string };
const REPONSES = ['Basse', 'Normale', 'Haute'];

const decimales = (x: number) => { const s = String(x); return s.includes('.') ? s.split('.')[1].length : 0; };
const fr = (x: number, d: number) => x.toFixed(d).replace('.', ',');

/** Une valeur au hasard, sous, dans ou au-dessus de l'intervalle de référence de YOROI */
function tirerBio(): QuestionBio | null {
  const candidates = BIO_NORMS.filter((n) => {
    const r = n.normalRange.adult ?? n.normalRange.male;
    return r && r.max > r.min && r.min > 0;
  });
  if (!candidates.length) return null;
  const n = candidates[Math.floor(Math.random() * candidates.length)];
  const adulte = !!n.normalRange.adult;
  const r = (n.normalRange.adult ?? n.normalRange.male)!;
  const d = Math.max(decimales(r.min), decimales(r.max));
  const pas = Math.pow(10, -d);
  const ecart = r.max - r.min;
  const bonne = Math.floor(Math.random() * 3) as 0 | 1 | 2;
  let v: number;
  if (bonne === 1) v = r.min + Math.random() * ecart;
  else if (bonne === 0) { v = Math.max(pas, r.min - ecart * (0.3 + Math.random() * 0.5)); if (Number(v.toFixed(d)) >= r.min) v = r.min - pas; }
  else { v = r.max + ecart * (0.3 + Math.random() * 0.5); if (Number(v.toFixed(d)) <= r.max) v = r.max + pas; }
  if (bonne === 0 && v <= 0) return tirerBio();
  return {
    nom: n.name, precision: adulte ? 'adulte' : 'homme adulte', valeur: fr(v, d), unite: r.unit ?? n.unit, bonne,
    min: fr(r.min, d), max: fr(r.max, d), source: n.source ?? 'Fiches YOROI',
  };
}

export function PlusRapide({ id, moi, autre, jeux, ajouter }: Props) {
  const robot = autre?.id === ROBOT_ID;
  const rapides = jeux.filter((x) => x.donnees?.jeu === 'rapide');
  const [neuve, setNeuve] = useState<{ partie: string; q: QuestionBio } | null>(null);
  const der = rapides[rapides.length - 1];
  const partie = neuve?.partie ?? String(der?.donnees?.partie ?? '');
  const q = (neuve?.q ?? (der?.donnees?.q as QuestionBio | undefined)) ?? null;
  const reps = rapides.filter((x) => String(x.donnees?.partie) === partie && x.donnees?.choix !== undefined);
  const maRep = reps.find((x) => x.auteur === moi.id);
  const saRep = reps.find((x) => x.auteur !== moi.id);

  const score = useMemo(() => {
    const parts: Record<string, Message[]> = {};
    rapides.forEach((x) => { if (x.donnees?.choix === undefined) return; const k = String(x.donnees?.partie); (parts[k] = parts[k] ?? []).push(x); });
    let a = 0, b = 0;
    Object.values(parts).forEach((l) => {
      const qq = l[0]?.donnees?.q as QuestionBio | undefined;
      if (!qq) return;
      const justes = l.filter((x) => Number(x.donnees?.choix) === qq.bonne).sort((x, y) => Number(x.donnees?.t) - Number(y.donnees?.t));
      if (!justes.length) return;
      if (justes[0].auteur === moi.id) a += 1; else b += 1;
    });
    return { a, b };
  }, [rapides, moi.id]);

  const lancer = () => { const qq = tirerBio(); if (qq) setNeuve({ partie: String(Date.now()), q: qq }); };
  const [debut, setDebut] = useState(Date.now());
  useEffect(() => { setDebut(Date.now()); }, [partie]);

  const repondre = async (k: number) => {
    if (!q || maRep) return;
    void Haptics.selectionAsync();
    const d = { jeu: 'rapide', partie, q, choix: k, t: Date.now(), duree: Date.now() - debut };
    ajouter(local(id, moi.id, d));
    if (!robot) { try { await api.envoyer(id, 'jeu', '', d); } catch {} }
  };

  // le robot répond tout seul, en 1,5 à 4 secondes, juste 4 fois sur 5
  useEffect(() => {
    if (!robot || !q || saRep) return;
    const delai = 1500 + Math.random() * 2500;
    const t = setTimeout(() => {
      const choix = Math.random() < 0.8 ? q.bonne : ([0, 1, 2].filter((x) => x !== q.bonne)[Math.floor(Math.random() * 2)]);
      ajouter(local(id, ROBOT_ID, { jeu: 'rapide', partie, q, choix, t: Date.now(), duree: Math.round(delai) }));
    }, delai);
    return () => clearTimeout(t);
  }, [robot, q, partie, saRep, id, ajouter]);

  const nomAutre = autre?.pseudo ?? 'L’autre';
  const tableau = (
    <View style={s.score}>
      <Image source={EMOS.coeur} style={{ width: 22, height: 22 }} />
      <AppText noTranslate style={s.scoreTxt}>{`Toi ${score.a}  ·  ${score.b} ${nomAutre}`}</AppText>
      <Image source={EMOS.etoile} style={{ width: 22, height: 22 }} />
    </View>
  );
  if (!q) return (
    <View style={{ gap: 12, alignItems: 'center' }}>
      {tableau}
      <AppText style={s.regle}>Une valeur de bio s'affiche. Basse, normale ou haute ? Le premier qui a juste gagne le point.</AppText>
      <Xb label="C'est parti" fort onPress={lancer} />
    </View>
  );
  const fini = !!maRep && !!saRep;
  const justes = reps.filter((x) => Number(x.donnees?.choix) === q.bonne).sort((x, y) => Number(x.donnees?.t) - Number(y.donnees?.t));
  const gagnant = fini ? justes[0] : undefined;
  const sec = (x?: Message) => (x ? `${(Number(x.donnees?.duree ?? 0) / 1000).toFixed(1).replace('.', ',')} s` : '');
  return (
    <View style={{ gap: 12 }}>
      {tableau}
      <View style={s.carteBio}>
        <AppText noTranslate style={s.bioNom}>{q.nom}</AppText>
        <AppText style={s.bioPrecision}>{q.precision}</AppText>
        <AppText noTranslate style={s.bioValeur}>{q.valeur} <AppText noTranslate style={s.bioUnite}>{q.unite}</AppText></AppText>
      </View>
      <View style={s.troisBoutons}>
        {REPONSES.map((l, k) => {
          const moiIci = Number(maRep?.donnees?.choix) === k;
          const luiIci = fini && Number(saRep?.donnees?.choix) === k;
          const fond = fini && k === q.bonne ? '#DCFCE7' : fini && (moiIci || luiIci) ? '#FDE2E2' : moiIci ? M.teinte : M.surface;
          return (
            <PressableDoux key={l} onPress={() => void repondre(k)} style={({ pressed }) => [s.gros, { backgroundColor: fond }, pressed && !maRep && { transform: [{ scale: 0.97 }] }]} accessibilityRole="button">
              <AppText style={s.grosTxt}>{l}</AppText>
              <View style={{ flexDirection: 'row', gap: 3, height: 18 }}>
                {moiIci ? <Image source={EMOS.coeur} style={{ width: 18, height: 18 }} /> : null}
                {luiIci ? <Image source={EMOS.etoile} style={{ width: 18, height: 18 }} /> : null}
              </View>
            </PressableDoux>
          );
        })}
      </View>
      {!maRep ? <AppText style={s.regle}>Vite, réponds !</AppText> : !saRep ? <AppText style={s.regle}>{nomAutre} réfléchit…</AppText> : (
        <>
          <AppText style={s.phrase}>{!gagnant ? 'Personne n’a trouvé.' : gagnant.auteur === moi.id ? `Point pour toi ! (${sec(maRep)})` : `Point pour ${nomAutre} (${sec(saRep)})`}</AppText>
          <Jaune style={{ marginHorizontal: 0 }}>{`Valeurs de référence dans YOROI : ${q.min} à ${q.max} ${q.unite}.`}</Jaune>
          <AppText style={s.source}>Source : {q.source}</AppText>
          <View style={{ alignItems: 'center' }}><Xb label="Valeur suivante" fort onPress={lancer} /></View>
        </>
      )}
    </View>
  );
}

/* ================================================================== aligne 4 */
const COLS = 7, LIGS = 6;
const VIDE = '.'.repeat(COLS * LIGS);
function gagne4(p: string): string | null {
  const at = (c: number, l: number) => (c < 0 || c >= COLS || l < 0 || l >= LIGS ? '.' : p[l * COLS + c]);
  for (let l = 0; l < LIGS; l++) for (let c = 0; c < COLS; c++) {
    const v = at(c, l);
    if (v === '.') continue;
    for (const [dc, dl] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      if (at(c + dc, l + dl) === v && at(c + 2 * dc, l + 2 * dl) === v && at(c + 3 * dc, l + 3 * dl) === v) return v;
    }
  }
  return p.includes('.') ? null : 'nul';
}
function poser(p: string, col: number, signe: string): string | null {
  for (let l = LIGS - 1; l >= 0; l--) {
    const i = l * COLS + col;
    if (p[i] === '.') return p.slice(0, i) + signe + p.slice(i + 1);
  }
  return null;
}

export function Aligne4({ id, moi, autre, jeux, ajouter }: Props) {
  const { width } = useWindowDimensions();
  const robot = autre?.id === ROBOT_ID;
  const coups = jeux.filter((x) => x.donnees?.jeu === 'aligne4');
  const [nouvelle, setNouvelle] = useState<string | null>(null);
  const der = coups[coups.length - 1];
  const partie = nouvelle ?? String(der?.donnees?.partie ?? '');
  const duJeu = coups.filter((x) => String(x.donnees?.partie) === partie);
  const plateau = nouvelle && duJeu.length === 0 ? VIDE : String(duJeu[duJeu.length - 1]?.donnees?.plateau ?? VIDE);
  const joueurX = String(duJeu[0]?.donnees?.x ?? moi.id);
  const monSigne = joueurX === moi.id ? 'x' : 'o';
  const nx = plateau.split('').filter((c) => c === 'x').length;
  const no = plateau.split('').filter((c) => c === 'o').length;
  const aQui = nx === no ? 'x' : 'o';
  const fin = gagne4(plateau);
  const monTour = !fin && aQui === monSigne;

  const jouer = async (col: number) => {
    if (!monTour) return;
    const p = poser(plateau, col, monSigne);
    if (!p) return;
    void Haptics.selectionAsync();
    const idPartie = partie || String(Date.now());
    setNouvelle(idPartie);
    const d = { jeu: 'aligne4', partie: idPartie, plateau: p, x: joueurX };
    ajouter(local(id, moi.id, d));
    if (!robot) { try { await api.envoyer(id, 'jeu', '', d); } catch {} }
  };

  // le robot joue : il gagne s'il peut, bloque s'il doit, sinon au hasard
  useEffect(() => {
    if (!robot || fin || aQui === monSigne) return;
    const t = setTimeout(() => {
      const sien = monSigne === 'x' ? 'o' : 'x';
      const libres = Array.from({ length: COLS }, (_, c) => c).filter((c) => poser(plateau, c, sien));
      const gagnante = libres.find((c) => gagne4(poser(plateau, c, sien)!) === sien);
      const bloque = libres.find((c) => gagne4(poser(plateau, c, monSigne)!) === monSigne);
      // 18 novembre 2026 (Houari) : il ne pose plus un jeton qui t'offre la victoire juste au-dessus, et préfère le milieu
      const sures = libres.filter((c) => {
        const apres = poser(plateau, c, sien)!;
        return !Array.from({ length: COLS }, (_, k) => k).some((k) => { const p2 = poser(apres, k, monSigne); return !!p2 && gagne4(p2) === monSigne; });
      });
      const choixPossibles = sures.length ? sures : libres;
      const milieu = Math.floor(COLS / 2);
      const pondere = choixPossibles.flatMap((c) => Array(Math.max(1, 4 - Math.abs(c - milieu))).fill(c) as number[]);
      const col = gagnante ?? bloque ?? pondere[Math.floor(Math.random() * pondere.length)];
      if (col === undefined) return;
      ajouter(local(id, ROBOT_ID, { jeu: 'aligne4', partie, plateau: poser(plateau, col, sien), x: joueurX }));
    }, 700);
    return () => clearTimeout(t);
  }, [robot, fin, aQui, monSigne, plateau, partie, joueurX, id, ajouter]);

  const nomAutre = autre?.pseudo ?? 'L’autre';
  const phrase = fin === 'nul' ? 'Match nul !' : fin ? (fin === monSigne ? aTraduire('Tu as gagné !') : `${nomAutre} a gagné !`) : monTour ? aTraduire('À toi : touche une colonne') : `${nomAutre} réfléchit…`;
  const cote = Math.floor(Math.min(46, (width - 32 - 24) / COLS));
  return (
    <View style={{ gap: 12 }}>
      <AppText style={s.regle}>{monSigne === 'x' ? `Tu as les cœurs, ${nomAutre} a les étoiles.` : `Tu as les étoiles, ${nomAutre} a les cœurs.`} Aligne quatre jetons pour gagner.</AppText>
      <View style={[s.plateau, { alignSelf: 'center' }]}>
        {Array.from({ length: LIGS }, (_, l) => (
          <View key={l} style={{ flexDirection: 'row' }}>
            {Array.from({ length: COLS }, (_, c) => {
              const v = plateau[l * COLS + c];
              return (
                <PressableDoux key={c} onPress={() => void jouer(c)} style={[s.trou, { width: cote, height: cote, borderRadius: cote / 2 }]} accessibilityLabel={`Colonne ${c + 1}`}>
                  {v === '.' ? null : <Image source={v === 'x' ? EMOS.coeur : EMOS.etoile} style={{ width: cote - 10, height: cote - 10 }} resizeMode="contain" />}
                </PressableDoux>
              );
            })}
          </View>
        ))}
      </View>
      <AppText style={s.phrase}>{phrase}</AppText>
      <View style={{ alignItems: 'center' }}><Xb label="Nouvelle partie" onPress={() => setNouvelle(String(Date.now()))} /></View>
    </View>
  );
}

const s = vivants(() => ({
  score: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 6, borderRadius: R(12), backgroundColor: M.surface, borderWidth: 1, borderColor: M.bord },
  scoreTxt: { ...P(), fontSize: 16, fontWeight: '900', color: M.encre },
  regle: { ...P(), fontSize: 15.5, color: M.encre2, textAlign: 'center', lineHeight: 21 },
  carteBio: { alignItems: 'center', paddingVertical: 18, paddingHorizontal: 12, borderRadius: R(18), borderWidth: H.bulles ? 0 : 1, borderColor: M.cadreBord, backgroundColor: M.surface, gap: 2 },
  bioNom: { ...P(), fontSize: 19, fontWeight: '800', color: M.encre, textAlign: 'center' },
  bioPrecision: { ...P(), fontSize: 13.5, color: M.pale },
  bioValeur: { ...P(), fontSize: 38, fontWeight: '900', color: M.lien, marginTop: 6 },
  bioUnite: { ...P(), fontSize: 18, fontWeight: '700', color: M.encre2 },
  troisBoutons: { flexDirection: 'row', gap: 8 },
  gros: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14, borderRadius: R(14), borderWidth: 1, borderColor: M.bord, borderBottomWidth: 4 },
  grosTxt: { ...P(), fontSize: 17, fontWeight: '800', color: M.encre },
  phrase: { ...P(), fontSize: 22, color: M.lien, textAlign: 'center' },
  source: { ...P(), fontSize: 13, color: M.pale },
  plateau: { padding: 6, borderRadius: R(14), backgroundColor: '#2F6FD6', gap: 0 },
  trou: { margin: 2, backgroundColor: '#EAF2FF', alignItems: 'center', justifyContent: 'center' },
}));
