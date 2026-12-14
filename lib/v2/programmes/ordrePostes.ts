/**
 * L'ordre des exercices par poste (6 décembre 2026, revu le 14 décembre 2026).
 * Houari : « à la salle, on ne quitte pas un banc pour y revenir 3 exercices plus tard, il sera pris ».
 *
 * Appliqué à la génération de la séance (app/seance/muscu.tsx, la carte du jour, le plan du coach du jour), pour tous
 * les programmes, les tiens compris. Les données du catalogue ne sont pas réécrites : les remplacements par case
 * (perso.ts) gardent leur index. L'ordre que tu as choisi de garder (ordreGarde.ts) passe APRÈS, il a le dernier mot.
 *
 * Règle, dans cet ordre (revue le 14 décembre 2026 : en mettant le poste avant tout, des isolations passaient avant
 * des gros mouvements, les écartés couché avant le développé couché à la barre) :
 * 1. Le premier exercice ne bouge pas : c'est le gros mouvement lourd, avec les séries de montée en charge.
 *    Les exercices explosifs qui ouvrent la séance (sauts, lancers) restent aussi en tête.
 * 2. Tous les gros mouvements (polyarticulaires) passent avant toutes les isolations.
 * 3. Le regroupement par poste se fait à l'intérieur des gros mouvements, puis à l'intérieur des isolations :
 *    banc avec haltères (plat, incliné, assis), rack ou barre, poulies et vis à vis, cadre guidé, machines, barre de
 *    traction et dips, sol. Chaque groupe commence par le poste où l'on se trouve déjà (celui du premier exercice
 *    pour les gros mouvements, celui du dernier gros mouvement pour les isolations), puis les postes dans l'ordre où
 *    le programme les amène. Un exercice sans poste partagé (haltères debout, kettlebell, élastique) garde son rang.
 * 4. Une superset ou un circuit (exercices liés, `enchaine`) ne se coupe jamais : il bouge en bloc, compté comme gros
 *    mouvement s'il en contient un. Les abdos et le gainage, puis les exercices de fin de séance (`fin`), puis le
 *    cardio restent à la fin.
 * 5. L'ordre que tu as choisi de garder (ordreGarde.ts) passe après, il a toujours le dernier mot (ordreSeance.ts).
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
export function niveau(nom: string, muscle?: string): 0 | 1 | 2 {
  if (muscle === 'ABDOS') return 2;
  const n = propre(nom);
  // les explosifs comptent comme gros mouvements ; les étirements tous ensemble, comme l'isolation (ils gardent leur ordre)
  if (muscle === 'EXPLOSIVITÉ' || /box jump|saut|medicine ball|lancer|plyo/.test(n)) return 0;
  if (/^etirement|stretch|mobilite/.test(n)) return 1;
  if (/crunch|gainage|planche|plank|dead bug|hollow|roulette|releve de jambes|releves de jambes|sit.?up|russian twist|pallof|v.?up|leg raise|knee raise|ab wheel|abs wheel/.test(n)) return 2;
  if (/curl|extension|elevations?|raise|ecartes?|fly|flye|oiseau|pec deck|butterfly|crossover|vis a vis|mollets?|calf|kick.?back|pushdown|face pull|shrugs?|haussement|abducteur|adducteur|pull ?over|bras tendus|straight arm|barre au front|skull|french press|rotation|y raises|clamshell|donkey|gripper|wrist|poignet|pince|tibial|\bcou\b/.test(n)) return 1;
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
 * où le programme les amène, et dans un poste l'ordre du programme. Un bloc sans poste reste seul, à son rang.
 * `enDernier` : un poste rangé à la fin du groupe (celui par lequel le groupe suivant commence).
 */
function grouper<T extends Exo>(blocs: readonly { b: T[]; i: number }[], dabord: Poste | null, enDernier: Poste | null = null): T[][] {
  const postes = new Map<string, { i: number; blocs: { b: T[]; i: number }[] }>();
  blocs.forEach((x) => {
    const k = posteDe(x.b[0].nom, x.b[0].muscle) ?? `seul:${x.i}`;
    const p = postes.get(k) ?? { i: x.i, blocs: [] };
    p.blocs.push(x);
    postes.set(k, p);
  });
  const rangPoste = (k: string) => (k === dabord ? 0 : k === enDernier ? 2 : 1);
  const ordre = [...postes.entries()].sort(([ka, a], [kb, b]) => rangPoste(ka) - rangPoste(kb) || a.i - b.i);
  return ordre.flatMap(([, p]) => p.blocs.sort((x, y) => x.i - y.i).map((x) => x.b));
}

