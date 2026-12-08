import { messageBulle, progressionRecente, tournure } from '@/lib/v2/coach/bulleCoach';
import type { EntreeBulle } from '@/lib/v2/coach/bulleCoach';
import { segmentsColores, sansMarquage } from '@/lib/v2/texte/segmentsColores';

const base: EntreeBulle = {
  prenom: 'Wary',
  jour: '2026-12-08',
  seance: null,
  aujourdhui: null,
  records: [],
  progression: null,
  stagnation: null,
  semaine: null,
  restantes: 0,
  nuitMin: null,
  forme: null,
  prochaine: null,
};

const propre = (m: string) => {
  expect(m).not.toMatch(/undefined|null|NaN|\{\d\}/);
  expect(m).not.toContain('..');
  expect(m).not.toContain('  ');
  expect(m).not.toMatch(/[‐‑‒–—―]| - /);
};

describe('La bulle du coach (8 décembre 2026)', () => {
  it('journée de repos : repos, semaine, récupération, prochaine séance avec la charge visée', () => {
    const m = messageBulle({
      ...base,
      semaine: { faites: 3, objectif: 4, serie: 5 },
      nuitMin: 450,
      forme: { score: 75, niveau: 'En forme' },
      prochaine: { nom: 'Upper A', quand: 'jeu. 10 déc.', vise: { nom: 'Rowing barre', charge: '82,5 kg' } },
    });
    propre(m);
    expect(m.startsWith('Bonjour Wary.')).toBe(true);
    expect(m).toContain('**repos**');
    expect(m).toContain('**3**');
    expect(m).toContain('**5 semaines**');
    expect(m).toContain('**7 h 30**');
    expect(m).toContain('**75**');
    expect(m).toContain('**Upper A**, jeu. 10 déc.');
    expect(m).toContain('**82,5 kg** sur **Rowing barre**');
  });

  it('séance faite avec record : le record en doré, d’abord', () => {
    const m = messageBulle({
      ...base,
      aujourdhui: { n: 1, minutes: 65, nom: 'Musculation' },
      records: [{ nom: 'Squat', valeur: '100 kg × 5' }],
      progression: { nom: 'Presse à cuisses', gain: '39 kg', depuis: 'octobre' },
      semaine: { faites: 4, objectif: 4, serie: 2 },
      prochaine: { nom: 'Lower B', quand: 'demain' },
    });
    propre(m);
    expect(m).toContain('**Musculation**');
    expect(m).toContain('!!');
    expect(m).not.toContain('Presse à cuisses');
    expect(m).toContain('**tenu**');
    const or = segmentsColores(m).filter((s) => s.record).map((s) => s.t).join(' ');
    expect(or).toContain('100 kg × 5');
    expect(sansMarquage(m)).not.toMatch(/\*|!!/);
  });

  it('plusieurs séances : toutes comptées, durée totale', () => {
    const m = messageBulle({ ...base, aujourdhui: { n: 2, minutes: 100, nom: null }, records: [{ nom: 'Squat', valeur: '100 kg × 5' }, { nom: 'Développé couché', valeur: '80 kg × 6' }] });
    propre(m);
    expect(m).toContain('**2 séances**');
    expect(m).toContain('**1 h 40**');
    expect(m).toContain('!!2 records!!');
  });

  it('sans record, la progression ; sans progression, la stagnation', () => {
    const p = messageBulle({ ...base, progression: { nom: 'Presse à cuisses', gain: '39 kg', depuis: 'octobre' } });
    expect(p).toContain('**+39 kg**');
    expect(p).toContain('**octobre**');
    const s = messageBulle({ ...base, stagnation: { nom: 'Développé couché', seances: 4 } });
    expect(s).toContain('**Développé couché**');
    expect(s).toContain('**4 séances**');
  });

  it('jour de séance : la séance, pas de prochaine', () => {
    const m = messageBulle({ ...base, seance: { nom: 'Push A', minutes: 75 }, restantes: 2, nuitMin: 320, prochaine: { nom: 'X', quand: 'demain' } });
    propre(m);
    expect(m).toContain('**Push A**');
    expect(m).toContain('Nuit courte');
    expect(m).not.toContain('**X**');
  });

  it('données manquantes : ni phrase vide ni undefined', () => {
    const m = messageBulle({
      ...base,
      prenom: '  ',
      aujourdhui: { n: 1, minutes: 0, nom: null },
      records: [{ nom: '', valeur: '100 kg' }],
      progression: { nom: 'X', gain: '', depuis: 'octobre' },
      stagnation: { nom: 'Y', seances: 0 },
      semaine: { faites: 0, objectif: 0, serie: 0 },
      forme: { score: 0, niveau: '' },
      prochaine: { nom: '', quand: '' },
    });
    propre(m);
    expect(m).toBe('Bonjour. Séance faite, **bravo**.');
  });

  it('au plus 2 temps en plus de la base : la récupération passe après le record et la semaine', () => {
    const m = messageBulle({
      ...base,
      aujourdhui: { n: 1, minutes: 60, nom: 'Musculation' },
      records: [{ nom: 'Squat', valeur: '100 kg × 5' }],
      semaine: { faites: 2, objectif: 4, serie: 0 },
      nuitMin: 480,
      prochaine: { nom: 'Lower B', quand: 'demain' },
    });
    expect(m).not.toContain('**8 h**');
    expect(sansMarquage(m).split(/(?<=[.!])\s/).length).toBeLessThanOrEqual(6);
  });

  it('la tournure est la même toute la journée et change selon les jours', () => {
    expect(tournure('2026-12-08', 'repos', 3)).toBe(tournure('2026-12-08', 'repos', 3));
    const jours = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'].map((j) => tournure(j, 'repos', 3));
    expect(new Set(jours).size).toBeGreaterThan(1);
  });
});

