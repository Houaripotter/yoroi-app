/**
 * 7 décembre 2026, soir (Houari : « est-ce qu'on pourra voir les dépassements ? ») : la course rejouée dans le temps.
 *
 * Le temps de l'animation représente la période (le jour ou la semaine, jusqu'à maintenant). Chaque coureur avance
 * par à coups au moment où il a fait chacune de ses séances : celui qui s'est entraîné tôt mène au début, et on voit
 * l'autre le dépasser s'il l'a vraiment dépassé. Au moment d'un dépassement, le véhicule fait sa figure
 * (la moto se cabre, la voiture dérape...) et les rangs changent.
 * Sans les heures des séances de tout le monde, la course reste simple : chacun avance régulièrement vers sa place
 * réelle (aucun faux dépassement).
 *
 * Fonctions PURES, testées dans __tests__/unit/courseTemps.test.ts. Les temps sont en millisecondes,
 * les instants de la course entre 0 (départ) et 1 (arrivée).
 */
import { rangsAvecEgalite } from './course';
import type { Vehicule } from './course';

export type PeriodeCourse = 'jour' | 'semaine';
type PremierJour = 'lundi' | 'dimanche';

/** Une suite de points pour Animated.interpolate : entree croissante, sortie de même longueur */
export interface Cles {
  entree: number[];
  sortie: number[];
}

/** Le moment où un coureur avance d'une séance : de debut à fin (instants de la course) */
export interface Rampe {
  debut: number;
  fin: number;
}

const borne01 = (x: number) => Math.min(1, Math.max(0, x));

// ─── La période ───

/** Début et fin de la période : aujourd'hui (de minuit à minuit) ou la semaine (depuis le premier jour réglé) */
export function bornesPeriode(periode: PeriodeCourse, maintenant: Date, premier: PremierJour = 'lundi'): { debut: Date; fin: Date } {
  const d = new Date(maintenant);
  d.setHours(0, 0, 0, 0);
  if (periode === 'semaine') d.setDate(d.getDate() - (premier === 'dimanche' ? d.getDay() : (d.getDay() + 6) % 7));
  const f = new Date(d);
  f.setDate(f.getDate() + (periode === 'jour' ? 1 : 7));
  return { debut: d, fin: f };
}

/** L'heure d'une séance locale (date « AAAA-MM-JJ » et heure de début « HH:MM »), à midi si l'heure manque */
export function heureSeance(s: { date?: string | null; start_time?: string | null }): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s.date ?? '');
  if (!m) return null;
  const h = /^(\d{1,2}):(\d{2})/.exec((s.start_time ?? '').trim()) ?? /T(\d{2}):(\d{2})/.exec(s.date ?? '');
  const heure = h ? Math.min(23, Number(h[1])) : 12;
  const minute = h ? Math.min(59, Number(h[2])) : 0;
  const t = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), heure, minute).getTime();
  return Number.isFinite(t) ? t : null;
}

/** Les heures de tes séances, une seule fois par séance (même séance synchronisée ou importée deux fois) */
export function heuresLocales(seances: readonly { id?: number; date?: string | null; start_time?: string | null; sync_uid?: string | null; healthkit_uuid?: string | null }[]): number[] {
  const vus = new Set<string>();
  const res: number[] = [];
  for (const s of seances) {
    const cle = s.sync_uid || s.healthkit_uuid || (s.id !== undefined ? `id:${s.id}` : null);
    if (cle) {
      if (vus.has(cle)) continue;
      vus.add(cle);
    }
    const t = heureSeance(s);
    if (t !== null) res.push(t);
  }
  return res.sort((a, b) => a - b);
}

/** Combien de ces heures tombent dans [debut, fin[ */
export function compterDans(temps: readonly number[], debut: number, fin: number): number {
  return temps.filter((t) => t >= debut && t < fin).length;
}

/**
 * Les heures ne servent que si elles collent au classement pour TOUT le monde (même nombre de séances que le score) :
 * sinon un faux dépassement pourrait apparaître. Renvoie les heures dans la fenêtre, ou null.
 */
export function tempsCoherents(entrees: readonly { id: string; seances: number }[], temps: Record<string, readonly number[]> | null | undefined, debut: number, fin: number): Record<string, number[]> | null {
  if (!temps) return null;
  const res: Record<string, number[]> = {};
  for (const e of entrees) {
    const t = (temps[e.id] ?? []).filter((x) => x >= debut && x < fin);
    if (t.length !== e.seances) return null;
    res[e.id] = [...t].sort((a, b) => a - b);
  }
  return res;
}

