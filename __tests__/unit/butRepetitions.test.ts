/**
 * 14 décembre 2026 (Houari) : l'objectif de répétitions dit pourquoi, selon ton but (lib/v2/seance/butRepetitions.ts).
 */
import { butDeObjectif, FICHES_BUTS, ORDRE_BUTS, phraseBandeau, SOURCES_REGLE, zoneDeFourchette } from '@/lib/v2/seance/butRepetitions';
import { SOURCES } from '@/lib/v2/programmes/sources';

describe('objectif de répétitions selon le but', () => {
  it('le but vient de l’objectif du coach', () => {
    expect(butDeObjectif('force')).toBe('force');
    expect(butDeObjectif('perte')).toBe('gras');
    expect(butDeObjectif('masse')).toBe('muscle');
    expect(butDeObjectif('recompo')).toBe('muscle');
    expect(butDeObjectif(null)).toBe('muscle');
  });

  it('la zone de la fourchette du programme', () => {
    expect(zoneDeFourchette(3, 6)).toBe('force');
    expect(zoneDeFourchette(8, 12)).toBe('muscle');
    expect(zoneDeFourchette(15, 20)).toBe('endurance');
  });

  it('prise de muscle, 8 à 12 : la zone idéale pour prendre du muscle', () => {
    expect(phraseBandeau('muscle', 8, 12)).toBe('{0} à {1} répétitions : la zone idéale pour prendre du muscle.');
  });

  it('perdre du gras, 8 à 12 : lourd pour garder le muscle', () => {
    expect(phraseBandeau('gras', 8, 12)).toContain('garde ton muscle');
  });

  it('une fourchette de force reste une fourchette de force, quel que soit le but', () => {
    expect(phraseBandeau('gras', 3, 6)).toContain('force');
    expect(phraseBandeau('muscle', 15, 20)).toContain('endurance');
  });

  it('les 4 buts et leurs chiffres', () => {
    expect(ORDRE_BUTS).toEqual(['force', 'muscle', 'gras', 'endurance']);
    expect(FICHES_BUTS.force.reps).toBe('3 à 6 répétitions');
    expect(FICHES_BUTS.force.repos).toBe('Repos de 2 à 3 minutes');
    expect(FICHES_BUTS.muscle.reps).toBe('6 à 12 répétitions');
    expect(FICHES_BUTS.muscle.repos).toBe('Repos de 1 min 30 à 2 min 30');
    expect(FICHES_BUTS.gras.reps).toBe('6 à 12 répétitions');
    expect(FICHES_BUTS.endurance.reps).toBe('15 à 25 répétitions');
    expect(FICHES_BUTS.endurance.repos).toBe('Repos de 30 à 60 secondes');
  });

  it('chaque étude citée existe dans les sources vérifiées de l’app', () => {
    const ids = new Set(SOURCES.map((x) => x.id));
    for (const b of ORDRE_BUTS) for (const id of FICHES_BUTS[b].sources) expect(ids.has(id)).toBe(true);
    for (const id of SOURCES_REGLE) expect(ids.has(id)).toBe(true);
  });
});
