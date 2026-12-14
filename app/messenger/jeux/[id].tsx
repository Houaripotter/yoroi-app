/**
 * app/messenger/jeux/[id].tsx : jeux et activités (maquette v9, écran 8)
 *
 * Le morpion se joue pour de vrai : chaque coup part comme un message « jeu »
 * dans la conversation (caché du fil), l'autre le reçoit en direct. Celui qui
 * commence a les cœurs, l'autre les étoiles. Le robot de test joue aussi.
 *
 * Quiz à deux : la même question de la banque « question du jour » (déjà
 * vérifiée), chacun répond, on compare. Versus : le duel « Ne pas confondre »
 * du jour, qu'on ouvre ou qu'on lance à l'autre.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { sb } from '@/lib/messenger/client';
import { ROBOT_ID, enLigne, useMessenger } from '@/lib/messenger/MessengerContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from '@/lib/messenger/api';
import type { Message } from '@/lib/messenger/types';
import { EMOS } from '@/components/messenger/Emoticones';
import { Sticker } from '@/components/messenger/ui';
import { Fenetre, Jaune, Xb } from '@/components/messenger/fenetre';
import { Aligne4, PlusRapide } from '@/components/messenger/JeuxDuo';
import { BatailleNavale, CalculDose, ChasseMines, QuiSuisJe } from '@/components/messenger/JeuxDuo2';
import type { StickerName } from '@/components/Sticker';
import { DAILY_QUESTIONS, generateQuiz, JEUX_YOROI, type QuizTopic } from '@/lib/messenger/jeuxSoignantsAbsents';

/** Une question du quiz à deux, telle qu'elle voyage dans le message (les deux voient la même) */
type QuestionQuiz = { enonce: string; choix: string[]; bonne: number; explication: string; source: string };
/** 14 novembre 2026 (Houari : « faut le booster ») : des thèmes en plus, tirés des fiches de YOROI */
const THEMES: [string, string][] = [['tout', 'Tout mélangé'], ['jour', 'Question du jour'], ['medications', 'Médicaments'], ['bio', 'Normes bio'], ['protocols', 'Protocoles'], ['anatomie', 'Anatomie']];
function tirerQuestion(theme: string): QuestionQuiz | number {
  const t = theme === 'tout' ? ['jour', 'medications', 'bio', 'protocols', 'anatomie'][Math.floor(Math.random() * 5)] : theme;
  if (t !== 'jour') {
    try {
      const q = generateQuiz(t as QuizTopic, 1)[0];
      if (q && q.options?.length >= 2) return { enonce: q.question, choix: q.options, bonne: q.correctIndex, explication: q.explanation ?? '', source: q.source ?? 'Fiches YOROI' };
    } catch { /* on retombe sur la question du jour */ }
  }
  return Math.floor(Math.random() * DAILY_QUESTIONS.length);
}
function lireQuestion(q: unknown): QuestionQuiz | null {
  if (typeof q === 'number' && q >= 0) {
    const d = DAILY_QUESTIONS[q % DAILY_QUESTIONS.length];
    return { enonce: d.enonce, choix: d.choix, bonne: d.bonnes[0], explication: d.explication, source: d.source.organisme };
  }
  if (q && typeof q === 'object' && Array.isArray((q as QuestionQuiz).choix)) return q as QuestionQuiz;
  return null;
}
import { DUELS } from '@/lib/messenger/jeuxSoignantsAbsents';
import { router } from 'expo-router';
import { M, P, R, vivants } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';
import { aTraduire } from '@/lib/i18n/marqueur';

