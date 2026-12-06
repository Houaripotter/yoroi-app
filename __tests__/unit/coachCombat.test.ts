import { conseilApresSerie, familleCombat, phraseSport } from '@/lib/v2/coach/coachCombat';

describe('coach combat (6 décembre 2026)', () => {
  it('reconnaît la famille de combat', () => {
    expect(familleCombat(['jjb'])).toBe('sol');
    expect(familleCombat(['Boxe anglaise'])).toBe('frappe');
    expect(familleCombat(['mma'])).toBe('mixte');
    expect(familleCombat(['judo', 'muay thai'])).toBe('mixte');
    expect(familleCombat(['musculation', 'course'])).toBeNull();
    expect(familleCombat([])).toBeNull();
  });
  it('relie les avant-bras au grip pour un pratiquant de JJB', () => {
    expect(phraseSport('AVANT-BRAS', 'sol')).toContain('grip');
    expect(phraseSport('ÉPAULES', 'frappe')).toContain('garde');
    expect(phraseSport('DOS', null)).toBeNull();
    expect(phraseSport('CARDIO', 'sol')).toBeNull();
    expect(phraseSport('MOLLETS', 'sol')).toBeNull();
    expect(phraseSport('MOLLETS', 'mixte', 0)).toContain('mobile');
  });
  it('aucune phrase n a de tiret', () => {
    for (const m of ['AVANT-BRAS', 'DOS', 'JAMBES', 'PECTORAUX', 'ÉPAULES', 'TRICEPS', 'BICEPS', 'COU', 'ABDOS', 'MOLLETS'])
      for (const f of ['sol', 'frappe'] as const) {
        const p = phraseSport(m, f);
        if (p) expect(p.replace('avant-bras', '')).not.toMatch(/[–—]| - /);
      }
  });
  it('dit plus lourd, pareil ou plus léger', () => {
    expect(conseilApresSerie(13, { repsMin: 8, repsMax: 12 })).toBe('monte');
    expect(conseilApresSerie(10, { repsMin: 8, repsMax: 12 })).toBe('garde');
    expect(conseilApresSerie(5, { repsMin: 8, repsMax: 12 })).toBe('allege');
    expect(conseilApresSerie(5, null)).toBeNull();
  });
});