// ─── Le trajet ───

/** Durée d'une avancée d'une séance, en part de la course */
export const RAMPE = 0.08;

/** Les instants (0 à 1) de ces heures dans la fenêtre [debut, fin] */
export function instants(temps: readonly number[], debut: number, fin: number): number[] {
  const duree = fin - debut;
  if (!(duree > 0)) return temps.map(() => 1);
  return temps.filter(Number.isFinite).map((t) => borne01((t - debut) / duree)).sort((a, b) => a - b);
}

/** Les avancées d'un coureur : une par séance, jamais deux en même temps, toutes finies à l'arrivée */
export function rampes(us: readonly number[]): Rampe[] {
  const tries = us.filter(Number.isFinite).map(borne01).sort((a, b) => a - b);
  const n = tries.length;
  if (!n) return [];
  const r = Math.min(RAMPE, 1 / (n + 1));
  const res: Rampe[] = [];
  let fin = 0;
  for (const u of tries) {
    const d = Math.max(u, fin);
    fin = d + r;
    res.push({ debut: d, fin });
  }
  if (res[n - 1].fin > 1) {
    let limite = 1;
    for (let k = n - 1; k >= 0; k--) {
      const f = Math.min(res[k].fin, limite);
      res[k] = { debut: f - r, fin: f };
      limite = f - r;
    }
  }
  return res.map((x) => ({ debut: arrondi(x.debut), fin: arrondi(x.fin) }));
}

function arrondi(x: number): number {
  return Math.round(x * 1e6) / 1e6;
}

/** Retire les points en double et garde l'entrée strictement croissante (exigé par interpolate) */
function nettoyer(points: readonly [number, number][]): Cles {
  const entree: number[] = [];
  const sortie: number[] = [];
  for (const [x0, y] of points) {
    let x = x0;
    const n = entree.length;
    if (n && x <= entree[n - 1]) {
      if (y === sortie[n - 1]) continue;
      x = entree[n - 1] + 1e-4;
    }
    entree.push(arrondi(x));
    sortie.push(y);
  }
  if (entree.length === 1) {
    entree.push(entree[0] + 1);
    sortie.push(sortie[0]);
  }
  return { entree, sortie };
}

/** Le trajet par à coups : la part de la piste parcourue (0 à 1) selon l'instant de la course */
export function clesTrajet(rs: readonly Rampe[], max: number): Cles {
  const m = max > 0 ? max : 1;
  const pts: [number, number][] = [[0, 0]];
  rs.forEach((r, k) => {
    pts.push([r.debut, Math.min(1, k / m)]);
    pts.push([r.fin, Math.min(1, (k + 1) / m)]);
  });
  pts.push([1, Math.min(1, rs.length / m)]);
  return nettoyer(pts);
}

/** Le trajet simple (sans les heures) : départ en douceur, avance régulière, arrivée en douceur */
export function clesSimple(fraction: number): Cles {
  const f = borne01(Number.isFinite(fraction) ? fraction : 0);
  if (f === 0) return { entree: [0, 1], sortie: [0, 0] };
  return { entree: [0, 0.12, 0.88, 1], sortie: [0, arrondi(f * 0.06), arrondi(f * 0.94), f] };
}

// ─── Dépassements et rangs ───

export interface Depassement {
  /** l'instant où celui qui passe commence à avancer */
  u: number;
  /** l'instant où il est passé devant */
  fin: number;
  qui: string;
  sur: string;
}

/**
 * Les vrais dépassements : qui passe devant qui, et quand. Rejoindre quelqu'un (égalité) n'en est pas un,
 * le dépassement compte quand celui qui était derrière passe strictement devant. Au départ (tous à zéro),
 * le premier qui avance ne « dépasse » personne.
 */
