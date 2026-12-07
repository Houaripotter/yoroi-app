import { disquesParCote, echauffement, plusPetitSaut } from '@/lib/v2/seance/disques';

describe('disques', () => {
  it('100 kg : 25 + 15 de chaque cote', () => {
    expect(disquesParCote(100)).toEqual({ cote: [25, 15], reste: 0 });
  });
  it('62,5 kg : 20 + 1,25', () => {
    expect(disquesParCote(62.5)).toEqual({ cote: [20, 1.25], reste: 0 });
  });
  it('charge impossible : le reste est signale', () => {
    expect(disquesParCote(61)?.reste).toBe(1);
  });
  it('barre seule ou plus leger : rien', () => {
    expect(disquesParCote(20)).toBeNull();
    expect(disquesParCote(15)).toBeNull();
  });
  it('en livres : barre de 45, 225 = 45 + 45', () => {
    expect(disquesParCote(225, 'lb')).toEqual({ cote: [45, 45], reste: 0 });
    expect(plusPetitSaut('lb')).toBe(5);
  });
});

describe('echauffement', () => {
  it('100 kg : barre, 40, 60, 80', () => {
    expect(echauffement(100)).toEqual([
      { charge: 20, reps: 10 },
      { charge: 40, reps: 8 },
      { charge: 60, reps: 5 },
      { charge: 80, reps: 3 },
    ]);
  });
  it('charge legere : pas d echauffement propose', () => {
    expect(echauffement(30)).toEqual([]);
  });
  it('jamais deux fois la meme charge, toujours sous la charge de travail', () => {
    const e = echauffement(45);
    expect(new Set(e.map((x) => x.charge)).size).toBe(e.length);
    for (const x of e) expect(x.charge).toBeLessThan(45);
  });
});

describe('disquesParCote : combinaison exacte avec tes disques (relecture du 7 décembre 2026)', () => {
  it('barre 20, disques 20, 15, 10, charge 70 : 15 + 10 de chaque côté', () => {
    expect(disquesParCote(70, 'kg', 20, [20, 15, 10])).toEqual({ cote: [15, 10], reste: 0 });
  });
  it('le moins de disques possible, puis les plus gros', () => {
    expect(disquesParCote(80, 'kg', 20, [20, 15, 10])).toEqual({ cote: [20, 10], reste: 0 });
    expect(disquesParCote(100, 'kg', 20, [25, 20, 15])).toEqual({ cote: [25, 15], reste: 0 });
  });
  it('rien ne tombe juste : la plus proche en dessous et le reste', () => {
    expect(disquesParCote(75, 'kg', 20, [20, 15, 10])).toEqual({ cote: [15, 10], reste: 5 });
    expect(disquesParCote(30, 'kg', 20, [20])).toEqual({ cote: [], reste: 10 });
  });
  it('l’échauffement reste chargeable avec ces disques', () => {
    const m = { barre: 20, disques: [20, 15, 10] };
    for (const e of echauffement(100, 'kg', m)) {
      expect(disquesParCote(e.charge, 'kg', m.barre, m.disques)?.reste ?? 0).toBeLessThan(0.01);
    }
  });
});
