import { echauffementDesExos, etirementsDesExos, musclesDesExos } from '@/lib/v2/programmes/etapesSeance';
import { SOURCES } from '@/lib/v2/programmes/sources';

describe('Échauffement à part et étirements de fin', () => {
  it('lit les muscles des exercices', () => {
    expect(musclesDesExos(['PECTORAUX', 'ÉPAULES', 'TRICEPS', 'CARDIO'])).toEqual(['pectoraux', 'epaules', 'triceps']);
  });
  it('un jour du haut : échauffement du haut, 5 minutes', () => {
    const e = echauffementDesExos(['PECTORAUX', 'ÉPAULES'])!;
    expect(e.minutes).toBe(5);
    expect(e.mouvements.map((m) => m.nom)).toContain('Moulinets des bras');
  });
  it('les étirements suivent les muscles travaillés, 5 au plus, avec leurs études', () => {
    const r = etirementsDesExos(['JAMBES', 'PECTORAUX', 'DOS', 'ÉPAULES', 'TRICEPS'])!;
    expect(r.etirements.length).toBe(5);
    expect(r.etirements[0].nom).toBe('Quadriceps debout');
    expect(r.minutes).toBeGreaterThanOrEqual(2);
    for (const id of r.sources) expect(SOURCES.some((s) => s.id === id)).toBe(true);
  });
  it('cardio seul : ni échauffement de muscu ni étirements', () => {
    expect(echauffementDesExos(['CARDIO'])).toBeNull();
    expect(etirementsDesExos(['CARDIO'])).toBeNull();
  });
});