export function depassements(series: Record<string, readonly Rampe[]>): Depassement[] {
  const ids = Object.keys(series).sort();
  const score: Record<string, number> = Object.fromEntries(ids.map((i) => [i, 0]));
  const relation = new Map<string, number>();
  const evts = ids.flatMap((id) => series[id].map((r) => ({ id, r }))).sort((a, b) => a.r.debut - b.r.debut || (a.id < b.id ? -1 : 1));
  const res: Depassement[] = [];
  for (let i = 0; i < evts.length; ) {
    let j = i;
    const t = evts[i].r.debut;
    while (j < evts.length && evts[j].r.debut === t) {
      score[evts[j].id] += 1;
      j++;
    }
    const bouges = evts.slice(i, j);
    for (let a = 0; a < ids.length; a++) {
      for (let b = a + 1; b < ids.length; b++) {
        const A = ids[a];
        const B = ids[b];
        const s = Math.sign(score[A] - score[B]);
        if (s === 0) continue;
        const cle = `${A}|${B}`;
        const avant = relation.get(cle);
        if (avant !== undefined && avant !== s) {
          const qui = s > 0 ? A : B;
          const ev = bouges.find((x) => x.id === qui);
          if (ev) res.push({ u: ev.r.debut, fin: ev.r.fin, qui, sur: s > 0 ? B : A });
        }
        relation.set(cle, s);
      }
    }
    i = j;
  }
  return res;
}

/** Les rangs à cet instant de la course (séances déjà passées), null pour qui n'a encore rien fait */
export function rangsAuTemps(series: Record<string, readonly Rampe[]>, u: number): Record<string, number | null> {
  const scores = Object.entries(series).map(([id, rs]) => ({ id, score: rs.filter((r) => r.fin <= u + 1e-9).length }));
  const rangs = rangsAvecEgalite(scores);
  const res: Record<string, number | null> = {};
  for (const s of scores) res[s.id] = s.score > 0 ? rangs[s.id] : null;
  return res;
}

/** Les instants où les rangs peuvent changer (fin d'une avancée), sans doublon */
export function instantsRangs(series: Record<string, readonly Rampe[]>): number[] {
  return [...new Set(Object.values(series).flatMap((rs) => rs.map((r) => r.fin)))].sort((a, b) => a - b);
}

// ─── Les figures ───

export type Figure = 'cabre' | 'derapage' | 'ollie' | 'fusee';

/** La figure de chaque véhicule : cabrer pour les deux roues et le cheval, déraper pour les quatre roues */
export function figureDe(v: Vehicule): Figure {
  if (v === 'voiture' || v === 'kart') return 'derapage';
  if (v === 'skate') return 'ollie';
  if (v === 'fusee') return 'fusee';
  return 'cabre';
}

/** Durée d'une figure, en part de la course */
export const DUREE_FIGURE: Record<Figure, number> = { cabre: 0.2, derapage: 0.15, ollie: 0.13, fusee: 0.12 };

/** Un nombre entre 0 et 1 tiré de l'identifiant : toujours le même pour une même personne */
export function hasard01(id: string, sel = 0): number {
  let h = (2166136261 ^ sel) >>> 0;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return (h >>> 0) / 4294967296;
}

/**
 * Les moments des figures d'un coureur : à chacun de ses dépassements (trois au plus), sinon une fois par course
 * à un moment tiré de son identifiant (dans la dernière partie pour un dérapage), pendant qu'il avance.
 * Qui ne bouge pas ne fait pas de figure.
 */
export function momentsFigures(id: string, v: Vehicule, passes: readonly number[], mouvement: readonly Rampe[]): number[] {
  const fig = figureDe(v);
  const D = DUREE_FIGURE[fig];
  const res: number[] = [];
  for (const u of [...passes].sort((a, b) => a - b)) {
    const m = arrondi(Math.min(Math.max(0, u), 1 - D));
    if (res.length < 3 && (!res.length || m - res[res.length - 1] >= D + 0.02)) res.push(m);
  }
  if (res.length || !mouvement.length) return res;
  const h = hasard01(id, 7);
  const cible = fig === 'derapage' ? 0.62 + 0.2 * h : 0.15 + 0.6 * h;
  let meilleure = mouvement[0];
  for (const r of mouvement) if (Math.abs((r.debut + r.fin) / 2 - cible) < Math.abs((meilleure.debut + meilleure.fin) / 2 - cible)) meilleure = r;
  const dedans = Math.min(Math.max(cible, meilleure.debut), Math.max(meilleure.debut, meilleure.fin - 0.02));
  return [arrondi(Math.min(Math.max(0, dedans), 1 - D))];
}

