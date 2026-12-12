/**
 * Notification de commentaire : la bonne publication, le bon commentaire (12 décembre 2026).
 */
import { idSur, paramsPublication, positionDefilement, trouverCommentaire } from '@/lib/v2/social/cibleCommentaire';

const P = '11111111-2222-3333-4444-555555555555';
const C1 = 'aaaaaaaa-0000-0000-0000-000000000001';
const C2 = 'aaaaaaaa-0000-0000-0000-000000000002';
const C3 = 'aaaaaaaa-0000-0000-0000-000000000003';
const A = 'bbbbbbbb-0000-0000-0000-00000000000a';
const B = 'bbbbbbbb-0000-0000-0000-00000000000b';

const coms = [
  { id: C1, author: A, body: 'Belle séance !', created_at: '2026-12-10T10:00:00Z' },
  { id: C2, author: B, body: 'Bravo', created_at: '2026-12-10T11:00:00Z' },
  { id: C3, author: A, body: 'Et le squat ?', created_at: '2026-12-11T09:00:00Z' },
];

describe('idSur et paramsPublication', () => {
  it('ne laisse passer que des id bien formés', () => {
    expect(idSur(P)).toBe(P);
    expect(idSur('../settings')).toBeUndefined();
    expect(idSur(12)).toBeUndefined();
  });
  it('lit la publication, le commentaire et son auteur', () => {
    expect(paramsPublication({ post: P, commentaire: C1, acteur: A })).toEqual({ id: P, commentaire: C1, auteur: A });
    expect(paramsPublication({ post: P, comment: C2 })).toEqual({ id: P, commentaire: C2 });
    expect(paramsPublication({ post: P, commentaire: 'x' })).toEqual({ id: P });
    expect(paramsPublication({ post: 'nope' })).toBeNull();
    expect(paramsPublication(null)).toBeNull();
  });
});

describe('trouverCommentaire', () => {
  it('par son id', () => {
    expect(trouverCommentaire(coms, { commentaire: C1, auteur: A })).toBe(C1);
  });
  it('sans id : le plus récent de son auteur', () => {
    expect(trouverCommentaire(coms, { auteur: A })).toBe(C3);
  });
  it('sans id, avec l’extrait : celui qui commence pareil', () => {
    expect(trouverCommentaire(coms, { auteur: A, extrait: 'belle  séance' })).toBe(C1);
  });
  it('id disparu : repli sur l’auteur ; rien sinon', () => {
    expect(trouverCommentaire(coms, { commentaire: P, auteur: B })).toBe(C2);
    expect(trouverCommentaire(coms, { commentaire: P })).toBeNull();
    expect(trouverCommentaire(coms, {})).toBeNull();
    expect(trouverCommentaire([], { auteur: A })).toBeNull();
  });
});

describe('positionDefilement', () => {
  it('laisse de l’air au dessus, jamais négatif', () => {
    expect(positionDefilement(400, 300)).toBe(604);
    expect(positionDefilement(10, 20)).toBe(0);
  });
});
