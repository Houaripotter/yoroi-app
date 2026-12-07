/**
 * « Ma barre et mes disques » (7 décembre 2026) : lecture du réglage, disques cochés, et calcul des disques et de
 * l'échauffement avec une barre et des disques personnalisés.
 */
import { barreValide, basculerDisque, estPersonnalise, lireMaBarre, MA_BARRE_DEFAUT } from '@/lib/v2/seance/maBarre';
import { disquesParCote, echauffement, plusPetitSaut } from '@/lib/v2/seance/disques';

describe('lireMaBarre', () => {
  it('rien de réglé : barre olympique et disques habituels', () => {
    expect(lireMaBarre(null)).toEqual(MA_BARRE_DEFAUT);
    expect(lireMaBarre('pas du json')).toEqual(MA_BARRE_DEFAUT);
  });
  it('garde la barre et les disques proposés, ignore le reste', () => {
    const m = lireMaBarre(JSON.stringify({ kg: { barre: 15, disques: [20, 3, 0.5, 'x'] } }));
    expect(m.kg).toEqual({ barre: 15, disques: [20, 0.5] });
    expect(m.lb).toEqual(MA_BARRE_DEFAUT.lb);
  });
  it('barre impossible : la barre olympique', () => {
    expect(lireMaBarre(JSON.stringify({ kg: { barre: -3 } })).kg.barre).toBe(20);
    expect(lireMaBarre(JSON.stringify({ kg: { barre: 500 } })).kg.barre).toBe(20);
  });
  it('aucun disque coché : la liste reste vide', () => {
    expect(lireMaBarre(JSON.stringify({ kg: { barre: 20, disques: [] } })).kg.disques).toEqual([]);
  });
});

describe('barreValide', () => {
  it('accepte la virgule', () => {
    expect(barreValide('7,5')).toBe(7.5);
    expect(barreValide(12)).toBe(12);
  });
  it('refuse le vide et le négatif', () => {
    expect(barreValide('')).toBeNull();
    expect(barreValide('0')).toBeNull();
    expect(barreValide('abc')).toBeNull();
  });
  it('une limite par unité : 60 kg, 135 lb', () => {
    expect(barreValide(61)).toBeNull();
    expect(barreValide(61, 'kg')).toBeNull();
    expect(barreValide(75, 'lb')).toBe(75);
    expect(barreValide(135, 'lb')).toBe(135);
    expect(barreValide(136, 'lb')).toBeNull();
    expect(lireMaBarre(JSON.stringify({ lb: { barre: 100 } })).lb.barre).toBe(100);
  });
});

describe('basculerDisque', () => {
  it('coche et décoche en gardant l’ordre', () => {
    const m = { barre: 20, disques: [20, 10] };
    expect(basculerDisque(m, 15, 'kg').disques).toEqual([20, 15, 10]);
    expect(basculerDisque(m, 20, 'kg').disques).toEqual([10]);
  });
  it('personnalisé ou pas', () => {
    expect(estPersonnalise(MA_BARRE_DEFAUT.kg, 'kg')).toBe(false);
    expect(estPersonnalise({ ...MA_BARRE_DEFAUT.kg, barre: 15 }, 'kg')).toBe(true);
  });
});

describe('disques avec ta barre et tes disques', () => {
  it('barre de 15 kg : 55 kg = 20 de chaque côté', () => {
    expect(disquesParCote(55, 'kg', 15)).toEqual({ cote: [20], reste: 0 });
  });
  it('sans disque de 25 : 100 kg = 20 + 20', () => {
    expect(disquesParCote(100, 'kg', 20, [20, 10, 5])).toEqual({ cote: [20, 20], reste: 0 });
  });
  it('avec le 0,5 kg : 21 kg = 0,5 de chaque côté', () => {
    expect(disquesParCote(21, 'kg', 20, [...MA_BARRE_DEFAUT.kg.disques, 0.5])).toEqual({ cote: [0.5], reste: 0 });
  });
  it('aucun disque : tout est dans le reste', () => {
    expect(disquesParCote(30, 'kg', 20, [])).toEqual({ cote: [], reste: 10 });
  });
  it('le plus petit saut suit tes disques', () => {
    expect(plusPetitSaut('kg', [20, 10, 5])).toBe(10);
    expect(plusPetitSaut('kg', [])).toBe(2.5);
  });
  it('échauffement avec une barre de 7 kg et des disques de 5 et 10 : des charges qui se chargent', () => {
    const e = echauffement(60, 'kg', { barre: 7, disques: [10, 5] });
    expect(e[0]).toEqual({ charge: 7, reps: 10 });
    for (const x of e) {
      expect((x.charge - 7) % 10).toBe(0);
      expect(x.charge).toBeLessThan(60);
    }
  });
  it('échauffement par défaut inchangé', () => {
    expect(echauffement(100)).toEqual([
      { charge: 20, reps: 10 },
      { charge: 40, reps: 8 },
      { charge: 60, reps: 5 },
      { charge: 80, reps: 3 },
    ]);
  });
});
