/**
 * Recherches d'exercice sans resultat (24 octobre 2026) : nettoyage du terme, donnees personnelles ecartees,
 * liste de 100 termes au plus avec compte et date, rien n'est garde quand il y a des resultats.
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CLE_RECHERCHES_INTROUVABLES,
  ENVOI_DISTANT_AUTORISE,
  MAX_ENTREES,
  ajouterRecherche,
  lireListe,
  lireRecherchesIntrouvables,
  nettoyerTerme,
  noterRecherche,
  ressembleDonneePerso,
} from '@/lib/v2/seance/recherchesIntrouvables';

describe('nettoyerTerme', () => {
  it('minuscules, espaces resserres', () => {
    expect(nettoyerTerme('  Sissy   SQUAT ')).toBe('sissy squat');
  });

  it('garde les accents', () => {
    expect(nettoyerTerme('Développé Élastique')).toBe('développé élastique');
  });

  it('refuse moins de 3 caracteres', () => {
    expect(nettoyerTerme('ab')).toBeNull();
    expect(nettoyerTerme('   a  ')).toBeNull();
    expect(nettoyerTerme('abc')).toBe('abc');
  });

  it('coupe a 40 caracteres', () => {
    const t = nettoyerTerme('x'.repeat(80));
    expect(t).toHaveLength(40);
  });

  it('ecarte e-mails, telephones et liens', () => {
    expect(nettoyerTerme('jean.dupont@gmail.com')).toBeNull();
    expect(nettoyerTerme('06 12 34 56 78')).toBeNull();
    expect(nettoyerTerme('+33612345678')).toBeNull();
    expect(nettoyerTerme('www.exemple.fr')).toBeNull();
    expect(ressembleDonneePerso('https://x.io')).toBe(true);
  });

  it('garde les noms avec quelques chiffres', () => {
    expect(nettoyerTerme('21-15-9')).toBe('21-15-9');
    expect(nettoyerTerme('curl 45 degres')).toBe('curl 45 degres');
  });
});

describe('ajouterRecherche', () => {
  it('compte un terme deja vu et le remonte en tete', () => {
    let l = ajouterRecherche([], 'sissy squat', '2026-10-01');
    l = ajouterRecherche(l, 'zercher', '2026-10-02');
    l = ajouterRecherche(l, 'sissy squat', '2026-10-03');
    expect(l).toEqual([
      { terme: 'sissy squat', compte: 2, derniere: '2026-10-03' },
      { terme: 'zercher', compte: 1, derniere: '2026-10-02' },
    ]);
  });

  it('100 termes au plus, les plus anciens sortent', () => {
    let l: ReturnType<typeof ajouterRecherche> = [];
    for (let i = 0; i < 130; i++) l = ajouterRecherche(l, `terme ${i}`, `d${i}`);
    expect(l).toHaveLength(MAX_ENTREES);
    expect(l[0].terme).toBe('terme 129');
    expect(l.some((e) => e.terme === 'terme 0')).toBe(false);
  });
});

describe('lireListe', () => {
  it('tolere un stockage vide ou abime', () => {
    expect(lireListe(null)).toEqual([]);
    expect(lireListe('pas du json')).toEqual([]);
    expect(lireListe('{"a":1}')).toEqual([]);
    expect(lireListe('[{"terme":"ok","compte":1,"derniere":"d"},{"terme":3}]')).toEqual([{ terme: 'ok', compte: 1, derniere: 'd' }]);
  });
});

describe('noterRecherche', () => {
  beforeEach(async () => {
    await AsyncStorage.removeItem(CLE_RECHERCHES_INTROUVABLES);
  });

  it("l'envoi distant est coupe depuis le 18 decembre 2026, en attendant les declarations des stores", () => {
    expect(ENVOI_DISTANT_AUTORISE).toBe(false);
  });

  it('garde une recherche sans resultat', async () => {
    await noterRecherche('Sissy Squat', 0);
    await noterRecherche('sissy squat', 0);
    const l = await lireRecherchesIntrouvables();
    expect(l).toHaveLength(1);
    expect(l[0].terme).toBe('sissy squat');
    expect(l[0].compte).toBe(2);
  });

  it('ne garde rien quand il y a des resultats, un terme trop court ou une donnee perso', async () => {
    await noterRecherche('squat', 3);
    await noterRecherche('ab', 0);
    await noterRecherche('moi@mail.com', 0);
    expect(await lireRecherchesIntrouvables()).toEqual([]);
  });
});