type Onglet = 'rapide' | 'aligne4' | 'morpion' | 'quiz' | 'versus' | 'navale' | 'mines' | 'quisuisje' | 'calcul';
/** Les jeux, avec leur règle en une phrase */
const JEUX: { id: Onglet; titre: string; sous: string; sticker?: StickerName; image?: ImageSourcePropType }[] = [
  { id: 'rapide', titre: aTraduire('Le plus rapide'), sous: aTraduire('Normes bio : le premier juste gagne'), sticker: 'eclair' },
  { id: 'aligne4', titre: 'Aligne 4', sous: aTraduire('Fais tomber tes jetons, aligne-en quatre'), image: EMOS.coeur },
  { id: 'quisuisje', titre: aTraduire('Qui suis-je ?'), sous: aTraduire('Un médicament caché, les indices arrivent'), sticker: 'cerveau' },
  { id: 'calcul', titre: aTraduire('Calcul de dose'), sous: aTraduire('Combien de mL ? Le premier juste gagne'), image: EMOS.coche },
  { id: 'navale', titre: 'Bataille navale', sous: aTraduire('Coule les trois bateaux de l’autre'), image: EMOS.bulle },
  { id: 'mines', titre: aTraduire('Chasse aux mines'), sous: aTraduire('Trouve les mines, chaque mine rejoue'), image: EMOS.attention },
  { id: 'morpion', titre: 'Morpion', sous: aTraduire('Trois à la suite, cœurs contre étoiles'), image: EMOS.etoile },
  { id: 'quiz', titre: aTraduire('Quiz à deux'), sous: aTraduire('La même question, on compare'), sticker: 'cerveau' },
  { id: 'versus', titre: aTraduire('Versus du jour'), sous: aTraduire('Ne pas confondre, à deux'), sticker: 'eclair' },
];

const LIGNES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function gagnant(p: string): string | null {
  for (const [a, b, c] of LIGNES) if (p[a] !== '.' && p[a] === p[b] && p[b] === p[c]) return p[a];
  return p.includes('.') ? null : 'nul';
}

/** 18 novembre 2026 (Houari) : le coup du robot au morpion. Il gagne s'il peut, bloque presque toujours, préfère le centre et les coins. */
function coupRobot(p: string, sien: string, lui: string): number {
  const libres = p.split('').map((c, i) => (c === '.' ? i : -1)).filter((i) => i >= 0);
  if (!libres.length) return -1;
  const avec = (i: number, c: string) => p.slice(0, i) + c + p.slice(i + 1);
  const gagne = libres.find((i) => gagnant(avec(i, sien)) === sien);
  if (gagne !== undefined) return gagne;
  const bloque = libres.find((i) => gagnant(avec(i, lui)) === lui);
  if (bloque !== undefined && Math.random() < 0.9) return bloque;
  if (p[4] === '.' && Math.random() < 0.8) return 4;
  const coins = libres.filter((i) => [0, 2, 6, 8].includes(i));
  if (coins.length && Math.random() < 0.7) return coins[Math.floor(Math.random() * coins.length)];
  return libres[Math.floor(Math.random() * libres.length)];
}

/** Un coup ou une réponse gardé sur le téléphone (avec le robot, rien ne part au serveur) */
function msgLocal(conv: string, auteur: string, donnees: Record<string, unknown>): Message {
  return { id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, conversation_id: conv, auteur, type: 'jeu', corps: '', donnees, repond_a: null, epingle: false, risque_patient: false, cree_le: new Date().toISOString(), expire_le: '' } as Message;
}
const garderLocaux = (avant: Message[], serveur: Message[]) => avant.filter((x) => x.id.startsWith('local_') && !serveur.some((y) => y.cree_le === x.cree_le && y.auteur === x.auteur));

