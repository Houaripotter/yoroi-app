/**
 * 8 décembre 2026 (passe premium, « réactions qui ont du sens ») : en plus du j'aime, trois réactions sportives,
 * « Respect », « Record », « Courage », avec les stickers de l'app. Appui long sur le j'aime pour choisir.
 * Une réaction par personne et par publication. Réagir compte aussi comme un j'aime (le serveur l'ajoute) ;
 * retirer son j'aime retire sa réaction.
 * Calculs purs : testés dans __tests__/unit/reactions.test.ts. Les appels au serveur sont dans reactions.ts.
 */

export type TypeReaction = 'respect' | 'record' | 'courage';
export const TYPES_REACTION: TypeReaction[] = ['respect', 'record', 'courage'];

/** Le sticker de l'app de chaque réaction */
export const STICKER_REACTION: Record<TypeReaction, 'poing' | 'records' | 'flamme'> = {
  respect: 'poing',
  record: 'records',
  courage: 'flamme',
};

export interface EtatReactions {
  compte: Partial<Record<TypeReaction, number>>;
  moi: TypeReaction | null;
}

export const SANS_REACTION: EtatReactions = Object.freeze({ compte: {}, moi: null }) as EtatReactions;

export function estTypeReaction(x: unknown): x is TypeReaction {
  return x === 'respect' || x === 'record' || x === 'courage';
}

/** Ma réaction passe à « nouveau » (ou à aucune) : les comptes suivent, jamais sous zéro */
export function appliquerReaction(e: EtatReactions, nouveau: TypeReaction | null): EtatReactions {
  if (e.moi === nouveau) return e;
  const compte = { ...e.compte };
  if (e.moi) {
    const n = Math.max(0, (compte[e.moi] ?? 0) - 1);
    if (n) compte[e.moi] = n;
    else delete compte[e.moi];
  }
  if (nouveau) compte[nouveau] = (compte[nouveau] ?? 0) + 1;
  return { compte, moi: nouveau };
}

/** Les réactions présentes, de la plus donnée à la moins donnée (ordre fixe en cas d'égalité) */
export function reactionsTriees(e: EtatReactions | null | undefined): { type: TypeReaction; nb: number }[] {
  if (!e) return [];
  return TYPES_REACTION.map((type) => ({ type, nb: e.compte[type] ?? 0 }))
    .filter((x) => x.nb > 0)
    .sort((a, b) => b.nb - a.nb || TYPES_REACTION.indexOf(a.type) - TYPES_REACTION.indexOf(b.type));
}

/** Les lignes renvoyées par le serveur (yoroi_reactions) en un état par publication ; chaque id demandé a le sien */
export function regrouperReactions(ids: string[], lignes: { post_id: string; type: string; total: number; mine: boolean }[]): Record<string, EtatReactions> {
  const r: Record<string, EtatReactions> = {};
  for (const id of ids) r[id] = { compte: {}, moi: null };
  for (const l of lignes) {
    if (!estTypeReaction(l.type)) continue;
    const e = r[l.post_id] ?? (r[l.post_id] = { compte: {}, moi: null });
    const n = Math.max(0, Math.round(Number(l.total) || 0));
    if (n) e.compte[l.type] = n;
    if (l.mine) e.moi = l.type;
  }
  return r;
}

/** Vrai si l'erreur du serveur veut dire « cette fonction n'existe pas encore » (migration pas encore passée) */
export function fonctionAbsente(e: { code?: string; message?: string } | null | undefined): boolean {
  if (!e) return false;
  if (e.code === 'PGRST202' || e.code === '42883' || e.code === '42P01' || e.code === 'PGRST205') return true;
  return /could not find the function|does not exist|schema cache/i.test(e.message ?? '');
}
