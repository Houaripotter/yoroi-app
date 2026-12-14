/**
 * « Importer un programme de Claude ou ChatGPT » (7 décembre 2026). Le retour de « Demander à Claude ou ChatGPT »
 * (resumeIA.ts) : tu colles la réponse de l'IA, YOROI y cherche le bloc json du programme (modeleFormat) et en fait
 * un programme perso, comme la reprise Hevy (enregistrerReprise.ts) et « Je construis le mien » (monProgramme.ts).
 *
 *  - Lecture tolérante : bloc ```json ou accolades dans le texte, guillemets typographiques, virgules en trop, clés
 *    en anglais (days, exercises, sets, rest), fourchettes « 8 à 12 », « 8-12 », durées « 45 s », « 1:30 ».
 *    Un texte illisible rend un message clair (ok: false), jamais une erreur.
 *  - Les exercices sont rapprochés de la bibliothèque avec le même moteur que la reprise Hevy (reconnaitreHevy,
 *    reconnaitreExo, chercherExos) ; ceux qui ne correspondent à rien deviennent des exercices à toi
 *    (lib/v2/seances/machinesPerso.ts), avec le muscle donné par l'IA ou deviné d'après le nom.
 * Pur, testé dans __tests__/unit/programmeIA.test.ts. L'écran : app/importer-programme-ia.tsx.
 */
import { muscleDevine } from '@/lib/v2/import/repriseHevy';
import type { Reconnaitre } from '@/lib/v2/import/repriseHevy';
import { plierHevy } from '@/lib/v2/import/nomsHevy';
import { PREFIXE_PERSO } from '@/lib/v2/programmes/registrePerso';
import type { ExoProgramme } from '@/lib/v2/programmes/types';
import type { ProgrammePerso, SeancePerso } from '@/lib/v2/programmes/monProgramme';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { traduire } from '@/lib/i18n/tr';
import { aTraduire } from '@/lib/i18n/marqueur';

export const ORIGINE_IA = 'ia';
export const MAX_EXOS_JOUR_IA = 15;
export const MAX_SERIES_IA = 10;
const LONGUEUR_NOM = 80;

export type ExoLuIA = {
  /** le nom écrit par l'IA */
  saisi: string;
  /** muscle donné par l'IA, ramené aux groupes de la bibliothèque, sinon null */
  muscle: string | null;
  series: number;
  repsMin: number;
  repsMax: number;
  /** exercice tenu : repsMin et repsMax sont des secondes */
  secondes?: boolean;
  reposSec: number;
  note?: string;
};

export type JourLuIA = { jour: number; titre: string; exos: ExoLuIA[] };

export type ProgrammeLuIA = {
  nom: string;
  semaines: number | null;
  jours: JourLuIA[];
  /** ce qui a été corrigé ou laissé de côté, à montrer dans l'aperçu */
  avertissements: string[];
};

export type LectureIA = { ok: true; programme: ProgrammeLuIA } | { ok: false; erreur: string };

/* ---------------------------------- trouver le bloc ---------------------------------- */

/** Guillemets typographiques, virgules en trop, commentaires // en fin de ligne */
function nettoyerJson(s: string): string {
  return s
    .replace(/[“”„«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/,\s*([}\]])/g, '$1')
    .trim();
}

