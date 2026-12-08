/**
 * Carte « Bravo » de l'onglet Séances (8 décembre 2026) : toutes les séances du jour, pas seulement la dernière.
 */
import { seancesDuJour } from '@/lib/v2/seances/carteDuJour';
import type { Training } from '@/lib/database';

const s = (id: number, date: string, sport: string, start_time?: string, duration_minutes?: number): Training =>
  ({ id, date, sport, start_time, duration_minutes } as unknown as Training);

describe('seancesDuJour', () => {
  const muscu = s(10, '2026-12-08', 'musculation', '10:00', 65);
  const marche = s(11, '2026-12-08T18:30:00', 'marche', '18:30', 30);
  const hier = s(9, '2026-12-07', 'foot', '19:00', 90);

  it('rien aujourd’hui : rien', () => {
    expect(seancesDuJour([hier], '2026-12-08')).toBeNull();
  });
  it('muscu puis marche : les deux, la plus récente d’abord, durée totale', () => {
    const r = seancesDuJour([muscu, hier, marche], '2026-12-08')!;
    expect(r.n).toBe(2);
    expect(r.liste.map((t) => t.id)).toEqual([11, 10]);
    expect(r.minutes).toBe(95);
    expect(r.t.id).toBe(11);
  });
  it('la séance reliée au programme reste mise en avant, la liste garde tout', () => {
    const r = seancesDuJour([muscu, marche], '2026-12-08', 10)!;
    expect(r.t.id).toBe(10);
    expect(r.liste).toHaveLength(2);
  });
  it('sans heure (import) : la dernière enregistrée d’abord', () => {
    const a = s(20, '2026-12-08', 'musculation');
    const b = s(21, '2026-12-08', 'foot');
    expect(seancesDuJour([a, b], '2026-12-08')!.liste.map((t) => t.id)).toEqual([21, 20]);
  });
});
