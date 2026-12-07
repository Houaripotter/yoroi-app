/**
 * Anneaux jour par jour (19 octobre 2026), a la facon d'Apple Forme. Houari : une rangee de 7 petits anneaux
 * (lundi a dimanche) dans la carte « Aujourd'hui », toucher un jour montre ses donnees, toucher le gros anneau
 * ouvre l'historique (app/sante/anneaux.tsx).
 *
 * Memes regles que l'anneau du jour (lib/v2/accueil/enPlus.ts, santeDuJour et activiteAvecSeances) :
 *   pas et calories actives : Apple Sante ou Health Connect ;
 *   minutes d'exercice : la plus grande valeur entre Sante et tes seances notees dans YOROI ce jour-la
 *   (sur Android, les minutes de Health Connect viennent seulement de ses seances, lib/healthConnect.android.ts) ;
 *   objectifs : ceux de l'app (repere 8 000 pas, tes objectifs Exercice et Calories de l'ecran Sante).
 * Rien d'invente : un jour sans donnee vaut null (« Pas de donnée »), jamais 0.
 * Dates : toujours le jour LOCAL (AAAA-MM-JJ), calculs a midi pour ne jamais glisser au changement d'heure.
 *
 * Cache : l'historique lu dans Sante est garde 10 minutes en memoire (un toucher ne relit jamais Sante) ;
 * les series deja lues par l'accueil y sont retenues et priment (elles portent la valeur des anneaux du jour).
 * Aucun import React Native ici : tout se teste avec jest.
 */
import type { Training } from '@/lib/database';
import { activiteAvecSeances, objectifMesure, santeDuJour } from '@/lib/v2/accueil/enPlus';
import type { MesureSanteJour, ObjectifsSante } from '@/lib/v2/accueil/enPlus';
import { LOCALE, traduire } from '@/lib/i18n/tr';
import { debutSemaineIso, type PremierJour } from '@/lib/v2/semaine/premierJour';

export type Point = { date: string; value: number };
export type SeriesJour = Partial<Record<string, Point[] | null | undefined>>;

/** Les trois anneaux, de l'exterieur vers l'interieur (meme ordre que ORDRE_ACTIVITE) */
export const CLES_ANNEAUX = ['pas', 'exercice', 'energie-active'] as const;
export type CleAnneau = (typeof CLES_ANNEAUX)[number];

/**
 * 24 octobre 2026 (Houari, iPhone en portugais : « L M M J V S D » restait en francais) : la lettre de chaque jour
 * vient de la langue de l'app (Intl, jour « narrow »), du lundi au dimanche. Si Intl manque ou rend autre chose
 * qu'une lettre, la table ci-dessous (memes lettres que le calendrier de chaque langue) prend le relais.
 */
const LETTRES_SECOURS: Record<string, string[]> = {
  fr: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
  en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  de: ['M', 'D', 'M', 'D', 'F', 'S', 'S'],
  nl: ['M', 'D', 'W', 'D', 'V', 'Z', 'Z'],
  es: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
  pt: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'],
  it: ['L', 'M', 'M', 'G', 'V', 'S', 'D'],
  tr: ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'],
  ja: ['月', '火', '水', '木', '金', '土', '日'],
  ko: ['월', '화', '수', '목', '금', '토', '일'],
  zh: ['一', '二', '三', '四', '五', '六', '日'],
  th: ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'],
  id: ['S', 'S', 'R', 'K', 'J', 'S', 'M'],
  sv: ['M', 'T', 'O', 'T', 'F', 'L', 'S'],
  da: ['M', 'T', 'O', 'T', 'F', 'L', 'S'],
  nb: ['M', 'T', 'O', 'T', 'F', 'L', 'S'],
  fi: ['M', 'T', 'K', 'T', 'P', 'L', 'S'],
  vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
  ms: ['I', 'S', 'R', 'K', 'J', 'S', 'A'],
  hi: ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'],
  el: ['Δ', 'Τ', 'Τ', 'Π', 'Π', 'Σ', 'Κ'],
  hu: ['H', 'K', 'Sz', 'Cs', 'P', 'Sz', 'V'],
  pl: ['P', 'W', 'Ś', 'C', 'P', 'S', 'N'],
  ru: ['П', 'В', 'С', 'Ч', 'П', 'С', 'В'],
  uk: ['П', 'В', 'С', 'Ч', 'П', 'С', 'Н'],
  ro: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
  cs: ['P', 'Ú', 'S', 'Č', 'P', 'S', 'N'],
  ar: ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح'],
};