/** Les morceaux qui peuvent être le programme : blocs de code d'abord, puis la plus grande paire d'accolades */
function candidats(texte: string): string[] {
  const out: string[] = [];
  const re = /```[a-zA-Z]*\s*\n?([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texte))) if (m[1].includes('{')) out.push(m[1]);
  const a = texte.indexOf('{');
  const b = texte.lastIndexOf('}');
  if (a >= 0 && b > a) out.push(texte.slice(a, b + 1));
  return out;
}

function parser(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    try {
      return JSON.parse(nettoyerJson(s));
    } catch {
      return undefined;
    }
  }
}

const estObjet = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Première valeur présente parmi plusieurs noms de clé (français, anglais), sans tenir compte des majuscules */
function champ(o: Record<string, unknown>, ...cles: string[]): unknown {
  const parCle = new Map(Object.keys(o).map((k) => [plierHevy(k).replace(/\s+/g, '_'), k]));
  for (const c of cles) {
    const k = parCle.get(c);
    if (k !== undefined && o[k] !== undefined && o[k] !== null) return o[k];
  }
  return undefined;
}

const CLES_JOURS = ['jours', 'days', 'seances', 'sessions', 'workouts', 'semaine', 'week', 'routine'];
const CLES_EXOS = ['exercices', 'exercises', 'exos', 'exercice', 'mouvements'];

/** Le tableau des jours, au premier niveau ou sous « programme », « program », « plan » */
function joursBruts(v: unknown): unknown[] | null {
  if (Array.isArray(v) && v.some((x) => estObjet(x) && Array.isArray(champ(x, ...CLES_EXOS)))) return v;
  if (!estObjet(v)) return null;
  const j = champ(v, ...CLES_JOURS);
  if (Array.isArray(j)) return j;
  const sous = champ(v, 'programme', 'program', 'plan', 'yoroi');
  return sous && sous !== v ? joursBruts(sous) : null;
}

/* ---------------------------------- lire les valeurs ---------------------------------- */

const NOMS_JOURS: [RegExp, number][] = [
  [/^(lun|lundi|mon|monday)$/, 0],
  [/^(mar|mardi|tue|tues|tuesday)$/, 1],
  [/^(mer|mercredi|wed|wednesday)$/, 2],
  [/^(jeu|jeudi|thu|thur|thurs|thursday)$/, 3],
  [/^(ven|vendredi|fri|friday)$/, 4],
  [/^(sam|samedi|sat|saturday)$/, 5],
  [/^(dim|dimanche|sun|sunday)$/, 6],
];

/** « lundi », « Monday », 1 à 7, « jour 3 » : 0 (lundi) à 6 ; sinon null */
export function lireJour(v: unknown): number | null {
  if (typeof v === 'number' && Number.isInteger(v)) return v >= 1 && v <= 7 ? v - 1 : null;
  if (typeof v !== 'string') return null;
  const p = plierHevy(v).replace(/[^a-z0-9 ]/g, ' ').trim();
  const n = /^(?:jour|day|j)?\s*(\d)$/.exec(p);
  if (n) return lireJour(Number(n[1]));
  const premier = p.split(' ')[0] ?? '';
  for (const [re, j] of NOMS_JOURS) if (re.test(premier)) return j;
  return null;
}

const borne = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

/** Secondes d'une durée : 90, « 90 s », « 2 min », « 1:30 », « 1 min 30 » ; sinon null */
export function lireDuree(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v;
  if (typeof v !== 'string') return null;
  const s = v.toLowerCase().replace(',', '.').trim();
  const mmss = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (mmss) return Number(mmss[1]) * 60 + Number(mmss[2]);
  const minSec = /^(\d+(?:\.\d+)?)\s*(?:min|mn|m)\w*\s*(?:(\d+)\s*(?:s|sec)?\w*)?$/.exec(s);
  if (minSec) return Number(minSec[1]) * 60 + (minSec[2] ? Number(minSec[2]) : 0);
  const sec = /^(\d+(?:\.\d+)?)\s*(?:s|sec|secs|secondes?|seconds?|")?$/.exec(s);
  if (sec) return Number(sec[1]);
  return null;
}

/** Répétitions : 10, « 8 à 12 », « 8-12 », « 8 to 12 », « 45 s » (tenu), « AMRAP », « max » */
export function lireReps(v: unknown): { min: number; max: number; secondes?: boolean; approx?: boolean } | null {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
    const n = borne(v, 1, 100);
    return { min: n, max: n };
  }
  if (Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number')) return lireReps(`${v[0]} a ${v[1]}`);
  if (typeof v !== 'string') return null;
  const s = v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  // « 3x10 », « 4 × 8 » : les répétitions sont le second nombre
  const fois = /^\d+\s*[x×]\s*(\d+.*)$/.exec(s);
  if (fois) return lireReps(fois[1]);
  const temps = /^(\d+)\s*(?:-|a|to)?\s*(\d+)?\s*(s|sec|secs|secondes?|seconds?)\b/.exec(s) ?? /^(\d+)\s*(min|mn)\b/.exec(s);
  if (temps) {
    const mult = temps[2] === 'min' || temps[2] === 'mn' ? 60 : 1;
    const a = Number(temps[1]) * mult;
    const b = temps[2] && /^\d+$/.test(temps[2]) ? Number(temps[2]) : a;
    return { min: borne(Math.min(a, b), 5, 600), max: borne(Math.max(a, b), 5, 600), secondes: true };
  }
  const f = /^(\d+)\s*(?:-|a|to|\/|ou|or)\s*(\d+)/.exec(s);
  if (f) {
    const a = borne(Number(f[1]), 1, 100);
    const b = borne(Number(f[2]), 1, 100);
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const n = /^(\d+)/.exec(s);
  if (n) {
    const x = borne(Number(n[1]), 1, 100);
    return { min: x, max: x };
  }
  if (/\b(amrap|max|echec|failure)\b/.test(s)) return { min: 8, max: 15, approx: true };
  return null;
}

/** Le muscle de l'IA vers un groupe de la bibliothèque (PECTORAUX...), anglais compris ; sinon null */
const MUSCLES_IA: [RegExp, string][] = [
  [/^(pectoraux|pecs?|poitrine|chest)/, 'PECTORAUX'],
  [/^(dos|back|lats?|dorsaux|upper back|lower back|lombaires?)/, 'DOS'],
  [/^(epaules?|shoulders?|delts?|deltoides?|trapezes?|traps?)/, 'ÉPAULES'],
  [/^(biceps?)/, 'BICEPS'],
  [/^(triceps?)/, 'TRICEPS'],
  [/^(ischios?|ischio jambiers|hamstrings?)/, 'ISCHIOS'],
  [/^(fessiers?|glutes?)/, 'FESSIERS'],
  [/^(mollets?|calves|calf)/, 'MOLLETS'],
  [/^(abdos?|abdominaux|abs|core|gainage|obliques?)/, 'ABDOS'],
  [/^(avant bras|forearms?|grip)/, 'AVANT-BRAS'],
  [/^(cardio|conditioning)/, 'CARDIO'],
  [/^(jambes?|legs?|quadriceps|quads?|cuisses?)/, 'JAMBES'],
];

export function lireMuscle(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const p = plierHevy(v).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [re, m] of MUSCLES_IA) if (re.test(p)) return m;
  return null;
}

const texte = (v: unknown, max: number): string => (typeof v === 'string' ? sansTiret(v.replace(/\s+/g, ' ').trim()).slice(0, max) : typeof v === 'number' ? String(v) : '');

/** Les jours de séance proposés quand l'IA n'en donne pas : bien répartis dans la semaine */
const REPARTITION: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

/* ---------------------------------- la lecture ---------------------------------- */

const ERREUR_VIDE = aTraduire('Colle d’abord la réponse de Claude ou ChatGPT.');
const ERREUR_AUCUN = aTraduire('Aucun programme trouvé dans ce texte. Utilise la demande « Crée moi un programme » : elle explique à l’IA le format à renvoyer.');
const ERREUR_FORME = aTraduire('Le bloc du programme est incomplet ou mal formé. Demande à l’IA de le renvoyer en entier, dans un seul bloc json.');
const ERREUR_EXOS = aTraduire('Le programme ne contient aucun exercice lisible.');

export function lireProgrammeIA(brut: string | null | undefined): LectureIA {
  const t = String(brut ?? '').trim();
  if (!t) return { ok: false, erreur: traduire(ERREUR_VIDE) };
  const morceaux = candidats(t);
  if (!morceaux.length) return { ok: false, erreur: traduire(ERREUR_AUCUN) };
  let racine: unknown;
  let jours: unknown[] | null = null;
  let unLisible = false;
  for (const m of morceaux) {
    const v = parser(m);
    if (v === undefined) continue;
    unLisible = true;
    const j = joursBruts(v);
    if (j) {
      racine = v;
      jours = j;
      break;
    }
  }
  if (!jours) return { ok: false, erreur: traduire(unLisible ? ERREUR_AUCUN : ERREUR_FORME) };

  const avertissements: string[] = [];
  const lus: (Omit<JourLuIA, 'jour'> & { jour: number | null })[] = [];
  let exosCoupes = 0;
  let sansNom = 0;
  let repsApprox = 0;
  jours.forEach((jb, i) => {
    if (!estObjet(jb)) return;
    const exosB = champ(jb, ...CLES_EXOS);
    if (!Array.isArray(exosB)) return;
    const exos: ExoLuIA[] = [];
    for (const eb of exosB) {
      const o: Record<string, unknown> = estObjet(eb) ? eb : typeof eb === 'string' ? { nom: eb } : {};
      const saisi = texte(champ(o, 'nom', 'name', 'exercice', 'exercise', 'titre', 'title'), LONGUEUR_NOM);
      if (!saisi) {
        sansNom++;
        continue;
      }
      if (exos.length >= MAX_EXOS_JOUR_IA) {
        exosCoupes++;
        continue;
      }
      const seriesB = Number(champ(o, 'series', 'sets', 'nb_series'));
      const reps = lireReps(champ(o, 'reps', 'repetitions', 'rep', 'reps_range', 'duree', 'duration', 'temps', 'time'));
      if (reps?.approx) repsApprox++;
      const repos = lireDuree(champ(o, 'repos', 'rest', 'rest_seconds', 'repos_sec', 'repos_secondes', 'recuperation', 'rest_sec'));
      const note = texte(champ(o, 'note', 'notes', 'conseil', 'consigne', 'tip', 'cue'), 120);
      exos.push({
        saisi,
        muscle: lireMuscle(champ(o, 'muscle', 'groupe', 'muscle_group', 'target')),
        series: Number.isFinite(seriesB) && seriesB > 0 ? borne(seriesB, 1, MAX_SERIES_IA) : 3,
        repsMin: reps?.min ?? 8,
        repsMax: reps?.max ?? 12,
        ...(reps?.secondes ? { secondes: true } : {}),
        reposSec: repos != null ? borne(repos, 15, 600) : 90,
        ...(note ? { note } : {}),
      });
    }
    if (!exos.length) return;
    const titre = texte(champ(jb, 'titre', 'title', 'nom', 'name', 'focus'), 40) || traduire('Séance {0}', i + 1);
    lus.push({ jour: lireJour(champ(jb, 'jour', 'day', 'jour_semaine', 'weekday')), titre, exos });
  });
  if (!lus.length) return { ok: false, erreur: traduire(ERREUR_EXOS) };
  if (lus.length > 7) avertissements.push(traduire('{0} séances en trop : une semaine en garde 7 au plus.', lus.length - 7));
  const gardes = lus.slice(0, 7);
  if (exosCoupes) avertissements.push(traduire('{0} exercices en trop laissés de côté (15 au plus par séance).', exosCoupes));
  if (sansNom) avertissements.push(traduire('{0} exercices sans nom laissés de côté.', sansNom));
  if (repsApprox) avertissements.push(traduire('« Max » ou « AMRAP » devient 8 à 15 répétitions, à régler ensuite.'));

  // les jours : ceux donnés par l'IA d'abord (un seul par jour), puis les autres bien répartis
  const pris = new Set<number>();
  const places: (number | null)[] = gardes.map((j) => {
    if (j.jour != null && !pris.has(j.jour)) {
      pris.add(j.jour);
      return j.jour;
    }
    return null;
  });
  const libres = [...(REPARTITION[gardes.length] ?? []), 0, 1, 2, 3, 4, 5, 6].filter((d, i, l) => l.indexOf(d) === i);
  let deplaces = 0;
  places.forEach((d, i) => {
    if (d != null) return;
    const n = libres.find((x) => !pris.has(x)) as number;
    pris.add(n);
    places[i] = n;
    if (gardes[i].jour != null) deplaces++;
  });
  if (deplaces) avertissements.push(traduire('Deux séances tombaient le même jour : {0} déplacée sur un jour libre.', deplaces));

  const r = racine as Record<string, unknown>;
  const nom = estObjet(r) ? texte(champ(r, 'nom', 'name', 'titre', 'title', 'programme_nom', 'program_name'), 40) : '';
  const semB = estObjet(r) ? Number(champ(r, 'semaines', 'weeks', 'duree', 'duration_weeks')) : NaN;
  return {
    ok: true,
    programme: {
      nom,
      semaines: Number.isFinite(semB) && semB > 0 ? Math.round(semB) : null,
      jours: gardes.map((j, i) => ({ ...j, jour: places[i] as number })).sort((a, b) => a.jour - b.jour),
      avertissements,
    },
  };
}

/* ---------------------------------- rapprocher les exercices ---------------------------------- */

export type SourceExo = 'bibliotheque' | 'a_toi' | 'nouveau';

export type Rapprochement = {
  /** le nom écrit par l'IA */
  saisi: string;
  /** le nom gardé : celui de la bibliothèque, de ton exercice déjà créé, ou celui de l'IA */
  nom: string;
  source: SourceExo;
  /** le nom entier est connu ; sinon une ressemblance, à vérifier dans l'aperçu */
  exact: boolean;
  /** groupe de la bibliothèque (PECTORAUX...), null : à choisir avant d'enregistrer */
  muscle: string | null;
};

/**
 * Un rapprochement par nom différent, dans l'ordre du programme. Tes exercices déjà créés passent d'abord (même nom),
 * puis la bibliothèque (`reconnaitre` : reconnaitreHevy avec le vocabulaire des salles), sinon un exercice nouveau.
 */
export function rapprocher(
  p: ProgrammeLuIA,
  reconnaitre: Reconnaitre,
  machines: readonly { nom: string; muscle: string }[] = [],
  muscleBiblio: (nom: string) => string | null | undefined = () => null,
): Rapprochement[] {
  const vus = new Map<string, Rapprochement>();
  for (const j of p.jours) {
    for (const e of j.exos) {
      const cle = plierHevy(e.saisi);
      if (vus.has(cle)) continue;
      const m = machines.find((x) => plierHevy(x.nom) === cle);
      if (m) {
        vus.set(cle, { saisi: e.saisi, nom: m.nom, source: 'a_toi', exact: true, muscle: m.muscle || e.muscle });
        continue;
      }
      const r = reconnaitre(e.saisi);
      if (r.sur && r.nom) {
        vus.set(cle, { saisi: e.saisi, nom: r.nom, source: 'bibliotheque', exact: !!r.exact, muscle: muscleBiblio(r.nom) ?? e.muscle ?? muscleDevine(e.saisi) });
      } else {
        vus.set(cle, { saisi: e.saisi, nom: e.saisi, source: 'nouveau', exact: false, muscle: e.muscle ?? muscleDevine(e.saisi) });
      }
    }
  }
  return [...vus.values()];
}

/** Le rapprochement final : `gardeNom` (saisis) garde le nom de l'IA comme exercice à toi ; `muscles` complète les manquants */
export function choixFinal(r: Rapprochement, gardeNom: ReadonlySet<string>, muscles: Readonly<Record<string, string>> = {}): Rapprochement {
  const muscle = muscles[r.saisi] ?? r.muscle;
  if (r.source === 'bibliotheque' && gardeNom.has(r.saisi)) return { ...r, nom: r.saisi, source: 'nouveau', muscle };
  return { ...r, muscle };
}

/** Les exercices à créer (ajouterMachinesPerso) : les nouveaux, avec leur muscle */
export function exosACreer(liste: readonly Rapprochement[]): { nom: string; muscle: string | null }[] {
  return liste.filter((r) => r.source === 'nouveau').map((r) => ({ nom: r.nom, muscle: r.muscle }));
}

/** Tous les muscles connus : sinon l'aperçu demande de les choisir */
export const musclesComplets = (liste: readonly Rapprochement[]): boolean => liste.every((r) => r.source !== 'nouveau' || !!r.muscle);

function jourLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Les semaines de l'IA vers la durée d'un programme perso (8, 12 ou sans fin) */
export function dureeDe(semaines: number | null): 0 | 8 | 12 {
  if (!semaines) return 0;
  if (semaines >= 6 && semaines <= 9) return 8;
  if (semaines >= 10 && semaines <= 14) return 12;
  return 0;
}

/** Le programme perso à enregistrer (enregistrerRoutine, enregistrerReprise.ts) ; null si aucune séance */
export function versProgrammePersoIA(p: ProgrammeLuIA, liste: readonly Rapprochement[], o: { maintenant?: Date; nom?: string } = {}): ProgrammePerso | null {
  const maintenant = o.maintenant ?? new Date();
  const par = new Map(liste.map((r) => [plierHevy(r.saisi), r]));
  const semaine: (SeancePerso | null)[] = [null, null, null, null, null, null, null];
  for (const j of p.jours) {
    if (j.jour < 0 || j.jour > 6 || semaine[j.jour]) continue;
    const exos: ExoProgramme[] = [];
    for (const e of j.exos) {
      const r = par.get(plierHevy(e.saisi));
      const nom = r?.nom ?? e.saisi;
      if (exos.some((x) => x.nom === nom)) continue;
      exos.push({
        nom,
        muscle: r?.muscle ?? e.muscle ?? '',
        series: e.series,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        reposSec: e.reposSec,
        ...(e.secondes ? { secondes: true } : {}),
        ...(e.note ? { conseil: e.note } : {}),
      });
    }
    if (exos.length) semaine[j.jour] = { titre: j.titre.slice(0, 40), exos: exos.slice(0, MAX_EXOS_JOUR_IA) };
  }
  if (!semaine.some((s) => !!s)) return null;
  const jour = jourLocal(maintenant);
  const nom = (o.nom ?? p.nom).trim().slice(0, 40) || traduire('Programme de l’IA');
  return {
    id: `${PREFIXE_PERSO}${maintenant.getTime().toString(36)}`,
    nom,
    semaine,
    creeLe: jour,
    modifieLe: jour,
    duree: dureeDe(p.semaines),
    origine: ORIGINE_IA,
  };
}