export default function Jeux() {
  const { width: largeurEcran } = useWindowDimensions();
  const { id, jeu: jeuDemande } = useLocalSearchParams<{ id: string; jeu?: string }>();
  const m = useMessenger();
  const moi = m.moi!;
  const conv = m.convs.find((c) => c.id === id);
  const autre = conv?.autre;
  // 18 novembre 2026 (Houari) : avec le robot, tous les jeux se jouent sur le téléphone, il répond à chaque fois
  const avecRobot = autre?.id === ROBOT_ID;
  const robotRef = useRef(avecRobot);
  robotRef.current = avecRobot;
  // 15 novembre 2026 : depuis une invitation dans la conversation, on ouvre directement le bon jeu
  // 15 novembre 2026 (Houari) : d'abord la liste des jeux ; un jeu choisi prend tout l'écran
  const [onglet, setOnglet] = useState<Onglet | null>(() => (JEUX.some((j) => j.id === jeuDemande && JEUX_YOROI.has(j.id)) ? (jeuDemande as Onglet) : null));
  // 14 novembre 2026 : tous les messages de jeu, pour les nouveaux jeux à deux
  const [tousJeux, setTousJeux] = useState<Message[]>([]);
  const defile = useRef<ScrollView>(null);
  const ajouterJeu = useCallback((x: Message) => setTousJeux((l) => [...l, x]), []);
  const [coups, setCoups] = useState<Message[]>([]);
  const [nouvelle, setNouvelle] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<Message[]>([]);
  const [quizNeuf, setQuizNeuf] = useState<{ partie: string; q: QuestionQuiz | number } | null>(null);
  const [theme, setTheme] = useState('tout');

  const charger = useCallback(async () => {
    if (!id) return;
    const ms = await api.messages(id);
    const morp = ms.filter((x) => x.type === 'jeu' && x.donnees?.jeu === 'morpion');
    const qz = ms.filter((x) => x.type === 'jeu' && x.donnees?.jeu === 'quiz');
    setCoups((avant) => (robotRef.current ? [...morp, ...garderLocaux(avant, morp)] : morp));
    setQuiz((avant) => (robotRef.current ? [...qz, ...garderLocaux(avant, qz)] : qz));
    setTousJeux((avant) => [...ms.filter((x) => x.type === 'jeu'), ...avant.filter((x) => x.id.startsWith('local_') && !ms.some((y) => y.cree_le === x.cree_le && y.auteur === x.auteur))]);
  }, [id]);

  useEffect(() => {
    void charger();
    if (!id) return;
    // 19 novembre 2026 (Sentry INRO-W) : un nom unique à chaque ouverture. Avec le même nom, l'ancien canal pas encore
    // fermé était repris et l'écran des jeux plantait en revenant dessus.
    let ch: ReturnType<ReturnType<typeof sb>['channel']> | null = null;
    try {
      ch = sb().channel(`jeux_${id}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, () => { void charger(); })
        .subscribe();
    } catch { ch = null; }
    return () => { if (ch) void sb().removeChannel(ch); };
  }, [id, charger]);

  // 18 novembre 2026 (Houari) : les parties avec le robot restent sur le téléphone, on les retrouve en revenant
  const cleRobot = `inro_jeux_robot_${id}`;
  const [robotCharge, setRobotCharge] = useState(false);
  useEffect(() => {
    if (!avecRobot || !id) return;
    let fini = false;
    void (async () => {
      try {
        const brut = await AsyncStorage.getItem(cleRobot);
        const g = brut ? (JSON.parse(brut) as { coups?: Message[]; quiz?: Message[]; jeux?: Message[] }) : {};
        const fusion = (avant: Message[], sauve?: Message[]) => [...(sauve ?? []).filter((x) => !avant.some((y) => y.id === x.id)), ...avant];
        if (!fini) {
          setCoups((l) => fusion(l, g.coups));
          setQuiz((l) => fusion(l, g.quiz));
          setTousJeux((l) => fusion(l, g.jeux));
        }
      } catch { /* rien de sauvé */ }
      if (!fini) setRobotCharge(true);
    })();
    return () => { fini = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avecRobot, id]);
  useEffect(() => {
    if (!avecRobot || !robotCharge) return;
    const t = setTimeout(() => {
      const locaux = (l: Message[]) => l.filter((x) => x.id.startsWith('local_')).slice(-150);
      void AsyncStorage.setItem(cleRobot, JSON.stringify({ coups: locaux(coups), quiz: locaux(quiz), jeux: locaux(tousJeux) })).catch(() => undefined);
    }, 500);
    return () => clearTimeout(t);
  }, [avecRobot, robotCharge, cleRobot, coups, quiz, tousJeux]);

  // la partie en cours : la plus récente, sauf si on vient de cliquer Rejouer
  const dernier = coups[coups.length - 1];
  const partie = nouvelle ?? String(dernier?.donnees?.partie ?? '');
  const duJeu = coups.filter((x) => String(x.donnees?.partie) === partie);
  const plateau = nouvelle && duJeu.length === 0 ? '.........' : String(duJeu[duJeu.length - 1]?.donnees?.plateau ?? '.........');
  const joueurX = String(duJeu[0]?.donnees?.x ?? moi.id);
  const monSigne = joueurX === moi.id ? 'x' : 'o';
  const nx = plateau.split('').filter((c) => c === 'x').length;
  const no = plateau.split('').filter((c) => c === 'o').length;
  const aQui = nx === no ? 'x' : 'o';
  const fin = gagnant(plateau);
  const monTour = !fin && aQui === monSigne;

  const jouer = async (i: number) => {
    if (!monTour || plateau[i] !== '.') return;
    void Haptics.selectionAsync();
    const p = plateau.slice(0, i) + monSigne + plateau.slice(i + 1);
    const idPartie = partie || String(Date.now());
    setNouvelle(idPartie);
    setCoups((l) => [...l, msgLocal(id, moi.id, { jeu: 'morpion', partie: idPartie, plateau: p, x: joueurX })]);
    if (avecRobot) return;
    try { await api.envoyer(id, 'jeu', '', { jeu: 'morpion', partie: idPartie, plateau: p, x: joueurX }); } catch {}
  };
  // 18 novembre 2026 (Houari) : le robot joue son coup à chaque fois, en moins d'une seconde
  useEffect(() => {
    if (!avecRobot || onglet !== 'morpion' || !partie || fin || aQui === monSigne) return;
    const t = setTimeout(() => {
      const sien = monSigne === 'x' ? 'o' : 'x';
      const i = coupRobot(plateau, sien, monSigne);
      if (i < 0) return;
      setCoups((l) => [...l, msgLocal(id, ROBOT_ID, { jeu: 'morpion', partie, plateau: plateau.slice(0, i) + sien + plateau.slice(i + 1), x: joueurX })]);
    }, 500 + Math.random() * 500);
    return () => clearTimeout(t);
  }, [avecRobot, onglet, partie, fin, aQui, monSigne, plateau, joueurX, id]);

  const rejouer = () => { setNouvelle(String(Date.now())); };

  // 14 novembre 2026 : si l'autre lance une nouvelle partie, on la suit
  useEffect(() => {
    if (!nouvelle || !dernier || dernier.auteur === moi.id) return;
    const p = String(dernier.donnees?.partie ?? '');
    if (p && p !== nouvelle) setNouvelle(null);
  }, [dernier, nouvelle, moi.id]);

  const phrase = useMemo(() => {
    if (fin === 'nul') return 'Match nul !';
    if (fin) return fin === monSigne ? aTraduire('Tu as gagné !') : `${autre?.pseudo ?? 'L’autre'} a gagné !`;
    return monTour ? aTraduire('À toi de jouer') : `${autre?.pseudo ?? 'L’autre'} réfléchit…`;
  }, [fin, monSigne, monTour, autre]);

  /* ---------------------------------------------------------------- quiz à deux */
  const derQuiz = quiz[quiz.length - 1];
  const qPartie = quizNeuf?.partie ?? String(derQuiz?.donnees?.partie ?? '');
  const qBrut: unknown = quizNeuf ? quizNeuf.q : derQuiz?.donnees?.q ?? -1;
  const reponses = quiz.filter((x) => String(x.donnees?.partie) === qPartie);
  const maRep = reponses.find((x) => x.auteur === moi.id);
  const saRep = reponses.find((x) => x.auteur !== moi.id);
  const question = lireQuestion(qBrut);

  // le score de la conversation : une manche compte quand les deux ont répondu
  const score = useMemo(() => {
    const parties: Record<string, Message[]> = {};
    quiz.forEach((x) => { const k = String(x.donnees?.partie ?? ''); (parties[k] = parties[k] ?? []).push(x); });
    let a = 0, b = 0;
    Object.values(parties).forEach((l) => {
      const q = lireQuestion(l[0]?.donnees?.q);
      const mien = l.find((x) => x.auteur === moi.id);
      const sien = l.find((x) => x.auteur !== moi.id);
      if (!q || !mien || !sien) return;
      if (Number(mien.donnees?.choix) === q.bonne) a += 1;
      if (Number(sien.donnees?.choix) === q.bonne) b += 1;
    });
    return { a, b };
  }, [quiz, moi.id]);

  const nouvelleQuestion = () => setQuizNeuf({ partie: String(Date.now()), q: tirerQuestion(theme) });
  const repondre = async (k: number) => {
    if (!question || maRep) return;
    void Haptics.selectionAsync();
    const d = { jeu: 'quiz', partie: qPartie, q: qBrut, choix: k };
    setQuiz((l) => [...l, msgLocal(id, moi.id, d)]);
    if (avecRobot) return;
    try { await api.envoyer(id, 'jeu', '', d); } catch {}
  };
  // 18 novembre 2026 (Houari) : le robot répond à chaque question, juste trois fois sur quatre
  const robotQuiz = useRef<{ bonne: number; n: number; q: unknown } | null>(null);
  robotQuiz.current = question ? { bonne: question.bonne, n: question.choix.length, q: qBrut } : null;
  useEffect(() => {
    if (!avecRobot || !qPartie || saRep || !robotQuiz.current) return;
    const t = setTimeout(() => {
      const r = robotQuiz.current;
      if (!r) return;
      const autres = Array.from({ length: r.n }, (_, k) => k).filter((k) => k !== r.bonne);
      const choix = Math.random() < 0.75 || !autres.length ? r.bonne : autres[Math.floor(Math.random() * autres.length)];
      setQuiz((l) => [...l, msgLocal(id, ROBOT_ID, { jeu: 'quiz', partie: qPartie, q: r.q, choix })]);
    }, 2000 + Math.random() * 4000);
    return () => clearTimeout(t);
  }, [avecRobot, qPartie, saRep, id, !!question]);

  const Quiz = () => {
    const themes = (
      <View style={s.themes}>
        {THEMES.map(([k, l]) => (
          <PressableDoux key={k} onPress={() => setTheme(k)} style={[s.theme, theme === k && { backgroundColor: M.accent, borderColor: M.accent }]}>
            <AppText style={[s.themeTxt, theme === k && { color: '#FFFFFF' }]}>{l}</AppText>
          </PressableDoux>
        ))}
      </View>
    );
    const tableau = score.a + score.b > 0 ? (
      <View style={s.score}>
        <Image source={EMOS.coeur} style={{ width: 22, height: 22 }} />
        <AppText style={s.scoreTxt}>{`Toi ${score.a}  ·  ${score.b} ${autre?.pseudo ?? 'L’autre'}`}</AppText>
        <Image source={EMOS.etoile} style={{ width: 22, height: 22 }} />
      </View>
    ) : null;
    if (!question) return (
      <View style={{ gap: 12, alignItems: 'center' }}>
        <AppText style={s.texte}>Une question, vous répondez chacun de votre côté, puis vous comparez.</AppText>
        {themes}
        <Xb label="Lancer une question" fort onPress={nouvelleQuestion} />
      </View>
    );
    const bonne = question.bonne;
    const fini = !!maRep && !!saRep;
    return (
      <View style={{ gap: 10 }}>
        {tableau}
        <AppText style={s.enonce}>{question.enonce}</AppText>
        {question.choix.map((c, k) => {
          const moiIci = Number(maRep?.donnees?.choix) === k;
          const luiIci = Number(saRep?.donnees?.choix) === k;
          const couleur = fini && k === bonne ? '#DCFCE7' : fini && (moiIci || luiIci) ? '#FDE2E2' : moiIci ? M.teinte : M.surface;
          return (
            <PressableDoux key={k} onPress={() => void repondre(k)} style={[s.choix, { backgroundColor: couleur }]}>
              <AppText style={s.choixTxt}>{c}</AppText>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {moiIci ? <Image source={EMOS.coeur} style={{ width: 20, height: 20 }} /> : null}
                {fini && luiIci ? <Image source={EMOS.etoile} style={{ width: 20, height: 20 }} /> : null}
              </View>
            </PressableDoux>
          );
        })}
        {!maRep ? <AppText style={s.texte}>Choisis ta réponse.</AppText> : !saRep ? (
          <>
            <AppText style={s.texte}>{autre?.pseudo ?? 'L’autre'} réfléchit…</AppText>
            <View style={{ alignItems: 'center' }}><Xb label="Passer à une autre question" onPress={nouvelleQuestion} /></View>
          </>
        ) : (
          <>
            <AppText style={s.phrase}>
              {Number(maRep.donnees?.choix) === bonne && Number(saRep.donnees?.choix) === bonne ? 'Bravo à tous les deux !' : Number(maRep.donnees?.choix) === bonne ? 'Tu as la bonne réponse !' : Number(saRep.donnees?.choix) === bonne ? `${autre?.pseudo ?? 'L’autre'} a la bonne réponse !` : 'Raté pour tous les deux.'}
            </AppText>
            {question.explication ? <Jaune style={{ marginHorizontal: 0 }}>{question.explication}</Jaune> : null}
            <AppText style={s.source}>Source : {question.source}</AppText>
            {themes}
            <View style={{ alignItems: 'center' }}><Xb label="Question suivante" fort onPress={nouvelleQuestion} /></View>
          </>
        )}
      </View>
    );
  };

  /* ---------------------------------------------------------------- versus du jour */
  const duel = DUELS[Math.floor(Date.now() / 86400000) % DUELS.length];
  const Versus = () => (
    <View style={{ gap: 12 }}>
      <AppText style={s.petitTitre}>Versus du jour · {duel.categorie}</AppText>
      <AppText style={s.enonce}>{duel.titre}</AppText>
      <AppText style={s.texte}>{duel.accroche}</AppText>
      <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center' }}>
        <Xb label="Ouvrir le Versus" fort onPress={() => router.push({ pathname: '/screens/duel', params: { id: duel.id } } as any)} />
        <Xb label="Le lancer à l'autre" onPress={async () => { try { await api.envoyer(id, 'texte', `Versus du jour : ${duel.titre} Tu sais les distinguer ?`); } catch {} }} />
      </View>
    </View>
  );

  // 14 novembre 2026 : des cases de taille fixe (en pourcentage, elles s'écrasaient sur téléphone)
  const cote = Math.floor(Math.min(108, (largeurEcran - 32 - 20 - 8) / 3));
  const signe = (c: string) => c === '.' ? null : <Image source={c === 'x' ? EMOS.coeur : EMOS.etoile} style={{ width: 54, height: 54 }} resizeMode="contain" />;

  return (
    <Fenetre titre={`Jeux · avec ${autre?.pseudo ?? conv?.titre ?? ''}`}>
      <ScrollView ref={defile} style={{ flex: 1, backgroundColor: M.panneau }} contentContainerStyle={{ ...COLONNE_LECTURE, padding: 16, gap: 14, paddingBottom: 40 }}>
        {/* 14 novembre 2026 (Houari) : de grandes cartes pour choisir son jeu, au lieu d'onglets */}
        {onglet ? (
          <PressableDoux onPress={() => { void Haptics.selectionAsync(); setOnglet(null); }} style={({ pressed }) => [s.retourJeux, pressed && { opacity: 0.8 }]} accessibilityRole="button">
            <AppText style={s.retourJeuxTxt}>‹  Tous les jeux</AppText>
            <AppText style={s.jeuTitre} numberOfLines={1}>{JEUX.find((j) => j.id === onglet)?.titre}</AppText>
          </PressableDoux>
        ) : null}
        {/* 15 novembre 2026 (Houari) : on prévient quand l'autre n'est pas là */}
        {autre && !enLigne(autre, m.presence) ? (
          <View style={s.absent}>
            <AppText style={s.absentTxt}>{`${autre.pseudo} : pas en ligne en ce moment. Tu peux jouer ton coup, il s’affichera à son retour et la partie reprendra en direct.`}</AppText>
          </View>
        ) : null}
        {onglet ? null : <View style={s.cartes}>
          {JEUX.filter((j) => JEUX_YOROI.has(j.id)).map((j) => (
            <PressableDoux key={j.id} onPress={() => { void Haptics.selectionAsync(); setOnglet(j.id); defile.current?.scrollTo({ y: 0, animated: false }); }} style={({ pressed }) => [s.carteJeu, onglet === j.id && s.carteJeuOn, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityState={{ selected: onglet === j.id }}>
              {j.image ? <Image source={j.image} style={{ width: 34, height: 34 }} /> : <Sticker nom={j.sticker!} taille={34} />}
              <AppText style={s.carteJeuTitre} numberOfLines={1}>{j.titre}</AppText>
              <AppText style={s.carteJeuSous} numberOfLines={2}>{j.sous}</AppText>
            </PressableDoux>
          ))}
        </View>}
        {onglet === 'rapide' && moi ? <PlusRapide id={id} moi={moi} autre={autre} jeux={tousJeux} ajouter={ajouterJeu} /> : null}
        {onglet === 'aligne4' && moi ? <Aligne4 id={id} moi={moi} autre={autre} jeux={tousJeux} ajouter={ajouterJeu} /> : null}
        {onglet === 'navale' && moi ? <BatailleNavale id={id} moi={moi} autre={autre} jeux={tousJeux} ajouter={ajouterJeu} /> : null}
        {onglet === 'mines' && moi ? <ChasseMines id={id} moi={moi} autre={autre} jeux={tousJeux} ajouter={ajouterJeu} /> : null}
        {onglet === 'quisuisje' && moi ? <QuiSuisJe id={id} moi={moi} autre={autre} jeux={tousJeux} ajouter={ajouterJeu} /> : null}
        {onglet === 'calcul' && moi ? <CalculDose id={id} moi={moi} autre={autre} jeux={tousJeux} ajouter={ajouterJeu} /> : null}
        {onglet === 'quiz' ? <Quiz /> : null}
        {onglet === 'versus' ? <Versus /> : null}
        {onglet === 'morpion' ? <>
        <AppText style={s.texte}>
          {monSigne === 'x' ? `Tu as les cœurs, ${autre?.pseudo ?? 'l’autre'} a les étoiles.` : `${autre?.pseudo ?? 'L’autre'} t'invite à jouer. Tu as les étoiles, il a les cœurs.`}
        </AppText>
        <View style={[s.grille, { width: cote * 3 + 20 }]}>
          {plateau.split('').map((c, i) => (
            <PressableDoux key={i} onPress={() => void jouer(i)} style={({ pressed }) => [s.case, { width: cote, height: cote }, pressed && monTour && c === '.' && { backgroundColor: M.teinte }]} accessibilityRole="button" accessibilityLabel={`Case ${i + 1}`}>
              {signe(c)}
            </PressableDoux>
          ))}
        </View>
        <AppText style={s.phrase}>{phrase}</AppText>
        <View style={{ alignItems: 'center' }}><Xb label="Rejouer" onPress={rejouer} /></View>
        </> : null}

      </ScrollView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  texte: { ...P(), fontSize: 16, color: M.encre2 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignSelf: 'center' },
  case: { borderRadius: 14, borderWidth: 2, borderColor: M.bord, backgroundColor: M.fond2, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 5 },
  phrase: { ...P(), fontSize: 24, color: '#2A3C8A', textAlign: 'center' },
  h: { ...P(), fontSize: 16.5, fontWeight: '700', color: M.encre, marginTop: 8 },
  themes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  theme: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: M.bord, backgroundColor: M.surface },
  themeTxt: { ...P(), fontSize: 13, fontWeight: '700', color: M.encre },
  score: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 6, borderRadius: 12, backgroundColor: M.surface, borderWidth: 1, borderColor: M.bord },
  scoreTxt: { ...P(), fontSize: 16, fontWeight: '900', color: M.encre },
  enonce: { ...P(), fontSize: 18, fontWeight: '800', color: M.encre, lineHeight: 25 },
  choix: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderWidth: 1, borderColor: M.bord, borderRadius: 10 },
  choixTxt: { ...P(), flex: 1, fontSize: 16, color: M.encre },
  source: { ...P(), fontSize: 13, color: M.pale },
  petitTitre: { ...P(), fontSize: 14, fontWeight: '800', color: M.lien },
  cartes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  carteJeu: { width: '48.5%', padding: 10, gap: 3, borderRadius: R(14), borderWidth: 1, borderColor: M.bord, backgroundColor: M.surface },
  carteJeuOn: { borderColor: M.lien, borderWidth: 2, backgroundColor: M.teinte },
  absent: { padding: 12, borderRadius: R(10), borderWidth: 1, borderColor: '#F5C27A', backgroundColor: '#FFF7EC' },
  absentTxt: { ...P(), fontSize: 15, color: '#7A3E00', lineHeight: 21 },
  retourJeux: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: R(10), borderWidth: 1, borderColor: M.bord, backgroundColor: M.surface },
  retourJeuxTxt: { ...P(), fontSize: 16, fontWeight: '800', color: M.lien },
  jeuTitre: { ...P(), flex: 1, fontSize: 17, fontWeight: '900', color: M.encre, textAlign: 'right' },
  carteJeuTitre: { ...P(), fontSize: 15.5, fontWeight: '800', color: M.encre },
  carteJeuSous: { ...P(), fontSize: 12.5, color: M.encre2, lineHeight: 16 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: M.sep },
  actTitre: { ...P(), fontSize: 18, fontWeight: '800', color: M.encre },
  actSous: { ...P(), fontSize: 14.5, color: M.encre2 },
}));
