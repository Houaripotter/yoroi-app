/**
 * La forme du jour (29 novembre 2026, audit du coach). Houari : « le coach doit se servir de mon sommeil, de ma
 * forme du matin et de mes séances de combat ». Avant la séance de musculation du jour, YOROI regarde :
 *  - ta nuit (lib/v2/accueil/forme.ts, lastNight) : moins de 6 h, la force baisse sur les gros mouvements
 *    (knowles2018) ;
 *  - ta forme du matin (lib/v2/mesures/formeMatin.ts, questionnaire de Hooper, hooper1995) : score bas, ou fatigue,
 *    courbatures ou sommeil ressenti noté 6 ou 7 sur 7 ;
 *  - ta récupération sur 100 quand elle est fiable (lib/v2/recuperation.ts) : sous 35, niveau « repos » de l'app ;
 *  - tes séances de combat : un gros entraînement hier ou déjà fait aujourd'hui (intensité 8 sur 10 ou plus,
 *    sparring ou compétition), ou un créneau de club prévu aujourd'hui avant une séance de jambes lourde.
 *    Règle prudente de YOROI : la musculation ne freine ni le muscle ni la force, mais peut freiner l'explosivité
 *    quand tout s'enchaîne (schumann2022). Aucune étude ne fixe un délai exact : c'est un choix de coach, dit comme tel.
 *
 * Ce qu'il conseille, sans jamais imposer (le bouton « Commencer la séance » reste la séance complète) :
 *  - « allegee » : une raison. Moitié moins de séries, même charge, comme la semaine légère (bell2023) ;
 *  - « courte » : deux raisons, ou un gros entraînement déjà fait aujourd'hui. 20 minutes, gros mouvements d'abord
 *    (express.ts) ;
 *  - « repos_actif » : trois raisons ou plus. Marche ou mobilité, et la séance demain.
 * Seuils choisis par YOROI à partir de ces sources, pas des seuils publiés. Données pures, testées dans
 * __tests__/unit/formeDuJour.test.ts. Rien ne sort du téléphone.
 *
 * 5 décembre 2026 (assistant, la séance adaptée à ta forme) :
 *  - la nuit s'appuie aussi sur la méta-analyse craven2022 (77 études) : force environ 2,9 % plus basse après un
 *    manque de sommeil, nette après une nuit blanche, moins nette après une nuit de 6 h ou moins. Le seuil de 6 h
 *    reprend la définition de la nuit courte de cette étude ; proposer une séance plus légère reste un choix de coach ;
 *  - nouveau signal « baisse » : au moins 2 exercices de la séance du jour sont en dessous depuis 2 séances
 *    (enBaisseDeuxSeances de lib/v2/coach/coachPartout.ts). Une baisse qui dure est un premier signe de fatigue
 *    (meeusen2013) ; le seuil de 2 exercices est une règle de coach. Seul, il conseille la même charge sans record ;
 *  - `chiffres` : tes vrais chiffres du jour, pour le « Pourquoi ? » (lib/v2/coach/pourquoiCoach.ts).
 */
import type { ExoProgramme } from './types';
import { seancesDeLExo } from './progression';
import { enBaisseDeuxSeances } from '@/lib/v2/coach/coachPartout';

export type NiveauJour = 'normale' | 'allegee' | 'courte' | 'repos_actif';
export type RaisonJour = 'nuit' | 'forme' | 'recup' | 'club_hier' | 'club_fait' | 'club_ce_jour' | 'baisse';

export type AvisDuJour = {
  niveau: NiveauJour;
  raisons: RaisonJour[];
  /** « Séance allégée conseillée » ; vide si normale */
  titre: string;
  /** les raisons puis le conseil, en français (à passer à traduire phrase par phrase : voir phrases) */
  phrases: string[];
  /** ids de lib/v2/programmes/sources.ts */
  sources: string[];
  /** 5 décembre 2026 : tes chiffres du jour, pour le « Pourquoi ? » */
  chiffres?: { nuitMinutes?: number; scoreForme?: number; recup?: number; exosEnBaisse?: string[] };
};

export type ItemsForme = { sommeil: number; fatigue: number; courbatures: number; stress: number; motivation: number };
export type SeanceVue = { date: string; sport?: string | null; intensity?: number | null; session_type?: string | null; session_types?: string | null };

