/**
 * 6 décembre 2026 (Houari : « l'échauffement à part, ciblé sur les exercices du jour avec ses minutes, et à la fin
 * des étirements avec la technique ») : les deux étapes de la séance en direct.
 *  1. Avant : l'échauffement général de 5 minutes (echauffementGeneral.ts), choisi d'après les muscles des exercices
 *     de la séance. S'échauffer améliore la performance (Fradkin 2010). Les séries de montée en charge du premier
 *     exercice restent ensuite, comme avant.
 *  2. Après : 30 secondes d'étirement tenu par muscle travaillé, pour la souplesse et le retour au calme. Honnête :
 *     s'étirer ne fait presque rien contre les courbatures (Herbert 2011) ; après l'effort, ça ne gêne rien (Behm 2016).
 * Données pures, testées dans __tests__/unit/etapesSeance.test.ts.
 */
import { echauffementDuJour } from './echauffementGeneral';
import type { EchauffementGeneral } from './echauffementGeneral';

export type Etirement = { nom: string; technique: string; dose: string; exo: string; zone: string };
export type Etirements = { minutes: number; etirements: Etirement[]; sources: string[] };

const sansAccent = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Les muscles des exercices de la séance, dans le vocabulaire des programmes (pectoraux, dos, jambes...) */
export function musclesDesExos(muscles: readonly (string | null | undefined)[]): string[] {
  const out = new Set<string>();
  for (const m of muscles) {
    const x = sansAccent(m ?? '');
    if (!x || x.includes('cardio') || x.includes('mobilite')) continue;
    if (x.includes('pector')) out.add('pectoraux');
    else if (x.includes('dos')) out.add('dos');
    else if (x.includes('epaul')) out.add('epaules');
    else if (x.includes('biceps')) out.add('biceps');
    else if (x.includes('triceps')) out.add('triceps');
    else if (x.includes('bras')) out.add('biceps');
    else if (x.includes('fessier')) out.add('fessiers');
    else if (x.includes('mollet')) out.add('mollets');
    else if (x.includes('jambe') || x.includes('quadri') || x.includes('ischio') || x.includes('cuisse')) out.add('jambes');
    else if (x.includes('abdo')) out.add('abdos');
  }
  return [...out];
}

/** L'échauffement de la séance en direct, ou null si elle n'a pas d'exercice de musculation */
export function echauffementDesExos(muscles: readonly (string | null | undefined)[]): EchauffementGeneral | null {
  const m = musclesDesExos(muscles);
  if (!m.length) return null;
  return echauffementDuJour({ muscles: m, exos: m.map(() => ({}) as never) });
}

// 7 décembre 2026 : exo = le nom de l'exercice de la bibliothèque qui a la vidéo Gym visual du même mouvement
// (Étirement Triceps…). La technique suit ce que montre la vidéo. Sans vidéo : le nom anglais, à demander
// (lib/v2/programmes/videosManquantes.ts).
const E = {
  pectoraux: { nom: 'Pectoraux contre un mur', technique: 'Avant bras contre le cadre d’une porte, coude à hauteur d’épaule, avance doucement le buste jusqu’à sentir la poitrine s’ouvrir.', dose: '30 secondes de chaque côté', exo: 'Étirement Pectoral au Mur', zone: 'pectoraux' },
  dos: { nom: 'Posture de l’enfant', technique: 'À genoux, fesses sur les talons, allonge les bras loin devant toi et laisse le dos s’étirer en respirant lentement.', dose: '30 secondes', exo: 'Child Pose', zone: 'dos' },
  epaules: { nom: 'Bras croisé devant la poitrine', technique: 'Tends un bras devant toi, tire le coude vers l’épaule opposée avec l’autre main, épaules basses.', dose: '30 secondes de chaque côté', exo: 'Étirement Épaule Bras Croisé', zone: 'epaules' },
  triceps: { nom: 'Triceps derrière la tête', technique: 'Main dans le dos derrière la tête, l’autre main pousse doucement le coude vers le bas.', dose: '30 secondes de chaque côté', exo: 'Étirement Triceps', zone: 'triceps' },
  biceps: { nom: 'Biceps contre un mur', technique: 'Paume à plat sur le mur derrière toi, bras tendu à hauteur d’épaule, tourne doucement le buste vers l’extérieur.', dose: '30 secondes de chaque côté', exo: 'Biceps Wall Stretch', zone: 'biceps' },
  quadriceps: { nom: 'Quadriceps debout', technique: 'Tiens ta cheville, talon vers la fesse, genoux serrés, bassin un peu en avant. Une main au mur pour l’équilibre.', dose: '30 secondes de chaque côté', exo: 'Étirement Quadriceps Debout', zone: 'jambes' },
  ischios: { nom: 'Ischios, jambe tendue', technique: 'Assis au sol, une jambe tendue, l’autre pliée, penche le buste en avant dos droit vers le pied jusqu’à sentir l’arrière de la cuisse.', dose: '30 secondes de chaque côté', exo: 'Étirement Ischios Assis', zone: 'jambes' },
  fessiers: { nom: 'Fessiers en quatre', technique: 'Allongé sur le dos, cheville posée sur le genou opposé, tire la cuisse vers toi.', dose: '30 secondes de chaque côté', exo: 'Étirement Fessier Allongé', zone: 'fessiers' },
  mollets: { nom: 'Mollets, pied sur un banc', technique: 'Talon posé sur un banc, jambe tendue, attrape la pointe du pied et tire la doucement vers toi.', dose: '30 secondes de chaque côté', exo: 'Étirement Mollet au Mur', zone: 'mollets' },
} satisfies Record<string, Etirement>;

/** Les étirements de fin : un par muscle travaillé, 5 au plus, les grands muscles d'abord */
export function etirementsDesExos(muscles: readonly (string | null | undefined)[]): Etirements | null {
  const m = new Set(musclesDesExos(muscles));
  const liste: Etirement[] = [];
  if (m.has('jambes')) liste.push(E.quadriceps, E.ischios);
  if (m.has('fessiers') || m.has('jambes')) liste.push(E.fessiers);
  if (m.has('pectoraux')) liste.push(E.pectoraux);
  if (m.has('dos')) liste.push(E.dos);
  if (m.has('epaules')) liste.push(E.epaules);
  if (m.has('triceps')) liste.push(E.triceps);
  if (m.has('biceps')) liste.push(E.biceps);
  if (m.has('mollets')) liste.push(E.mollets);
  const cinq = liste.slice(0, 5);
  if (!cinq.length) return null;
  // un étirement d'un côté puis de l'autre : environ une minute
  const minutes = Math.max(2, Math.round(cinq.reduce((t, e) => t + (e.dose.includes('chaque côté') ? 1 : 0.5), 0)));
  return { minutes, etirements: cinq, sources: ['herbert2011', 'behm2016'] };
}

/** Les vidéos à demander (échauffement et étirements), pour la liste Gym Visual */
export function exosAFilmer(): string[] {
  return Object.values(E).map((e) => e.exo);
}
