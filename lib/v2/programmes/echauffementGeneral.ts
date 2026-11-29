/**
 * 30 novembre 2026 (coach) : l'échauffement général de 5 minutes avant une séance de musculation.
 * S'échauffer améliore la performance de la séance (fradkin2010). D'abord ce bloc, qui chauffe le corps et ouvre
 * les articulations du jour, puis les séries de montée en charge du premier exercice (echauffement.ts).
 * Les mouvements suivent les muscles du jour : haut du corps, bas du corps, ou corps entier.
 * Données pures, testées dans __tests__/unit/echauffementGeneral.test.ts.
 */
import type { JourProgramme } from './types';

export type MouvementEchauffement = { nom: string; dose: string };
export type EchauffementGeneral = { minutes: number; mouvements: MouvementEchauffement[]; sources: string[] };

const HAUT_MUSCLES = ['pectoraux', 'dos', 'epaules', 'biceps', 'triceps', 'avant_bras'];
const BAS_MUSCLES = ['jambes', 'fessiers', 'mollets', 'quadriceps', 'ischios'];

const M = {
  bras: { nom: 'Moulinets des bras', dose: '20 secondes dans chaque sens' },
  elastique: { nom: 'Élastique écarté devant la poitrine', dose: '15 fois' },
  scapula: { nom: 'Pompes scapulaires', dose: '10 fois' },
  inchworm: { nom: 'Inchworm, marcher les mains jusqu’à la planche', dose: '5 fois' },
  fente: { nom: 'Fente avec rotation du buste', dose: '3 de chaque côté' },
  jambe: { nom: 'Balancés de jambe', dose: '10 de chaque côté' },
  hanches: { nom: 'Cercles de hanches', dose: '10 dans chaque sens' },
  squat: { nom: 'Squat au poids du corps', dose: '10 fois' },
} satisfies Record<string, MouvementEchauffement>;

/** L'échauffement d'un jour de musculation, ou null pour un jour de cardio, de rounds ou de mobilité */
export function echauffementDuJour(jour: Pick<JourProgramme, 'muscles' | 'exos'>): EchauffementGeneral | null {
  if (!jour.exos.length) return null;
  const haut = jour.muscles.some((m) => HAUT_MUSCLES.includes(m));
  const bas = jour.muscles.some((m) => BAS_MUSCLES.includes(m));
  const mouvements = haut && !bas
    ? [M.bras, M.elastique, M.scapula, M.inchworm, M.fente]
    : bas && !haut
      ? [M.jambe, M.hanches, M.fente, M.inchworm, M.squat]
      : [M.bras, M.jambe, M.fente, M.inchworm, M.squat];
  return { minutes: 5, mouvements, sources: ['fradkin2010'] };
}
