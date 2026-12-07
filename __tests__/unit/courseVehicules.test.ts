/**
 * 7 décembre 2026 : la course de la semaine (véhicules, places sur la piste, durée du trajet, réglage).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COULOIRS, dureeTrajet, fractionCourse, placerCoureurs, positionX, VEHICULES, vehiculeDe, vehiculeParDefaut, vehiculePropre } from '@/lib/v2/social/course';
import { CLE_VEHICULE, lireMonVehicule } from '@/lib/v2/social/vehiculeCourse';
import { erreurAbsence } from '@/lib/v2/social/vehiculeServeur';

jest.mock('@/lib/v2/social/supabase', () => ({ obtenirClient: jest.fn(async () => null) }));

describe('vehiculePropre : lecture tolérante', () => {
  it('accepte les valeurs connues, quelle que soit la forme', () => {
    expect(vehiculePropre('moto')).toBe('moto');
    expect(vehiculePropre('  Moto ')).toBe('moto');
    expect(vehiculePropre('"trottinette"')).toBe('trottinette');
    expect(vehiculePropre('Vélo')).toBe('velo');
    expect(vehiculePropre('fusée')).toBe('fusee');
  });
  it('refuse le reste', () => {
    for (const v of [null, undefined, '', '   ', 'avion', 42, {}, ['moto'], '""']) expect(vehiculePropre(v)).toBeNull();
  });
});

describe('vehiculeParDefaut : stable', () => {
  it('donne toujours le même véhicule pour un identifiant', () => {
    const id = '7f1c2a9e-0b3d-4c55-9a10-3e2f1d0c9b8a';
    expect(vehiculeParDefaut(id)).toBe(vehiculeParDefaut(id));
    expect(VEHICULES).toContain(vehiculeParDefaut(id));
  });
  it('tolère un identifiant vide', () => {
    expect(VEHICULES).toContain(vehiculeParDefaut(''));
    expect(VEHICULES).toContain(vehiculeParDefaut(null));
  });
  it('répartit des identifiants différents sur plusieurs véhicules', () => {
    const vus = new Set(Array.from({ length: 60 }, (_, i) => vehiculeParDefaut(`ami-${i}`)));
    expect(vus.size).toBeGreaterThan(4);
  });
  it('vehiculeDe : le choix, sinon le défaut', () => {
    expect(vehiculeDe('x', 'kart')).toBe('kart');
    expect(vehiculeDe('x', 'nimporte')).toBe(vehiculeParDefaut('x'));
    expect(vehiculeDe('x', undefined)).toBe(vehiculeParDefaut('x'));
  });
});

describe('positions sur la piste', () => {
  it('fraction entre 0 et 1, le premier sur la ligne', () => {
    expect(fractionCourse(0, 5)).toBe(0);
    expect(fractionCourse(5, 5)).toBe(1);
    expect(fractionCourse(2, 4)).toBe(0.5);
    expect(fractionCourse(-3, 4)).toBe(0);
    expect(fractionCourse(9, 4)).toBe(1);
    expect(fractionCourse(3, 0)).toBe(1);
    expect(fractionCourse(NaN, 4)).toBe(0);
  });
  it('positionX du départ à l’arrivée', () => {
    expect(positionX(0, 4, 300, 30, 48)).toBe(30);
    expect(positionX(4, 4, 300, 30, 48)).toBe(252);
    expect(positionX(2, 4, 300, 30, 48)).toBe(141);
    expect(positionX(4, 4, 50, 30, 48)).toBe(30);
  });
  it('place le meneur au plus loin, toi en dernier dans la liste (dessiné au dessus)', () => {
    const e = [
      { id: 'a', seances: 4, moi: false },
      { id: 'b', seances: 2, moi: true },
      { id: 'c', seances: 0, moi: false },
    ];
    const p = placerCoureurs(e, 300, 30, 48);
    expect(p[p.length - 1].e.id).toBe('b');
    const x = Object.fromEntries(p.map((q) => [q.e.id, q.x]));
    expect(x.a).toBe(252);
    expect(x.c).toBe(30);
    expect(x.b).toBe(141);
    expect(p.every((q) => q.dy === 0)).toBe(true);
  });
  it('deux coureurs qui se touchent changent de couloir', () => {
    const e = [
      { id: 'a', seances: 3, moi: false },
      { id: 'b', seances: 3, moi: true },
      { id: 'c', seances: 3, moi: false },
    ];
    const dys = placerCoureurs(e, 300, 30, 48).map((q) => q.dy).sort((m, n) => m - n);
    expect(dys).toEqual([...COULOIRS].sort((m, n) => m - n));
  });
  it('rien tant que la largeur n’est pas connue', () => {
    expect(placerCoureurs([{ id: 'a', seances: 1, moi: true }], 0, 30, 48)).toEqual([]);
  });
  it('celui qui mène arrive en premier', () => {
    expect(dureeTrajet(1)).toBeLessThan(dureeTrajet(0.5));
    expect(dureeTrajet(1)).toBe(1250);
    expect(dureeTrajet(0)).toBe(1600);
    expect(dureeTrajet(NaN)).toBe(1600);
    expect(dureeTrajet(7)).toBe(1250);
  });
});

describe('réglage « mon véhicule de course »', () => {
  const lire = AsyncStorage.getItem as jest.Mock;
  it('lit une valeur propre', async () => {
    lire.mockResolvedValueOnce('kart');
    await expect(lireMonVehicule()).resolves.toBe('kart');
    expect(lire).toHaveBeenLastCalledWith(CLE_VEHICULE);
  });
  it('null si rien, illisible ou si le stockage plante', async () => {
    lire.mockResolvedValueOnce(null);
    await expect(lireMonVehicule()).resolves.toBeNull();
    lire.mockResolvedValueOnce('{cassé');
    await expect(lireMonVehicule()).resolves.toBeNull();
    lire.mockRejectedValueOnce(new Error('disque'));
    await expect(lireMonVehicule()).resolves.toBeNull();
  });
});

describe('serveur sans la colonne', () => {
  it('reconnaît une colonne ou une fonction absente', () => {
    expect(erreurAbsence({ code: '42703', message: 'column yoroi_profils.race_vehicle does not exist' })).toBe(true);
    expect(erreurAbsence({ code: 'PGRST202', message: 'Could not find the function' })).toBe(true);
    expect(erreurAbsence({ message: 'Network request failed' })).toBe(false);
    expect(erreurAbsence(null)).toBe(false);
  });
});
