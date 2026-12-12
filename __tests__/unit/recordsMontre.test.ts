/**
 * 12 décembre 2026 (Hevy 3.5.0, montre repensée et records de l'année) : ce que l'iPhone prépare pour la montre.
 * lib/v2/montre/recordsMontre.ts, lib/v2/montre/seanceMontre.ts et lib/v2/montre/contexte.ts.
 */
import type { Training } from '@/lib/database';
import { batLeRecord, recordExoMontre, recordsDeLAnnee } from '@/lib/v2/montre/recordsMontre';
import { seanceDepuisPlan } from '@/lib/v2/montre/seanceMontre';
import { construireContexte } from '@/lib/v2/montre/contexte';
import type { SourcesContexte } from '@/lib/v2/montre/contexte';

const seance = (date: string, exercises: unknown[], start_time = '18:00'): Training => ({ sport: 'musculation', date, start_time, exercises } as unknown as Training);
const exo = (name: string, sets: { weight: number; reps: number; type?: string; plaques?: number }[]) => ({ name, setsData: sets });

describe('record de l exercice en cours, pour la montre', () => {
  it('sans historique : pas de record (la validation n en donne pas non plus)', () => {
    expect(recordExoMontre(null, [])).toBeNull();
    expect(recordExoMontre(undefined, [{ done: true, weight: 100, reps: 5 }])).toBeNull();
  });
  it('historique seul', () => {
    expect(recordExoMontre({ bestWeight: 80, bestE1rm: 93.33 }, [])).toEqual({ kg: 80, e1rm: 93.33 });
  });
  it('une serie faite aujourd hui au dessus du record devient la reference', () => {
    const r = recordExoMontre({ bestWeight: 80, bestE1rm: 90 }, [
      { done: true, weight: 82.5, reps: 3 },
      { done: false, weight: 100, reps: 5 },
      { done: true, weight: 120, reps: 1, type: 'warmup' },
    ]);
    expect(r).toEqual({ kg: 82.5, e1rm: 90.75 });
  });
  it('exercice compte en plaques : jamais de record en kilos', () => {
    expect(recordExoMontre({ bestWeight: 80, bestE1rm: 90 }, [{ done: true, weight: 0, reps: 10, plaques: 7 }])).toBeNull();
  });
  it('meme regle que la validation : plus lourd, ou meilleur max estime', () => {
    const r = { kg: 80, e1rm: 93.33 };
    expect(batLeRecord(r, 82.5, 1)).toBe(true);
    expect(batLeRecord(r, 80, 5)).toBe(false);
    expect(batLeRecord(r, 75, 10)).toBe(true);
    expect(batLeRecord(r, 0, 30)).toBe(false);
    expect(batLeRecord(null, 200, 1)).toBe(false);
  });
});

describe('seance envoyee a la montre avec les records', () => {
  const plan = {
    exos: [
      { id: 'a', nom: 'Développé couché', faites: 1, total: 4, repos: 90 },
      { id: 'b', nom: 'Rowing', faites: 0, total: 3, repos: 60 },
    ],
    cur: 0,
    debutMs: 1000,
    t: { serie: '', ensuite: '', ensuiteExo: '', fini: '', bouton: '', plus15: '', reposFini: '' },
  };
  it('le record suit son exercice, absent sans historique', () => {
    const s = seanceDepuisPlan({
      titre: 'Haut du corps',
      debutMs: 1000,
      finReposMs: null,
      reposTotalS: 0,
      plan,
      charges: [
        { kg: 60, reps: 10, record: { kg: 80, e1rm: 93.33 } },
        { kg: 50, reps: 12, record: null },
      ],
    });
    expect(s?.exos[0]).toEqual({ id: 'a', nom: 'Développé couché', faites: 1, total: 4, repos: 90, kg: 60, reps: 10, record: { kg: 80, e1rm: 93.33 } });
    expect(s?.exos[1]).not.toHaveProperty('record');
  });
  it('un record illisible ne part pas', () => {
    const s = seanceDepuisPlan({ titre: 'x', debutMs: 1, finReposMs: null, reposTotalS: 0, plan, charges: [{ kg: 60, reps: 10, record: { kg: Number.NaN, e1rm: 1 } }] });
    expect(s?.exos[0]).not.toHaveProperty('record');
  });
});

