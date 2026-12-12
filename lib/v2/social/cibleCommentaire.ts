/**
 * Toucher une notification de commentaire amène à ce commentaire (12 décembre 2026, comme Hevy 3.5.0).
 * La notification ouvre la publication (app/publication/[id].tsx) avec le commentaire visé ; l'écran fait
 * défiler jusqu'à lui et le surligne brièvement.
 *
 * Le serveur envoie l'id de la publication (« post ») et l'auteur du commentaire (« acteur »). L'id du
 * commentaire (« commentaire ») n'arrive qu'une fois la fonction private.yoroi_notifier mise à jour (voir le
 * rapport du 12 décembre 2026) : en attendant, on vise le dernier commentaire de son auteur, celui dont le
 * texte commence comme l'extrait quand on l'a.
 * Pur, testé dans __tests__/unit/cibleCommentaire.test.ts.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un id du serveur bien formé, ou undefined (rien d'autre ne passe dans une route) */
export function idSur(v: unknown): string | undefined {
  return typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : undefined;
}

export type RepereCommentaire = { commentaire?: string; auteur?: string; extrait?: string | null };

/** Les paramètres de route de la publication, lus sans confiance dans les données d'une notification */
export function paramsPublication(data: { post?: unknown; commentaire?: unknown; comment?: unknown; acteur?: unknown } | null | undefined): { id: string; commentaire?: string; auteur?: string } | null {
  const id = idSur(data?.post);
  if (!id) return null;
  const commentaire = idSur(data?.commentaire) ?? idSur(data?.comment);
  const auteur = idSur(data?.acteur);
  return { id, ...(commentaire ? { commentaire } : {}), ...(auteur ? { auteur } : {}) };
}

const propre = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Le commentaire visé : par son id ; sinon le plus récent de son auteur (celui qui commence comme l'extrait
 * d'abord). null si rien ne correspond (la publication s'ouvre simplement).
 */
export function trouverCommentaire<C extends { id: string; author: string; body: string; created_at: string }>(coms: readonly C[], r: RepereCommentaire): string | null {
  if (r.commentaire) {
    const exact = coms.find((c) => c.id.toLowerCase() === r.commentaire!.toLowerCase());
    if (exact) return exact.id;
  }
  if (!r.auteur) return null;
  const siens = coms.filter((c) => c.author.toLowerCase() === r.auteur!.toLowerCase()).sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (!siens.length) return null;
  const ext = r.extrait ? propre(r.extrait).replace(/[….]+$/, '') : '';
  if (ext) {
    const meme = siens.find((c) => propre(c.body).startsWith(ext));
    if (meme) return meme.id;
  }
  return siens[0].id;
}

/** Où défiler : le haut du commentaire, avec un peu d'air au dessus, jamais au dessus du début */
export function positionDefilement(hautListe: number, hautCommentaire: number, air = 96): number {
  return Math.max(0, Math.round(hautListe + hautCommentaire - air));
}
