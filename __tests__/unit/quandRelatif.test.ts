import { quandRelatif } from '@/lib/v2/progres/quand';

describe('quandRelatif (cases de Progrès)', () => {
  it('dit aujourd’hui, hier, avant-hier puis il y a N jours', () => {
    expect(quandRelatif('2026-12-06', '2026-12-06')).toBe('aujourd’hui');
    expect(quandRelatif('2026-12-05T18:00:00', '2026-12-06')).toBe('hier');
    expect(quandRelatif('2026-12-04', '2026-12-06')).toBe('avant-hier');
    expect(quandRelatif('2026-11-26', '2026-12-06')).toBe('il y a 10 jours');
  });
  it('reste vide sur une date illisible', () => {
    expect(quandRelatif('', '2026-12-06')).toBe('');
  });
});
