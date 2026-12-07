/**
 * 7 décembre 2026 (Houari : « quand je touche une série déjà faite pour la corriger, je ne veux pas le clavier ») :
 * dans le tableau des séries (components/yoroi/v2/seance/direct/SeanceDirect.tsx, ListeSeries), toucher la charge ou
 * les répétitions de n'importe quelle série (faite ou à venir) la sélectionne : la rangée des gros − / + passe sous
 * cette série, sans clavier. Un deuxième toucher sur le même chiffre (ou un appui long) ouvre le clavier pour taper
 * une valeur précise. Sans sélection, la rangée reste sous la série en cours.
 * Régler la série en cours recopie la valeur aux séries suivantes pas faites qui avaient la même ; régler une autre
 * série (faite ou à venir) ne change qu'elle : une série faite reste cochée, sans repos ni coach.
 * Données pures, testées dans __tests__/unit/selectionSerie.test.ts.
 */

export type CleSerie = 'weight' | 'reps' | 'plaques';

/** Ce que le tableau retient : la série choisie d'un toucher, et la case ouverte au clavier */
export type EtatSelection = { choisie: string | null; saisie: { id: string; cle: CleSerie } | null };

export const SELECTION_VIDE: EtatSelection = { choisie: null, saisie: null };

type SerieMin = { id: string; done?: boolean; type?: string; weight: number; reps: number; plaques?: number };

/** La série qui porte la rangée − / + : celle choisie si elle existe encore, sinon la série en cours (ou aucune) */
export function serieCiblee(sets: readonly SerieMin[], activeIndex: number, choisie: string | null): string | null {
  if (choisie && sets.some((s) => s.id === choisie && s.type !== 'warmup')) return choisie;
  const s = activeIndex >= 0 ? sets[activeIndex] : undefined;
  return s && !s.done && s.type !== 'warmup' ? s.id : null;
}

/**
 * Un toucher sur la charge ou les répétitions d'une série.
 * Premier toucher : la série est choisie, la rangée − / + vient dessous, pas de clavier.
 * Deuxième toucher sur une série déjà choisie : le clavier s'ouvre sur cette case.
 * Appui long : le clavier tout de suite.
 */
export function toucherCase(etat: EtatSelection, id: string, cle: CleSerie, long = false): EtatSelection {
  if (long || etat.choisie === id) return { choisie: id, saisie: { id, cle } };
  return { choisie: id, saisie: null };
}

/** Fin de la saisie au clavier : la série reste choisie */
export function finSaisie(etat: EtatSelection): EtatSelection {
  return etat.saisie ? { ...etat, saisie: null } : etat;
}

/**
 * Un − ou un + sur la série `id`. Renvoie les changements à faire, série par série.
 * Série en cours (pas faite, à l'index actif) : la valeur suit sur les séries suivantes pas faites qui avaient la même.
 * Toute autre série : elle seule change. Une série faite garde au moins une répétition (elle reste cochée).
 */
export function changementsReglage(
  sets: readonly SerieMin[],
  activeIndex: number,
  id: string,
  cle: CleSerie,
  apres: number,
): { id: string; patch: Partial<Record<CleSerie, number>> }[] {
  const i = sets.findIndex((s) => s.id === id);
  if (i < 0) return [];
  const s = sets[i];
  const lire = (x: SerieMin) => (cle === 'plaques' ? x.plaques ?? 0 : x[cle]);
  const avant = lire(s);
  let v = apres;
  if (s.done && cle === 'reps') v = Math.max(1, v);
  if (v === avant) return [];
  const enCours = i === activeIndex && !s.done;
  if (!enCours) return [{ id, patch: { [cle]: v } }];
  const out: { id: string; patch: Partial<Record<CleSerie, number>> }[] = [];
  sets.forEach((x, j) => {
    if (j < i || x.done || x.type === 'warmup') return;
    if (j === i || lire(x) === avant) out.push({ id: x.id, patch: { [cle]: v } });
  });
  return out;
}
