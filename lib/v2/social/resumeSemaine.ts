/**
 * Classements entre amis, étape 1 (5 décembre 2026) : le résumé d'une semaine, calculé sur le téléphone.
 *
 * Fonction PURE : aucune lecture de base, aucun réseau. Elle reçoit les séances et les pesées locales
 * et renvoie exactement les lignes que submit_week accepte (supabase/migrations/20261205120200_...).
 *
 * Ce qui sort d'ici, et rien d'autre :
 *  - par sport : séances, minutes, séances venues d'un appareil, rounds, victoires, défaites, nuls, jours entraînés ;
 *  - une ligne « tous » : la somme des sports, les jours entraînés de la semaine, la variation de poids en %
 *    SEULEMENT avec le consentement exprès au poids (donnée de santé), les kilos de variation SEULEMENT si
 *    l'utilisateur les partage en plus, et si la pesée vient d'une balance connectée.
 * Jamais le poids lui même, jamais une note, un exercice, un nom de partenaire.
 *
 * Réutilise :
 *  - le découpage par semaine de lib/ghostLeaderboardService.ts, mais avec le lundi local (lib/v2/trainingWeek.ts
 *    mondayOf), plus sûr qu'un numéro de semaine ;
 *  - la lecture des rounds et des résultats de app/sparring-ranking.tsx (lib/v2/combat/rounds.ts : un round compte
 *    s'il est noté, son résultat win, loss ou draw) ;
 *  - sync_uid de lib/peerSyncService.ts : une séance présente deux fois (synchro entre appareils, import Santé)
 *    ne compte qu'une fois.
 */

/** Les plafonds du serveur (contraintes de public.weekly_stats). Une valeur au dessus serait refusée. */
export const PLAFONDS = { seances: 21, minutes: 3000, rounds: 300, jours: 7, poidsPct: 5, poidsKg: 10, sports: 12 } as const;

/** Une séance telle que lue dans SQLite (sous ensemble de Training de lib/database.ts) */
export interface SeancePourResume {
  id?: number;
  sport?: string | null;
  date: string;
  duration_minutes?: number | null;
  duration?: number | null;
  rounds?: number | null;
  combat_rounds?: unknown;
  source?: string | null;
  healthkit_uuid?: string | null;
  sync_uid?: string | null;
}

/** Une pesée telle que lue dans SQLite (sous ensemble de Weight) */
export interface PeseePourResume {
  id?: number;
  weight: number;
  date: string;
  source?: string | null;
}

/** Une ligne envoyée à submit_week. Les noms suivent les colonnes du serveur. */
export interface LigneSemaine {
  sport: string;
  sessions: number;
  minutes: number;
  sessions_from_device: number;
  rounds: number;
  wins: number;
  losses: number;
  draws: number;
  streak_days: number;
  weight_change_pct?: number | null;
  weight_change_kg?: number | null;
  weight_from_scale?: boolean;
}

export interface ResumeSemaine {
  /** le lundi de la semaine, 'AAAA-MM-JJ' */
  lundi: string;
  /** la ligne 'tous' d'abord, puis un sport par ligne, du plus pratiqué au moins pratiqué */
  lignes: LigneSemaine[];
}

const ISO = /^\d{4}-\d{2}-\d{2}/;

function deuxChiffres(n: number): string {
  return String(n).padStart(2, '0');
}

/** Le lundi de la semaine d'une date locale 'AAAA-MM-JJ' (même règle que mondayOf de lib/v2/trainingWeek.ts) */
export function lundiDe(iso: string): string {
  const d = new Date(iso.slice(0, 10) + 'T12:00:00');
  const decalage = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - decalage);
  return `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;
}

/** La date locale d'un objet Date, 'AAAA-MM-JJ' */
export function dateLocale(d: Date): string {
  return `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;
}

