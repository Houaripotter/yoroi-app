/** 8 décembre 2026 (passe premium) : gestes affichés tout de suite, confirmés par le serveur, retour arrière propre */
import { appliquerJaime, BasculeJaime, estEvenementJaime, etatJaime, fusionnerFil, geste, marquerSuivi } from '@/lib/v2/social/filOptimiste';

const pub = (id: string, o: Partial<{ author: string; likes: number; liked_by_me: boolean; followed_by_me: boolean; comments: number; body: string }> = {}) => ({
  id,
  author: o.author ?? 'a',
  likes: o.likes ?? 0,
  liked_by_me: o.liked_by_me ?? false,
  followed_by_me: o.followed_by_me ?? false,
  comments: o.comments ?? 0,
  body: o.body ?? 'x',
  summary: { minutes: 30 },
});

test('etatJaime : le compte suit, jamais sous zéro', () => {
  expect(etatJaime({ aime: false, nb: 2 }, true)).toEqual({ aime: true, nb: 3 });
  expect(etatJaime({ aime: true, nb: 0 }, false)).toEqual({ aime: false, nb: 0 });
  const meme = { aime: true, nb: 4 };
  expect(etatJaime(meme, true)).toBe(meme);
});

test('appliquerJaime ne touche que la bonne carte, les autres gardent leur objet', () => {
  const l = [pub('1'), pub('2', { likes: 3 })];
  const r = appliquerJaime(l, '2', true);
  expect(r[0]).toBe(l[0]);
  expect(r[1]).toMatchObject({ liked_by_me: true, likes: 4 });
  expect(appliquerJaime(r, '2', true)).toBe(r);
});

test('marquerSuivi et retour arrière', () => {
  const l = [pub('1', { author: 'k' }), pub('2', { author: 'z' }), pub('3', { author: 'k' })];
  const s = marquerSuivi(l, 'k', true);
  expect(s.filter((p) => p.followed_by_me).map((p) => p.id)).toEqual(['1', '3']);
  expect(s[1]).toBe(l[1]);
  const retour = marquerSuivi(s, 'k', false);
  expect(retour.every((p) => !p.followed_by_me)).toBe(true);
});

test('fusionnerFil garde les objets inchangés et la même liste si rien ne change', () => {
  const a = [pub('1'), pub('2')];
  const memes = fusionnerFil(a, [pub('1'), pub('2')]);
  expect(memes).toBe(a);
  const b = fusionnerFil(a, [pub('0'), pub('1'), pub('2', { likes: 1 })]);
  expect(b[1]).toBe(a[0]);
  expect(b[2]).not.toBe(a[1]);
  expect(b[2].likes).toBe(1);
  expect(fusionnerFil(null, a)).toBe(a);
});

test('estEvenementJaime', () => {
  expect(estEvenementJaime({ genre: 'jaime', id: 'x', aime: true })).toBe(true);
  expect(estEvenementJaime(undefined)).toBe(false);
  expect(estEvenementJaime({ genre: 'autre' })).toBe(false);
});

test('geste : appliqué tout de suite, annulé si le serveur refuse', async () => {
  const journal: string[] = [];
  const ok = await geste({ appliquer: () => journal.push('a'), serveur: async () => 7, annuler: () => journal.push('x') });
  expect(ok).toEqual({ ok: true, valeur: 7 });
  const ko = await geste({ appliquer: () => journal.push('a'), serveur: async () => { throw new Error('reseau'); }, annuler: () => journal.push('x') });
  expect(ko.ok).toBe(false);
  expect(journal).toEqual(['a', 'a', 'x']);
});

test('BasculeJaime : affiché tout de suite, un seul appel à la fois, rattrape les touchers pendant l’envoi', async () => {
  let serveur = false;
  const appels: number[] = [];
  let liberer: () => void = () => {};
  const basculer = () =>
    new Promise<boolean>((ok) => {
      appels.push(1);
      liberer = () => { serveur = !serveur; ok(serveur); };
    });
  const vus: boolean[] = [];
  const b = new BasculeJaime(false, basculer, (a) => vus.push(a), () => {});
  const p1 = b.vouloir(); // aimer
  expect(vus).toEqual([true]);
  void b.vouloir(); // ne plus aimer pendant l'envoi
  void b.vouloir(); // puis aimer encore
  expect(vus).toEqual([true, false, true]);
  liberer();
  await p1;
  expect(appels.length).toBe(1);
  expect(b.etat).toBe(true);
  expect(serveur).toBe(true);
});

test('BasculeJaime : le serveur refuse, retour à l’état confirmé et message', async () => {
  const vus: boolean[] = [];
  const erreurs: unknown[] = [];
  const b = new BasculeJaime(false, async () => { throw new Error('reseau'); }, (a) => vus.push(a), (e) => erreurs.push(e));
  await b.vouloir(true);
  expect(vus).toEqual([true, false]);
  expect(b.etat).toBe(false);
  expect(erreurs.length).toBe(1);
  // une publication relue fait foi quand rien n'est en cours
  expect(b.recaler(true)).toBe(true);
  expect(b.etat).toBe(true);
});
