import {
  champsSeance,
  copieImporteeSansAjout,
  exercicesAvecMontre,
  familleApple,
  familleDuSport,
  familleExercice,
  fenetreSeance,
  lireEntrainementSante,
  memeEffort,
  rattachementApresSeance,
  rattachementPour,
  type EntrainementLu,
  type SeanceYoroi,
} from '@/lib/v2/seance/rattachementMontre';

const H = (h: number, m = 0) => new Date(2026, 11, 11, h, m, 0, 0).getTime();
const iso = (ms: number) => new Date(ms).toISOString();

/** une marche de la montre, de 18 h 02 à 18 h 40 par défaut */
const marche = (x: Partial<EntrainementLu> = {}): EntrainementLu => ({
  id: 'hk-marche',
  famille: 'marche',
  debutMs: H(18, 2),
  finMs: H(18, 40),
  debutIso: iso(H(18, 2)),
  dureeSec: 38 * 60,
  distanceKm: 3.2,
  fcMoy: 104,
  fcMax: 128,
  kcal: 160,
  kcalSource: 'appareil',
  appareil: 'Apple Watch',
  ...x,
});

const seance = (x: Partial<SeanceYoroi> = {}): SeanceYoroi => ({
  id: 7,
  sport: 'marche',
  date: '2026-12-11',
  start_time: '18:00',
  duration_minutes: 41,
  healthkit_uuid: null,
  ...x,
});

describe('familles', () => {
  it('reconnaît les sports YOROI de cardio', () => {
    expect(familleDuSport('marche')).toBe('marche');
    expect(familleDuSport('randonnee')).toBe('marche');
    expect(familleDuSport('running')).toBe('course');
    expect(familleDuSport('trail')).toBe('course');
    expect(familleDuSport('velo_route')).toBe('velo');
    expect(familleDuSport('velo_elliptique_ext')).toBe('elliptique');
    expect(familleDuSport('natation')).toBe('natation');
    expect(familleDuSport('musculation')).toBeNull();
    expect(familleDuSport('jjb')).toBeNull();
  });

  it('lit les activités d’Apple, en numéro ou en nom', () => {
    expect(familleApple(52)).toBe('marche');
    expect(familleApple('52')).toBe('marche');
    expect(familleApple('HKWorkoutActivityTypeHiking')).toBe('marche');
    expect(familleApple(37)).toBe('course');
    expect(familleApple('cycling')).toBe('velo');
    expect(familleApple(46)).toBe('natation');
    expect(familleApple(50)).toBeNull();
  });

  it('lit un exercice cardio par son type, sinon par son nom', () => {
    expect(familleExercice({ name: 'Tapis', cardio: { type: 'marche_inclinee' } })).toBe('marche');
    expect(familleExercice({ name: 'Marche inclinée' })).toBe('marche');
    expect(familleExercice({ name: 'Vélo de Biking / Spinning' })).toBe('velo');
    expect(familleExercice({ name: 'Cardio', cardio: { type: 'autre' } })).toBe('tout');
    expect(familleExercice({ name: 'Développé couché' })).toBeNull();
    expect(familleExercice({ name: 'Rowing barre' })).toBeNull();
    expect(familleExercice({ name: 'Tapis de course' })).toBe('course');
  });
});

describe('lecture de Santé', () => {
  it('garde la FC max et la famille, écarte un entraînement trop court', () => {
    const w = lireEntrainementSante({
      hkUUID: 'abc',
      activityType: '52',
      startDate: iso(H(18, 2)),
      endDate: iso(H(18, 40)),
      distance: 3.21,
      averageHeartRate: 104,
      maxHeartRate: 128,
      calories_source: 'appareil',
      calories_appareil: 'Apple Watch',
      calories_mesurees: 160,
    });
    expect(w).toMatchObject({ id: 'abc', famille: 'marche', fcMoy: 104, fcMax: 128, distanceKm: 3.21, kcal: 160, kcalSource: 'appareil' });
    expect(lireEntrainementSante({ id: 'x', activityType: 52, startDate: iso(H(18)), endDate: iso(H(18) + 30_000) })).toBeNull();
  });

  it('n’invente jamais des kcal tapées à la main dans Santé', () => {
    const w = lireEntrainementSante({ id: 'x', activityType: 52, startDate: iso(H(18)), endDate: iso(H(18, 30)), calories_source: 'saisie', calories_mesurees: 300 });
    expect(w?.kcal).toBeUndefined();
  });
});

describe('fenêtre et chevauchement', () => {
  it('calcule la fenêtre en heure locale', () => {
    expect(fenetreSeance(seance())).toEqual({ debutMs: H(18), finMs: H(18, 41) });
    expect(fenetreSeance(seance({ start_time: null }))).toBeNull();
  });

  it('accepte des départs à quelques minutes près, ou une bonne moitié en commun', () => {
    const f = { debutMs: H(18), finMs: H(18, 41) };
    expect(memeEffort(f, { debutMs: H(18, 8), finMs: H(18, 40) })).toBe(true);
    // la montre lancée 20 minutes avant : encore assez de temps en commun
    expect(memeEffort(f, { debutMs: H(17, 40), finMs: H(18, 40) })).toBe(true);
    // une marche le matin : rien à voir
    expect(memeEffort(f, { debutMs: H(9), finMs: H(9, 40) })).toBe(false);
    // une marche juste après la séance
    expect(memeEffort(f, { debutMs: H(18, 55), finMs: H(19, 30) })).toBe(false);
  });
});

