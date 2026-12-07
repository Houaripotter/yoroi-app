/**
 * Bilan du mois à partager (7 décembre 2026) : calendrier, chiffres comparés au mois d'avant,
 * douze mois, records du mois.
 */
import type { Training } from '@/lib/database';
import { bilanDuMois, ecartTexte, moisAvant } from '@/lib/v2/partage/moisClassique';

let nextId = 1;
const ex = (w: number) => [{ name: 'Développé couché', sets: 3, reps: 5, weight: w }];
function s(date: string, w?: number): Training {
  return { id: nextId++, sport: w ? 'musculation' : 'jjb', date, duration_minutes: 60, ...(w ? { exercises: ex(w) as never } : {}) } as Training;
}

describe('bilan du mois', () => {
  const list = [s('2026-10-03', 90), s('2026-10-20'), s('2026-11-02', 95), s('2026-11-09', 100), s('2026-11-09'), s('2026-11-25')];

  it('rien sans séance', () => {
    expect(bilanDuMois(list, '2026-09')).toBeNull();
  });

  it('les jours du mois et le décalage du lundi', () => {
    const b = bilanDuMois(list, '2026-11')!;
    expect(b.jours).toHaveLength(30);
    expect(b.jours.filter(Boolean)).toHaveLength(3);
    // 1er novembre 2026 : un dimanche, 6 cases vides avant
    expect(b.decalage).toBe(6);
  });

  it('compare au mois d’avant', () => {
    const b = bilanDuMois(list, '2026-11')!;
    expect(b.seances).toEqual({ valeur: 4, avant: 2 });
    expect(b.dureeMin).toEqual({ valeur: 240, avant: 120 });
    expect(b.records.valeur).toBe(2);
    expect(b.listeRecords[0].valeur).toBe('100');
  });

  it('douze mois, le dernier est le mois choisi', () => {
    const b = bilanDuMois(list, '2026-11')!;
    expect(b.annee12).toHaveLength(12);
    expect(b.annee12[11].seances).toBe(4);
    expect(b.annee12[10].seances).toBe(2);
  });

  it('mois d’avant en janvier', () => {
    expect(moisAvant('2026-01')).toBe('2025-12');
    expect(moisAvant('2026-11', -1)).toBe('2026-12');
  });

  it('écart lisible', () => {
    expect(ecartTexte({ valeur: 13, avant: 10 })).toEqual({ texte: '↑ 3', hausse: true });
    expect(ecartTexte({ valeur: 90, avant: 100 }, true)).toEqual({ texte: '↓ 10 %', hausse: false });
    expect(ecartTexte({ valeur: 5, avant: 0 })).toBeNull();
  });
});
