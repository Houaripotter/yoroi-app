/**
 * L'ordre des exercices par poste (6 décembre 2026, revu le 14 décembre 2026).
 * Houari : « à la salle, on ne quitte pas un banc pour y revenir 3 exercices plus tard, il sera pris ».
 *
 * Appliqué à la génération de la séance (app/seance/muscu.tsx, la carte du jour, le plan du coach du jour), pour tous
 * les programmes, les tiens compris. Les données du catalogue ne sont pas réécrites : les remplacements par case
 * (perso.ts) gardent leur index. L'ordre que tu as choisi de garder (ordreGarde.ts) passe APRÈS, il a le dernier mot.
 *
 * Règle, dans cet ordre :
 * 1. Le premier exercice ne bouge pas : c'est le gros mouvement lourd, avec les séries de montée en charge.
 *    Les exercices explosifs qui ouvrent la séance (sauts, lancers) restent aussi en tête.
 * 2. Ensuite, les exercices d'un même poste se suivent : banc avec haltères (plat, incliné, assis), rack ou barre,
 *    poulies et vis à vis, cadre guidé, machines, barre de traction et dips, sol (abdos, poids du corps).
 *    Le poste du premier exercice vient juste après lui, puis les postes dans l'ordre où le programme les amène.
 *    Un exercice sans poste partagé (haltères debout, kettlebell, élastique) garde sa place relative.
 * 3. Dans un poste, les polyarticulaires avant l'isolation, sinon l'ordre du programme. Les abdos et le gainage restent en fin de séance, regroupés par poste (le crunch à la
 *    poulie suit les poulies s'il y en avait juste avant).
 * 4. Une superset ou un circuit (exercices liés, `enchaine`) ne se coupe jamais : il bouge en bloc, rangé au poste
 *    de son premier exercice.
 * 5. Les exercices de fin de séance (`fin`) puis le cardio restent toujours à la fin.
 * Rien n'est perdu ni dupliqué. Code pur, testé dans __tests__/unit/ordrePostes.test.ts.
 *
 * À ne pas confondre avec ordonnerParPoste de ordre.ts, qui range les DONNÉES du catalogue (un premier tri, fixe).
 */

export type Poste = 'banc' | 'rack' | 'poulie' | 'guide' | 'machine' | 'barre-fixe' | 'sol';

