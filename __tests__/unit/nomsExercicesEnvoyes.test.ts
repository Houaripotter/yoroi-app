/**
 * Exercices a ajouter a la bibliotheque (15 decembre 2026) : ce qui part quand tu crees un exercice ou cherches
 * sans resultat. Nettoyage (ni e-mail, ni numero, ni site, 40 caracteres), consentement respecte, jamais en
 * developpement ni sur simulateur, un seul envoi par nom et par appareil, jamais la photo.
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

const mockEtat = { consentement: true, horsProduction: false };
const mockEnvois: { nom: string; params?: Record<string, string> }[] = [];
jest.mock('@/utils/telemetry', () => ({ consentementActif: () => mockEtat.consentement }));
jest.mock('@/utils/telemetryTransport', () => ({
  get HORS_PRODUCTION() { return mockEtat.horsProduction; },
  transport: {
    evenement: async (nom: string, params?: Record<string, string>) => { mockEnvois.push({ nom, params }); return true; },
  },
}));

import { estTermePropre, identifiantCategorie, nettoyerTerme } from '@/lib/v2/seance/nomExoAnonyme';
import { CLE_NOMS_ENVOYES, __forcerEnvoiPourTests, envoyerEvenement, noterExerciceCree, noterRecherche } from '@/lib/v2/seance/recherchesIntrouvables';

// l'envoi reel est coupe (18 decembre 2026) : on force l'envoi pour verifier la logique
__forcerEnvoiPourTests(true);

beforeEach(() => {
  mockStore.clear();
  mockEnvois.length = 0;
  mockEtat.consentement = true;
  mockEtat.horsProduction = false;
});

describe('nettoyage du nom', () => {
  it('minuscules, espaces resserres, 40 caracteres au plus', () => {
    expect(nettoyerTerme('  Presse   À MOLLETS ')).toBe('presse à mollets');
    expect(nettoyerTerme('a'.repeat(80))).toHaveLength(40);
    expect(estTermePropre('presse à mollets')).toBe(true);
    expect(estTermePropre('Presse')).toBe(false);
    expect(estTermePropre('a'.repeat(41))).toBe(false);
  });

  it('jamais un e-mail, un numero ou un site', () => {
    expect(nettoyerTerme('jean.dupont@gmail.com')).toBeNull();
    expect(nettoyerTerme('06 12 34 56 78')).toBeNull();
    expect(nettoyerTerme('+33612345678')).toBeNull();
    expect(nettoyerTerme('www.monsite.fr')).toBeNull();
    expect(nettoyerTerme('https://x.fr')).toBeNull();
    expect(nettoyerTerme('ab')).toBeNull();
  });

  it('muscle et materiel en identifiants sans accent', () => {
    expect(identifiantCategorie('ÉPAULES')).toBe('epaules');
    expect(identifiantCategorie('AVANT-BRAS')).toBe('avant_bras');
    expect(identifiantCategorie('machine')).toBe('machine');
    expect(identifiantCategorie('12345')).toBe('autre');
    expect(identifiantCategorie(null)).toBe('autre');
  });
});

describe('exercice cree', () => {
  it('part avec le nom nettoye, le materiel et le muscle, rien d autre', async () => {
    await noterExerciceCree('Presse à mollets Technogym', 'machine', 'MOLLETS');
    expect(mockEnvois).toEqual([
      { nom: 'exercice_cree_nom', params: { nom: 'presse à mollets technogym', equipement: 'machine', muscle: 'mollets' } },
    ]);
  });

  it('jamais la photo, meme si un appel la passait', async () => {
    await envoyerEvenement('exercice_cree_nom', { nom: 'Rowing landmine', equipement: 'barre', muscle: 'DOS', photo: 'file:///var/photo.jpg', compte: 'abc' } as never);
    expect(mockEnvois).toHaveLength(1);
    expect(Object.keys(mockEnvois[0].params!).sort()).toEqual(['equipement', 'muscle', 'nom']);
    expect(JSON.stringify(mockEnvois)).not.toMatch(/photo|file:|abc/);
  });

  it('sans materiel choisi : aucun_choisi', async () => {
    await noterExerciceCree('Hip thrust machine', null, 'FESSIERS');
    expect(mockEnvois[0].params).toEqual({ nom: 'hip thrust machine', equipement: 'aucun_choisi', muscle: 'fessiers' });
  });

  it('un nom qui ressemble a un e-mail ou un numero ne part pas', async () => {
    await noterExerciceCree('moi@mail.fr', 'machine', 'DOS');
    await noterExerciceCree('Coach 0612345678', 'machine', 'DOS');
    expect(mockEnvois).toHaveLength(0);
  });

  it('un seul envoi par nom et par appareil', async () => {
    await noterExerciceCree('Presse à mollets', 'machine', 'MOLLETS');
    await noterExerciceCree('presse   à MOLLETS', 'disque', 'MOLLETS');
    expect(mockEnvois).toHaveLength(1);
    expect(JSON.parse(mockStore.get(CLE_NOMS_ENVOYES)!)).toEqual(['c:presse à mollets']);
  });
});

describe('consentement et environnement', () => {
  it('mesure coupee dans Reglages, Confidentialite : rien ne part, et le nom reste a envoyer', async () => {
    mockEtat.consentement = false;
    await noterExerciceCree('Presse à mollets', 'machine', 'MOLLETS');
    await noterRecherche('sissy squat', 0);
    expect(mockEnvois).toHaveLength(0);
    expect(mockStore.has(CLE_NOMS_ENVOYES)).toBe(false);
  });

  it('developpement ou simulateur : rien ne part', async () => {
    mockEtat.horsProduction = true;
    await noterExerciceCree('Presse à mollets', 'machine', 'MOLLETS');
    expect(mockEnvois).toHaveLength(0);
  });
});

describe('recherche sans resultat', () => {
  it('part une fois, terme nettoye', async () => {
    await noterRecherche('  Sissy SQUAT ', 0);
    await noterRecherche('sissy squat', 0);
    expect(mockEnvois).toEqual([{ nom: 'recherche_exercice_introuvable', params: { terme: 'sissy squat' } }]);
  });

  it('avec des resultats, ou un e-mail : rien ne part', async () => {
    await noterRecherche('développé couché', 3);
    await noterRecherche('moi@mail.fr', 0);
    expect(mockEnvois).toHaveLength(0);
  });

  it('meme nom cree puis cherche : deux evenements distincts', async () => {
    await noterRecherche('sissy squat', 0);
    await noterExerciceCree('Sissy squat', 'aucun', 'JAMBES');
    expect(mockEnvois.map((e) => e.nom)).toEqual(['recherche_exercice_introuvable', 'exercice_cree_nom']);
  });
});
