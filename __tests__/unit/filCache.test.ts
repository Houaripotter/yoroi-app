/** 8 décembre 2026 (passe premium de l'espace Amis) : liens de photos gardés 50 minutes, proportions bornées */
import { borneRatio, DUREE_LIEN_MS, garderLien, lienEnCache } from '@/lib/v2/social/filCache';
import type { CacheLiens } from '@/lib/v2/social/filCache';

test('un lien gardé sert jusqu’à 50 minutes, puis il est oublié', () => {
  const c: CacheLiens = new Map();
  garderLien(c, 'a/b.jpg', 'https://x/1', 1000);
  expect(lienEnCache(c, 'a/b.jpg', 1000 + DUREE_LIEN_MS - 1)).toBe('https://x/1');
  expect(lienEnCache(c, 'a/b.jpg', 1000 + DUREE_LIEN_MS)).toBeNull();
  expect(c.size).toBe(0);
});

test('le cache ne dépasse pas sa taille, les plus anciens sortent', () => {
  const c: CacheLiens = new Map();
  for (let i = 0; i < 5; i++) garderLien(c, `p${i}`, `u${i}`, 0, 3);
  expect([...c.keys()]).toEqual(['p2', 'p3', 'p4']);
});

test('proportions bornées entre 0,6 et 1,6', () => {
  expect(borneRatio(0, 10)).toBeNull();
  expect(borneRatio(1000, 1000)).toBe(1);
  expect(borneRatio(100, 1000)).toBe(0.6);
  expect(borneRatio(4000, 1000)).toBe(1.6);
});
