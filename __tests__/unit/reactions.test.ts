/** 8 décembre 2026 (passe premium) : réactions sportives Respect, Record, Courage, repli sur le j'aime */
import { appliquerReaction, fonctionAbsente, reactionsTriees, regrouperReactions, SANS_REACTION } from '@/lib/v2/social/reactionsCalcul';

test('choisir, changer puis retirer sa réaction : les comptes suivent', () => {
  const a = appliquerReaction(SANS_REACTION, 'respect');
  expect(a).toEqual({ compte: { respect: 1 }, moi: 'respect' });
  const b = appliquerReaction({ compte: { respect: 3, courage: 1 }, moi: 'respect' }, 'courage');
  expect(b).toEqual({ compte: { respect: 2, courage: 2 }, moi: 'courage' });
  const c = appliquerReaction({ compte: { record: 1 }, moi: 'record' }, null);
  expect(c).toEqual({ compte: {}, moi: null });
  expect(appliquerReaction(a, 'respect')).toBe(a);
  expect(SANS_REACTION).toEqual({ compte: {}, moi: null });
});

test('tri : la plus donnée d’abord, ordre fixe à égalité, zéro absent', () => {
  expect(reactionsTriees({ compte: { courage: 2, respect: 2, record: 5 }, moi: null }).map((x) => x.type)).toEqual(['record', 'respect', 'courage']);
  expect(reactionsTriees({ compte: { respect: 0 }, moi: null })).toEqual([]);
  expect(reactionsTriees(null)).toEqual([]);
});

test('regroupement des lignes du serveur, chaque publication demandée a son état', () => {
  const r = regrouperReactions(['a', 'b'], [
    { post_id: 'a', type: 'respect', total: 2, mine: true },
    { post_id: 'a', type: 'courage', total: 1, mine: false },
    { post_id: 'a', type: 'inconnu', total: 9, mine: false },
  ]);
  expect(r.a).toEqual({ compte: { respect: 2, courage: 1 }, moi: 'respect' });
  expect(r.b).toEqual({ compte: {}, moi: null });
});

test('fonction absente du serveur : repli sur le j’aime', () => {
  expect(fonctionAbsente({ code: 'PGRST202', message: 'Could not find the function public.yoroi_reactions' })).toBe(true);
  expect(fonctionAbsente({ message: 'function public.yoroi_reagir(uuid, text) does not exist' })).toBe(true);
  expect(fonctionAbsente({ code: '42501', message: 'permission denied' })).toBe(false);
  expect(fonctionAbsente(null)).toBe(false);
});
