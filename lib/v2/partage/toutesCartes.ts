/**
 * Un seul écran de partage (8 décembre 2026, Houari : « quand je finis une séance ou que je touche Partager, je veux
 * voir toutes les cartes possibles pour cette séance, au même endroit, rien de caché »).
 * Logique pure, sans composant : le vrai nom du sport (jamais « Autre »), la meilleure série d'un exercice
 * (comme Hevy : « Développé couché  80 kg × 6 ») et l'ordre des cartes de l'écran Partager.
 */
import { getSportName } from '@/lib/sports';
import { LANG, LANGUES_INFO, traduire } from '@/lib/i18n/tr';

/** Les noms qui ne disent rien du sport : jamais affichés sur une carte */
const SANS_NOM = new Set(['', 'autre', 'other', 'unknown', 'inconnu']);
const vide = (s: string) => SANS_NOM.has(s.trim().toLowerCase());

/** « hiit_maison » : « Hiit maison » (un sport importé que l'app ne connaît pas garde son nom) */
function joli(id: string): string {
  const t = id.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}

/**
 * Le vrai nom du sport d'une séance. Un sport inconnu de l'app garde son nom lisible, « autre » laisse la place
 * au repli (le type de séance, par exemple), et en dernier recours « Séance ». Jamais « Autre ».
 */
export function nomVraiSport(sport: string | null | undefined, repli?: string | null): string {
  const noms = String(sport ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => !vide(s))
    .map((s) => {
      const n = getSportName(s);
      return n && !vide(n) ? traduire(n) : joli(s);
    })
    .filter((n) => n && !vide(n));
  if (noms.length) return noms.join(traduire(' et '));
  const r = String(repli ?? '').trim();
  return r && !vide(r) ? r : traduire('Séance');
}

export type Serie = { weight: number; reps: number };
export type MeilleureSerie = { poids: number; reps: number };

/**
 * La meilleure série d'un exercice : la plus lourde, et à charge égale celle qui a le plus de répétitions.
 * Au poids du corps (aucune charge) : celle qui a le plus de répétitions. null sans série faite.
 */
export function meilleureSerie(series: Serie[]): MeilleureSerie | null {
  const faites = series.filter((s) => Number.isFinite(s.reps) && s.reps > 0);
  if (!faites.length) return null;
  let m = faites[0];
  for (const s of faites.slice(1)) {
    const pm = Math.max(0, m.weight || 0);
    const ps = Math.max(0, s.weight || 0);
    if (ps > pm || (ps === pm && s.reps > m.reps)) m = s;
  }
  return { poids: Math.max(0, m.weight || 0), reps: m.reps };
}

/** « 80 kg × 6 », « 82,5 kg × 5 », au poids du corps ou charges cachées : « × 12 » */
export function texteSerie(m: MeilleureSerie, cacher = false): string {
  if (m.poids > 0 && !cacher) {
    const p = String(Math.round(m.poids * 10) / 10).replace('.', LANGUES_INFO[LANG].decimal);
    return `${p} kg × ${m.reps}`;
  }
  return `× ${m.reps}`;
}

/** Les trois parties de l'écran Partager, dans cet ordre */
export type SectionPartage = 'seance' | 'records' | 'autour';
export const ORDRE_SECTIONS: SectionPartage[] = ['seance', 'records', 'autour'];

/**
 * L'ordre des cartes de la séance. Avec des exercices, d'abord la liste de la séance (comme Hevy), puis les muscles,
 * les cartes du moteur (muscles travaillés...), l'équivalent en objets, puis les autres. Sans exercice (foot, JJB,
 * marche d'Apple Santé), les cartes du sport d'abord (durée, distance, cardio, parcours), puis le reste.
 * La carte Record des cartes classiques va dans la partie Records.
 */
const ORDRE_CLASSIQUES = ['liste', 'muscles', 'equivalent', 'chiffres', 'complete', 'radar', 'semaine', 'grille'];

export function ordreSeance(classiques: string[], familles: string[], avecExercices: boolean): string[] {
  const c = ORDRE_CLASSIQUES.filter((k) => classiques.includes(k)).map((k) => `c:${k}`);
  const m = familles.map((f) => `m:${f}`);
  if (!avecExercices) return [...m, ...c];
  const tete: string[] = c.filter((k) => k === 'c:liste' || k === 'c:muscles');
  const reste = c.filter((k) => !tete.includes(k));
  return [...tete, ...m, ...reste];
}

export type PlanPartage = { section: SectionPartage; cles: string[] }[];

/** Le plan de l'écran : chaque partie avec ses cartes ; une partie vide n'est pas montrée (aucun record : pas de Records) */
export function planDesCartes(e: { classiques: string[]; familles: string[]; avecExercices: boolean; records: string[]; autour: string[] }): PlanPartage {
  const records = [...(e.classiques.includes('record') ? ['c:record'] : []), ...e.records];
  const plan: PlanPartage = [
    { section: 'seance', cles: ordreSeance(e.classiques, e.familles, e.avecExercices) },
    { section: 'records', cles: records },
    { section: 'autour', cles: e.autour },
  ];
  return plan.filter((p) => p.cles.length > 0);
}