/** Moins de 6 heures de sommeil */
export const NUIT_COURTE_MIN = 360;
/** Récupération sur 100 sous ce seuil : le niveau « repos » de lib/v2/recuperation.ts */
export const RECUP_BASSE = 35;
/** Score de forme du matin sous ce seuil : le ton « bas » de lib/v2/mesures/formeMatin.ts */
export const FORME_BASSE = 40;
/** Intensité notée (1 à 10) à partir de laquelle une séance de combat compte comme grosse */
export const INTENSITE_FORTE = 8;
/** Exercices de la séance en baisse depuis 2 séances à partir desquels on parle de fatigue (règle de coach) */
export const EXOS_EN_BAISSE_MIN = 2;

type SeancesExo = Parameters<typeof seancesDeLExo>[0];

/** Les exercices de la séance du jour en dessous depuis 2 séances (sans le cardio ni les exercices tenus) */
export function exosEnBaisse(exos: readonly ExoProgramme[], trainings: SeancesExo): string[] {
  return exos.filter((e) => !e.minutes && !e.secondes && enBaisseDeuxSeances(seancesDeLExo(trainings, e.nom, 3))).map((e) => e.nom);
}

/** Les sports de combat de lib/sports.ts (catégories combat_striking et combat_grappling), sans les importer ici */
export const SPORTS_COMBAT = new Set([
  'jjb', 'bjj', 'grappling', 'mma', 'boxe', 'boxing', 'muay_thai', 'muaythai', 'kickboxing', 'k1', 'judo', 'lutte', 'wrestling',
  'karate', 'taekwondo', 'krav_maga', 'sambo', 'luta_livre', 'savate', 'boxe_francaise', 'aikido', 'kung_fu', 'sanda', 'mma_amateur', 'combat',
]);

const plier = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function estCombat(sport: string | null | undefined, combat: ReadonlySet<string> = SPORTS_COMBAT): boolean {
  return !!sport && combat.has(String(sport).toLowerCase());
}

/** Une grosse séance de combat : intensité 8 ou plus, ou du sparring, ou une compétition */
export function seanceDure(s: SeanceVue): boolean {
  if ((Number(s.intensity) || 0) >= INTENSITE_FORTE) return true;
  const types = [s.session_type ?? '', s.session_types ?? ''].map(plier).join(' ');
  return /sparring|competition|combat libre|randori|assaut/.test(types);
}

/** Score de forme du matin sur 100 (même calcul que lib/v2/mesures/formeMatin.ts, scoreForme) */
export function scoreFormeMatin(f: ItemsForme): number {
  const total = f.sommeil + f.fatigue + f.courbatures + f.stress + f.motivation;
  return Math.round(((35 - total) / 30) * 100);
}

/**
 * La séance charge lourdement les jambes : au moins 6 séries chargées à 12 répétitions ou moins, sur les jambes, les
 * fessiers, les ischios, ou un squat, un soulevé de terre, une fente, une presse (le Deadlift Roumain est rangé en DOS)
 */
export function jambesLourdes(exos: readonly Pick<ExoProgramme, 'nom' | 'muscle' | 'series' | 'repsMax' | 'poidsDuCorps' | 'secondes'>[]): boolean {
  const n = exos
    .filter((e) => !e.poidsDuCorps && !e.secondes && e.repsMax <= 12 && (/JAMBES|ISCHIOS|FESSIERS|CHAÎNE POST/.test(String(e.muscle).toUpperCase()) || /squat|deadlift|souleve|fente|lunge|presse|hip thrust|split/.test(plier(e.nom))))
    .reduce((t, e) => t + e.series, 0);
  return n >= 6;
}

const PHRASE: Record<RaisonJour, string> = {
  nuit: 'Ta nuit a été courte : la force baisse un peu après une mauvaise nuit.',
  forme: 'Ta forme du matin est basse.',
  recup: 'Ta récupération est basse aujourd’hui.',
  club_hier: 'Gros entraînement au club hier.',
  club_fait: 'Tu as déjà fait un gros entraînement aujourd’hui.',
  club_ce_jour: 'Club prévu aujourd’hui, et ta séance charge les jambes.',
  baisse: 'Plusieurs exercices de cette séance sont un peu en dessous depuis 2 séances.',
};

/** Le seul signal est une baisse : la même charge, sans chercher de record */
const CONSEIL_BAISSE = 'Garde tes charges, sans chercher de record aujourd’hui. Ou fais moitié moins de séries.';

