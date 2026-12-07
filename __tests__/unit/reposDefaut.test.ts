/**
 * Repos par défaut (lib/v2/seances/reposDefaut.ts) et son effet sur le repos de chaque exercice
 * (lib/v2/seances/reposConseille.ts), 7 décembre 2026, d'après les réglages de Hevy.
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { _oublierReposDefaut, chargerReposDefaut, CLE_REPOS_DEFAUT, dureeDefautValide, dureeFixe, enregistrerReposDefaut, lireReposDefaut, pasReposDefaut, REPOS_DEFAUT_EVENT } from '../../lib/v2/seances/reposDefaut';
import { raisonRepos, reposAJour, reposConseille, titreRepos } from '../../lib/v2/seances/reposConseille';

describe('lecture du réglage', () => {
  it('rien ou illisible : conseillé par YOROI', () => {
    expect(lireReposDefaut(null)).toBe('conseille');
    expect(lireReposDefaut('')).toBe('conseille');
    expect(lireReposDefaut('conseille')).toBe('conseille');
    expect(lireReposDefaut('abc')).toBe('conseille');
  });
  it('une durée : ramenée entre 15 s et 5 min, au pas de 15 s', () => {
    expect(lireReposDefaut('90')).toBe(90);
    expect(lireReposDefaut('5')).toBe(15);
    expect(lireReposDefaut('1000')).toBe(300);
    expect(lireReposDefaut('100')).toBe(105);
    expect(dureeDefautValide(Number.NaN)).toBeNull();
  });
  it('durée fixe à passer au calcul', () => {
    expect(dureeFixe('conseille')).toBeNull();
    expect(dureeFixe(120)).toBe(120);
  });
  it('moins et plus 15 s, sans sortir des bornes', () => {
    expect(pasReposDefaut(90, 15)).toBe(105);
    expect(pasReposDefaut(15, -15)).toBe(15);
    expect(pasReposDefaut(300, 15)).toBe(300);
    expect(pasReposDefaut('conseille', 15)).toBe(105);
  });
});

describe('stockage', () => {
  beforeEach(() => _oublierReposDefaut());
  it('par défaut, conseillé ; une durée enregistrée est relue et annoncée', async () => {
    expect(await chargerReposDefaut()).toBe('conseille');
    await enregistrerReposDefaut(120);
    expect(await AsyncStorage.getItem(CLE_REPOS_DEFAUT)).toBe('120');
    expect(DeviceEventEmitter.emit).toHaveBeenCalledWith(REPOS_DEFAUT_EVENT, 120);
    _oublierReposDefaut();
    expect(await chargerReposDefaut()).toBe(120);
    await enregistrerReposDefaut('conseille');
    _oublierReposDefaut();
    expect(await chargerReposDefaut()).toBe('conseille');
  });
});

describe('ordre de décision du repos', () => {
  const base = { nom: 'Curl Barre EZ', objectif: 'muscle' as const };
  it('sans durée fixe : le conseil, comme avant', () => {
    expect(reposConseille(base)).toEqual({ sec: 75, raison: 'muscle_isolation' });
    expect(reposConseille({ ...base, reposDefaut: null })).toEqual({ sec: 75, raison: 'muscle_isolation' });
  });
  it('durée fixe : elle remplace le conseil', () => {
    expect(reposConseille({ ...base, reposDefaut: 120 })).toEqual({ sec: 120, raison: 'defaut' });
  });
  it('ton repos réglé à la main garde la priorité, puis le programme', () => {
    expect(reposConseille({ ...base, reposDefaut: 120, reposRetenu: 45 })).toEqual({ sec: 45, raison: 'toi' });
    expect(reposConseille({ ...base, reposDefaut: 120, reposProgramme: 60 })).toEqual({ sec: 60, raison: 'programme' });
  });
  it('les textes', () => {
    expect(titreRepos({ sec: 120, raison: 'defaut' })).toBe('Ton repos 2 min');
    expect(raisonRepos('defaut')).toBe('Ton repos par défaut, choisi dans Réglages');
  });
});

describe('changement en pleine séance', () => {
  it('un repos conseillé suit la nouvelle durée fixe, puis revient au conseil', () => {
    const conseil = { sec: 75, raison: 'muscle_isolation' as const };
    expect(reposAJour(conseil, { sec: 120, raison: 'defaut' })).toEqual({ sec: 120, raison: 'defaut' });
    expect(reposAJour({ sec: 120, raison: 'defaut' }, conseil)).toEqual(conseil);
  });
  it('ton choix et le programme ne bougent pas', () => {
    const toi = { sec: 45, raison: 'toi' as const };
    const prog = { sec: 60, raison: 'programme' as const };
    expect(reposAJour(toi, { sec: 120, raison: 'defaut' })).toBe(toi);
    expect(reposAJour(prog, { sec: 120, raison: 'defaut' })).toBe(prog);
  });
  it('même durée : même objet ; pas de repos encore : le calcul', () => {
    const a = { sec: 90, raison: 'muscle_poly' as const };
    expect(reposAJour(a, { sec: 90, raison: 'toi' })).toBe(a);
    expect(reposAJour(undefined, a)).toBe(a);
  });
});
