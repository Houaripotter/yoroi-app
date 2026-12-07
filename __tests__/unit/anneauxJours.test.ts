/**
 * Anneaux jour par jour (19 octobre 2026) : semaine du lundi au dimanche, jour local quel que soit le fuseau,
 * jour sans donnee (null, jamais 0), seances YOROI dans l'exercice, cache des lectures de Sante.
 */
import {
  ajouterJours,
  aUneDonnee,
  anneauxDuJour,
  eauDuJour,
  fusionnerSeries,
  isoLocal,
  libellePeriode,
  lireAnneauxCache,
  lundiDe,
  mesuresDuJour,
  nuitDuJour,
  pageDuJour,
  pagesCalendrier,
  partsAnneaux,
  semaineAnneaux,
  semaineDe,
  titreJour,
  viderCacheAnneaux,
  DUREE_CACHE_MS,
} from '@/lib/v2/sante/anneauxJours';
import type { Training } from '@/lib/database';

const seance = (date: string, minutes: number, extra: Partial<Training> = {}): Training => ({ id: Math.floor(Math.random() * 1e6), date, duration_minutes: minutes, sport: 'jjb', ...extra }) as unknown as Training;

describe('semaine du lundi au dimanche', () => {
  it('un dimanche appartient a la semaine commencee le lundi d’avant', () => {
    expect(lundiDe('2026-10-19')).toBe('2026-10-19'); // lundi
    expect(lundiDe('2026-10-25')).toBe('2026-10-19'); // dimanche
    expect(lundiDe('2026-10-18')).toBe('2026-10-12'); // dimanche de la semaine d'avant
  });

  it('donne 7 jours, lundi en premier, dimanche en dernier', () => {
    const s = semaineDe('2026-10-22');
    expect(s).toEqual(['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25']);
  });

  it('passe les mois et les annees', () => {
    expect(semaineDe('2027-01-01')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  });
});

describe('fuseau horaire', () => {
  it('la semaine du changement d’heure (25 octobre en Europe) garde 7 jours distincts', () => {
    const s = semaineDe('2026-10-25');
    expect(new Set(s).size).toBe(7);
    expect(s[6]).toBe('2026-10-25');
    expect(ajouterJours('2026-10-25', 1)).toBe('2026-10-26');
    expect(ajouterJours('2026-03-29', 1)).toBe('2026-03-30');
    expect(ajouterJours('2026-03-30', -1)).toBe('2026-03-29');
  });

  it('le jour est le jour LOCAL, jamais celui d’UTC (quel que soit le fuseau du telephone)', () => {
    // 23 h 30 et 0 h 30 heure locale : dans un fuseau a l'ouest d'UTC, le soir tombe deja le lendemain en UTC ;
    // a l'est, le matin tombe encore la veille en UTC. Le jour retenu reste toujours le jour local.
    const soir = new Date(2026, 9, 19, 23, 30);
    const matin = new Date(2026, 9, 20, 0, 30);
    expect(isoLocal(soir)).toBe('2026-10-19');
    expect(isoLocal(matin)).toBe('2026-10-20');
    expect(semaineDe(isoLocal(soir))[0]).toBe('2026-10-19');
    const decalage = soir.getTimezoneOffset();
    if (decalage < 0) expect(matin.toISOString().slice(0, 10)).toBe('2026-10-19');
    if (decalage > 0) expect(soir.toISOString().slice(0, 10)).toBe('2026-10-20');
  });
});

describe('jour sans donnee', () => {
  const aujourdhui = '2026-10-19';
  const series = {
    pas: [{ date: '2026-10-15', value: 9412 }, { date: '2026-10-19', value: 3000 }],
    exercice: [{ date: '2026-10-15', value: 20 }],
    'energie-active': [{ date: '2026-10-14', value: 0 }],
    'fc-repos': [{ date: '2026-10-14', value: 54 }],
  };

  it('null partout, jamais 0, quand rien n’est note ce jour-la', () => {
    const a = anneauxDuJour(series, [], '2026-10-13', aujourdhui);
    expect(a).toEqual({ date: '2026-10-13', pas: null, exercice: null, kcal: null, futur: false });
    expect(aUneDonnee(a)).toBe(false);
    expect(partsAnneaux(a, { kcal: 500, exercice: 30 })).toEqual([0, 0, 0]);
  });

  it('une valeur a 0 dans Sante compte comme absente', () => {
    expect(anneauxDuJour(series, [], '2026-10-14', aujourdhui).kcal).toBeNull();
  });

  it('un jour a venir est marque futur, sans valeur', () => {
    const a = anneauxDuJour(series, [], '2026-10-21', '2026-10-20');
    expect(a.futur).toBe(true);
    expect(aUneDonnee(a)).toBe(false);
  });

  it('un jour passe ne reprend pas la mesure de la veille (FC repos « hier »)', () => {
    expect(mesuresDuJour(series, [], '2026-10-15', aujourdhui).some((m) => m.cle === 'fc-repos')).toBe(false);
    // aujourd'hui garde le comportement de la tuile du jour
    expect(mesuresDuJour(series, [], '2026-10-15', '2026-10-15').find((m) => m.cle === 'fc-repos')?.hier).toBe(true);
  });

  it('nuit et eau d’un jour sans note : null', () => {
    expect(nuitDuJour([{ date: '2026-10-18', duration: 420 }], '2026-10-17')).toBeNull();
    expect(nuitDuJour([{ date: '2026-10-18', duration: 420 }], '2026-10-18')?.duration).toBe(420);
    expect(eauDuJour([{ date: '2026-10-18', amount: 1.75, goal: 2.5 }], '2026-10-17')).toBeNull();
    expect(eauDuJour([{ date: '2026-10-18', amount: 1.75, goal: 2.5 }], '2026-10-18')).toEqual({ amount: 1.75, goal: 2.5 });
  });
});

describe('exercice et objectifs', () => {
  it('l’exercice d’un jour compte tes seances YOROI ce jour-la (la plus grande valeur)', () => {
    const series = { exercice: [{ date: '2026-10-15', value: 20 }], pas: [{ date: '2026-10-15', value: 4000 }] };
    const a = anneauxDuJour(series, [seance('2026-10-15', 52), seance('2026-10-16', 30)], '2026-10-15', '2026-10-19');
    expect(a.exercice).toBe(52);
    const b = anneauxDuJour({}, [seance('2026-10-16', 30)], '2026-10-16', '2026-10-19');
    expect(b).toMatchObject({ pas: null, exercice: 30, kcal: null });
  });

  it('parts : 8 000 pas, 30 min, 500 kcal ; deux tours au plus', () => {
    const a = { date: '2026-10-15', pas: 8000, exercice: 90, kcal: 250, futur: false };
    expect(partsAnneaux(a, { kcal: 500, exercice: 30 })).toEqual([1, 2, 0.5]);
  });

  it('la semaine utilise les mesures du jour fournies pour aujourd’hui', () => {
    const s = semaineAnneaux({ pas: [{ date: '2026-10-19', value: 100 }] }, [], '2026-10-21', [{ cle: 'pas', valeur: 5000, hier: false }]);
    expect(s).toHaveLength(7);
    expect(s[0]).toMatchObject({ date: '2026-10-19', pas: 100 });
    expect(s[2]).toMatchObject({ date: '2026-10-21', pas: 5000 });
    expect(s[3].futur).toBe(true);
  });
});

describe('libelles et calendrier', () => {
  it('titres du jour', () => {
    expect(titreJour('2026-10-19', '2026-10-19')).toBe('Aujourd’hui');
    expect(titreJour('2026-10-18', '2026-10-19')).toBe('Hier');
    expect(titreJour('2026-10-15', '2026-10-19')).toBe('Jeudi 15 oct.');
  });

  it('pages de 5 semaines entieres, la premiere finit le dimanche de la semaine en cours', () => {
    const p = pagesCalendrier('2026-10-19', 2);
    expect(p[0].jours).toHaveLength(35);
    expect(p[0].debut).toBe('2026-09-21');
    expect(p[0].fin).toBe('2026-10-25');
    expect(p[1].fin).toBe(ajouterJours(p[0].debut, -1));
    expect(pageDuJour('2026-10-19', '2026-10-15')).toBe(0);
    expect(pageDuJour('2026-10-19', '2026-09-14')).toBe(1);
    expect(libellePeriode('2026-09-21', '2026-10-19')).toBe('21 sept. au 19 oct.');
  });
});

describe('cache des lectures', () => {
  beforeEach(() => viderCacheAnneaux(true));

  it('une seule lecture de Sante pour plusieurs demandes', async () => {
    const lire = jest.fn(async (cle: string) => [{ date: '2026-10-15', value: cle === 'pas' ? 9000 : 30 }]);
    const a = await lireAnneauxCache({ jours: 70, source: 'direct', lire, maintenant: 1000 });
    const b = await lireAnneauxCache({ jours: 35, source: 'direct', lire, maintenant: 2000 });
    expect(lire).toHaveBeenCalledTimes(3); // pas, exercice, calories, une fois
    expect(b).toBe(a);
  });

  it('deux demandes simultanees partagent la meme lecture', async () => {
    const lire = jest.fn(async () => [{ date: '2026-10-15', value: 1 }]);
    await Promise.all([lireAnneauxCache({ jours: 70, source: 'x', lire }), lireAnneauxCache({ jours: 70, source: 'x', lire })]);
    expect(lire).toHaveBeenCalledTimes(3);
  });

  it('relit pour plus de jours, apres 10 minutes, ou apres avoir vide le cache', async () => {
    const lire = jest.fn(async () => [] as { date: string; value: number }[]);
    await lireAnneauxCache({ jours: 35, source: 'direct', lire, maintenant: 0 });
    await lireAnneauxCache({ jours: 70, source: 'direct', lire, maintenant: 10 });
    expect(lire).toHaveBeenCalledTimes(6);
    await lireAnneauxCache({ jours: 70, source: 'direct', lire, maintenant: 10 + DUREE_CACHE_MS });
    expect(lire).toHaveBeenCalledTimes(9);
    viderCacheAnneaux();
    await lireAnneauxCache({ jours: 70, source: 'direct', lire, maintenant: 20 + DUREE_CACHE_MS });
    expect(lire).toHaveBeenCalledTimes(12);
  });

  it('une source differente (Sante reliee ou non) a son propre cache', async () => {
    const lire = jest.fn(async () => [] as { date: string; value: number }[]);
    await lireAnneauxCache({ jours: 35, source: 'direct', lire, maintenant: 0 });
    await lireAnneauxCache({ jours: 35, source: 'local', lire, maintenant: 0 });
    expect(lire).toHaveBeenCalledTimes(6);
  });

  it('une lecture qui echoue donne une serie vide, jamais une valeur inventee', async () => {
    const lire = jest.fn(async (cle: string) => {
      if (cle === 'exercice') throw new Error('refus');
      return [{ date: '2026-10-15', value: 0 }];
    });
    const s = await lireAnneauxCache({ jours: 35, source: 'direct', lire });
    expect(s.exercice).toEqual([]);
    expect(s.pas).toEqual([]);
  });

  it('les series de l’accueil priment jour par jour sur l’historique', () => {
    const f = fusionnerSeries({ pas: [{ date: '2026-10-18', value: 100 }, { date: '2026-10-19', value: 200 }] }, { pas: [{ date: '2026-10-19', value: 5000 }] });
    expect(f.pas).toEqual([{ date: '2026-10-18', value: 100 }, { date: '2026-10-19', value: 5000 }]);
  });
});

describe('semaineAnneaux et le premier jour de la semaine (relecture du 7 décembre 2026)', () => {
  it('lundi par défaut : du lundi au dimanche', () => {
    const s = semaineAnneaux(null, [], '2026-12-09');
    expect(s[0].date).toBe('2026-12-07');
    expect(s[6].date).toBe('2026-12-13');
  });
  it('dimanche : du dimanche au samedi, aligné avec trainingsThisWeek', () => {
    const { trainingsThisWeek } = require('@/lib/v2/trainingWeek');
    const s = semaineAnneaux(null, [], '2026-12-09', undefined, 'dimanche');
    expect(s.map((a) => a.date)).toEqual(['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12']);
    const t = [{ date: '2026-12-06' }, { date: '2026-12-05' }] as Training[];
    // le dimanche 6 compte dans la semaine affichée, le samedi 5 non
    expect(trainingsThisWeek(t, '2026-12-09', 'dimanche').map((x: Training) => x.date)).toEqual(['2026-12-06']);
    expect(trainingsThisWeek(t, '2026-12-09', 'lundi')).toEqual([]);
  });
});