function propre(nom: string): string {
  return String(nom || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Le poste partagé d'un exercice, ou null s'il n'en prend pas (haltères debout, kettlebell, élastique...) */
export function posteDe(nom: string, muscle?: string): Poste | null {
  const n = propre(nom);
  if (/^etirement|stretch|mobilite/.test(n)) return null;
  if (/smith|cadre guide|barre guidee/.test(n)) return 'guide';
  if (/poulie|cable|vis a vis|crossover|face pull|pushdown|pulldown|lat pull|seated row|v-bar|tirage (horizontal|vertical|poitrine|serre|nuque|bras tendus)|pallof|straight arm|corde\)|a la corde/.test(n)) return 'poulie';
  if (/machine|presse|hack|leg curl|leg extension|pec deck|butterfly|chest press|low row|abducteur|adducteur|hyperextension|banc a lombaires/.test(n)) return 'machine';
  if (/traction|suspendu|dead hang|hanging|suspension|chin.?up|pull.?up|muscle.?up|dips \(|^dips$/.test(n)) return 'barre-fixe';
  if (/single leg deadlift|deadlift unijambe/.test(n)) return null;
  // la barre posée sur un rack ou un banc à barre (développé couché à la barre, squat, soulevé de terre...)
  if (/(developpe|bench).*barre|squat (barre|arriere|avant|libre)|front squat|back squat|box squat|deadlift(?!.*haltere)|souleve de terre(?!.*haltere)|rowing (barre|pendlay|t-bar)|militaire \(barre|militaire barre|push press|good morning|tirage menton( \(upright| barre|$)|upright row|close grip|landmine|trap bar|shrugs barre/.test(n)) return 'rack';
  if (/developpe (couche|incline|decline)|developpe halteres assis|developpe militaire assis|arnold|ecartes? (couche|incline)|pull ?over \(haltere|barre au front|skull|curl incline|curl concentre|dips banc|one arm|chest supported|sur banc|banc|hip thrust|squat bulgare|fentes bulgares|bulgarian|step.?up|extension haltere nuque|french press|kick.?back/.test(n)) return 'banc';
  if (/au sol|\(sol\)|crunch|gainage|dead bug|bird dog|planche|plank|sit.?up|glute bridge|clamshell|donkey|mountain|roulette|abs wheel|pompes|push.?ups|nordic|hollow|superman|russian twist|genoux poitrine|floor press|v.?up/.test(n)) return 'sol';
  if (muscle === 'ABDOS') return 'sol';
  return null;
}

/** 0 polyarticulaire, 1 isolation, 2 abdos et gainage */
function niveau(nom: string, muscle?: string): 0 | 1 | 2 {
  if (muscle === 'ABDOS') return 2;
  const n = propre(nom);
  if (/crunch|gainage|planche|plank|dead bug|hollow|roulette|releve de jambes|sit.?up/.test(n)) return 2;
  if (/curl|extension|elevations|ecartes|oiseau|pec deck|butterfly|mollets|kick.?back|face pull|shrugs|abducteurs|pull ?over|barre au front|skull|rotation|y raises|clamshell|donkey|gripper|wrist|pince/.test(n)) return 1;
  return 0;
}

/** Un exercice de cardio (la brique Cardio a ses minutes ; sinon le nom : tapis, vélo, rameur...) */
export function estCardio(e: { nom: string; minutes?: number }): boolean {
  if (typeof e.minutes === 'number' && e.minutes > 0) return true;
  return /marche inclinee|tapis|\bvelo\b|rameur|elliptique|course a pied|corde a sauter|assault bike|ski ?erg|stepper|escalier|cardio/.test(propre(e.nom));
}

type Exo = { nom: string; enchaine?: boolean; minutes?: number; muscle?: string; fin?: true | boolean };

const explosif = (e: Exo) => e.muscle === 'EXPLOSIVITÉ' || /box jump|saut|medicine ball|lancer|plyo/.test(propre(e.nom));

/**
 * Range des blocs par poste : le poste `dabord` en premier (celui où l'on est déjà), puis les postes dans l'ordre
 * où le programme les amène. Dans un poste :
 * polyarticulaire, puis isolation, puis abdos, sinon l'ordre d'arrivée. Un bloc sans poste reste seul.
 */
function grouper<T extends Exo>(blocs: readonly T[][], dabord: Poste | null): T[][] {
  const cle = (b: T[], i: number): string => posteDe(b[0].nom, b[0].muscle) ?? `seul:${i}`;
  const niv = (b: T[]) => niveau(b[0].nom, b[0].muscle);
  const postes = new Map<string, { i: number; blocs: { b: T[]; i: number }[] }>();
  blocs.forEach((b, i) => {
    const k = cle(b, i);
    const p = postes.get(k) ?? { i, blocs: [] };
    p.blocs.push({ b, i });
    postes.set(k, p);
  });
  const ordre = [...postes.entries()].sort(([ka, a], [kb, b]) => (ka === dabord ? 0 : 1) - (kb === dabord ? 0 : 1) || a.i - b.i);
  return ordre.flatMap(([, p]) => p.blocs.sort((x, y) => niv(x.b) - niv(y.b) || x.i - y.i).map((x) => x.b));
}

/**
 * Les exercices rangés par poste (règle en tête de fichier). Fonction pure : ne modifie jamais `exos`,
 * renvoie les mêmes objets dans un autre ordre.
 */
export function ordonnerParPoste<T extends Exo>(exos: readonly T[]): T[] {
  if (exos.length < 3) return [...exos];
  // 1. les blocs insécables : un exercice seul, ou une superset / un circuit (liés par enchaine)
  const blocs: T[][] = [];
  for (let i = 0; i < exos.length; i++) {
    const bloc = [exos[i]];
    while (exos[i].enchaine && i + 1 < exos.length) bloc.push(exos[++i]);
    blocs.push(bloc);
  }
  // 2. la tête : le premier bloc, puis les explosifs qui le suivent directement
  let t = 1;
  while (t < blocs.length && blocs[t].every(explosif)) t++;
  const tete = blocs.slice(0, t);
  const reste = blocs.slice(t);
  const fin = reste.filter((b) => !b.every((e) => estCardio(e)) && b.some((e) => !!e.fin));
  const cardio = reste.filter((b) => b.every((e) => estCardio(e)));
  const milieu = reste.filter((b) => !fin.includes(b) && !cardio.includes(b));
  // 3. les abdos et le gainage restent en fin de séance (ensemble, par poste) ; le reste se range par poste
  const estAbdos = (b: T[]) => niveau(b[0].nom, b[0].muscle) === 2;
  const travail = grouper(milieu.filter((b) => !estAbdos(b)), posteDe(exos[0].nom, exos[0].muscle));
  const dernier = travail.length ? travail[travail.length - 1][travail[travail.length - 1].length - 1] : exos[0];
  const abdos = grouper(milieu.filter(estAbdos), posteDe(dernier.nom, dernier.muscle));
  return [...tete, ...travail, ...abdos, ...fin, ...cardio].flat();
}

/** Ancien nom, gardé pour les écrans qui l'appellent (app/seance/muscu.tsx, CarteDuJour) */
export function regrouperParPoste<T extends Exo>(exos: readonly T[]): T[] {
  return ordonnerParPoste(exos);
}