/** Les 7 lettres des jours (lundi a dimanche) dans la langue d'une locale (« pt-BR » donne S T Q Q S S D) */
export function lettresJours(locale: string = LOCALE): string[] {
  const secours = LETTRES_SECOURS[(locale || 'fr').slice(0, 2).toLowerCase()] ?? LETTRES_SECOURS.fr;
  try {
    const f = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
    // le 19 octobre 2026 est un lundi ; a midi pour ne jamais glisser au changement d'heure
    const l = Array.from({ length: 7 }, (_, i) => f.format(new Date(2026, 9, 19 + i, 12)).trim());
    if (l.every((x) => x.length > 0 && x.length <= 2)) return l.map((x) => x.toLocaleUpperCase(locale));
  } catch {
    // Intl absent : la table
  }
  return secours;
}

/** Lettres des jours, lundi en premier, dans la langue de l'app */
export const LETTRES_JOURS = lettresJours(LOCALE);

/** Numero du jour du mois d'une date AAAA-MM-JJ (« 2026-10-19 » donne « 19 ») */
export function numeroJour(iso: string): string {
  return String(Number(iso.slice(8, 10)));
}
const NOMS_JOURS = [traduire('dimanche'), traduire('lundi'), traduire('mardi'), traduire('mercredi'), traduire('jeudi'), traduire('vendredi'), traduire('samedi')];
const MOIS = [traduire('janvier'), traduire('février'), traduire('mars'), traduire('avril'), traduire('mai'), traduire('juin'), traduire('juillet'), traduire('août'), traduire('septembre'), traduire('octobre'), traduire('novembre'), traduire('décembre')];
// 24 octobre 2026 : tous les mois passent par traduire (« oct. » restait en francais en portugais)
const MOIS_COURT = [traduire('janv.'), traduire('févr.'), traduire('mars'), traduire('avr.'), traduire('mai'), traduire('juin'), traduire('juil.'), traduire('août'), traduire('sept.'), traduire('oct.'), traduire('nov.'), traduire('déc.')];

const p2 = (n: number) => String(n).padStart(2, '0');
const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Jour local AAAA-MM-JJ d'un instant (jamais toISOString, qui donne le jour UTC) */
export function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

/** Le jour a midi (heure locale) : ajouter des jours ne glisse jamais au changement d'heure */
function midi(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}T12:00:00`);
}

export function ajouterJours(iso: string, n: number): string {
  const d = midi(iso);
  d.setDate(d.getDate() + n);
  return isoLocal(d);
}

/** Le lundi de la semaine d'un jour (semaine du lundi au dimanche) */
export function lundiDe(iso: string): string {
  const d = midi(iso);
  return ajouterJours(iso, -((d.getDay() + 6) % 7));
}

/** Les 7 jours de la semaine d'un jour, du lundi au dimanche */
export function semaineDe(iso: string): string[] {
  const l = lundiDe(iso);
  return Array.from({ length: 7 }, (_, i) => ajouterJours(l, i));
}

/** Nombre de jours de a vers b (b - a), en jours entiers */
export function ecartJours(a: string, b: string): number {
  return Math.round((midi(b).getTime() - midi(a).getTime()) / 86400000);
}

/* ============ Libelles ============ */

/** « Aujourd’hui », « Hier », sinon « Mercredi 15 oct. » */
export function titreJour(iso: string, aujourdhui: string): string {
  if (iso === aujourdhui) return traduire('Aujourd’hui');
  if (iso === ajouterJours(aujourdhui, -1)) return traduire('Hier');
  const d = midi(iso);
  return `${maj(NOMS_JOURS[d.getDay()])} ${d.getDate()} ${MOIS_COURT[d.getMonth()]}`;
}

/** « Mercredi 15 octobre » (l'annee seulement si ce n'est pas celle d'aujourd'hui) */
export function jourLong(iso: string, aujourdhui?: string): string {
  const d = midi(iso);
  const annee = aujourdhui && aujourdhui.slice(0, 4) !== iso.slice(0, 4) ? ` ${d.getFullYear()}` : '';
  return `${maj(NOMS_JOURS[d.getDay()])} ${d.getDate()} ${MOIS[d.getMonth()]}${annee}`;
}

/** Le nom du jour seul, pour l'accessibilite : « lundi 13 octobre » */
export function jourA11y(iso: string): string {
  const d = midi(iso);
  return `${NOMS_JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
}

