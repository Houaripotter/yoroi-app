/**
 * 8 décembre 2026 : la pastille de repos réduite (lib/v2/seance/pastilleRepos.ts) : états, couleurs,
 * marges sûres, aimant au bord le plus proche, place retenue pour la séance.
 */
import {
  aimanterPastille,
  bornerPastille,
  bornesPastille,
  couleursPastille,
  etatPastille,
  oublierPositionPastille,
  positionDepart,
  positionPastilleRetenue,
  retenirPositionPastille,
} from '@/lib/v2/seance/pastilleRepos';

const cadre = { largeur: 390, hauteur: 844, hautSur: 47, basSur: 34, marge: 12 };
const petite = { l: 200, h: 66 };

describe('état de la pastille', () => {
  it('repos, alerte les 10 dernières secondes, fini à zéro', () => {
    expect(etatPastille(90)).toBe('repos');
    expect(etatPastille(11)).toBe('repos');
    expect(etatPastille(10)).toBe('alerte');
    expect(etatPastille(1)).toBe('alerte');
    expect(etatPastille(0)).toBe('fini');
  });
  it('une couleur par état, en clair comme en sombre', () => {
    for (const sombre of [false, true]) {
      const vifs = (['repos', 'alerte', 'fini'] as const).map((e) => couleursPastille(e, sombre).vif);
      expect(new Set(vifs).size).toBe(3);
    }
    expect(couleursPastille('repos', true).chiffres).not.toBe(couleursPastille('repos', false).chiffres);
  });
});

describe('place à l’écran', () => {
  const b = bornesPastille(cadre, petite);
  it('reste sous l’encoche et au-dessus de la barre du bas', () => {
    expect(b.minY).toBe(59);
    expect(b.maxY).toBe(844 - 34 - 12 - 66);
    expect(bornerPastille({ x: -50, y: -50 }, b)).toEqual({ x: 12, y: 59 });
    expect(bornerPastille({ x: 999, y: 999 }, b)).toEqual({ x: b.maxX, y: b.maxY });
  });
  it('se colle au bord le plus proche et garde l’autre direction', () => {
    expect(aimanterPastille({ x: 30, y: 400 }, b)).toEqual({ x: 12, y: 400 });
    expect(aimanterPastille({ x: 160, y: 400 }, b)).toEqual({ x: b.maxX, y: 400 });
    expect(aimanterPastille({ x: 95, y: 80 }, b)).toEqual({ x: 95, y: 59 });
    expect(aimanterPastille({ x: 95, y: 700 }, b)).toEqual({ x: 95, y: b.maxY });
  });
  it('pleine largeur : reste centrée, posée à la hauteur choisie', () => {
    const large = bornesPastille(cadre, { l: 366, h: 66 });
    expect(aimanterPastille({ x: 40, y: 380 }, large)).toEqual({ x: 12, y: 380 });
  });
  it('départ centré en bas, comme l’ancienne barre', () => {
    expect(positionDepart(cadre, petite, 46)).toEqual({ x: 95, y: 844 - 46 - 66 });
  });
});

describe('place retenue', () => {
  beforeEach(() => oublierPositionPastille());
  it('reprise au repos suivant', () => {
    retenirPositionPastille({ x: 12, y: 300 }, 1000);
    expect(positionPastilleRetenue(2000)).toEqual({ x: 12, y: 300 });
  });
  it('oubliée après 3 heures sans repos', () => {
    retenirPositionPastille({ x: 12, y: 300 }, 0);
    expect(positionPastilleRetenue(3 * 3600 * 1000 + 1)).toBeNull();
  });
});
