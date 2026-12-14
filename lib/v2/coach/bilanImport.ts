/**
 * Le bilan juste après un import (5 décembre 2026, demande de Houari) : dès que l'utilisateur a importé son export Hevy
 * (ou un autre carnet), YOROI lui fait TOUT DE SUITE un bilan de son entraînement, comme un coach qui lui parle :
 *  - un haut qui fait plaisir : quelques chiffres forts (séances, semaines, séances par semaine, kilos soulevés) ;
 *  - « Ce qui marche » : progrès, régularité, muscles dans la bonne zone ;
 *  - « À corriger » : 3 points au plus, triés par priorité. Chacun dit le constat, CE QU'IL FAUT FAIRE et COMMENT,
 *    une astuce, une mini leçon (« Pourquoi ») et ses sources ;
 *  - « Tes prochaines séances » : la charge conseillée sur 3 à 5 exercices clés (double progression).
 *
 * Tout est relié à l'objectif du profil (onboarding et « Complète ton profil », lib/v2/espace.ts) : quelqu'un qui veut
 * perdre du poids reçoit les conseils de perte, pas ceux de prise de masse. L'expérience change le ton de l'intro,
 * le temps par séance et les jours prévus deviennent des constats quand ils ne collent pas à ce qui est fait.
 *
 * Science : seulement des sources déjà vérifiées, celles de lib/v2/programmes/sources.ts (SOURCES) et de
 * lib/v2/coach/analyseHistorique.ts (SOURCES_ANALYSE). Aucun chiffre inventé : chaque seuil vient d'une de ces sources.
 * Les règles pratiques (séance la plus sautée, jours prévus, temps, exemples d'exercices) sont des constats ou des
 * astuces sans source affichée.
 *
 * Textes : chaque phrase est écrite en français dans traduire() (ou traduirePluriel), avec {0} pour les valeurs. Les
 * mots à mettre en couleur sont entourés de ** dans la phrase (lus par components/yoroi/v2/ui/TexteColore.tsx).
 * Pas de tiret dans les phrases (Houari).
 *
 * Code pur : aucune lecture de base, aucun stockage. Testé dans __tests__/unit/bilanImport.test.ts, sur des séances
 * fabriquées et sur un vrai export Hevy.
 */
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { analyserExercices, epley, joursEntre, plier, regularite, seriesTravail, volumeParMuscle, SOURCES_ANALYSE, VOLUME_MAX, VOLUME_MIN } from '@/lib/v2/coach/analyseHistorique';
import type { ExoAnalyse, MusclesDe, SeanceLue, VolumeMuscle } from '@/lib/v2/coach/analyseHistorique';
import { pasDeCharge } from '@/lib/v2/programmes/progression';
import { chargeSuivanteMateriel, texteCharge } from '@/lib/v2/coach/coachPartout';
import type { UnitePoids } from '@/lib/v2/unitePoids';
import { tonnageParts } from '@/lib/v2/trainingWeek';
import { nomCourtSource, sourceParId } from '@/lib/v2/programmes/sources';
import { DECIMAL, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { sansMarquage as sansMarques } from '@/lib/v2/texte/segmentsColores';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { aTraduire } from '@/lib/i18n/marqueur';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

/** L'objectif retenu pour le bilan, tiré du profil */
export type ObjectifBilan = 'perte' | 'muscle' | 'force' | 'recompo' | 'combat' | 'maintien' | 'forme';

/** Ce que le profil sait (espace : objectifs, objectifsCoach, experience, tempsSeance, joursSemaine ; poids : dernière pesée) */
export type ProfilBilan = {
  objectifs?: readonly string[] | null;
  objectifsCoach?: readonly string[] | null;
  experience?: string | null;
  tempsSeance?: number | null;
  joursSemaine?: readonly number[] | null;
  poidsKg?: number | null;
};

/** Une ligne de texte avec ses mots en couleur marqués par ** **, son sticker, ses sources éventuelles */
export type LigneBilan = { sticker: NomSticker; texte: string; sources?: string[] };

export type CorrectionBilan = {
  id: string;
  sticker: NomSticker;
  /** le constat */
  constat: string;
  /** ce qu'il faut faire, et comment */
  aFaire: string;
  /** l'astuce concrète */
  astuce?: string;
  /** la mini leçon (« Pourquoi : ... ») */
  lecon?: string;
  /** ids de SOURCES (programmes) ou de SOURCES_ANALYSE */
  sources: string[];
};

export type ExoProchain = { nom: string; texte: string; raison: string };

export type TuileBilan = { valeur: string; libelle: string; sticker: NomSticker };

export type BilanApresImport = {
  version: 1;
  /** date du calcul, AAAA-MM-JJ */
  creeLe: string;
  objectif: ObjectifBilan;
  /** vrai quand il n'y a pas assez de musculation pour un bilan */
  vide: boolean;
  titre: string;
  intro: string[];
  tuiles: TuileBilan[];
  marche: LigneBilan[];
  corriger: CorrectionBilan[];
  prochainesIntro: LigneBilan | null;
  prochaines: ExoProchain[];
};

// ─────────────────────────────────────────────────────────────────────────────
// Outils
// ─────────────────────────────────────────────────────────────────────────────

/** 47.5 → « 47,5 » (séparateur décimal de la langue) */
export function fmt(v: number, decimales = 1): string {
  const r = Math.round(v * 10 ** decimales) / 10 ** decimales;
  return String(r).replace('.', DECIMAL);
}
const series = (v: number) => traduirePluriel(v, v >= 2, '{0} série', '{0} séries', fmt(v));

const JOUR_MS = 86400000;
const plusJours = (iso: string, n: number) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + n * JOUR_MS).toISOString().slice(0, 10);

