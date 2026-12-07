/**
 * Préremplissage des séries, « valeurs des séances précédentes » (lib/v2/seances/preremplissage.ts),
 * 7 décembre 2026, d'après Hevy.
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
jest.mock('react-native', () => ({ DeviceEventEmitter: { emit: jest.fn(), addListener: jest.fn(() => ({ remove: jest.fn() })) } }));
import {
  avecFaitsDuProgramme, avecOrigine, cadreDe, chargerModePrerempl, chargerOrigines, enregistrerModePrerempl, historiqueSelonMode,
  lireModePrerempl, lireOrigines, retenirOrigine, seancesDuCadre, selonMode,
} from '../../lib/v2/seances/preremplissage';
import { buildExerciseHistory } from '../../lib/v2/seance/history';
import { seancesDeLExo } from '../../lib/v2/programmes/progression';
import type { Training } from '../../lib/database';

const seance = (id: number, date: string, poids: number): Training => ({
  id, date, sport: 'musculation', exercises: [{ name: 'Développé Couché (Barre)', setsData: [{ weight: poids, reps: 8 }] }] as Training['exercises'],
});
// la plus récente (12/06) est une séance libre ; le programme a été fait le 10/06 à 60 kg
const toutes = [seance(1, '2026-06-01', 50), seance(2, '2026-06-10', 60), seance(3, '2026-06-12', 80)];
const origines = { '1': 'prog:ppl', '2': 'prog:ppl' };
const NOM = 'Développé Couché (Barre)';

describe('le choix', () => {
  it('par défaut : la dernière fois sur cet exercice', () => {
    expect(lireModePrerempl(null)).toBe('exercice');
    expect(lireModePrerempl('nimporte')).toBe('exercice');
    expect(lireModePrerempl('programme')).toBe('programme');
    expect(lireModePrerempl('rien')).toBe('rien');
  });
  it('enregistré puis relu', async () => {
    await enregistrerModePrerempl('rien');
    expect(await chargerModePrerempl()).toBe('rien');
  });
});

describe('le cadre d\'une séance', () => {
  it('programme d\'abord, puis séance enregistrée, sinon aucun', () => {
    expect(cadreDe({ programme: { id: 'ppl' }, maSeance: 'x' })).toBe('prog:ppl');
    expect(cadreDe({ maSeance: 'x' })).toBe('seance:x');
    expect(cadreDe({})).toBeNull();
  });
  it('les séances du cadre', () => {
    expect(seancesDuCadre(toutes, origines, 'prog:ppl').map((t) => t.id)).toEqual([1, 2]);
    expect(seancesDuCadre(toutes, origines, 'prog:autre')).toEqual([]);
    expect(seancesDuCadre(toutes, origines, null)).toEqual([]);
  });
});

describe('historique par exercice selon le choix', () => {
  const tout = buildExerciseHistory(toutes).map;
  const cadre = buildExerciseHistory(seancesDuCadre(toutes, origines, 'prog:ppl')).map;
  it('dernière fois partout : 80 kg (la séance libre)', () => {
    expect(historiqueSelonMode('exercice', NOM, tout, cadre)?.lastSets[0].weight).toBe(80);
  });
  it('dernière fois dans ce programme : 60 kg', () => {
    expect(historiqueSelonMode('programme', NOM, tout, cadre)?.lastSets[0].weight).toBe(60);
  });
  it('jamais fait dans ce programme : retombe sur la dernière fois partout', () => {
    const vide = buildExerciseHistory([]).map;
    expect(historiqueSelonMode('programme', NOM, tout, vide)?.lastSets[0].weight).toBe(80);
    expect(historiqueSelonMode('programme', NOM, tout, null)?.lastSets[0].weight).toBe(80);
  });
  it('ne rien préremplir : aucun historique', () => {
    expect(historiqueSelonMode('rien', NOM, tout, cadre)).toBeUndefined();
  });
});

describe('séances passées au coach du programme selon le choix', () => {
  const lire = (l: Training[]) => () => seancesDeLExo(l, NOM);
  const duProg = seancesDuCadre(toutes, origines, 'prog:ppl');
  it('partout, dans le programme, rien', () => {
    expect(selonMode('exercice', lire(toutes), lire(duProg))[0][0].weight).toBe(80);
    expect(selonMode('programme', lire(toutes), lire(duProg))[0][0].weight).toBe(60);
    expect(selonMode('rien', lire(toutes), lire(duProg))).toEqual([]);
  });
  it('programme sans séance de cet exercice : tout l\'historique', () => {
    expect(selonMode('programme', lire(toutes), lire([]))[0][0].weight).toBe(80);
  });
});

describe('origines gardées', () => {
  it('lecture tolérante', () => {
    expect(lireOrigines(null)).toEqual({});
    expect(lireOrigines('pas du json')).toEqual({});
    expect(lireOrigines(JSON.stringify({ '4': 'prog:a', x: 'prog:b', '5': 'autre', '6': 3 }))).toEqual({ '4': 'prog:a' });
  });
  it('ajout borné, rien sans cadre ni numéro', () => {
    expect(avecOrigine({}, 7, 'seance:s')).toEqual({ '7': 'seance:s' });
    expect(avecOrigine({}, 7, null)).toEqual({});
    expect(avecOrigine({}, undefined, 'prog:a')).toEqual({});
    let o = {};
    for (let i = 1; i <= 650; i++) o = avecOrigine(o, i, 'prog:a');
    expect(Object.keys(o)).toHaveLength(600);
  });
  it('les séances notées par le programme en cours comptent, sans écraser', () => {
    expect(avecFaitsDuProgramme({ '2': 'seance:s' }, 'ppl', [{ trainingId: 2 }, { trainingId: 3 }, {}])).toEqual({ '2': 'seance:s', '3': 'prog:ppl' });
    expect(avecFaitsDuProgramme({}, null, [{ trainingId: 3 }])).toEqual({});
  });
  it('écrite puis relue', async () => {
    await retenirOrigine(12, 'prog:ppl');
    await retenirOrigine(13, 'seance:s');
    expect(await chargerOrigines()).toEqual({ '12': 'prog:ppl', '13': 'seance:s' });
  });
});