/** Le poste où l'on se trouve après ces blocs (celui du dernier exercice), ou `sinon` */
function posteFinal<T extends Exo>(blocs: readonly T[][], sinon: Poste | null): Poste | null {
  if (!blocs.length) return sinon;
  const b = blocs[blocs.length - 1];
  const e = b[b.length - 1];
  return posteDe(e.nom, e.muscle);
}

/**
 * Les exercices rangés (règle en tête de fichier). Fonction pure : ne modifie jamais `exos`,
 * renvoie les mêmes objets dans un autre ordre.
 */
export function ordonnerParPoste<T extends Exo>(exos: readonly T[]): T[] {
  if (exos.length < 3) return [...exos];
  // les blocs insécables : un exercice seul, ou une superset / un circuit (liés par enchaine)
  const blocs: T[][] = [];
  for (let i = 0; i < exos.length; i++) {
    const bloc = [exos[i]];
    while (exos[i].enchaine && i + 1 < exos.length) bloc.push(exos[++i]);
    blocs.push(bloc);
  }
  // 1. la tête : le premier bloc, puis les explosifs qui le suivent directement
  let t = 1;
  while (t < blocs.length && blocs[t].every(explosif)) t++;
  const tete = blocs.slice(0, t);
  const reste = blocs.slice(t).map((b, k) => ({ b, i: t + k }));
  // 4. le cardio, puis la fin de séance, puis les abdos sont mis de côté pour la fin
  const estCardioB = (b: T[]) => b.every((e) => estCardio(e));
  const estFinB = (b: T[]) => !estCardioB(b) && b.some((e) => !!e.fin);
  // un bloc est un gros mouvement s'il en contient un (une superset ne se coupe pas), des abdos s'il n'a que ça
  const niv = (b: T[]) => Math.min(...b.map((e) => niveau(e.nom, e.muscle)));
  const cardio = reste.filter((x) => estCardioB(x.b));
  const fin = reste.filter((x) => estFinB(x.b));
  const milieu = reste.filter((x) => !estCardioB(x.b) && !estFinB(x.b));
  // 2. tous les gros mouvements avant toutes les isolations ; 3. regroupés par poste dans chaque groupe,
  // le premier poste d'un groupe étant celui où l'on se trouve déjà (pas de changement inutile)
  const premier = exos[0];
  const ouOnEst = posteFinal(tete, posteDe(premier.nom, premier.muscle));
  const grosB = milieu.filter((x) => niv(x.b) === 0);
  const isoB = milieu.filter((x) => niv(x.b) === 1);
  const abdosB = milieu.filter((x) => niv(x.b) === 2);
  // le poste d'un groupe qui sert aussi au groupe suivant passe en dernier : on y reste pour enchaîner
  const posteB = (x: { b: T[] }) => posteDe(x.b[0].nom, x.b[0].muscle);
  const relais = (groupe: readonly { b: T[] }[], suivant: readonly { b: T[] }[], dabord: Poste | null): Poste | null => {
    const ensuite = suivant.map(posteB);
    return groupe.map(posteB).filter((q): q is Poste => !!q && q !== dabord && ensuite.includes(q))
      .sort((a, b) => ensuite.indexOf(a) - ensuite.indexOf(b))[0] ?? null;
  };
  const gros = grouper(grosB, ouOnEst, relais(grosB, isoB.length ? isoB : abdosB, ouOnEst));
  const apresGros = posteFinal(gros, ouOnEst);
  const isolations = grouper(isoB, apresGros, relais(isoB, abdosB, apresGros));
  const abdos = grouper(abdosB, posteFinal(isolations, apresGros));
  return [...tete, ...gros, ...isolations, ...abdos, ...fin.map((x) => x.b), ...cardio.map((x) => x.b)].flat();
}

/** Ancien nom, gardé pour les écrans qui l'appellent (app/seance/muscu.tsx, CarteDuJour) */
export function regrouperParPoste<T extends Exo>(exos: readonly T[]): T[] {
  return ordonnerParPoste(exos);
}