type ExoBrut = { name: string; muscle_group?: string; setsData?: { weight?: number; reps?: number; type?: string }[]; sets?: number; reps?: number; weight?: number };
function exercicesDe(t: SeanceLue): ExoBrut[] {
  let l: unknown = t.exercises as unknown;
  if (typeof l === 'string') {
    try {
      l = JSON.parse(l);
    } catch {
      l = [];
    }
  }
  return Array.isArray(l) ? (l as ExoBrut[]).filter((e) => !!e && typeof e.name === 'string') : [];
}
const seanceDeMuscu = (t: SeanceLue) => typeof t?.date === 'string' && t.date.length >= 10 && exercicesDe(t).some((e) => seriesTravail(e).length > 0);

/** Le nom traduit d'un muscle (ids de lib/v2/seances/muscles.ts) */
export function nomMuscle(id: string): string {
  switch (id) {
    case 'pectoraux': return traduire('Pectoraux');
    case 'dorsaux': return traduire('Dos');
    case 'deltoide_ant': return traduire('Épaules');
    case 'deltoide_post': return traduire('Arrière d’épaules');
    case 'triceps': return traduire('Triceps');
    case 'biceps': return traduire('Biceps');
    case 'quadriceps': return traduire('Quadriceps');
    case 'ischio_jambiers': return traduire('Ischios');
    case 'fessiers': return traduire('Fessiers');
    case 'mollets': return traduire('Mollets');
    default: return id;
  }
}

/** Un exercice simple pour ajouter des séries à un muscle (exemple pratique, pas une étude) */
function exoPour(id: string): string {
  switch (id) {
    case 'pectoraux': return traduire('un développé couché');
    case 'dorsaux': return traduire('un tirage horizontal');
    case 'deltoide_ant': return traduire('un développé militaire');
    case 'deltoide_post': return traduire('un oiseau');
    case 'triceps': return traduire('une extension triceps');
    case 'biceps': return traduire('un curl');
    case 'quadriceps': return traduire('une presse à cuisses');
    case 'ischio_jambiers': return traduire('un leg curl');
    case 'fessiers': return traduire('un hip thrust');
    case 'mollets': return traduire('des mollets debout');
    default: return '';
  }
}

/**
 * Les gros mouvements (plusieurs articulations), reconnus à leur nom : ce sont eux qu'on charge lourd pour la force, et
 * eux qui passent en premier dans « Tes prochaines séances ». Règle pratique de lecture des noms, pas une étude.
 */
const POLY = /squat|souleve|deadlift|developpe|bench|press|presse|tirage|rowing|\brow\b|traction|pull ?up|chin ?up|dips|hip thrust|fente|lunge|hack|militaire|overhead/;
export const estPolyArticulaire = (nom: string): boolean => POLY.test(plier(nom)) && !/triceps|biceps|curl|extension|elevation|oiseau|pec deck|butterfly|ecarte|mollet/.test(plier(nom));

/** Muscles regardés pour le volume (les mêmes que l'analyse) */
const MUSCLES = ['pectoraux', 'dorsaux', 'deltoide_ant', 'deltoide_post', 'triceps', 'biceps', 'quadriceps', 'ischio_jambiers', 'fessiers', 'mollets'];

