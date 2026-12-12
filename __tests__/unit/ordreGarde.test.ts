/**
 * Ordre des exercices gardé pour un jour du programme (12 décembre 2026) : lib/v2/programmes/ordreGarde.ts
 */
const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => {
  const api = {
    getItem: async (k: string) => (mockStore.has(k) ? mockStore.get(k)! : null),
    setItem: async (k: string, v: string) => { mockStore.set(k, String(v)); },
    removeItem: async (k: string) => { mockStore.delete(k); },
  };
  return { __esModule: true, default: api, ...api };
});
jest.mock('@/lib/v2/synchro/cles', () => ({ signalerASynchroniser: () => {} }));

import { appliquerOrdreGarde, avecOrdre, chargerOrdres, CLE_ORDRE_GARDE, cleOrdre, garderOrdre, nettoyerOrdres, ordreChange, ordreDuJour } from '@/lib/v2/programmes/ordreGarde';

const ex = (nom: string, enchaine?: boolean) => ({ nom, ...(enchaine ? { enchaine: true } : {}) });
const noms = (l: { nom: string }[]) => l.map((e) => e.nom);

describe('appliquerOrdreGarde', () => {
  it('sans ordre gardé, rien ne bouge', () => {
    const l = [ex('A'), ex('B'), ex('C')];
    expect(noms(appliquerOrdreGarde(l, null))).toEqual(['A', 'B', 'C']);
    expect(noms(appliquerOrdreGarde(l, ['A']))).toEqual(['A', 'B', 'C']);
  });
  it('remet les exercices dans l’ordre gardé', () => {
    expect(noms(appliquerOrdreGarde([ex('A'), ex('B'), ex('C')], ['C', 'A', 'B']))).toEqual(['C', 'A', 'B']);
  });
  it('un exercice absent de l’ordre garde sa place, un nom disparu est ignoré', () => {
    const l = [ex('A'), ex('Nouveau'), ex('B'), ex('C')];
    expect(noms(appliquerOrdreGarde(l, ['B', 'Disparu', 'A', 'C']))).toEqual(['B', 'Nouveau', 'A', 'C']);
  });
  it('un superset n’est gardé que si le suivant reste le même', () => {
    const l = [ex('A', true), ex('B'), ex('C', true), ex('D')];
    const r = appliquerOrdreGarde(l, ['C', 'D', 'B', 'A']);
    expect(noms(r)).toEqual(['C', 'D', 'B', 'A']);
    expect(r[0].enchaine).toBe(true);
    expect(r.find((e) => e.nom === 'A')?.enchaine).toBeUndefined();
  });
  it('ne modifie pas la liste reçue', () => {
    const l = [ex('A'), ex('B')];
    appliquerOrdreGarde(l, ['B', 'A']);
    expect(noms(l)).toEqual(['A', 'B']);
  });
});

describe('ordreChange', () => {
  it('voit un changement d’ordre ou de liste', () => {
    expect(ordreChange(['A', 'B'], ['A', 'B'])).toBe(false);
    expect(ordreChange(['A', 'B'], ['B', 'A'])).toBe(true);
    expect(ordreChange(['A', 'B'], ['A', 'B', 'C'])).toBe(true);
  });
});

describe('stockage', () => {
  it('nettoie une entrée abîmée sans perdre les autres', () => {
    expect(nettoyerOrdres({ 'p|j': ['A', 'B', 'A', 3], bad: ['A', 'B'], 'p|k': 'x', 'p|l': ['A'] })).toEqual({ 'p|j': ['A', 'B'] });
    expect(nettoyerOrdres(null)).toEqual({});
    expect(nettoyerOrdres([1])).toEqual({});
  });
  it('avecOrdre garde ou efface', () => {
    const t = avecOrdre({}, cleOrdre('p', 'j'), ['B', 'A']);
    expect(t).toEqual({ 'p|j': ['B', 'A'] });
    expect(avecOrdre(t, 'p|j', ['B'])).toEqual({});
  });
  it('garde, relit et retrouve l’ordre du jour', async () => {
    mockStore.clear();
    await garderOrdre('ppl', 'push', ['C', 'A', 'B']);
    expect(JSON.parse(mockStore.get(CLE_ORDRE_GARDE)!)).toEqual({ 'ppl|push': ['C', 'A', 'B'] });
    const t = await chargerOrdres();
    expect(ordreDuJour(t, 'ppl', 'push')).toEqual(['C', 'A', 'B']);
    expect(ordreDuJour(t, 'ppl', 'pull')).toBeNull();
    expect(ordreDuJour(t, null, 'push')).toBeNull();
  });
});
