import { casesCorps, premierDernier } from '@/lib/v2/progres/casesCorps';

describe('cases du thème Corps (maquette 14A)', () => {
  it('dit ce qui a bougé et si c’est dans le bon sens', () => {
    const r = casesCorps({
      taille: { premier: 107.4, dernier: 94, nb: 9 },
      gras: { premier: 25.8, dernier: 26.6, nb: 5 },
      muscle: { premier: 61.6, dernier: 59.9, nb: 5 },
    });
    expect(r.map((x) => [x.cle, x.ecart, x.bon])).toEqual([
      ['taille', -13.4, true],
      ['gras', 0.8, false],
      ['muscle', -1.7, false],
    ]);
  });
  it('une seule mesure : pas d’écart, pas de jugement ; rien sans mesure', () => {
    expect(casesCorps({ taille: { premier: 90, dernier: 90, nb: 1 }, gras: null, muscle: null })).toEqual([{ cle: 'taille', valeur: 90, unite: 'cm', ecart: null, bon: null }]);
  });
  it('premierDernier ignore les trous', () => {
    expect(premierDernier([{ v: undefined }, { v: 3 }, { v: null }, { v: 5 }], (p) => p.v)).toEqual({ premier: 3, dernier: 5, nb: 2 });
    expect(premierDernier([], () => 1)).toBeNull();
  });
});