/** « A », « A et B », « A, B et C », chaque nom en couleur */
function liste(noms: string[]): string {
  const m = noms.map((n) => `**${n}**`);
  if (m.length <= 1) return m.join('');
  return traduire('{0} et {1}', m.slice(0, -1).join(', '), m[m.length - 1]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Objectif
// ─────────────────────────────────────────────────────────────────────────────

/**
 * L'objectif du profil. Perdre et prendre ensemble : recomposition. La perte passe avant la force (le poids change le
 * conseil de nutrition), la force (objectifsCoach) avant le muscle seul.
 */
export function objectifDuProfil(p: ProfilBilan | null | undefined): ObjectifBilan {
  const o = new Set((p?.objectifs ?? []).filter((x) => typeof x === 'string'));
  const force = (p?.objectifsCoach ?? []).includes('force');
  if (o.has('lose') && o.has('gain')) return 'recompo';
  if (o.has('lose')) return 'perte';
  if (force) return 'force';
  if (o.has('gain')) return 'muscle';
  if (o.has('combat')) return 'combat';
  if (o.has('maintain')) return 'maintien';
  return 'forme';
}

export function nomObjectif(o: ObjectifBilan): string {
  switch (o) {
    case 'perte': return traduire('perdre du gras');
    case 'muscle': return traduire('prendre du muscle');
    case 'force': return traduire('gagner en force');
    case 'recompo': return traduire('perdre du gras et prendre du muscle');
    case 'combat': return traduire('performer en combat');
    case 'maintien': return traduire('garder la forme');
    default: return traduire('progresser');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sources : un seul accès aux deux listes vérifiées
// ─────────────────────────────────────────────────────────────────────────────

export type SourceBilan = { id: string; nom: string; revue: string; resume: string; lien: string };

export function sourceBilan(id: string): SourceBilan | null {
  const s = sourceParId(id);
  // « Plotkin D et al. » : le nom seul
  if (s) return { id, nom: nomCourtSource(s).replace(/\s+[A-Z]{1,3}\s+et al\.?/, ''), revue: s.revue, resume: s.apport, lien: s.lien };
  const a = SOURCES_ANALYSE.find((x) => x.id === id);
  if (!a) return null;
  const annee = a.ref.match(/\b(\d{4});/)?.[1] ?? '';
  return { id, nom: `${a.ref.split(' ')[0]} ${annee}`.trim(), revue: a.ref, resume: a.ceQuElleDit, lien: a.lien };
}

// ─────────────────────────────────────────────────────────────────────────────
// Calculs
// ─────────────────────────────────────────────────────────────────────────────

type Passage = { date: string; kg: number; reps: number };

/** Pour chaque exercice : la charge la plus lourde de chaque séance, dans l'ordre des dates */
function chargesParExo(seances: readonly SeanceLue[]): Map<string, { nom: string; passages: Passage[] }> {
  const map = new Map<string, { nom: string; passages: Passage[] }>();
  const tri = [...seances].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const t of tri) {
    for (const e of exercicesDe(t)) {
      const s = seriesTravail(e);
      if (!s.length) continue;
      const k = plier(e.name);
      const w = s.reduce((m, x) => Math.max(m, x.kg), 0);
      const r = s.filter((x) => x.kg === w).reduce((m, x) => Math.max(m, x.reps), 0);
      const v = map.get(k) ?? { nom: e.name.trim(), passages: [] };
      v.passages.push({ date: t.date.slice(0, 10), kg: w, reps: r });
      map.set(k, v);
    }
  }
  return map;
}

/** Les répétitions des séries chargées des 8 dernières semaines, triées */
function repsRecentes(seances: readonly SeanceLue[], ref: string): number[] {
  const out: number[] = [];
  for (const t of seances) {
    const j = joursEntre(t.date.slice(0, 10), ref);
    if (j < 0 || j > 56) continue;
    for (const e of exercicesDe(t)) for (const s of seriesTravail(e)) if (s.kg > 0) out.push(s.reps);
  }
  return out.sort((a, b) => a - b);
}
const quantile = (l: number[], q: number) => (l.length ? l[Math.min(l.length - 1, Math.max(0, Math.round((l.length - 1) * q)))] : 0);

/** Charge pour n répétitions à partir d'une série (Epley inversé), arrondie au pas, au moins la charge connue plus un pas */
export function chargePour(n: number, w: number, reps: number, pas: number): number {
  const m1 = epley(w, Math.min(reps, 12)) || w;
  return Math.max(w + pas, Math.round(m1 / (1 + n / 30) / pas) * pas);
}

// ─────────────────────────────────────────────────────────────────────────────
// Le bilan
// ─────────────────────────────────────────────────────────────────────────────

export type OptionsBilan = {
  /** AAAA-MM-JJ */
  aujourdhui: string;
  /** muscles de chaque exercice : dans l'app, adapterMusclesExercice(musclesExercice) */
  musclesDe?: MusclesDe;
  /** le nom affiché d'un exercice (dans l'app : nom traduit de la bibliothèque) ; les tirets sont toujours retirés */
  nomExo?: (nom: string) => string;
  /** 5 décembre 2026 : l'unité choisie dans les réglages (les charges du bilan s'écrivent en kg ou en lb) */
  unite?: UnitePoids;
  /** le pas de pile réglé pour un exercice, comme dans la séance : la charge conseillée est la même partout */
  pasPile?: (nom: string) => number | null;
};

/** rang : plus petit, plus important */
type Candidat = CorrectionBilan & { rang: number };

export function calculerBilanImport(toutes: readonly SeanceLue[], profil: ProfilBilan | null | undefined, o: OptionsBilan): BilanApresImport {
  // 5 décembre 2026 : charges écrites dans l'unité de l'utilisateur, et charge suivante calculée comme le coach de la
  // séance (même matériel, même pas de pile) pour que le bilan et la séance disent le même chiffre
  const unite: UnitePoids = o.unite ?? 'kg';
  const kg = (v: number) => texteCharge(v, unite);
  const suivante = (nom: string, w: number) => chargeSuivanteMateriel(w, nom, unite, unite === 'lb' ? null : o.pasPile?.(nom) ?? null);
  const objectif = objectifDuProfil(profil);
  const seances = toutes.filter(seanceDeMuscu);
  const nx = (n: string) => sansTiret((o.nomExo ?? ((x: string) => x))(n)) ?? n;
  const base: BilanApresImport = { version: 1, creeLe: o.aujourdhui, objectif, vide: true, titre: traduire('Ton bilan est prêt'), intro: [], tuiles: [], marche: [], corriger: [], prochainesIntro: null, prochaines: [] };
  if (seances.length < 3) {
    return { ...base, intro: [traduire('Pas encore assez de séances de musculation pour un vrai bilan.'), traduire('Reviens après **3 séances** : je te dirai ce qui marche et quoi corriger.')] };
  }

  // ---------- les dates : le bilan se fait à la date du fichier (un export peut dater) ----------
  const dates = seances.map((t) => t.date.slice(0, 10)).sort();
  const premiere = dates[0];
  const derniere = dates[dates.length - 1];
  const lendemain = plusJours(derniere, 1);
  const ref = lendemain < o.aujourdhui ? lendemain : o.aujourdhui;
  const semaines = Math.max(1, Math.ceil((joursEntre(premiere, derniere) + 1) / 7));
  const parSemaine = Math.round((seances.length / semaines) * 10) / 10;
  const kilos = seances.reduce((a, t) => a + exercicesDe(t).reduce((b, e) => b + seriesTravail(e).reduce((c, s) => c + s.kg * s.reps, 0), 0), 0);

  const exos = analyserExercices(seances, ref);
  const volume: VolumeMuscle[] = o.musclesDe ? volumeParMuscle(seances, ref, o.musclesDe) : [];
  const reg = regularite(seances, ref);
  const charges = chargesParExo(seances);

  // ---------- le haut ----------
  const tuiles: TuileBilan[] = [
    { sticker: 'carnet', valeur: String(seances.length), libelle: traduirePluriel(seances.length, seances.length > 1, aTraduire('séance'), aTraduire('séances')) },
    { sticker: 'calendrier', valeur: String(semaines), libelle: traduirePluriel(semaines, semaines > 1, 'semaine', 'semaines') },
    { sticker: 'objectif_semaine', valeur: fmt(parSemaine), libelle: traduire('par semaine') },
    { sticker: 'barre', valeur: (() => { const t = tonnageParts(kilos, unite); return `${t.value} ${t.unit}`; })(), libelle: traduire('Kilos soulevés') },
  ];
  const intro: string[] = [
    traduire('**{0} séances** sur **{1} semaines** : il y a de quoi dire.', seances.length, semaines),
    traduire('Ton objectif : **{0}**. Tout ce qui suit est pensé pour ça.', nomObjectif(objectif)),
  ];
  const xp = profil?.experience;
  if (xp === 'regulier') intro.push(traduire('Tu t’entraînes déjà avec un plan : on va chercher les détails qui font la différence.'));
  else if (xp === 'jamais' || xp === 'videos') intro.push(traduire('Tu débutes : on garde l’essentiel, sans te noyer.'));
  else if (xp === 'longtemps') intro.push(traduire('Tu reprends après une pause : on repart sur de bonnes bases.'));

  // ---------- ce qui marche ----------
  const marche: LigneBilan[] = [];
  // la plus belle progression de charge (au moins 3 séances, avec charge)
  let meilleure: { nom: string; de: number; a: number; pct: number } | null = null;
  for (const v of charges.values()) {
    if (v.passages.length < 3) continue;
    const de = v.passages[0].kg;
    const a = v.passages.reduce((m, p) => Math.max(m, p.kg), 0);
    if (!(de > 0) || !(a > de)) continue;
    const pct = (a - de) / de;
    if (!meilleure || pct > meilleure.pct) meilleure = { nom: v.nom, de, a, pct };
  }
  if (meilleure) marche.push({ sticker: 'courbe_hausse', texte: traduire('Ta plus belle progression : **{0}**, de **{1}** à **{2}**.', nx(meilleure.nom), kg(meilleure.de), kg(meilleure.a)) });
  const enProgres = exos.filter((e) => e.tendance === 'progres').length;
  if (enProgres >= 2) marche.push({ sticker: 'records', texte: traduire('**{0} exercices** sont encore en progrès sur tes dernières séances.', enProgres) });
  const jours = (profil?.joursSemaine ?? []).length;
  if (parSemaine >= 2) marche.push({ sticker: 'flamme', texte: traduire('Tu tiens **{0} séances par semaine** depuis **{1} semaines** : c’est la base de tout le reste.', fmt(parSemaine), semaines) });
  if (jours > 0 && reg.seancesParSemaine >= jours - 0.25) marche.push({ sticker: 'objectif_semaine', texte: traduire('Tu fais ce que tu avais prévu : **{0} jours** par semaine.', jours) });
  const dansLaZone = volume.filter((v) => MUSCLES.includes(v.muscle) && v.seriesFractionnaires >= VOLUME_MIN && v.seriesFractionnaires <= VOLUME_MAX).sort((a, b) => b.seriesFractionnaires - a.seriesFractionnaires);
  if (dansLaZone.length && objectif !== 'perte') {
    marche.push({ sticker: 'muscle', texte: traduire('Dans la bonne zone, entre **10 et 20 séries** par semaine : {0}.', liste(dansLaZone.slice(0, 3).map((v) => nomMuscle(v.muscle)))), sources: ['schoenfeld2017volume', 'bazvalle2022'] });
  }

  // ---------- à corriger ----------
  const cand: Candidat[] = [];
  const poids = profil?.poidsKg && profil.poidsKg > 30 && profil.poidsKg < 300 ? profil.poidsKg : null;
  const proteines = () => (poids
    ? traduire('Protéines : vise **{0} à {1} g** par jour, soit 1,6 à 2,2 g par kilo de poids.', Math.round(poids * 1.6), Math.round(poids * 2.2))
    : traduire('Protéines : vise **1,6 à 2,2 g** par kilo de poids et par jour.'));

  // perte, recomposition : le cadre d'abord
  if (objectif === 'perte') {
    cand.push({
      id: 'perte', rang: 1, sticker: 'seche',
      constat: traduire('Ton objectif est de **perdre du gras**. Ton entraînement doit surtout **protéger ton muscle**.'),
      aFaire: poids
        ? traduire('Continue la muscu avec tes charges habituelles, et perds **0,5 à 1 %** de ton poids par semaine : **{0} à {1}** pour toi.', kg(poids * 0.005), kg(poids * 0.01))
        : traduire('Continue la muscu avec tes charges habituelles, et perds **0,5 à 1 %** de ton poids par semaine.'),
      astuce: proteines(),
      lecon: traduire('Pourquoi : chez des athlètes, perdre **0,7 %** par semaine a même fait gagner du muscle. Une perte plus rapide, non.'),
      sources: ['helms2014', 'garthe2011', 'morton2018'],
    });
  }
  if (objectif === 'recompo') {
    cand.push({
      id: 'recompo', rang: 2, sticker: 'pourcentage',
      constat: traduire('Ton objectif : **perdre du gras et prendre du muscle** en même temps. C’est possible quand on s’entraîne déjà.'),
      aFaire: traduire('Progresse séance après séance, en **charge** ou en **répétitions**, sans couper tes séries.'),
      astuce: proteines(),
      lecon: traduire('Pourquoi : prendre du muscle et perdre du gras en même temps est documenté chez des pratiquants entraînés, avec une muscu qui progresse et assez de protéines.'),
      sources: ['barakat2020', 'morton2018'],
    });
  }

  // force : des séries vraiment lourdes
  const reps = repsRecentes(seances, ref);
  if (objectif === 'force' && reps.length >= 20) {
    const lourdes = reps.filter((r) => r <= 6).length / reps.length;
    if (lourdes < 0.3) {
      const cles = exos.filter((e) => !e.poidsDuCorps && e.tendance !== 'abandonne' && estPolyArticulaire(e.nom)).slice(0, 2).map((e) => nx(e.nom));
      cand.push({
        id: 'force_reps', rang: 1, sticker: 'force',
        constat: quantile(reps, 0.25) === quantile(reps, 0.75)
          ? traduire('Tes séries sont presque toutes à **{0} répétitions** : ce n’est pas vraiment de la force.', quantile(reps, 0.25))
          : traduire('Tes séries sont surtout entre **{0} et {1} répétitions** : ce n’est pas vraiment de la force.', quantile(reps, 0.25), quantile(reps, 0.75)),
        aFaire: traduire('Pour la force, la recherche montre que les charges lourdes comptent le plus : vise **3 à 6 répétitions**, **2 à 3 minutes** de repos, en gardant **1 ou 2 répétitions** en réserve.'),
        ...(cles.length >= 2 ? { astuce: traduire('Passe en lourd sur {0}, et garde tes séries plus longues pour les petits exercices.', liste(cles)) } : {}),
        lecon: traduire('Pourquoi : légères ou lourdes, les charges font autant grossir le muscle si tu finis près de l’échec. Pour la force, le lourd gagne.'),
        sources: ['schoenfeld2017charges', 'lopez2021', 'acsm2026', 'acsm2009'],
      });
    }
  }

  // muscles sous 10 séries par semaine (en perte : seulement les muscles presque oubliés, comme l'analyse)
  const surveilles = volume.filter((v) => MUSCLES.includes(v.muscle));
  const bas = surveilles
    // 0 série : le muscle n'est peut être pas reconnu (exercice à toi), on ne parle que de ce qui est mesuré
    .filter((v) => v.seriesFractionnaires > 0 && (objectif === 'perte' ? v.seriesFractionnaires < 6 : v.seriesFractionnaires <= VOLUME_MIN - 1))
    .sort((a, b) => a.seriesFractionnaires - b.seriesFractionnaires);
  if (bas.length && parSemaine >= 1) {
    const top = bas.slice(0, 3);
    const premier = top[0];
    const manque = Math.ceil(VOLUME_MIN - premier.seriesFractionnaires);
    cand.push({
      id: 'volume_bas',
      rang: objectif === 'force' || objectif === 'combat' ? 3 : premier.seriesFractionnaires < 6 ? 1 : 2,
      sticker: 'muscle',
      constat: top.length === 1
        ? traduire('Tes **{0}** reçoivent **{1}** par semaine. C’est peu.', nomMuscle(premier.muscle).toLocaleLowerCase(), series(premier.seriesFractionnaires))
        : traduire('Pas assez de travail pour {0} : {1} par semaine.', liste(top.map((v) => nomMuscle(v.muscle))), top.map((v) => `**${series(v.seriesFractionnaires)}**`).join(', ')),
      aFaire: traduire('Vise **au moins 10 séries** par muscle et par semaine, réparties sur **2 séances**.'),
      astuce: traduire('{0} : ajoute **{1}**, par exemple avec **{2}**, la moitié à chaque séance.', nomMuscle(premier.muscle), series(manque), exoPour(premier.muscle)),
      lecon: traduire('Pourquoi : chaque série en plus fait un peu plus grossir le muscle. **10 séries** ou plus par semaine tendent à faire mieux que moins de 5.'),
      sources: ['schoenfeld2017volume', 'pelland2026', 'schoenfeld2016frequence'],
    });
  }

  // fréquence : un seul jour par semaine pour un muscle bien travaillé
  if (objectif === 'muscle' || objectif === 'recompo' || objectif === 'force' || objectif === 'forme') {
    const deja = new Set(bas.map((v) => v.muscle));
    const uneFois = surveilles.filter((v) => !deja.has(v.muscle) && v.seriesDirectes >= 4 && v.joursParSemaine < 1.5).slice(0, 3);
    if (uneFois.length) {
      cand.push({
        id: 'frequence', rang: 2, sticker: 'calendrier',
        constat: traduire('{0} : travaillés **{1} fois** par semaine en moyenne.', liste(uneFois.map((v) => nomMuscle(v.muscle))), fmt(Math.max(...uneFois.map((v) => v.joursParSemaine)))),
        aFaire: traduire('Coupe leurs séries en deux et place les sur **2 jours** de la semaine.'),
        astuce: traduire('Pas besoin de séries en plus : les mêmes, mieux réparties.'),
        lecon: objectif === 'force'
          ? traduire('Pourquoi : à volume égal, 2 fois par semaine fait mieux qu’une, et la fréquence aide surtout la force.')
          : traduire('Pourquoi : à volume égal, 2 fois par semaine a donné plus de muscle qu’une seule fois.'),
        sources: objectif === 'force' ? ['pelland2026', 'schoenfeld2016frequence'] : ['schoenfeld2016frequence', 'pelland2026'],
      });
    }
  }

  // stagnation (pas en perte : garder ses charges y est déjà le but)
  if (objectif !== 'perte') {
    const stagnent = exos
      .filter((e) => e.tendance === 'stagne')
      .sort((a, b) => (objectif === 'force' ? Number(estPolyArticulaire(b.nom)) - Number(estPolyArticulaire(a.nom)) : 0) || b.seancesSansProgres - a.seancesSansProgres || b.seances - a.seances);
    const e: ExoAnalyse | undefined = stagnent[0];
    if (e) {
      const w = e.dernier.kg;
      const r = e.dernier.reps;
      const pas = pasDeCharge(e.nom);
      const autres = stagnent.length - 1;
      const constat = e.poidsDuCorps
        ? traduire('**{0}** : **{1} séances** sans progrès, bloqué à **{2} répétitions**.', nx(e.nom), e.seancesSansProgres, r)
        : traduire('**{0}** : **{1} séances** sans progrès, bloqué à **{2} × {3}**.', nx(e.nom), e.seancesSansProgres, kg(w), r);
      const suite = autres > 0 ? ` ${traduirePluriel(autres, autres > 1, 'Et **{0} autre exercice** est au même point.', 'Et **{0} autres exercices** sont au même point.', autres)}` : '';
      let aFaire: string;
      let sources: string[];
      if (e.poidsDuCorps) {
        aFaire = traduire('Ajoute **une répétition** par série, ou passe à une version plus dure : un lest, ou une descente plus lente.');
        sources = ['plotkin2022'];
      } else if (objectif === 'force' && estPolyArticulaire(e.nom)) {
        aFaire = traduire('Passe sur des séries lourdes de **3 à 6 répétitions**, vers **{0}**, en gardant 1 ou 2 répétitions en réserve.', kg(chargePour(5, w, r, pas)));
        sources = ['plotkin2022', 'lopez2021', 'robinson2024'];
      } else {
        // double progression sur 8 à 12 répétitions, la même règle que « Tes prochaines séances »
        aFaire = r >= 12 && e.dernier.seriesALaCharge >= 2
          ? traduire('Tu tiens **{0} répétitions** : passe à **{1}**, repars à **8**, puis remonte vers 12.', r, kg(suivante(e.nom, w)))
          : traduire('Garde **{0}** jusqu’à faire **12 répétitions** sur toutes tes séries, puis passe à **{1}**.', kg(w), kg(suivante(e.nom, w)));
        sources = ['plotkin2022', 'acsm2009'];
      }
      cand.push({
        id: 'stagnation', rang: e.seancesSansProgres >= 5 ? 1 : 2, sticker: 'rocher',
        constat: constat + suite,
        aFaire,
        astuce: traduire('Note tes répétitions à chaque série : **une de plus** que la dernière fois, c’est déjà un progrès.'),
        lecon: traduire('Pourquoi : ajouter des répétitions ou ajouter de la charge fait autant grossir le muscle. La charge aide un peu plus la force.'),
        sources,
      });
    }
  }

  // la séance qui saute le plus (séances nommées)
  if (reg.parNom.length >= 3) {
    const plus = reg.parNom[0];
    const moins = reg.parNom[reg.parNom.length - 1];
    if (moins.fois <= plus.fois * 0.6) {
      cand.push({
        id: 'seance_sautee', rang: 2, sticker: 'sablier',
        constat: traduire('**{0}** : faite **{1} fois**, contre **{2}** pour **{3}**.', sansTiret(moins.nom), moins.fois, plus.fois, sansTiret(plus.nom)),
        aFaire: traduire('C’est la séance qui saute le plus. Quand ta semaine est chargée, fais la **en priorité**.'),
        astuce: traduire('Place la le jour où tu es le plus sûr de venir.'),
        sources: [],
      });
    }
  }

  // jours prévus et temps par séance (profil)
  if (jours > 0 && reg.seancesParSemaine > 0 && reg.seancesParSemaine < jours - 0.75) {
    cand.push({
      id: 'jours', rang: 3, sticker: 'objectif_semaine',
      constat: traduire('Tu as prévu **{0} jours** par semaine, tu en fais **{1}** en moyenne.', jours, fmt(reg.seancesParSemaine)),
      aFaire: traduire('Mieux vaut un rythme que tu tiens : cale ton programme sur **{0} séances** par semaine.', Math.max(1, Math.round(reg.seancesParSemaine))),
      sources: [],
    });
  }
  const temps = profil?.tempsSeance;
  if (temps && reg.dureeMoyenneMin && reg.dureeMoyenneMin > temps * 1.25) {
    cand.push({
      id: 'temps', rang: 3, sticker: 'chrono',
      constat: traduire('Tes séances durent **{0} min**, tu as dit avoir **{1} min**.', reg.dureeMoyenneMin, temps),
      aFaire: traduire('Garde tes gros exercices en premier, et enlève d’abord les séries au delà de **20 par muscle** et par semaine : ce sont celles qui rapportent le moins.'),
      sources: ['bazvalle2022'],
    });
  }

  // trop de séries sur un muscle
  const hauts = surveilles.filter((v) => v.seriesDirectes > VOLUME_MAX && v.muscle !== 'triceps');
  if (hauts.length) {
    cand.push({
      id: 'volume_haut', rang: 3, sticker: 'jauge',
      constat: traduire('{0} : plus de **20 séries** par semaine.', liste(hauts.slice(0, 2).map((v) => nomMuscle(v.muscle)))),
      aFaire: traduire('Au delà de 20, aucun gain net n’a été démontré : si tu manques de temps ou récupères mal, enlève des séries ici en premier.'),
      sources: ['bazvalle2022', 'pelland2026'],
    });
  }

  const corriger: CorrectionBilan[] = cand
    .map((c, i) => ({ c, i }))
    .sort((a, b) => a.c.rang - b.c.rang || a.i - b.i)
    .slice(0, 3)
    .map(({ c }) => {
      const { rang: _rang, ...reste } = c;
      return reste;
    });

  // ---------- tes prochaines séances (double progression) ----------
  const recents = exos
    .filter((e) => e.tendance !== 'abandonne' && e.seances >= 2 && joursEntre(e.derniere, ref) <= 28)
    .sort((a, b) => Number(a.poidsDuCorps) - Number(b.poidsDuCorps) || Number(estPolyArticulaire(b.nom)) - Number(estPolyArticulaire(a.nom)) || b.seances - a.seances)
    .slice(0, 5);
  const prochaines: ExoProchain[] = recents.map((e) => {
    const w = e.dernier.kg;
    const r = e.dernier.reps;
    const pas = pasDeCharge(e.nom);
    const nom = nx(e.nom);
    if (e.poidsDuCorps) return { nom, texte: traduire('**{0} répétitions**', r + 1), raison: traduire('Une de plus que la dernière fois.') };
    if (objectif === 'force' && estPolyArticulaire(e.nom)) {
      if (r > 6) return { nom, texte: traduire('**{0}** × **{1}**', kg(chargePour(5, w, r, pas)), 5), raison: traduire('Plus lourd, moins de répétitions : c’est ça, la force.') };
      if (e.dernier.seriesALaCharge >= 2 && r >= 6) return { nom, texte: traduire('**{0}** × **{1}**', kg(suivante(e.nom, w)), 3), raison: traduire('Tu as tenu 6 répétitions : on monte.') };
      return { nom, texte: traduire('**{0}** × **{1}**', kg(w), r + 1), raison: traduire('Même charge, une répétition de plus.') };
    }
    if (r >= 12 && e.dernier.seriesALaCharge >= 2) return { nom, texte: traduire('**{0}** × **{1}**', kg(suivante(e.nom, w)), 8), raison: traduire('Tu as fait {0} répétitions : on monte d’un cran et on repart à 8.', r) };
    if (r < 8) return { nom, texte: traduire('**{0}** × **{1}**', kg(w), 8), raison: traduire('Même charge : vise 8 répétitions avant de monter.') };
    if (r >= 12) return { nom, texte: traduire('**{0}** × **{1}**', kg(w), 12), raison: traduire('Même charge : 12 répétitions sur toutes tes séries, puis on monte.') };
    return { nom, texte: traduire('**{0}** × **{1}**', kg(w), r + 1), raison: traduire('Même charge, une répétition de plus.') };
  });
  const prochainesIntro: LigneBilan | null = prochaines.length
    ? objectif === 'force'
      ? { sticker: 'barre', texte: traduire('La règle : **la même charge** jusqu’à 6 répétitions propres sur les gros mouvements, 12 sur les petits, puis **un cran de plus**.'), sources: ['plotkin2022', 'acsm2009'] }
      : { sticker: 'barre', texte: traduire('La règle : **la même charge** jusqu’à 12 répétitions, puis **un cran de plus**.'), sources: ['plotkin2022', 'acsm2009'] }
    : null;

  return { ...base, vide: false, intro, tuiles, marche: marche.slice(0, 4), corriger, prochainesIntro, prochaines };
}

/** Le bilan en texte simple, pour le partager */
export function texteDuBilan(b: BilanApresImport): string {
  const l: string[] = [b.titre, ''];
  if (b.tuiles.length) l.push(b.tuiles.map((t) => `${t.valeur} ${t.libelle}`).join(', '));
  if (b.marche.length) l.push('', traduire('Ce qui marche'), ...b.marche.map((m) => `• ${m.texte}`));
  if (b.corriger.length) l.push('', traduire('À corriger'), ...b.corriger.map((c) => `• ${c.constat} ${c.aFaire}`));
  if (b.prochaines.length) l.push('', traduire('Tes prochaines séances'), ...b.prochaines.map((p) => `• ${p.nom} : ${sansMarques(p.texte)}`));
  return sansMarques(l.join('\n'));
}