/** « 15 sept. au 19 oct. » */
export function libellePeriode(debut: string, fin: string): string {
  const a = midi(debut);
  const b = midi(fin);
  const annee = a.getFullYear() !== b.getFullYear() ? ` ${a.getFullYear()}` : '';
  return traduire("{0} {1}{2} au {3} {4}", a.getDate(), MOIS_COURT[a.getMonth()], annee, b.getDate(), MOIS_COURT[b.getMonth()]);
}

/* ============ Les donnees d'un jour ============ */

/**
 * Les mesures de Sante d'un jour donne, avec tes seances YOROI pour l'exercice. Pour aujourd'hui, exactement la
 * tuile du jour (une mesure de la nuit peut venir d'hier, signalee). Pour un autre jour : seulement les mesures
 * datees de ce jour-la.
 */
export function mesuresDuJour(series: SeriesJour | null | undefined, trainings: Training[] | null | undefined, iso: string, aujourdhui: string): MesureSanteJour[] {
  const base = santeDuJour(series, iso).filter((m) => iso === aujourdhui || !m.hier);
  return activiteAvecSeances(base, trainings, iso);
}

export type AnneauxJour = {
  date: string;
  /** null : pas de donnee ce jour-la (jamais un 0 invente) */
  pas: number | null;
  exercice: number | null;
  kcal: number | null;
  /** jour a venir (dans la semaine en cours) */
  futur: boolean;
};

export function anneauxDesMesures(mesures: MesureSanteJour[], iso: string, aujourdhui: string): AnneauxJour {
  const v = (cle: string) => {
    const m = mesures.find((x) => x.cle === cle);
    return m && Number.isFinite(m.valeur) && m.valeur > 0 ? m.valeur : null;
  };
  return { date: iso, pas: v('pas'), exercice: v('exercice'), kcal: v('energie-active'), futur: iso > aujourdhui };
}

export function anneauxDuJour(series: SeriesJour | null | undefined, trainings: Training[] | null | undefined, iso: string, aujourdhui: string): AnneauxJour {
  if (iso > aujourdhui) return { date: iso, pas: null, exercice: null, kcal: null, futur: true };
  return anneauxDesMesures(mesuresDuJour(series, trainings, iso, aujourdhui), iso, aujourdhui);
}

export function aUneDonnee(a: AnneauxJour | null | undefined): boolean {
  return !!a && (a.pas !== null || a.exercice !== null || a.kcal !== null);
}

/**
 * Les 7 jours de la semaine d'un jour ; aujourdhuiMesures remplace le calcul pour aujourd'hui.
 * premier (7 decembre 2026, relecture) : la semaine commence au premier jour choisi dans Reglages (lundi par defaut),
 * comme le compteur de seances (trainingsThisWeek) : anneaux, lettres et compteur restent alignes.
 */
export function semaineAnneaux(series: SeriesJour | null | undefined, trainings: Training[] | null | undefined, aujourdhui: string, aujourdhuiMesures?: MesureSanteJour[] | null, premier: PremierJour = 'lundi'): AnneauxJour[] {
  const debut = debutSemaineIso(aujourdhui, premier);
  return Array.from({ length: 7 }, (_, i) => ajouterJours(debut, i)).map((iso) => (iso === aujourdhui && aujourdhuiMesures ? anneauxDesMesures(aujourdhuiMesures, iso, aujourdhui) : anneauxDuJour(series, trainings, iso, aujourdhui)));
}

/* ============ Semaines de la rangee de l'accueil ============ */

/** Semaines que la rangee de l'accueil laisse parcourir (la semaine en cours comprise) */
export const SEMAINES_ACCUEIL = 12;

/** Jours d'historique a lire pour ces semaines (du lundi le plus ancien a aujourd'hui) */
export function joursPourSemaines(n: number = SEMAINES_ACCUEIL): number {
  return Math.min(365, Math.max(1, n) * 7);
}

/**
 * Les lundis des semaines a parcourir, de la semaine en cours (index 0) vers le passe. Jamais de semaine future :
 * la premiere est toujours celle d'aujourd'hui.
 */
export function lundisSemaines(aujourdhui: string, n: number = SEMAINES_ACCUEIL): string[] {
  const l = lundiDe(aujourdhui);
  return Array.from({ length: Math.max(1, n) }, (_, i) => ajouterJours(l, -7 * i));
}

