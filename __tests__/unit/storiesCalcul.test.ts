/** 8 décembre 2026 : les stories (expiration, vu ou non vu, ordre des ronds, lecture) */
import { estFonctionAbsente, estNonVue, estVivante, grouperStories, indiceGroupe, marquerVueLocale, ordonnerRonds, positionPrecedente, positionSuivante, premiereNonVue } from '@/lib/v2/social/storiesCalcul';
import type { Story } from '@/lib/v2/social/storiesCalcul';
import { cibleSignalement, actionsOptions } from '@/lib/v2/social/optionsCalcul';

const MAINTENANT = Date.parse('2026-12-08T12:00:00Z');
const h = (n: number) => new Date(MAINTENANT - n * 3600 * 1000).toISOString();
const st = (id: string, author: string, ilYa: number, o: Partial<Story> = {}): Story => ({
  id, author, pseudo: author, avatar_key: 'kabuto', body: 'salut', photo_path: null, fond: 'yoroi',
  created_at: h(ilYa), expires_at: new Date(Date.parse(h(ilYa)) + 24 * 3600 * 1000).toISOString(),
  is_mine: false, seen_by_me: false, views: null, ...o,
});

test('une story vit 24 heures', () => {
  expect(estVivante(st('a', 'x', 1), MAINTENANT)).toBe(true);
  expect(estVivante(st('a', 'x', 23.9), MAINTENANT)).toBe(true);
  expect(estVivante(st('a', 'x', 24), MAINTENANT)).toBe(false);
  expect(estVivante(st('a', 'x', 30), MAINTENANT)).toBe(false);
  // expirée plus tôt par le serveur
  expect(estVivante(st('a', 'x', 1, { expires_at: h(0.5) }), MAINTENANT)).toBe(false);
  expect(estVivante(st('a', 'x', 1, { created_at: 'pas une date' }), MAINTENANT)).toBe(false);
});

test('vu ou non vu, les miennes comptent comme vues', () => {
  expect(estNonVue(st('a', 'x', 1))).toBe(true);
  expect(estNonVue(st('a', 'x', 1, { seen_by_me: true }))).toBe(false);
  expect(estNonVue(st('a', 'moi', 1, { is_mine: true }))).toBe(false);
  const l = marquerVueLocale([st('a', 'x', 1), st('b', 'x', 2)], 'a');
  expect(l.map((s) => s.seen_by_me)).toEqual([true, false]);
});

test('groupes : la mienne, puis non vues, puis vues ; la plus ancienne d abord ; expirées retirées', () => {
  const g = grouperStories([
    st('v1', 'vu', 1, { seen_by_me: true }),
    st('n2', 'neuf', 1),
    st('n1', 'neuf', 5, { seen_by_me: true }),
    st('m1', 'moi', 2, { is_mine: true }),
    st('vieux', 'neuf', 30),
    st('n2', 'neuf', 1),
  ], MAINTENANT);
  expect(g.map((x) => x.auteur)).toEqual(['moi', 'neuf', 'vu']);
  expect(g[1].stories.map((s) => s.id)).toEqual(['n1', 'n2']);
  expect(premiereNonVue(g[1])).toBe(1);
  expect(premiereNonVue(g[2])).toBe(0);
  expect(indiceGroupe(g, 'vu')).toBe(2);
  expect(indiceGroupe(g, 'personne')).toBe(-1);
});

test('ronds : toi, stories pas vues, stories vues, puis les autres ; les suivis avec story ont leur rond', () => {
  const e = (id: string, moi: boolean, seances: number) => ({ id, pseudo: id, avatar: 'kabuto', moi, seances });
  const groupes = grouperStories([st('a', 'zoe', 1), st('b', 'bob', 1, { seen_by_me: true }), st('c', 'suivi', 2)], MAINTENANT);
  const r = ordonnerRonds([e('ana', false, 9), e('moi', true, 1), e('zoe', false, 0), e('bob', false, 4)], groupes);
  expect(r.map((x) => x.id)).toEqual(['moi', 'zoe', 'suivi', 'bob', 'ana']);
  expect(r.map((x) => x.story)).toEqual(['aucune', 'non_vue', 'non_vue', 'vue', 'aucune']);
  expect(r.find((x) => x.id === 'suivi')?.seances).toBeNull();
  expect(r.find((x) => x.id === 'suivi')?.entree).toBeNull();
  expect(r.find((x) => x.id === 'bob')?.entree).toBe(3);
});

test('lecture : suivante, précédente, fin', () => {
  const g = grouperStories([st('a1', 'a', 3), st('a2', 'a', 2), st('b1', 'b', 4)], MAINTENANT);
  expect(positionSuivante(g, { groupe: 0, index: 0 })).toEqual({ groupe: 0, index: 1 });
  expect(positionSuivante(g, { groupe: 0, index: 1 })).toEqual({ groupe: 1, index: 0 });
  expect(positionSuivante(g, { groupe: 1, index: 0 })).toBeNull();
  expect(positionPrecedente(g, { groupe: 1, index: 0 })).toEqual({ groupe: 0, index: 1 });
  expect(positionPrecedente(g, { groupe: 0, index: 0 })).toEqual({ groupe: 0, index: 0 });
});

test('fonction absente sur le serveur : repli propre', () => {
  expect(estFonctionAbsente({ code: 'PGRST202', message: 'x' })).toBe(true);
  expect(estFonctionAbsente({ message: 'Could not find the function public.yoroi_stories_amis without parameters in the schema cache' })).toBe(true);
  expect(estFonctionAbsente({ code: '42501', message: 'permission denied' })).toBe(false);
  expect(estFonctionAbsente(null)).toBe(false);
});

test('signaler une story : son auteur, la story dans les détails ; pas de masquer', () => {
  expect(cibleSignalement({ genre: 'story', id: 's1', auteurId: 'u1' })).toEqual({ type: 'profile', id: 'u1', details: 'story s1' });
  expect(cibleSignalement({ genre: 'publication', id: 'p1', auteurId: 'u1' })).toEqual({ type: 'post', id: 'p1' });
  expect(actionsOptions({ genre: 'story', id: 's1', auteurId: 'u1', pseudo: 'x' })).toEqual(['signaler', 'bloquer']);
});
