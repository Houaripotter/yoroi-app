/**
 * 14 décembre 2026 (Houari : « j'ai changé le poids de ma série déjà validée, je l'ai revalidée, et mon repos est
 * reparti de zéro »). Toucher la coche d'une série faite, même la dernière validée, c'est la corriger : le repos en
 * cours ne bouge jamais. Seul « Annuler » retire vraiment la série et arrête son repos (lib/v2/seance/correctionRepos.ts).
 */
import { decocherSerie, estCorrection, recocherSerie } from '@/lib/v2/seance/correctionRepos';
import { recordGagneParCorrection } from '@/lib/v2/seance/recordsSeance';
import type { MuscuDraft } from '@/lib/v2/seance/model';

const FIN = 1_000_000;

/** Série 1 validée à 26 × 12, elle vient de lancer le repos ; série 2 à faire */
const seance = (): MuscuDraft => ({
  kind: 'muscu',
  sport: 'musculation',
  startedAt: 1000,
  currentId: 'd',
  notes: '',
  restSec: 120,
  restEndsAt: FIN,
  restTotal: 120,
  derniereValidee: { id: 'd1', repos: true },
  exercises: [
    {
      id: 'd',
      name: 'Développé Incliné (Haltères)',
      sets: [
        { id: 'd1', weight: 26, reps: 12, done: true },
        { id: 'd2', weight: 26, reps: 12, done: false },
      ],
    },
  ],
});

describe('corriger la série qui vient de lancer le repos', () => {
  it('toucher sa coche la met en correction : le repos garde sa fin, sa durée et la série qui l’a lancé', () => {
    const d = decocherSerie(seance(), 'd', 'd1', 'coche');
    expect(d.restEndsAt).toBe(FIN);
    expect(d.restTotal).toBe(120);
    expect(d.derniereValidee).toEqual({ id: 'd1', repos: true });
    expect(d.exercises[0].sets[0]).toMatchObject({ done: false, dejaFaite: true });
    expect(estCorrection(d.exercises[0].sets, 0)).toBe(true);
  });

  it('poids changé puis revalidée : une correction, rien ne repart, et le record se fête', () => {
    const d1 = decocherSerie(seance(), 'd', 'd1', 'coche');
    const corrige = d1.exercises[0].sets.map((s) => (s.id === 'd1' ? { ...s, weight: 32 } : s));
    const r = recocherSerie(corrige, 0, { bestWeight: 26, bestE1rm: 36.4 });
    expect(r.sets[0]).toMatchObject({ weight: 32, done: true, record: true });
    expect(r.record).toBe(true);
    expect(recordGagneParCorrection(seance().exercises[0].sets[0], r.sets[0])).toBe(true);
    const d2: MuscuDraft = { ...d1, exercises: [{ ...d1.exercises[0], sets: r.sets }] };
    expect(d2.restEndsAt).toBe(FIN);
    expect(d2.restTotal).toBe(120);
    expect(d2.currentId).toBe('d');
  });

  it('« Annuler » juste après la validation retire la série et arrête son repos, comme avant', () => {
    const d = decocherSerie(seance(), 'd', 'd1', 'annuler');
    expect(d.restEndsAt).toBeNull();
    expect(d.exercises[0].sets[0].dejaFaite).toBeUndefined();
    expect(d.derniereValidee).toBeNull();
  });

  it('une série pas faite ne se décoche pas', () => {
    expect(decocherSerie(seance(), 'd', 'd2', 'coche')).toEqual(seance());
  });
});
