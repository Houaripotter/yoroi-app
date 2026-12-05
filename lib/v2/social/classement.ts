/**
 * Classements entre amis, étape 1 (5 décembre 2026) : le classement de la semaine ou du mois.
 * Fonctions PURES : elles reçoivent les lignes déjà lues sur le serveur (lignes 'tous' de weekly_stats,
 * filtrées par la RLS : soi et ses amis non bloqués) et les profils, et rangent.
 *
 * Le poids se classe en % (décision de Houari). Les kilos ne s'affichent qu'à côté, et seulement si l'ami les
 * partage (le serveur ne les renvoie pas sinon).
 */

export type Periode = 'semaine' | 'mois';
export type Metrique = 'seances' | 'minutes' | 'regularite' | 'rounds' | 'victoires' | 'poids';

/** Une ligne 'tous' de weekly_stats, telle que renvoyée par le serveur */
export interface LigneServeur {
  user_id: string;
  week_start: string;
  sport: string;
  sessions: number;
  minutes: number;
  sessions_from_device: number;
  rounds: number;
  wins: number;
  losses: number;
  draws: number;
  streak_days: number;
  weight_change_pct: number | string | null;
  weight_change_kg: number | string | null;
  weight_from_scale: boolean;
}

export interface ProfilAmi {
  id: string;
  pseudo: string;
  avatar_key: string;
}

export interface EntreeClassement {
  id: string;
  pseudo: string;
  avatar: string;
  moi: boolean;
  rang: number;
  seances: number;
  minutes: number;
  /** jours entraînés sur la période */
  jours: number;
  rounds: number;
  victoires: number;
  /** variation de poids en % sur la période, null si aucune pesée */
  poidsPct: number | null;
  /** variation en kg, seulement si l'ami la partage sur toutes les semaines pesées */
  poidsKg: number | null;
  /** toutes les pesées de la période viennent d'une balance connectée */
  balance: boolean;
  /** au moins une séance venue d'un appareil */
  appareil: number;
}

function nombre(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function deuxChiffres(n: number): string {
  return String(n).padStart(2, '0');
}

/** Les lundis à lire pour une période. Semaine : le lundi donné. Mois : les lundis du mois de ce lundi. */
export function lundisDeLaPeriode(lundi: string, periode: Periode): string[] {
  if (periode === 'semaine') return [lundi];
  const d = new Date(lundi.slice(0, 10) + 'T12:00:00');
  const annee = d.getFullYear();
  const mois = d.getMonth();
  const premier = new Date(annee, mois, 1, 12);
  const decalage = (8 - premier.getDay()) % 7; // jours jusqu'au premier lundi
  const res: string[] = [];
  for (let j = 1 + decalage; j <= 31; j += 7) {
    const x = new Date(annee, mois, j, 12);
    if (x.getMonth() !== mois) break;
    res.push(`${x.getFullYear()}-${deuxChiffres(x.getMonth() + 1)}-${deuxChiffres(x.getDate())}`);
  }
  return res;
}

const CLE_TRI: Record<Metrique, (e: EntreeClassement) => number | null> = {
  seances: (e) => e.seances,
  minutes: (e) => e.minutes,
  regularite: (e) => e.jours,
  rounds: (e) => e.rounds,
  victoires: (e) => e.victoires,
  // la plus forte baisse d'abord : on classe sur l'opposé
  poids: (e) => (e.poidsPct === null ? null : -e.poidsPct),
};

/**
 * Range les amis (et soi) pour une métrique.
 * Pour le poids, seuls ceux qui ont une pesée sur la période sont classés.
 * À égalité, même rang, puis ordre alphabétique du pseudo.
 */
export function classer(lignes: readonly LigneServeur[], profils: readonly ProfilAmi[], moi: string, metrique: Metrique): EntreeClassement[] {
  const parId = new Map<string, EntreeClassement & { kgPartiel: boolean; pctFacteur: number | null; balanceToutes: boolean; pesees: number }>();
  for (const p of profils) {
    parId.set(p.id, {
      id: p.id,
      pseudo: p.pseudo,
      avatar: p.avatar_key,
      moi: p.id === moi,
      rang: 0,
      seances: 0,
      minutes: 0,
      jours: 0,
      rounds: 0,
      victoires: 0,
      poidsPct: null,
      poidsKg: null,
      balance: false,
      appareil: 0,
      kgPartiel: false,
      pctFacteur: null,
      balanceToutes: true,
      pesees: 0,
    });
  }
  for (const l of lignes) {
    if (l.sport !== 'tous') continue;
    const e = parId.get(l.user_id);
    if (!e) continue;
    e.seances += Number(l.sessions) || 0;
    e.minutes += Number(l.minutes) || 0;
    e.jours += Number(l.streak_days) || 0;
    e.rounds += Number(l.rounds) || 0;
    e.victoires += Number(l.wins) || 0;
    e.appareil += Number(l.sessions_from_device) || 0;
    const pct = nombre(l.weight_change_pct);
    if (pct !== null) {
      // les % de plusieurs semaines se composent : (1 + a)(1 + b) - 1
      e.pctFacteur = (e.pctFacteur ?? 1) * (1 + pct / 100);
      e.pesees += 1;
      if (!l.weight_from_scale) e.balanceToutes = false;
      const kg = nombre(l.weight_change_kg);
      if (kg === null) e.kgPartiel = true;
      else e.poidsKg = Math.round(((e.poidsKg ?? 0) + kg) * 10) / 10;
    }
  }
  const entrees: EntreeClassement[] = [...parId.values()].map(({ kgPartiel, pctFacteur, balanceToutes, pesees, ...e }) => {
    const poidsPct = pctFacteur === null ? null : Math.round((pctFacteur - 1) * 1000) / 10;
    return {
      ...e,
      poidsPct: poidsPct === null ? null : Object.is(poidsPct, -0) ? 0 : poidsPct,
      poidsKg: pctFacteur === null || kgPartiel ? null : e.poidsKg,
      balance: pesees > 0 && balanceToutes,
    };
  });

  const cle = CLE_TRI[metrique];
  const classes = entrees
    .filter((e) => cle(e) !== null)
    .sort((a, b) => (cle(b) as number) - (cle(a) as number) || a.pseudo.localeCompare(b.pseudo));
  let rang = 0;
  let precedente: number | null = null;
  classes.forEach((e, i) => {
    const v = cle(e) as number;
    if (precedente === null || v !== precedente) rang = i + 1;
    e.rang = rang;
    precedente = v;
  });
  return classes;
}
