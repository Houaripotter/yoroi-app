/**
 * Créer un exercice (7 décembre 2026) : les détails gardés avec tes exercices (lib/v2/seances/machinesPerso.ts)
 * et le nom de fichier de la photo (lib/v2/seances/photoExoPerso.ts).
 */
jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k: string) => store[k] ?? null),
      setItem: jest.fn(async (k: string, v: string) => { store[k] = v; }),
      removeItem: jest.fn(async (k: string) => { delete store[k]; }),
      clear: jest.fn(async () => { store = {}; }),
    },
  };
});
jest.mock('expo-file-system', () => ({ Directory: jest.fn(), File: jest.fn(), Paths: { document: '/doc' } }));
jest.mock('expo-image-manipulator', () => ({ manipulateAsync: jest.fn(), SaveFormat: { JPEG: 'jpeg' } }));

import { DeviceEventEmitter } from 'react-native';
import { ajouterMachinePerso, ajouterMachinesPerso, avecMachine, chargerMachinesPerso, detailsPropres, EXOS_PERSO_CHANGES, nettoyerMachines } from '@/lib/v2/seances/machinesPerso';
import { nomPhotoExo } from '@/lib/v2/seances/photoExoPerso';

describe('détails d’un exercice créé', () => {
  it('garde seulement les valeurs connues', () => {
    expect(detailsPropres({ equipement: 'poulie', type: 'leste', secondaires: ['BICEPS', ' DOS ', 3, ''], photo: 'tirage_1.jpg' })).toEqual({
      equipement: 'poulie', type: 'leste', secondaires: ['BICEPS', 'DOS'], photo: 'tirage_1.jpg',
    });
    expect(detailsPropres({ equipement: 'fusee', type: 'vol', photo: '../../secret' })).toEqual({});
  });

  it('la photo : seulement un nom de fichier .jpg simple (relecture)', () => {
    for (const p of ['..', '.', '...jpg', '../a.jpg', 'a/b.jpg', 'a.png', 'a-b.jpg', 'photo', '']) expect(detailsPropres({ photo: p }).photo).toBeUndefined();
    expect(detailsPropres({ photo: 'PRESSE_1.JPG' }).photo).toBe('PRESSE_1.JPG');
    expect(detailsPropres({ photo: `${'a'.repeat(81)}.jpg` }).photo).toBeUndefined();
  });

  it('une machine d’avant, sans détails, reste valable', () => {
    expect(nettoyerMachines([{ nom: 'Presse', muscle: 'JAMBES', le: '2026-11-01' }])).toEqual([{ nom: 'Presse', muscle: 'JAMBES', le: '2026-11-01' }]);
  });

  it('le muscle principal ne revient pas dans les secondaires', () => {
    const l = avecMachine([], 'tirage poulie', 'DOS', '2026-12-07', { secondaires: ['DOS', 'BICEPS'], equipement: 'poulie' });
    expect(l[0]).toMatchObject({ nom: 'Tirage poulie', muscle: 'DOS', secondaires: ['BICEPS'], equipement: 'poulie' });
  });

  it('enregistre, puis prévient les autres écrans', async () => {
    const ecoute = jest.fn();
    const sub = DeviceEventEmitter.addListener(EXOS_PERSO_CHANGES, ecoute);
    await ajouterMachinePerso('Hack squat Panatta', 'JAMBES', new Date('2026-12-07T10:00:00Z'), { type: 'poids_reps', photo: 'hack_1.jpg' });
    sub.remove();
    expect(ecoute).toHaveBeenCalled();
    const l = await chargerMachinesPerso();
    expect(l.find((m) => m.nom === 'Hack squat Panatta')).toMatchObject({ type: 'poids_reps', photo: 'hack_1.jpg', le: '2026-12-07' });
  });
});

describe('plusieurs exercices d’un coup (relecture du 7 décembre 2026)', () => {
  it('prévient les autres écrans quand au moins un exercice est ajouté, pas sinon', async () => {
    const ecoute = jest.fn();
    const sub = DeviceEventEmitter.addListener(EXOS_PERSO_CHANGES, ecoute);
    const r = await ajouterMachinesPerso([{ nom: 'Rowing T bar', muscle: 'DOS' }, { nom: 'Sans muscle', muscle: null }], new Date('2026-12-07T10:00:00Z'));
    expect(r.ajoutees).toEqual(['Rowing T bar']);
    expect(ecoute).toHaveBeenCalledTimes(1);
    // déjà là : rien d'écrit, rien d'annoncé
    await ajouterMachinesPerso([{ nom: 'rowing t bar', muscle: 'DOS' }]);
    expect(ecoute).toHaveBeenCalledTimes(1);
    sub.remove();
  });
});

describe('nom de la photo', () => {
  it('lettres simples, accepté par le contrôle des détails', () => {
    const n = nomPhotoExo('Développé épaules (machine) !', 1700000000000);
    expect(n).toBe('developpe_epaules_machine_1700000000000.jpg');
    expect(detailsPropres({ photo: n }).photo).toBe(n);
    // le nom le plus long possible et un nom sans lettre restent acceptés
    const long = nomPhotoExo('x'.repeat(200), 1700000000000);
    expect(detailsPropres({ photo: long }).photo).toBe(long);
    expect(detailsPropres({ photo: nomPhotoExo('!!!', 1) }).photo).toBe('exercice_1.jpg');
  });
});
