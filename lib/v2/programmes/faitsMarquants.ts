/**
 * 30 novembre 2026 (coach) : le mot du coach tiré de tes vrais chiffres, à la fin de la séance.
 * Un message général motive moins qu'un retour précis sur ce que tu viens de faire : on cherche d'abord un progrès
 * réel de la séance du jour (charge ou répétitions en plus sur un exercice), puis ta régularité (semaines d'affilée
 * avec au moins une séance). Rien de trouvé : null, et le mot général du coach reste (coach.ts, motApresSeance).
 * Données pures, testées dans __tests__/unit/faitsMarquants.test.ts. Rien ne sort du téléphone.
 */
import { traduire } from '@/lib/i18n/tr';
import { niveauSerie } from './fatigue';
import { seancesDeLExo } from './progression';

type Seances = Parameters<typeof seancesDeLExo>[0];

const jourIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const kg = (v: number) => (Math.round(v * 10) / 10).toString().replace('.', ',');

/** Le lundi de la semaine d'une date (AAAA-MM-JJ) */
function lundi(iso: string): string {
  const d = new Date(iso.slice(0, 10) + 'T12:00:00');
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return jourIso(d);
}

/** Semaines d'affilée, celle d'aujourd'hui comprise, avec au moins une séance */
export function semainesDAffilee(trainings: Seances, aujourdhui = new Date()): number {
  const semaines = new Set(trainings.filter((t) => typeof t?.date === 'string').map((t) => lundi(t.date)));
  let n = 0;
  const d = new Date(lundi(jourIso(aujourdhui)) + 'T12:00:00');
  while (semaines.has(jourIso(d))) {
    n += 1;
    d.setDate(d.getDate() - 7);
  }
  return n;
}

export type Progres = { nom: string; avant: { weight: number; reps: number }; maintenant: { weight: number; reps: number } };

/** Le plus beau progrès de la séance du jour : la meilleure série d'un exercice comparée à la fois d'avant */
export function progresDuJour(trainings: Seances, aujourdhui = new Date()): Progres | null {
  const auj = jourIso(aujourdhui);
  const duJour = trainings.filter((t) => typeof t?.date === 'string' && t.date.slice(0, 10) === auj);
  let meilleur: (Progres & { gain: number }) | null = null;
  for (const t of duJour) {
    for (const e of t.exercises ?? []) {
      if (!e?.name) continue;
      const [ce, avant] = seancesDeLExo(trainings, e.name, 2);
      if (!ce || !avant) continue;
      const top = (s: { weight: number; reps: number }[]) => s.reduce((m, x) => (niveauSerie(x.weight, x.reps) > niveauSerie(m.weight, m.reps) ? x : m), s[0]);
      const a = top(avant);
      const b = top(ce);
      const na = niveauSerie(a.weight, a.reps);
      const nb = niveauSerie(b.weight, b.reps);
      if (!(na > 0) || nb <= na) continue;
      const gain = nb / na - 1;
      if (!meilleur || gain > meilleur.gain) meilleur = { nom: e.name, avant: a, maintenant: b, gain };
    }
  }
  if (!meilleur) return null;
  const { gain: _g, ...p } = meilleur;
  return p;
}

/** Le mot du coach tiré de tes chiffres, ou null */
export function motChiffre(trainings: Seances, nomFr: (n: string) => string, aujourdhui = new Date()): string | null {
  const p = progresDuJour(trainings, aujourdhui);
  if (p) {
    const nom = nomFr(p.nom);
    if (p.maintenant.weight > p.avant.weight) return traduire('Tu as monté {0} : {1} kg aujourd’hui, contre {2} kg la dernière fois. C’est ça, progresser.', nom, kg(p.maintenant.weight), kg(p.avant.weight));
    return traduire('{0} : {1} répétitions à {2} kg, une de mieux que la dernière fois au moins. Le progrès est là.', nom, p.maintenant.reps, kg(p.maintenant.weight));
  }
  const s = semainesDAffilee(trainings, aujourdhui);
  if (s >= 3) return traduire('{0} semaines d’affilée sans en rater une. La régularité, c’est ce qui fait le résultat.', s);
  return null;
}
