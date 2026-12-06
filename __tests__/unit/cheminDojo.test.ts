import { etapesDuChemin, niveauLePlusProche } from '@/lib/v2/dojo/chemin';

describe('Ton chemin du Dojo (maquette 18B)', () => {
  it('met le coffre du jour en premier, puis deux récompenses proches et le reste plus tard', () => {
    const e = etapesDuChemin({
      coffre: { etat: 'verrouille', grandDans: 5 },
      piece: { resteXp: 750, progres: 0.62 },
      sceau: { current: 15, target: 25 },
      scene: { reste: 22 },
      niveau: { remaining: 14, progress: 0.1 },
      rang: { resteXp: 2000 },
    });
    expect(e.map((x) => x.kind)).toEqual(['coffre', 'piece', 'sceau', 'grand_coffre', 'scene', 'niveau', 'rang']);
    expect(e.map((x) => x.etat)).toEqual(['maintenant', 'proche', 'proche', 'plus_tard', 'plus_tard', 'plus_tard', 'plus_tard']);
    expect(e[2].progres).toBeCloseTo(0.6);
  });

  it('ne montre ni le coffre déjà ouvert ni le grand coffre du jour, ni ce qui est déjà gagné', () => {
    const e = etapesDuChemin({ coffre: { etat: 'ouvert', grandDans: 0 }, piece: { resteXp: 0, progres: 1 }, sceau: { current: 25, target: 25 } });
    expect(e).toEqual([]);
  });

  it('choisit le sport le plus proche de son niveau suivant', () => {
    const b = [
      { sport: 'marche', next: {}, remaining: 11 },
      { sport: 'muscu', next: {}, remaining: 14 },
      { sport: 'foot', next: {}, remaining: 8 },
      { sport: 'jjb', next: null, remaining: 0 },
    ];
    expect(niveauLePlusProche(b)?.sport).toBe('foot');
    expect(niveauLePlusProche([])).toBeNull();
  });
});