/** L'index de semaine borne : 0 (semaine en cours) au plus ancien, jamais en negatif (le futur) */
export function borneSemaine(i: number, n: number = SEMAINES_ACCUEIL): number {
  if (!Number.isFinite(i)) return 0;
  return Math.max(0, Math.min(Math.max(1, n) - 1, Math.round(i)));
}

/** Les 7 jours d'une semaine passee ou en cours (lundi donne) ; les jours apres aujourd'hui restent « a venir » */
export function semaineAnneauxDu(lundi: string, series: SeriesJour | null | undefined, trainings: Training[] | null | undefined, aujourdhui: string): AnneauxJour[] {
  return semaineDe(lundi).map((iso) => anneauxDuJour(series, trainings, iso, aujourdhui));
}

/** Le repere d'une semaine : « 12 au 18 oct. » */
export function libelleSemaine(lundi: string): string {
  const fin = ajouterJours(lundi, 6);
  const a = midi(lundi);
  const b = midi(fin);
  if (a.getMonth() === b.getMonth()) return traduire("{0} au {1} {2}", a.getDate(), b.getDate(), MOIS_COURT[b.getMonth()]);
  return libellePeriode(lundi, fin);
}

/** Les cibles des trois anneaux : objectifs de l'app (repere 8 000 pas, 30 min, 500 kcal par defaut) */
export function ciblesAnneaux(o: ObjectifsSante | null | undefined): { pas: number | null; exercice: number | null; kcal: number | null } {
  return {
    pas: objectifMesure('pas', o)?.cible ?? null,
    exercice: objectifMesure('exercice', o)?.cible ?? null,
    kcal: objectifMesure('energie-active', o)?.cible ?? null,
  };
}

/** La part de chaque anneau (pas, exercice, calories), de 0 a 2 tours ; 0 sans donnee ou sans objectif */
export function partsAnneaux(a: AnneauxJour | null | undefined, o: ObjectifsSante | null | undefined): [number, number, number] {
  const c = ciblesAnneaux(o);
  const p = (v: number | null | undefined, cible: number | null) => (a && v !== null && v !== undefined && cible && cible > 0 ? Math.max(0, Math.min(2, v / cible)) : 0);
  return [p(a?.pas, c.pas), p(a?.exercice, c.exercice), p(a?.kcal, c.kcal)];
}

/** Valeur exacte d'une serie pour un jour (null si rien ce jour-la) */
export function valeurDuJour(serie: Point[] | null | undefined, iso: string): number | null {
  const x = (serie ?? []).find((p) => p && (p.date ?? '').slice(0, 10) === iso && Number.isFinite(p.value) && p.value > 0);
  return x ? x.value : null;
}

/** La nuit notee pour un jour (datee du matin du reveil), null sinon */
export function nuitDuJour<T extends { date: string; duration: number }>(nuits: T[] | null | undefined, iso: string): T | null {
  return (nuits ?? []).find((n) => (n?.date ?? '').slice(0, 10) === iso && Number.isFinite(n.duration) && n.duration > 0) ?? null;
}

/** L'eau d'un jour passe, depuis l'historique de l'eau ; null si rien n'est note */
export function eauDuJour(historique: { date: string; amount: number; goal?: number }[] | null | undefined, iso: string): { amount: number; goal: number | null } | null {
  const x = (historique ?? []).find((h) => {
    const d = String(h?.date ?? '');
    // ancien format possible : Date.toDateString() ; on compare alors le jour local
    const jour = /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : Number.isFinite(new Date(d).getTime()) ? isoLocal(new Date(d)) : '';
    return jour === iso;
  });
  if (!x || !(Number(x.amount) > 0)) return null;
  const a = Number(x.amount);
  // litres ou millilitres selon les versions
  const amount = a >= 20 ? a / 1000 : a;
  const g = Number(x.goal);
  return { amount, goal: Number.isFinite(g) && g > 0 ? (g >= 20 ? g / 1000 : g) : null };
}

/* ============ Calendrier de l'historique ============ */

export type PageCalendrier = { debut: string; fin: string; jours: string[] };

/**
 * Pages de l'historique, de la plus recente (0) a la plus ancienne : chaque page fait 5 semaines entieres
 * (lundi a dimanche), la premiere finit le dimanche de la semaine en cours (les jours a venir y sont grises).
 */
