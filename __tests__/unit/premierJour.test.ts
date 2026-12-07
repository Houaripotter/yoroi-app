/**
 * Premier jour de la semaine (lib/v2/semaine/premierJour.ts), 7 décembre 2026, d'après Hevy : lundi par défaut,
 * ou dimanche. Calendriers, « ta semaine » de l'accueil et « cette semaine » partout.
 */
jest.mock('@react-native-async-storage/async-storage', () => {
  const m = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn((k: string) => Promise.resolve(m.has(k) ? m.get(k) : null)),
      setItem: jest.fn((k: string, v: string) => { m.set(k, v); return Promise.resolve(); }),
      removeItem: jest.fn((k: string) => { m.delete(k); return Promise.resolve(); }),
    },
  };
});
import {
  _oublierPremierJour, casesAvantLe1er, chargerPremierJour, debutSemaineIso, enregistrerPremierJour, lettresSemaine, lirePremierJour, ordreLundi, premierJour, rangDansSemaine,
} from '../../lib/v2/semaine/premierJour';
import { mondayOf, trainingsThisWeek } from '../../lib/v2/trainingWeek';
import { joursDeLaSemaine } from '../../lib/v2/accueil/enPlus';
import type { Training } from '../../lib/database';

// le 9 décembre 2026 est un mercredi ; le 1er décembre 2026 un mardi
const MERCREDI = '2026-12-09';

describe('règle de la semaine', () => {
  it('lecture du réglage : lundi par défaut', () => {
    expect(lirePremierJour(null)).toBe('lundi');
    expect(lirePremierJour('nimporte')).toBe('lundi');
    expect(lirePremierJour('dimanche')).toBe('dimanche');
  });
  it('place du jour dans la semaine', () => {
    const d = new Date(`${MERCREDI}T12:00:00`);
    expect(rangDansSemaine(d, 'lundi')).toBe(2);
    expect(rangDansSemaine(d, 'dimanche')).toBe(3);
    const dim = new Date('2026-12-13T12:00:00');
    expect(rangDansSemaine(dim, 'lundi')).toBe(6);
    expect(rangDansSemaine(dim, 'dimanche')).toBe(0);
  });
  it('début de la semaine', () => {
    expect(debutSemaineIso(MERCREDI, 'lundi')).toBe('2026-12-07');
    expect(debutSemaineIso(MERCREDI, 'dimanche')).toBe('2026-12-06');
    expect(debutSemaineIso('2026-12-13', 'lundi')).toBe('2026-12-07');
    expect(debutSemaineIso('2026-12-13', 'dimanche')).toBe('2026-12-13');
    // passage d'année
    expect(debutSemaineIso('2027-01-01', 'dimanche')).toBe('2026-12-27');
  });
  it('ordre des jours affichés, les données restent 0 = lundi', () => {
    expect(ordreLundi('lundi')).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(ordreLundi('dimanche')).toEqual([6, 0, 1, 2, 3, 4, 5]);
    expect(lettresSemaine(['L', 'M', 'M', 'J', 'V', 'S', 'D'], 'dimanche')).toEqual(['D', 'L', 'M', 'M', 'J', 'V', 'S']);
  });
  it('calendrier du mois', () => {
    expect(casesAvantLe1er(2026, 11, 'lundi')).toBe(1);
    expect(casesAvantLe1er(2026, 11, 'dimanche')).toBe(2);
    // novembre 2026 commence un dimanche
    expect(casesAvantLe1er(2026, 10, 'lundi')).toBe(6);
    expect(casesAvantLe1er(2026, 10, 'dimanche')).toBe(0);
  });
});

describe('cette semaine', () => {
  const s = (date: string) => ({ date, sport: 'musculation' }) as Training;
  const liste = [s('2026-12-06'), s('2026-12-07'), s('2026-12-09')];
  it('lundi : le dimanche d avant compte dans la semaine passée', () => {
    expect(trainingsThisWeek(liste, MERCREDI, 'lundi').map((t) => t.date)).toEqual(['2026-12-07', '2026-12-09']);
  });
  it('dimanche : il compte', () => {
    expect(trainingsThisWeek(liste, MERCREDI, 'dimanche')).toHaveLength(3);
  });
  it('mondayOf reste le lundi (clé de données gardées)', () => {
    expect(mondayOf(MERCREDI)).toBe('2026-12-07');
  });
  it('les 7 jours de l accueil', () => {
    expect(joursDeLaSemaine(liste, MERCREDI, 'lundi').map((j) => j.iso)[0]).toBe('2026-12-07');
    const dim = joursDeLaSemaine(liste, MERCREDI, 'dimanche');
    expect(dim[0].iso).toBe('2026-12-06');
    expect(dim[0].seances).toHaveLength(1);
    expect(dim[6].iso).toBe('2026-12-12');
  });
});

describe('stockage', () => {
  beforeEach(() => _oublierPremierJour());
  it('enregistré puis relu, et lu tout de suite par la règle', async () => {
    expect(await chargerPremierJour()).toBe('lundi');
    await enregistrerPremierJour('dimanche');
    expect(premierJour()).toBe('dimanche');
    expect(debutSemaineIso(MERCREDI)).toBe('2026-12-06');
    _oublierPremierJour();
    expect(await chargerPremierJour()).toBe('dimanche');
    await enregistrerPremierJour('lundi');
  });
});
