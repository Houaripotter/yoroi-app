/**
 * 6 décembre 2026 (maquette 14A) : les trois cases du thème Corps (tour de taille, masse grasse, muscle).
 * Chaque case dit sa dernière valeur et ce qui a bougé depuis la première mesure, et si c'est dans le bon sens :
 * la taille et la graisse qui baissent, le muscle qui monte. Rien n'est calculé ici d'autre que la différence.
 */
export type Serie2 = { premier: number; dernier: number; nb: number } | null;
export type CaseCorps = { cle: 'taille' | 'gras' | 'muscle'; valeur: number; unite: 'cm' | '%' | 'kg'; ecart: number | null; bon: boolean | null };

const SENS: Record<CaseCorps['cle'], 1 | -1> = { taille: -1, gras: -1, muscle: 1 };

export function casesCorps(s: { taille: Serie2; gras: Serie2; muscle: Serie2 }): CaseCorps[] {
  const out: CaseCorps[] = [];
  const ajout = (cle: CaseCorps['cle'], v: Serie2, unite: CaseCorps['unite']) => {
    if (!v) return;
    const ecart = v.nb > 1 ? Math.round((v.dernier - v.premier) * 10) / 10 : null;
    const bon = ecart === null || ecart === 0 ? null : Math.sign(ecart) === SENS[cle];
    out.push({ cle, valeur: v.dernier, unite, ecart, bon });
  };
  ajout('taille', s.taille, 'cm');
  ajout('gras', s.gras, '%');
  ajout('muscle', s.muscle, 'kg');
  return out;
}

/** première et dernière valeur définies d'une liste datée (déjà triée par date) */
export function premierDernier<T>(points: T[], lire: (p: T) => number | undefined | null): Serie2 {
  const vals = points.map(lire).filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  return vals.length ? { premier: vals[0], dernier: vals[vals.length - 1], nb: vals.length } : null;
}
