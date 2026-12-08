/**
 * 8 décembre 2026 (Houari : « faire mieux qu'Instagram et TikTok ») : respecter le temps de l'utilisateur.
 * Quand tu as vu toutes les publications des derniers jours, le fil le dit (« Tu es à jour ») au lieu de
 * te faire défiler sans fin. Les publications plus anciennes restent là, plus bas, clairement séparées,
 * et seulement si tu les demandes.
 * Calcul pur : testé dans __tests__/unit/aJour.test.ts.
 */

/** Ce qui compte comme « nouveau » : les 3 derniers jours */
export const JOURS_RECENTS = 3;

export type ElementFil<T> =
  | { type: 'pub'; cle: string; p: T }
  | { type: 'a_jour'; cle: 'a_jour'; recentes: number }
  | { type: 'anciennes'; cle: 'anciennes'; nombre: number; deplie: boolean };

/** Les publications des derniers jours, puis les plus anciennes (la liste arrive du plus récent au plus ancien) */
export function decouperFil<T extends { created_at: string }>(pubs: T[], maintenant: Date, jours = JOURS_RECENTS): { recentes: T[]; anciennes: T[] } {
  const limite = maintenant.getTime() - jours * 86400000;
  const recentes: T[] = [];
  const anciennes: T[] = [];
  for (const p of pubs) {
    const t = Date.parse(p.created_at);
    if (Number.isFinite(t) && t >= limite) recentes.push(p);
    else anciennes.push(p);
  }
  return { recentes, anciennes };
}

/**
 * Ce que le fil affiche, dans l'ordre :
 *  - les publications récentes ;
 *  - la carte « Tu es à jour », dès qu'on sait qu'il n'y a plus rien de récent (une publication plus ancienne
 *    est arrivée, ou le serveur n'a plus rien : fin) ;
 *  - le bouton « Publications plus anciennes », puis, une fois déplié, ces publications.
 * Une page pleine de publications récentes sans fin connue : pas de carte (il en reste peut être).
 */
export function elementsFil<T extends { id: string; created_at: string }>(pubs: T[], o: { maintenant: Date; fin: boolean; deplie: boolean; jours?: number }): ElementFil<T>[] {
  if (!pubs.length) return [];
  const { recentes, anciennes } = decouperFil(pubs, o.maintenant, o.jours);
  const r: ElementFil<T>[] = recentes.map((p) => ({ type: 'pub', cle: p.id, p }));
  const aJour = anciennes.length > 0 || o.fin;
  if (!aJour) return r;
  r.push({ type: 'a_jour', cle: 'a_jour', recentes: recentes.length });
  if (anciennes.length) {
    r.push({ type: 'anciennes', cle: 'anciennes', nombre: anciennes.length, deplie: o.deplie });
    if (o.deplie) for (const p of anciennes) r.push({ type: 'pub', cle: p.id, p });
  }
  return r;
}
