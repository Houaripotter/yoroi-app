/**
 * Un seul écran de partage (8 décembre 2026) : le vrai nom du sport (jamais « Autre »), la meilleure série
 * d'un exercice et l'ordre des cartes (séance, records, autour), dont la partie Records absente sans record.
 */
import { meilleureSerie, nomVraiSport, ordreSeance, planDesCartes, texteSerie } from '@/lib/v2/partage/toutesCartes';
import { contenuDe } from '@/lib/v2/cartes/moteur/familles';
import type { CarteData } from '@/lib/v2/cartes/types';

describe('nom du sport', () => {
  test('un sport connu garde son nom', () => {
    expect(nomVraiSport('football')).toBe('Football');
    expect(nomVraiSport('musculation')).toBe('Musculation');
  });
  test('jamais « Autre » : le repli, sinon « Séance »', () => {
    expect(nomVraiSport('autre')).toBe('Séance');
    expect(nomVraiSport('')).toBe('Séance');
    expect(nomVraiSport(null)).toBe('Séance');
    expect(nomVraiSport('autre', 'Padel')).toBe('Padel');
    expect(nomVraiSport('autre', 'autre')).toBe('Séance');
  });
  test('un sport importé inconnu garde un nom lisible', () => {
    expect(nomVraiSport('hiit_maison')).toBe('Hiit maison');
  });
  test('deux sports : les deux noms', () => {
    expect(nomVraiSport('football,autre')).toBe('Football');
  });
});

describe('meilleure série', () => {
  test('la plus lourde, puis le plus de répétitions', () => {
    expect(meilleureSerie([{ weight: 60, reps: 10 }, { weight: 80, reps: 6 }, { weight: 80, reps: 8 }, { weight: 70, reps: 12 }])).toEqual({ poids: 80, reps: 8 });
  });
  test('au poids du corps : le plus de répétitions', () => {
    expect(meilleureSerie([{ weight: 0, reps: 12 }, { weight: 0, reps: 15 }])).toEqual({ poids: 0, reps: 15 });
  });
  test('une série sans répétition ne compte pas, aucune série : null', () => {
    expect(meilleureSerie([{ weight: 100, reps: 0 }, { weight: 50, reps: 5 }])).toEqual({ poids: 50, reps: 5 });
    expect(meilleureSerie([])).toBeNull();
  });
  test('le texte : « 80 kg × 6 », virgule française, charges cachées', () => {
    expect(texteSerie({ poids: 80, reps: 6 })).toBe('80 kg × 6');
    expect(texteSerie({ poids: 82.5, reps: 5 })).toBe('82,5 kg × 5');
    expect(texteSerie({ poids: 0, reps: 12 })).toBe('× 12');
    expect(texteSerie({ poids: 80, reps: 6 }, true)).toBe('× 6');
  });
});

describe('ordre des cartes', () => {
  test('musculation : la liste et les muscles d’abord, puis Mes cartes, puis le reste', () => {
    expect(ordreSeance(['muscles', 'liste', 'chiffres', 'radar', 'complete', 'semaine', 'equivalent', 'record', 'grille'], ['muscu', 'muscles'], true)).toEqual([
      'c:liste', 'c:muscles', 'm:muscu', 'm:muscles', 'c:equivalent', 'c:chiffres', 'c:complete', 'c:radar', 'c:semaine', 'c:grille',
    ]);
  });
  test('sans exercice (foot, marche) : la carte du sport et le parcours d’abord', () => {
    expect(ordreSeance(['chiffres', 'semaine', 'grille'], ['marche', 'parcours'], false)).toEqual(['m:marche', 'm:parcours', 'c:chiffres', 'c:semaine', 'c:grille']);
  });
  test('sans record : pas de partie Records ; avec : le record classique en tête de la partie', () => {
    const sans = planDesCartes({ classiques: ['chiffres'], familles: ['sport'], avecExercices: false, records: [], autour: ['x:semaine'] });
    expect(sans.map((p) => p.section)).toEqual(['seance', 'autour']);
    const avec = planDesCartes({ classiques: ['liste', 'record'], familles: [], avecExercices: true, records: ['x:record_charge:1'], autour: [] });
    expect(avec).toEqual([
      { section: 'seance', cles: ['c:liste'] },
      { section: 'records', cles: ['c:record', 'x:record_charge:1'] },
    ]);
  });
});

describe('carte du sport sans exercice', () => {
  const d = {
    moment: 'seance', titre: 'Football', sousTitre: 'mardi 8 décembre', sport: 'football', famille: 'autre',
    seance: { dureeMin: 61, distanceKm: 7.4, fcMoy: 148, calories: 820, rounds: 0, intensite: 0 },
  } as unknown as CarteData;
  // jamais de kcal sur une carte (règle du moteur, studioUnique.test.tsx)
  test('le vrai nom, la distance et le cardio, sans kcal', () => {
    const c = contenuDe(d, 'sport', 'kg', 'aucun') as unknown as { sport: string; stats: { l: string }[] };
    expect(c.sport).toBe('Football');
    expect(c.sport.toUpperCase()).not.toBe('AUTRE');
    expect(c.stats.map((x) => x.l)).toEqual(['Distance', 'Cardio moyen']);
  });
});
