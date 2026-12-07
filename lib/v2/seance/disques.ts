/**
 * Disques et echauffement (24 octobre 2026) : deux outils pratiques de la seance de musculation.
 * Ce sont des aides de calcul, pas des recommandations scientifiques.
 *  - disques : quels disques mettre de chaque cote de la barre pour la charge voulue ;
 *  - echauffement : quelques series de montee avant la premiere serie de travail (choix pratique courant).
 * Tout est dans l'unite de l'utilisateur (kg ou lb). Donnees pures, testees dans __tests__/unit/disques.test.ts.
 * 7 decembre 2026 (Houari, d'apres Hevy) : « Ma barre et mes disques ». Le poids de ta barre et les disques de ta
 * salle (lib/v2/seance/maBarre.ts) remplacent la barre de 20 kg et la liste fixe quand tu les as reglés.
 */

export type Unite = 'kg' | 'lb';

/** Les disques pris en compte quand tu n'as rien reglé (ceux d'avant le reglage, sans le 0,5 kg) */
export const DISQUES: Record<Unite, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
};
export const BARRE: Record<Unite, number> = { kg: 20, lb: 45 };

/** Ta barre et tes disques, dans une unite. Sans reglage : la barre olympique et les disques ci dessus. */
export type MonMateriel = { barre: number; disques: number[] };

export function materielParDefaut(unite: Unite): MonMateriel {
  return { barre: BARRE[unite], disques: DISQUES[unite] };
}

/** Disques ranges du plus lourd au plus leger, sans doublon ni valeur impossible */
function trier(disques: number[]): number[] {
  return [...new Set(disques.filter((d) => Number.isFinite(d) && d > 0))].sort((a, b) => b - a);
}

/**
 * Disques de CHAQUE cote, du plus lourd au plus leger. null si la charge est plus legere que la barre ou impossible.
 * `disques` : ceux de ta salle (par defaut, la liste habituelle). Sans aucun disque, tout est dans le reste.
 */
export function disquesParCote(total: number, unite: Unite = 'kg', barre = BARRE[unite], disques: number[] = DISQUES[unite]): { cote: number[]; reste: number } | null {
  if (!(total > barre)) return null;
  let parCote = Math.round(((total - barre) / 2) * 1000) / 1000;
  const cote: number[] = [];
  for (const d of trier(disques)) {
    while (parCote + 1e-9 >= d) {
      cote.push(d);
      parCote = Math.round((parCote - d) * 1000) / 1000;
    }
  }
  return { cote, reste: Math.round(parCote * 2 * 100) / 100 };
}

/** Le plus petit saut possible avec ces disques (deux disques les plus legers). Sans disque : celui de la liste habituelle. */
export const plusPetitSaut = (unite: Unite = 'kg', disques: number[] = DISQUES[unite]) => {
  const l = trier(disques);
  const base = l.length ? l : DISQUES[unite];
  return base[base.length - 1] * 2;
};

/**
 * Echauffement avant une premiere serie lourde : barre a vide, puis environ 40 %, 60 % et 80 % de la charge,
 * avec de moins en moins de repetitions. Arrondi au saut possible avec les disques. Rien si la charge est legere.
 */
export function echauffement(charge: number, unite: Unite = 'kg', materiel: MonMateriel = materielParDefaut(unite)): { charge: number; reps: number }[] {
  const barre = materiel.barre;
  if (!(barre > 0) || !(charge >= barre * 2)) return [];
  const pas = plusPetitSaut(unite, materiel.disques);
  // arrondi a ce qui se charge vraiment : la barre plus un multiple du plus petit saut
  const arr = (x: number) => Math.max(barre, Math.round((barre + Math.round((x - barre) / pas) * pas) * 1000) / 1000);
  const etapes = [
    { charge: barre, reps: 10 },
    { charge: arr(charge * 0.4), reps: 8 },
    { charge: arr(charge * 0.6), reps: 5 },
    { charge: arr(charge * 0.8), reps: 3 },
  ];
  // pas deux etapes a la meme charge, et jamais la charge de travail elle meme
  return etapes.filter((e, i) => e.charge < charge && (i === 0 || e.charge > etapes[i - 1].charge));
}
