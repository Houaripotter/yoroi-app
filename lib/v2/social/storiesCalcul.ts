/**
 * 8 décembre 2026 (Houari : « une story comme dans Insta », sur le modèle d'INRO) : les calculs des stories,
 * sans React ni serveur. Testés dans __tests__/unit/storiesCalcul.test.ts.
 *  - une story vit 24 heures ;
 *  - les stories se lisent par personne, la plus ancienne d'abord (comme on les lit) ;
 *  - les ronds : toi d'abord, puis ceux qui ont une story pas encore vue, puis ceux dont tout est vu,
 *    puis les autres (ceux qui se sont le plus entraînés d'abord).
 */

/** Une story, telle que la renvoie yoroi_stories_amis */
export interface Story {
  id: string;
  author: string;
  pseudo: string;
  avatar_key: string;
  body: string | null;
  photo_path: string | null;
  fond: string;
  created_at: string;
  expires_at: string;
  is_mine: boolean;
  seen_by_me: boolean;
  /** combien l'ont vue, seulement pour les miennes */
  views: number | null;
}

/** Les stories d'une personne, la plus ancienne d'abord */
export interface GroupeStories {
  auteur: string;
  pseudo: string;
  avatar: string;
  mien: boolean;
  stories: Story[];
}

export const DUREE_VIE_STORY_MS = 24 * 3600 * 1000;
/** Le temps d'une story à l'écran, le même que dans INRO */
export const DUREE_STORY_MS = 6000;

/** Encore en ligne : moins de 24 heures et pas encore expirée */
export function estVivante(s: Pick<Story, 'created_at' | 'expires_at'>, maintenant: number = Date.now()): boolean {
  const cree = Date.parse(s.created_at);
  const fin = Date.parse(s.expires_at);
  if (!Number.isFinite(cree)) return false;
  if (Number.isFinite(fin) && fin <= maintenant) return false;
  return maintenant - cree < DUREE_VIE_STORY_MS;
}

/** Une story pas encore vue (les miennes comptent comme vues) */
export function estNonVue(s: Pick<Story, 'is_mine' | 'seen_by_me'>): boolean {
  return !s.is_mine && !s.seen_by_me;
}

export function groupeNonVu(g: GroupeStories): boolean {
  return g.stories.some(estNonVue);
}

/** Où commencer la lecture d'un groupe : la première story pas encore vue, sinon la première */
export function premiereNonVue(g: GroupeStories): number {
  const i = g.stories.findIndex(estNonVue);
  return i >= 0 ? i : 0;
}

/**
 * Les stories vivantes rangées par personne : la mienne d'abord, puis celles pas encore vues,
 * puis les autres. À rang égal, la story la plus récente d'abord.
 */
export function grouperStories(stories: readonly Story[], maintenant: number = Date.now()): GroupeStories[] {
  const parAuteur = new Map<string, GroupeStories>();
  for (const s of stories) {
    if (!estVivante(s, maintenant)) continue;
    let g = parAuteur.get(s.author);
    if (!g) {
      g = { auteur: s.author, pseudo: s.pseudo, avatar: s.avatar_key, mien: s.is_mine, stories: [] };
      parAuteur.set(s.author, g);
    }
    if (!g.stories.some((x) => x.id === s.id)) g.stories.push(s);
  }
  const groupes = [...parAuteur.values()];
  for (const g of groupes) g.stories.sort((a, b) => a.created_at.localeCompare(b.created_at));
  const rang = (g: GroupeStories) => (g.mien ? 0 : groupeNonVu(g) ? 1 : 2);
  const derniere = (g: GroupeStories) => g.stories[g.stories.length - 1]?.created_at ?? '';
  return groupes.sort((a, b) => rang(a) - rang(b) || derniere(b).localeCompare(derniere(a)));
}

/** Marque une story vue dans la liste, sans rien relire */
export function marquerVueLocale(stories: readonly Story[], id: string): Story[] {
  return stories.map((s) => (s.id === id && !s.seen_by_me ? { ...s, seen_by_me: true } : s));
}

export type EtatRond = 'non_vue' | 'vue' | 'aucune';

export interface Rond {
  id: string;
  pseudo: string;
  avatar: string;
  moi: boolean;
  /** séances de la période, null pour quelqu'un qui n'est pas dans la course (une personne suivie) */
  seances: number | null;
  story: EtatRond;
  /** l'entrée du classement, s'il y en a une */
  entree: number | null;
}

/**
 * Les ronds du haut du fil : toi d'abord, puis les stories pas vues, puis les stories vues, puis les autres.
 * Les personnes suivies qui ne sont pas dans la course ont aussi leur rond quand elles ont une story.
 */
export function ordonnerRonds<T extends { id: string; pseudo: string; avatar: string; moi: boolean; seances: number }>(
  entrees: readonly T[],
  groupes: readonly GroupeStories[],
): Rond[] {
  const parAuteur = new Map(groupes.map((g) => [g.auteur, g]));
  const etat = (id: string): EtatRond => {
    const g = parAuteur.get(id);
    if (!g || !g.stories.length) return 'aucune';
    return groupeNonVu(g) ? 'non_vue' : 'vue';
  };
  const ronds: Rond[] = entrees.map((e, i) => ({ id: e.id, pseudo: e.pseudo, avatar: e.avatar, moi: e.moi, seances: e.seances, story: etat(e.id), entree: i }));
  const connus = new Set(entrees.map((e) => e.id));
  for (const g of groupes) {
    if (connus.has(g.auteur)) continue;
    ronds.push({ id: g.auteur, pseudo: g.pseudo, avatar: g.avatar, moi: g.mien, seances: null, story: etat(g.auteur), entree: null });
  }
  const rang = (r: Rond) => (r.moi ? 0 : r.story === 'non_vue' ? 1 : r.story === 'vue' ? 2 : 3);
  return ronds.sort((a, b) => {
    const d = rang(a) - rang(b);
    if (d) return d;
    const sa = a.seances ?? -1;
    const sb = b.seances ?? -1;
    if (sb !== sa) return sb - sa;
    return a.pseudo.localeCompare(b.pseudo);
  });
}

/** Le groupe de stories de quelqu'un, son indice dans la liste */
export function indiceGroupe(groupes: readonly GroupeStories[], auteur: string): number {
  return groupes.findIndex((g) => g.auteur === auteur);
}

/** Position suivante dans la lecture ; null quand tout est lu */
export function positionSuivante(groupes: readonly GroupeStories[], p: { groupe: number; index: number }): { groupe: number; index: number } | null {
  const g = groupes[p.groupe];
  if (g && p.index + 1 < g.stories.length) return { groupe: p.groupe, index: p.index + 1 };
  if (p.groupe + 1 < groupes.length) return { groupe: p.groupe + 1, index: 0 };
  return null;
}

/** Position précédente ; reste en place au tout début */
export function positionPrecedente(groupes: readonly GroupeStories[], p: { groupe: number; index: number }): { groupe: number; index: number } {
  if (p.index > 0) return { groupe: p.groupe, index: p.index - 1 };
  if (p.groupe > 0) return { groupe: p.groupe - 1, index: Math.max(0, (groupes[p.groupe - 1]?.stories.length ?? 1) - 1) };
  return p;
}

/** La fonction du serveur n'existe pas encore (migration pas encore passée) */
export function estFonctionAbsente(e: unknown): boolean {
  const x = e as { code?: string; message?: string } | null;
  if (!x) return false;
  if (x.code === 'PGRST202' || x.code === '42883') return true;
  return /could not find the function|function .* does not exist|schema cache/i.test(x.message ?? '');
}