describe('progressionRecente', () => {
  const s = (date: string, kg: number) => ({ date, exercises: [{ name: 'Presse à cuisses', sets: 3, reps: 10, weight: kg }] as never });
  it('la hausse de charge depuis le premier passage des 12 semaines', () => {
    const p = progressionRecente([s('2026-10-01', 100), s('2026-10-20', 120), s('2026-11-15', 130), s('2026-12-05', 139)], '2026-12-08');
    expect(p).toEqual({ nom: 'Presse à cuisses', kg: 39, depuis: '2026-10-01' });
  });
  it('rien sans passage récent ou sans hausse', () => {
    expect(progressionRecente([s('2026-10-01', 100), s('2026-10-20', 120), s('2026-11-01', 130)], '2026-12-08')).toBeNull();
    expect(progressionRecente([s('2026-11-01', 100), s('2026-11-20', 100), s('2026-12-05', 100)], '2026-12-08')).toBeNull();
  });
});

describe('exemples réels pour le rapport', () => {
  it('affiche', () => {
    const ex = [
      messageBulle({ ...base, jour: '2026-12-08', aujourdhui: { n: 1, minutes: 72, nom: 'Musculation' }, progression: { nom: 'Presse à cuisses', gain: '39 kg', depuis: 'octobre' }, semaine: { faites: 3, objectif: 4, serie: 5 }, forme: { score: 75, niveau: 'En forme' }, prochaine: { nom: 'Upper : haut du corps A', quand: 'jeu. 10 déc.', vise: { nom: 'Rowing barre', charge: '82,5 kg' } } }),
      messageBulle({ ...base, jour: '2026-12-09', stagnation: { nom: 'Développé haltères assis', seances: 4 }, semaine: { faites: 3, objectif: 4, serie: 5 }, nuitMin: 445, forme: { score: 75, niveau: 'En forme' }, prochaine: { nom: 'Upper : haut du corps A', quand: 'jeu. 10 déc.', vise: { nom: 'Rowing barre', charge: '82,5 kg' } } }),
      messageBulle({ ...base, jour: '2026-12-10', aujourdhui: { n: 2, minutes: 105, nom: null }, records: [{ nom: 'Squat', valeur: '100 kg × 5' }], semaine: { faites: 4, objectif: 4, serie: 6 }, nuitMin: 410, prochaine: { nom: 'Lower : bas du corps B', quand: 'sam. 12 déc.' } }),
    ];
    // eslint-disable-next-line no-console
    if (process.env.MONTRER_BULLE) console.info(ex.join('\n\n'));
    ex.forEach((m) => expect(m.length).toBeGreaterThan(80));
  });
});