describe('rattachement à une séance de cardio', () => {
  it('la marche YOROI reçoit les données de la montre', () => {
    const r = rattachementPour(marche(), [seance({ distance: null })]);
    expect(r).toEqual({
      type: 'seance',
      id: 7,
      patch: expect.objectContaining({ healthkit_uuid: 'hk-marche', duration_minutes: 38, distance: 3.2, heart_rate: 104, max_heart_rate: 128, calories: 160, calories_source: 'appareil', calories_appareil: 'Apple Watch' }),
    });
  });

  it('ne rattache pas un autre type d’effort', () => {
    expect(rattachementPour(marche({ famille: 'course' }), [seance()])).toBeNull();
    expect(rattachementPour(marche({ famille: null }), [seance()])).toBeNull();
  });

  it('ne touche pas une séance déjà reliée à Santé', () => {
    expect(rattachementPour(marche(), [seance({ healthkit_uuid: 'autre' })])).toBeNull();
  });

  it('choisit la séance dont le départ est le plus proche', () => {
    const r = rattachementPour(marche(), [seance({ id: 1, start_time: '17:45', duration_minutes: 60 }), seance({ id: 2, start_time: '18:01' })]);
    expect(r?.id).toBe(2);
  });

  it('garde ta distance et ton cardio si la montre n’en a pas', () => {
    const p = champsSeance(seance({ distance: 2.5, heart_rate: 99 }), marche({ distanceKm: undefined, fcMoy: undefined, fcMax: undefined, kcal: undefined, kcalSource: undefined }));
    expect(p).toMatchObject({ distance: 2.5, heart_rate: 99, max_heart_rate: null, calories: null, duration_minutes: 38 });
    expect(p.calories_source).toBeUndefined();
  });
});

describe('rattachement à un exercice de musculation', () => {
  const muscu = (exercises: unknown[], x: Partial<SeanceYoroi> = {}) =>
    seance({ id: 9, sport: 'musculation', start_time: '17:30', duration_minutes: 80, exercises: JSON.stringify(exercises), ...x });

  it('remplit l’exercice de marche, sans créer de séance à part', () => {
    const r = rattachementPour(marche(), [muscu([{ name: 'Développé couché' }, { name: 'Marche inclinée', cardio: { type: 'marche_inclinee' } }])]);
    expect(r?.type).toBe('exercice');
    if (r?.type !== 'exercice') return;
    expect(r.id).toBe(9);
    expect(r.exercises[0]).toEqual({ name: 'Développé couché' });
    expect(r.exercises[1]).toEqual({
      name: 'Marche inclinée',
      duration: 38,
      distance: 3.2,
      cardio: { type: 'marche_inclinee', fcMoy: 104, montre: { id: 'hk-marche', appareil: 'Apple Watch', kcal: 160, kcalSource: 'appareil' } },
    });
    expect(r.calories).toMatchObject({ calories: 160, calories_source: 'appareil' });
  });

  it('ne double pas les kcal d’une séance qui en a déjà', () => {
    const r = rattachementPour(marche(), [muscu([{ name: 'Marche inclinée', cardio: { type: 'marche_inclinee' } }], { calories: 400 })]);
    expect(r?.type === 'exercice' && r.calories).toBeFalsy();
  });

  it('reconnaît un exercice déjà repris de la montre pendant la séance', () => {
    expect(rattachementPour(marche(), [muscu([{ name: 'Marche inclinée', cardio: { type: 'marche_inclinee', montre: { id: 'hk-marche', appareil: null } } }])])).toEqual({ type: 'deja', id: 9 });
    expect(exercicesAvecMontre([{ name: 'Marche', cardio: { type: 'marche_inclinee', montre: { appareil: null } } }], marche())).toBe('deja');
  });

  it('ne rattache pas une marche hors de la séance, ni sans exercice qui va avec', () => {
    expect(rattachementPour(marche({ debutMs: H(20), finMs: H(20, 30) }), [muscu([{ name: 'Marche inclinée' }])])).toBeNull();
    expect(rattachementPour(marche(), [muscu([{ name: 'Vélo', cardio: { type: 'velo' } }])])).toBeNull();
  });

  it('préfère une séance de marche à un exercice', () => {
    const r = rattachementPour(marche(), [muscu([{ name: 'Marche inclinée' }]), seance({ id: 3 })]);
    expect(r).toMatchObject({ type: 'seance', id: 3 });
  });
});

describe('après la séance', () => {
  it('trouve l’entraînement de la montre, et ignore ceux déjà pris', () => {
    const liste = [marche({ id: 'a', debutMs: H(9), finMs: H(9, 30) }), marche({ id: 'b' })];
    expect(rattachementApresSeance(seance(), liste, new Set())?.w.id).toBe('b');
    expect(rattachementApresSeance(seance(), liste, new Set(['b']))).toBeNull();
    expect(rattachementApresSeance(seance({ healthkit_uuid: 'deja' }), liste, new Set())).toBeNull();
  });
});

describe('copie importée', () => {
  it('peut partir seulement si rien n’y a été ajouté', () => {
    expect(copieImporteeSansAjout({ healthkit_uuid: 'x', source: 'apple_watch', notes: 'Marche (38 min)' })).toBe(true);
    expect(copieImporteeSansAjout({ healthkit_uuid: 'x', source: 'apple_watch', session_rating: 4 })).toBe(false);
    expect(copieImporteeSansAjout({ healthkit_uuid: 'x', source: 'manual' })).toBe(false);
    expect(copieImporteeSansAjout({ healthkit_uuid: null, source: 'apple_watch' })).toBe(false);
  });
});
