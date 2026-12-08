/** 8 décembre 2026 : les calculs de l'espace Amis repris d'INRO (palier, chiffres du profil, ronds, qui a aimé) */
import { chiffresSuivis, coteCase, palierSeances, partagerQuiAime, publicationsDuProfil, trierRonds } from '@/lib/v2/social/profilSocialCalcul';

describe('palierSeances', () => {
  test('au départ sans séance', () => {
    const p = palierSeances(0);
    expect(p.actuel.id).toBe('depart');
    expect(p.suivant?.id).toBe('bronze');
    expect(p.manque).toBe(1);
    expect(p.part).toBe(0);
  });
  test('bronze à 1, argent à 3, or à 5, diamant à 7', () => {
    expect(palierSeances(1).actuel.id).toBe('bronze');
    expect(palierSeances(2).actuel.id).toBe('bronze');
    expect(palierSeances(3).actuel.id).toBe('argent');
    expect(palierSeances(5).actuel.id).toBe('or');
    expect(palierSeances(7).actuel.id).toBe('diamant');
  });
  test('avancée vers le palier suivant', () => {
    const p = palierSeances(2);
    expect(p.suivant?.id).toBe('argent');
    expect(p.part).toBeCloseTo(0.5);
    expect(p.manque).toBe(1);
  });
  test('au plus haut palier : barre pleine, rien ne manque', () => {
    const p = palierSeances(12);
    expect(p.suivant).toBeNull();
    expect(p.part).toBe(1);
    expect(p.manque).toBe(0);
  });
  test('valeurs folles ramenées à zéro', () => {
    expect(palierSeances(-3).actuel.id).toBe('depart');
    expect(palierSeances(Number.NaN).actuel.id).toBe('depart');
    expect(palierSeances(2.9).actuel.id).toBe('bronze');
  });
});

describe('chiffresSuivis', () => {
  test('compte seulement les liens acceptés, et les demandes à part', () => {
    const r = chiffresSuivis([
      { direction: 'abonne', status: 'accepted' },
      { direction: 'abonne', status: 'accepted' },
      { direction: 'abonne', status: 'pending' },
      { direction: 'abonnement', status: 'accepted' },
      { direction: 'abonnement', status: 'pending' },
    ]);
    expect(r).toEqual({ abonnes: 2, abonnements: 1, demandes: 1 });
  });
  test('liste vide', () => {
    expect(chiffresSuivis([])).toEqual({ abonnes: 0, abonnements: 0, demandes: 0 });
  });
});

describe('trierRonds', () => {
  test('toi d’abord, puis les plus actifs, puis par pseudo', () => {
    const r = trierRonds([
      { pseudo: 'zoe', moi: false, seances: 2 },
      { pseudo: 'ali', moi: false, seances: 2 },
      { pseudo: 'moi', moi: true, seances: 0 },
      { pseudo: 'bob', moi: false, seances: 5 },
    ]);
    expect(r.map((x) => x.pseudo)).toEqual(['moi', 'bob', 'ali', 'zoe']);
  });
  test('ne modifie pas la liste d’origine', () => {
    const l = [{ pseudo: 'b', moi: false, seances: 1 }, { pseudo: 'a', moi: true, seances: 0 }];
    trierRonds(l);
    expect(l[0].pseudo).toBe('b');
  });
});

describe('publicationsDuProfil', () => {
  test('les plus récentes d’abord, sans doublon, sans celles des autres', () => {
    const r = publicationsDuProfil([
      { id: 'a', created_at: '2026-12-01T10:00:00Z', is_mine: true },
      { id: 'b', created_at: '2026-12-03T10:00:00Z', is_mine: true },
      { id: 'a', created_at: '2026-12-01T10:00:00Z', is_mine: true },
      { id: 'c', created_at: '2026-12-04T10:00:00Z', is_mine: false },
    ]);
    expect(r.map((x) => x.id)).toEqual(['b', 'a']);
  });
});

describe('partagerQuiAime', () => {
  test('ceux qu’on ne peut pas voir sont seulement comptés', () => {
    expect(partagerQuiAime(5, 2)).toEqual({ autres: 3 });
    expect(partagerQuiAime(2, 2)).toEqual({ autres: 0 });
    expect(partagerQuiAime(1, 3)).toEqual({ autres: 0 });
    expect(partagerQuiAime(-1, 0)).toEqual({ autres: 0 });
  });
});

describe('coteCase', () => {
  test('trois cases qui tiennent dans la largeur', () => {
    const cote = coteCase(390);
    expect(cote * 3 + 4 * 2 + 32).toBeLessThanOrEqual(390);
    expect(cote).toBeGreaterThan(100);
  });
  test('largeur plafonnée sur tablette', () => {
    expect(coteCase(1200)).toBe(coteCase(640));
  });
});
