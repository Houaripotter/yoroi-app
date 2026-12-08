/** 8 décembre 2026 : la feuille « Plus d'options » (signaler, masquer, ne plus suivre, bloquer, supprimer) */
import { actionsOptions, raisonsOptions, typeSignalement } from '@/lib/v2/social/optionsCalcul';
import type { CibleOptions } from '@/lib/v2/social/optionsCalcul';

const base: CibleOptions = { genre: 'publication', id: 'p1', auteurId: 'u2', pseudo: 'Lyesse' };

test('la publication d’un autre : signaler, masquer, bloquer', () => {
  expect(actionsOptions(base)).toEqual(['signaler', 'masquer', 'bloquer']);
});

test('quelqu’un que je suis : Ne plus suivre avant Bloquer', () => {
  expect(actionsOptions({ ...base, suivi: true })).toEqual(['signaler', 'masquer', 'ne_plus_suivre', 'bloquer']);
});

test('ma publication ou mon commentaire : seulement Supprimer, jamais Signaler', () => {
  expect(actionsOptions({ ...base, aMoi: true })).toEqual(['supprimer']);
  expect(actionsOptions({ ...base, genre: 'commentaire', aMoi: true, peutSupprimer: true })).toEqual(['supprimer']);
  expect(actionsOptions({ ...base, genre: 'profil', aMoi: true })).toEqual([]);
});

test('le commentaire d’un autre sous ma publication : je peux aussi le supprimer', () => {
  expect(actionsOptions({ ...base, genre: 'commentaire', peutSupprimer: true })).toEqual(['signaler', 'supprimer', 'bloquer']);
  expect(actionsOptions({ ...base, genre: 'commentaire' })).toEqual(['signaler', 'bloquer']);
});

test('un profil : pas de Masquer', () => {
  expect(actionsOptions({ ...base, genre: 'profil' })).toEqual(['signaler', 'bloquer']);
});

test('les cibles et les raisons sont celles du serveur', () => {
  expect(typeSignalement('publication')).toBe('post');
  expect(typeSignalement('commentaire')).toBe('comment');
  expect(typeSignalement('profil')).toBe('profile');
  const serveur = ['triche', 'insulte', 'contenu_choquant', 'spam', 'usurpation', 'mineur', 'autre'];
  for (const g of ['publication', 'commentaire', 'profil'] as const) {
    const r = raisonsOptions(g);
    expect(r.every((x) => serveur.includes(x))).toBe(true);
    expect(r[r.length - 1]).toBe('autre');
  }
  expect(raisonsOptions('publication')).toHaveLength(5);
  expect(raisonsOptions('profil')).toContain('usurpation');
});
