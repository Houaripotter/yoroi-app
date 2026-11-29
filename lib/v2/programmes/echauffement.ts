/**
 * L'échauffement guidé (29 novembre 2026, audit du coach). S'échauffer améliore la performance dans la plupart des
 * études (fradkin2010). Avant le premier gros exercice d'une séance de programme, YOROI ajoute des séries de montée
 * en charge, marquées « échauffement » : elles ne comptent ni dans la progression (progression.ts), ni dans le tonnage,
 * ni dans les records. Les pourcentages sont un choix de coach courant, pas un protocole publié : 50 % x 8, 70 % x 5,
 * 85 % x 2 pour une charge lourde, moins de séries pour une charge légère. Données pures, testées dans
 * __tests__/unit/echauffement.test.ts.
 */
import { pasDeCharge } from './progression';

export type SerieEchauffement = { weight: number; reps: number };

/** Barre olympique vide : on ne descend pas en dessous pour un exercice à la barre */
const BARRE = 20;

export function seriesEchauffement(nom: string, chargeTravail: number, repsMax: number): SerieEchauffement[] {
  const w = Number(chargeTravail) || 0;
  if (w <= 0 || repsMax > 12) return [];
  const pas = pasDeCharge(nom);
  const plan: [number, number][] = w >= 60 ? [[0.5, 8], [0.7, 5], [0.85, 2]] : w >= 30 ? [[0.5, 8], [0.75, 4]] : w >= 10 ? [[0.5, 8]] : [];
  const barre = pas === 2.5 && /barre|barbell|squat barre|deadlift|souleve|front squat|militaire|bench/i.test(nom.normalize('NFD').replace(/[̀-ͯ]/g, ''));
  const out: SerieEchauffement[] = [];
  for (const [pct, reps] of plan) {
    let kg = Math.round((w * pct) / pas) * pas;
    if (barre) kg = Math.max(BARRE, kg);
    if (kg <= 0 || kg >= w) continue;
    if (out.some((s) => s.weight === kg)) continue;
    out.push({ weight: kg, reps });
  }
  return out;
}

/** La phrase d'échauffement général, avant la première série */
export const ECHAUFFEMENT_GENERAL = '5 minutes de cardio facile, puis quelques cercles de bras, de hanches et des balanciers de jambes. Ensuite, les séries d’échauffement du premier exercice.';