describe('mes records de l annee', () => {
  const trainings = [
    seance('2025-06-01', [exo('Squat', [{ weight: 100, reps: 5 }]), exo('Curl', [{ weight: 20, reps: 10 }])]),
    seance('2026-02-10', [exo('Squat', [{ weight: 95, reps: 5 }, { weight: 140, reps: 1, type: 'warmup' }])]),
    seance('2026-03-05', [exo('Squat', [{ weight: 105, reps: 3 }, { weight: 105, reps: 4 }]), exo('Curl', [{ weight: 18, reps: 12 }])]),
    seance('2026-04-01', [exo('Squat', [{ weight: 105, reps: 2 }]), exo('Tractions', [{ weight: 0, reps: 12 }])]),
    seance('2026-05-01', [exo('Presse', [{ weight: 0, reps: 10, plaques: 9 }])]),
    seance('2027-01-02', [exo('Squat', [{ weight: 200, reps: 1 }])]),
  ];
  const r = recordsDeLAnnee(trainings, 2026, (n) => `« ${n} »`);

  it('la serie la plus lourde de l annee par exercice, echauffement exclu, plus de repetitions a charge egale', () => {
    expect(r.annee).toBe(2026);
    const squat = r.liste.find((l) => l.nom === '« Squat »');
    expect(squat).toEqual({ nom: '« Squat »', kg: 105, reps: 4, date: '2026-03-05', absolu: true });
  });
  it('un record de l annee sous ton record d avant n est pas absolu', () => {
    expect(r.liste.find((l) => l.nom === '« Curl »')).toMatchObject({ kg: 18, reps: 12, absolu: false });
  });
  it('poids du corps, plaques et autres annees : absents', () => {
    expect(r.liste.map((l) => l.nom)).toEqual(['« Squat »', '« Curl »']);
    expect(r.total).toBe(2);
  });
  it('plus recent d abord, liste coupee mais total juste', () => {
    const court = recordsDeLAnnee(trainings, 2026, (n) => n, 1);
    expect(court.liste).toHaveLength(1);
    expect(court.total).toBe(2);
  });
  it('premiere annee d un exercice : record, jamais absolu', () => {
    const neuf = recordsDeLAnnee([seance('2026-01-03', [exo('Squat', [{ weight: 60, reps: 8 }])])], 2026);
    expect(neuf.liste).toEqual([{ nom: 'Squat', kg: 60, reps: 8, date: '2026-01-03', absolu: false }]);
  });
  it('seances en texte JSON et seances vides : lues sans planter', () => {
    const t = [{ sport: 'musculation', date: '2026-07-01', exercises: JSON.stringify([exo('Dips', [{ weight: 10, reps: 8 }])]) } as unknown as Training, { date: '2026-07-02' } as unknown as Training];
    expect(recordsDeLAnnee(t, 2026).liste).toEqual([{ nom: 'Dips', kg: 10, reps: 8, date: '2026-07-01', absolu: false }]);
  });
});

describe('contexte envoye a la montre', () => {
  const base: SourcesContexte = {
    aujourdhui: '2026-12-12',
    genere: '2026-12-12T08:00:00.000Z',
    profil: null,
    unite: 'kg',
    sports: [],
    series: [],
    memoTorii: null,
    seances: [],
    objectifSemaine: null,
    eau: { litres: 0, objectifLitres: null },
    chronos: [],
    competition: null,
  };
  it('les records de l annee partent avec le contexte', () => {
    const records = { annee: 2026, liste: [{ nom: 'Squat', kg: 105, reps: 4, date: '2026-03-05', absolu: true }], total: 1 };
    expect(construireContexte({ ...base, records }).records).toEqual(records);
  });
  it('aucun record cette annee : champ absent (la montre d avant l ignore)', () => {
    expect(construireContexte({ ...base, records: { annee: 2026, liste: [], total: 0 } })).not.toHaveProperty('records');
    expect(construireContexte(base)).not.toHaveProperty('records');
  });
});
