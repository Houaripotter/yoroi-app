/** 8 décembre 2026 (passe premium, contenu vrai) : l'en-tête d'une publication de séance */
import { avecRecords, dureeCourte, enTeteSeance, tonnageCourt } from '@/lib/v2/social/enTeteSeance';

const nom = (id: string) => ({ musculation: 'Musculation', running: 'Course à pied', jjb: 'JJB' } as Record<string, string>)[id] ?? id;

test('durée et tonnage courts', () => {
  expect(dureeCourte(50)).toBe('50 min');
  expect(dureeCourte(65)).toBe('1 h 05');
  expect(tonnageCourt(850)).toBe('850 kg');
  expect(tonnageCourt(6815)).toBe('6,8 t');
});

test('musculation : durée, tonnage, séries ; titre par défaut avec le sport', () => {
  const e = enTeteSeance({ sport: 'musculation', minutes: 62, tonnage_kg: 6815, series: 18, exercices: 6 }, nom);
  expect(e.titre).toBe('Séance de Musculation');
  expect(e.sport).toBe('');
  expect(e.chiffres.map((c) => c.valeur)).toEqual(['1 h 02', '6,8 t', '18']);
  expect(e.chiffres.map((c) => c.libelle)).toEqual(['Durée', 'Soulevés', 'Séries']);
  expect(e.records).toBe(0);
});

test('course : la distance remplace le tonnage, sport au dessus d’un titre choisi', () => {
  const e = enTeteSeance({ sport: 'running', titre: 'Sortie longue', minutes: 45, distance_km: 8.456 }, nom);
  expect(e.sport).toBe('Course à pied');
  expect(e.chiffres.map((c) => c.valeur)).toEqual(['45 min', '8,46 km']);
});

test('combat : rounds ; records battus dits en clair et au lecteur d’écran', () => {
  const r = avecRecords({ sport: 'jjb', minutes: 90, rounds: 6 }, [{ exercice: 'Squat', valeur: '120', unite: 'kg' }, { exercice: 'Tirage', valeur: '80', unite: 'kg' }]);
  const e = enTeteSeance(r, nom);
  expect(e.chiffres.map((c) => c.valeur)).toEqual(['1 h 30', '6']);
  expect(e.records).toBe(2);
  expect(e.record).toBe('Squat, 120 kg');
  expect(e.phrase).toContain('2 records battus');
  expect(e.phrase).not.toMatch(/bpm|kcal|poids/i);
});

test('sans records, le résumé ne change pas', () => {
  const r = { minutes: 10 };
  expect(avecRecords(r, [])).toBe(r);
  expect(enTeteSeance({}, nom).titre).toBe('Séance du jour');
});