/** Ajoute n jours à une date 'AAAA-MM-JJ' */
export function ajouterJours(iso: string, n: number): string {
  const d = new Date(iso.slice(0, 10) + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return dateLocale(d);
}

/** L'identifiant de sport envoyé : le premier sport de la séance, en minuscules, lettres, chiffres et tiret bas */
export function cleSport(sport: string | null | undefined): string {
  const premier = (sport ?? '').split(',')[0].trim().toLowerCase();
  const propre = premier
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (propre.length < 2 || propre === 'tous') return 'autre';
  return propre;
}

/** Les rounds notés d'une séance (combat_rounds en tableau ou en texte JSON) */
function roundsNotes(v: unknown): { result?: unknown }[] {
  let brut: unknown = v;
  if (typeof brut === 'string') {
    try {
      brut = JSON.parse(brut);
    } catch {
      return [];
    }
  }
  return Array.isArray(brut) ? (brut.filter((r) => r && typeof r === 'object') as { result?: unknown }[]) : [];
}

const APPAREIL = /apple|health|sante|santé|watch|montre|garmin|samsung|fitbit|polar|suunto|coros|wahoo|whoop|oura|withings|strava|appareil|healthkit/i;

/** Vrai si la séance vient d'un appareil (Apple Santé, Health Connect, montre) et non d'une saisie */
export function seanceDAppareil(s: SeancePourResume): boolean {
  if (s.healthkit_uuid) return true;
  return !!s.source && APPAREIL.test(s.source);
}

const BALANCE = /apple|health|sante|santé|healthkit|health_connect|appareil|withings|garmin|tanita|renpho|xiaomi|omron|eufy|fitbit|polar|bluetooth|connect/i;

/** Vrai si la pesée vient d'une balance connectée ou d'Apple Santé, pas d'une saisie ni d'une photo */
export function peseeDeBalance(p: PeseePourResume | null | undefined): boolean {
  return !!p?.source && BALANCE.test(p.source);
}

/** Une décimale, sans -0 */
function uneDecimale(n: number): number {
  const r = Math.round(n * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
}

function entier(n: unknown, max: number): number {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return 0;
  return Math.min(Math.round(v), max);
}

/**
 * La variation de poids de la semaine.
 * Fin : la dernière pesée de la semaine. Référence : la dernière pesée AVANT la semaine (14 jours au plus),
 * sinon la première pesée de la semaine faite un autre jour. Plus de 5 % : rien n'est envoyé (erreur de saisie
 * probable, et le serveur refuserait).
 */
export function variationPoids(
  pesees: readonly PeseePourResume[],
  lundi: string,
  partagerKilos: boolean,
): { pct: number | null; kg: number | null; balance: boolean } {
  const dimanche = ajouterJours(lundi, 6);
  const debutRef = ajouterJours(lundi, -14);
  const valides = pesees
    .filter((p) => p && Number.isFinite(p.weight) && p.weight > 20 && p.weight < 400 && ISO.test(p.date ?? ''))
    .map((p) => ({ ...p, jour: p.date.slice(0, 10) }))
    .sort((a, b) => (a.jour === b.jour ? (a.id ?? 0) - (b.id ?? 0) : a.jour < b.jour ? -1 : 1));
  const semaine = valides.filter((p) => p.jour >= lundi && p.jour <= dimanche);
  if (semaine.length === 0) return { pct: null, kg: null, balance: false };
  const fin = semaine[semaine.length - 1];
  const avant = valides.filter((p) => p.jour >= debutRef && p.jour < lundi);
  const ref = avant.length > 0 ? avant[avant.length - 1] : semaine.find((p) => p.jour !== fin.jour) ?? null;
  if (!ref) return { pct: null, kg: null, balance: false };
  const pct = uneDecimale(((fin.weight - ref.weight) / ref.weight) * 100);
  if (Math.abs(pct) > PLAFONDS.poidsPct) return { pct: null, kg: null, balance: false };
  const kgBrut = uneDecimale(fin.weight - ref.weight);
  const kg = partagerKilos && Math.abs(kgBrut) <= PLAFONDS.poidsKg ? kgBrut : null;
  return { pct, kg, balance: peseeDeBalance(fin) && peseeDeBalance(ref) };
}

interface Cumul {
  sessions: number;
  minutes: number;
  appareil: number;
  rounds: number;
  wins: number;
  losses: number;
  draws: number;
  jours: Set<string>;
}

function vide(): Cumul {
  return { sessions: 0, minutes: 0, appareil: 0, rounds: 0, wins: 0, losses: 0, draws: 0, jours: new Set() };
}

/** Retire `exces` d'une valeur, en commençant par les sports qui en ont le plus */
function rogner(cumuls: Cumul[], champ: 'sessions' | 'minutes' | 'rounds', plafond: number): void {
  let exces = cumuls.reduce((s, c) => s + c[champ], 0) - plafond;
  if (exces <= 0) return;
  const tries = [...cumuls].sort((a, b) => b[champ] - a[champ]);
  for (const c of tries) {
    if (exces <= 0) break;
    const retrait = Math.min(exces, c[champ]);
    c[champ] -= retrait;
    exces -= retrait;
  }
}

/** Remet chaque sport en cohérence après un rognage : résultats au plus égaux aux rounds, appareil au plus égal aux séances */
function remettreEnCoherence(c: Cumul): void {
  let trop = c.wins + c.losses + c.draws - c.rounds;
  // les victoires d'abord : un plafond ne doit jamais avantager
  for (const champ of ['wins', 'draws', 'losses'] as const) {
    if (trop <= 0) break;
    const retrait = Math.min(trop, c[champ]);
    c[champ] -= retrait;
    trop -= retrait;
  }
  c.appareil = Math.min(c.appareil, c.sessions);
}

/** Ce que l'utilisateur a accepté de partager sur son poids */
export interface PartagePoids {
  /** consentement exprès au partage de la variation de poids en % (éteint par défaut) */
  poids: boolean;
  /** « Afficher mes kilos à mes amis » (éteint par défaut, n'a d'effet qu'avec poids) */
  kilos: boolean;
}

/**
 * Le résumé d'une semaine.
 * @param seances toutes les séances locales (au moins celles de la semaine et des 14 jours d'avant)
 * @param pesees les pesées locales
 * @param lundi le lundi de la semaine, 'AAAA-MM-JJ'
 * @param partage ce que l'utilisateur partage de son poids
 */
export function resumeSemaine(
  seances: readonly SeancePourResume[],
  pesees: readonly PeseePourResume[],
  lundi: string,
  partage: PartagePoids,
): ResumeSemaine {
  const lundiPropre = lundiDe(lundi);
  const dimanche = ajouterJours(lundiPropre, 6);
  const parSport = new Map<string, Cumul>();
  const vues = new Set<string>();

  for (const s of seances) {
    if (!s || !ISO.test(s.date ?? '')) continue;
    const jour = s.date.slice(0, 10);
    if (jour < lundiPropre || jour > dimanche) continue;
    // une séance présente deux fois (synchro, import) ne compte qu'une fois
    const cle = s.sync_uid ? `u:${s.sync_uid}` : s.healthkit_uuid ? `h:${s.healthkit_uuid}` : s.id != null ? `i:${s.id}` : null;
    if (cle) {
      if (vues.has(cle)) continue;
      vues.add(cle);
    }
    const sport = cleSport(s.sport);
    const c = parSport.get(sport) ?? vide();
    c.sessions += 1;
    // une séance compte au plus 10 heures
    c.minutes += entier(s.duration_minutes ?? s.duration, 600);
    if (seanceDAppareil(s)) c.appareil += 1;
    const notes = roundsNotes(s.combat_rounds);
    c.rounds += Math.max(entier(s.rounds, PLAFONDS.rounds), notes.length);
    for (const r of notes) {
      if (r.result === 'win') c.wins += 1;
      else if (r.result === 'loss') c.losses += 1;
      else if (r.result === 'draw') c.draws += 1;
    }
    c.jours.add(jour);
    parSport.set(sport, c);
  }

  // au plus 12 sports : les moins pratiqués sont regroupés dans « autre »
  let sports = [...parSport.entries()].sort((a, b) => b[1].sessions - a[1].sessions || b[1].minutes - a[1].minutes || (a[0] < b[0] ? -1 : 1));
  if (sports.length > PLAFONDS.sports) {
    const gardes = sports.slice(0, PLAFONDS.sports - 1).filter(([k]) => k !== 'autre');
    const autre = vide();
    for (const [k, c] of sports) {
      if (gardes.some(([g]) => g === k)) continue;
      autre.sessions += c.sessions;
      autre.minutes += c.minutes;
      autre.appareil += c.appareil;
      autre.rounds += c.rounds;
      autre.wins += c.wins;
      autre.losses += c.losses;
      autre.draws += c.draws;
      c.jours.forEach((j) => autre.jours.add(j));
    }
    sports = [...gardes, ['autre', autre] as [string, Cumul]];
  }

  // plafonds du serveur, sport par sport puis sur le total
  const cumuls = sports.map(([, c]) => c);
  for (const c of cumuls) {
    c.sessions = Math.min(c.sessions, PLAFONDS.seances);
    c.minutes = Math.min(c.minutes, PLAFONDS.minutes);
    c.rounds = Math.min(c.rounds, PLAFONDS.rounds);
  }
  rogner(cumuls, 'sessions', PLAFONDS.seances);
  rogner(cumuls, 'minutes', PLAFONDS.minutes);
  rogner(cumuls, 'rounds', PLAFONDS.rounds);
  cumuls.forEach(remettreEnCoherence);

  const tousJours = new Set<string>();
  cumuls.forEach((c) => c.jours.forEach((j) => tousJours.add(j)));

  const lignesSports: LigneSemaine[] = sports.map(([sport, c]) => ({
    sport,
    sessions: c.sessions,
    minutes: c.minutes,
    sessions_from_device: c.appareil,
    rounds: c.rounds,
    wins: c.wins,
    losses: c.losses,
    draws: c.draws,
    streak_days: Math.min(c.jours.size, PLAFONDS.jours),
  }));

  const somme = (champ: keyof Pick<LigneSemaine, 'sessions' | 'minutes' | 'sessions_from_device' | 'rounds' | 'wins' | 'losses' | 'draws'>) =>
    lignesSports.reduce((s, l) => s + l[champ], 0);

  // sans consentement au poids, aucun chiffre de poids ne sort, même pas le %
  const poids = partage.poids ? variationPoids(pesees, lundiPropre, partage.kilos) : { pct: null, kg: null, balance: false };
  const tous: LigneSemaine = {
    sport: 'tous',
    sessions: somme('sessions'),
    minutes: somme('minutes'),
    sessions_from_device: somme('sessions_from_device'),
    rounds: somme('rounds'),
    wins: somme('wins'),
    losses: somme('losses'),
    draws: somme('draws'),
    streak_days: Math.min(tousJours.size, PLAFONDS.jours),
    weight_change_pct: poids.pct,
    weight_change_kg: poids.kg,
    weight_from_scale: poids.balance,
  };

  return { lundi: lundiPropre, lignes: [tous, ...lignesSports] };
}