const CONSEIL: Record<Exclude<NiveauJour, 'normale'>, { titre: string; texte: string }> = {
  allegee: { titre: 'Séance allégée conseillée', texte: 'Moitié moins de séries, même charge : tu gardes tes acquis sans creuser la fatigue.' },
  courte: { titre: 'Séance courte conseillée', texte: '20 minutes, les gros mouvements d’abord. Le reste attendra la prochaine fois.' },
  repos_actif: { titre: 'Repos actif conseillé', texte: '20 à 30 minutes de marche ou de mobilité aujourd’hui, et ta séance demain. Si tu te sens bien, la version allégée reste possible.' },
};

const SOURCES_RAISON: Record<RaisonJour, string[]> = {
  nuit: ['craven2022', 'knowles2018'],
  forme: ['saw2016', 'hooper1995'],
  recup: ['saw2016', 'hooper1995'],
  club_hier: ['schumann2022'],
  club_fait: ['schumann2022'],
  club_ce_jour: ['schumann2022'],
  baisse: ['meeusen2013'],
};

export function avisDuJour(o: {
  aujourdhui: string;
  /** la séance de musculation prévue (vide : rounds, cardio, repos : toujours normale) */
  exos: readonly ExoProgramme[];
  /** ta forme du matin d'aujourd'hui */
  formeMatin?: ItemsForme | null;
  /** ta nuit, en minutes (cette nuit ou hier soir) */
  nuitMinutes?: number | null;
  /** ta récupération sur 100, seulement si elle est fiable */
  recup?: number | null;
  /** tes séances enregistrées (combat compris) */
  seances: readonly SeanceVue[];
  /** un créneau de club prévu aujourd'hui, pas encore fait */
  clubPrevuAujourdhui?: boolean;
  combat?: ReadonlySet<string>;
  /** 5 décembre 2026 : les exercices du jour en baisse depuis 2 séances (exosEnBaisse) */
  exosEnBaisse?: readonly string[];
}): AvisDuJour {
  const normale: AvisDuJour = { niveau: 'normale', raisons: [], titre: '', phrases: [], sources: [] };
  if (!o.exos.length) return normale;
  const hier = veille(o.aujourdhui);
  const combat = o.seances.filter((s) => estCombat(s.sport, o.combat));
  const raisons: RaisonJour[] = [];
  if (typeof o.nuitMinutes === 'number' && o.nuitMinutes > 0 && o.nuitMinutes < NUIT_COURTE_MIN) raisons.push('nuit');
  if (o.formeMatin) {
    const f = o.formeMatin;
    if (scoreFormeMatin(f) < FORME_BASSE || f.fatigue >= 6 || f.courbatures >= 6 || f.sommeil >= 6) raisons.push('forme');
  }
  if (typeof o.recup === 'number' && o.recup < RECUP_BASSE) raisons.push('recup');
  if (combat.some((s) => s.date.slice(0, 10) === hier && seanceDure(s))) raisons.push('club_hier');
  const dejaFait = combat.some((s) => s.date.slice(0, 10) === o.aujourdhui && seanceDure(s));
  if (dejaFait) raisons.push('club_fait');
  else if (o.clubPrevuAujourdhui && jambesLourdes(o.exos)) raisons.push('club_ce_jour');
  const baisse = (o.exosEnBaisse ?? []).filter((n) => o.exos.some((e) => e.nom === n));
  if (baisse.length >= EXOS_EN_BAISSE_MIN) raisons.push('baisse');
  if (!raisons.length) return normale;
  const niveau: NiveauJour = raisons.length >= 3 ? 'repos_actif' : raisons.length === 2 || dejaFait ? 'courte' : 'allegee';
  const c = CONSEIL[niveau];
  const chiffres: NonNullable<AvisDuJour['chiffres']> = {};
  if (raisons.includes('nuit')) chiffres.nuitMinutes = o.nuitMinutes as number;
  if (raisons.includes('forme') && o.formeMatin) chiffres.scoreForme = scoreFormeMatin(o.formeMatin);
  if (raisons.includes('recup')) chiffres.recup = o.recup as number;
  if (raisons.includes('baisse')) chiffres.exosEnBaisse = baisse;
  return {
    niveau,
    raisons,
    titre: c.titre,
    chiffres,
    phrases: [...raisons.map((r) => PHRASE[r]), niveau === 'allegee' && raisons.length === 1 && raisons[0] === 'baisse' ? CONSEIL_BAISSE : c.texte],
    sources: Array.from(new Set([...raisons.flatMap((r) => SOURCES_RAISON[r]), ...(niveau === 'allegee' || niveau === 'repos_actif' ? ['bell2023'] : ['iversen2021'])])),
  };
}

function veille(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const x = new Date(y, (m || 1) - 1, (d || 1) - 1, 12);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}
