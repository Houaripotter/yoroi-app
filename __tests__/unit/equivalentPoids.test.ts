import { equivalentPoids, OBJETS_ILLUSTRES, OBJETS_POIDS, phraseEquivalent } from '@/lib/v2/seance/equivalentPoids';

describe('poids soulevé en objets', () => {
  it('rien sous le plus léger objet illustré (le loup, 50 kg)', () => {
    expect(equivalentPoids(0)).toBeNull();
    expect(equivalentPoids(49)).toBeNull();
    expect(equivalentPoids(NaN)).toBeNull();
  });
  it('le plus gros objet illustré dépassé', () => {
    expect(equivalentPoids(50)).toEqual({ objet: 'loup', nombre: 1 });
    expect(equivalentPoids(120)).toEqual({ objet: 'panda', nombre: 1 });
    expect(equivalentPoids(200)).toEqual({ objet: 'moto', nombre: 1 });
    expect(equivalentPoids(1600)).toEqual({ objet: 'hippopotame', nombre: 1 });
    expect(equivalentPoids(2500)).toEqual({ objet: 'rhinoceros', nombre: 1 });
    expect(equivalentPoids(8000)).toEqual({ objet: 'trex', nombre: 1 });
    expect(equivalentPoids(30000)).toEqual({ objet: 'baleine', nombre: 1 });
    expect(equivalentPoids(90000)).toEqual({ objet: 'avion', nombre: 2 });
  });
  it('tout le catalogue est illustré', () => {
    expect([...OBJETS_ILLUSTRES].sort()).toEqual(OBJETS_POIDS.map((o) => o.id).sort());
  });
  it('jamais un objet sans illustration (plus aucun emoji sur une carte)', () => {
    for (let kg = 0; kg <= 100000; kg += 250) {
      const e = equivalentPoids(kg);
      if (e) expect(OBJETS_ILLUSTRES).toContain(e.objet);
    }
  });
  it('les objets à venir se branchent en les ajoutant à la liste', () => {
    expect(equivalentPoids(160, ['moto', 'gorille'])).toEqual({ objet: 'gorille', nombre: 1 });
    expect(equivalentPoids(5000, OBJETS_POIDS.map((o) => o.id))).toEqual({ objet: 'elephant', nombre: 1 });
    expect(equivalentPoids(1000, [])).toBeNull();
  });
  it('chaque objet du catalogue a sa phrase', () => {
    for (const o of OBJETS_POIDS) expect(phraseEquivalent({ objet: o.id, nombre: 2 })).toContain('2');
  });
  it('phrase au singulier et au pluriel', () => {
    expect(phraseEquivalent({ objet: 'cheval', nombre: 1 })).toBe('Autant qu’un cheval soulevé aujourd’hui.');
    expect(phraseEquivalent({ objet: 'cheval', nombre: 3 })).toBe('Autant que 3 chevaux soulevés aujourd’hui.');
    expect(phraseEquivalent({ objet: 'ambulance', nombre: 1 })).toBe('Autant qu’une ambulance soulevée aujourd’hui.');
  });
});