export function pagesCalendrier(aujourdhui: string, nombre: number, semaines = 5): PageCalendrier[] {
  const dernierLundi = lundiDe(aujourdhui);
  const out: PageCalendrier[] = [];
  for (let p = 0; p < nombre; p++) {
    const debut = ajouterJours(dernierLundi, -7 * (semaines * (p + 1) - 1));
    const jours = Array.from({ length: semaines * 7 }, (_, i) => ajouterJours(debut, i));
    out.push({ debut, fin: jours[jours.length - 1], jours });
  }
  return out;
}

/** La page qui contient un jour (0 = la plus recente) */
export function pageDuJour(aujourdhui: string, iso: string, semaines = 5): number {
  const semainesAvant = Math.floor(ecartJours(lundiDe(iso), lundiDe(aujourdhui)) / 7);
  return Math.max(0, Math.floor(semainesAvant / semaines));
}

/** Combien de jours d'historique lire pour afficher n pages (et la suivante, prete pour le balayage) */
export function joursPourPages(n: number, semaines = 5): number {
  return Math.min(365, (n + 1) * semaines * 7);
}

/* ============ Cache des lectures ============ */

export const DUREE_CACHE_MS = 10 * 60 * 1000;

type Entree = { t: number; jours: number; series: SeriesJour };
const cache = new Map<string, Entree>();
const enCours = new Map<string, { jours: number; p: Promise<SeriesJour> }>();
let seriesAccueil: SeriesJour | null = null;

/** Les series que l'accueil vient de lire (30 jours, valeur des anneaux du jour comprise) : rien a relire */
export function retenirSeriesAccueil(series: SeriesJour | null | undefined): void {
  if (series) seriesAccueil = series;
}

export function seriesDeLAccueil(): SeriesJour | null {
  return seriesAccueil;
}

/** Vide le cache (tirer pour actualiser, tests) */
export function viderCacheAnneaux(toutEffacer = false): void {
  cache.clear();
  enCours.clear();
  if (toutEffacer) seriesAccueil = null;
}

/**
 * Fusion jour par jour des trois series des anneaux : la plus recente prime (l'accueil, aligne sur le resume
 * d'activite de la montre), l'historique comble les autres jours. Les autres mesures viennent de la plus recente.
 */
export function fusionnerSeries(historique: SeriesJour | null | undefined, recente: SeriesJour | null | undefined): SeriesJour {
  const out: SeriesJour = { ...(historique ?? {}), ...(recente ?? {}) };
  for (const cle of CLES_ANNEAUX) {
    const map = new Map<string, Point>();
    (historique?.[cle] ?? []).forEach((p) => p && map.set(p.date, p));
    (recente?.[cle] ?? []).forEach((p) => p && map.set(p.date, p));
    out[cle] = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }
  return out;
}

/**
 * L'historique des trois anneaux sur n jours, lu une seule fois : une lecture deja faite (meme source, au moins
 * autant de jours, moins de 10 minutes) est rendue telle quelle ; deux demandes simultanees partagent la meme lecture.
 * lire(cle, jours) : la lecture reelle (lib/v2/sante/data.ts, loadSeries), injectee pour les tests.
 */
export async function lireAnneauxCache(opts: { jours: number; source: string; lire: (cle: CleAnneau, jours: number) => Promise<Point[]>; maintenant?: number }): Promise<SeriesJour> {
  const jours = Math.max(1, Math.min(365, Math.round(opts.jours)));
  const t = opts.maintenant ?? Date.now();
  const e = cache.get(opts.source);
  if (e && e.jours >= jours && t - e.t < DUREE_CACHE_MS) return e.series;
  const deja = enCours.get(opts.source);
  if (deja && deja.jours >= jours) return deja.p;
  const p = (async () => {
    const lus = await Promise.all(CLES_ANNEAUX.map((cle) => opts.lire(cle, jours).catch(() => [] as Point[])));
    const series: SeriesJour = {};
    CLES_ANNEAUX.forEach((cle, i) => {
      series[cle] = (lus[i] ?? []).filter((x) => x && x.date && Number.isFinite(x.value) && x.value > 0);
    });
    cache.set(opts.source, { t, jours, series });
    return series;
  })();
  enCours.set(opts.source, { jours, p });
  try {
    return await p;
  } finally {
    if (enCours.get(opts.source)?.p === p) enCours.delete(opts.source);
  }
}