/** Les mouvements d'une figure, de 0 à 1 dans sa durée : [instant, rotation en degrés, montée en points, effet 0 à 1] */
const PROFILS: Record<Exclude<Figure, 'fusee'>, [number, number, number, number][]> = {
  // le nez se lève (rotation autour de la roue arrière), tient, retombe avec un petit rebond
  cabre: [[0, 0, 0, 0], [0.22, -20, -1, 0], [0.68, -18, -1, 0], [0.82, 0, 0, 0], [0.9, -4, 0, 0], [1, 0, 0, 0]],
  // l'arrière chasse de quelques degrés, glisse un peu, fumée derrière
  derapage: [[0, 0, 0, 0], [0.18, 5, 1.5, 0.9], [0.6, 4, 2, 1], [0.85, 0, 0.5, 0.5], [1, 0, 0, 0]],
  // petit saut : la planche monte, bascule, retombe
  ollie: [[0, 0, 0, 0], [0.3, -10, -12, 0], [0.6, 4, -6, 0], [0.84, 0, 0, 0], [0.92, 0, -1.5, 0], [1, 0, 0, 0]],
};

/**
 * Les clés des figures sur toute la course : rotation (degrés, sens de gauche à droite), montée (points) et effet
 * (fumée ou flammes, 0 à 1). La fusée vibre et crache ses flammes tout le long du trajet.
 */
export function clesFigure(fig: Figure, moments: readonly number[]): { rot: Cles; dy: Cles; effet: Cles } {
  const pts: [number, number, number, number][] = [[0, 0, 0, 0]];
  if (fig === 'fusee') {
    let k = 0;
    for (let u = 0.03; u < 0.97; u += 0.04, k++) pts.push([arrondi(u), 0, k % 2 ? 0.7 : -0.7, k % 2 ? 0.55 : 1]);
    pts.push([0.99, 0, 0, 0.3]);
  } else {
    const D = DUREE_FIGURE[fig];
    for (const m of [...moments].sort((a, b) => a - b)) for (const [t, r, y, e] of PROFILS[fig]) pts.push([arrondi(m + t * D), r, y, e]);
  }
  pts.push([1, 0, 0, 0]);
  const canal = (i: 1 | 2 | 3) => nettoyer(pts.map((p) => [p[0], p[i]] as [number, number]).filter((p, j, l) => j === 0 || p[0] > l[j - 1][0] || p[1] !== l[j - 1][1]));
  return { rot: canal(1), dy: canal(2), effet: canal(3) };
}

// ─── La course de démo (Studio) ───

/** Un tirage au hasard qui dépend seulement de la graine */
export function aleatoire(graine: number): () => number {
  let a = graine >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PSEUDOS_DEMO = ['Kaho', 'Ryu', 'Lyesse', 'Nina', 'Malik', 'Sora', 'Inès', 'Hugo', 'Yuna', 'Bilal', 'Lina', 'Kenji', 'Sami', 'Maya', 'Théo', 'Aya', 'Noé', 'Jade', 'Ilyes', 'Emi'];

/**
 * Des coureurs fictifs pour la course de démo : séances au hasard sur la période (entre 6 h et 22 h),
 * toi compris (le premier). Rien n'est lu ni envoyé.
 */
export function tirageDemo(n: number, graine: number, periode: PeriodeCourse, debut: number, fin: number, avatars: readonly string[]): { id: string; pseudo: string; avatar: string; moi: boolean; temps: number[] }[] {
  const rnd = aleatoire(graine * 7919 + n);
  const jours = Math.max(1, Math.round((fin - debut) / 86400000));
  const maxSeances = periode === 'jour' ? 3 : 9;
  const res = [];
  for (let i = 0; i < n; i++) {
    const nb = Math.floor(rnd() * (maxSeances + 1));
    const temps: number[] = [];
    for (let k = 0; k < nb; k++) {
      const jour = Math.floor(rnd() * jours);
      const heure = 6 + rnd() * 16;
      temps.push(Math.round(debut + jour * 86400000 + heure * 3600000));
    }
    res.push({
      id: `demo-${i}`,
      pseudo: i === 0 ? 'Toi' : `${PSEUDOS_DEMO[(i - 1) % PSEUDOS_DEMO.length]}${i > PSEUDOS_DEMO.length ? String(Math.ceil(i / PSEUDOS_DEMO.length)) : ''}`,
      avatar: avatars.length ? avatars[(i * 7 + graine) % avatars.length] : 'kabuto',
      moi: i === 0,
      temps: temps.sort((a, b) => a - b),
    });
  }
  return res;
}
