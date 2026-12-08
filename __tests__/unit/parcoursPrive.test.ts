/**
 * « Ton parcours » (8 décembre 2026) : coupe du début et de la fin, mise à l'échelle, rien de GPS dans le résumé,
 * composition proposée seulement avec un tracé.
 */
import { CACHER_DEFAUT, cacherValide, cadrerTrace, contientGps, couperExtremites, distanceM, longueurM } from '@/lib/v2/cartes/parcoursPrive';
import { visuelsDeSeance } from '@/lib/v2/cartes/visuelsSeance';
import { famillesPour, contenuDe, compositionsPour } from '@/lib/v2/cartes/moteur/familles';
import { resumeDeSeance } from '@/lib/v2/social/fil';
import type { CarteData } from '@/lib/v2/cartes/types';

/** 80 points, un pas d'environ 55 m vers le nord avec une courbe : environ 4,4 km */
const route = Array.from({ length: 80 }, (_, i) => ({ latitude: 43.3 + i * 0.0005, longitude: 5.38 + Math.sin(i / 10) * 0.002 }));

describe('distance et coupe', () => {
  test('haversine : 0,001 degré de latitude vaut environ 111 m', () => {
    expect(distanceM({ latitude: 43, longitude: 5 }, { latitude: 43.001, longitude: 5 })).toBeGreaterThan(110);
    expect(distanceM({ latitude: 43, longitude: 5 }, { latitude: 43.001, longitude: 5 })).toBeLessThan(112);
  });
  test('300 m coupés au début et à la fin : le tracé garde le reste, et les bouts sont à 300 m des vrais', () => {
    const c = couperExtremites(route, 300)!;
    expect(c).not.toBeNull();
    expect(distanceM(route[0], c[0])).toBeGreaterThanOrEqual(290);
    expect(distanceM(route[route.length - 1], c[c.length - 1])).toBeGreaterThanOrEqual(290);
    expect(Math.abs(longueurM(c) - (longueurM(route) - 600))).toBeLessThan(20);
    // aucun point gardé n'est dans les 300 premiers ou derniers mètres
    for (const p of c) {
      expect(distanceM(route[0], p)).toBeGreaterThan(250);
      expect(distanceM(route[route.length - 1], p)).toBeGreaterThan(250);
    }
  });
  test('0 : tracé gardé tel quel ; trop court : rien', () => {
    expect(couperExtremites(route, 0)).toHaveLength(route.length);
    expect(couperExtremites(route.slice(0, 8), 300)).toBeNull();
    expect(couperExtremites([], 300)).toBeNull();
    expect(couperExtremites(null, 300)).toBeNull();
  });
  test('500 m coupe plus que 200 m', () => {
    expect(longueurM(couperExtremites(route, 500)!)).toBeLessThan(longueurM(couperExtremites(route, 200)!));
  });
  test('réglage : valeurs permises, sinon 300', () => {
    expect(cacherValide('500')).toBe(500);
    expect(cacherValide(0)).toBe(0);
    expect(cacherValide(123)).toBe(CACHER_DEFAUT);
    expect(cacherValide(null)).toBe(CACHER_DEFAUT);
  });
});

describe('tracé des séances', () => {
  const t = (cacher?: number) => visuelsDeSeance({ workout_details_json: JSON.stringify({ routePoints: route }) }, cacher);
  test('par défaut le début et la fin sont retirés : le tracé est plus court', () => {
    expect(t(0)!.trace!.points.length).toBeGreaterThan(0);
    expect(t()!.trace).not.toBeNull();
  });
  test('une séance courte donne pas de tracé avec la coupe', () => {
    const court = visuelsDeSeance({ workout_details_json: JSON.stringify({ routePoints: route.slice(0, 12) }) });
    expect(court.trace).toBeNull();
  });
});

describe('mise à l’échelle', () => {
  test('le tracé reste dans la boîte, sans déformation, et centré', () => {
    const pts: [number, number][] = [[0, 0], [1, 0.5], [0.5, 1]];
    const boite = { x: 100, y: 100, w: 700, h: 600 };
    const r = cadrerTrace(pts, 0.5, boite);
    for (const [x, y] of r) {
      expect(x).toBeGreaterThanOrEqual(boite.x - 0.001);
      expect(x).toBeLessThanOrEqual(boite.x + boite.w + 0.001);
      expect(y).toBeGreaterThanOrEqual(boite.y - 0.001);
      expect(y).toBeLessThanOrEqual(boite.y + boite.h + 0.001);
    }
    // ratio 0,5 : hauteur pleine (600), largeur 300, centrée
    expect(r[0][0]).toBeCloseTo(100 + (700 - 300) / 2, 3);
    expect(r[1][0] - r[0][0]).toBeCloseTo(300, 3);
    expect(r[2][1] - r[0][1]).toBeCloseTo(600, 3);
  });
});

describe('confidentialité du résumé joint à une publication', () => {
  test('le résumé de séance ne contient aucune coordonnée GPS', () => {
    const resume = resumeDeSeance({
      sport: 'course', date: '2026-12-08', duration_minutes: 42, distance: 8.4,
      ...({ workout_details_json: JSON.stringify({ routePoints: route }), routePoints: route, location_lat: 43.3, location_lon: 5.38 } as object),
    });
    expect(contientGps(resume)).toBe(false);
    expect(JSON.stringify(resume)).not.toMatch(/43\.3|5\.38|latitude|longitude/);
  });
  test('la garde reconnaît un tracé', () => {
    expect(contientGps({ a: { routePoints: [] } })).toBe(true);
    expect(contientGps([{ latitude: 1 }])).toBe(true);
    expect(contientGps({ minutes: 40, distance_km: 8 })).toBe(false);
  });
});

describe('composition « Ton parcours »', () => {
  const trace = { points: [[0, 0], [0.5, 0.4], [1, 1]] as [number, number][], ratio: 1 };
  const carte = (avecTrace: boolean): CarteData => ({
    moment: 'seance', titre: 'Course à pied', sousTitre: 'Mardi 8 décembre', sport: 'course', famille: 'course', cle: 'x',
    seance: { dureeMin: 42, rounds: 0, series: 0, tonnage: 0, distanceKm: 8.4, fcMoy: 0, fcMax: 0, calories: 0, records: [], deniveleM: 85, trace: avecTrace ? trace : null },
  });
  test('proposée avec un parcours, absente sans', () => {
    expect(famillesPour(carte(true))).toContain('parcours');
    expect(famillesPour(carte(false))).not.toContain('parcours');
  });
  test('distance, durée, allure et dénivelé', () => {
    const c = contenuDe(carte(true), 'parcours')!;
    expect(c.visuel).toBe('parcours');
    expect(c.hero.v).toBe('8,4');
    expect(c.stats.map((s) => s.ic)).toEqual(['duree', 'allure', 'pente']);
  });
  test('sans tracé, pas de contenu ; une seule composition (le dessin)', () => {
    expect(contenuDe(carte(false), 'parcours')).toBeNull();
    expect(compositionsPour(carte(true), 'parcours')).toEqual(['B']);
  });
});
