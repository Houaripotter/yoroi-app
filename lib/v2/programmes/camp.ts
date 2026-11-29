/**
 * Le camp de combat (29 novembre 2026, audit du coach). Houari : « je veux vraiment faire la différence avec les autres
 * applications ». Aucune grande app d'entraînement ne cale la préparation sur la date d'un combat : YOROI le fait, avec les
 * compétitions que tu notes déjà dans l'app (lib/database.ts, Competition).
 *
 * Le camp dure 8 semaines et se compte à rebours depuis la date du combat (la semaine 8 contient le combat) :
 *  - semaines 1 à 3, base : force et endurance de fond, les séances de club gardent la priorité (james2016) ;
 *  - semaines 4 à 6, spécifique : la force se maintient, le cardio prend le format des rounds (slimani2017, davis2014) ;
 *  - semaines 7 et 8, affûtage : moitié moins de séries, même charge, cardio court et vif. Deux semaines avec 41 à 60 %
 *    de volume en moins en gardant l'intensité, c'est l'affûtage qui marche le mieux (bosquet2007).
 * Plus de 8 semaines avant le combat : tu restes en base jusqu'au début du compte à rebours.
 *
 * Le poids de forme : si la compétition a un poids maximum, YOROI compare ton poids et le temps qui reste. Une perte
 * d'environ 0,7 % du poids par semaine a gardé force et muscle, le double non (garthe2011). La perte rapide juste avant
 * la pesée coûte en performance (reale2017). Les seuils 0,7 et 1 % par semaine sont des repères de YOROI tirés de ces
 * études. Jamais de conseil de déshydratation. Données pures, testées dans __tests__/unit/camp.test.ts.
 */
export const SEMAINES_CAMP = 8;

export type PhaseCamp = 'base' | 'specifique' | 'affutage' | 'apres';

export type CompetitionVue = { id?: number; nom: string; date: string; sport?: string | null; poids_max?: number | null; statut?: string | null };

const jour = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`);
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Jours avant le combat (0 le jour même, négatif après) */
export function joursAvant(dateCombat: string, aujourdhui: string): number {
  return Math.round((jour(dateCombat).getTime() - jour(aujourdhui).getTime()) / 86400000);
}

/** La semaine du camp (1 à 8), comptée à rebours : la semaine 8 contient le combat. Plus tôt : 1. Après : 9 */
export function semaineDuCamp(dateCombat: string, aujourdhui: string): number {
  const j = joursAvant(dateCombat, aujourdhui);
  if (j < 0) return SEMAINES_CAMP + 1;
  return Math.max(1, SEMAINES_CAMP - Math.floor(j / 7));
}

export function phaseDuCamp(semaine: number): PhaseCamp {
  if (semaine > SEMAINES_CAMP) return 'apres';
  if (semaine >= SEMAINES_CAMP - 1) return 'affutage';
  if (semaine >= 4) return 'specifique';
  return 'base';
}

export const LIBELLE_PHASE: Record<PhaseCamp, string> = {
  base: 'Base : force et endurance',
  specifique: 'Spécifique : le cardio au format des rounds',
  affutage: 'Affûtage : moins de volume, même intensité',
  apres: 'Combat passé',
};

/** La prochaine compétition à venir (aujourd'hui compris), la plus proche */
export function prochaineCompetition(liste: readonly CompetitionVue[], aujourdhui: string): CompetitionVue | null {
  const a = liste
    .filter((c) => c && /^\d{4}-\d{2}-\d{2}/.test(String(c.date)) && c.statut !== 'termine' && joursAvant(c.date, aujourdhui) >= 0)
    .sort((x, y) => (x.date < y.date ? -1 : 1));
  return a[0] ?? null;
}

/** Un camp a du sens à partir de 14 jours avant le combat (au moins l'affûtage) */
export function campPossible(c: CompetitionVue, aujourdhui: string): boolean {
  return joursAvant(c.date, aujourdhui) >= 14;
}

export type VerdictPoids = 'deja' | 'serein' | 'tenable' | 'trop_rapide';
export type PoidsDeForme = { verdict: VerdictPoids; aPerdreKg: number; pctParSemaine: number; texte: string; sources: string[] };

export function poidsDeForme(o: { poidsKg: number; poidsMaxKg: number; joursRestants: number }): PoidsDeForme | null {
  const { poidsKg, poidsMaxKg, joursRestants } = o;
  if (!(poidsKg > 0) || !(poidsMaxKg > 0) || joursRestants < 1) return null;
  const aPerdre = Math.round((poidsKg - poidsMaxKg) * 10) / 10;
  if (aPerdre <= 0) {
    return { verdict: 'deja', aPerdreKg: 0, pctParSemaine: 0, texte: 'Tu es déjà dans ta catégorie : garde ton poids, mange pour t’entraîner.', sources: ['reale2017'] };
  }
  const semaines = Math.max(1, joursRestants / 7);
  const pct = Math.round(((aPerdre / poidsKg) * 100 / semaines) * 10) / 10;
  if (pct <= 0.7) return { verdict: 'serein', aPerdreKg: aPerdre, pctParSemaine: pct, texte: 'Rythme serein : à ce rythme, la force et le muscle se gardent.', sources: ['garthe2011'] };
  if (pct <= 1) return { verdict: 'tenable', aPerdreKg: aPerdre, pctParSemaine: pct, texte: 'Rythme tenable, sans marge : commence maintenant et pèse toi chaque matin.', sources: ['garthe2011'] };
  return {
    verdict: 'trop_rapide',
    aPerdreKg: aPerdre,
    pctParSemaine: pct,
    texte: 'Trop rapide : tu perdrais de la force et du muscle. Parles en à ton coach, ou vise la catégorie au dessus. Ne compte pas sur la déshydratation avant la pesée.',
    sources: ['garthe2011', 'reale2017'],
  };
}

/** « J-23 » */
export function compteARebours(dateCombat: string, aujourdhui: string): string {
  const j = joursAvant(dateCombat, aujourdhui);
  return j <= 0 ? 'J' : `J-${j}`;
}

export { iso as isoCamp };
