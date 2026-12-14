/**
 * 14 décembre 2026 (Houari : « j'ai ouvert le cardio en laissant Extension haltère nuque, puis je l'ai supprimé sans le
 * voir »). Les exercices pas faits ou pas finis de la séance, pour qu'ils ne se perdent pas :
 *  - exosRestants : ceux qui ne sont pas finis (pas commencés ou commencés), dans l'ordre de la séance ;
 *  - exosOublies : ceux que tu as dépassés sans les finir (un exercice plus bas est commencé ou en cours) ;
 *  - exosAuDessus : ceux dont la carte est entièrement au dessus de l'écran (le rappel du haut).
 * L'échauffement ne compte jamais, un exercice laissé exprès non plus. Données pures, testées dans __tests__/unit/exosOublies.test.ts.
 */
type SerieO = { done: boolean; type?: string };
/** `laisse` : l'exercice laissé exprès (« Laisser cet exercice »), il ne manque pas */
type ExoO = { id: string; name: string; cardio?: unknown; laisse?: unknown; sets: readonly SerieO[] };

export type EtatExo = 'fini' | 'partiel' | 'pas_commence';

export type ExoRestant = { id: string; name: string; etat: Exclude<EtatExo, 'fini'>; faites: number; total: number; cardio: boolean };

const travail = (e: ExoO) => e.sets.filter((s) => s.type !== 'warmup');

export function etatExo(e: ExoO): EtatExo {
  const t = travail(e);
  const faites = t.filter((s) => s.done).length;
  if (t.length > 0 && faites === t.length) return 'fini';
  return faites > 0 ? 'partiel' : 'pas_commence';
}

/** Les exercices pas finis, dans l'ordre. `muscu` : sans les cardios. `sauf` : sans cet exercice. */
export function exosRestants(exercises: readonly ExoO[], o: { muscu?: boolean; sauf?: string | null } = {}): ExoRestant[] {
  const out: ExoRestant[] = [];
  for (const e of exercises) {
    if (o.sauf && e.id === o.sauf) continue;
    if (o.muscu && e.cardio) continue;
    if (e.laisse) continue;
    const t = travail(e);
    if (t.length === 0) continue;
    const etat = etatExo(e);
    if (etat === 'fini') continue;
    out.push({ id: e.id, name: e.name, etat, faites: t.filter((s) => s.done).length, total: t.length, cardio: !!e.cardio });
  }
  return out;
}

/**
 * Les exercices dépassés sans être finis : pas finis, et placés avant l'exercice en cours ou avant un exercice déjà
 * commencé. Ce sont eux qui prennent le contour orange « Pas encore fait » dans la liste.
 */
export function exosOublies(exercises: readonly ExoO[], idEnCours: string | null): Set<string> {
  let borne = exercises.findIndex((e) => e.id === idEnCours);
  exercises.forEach((e, i) => {
    if (travail(e).some((s) => s.done)) borne = Math.max(borne, i);
  });
  const out = new Set<string>();
  exercises.forEach((e, i) => {
    if (i >= borne || e.id === idEnCours || e.laisse || travail(e).length === 0) return;
    if (etatExo(e) !== 'fini') out.add(e.id);
  });
  return out;
}

/** Les cartes entièrement au dessus de l'écran (positions dans la page qui défile), avec une petite marge */
export function exosAuDessus(cartes: Readonly<Record<string, { y: number; h: number }>>, decalage: number, scrollY: number, marge = 8): string[] {
  return Object.keys(cartes).filter((id) => decalage + cartes[id].y + cartes[id].h < scrollY + marge);
}

/** Le rappel du haut : les exercices pas finis dont la carte est passée au dessus de l'écran, dans l'ordre de la séance */
export function rappelRestants(restants: readonly ExoRestant[], auDessus: readonly string[]): ExoRestant[] {
  const haut = new Set(auDessus);
  return restants.filter((r) => haut.has(r.id));
}
