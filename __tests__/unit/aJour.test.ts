/** 8 décembre 2026 (passe premium, respect du temps) : « Tu es à jour » puis les publications plus anciennes */
import { decouperFil, elementsFil } from '@/lib/v2/social/aJour';

const maintenant = new Date('2026-12-08T12:00:00Z');
const pub = (id: string, joursAvant: number) => ({ id, created_at: new Date(maintenant.getTime() - joursAvant * 86400000).toISOString() });

test('découpe : 3 derniers jours, puis le reste', () => {
  const { recentes, anciennes } = decouperFil([pub('a', 0.1), pub('b', 2.9), pub('c', 3.1), pub('d', 10)], maintenant);
  expect(recentes.map((p) => p.id)).toEqual(['a', 'b']);
  expect(anciennes.map((p) => p.id)).toEqual(['c', 'd']);
});

test('carte « Tu es à jour » après les récentes, anciennes repliées', () => {
  const l = [pub('a', 0.1), pub('b', 1), pub('c', 5)];
  expect(elementsFil(l, { maintenant, fin: false, deplie: false }).map((e) => e.cle)).toEqual(['a', 'b', 'a_jour', 'anciennes']);
  expect(elementsFil(l, { maintenant, fin: false, deplie: true }).map((e) => e.cle)).toEqual(['a', 'b', 'a_jour', 'anciennes', 'c']);
});

test('page pleine de récentes sans fin connue : pas encore de carte', () => {
  expect(elementsFil([pub('a', 0.1), pub('b', 1)], { maintenant, fin: false, deplie: false }).map((e) => e.cle)).toEqual(['a', 'b']);
  expect(elementsFil([pub('a', 0.1)], { maintenant, fin: true, deplie: false }).map((e) => e.cle)).toEqual(['a', 'a_jour']);
});

test('rien de récent : la carte d’abord, nombre de récentes à zéro', () => {
  const e = elementsFil([pub('c', 5)], { maintenant, fin: true, deplie: false });
  expect(e[0]).toEqual({ type: 'a_jour', cle: 'a_jour', recentes: 0 });
  expect(e[1]).toMatchObject({ type: 'anciennes', nombre: 1 });
  expect(elementsFil([], { maintenant, fin: true, deplie: false })).toEqual([]);
});
