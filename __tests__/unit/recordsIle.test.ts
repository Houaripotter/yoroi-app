/**
 * 11 décembre 2026 (Houari : « les records ne s'affichent plus quand je les note ») : une série validée depuis la
 * Dynamic Island ou la montre compte pour le record (tamponnerRecords), et le repos lit le record sur la dernière
 * série validée, même quand l'exercice en cours est déjà le suivant (serieDerniereValidee).
 */
import { recordEnVue, serieDerniereValidee, tamponnerRecords } from '@/lib/v2/seance/recordsSeance';

const H = { bestWeight: 55, bestE1rm: 55 * (1 + 10 / 30) };
const meilleurs = (nom: string) => (nom === 'Développé couché' ? H : undefined);

type S = { id: string; done: boolean; weight: number; reps: number; record?: boolean; type?: string; plaques?: number };
const exo = (id: string, name: string, sets: S[]) => ({ id, name, sets });

describe("records des séries validées depuis l'île ou la montre", () => {
  it('une série faite depuis la montre au dessus du record est un record', () => {
    const avant = [exo('a', 'Développé couché', [{ id: '1', done: false, weight: 60, reps: 10 }])];
    const apres = [exo('a', 'Développé couché', [{ id: '1', done: true, weight: 60, reps: 10 }])];
    const r = tamponnerRecords(avant, apres, meilleurs);
    expect(r.records).toEqual(['1']);
    expect(r.exercises[0].sets[0].record).toBe(true);
  });

  it('deux records de suite dans la séance : chacun est fêté', () => {
    const s1 = { id: '1', done: true, weight: 60, reps: 10, record: true };
    const avant = [exo('a', 'Développé couché', [s1, { id: '2', done: false, weight: 65, reps: 10 }])];
    const apres = [exo('a', 'Développé couché', [s1, { id: '2', done: true, weight: 65, reps: 10 }])];
    expect(tamponnerRecords(avant, apres, meilleurs).records).toEqual(['2']);
  });

  it('la même charge que le record du jour : pas de nouveau record, les anciennes séries ne bougent pas', () => {
    const s1 = { id: '1', done: true, weight: 60, reps: 10, record: true };
    const avant = [exo('a', 'Développé couché', [s1, { id: '2', done: false, weight: 60, reps: 10 }])];
    const apres = [exo('a', 'Développé couché', [s1, { id: '2', done: true, weight: 60, reps: 10 }])];
    const r = tamponnerRecords(avant, apres, meilleurs);
    expect(r.records).toEqual([]);
    expect(r.exercises[0].sets[0]).toBe(s1);
  });

  it("sans historique, ni record ni changement ; l'échauffement et les plaques sont laissés", () => {
    const avant = [exo('b', 'Oiseau machine', [{ id: '1', done: false, weight: 80, reps: 10 }])];
    const apres = [exo('b', 'Oiseau machine', [{ id: '1', done: true, weight: 80, reps: 10 }])];
    const r = tamponnerRecords(avant, apres, meilleurs);
    expect(r.records).toEqual([]);
    expect(r.exercises[0]).toBe(apres[0]);
    const avant2 = [exo('a', 'Développé couché', [{ id: 'w', done: false, weight: 70, reps: 5, type: 'warmup' }, { id: 'p', done: false, weight: 90, reps: 10, plaques: 9 }])];
    const apres2 = [exo('a', 'Développé couché', [{ id: 'w', done: true, weight: 70, reps: 5, type: 'warmup' }, { id: 'p', done: true, weight: 90, reps: 10, plaques: 9 }])];
    expect(tamponnerRecords(avant2, apres2, meilleurs).records).toEqual([]);
  });

  it("la dernière série validée se retrouve dans l'exercice d'avant", () => {
    const ex = [exo('a', 'Développé couché', [{ id: '1', done: true, weight: 60, reps: 10, record: true }]), exo('b', 'Oiseau machine', [{ id: '2', done: false, weight: 20, reps: 12 }])];
    const r = serieDerniereValidee(ex, '1');
    expect(r?.ex.id).toBe('a');
    expect(r?.i).toBe(0);
    expect(serieDerniereValidee(ex, null)).toBeNull();
    expect(serieDerniereValidee(ex, 'x')).toBeNull();
  });
});

describe('la case passe en or pendant la saisie', () => {
  it('monter au dessus du record avec le + : record en vue sur cette série, même si ce n’est pas la série en cours', () => {
    const sets = [
      { done: true, weight: 50, reps: 10 },
      { done: false, weight: 50, reps: 10 },
      { done: false, weight: 57.5, reps: 10 },
    ];
    expect(recordEnVue(sets, 1, H)).toBe(false);
    expect(recordEnVue(sets, 2, H)).toBe(true);
  });
});
