/**
 * L'ordre des exercices par poste (6 décembre 2026, Houari : « à la salle il n'y a pas 20 000 bancs ni 20 000
 * poulies. Si tu me mets un exercice au banc, tous les exercices au banc doivent se suivre : tu ne me fais pas
 * partir sur une autre machine pour revenir au banc après »).
 *
 * Règle : on garde l'ordre du programme, mais dès qu'un exercice prend un poste partagé (banc, poulie, rack à
 * barre, cadre guidé), les autres exercices du même poste viennent juste après lui. Le premier exercice reste
 * toujours le premier (c'est lui qui a les séries de montée en charge). Les exercices sans poste partagé
 * (haltères debout, machine dédiée, poids du corps) gardent leur place relative.
 * Une séance qui contient des supersets n'est pas touchée : ils dépendent de l'ordre.
 * Code pur, testé dans __tests__/unit/ordrePostes.test.ts.
 */

export type Poste = 'banc' | 'poulie' | 'rack' | 'guide';

function propre(nom: string): string {
  return String(nom || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Le poste partagé d'un exercice, ou null s'il n'en prend pas */
export function posteDe(nom: string): Poste | null {
  const n = propre(nom);
  if (/smith|cadre guide|barre guidee/.test(n)) return 'guide';
  if (/poulie|cable|vis a vis|crossover|face pull|pushdown|corde|tirage (horizontal|vertical|poitrine|serre|nuque|bras tendus)|lat pull/.test(n)) return 'poulie';
  if (/machine|presse|hack|leg curl|leg extension/.test(n)) return null;
  if (/developpe (couche|incline|decline|halteres assis|militaire assis)|bench|ecartes? (couche|incline)|pull ?over|barre au front|skull|curl incline|dips banc|one arm|sur banc|banc/.test(n)) return 'banc';
  if (/halteres|kettlebell|trap bar/.test(n)) return null;
  if (/squat (barre|arriere|avant|libre)|front squat|back squat|souleve de terre|deadlift|developpe militaire \(barre|rowing barre|push press|good morning/.test(n)) return 'rack';
  return null;
}

/** Regroupe les exercices d'un même poste, sans rien perdre ni rien dupliquer */
export function regrouperParPoste<T extends { nom: string; enchaine?: boolean }>(exos: readonly T[]): T[] {
  if (exos.length < 3 || exos.some((e) => e.enchaine)) return [...exos];
  const postes = exos.map((e) => posteDe(e.nom));
  const pris = new Array(exos.length).fill(false);
  const sortie: T[] = [];
  for (let i = 0; i < exos.length; i++) {
    if (pris[i]) continue;
    pris[i] = true;
    sortie.push(exos[i]);
    const p = postes[i];
    if (!p) continue;
    for (let j = i + 1; j < exos.length; j++) {
      if (!pris[j] && postes[j] === p) {
        pris[j] = true;
        sortie.push(exos[j]);
      }
    }
  }
  return sortie;
}
