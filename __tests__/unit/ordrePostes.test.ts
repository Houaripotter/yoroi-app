import { estCardio, ordonnerParPoste, posteDe, regrouperParPoste } from '@/lib/v2/programmes/ordrePostes';
import { appliquerOrdreGarde } from '@/lib/v2/programmes/ordreGarde';
import { PROGRAMMES } from '@/lib/v2/programmes/catalogue';

type E = { nom: string; muscle?: string; enchaine?: boolean; minutes?: number; fin?: true };
const e = (nom: string, plus: Partial<E> = {}): E => ({ nom, ...plus });
const noms = (l: readonly E[]) => l.map((x) => x.nom);

describe('postes des exercices', () => {
  it('reconnaît les postes partagés', () => {
    expect(posteDe('Développé Couché (Haltères)')).toBe('banc');
    expect(posteDe('Développé Haltères Assis')).toBe('banc');
    expect(posteDe('Extension Haltère Nuque (2 mains)')).toBe('banc');
    expect(posteDe('Rowing Haltère (One Arm)')).toBe('banc');
    expect(posteDe('Squat Bulgare')).toBe('banc');
    expect(posteDe('Développé Couché (Barre)')).toBe('rack');
    expect(posteDe('Développé Incliné (Barre)')).toBe('rack');
    expect(posteDe('Tirage Menton (Upright Row)')).toBe('rack');
    expect(posteDe('Squat Barre Libre')).toBe('rack');
    expect(posteDe('Deadlift Roumain')).toBe('rack');
    expect(posteDe('Extension Triceps Poulie (Corde)')).toBe('poulie');
    expect(posteDe('Crunch Poulie Haute')).toBe('poulie');
    expect(posteDe('Écartés à la Poulie Haute')).toBe('poulie');
    expect(posteDe('Tirage Poitrine (Lat Pulldown)')).toBe('poulie');
    expect(posteDe('Tirage Menton (Smith)')).toBe('guide');
    expect(posteDe('Presse à Cuisses')).toBe('machine');
    expect(posteDe('Leg Curl Couché')).toBe('machine');
    expect(posteDe('Tractions (Pronation)')).toBe('barre-fixe');
    expect(posteDe('Relevé de jambes Suspendu')).toBe('barre-fixe');
    expect(posteDe('Gainage Planche')).toBe('sol');
    expect(posteDe('Pompes (Poids du corps)')).toBe('sol');
  });
  it('laisse sans poste ce qui se fait n’importe où', () => {
    expect(posteDe('Élévations Latérales (Haltères)')).toBeNull();
    expect(posteDe('Curl Marteau (Hammer)')).toBeNull();
    expect(posteDe('Romanian Deadlift (Haltères)')).toBeNull();
    expect(posteDe('Kettlebell Swings')).toBeNull();
    expect(posteDe('Étirement Adducteurs Jambes Écartées')).toBeNull();
  });
  it('reconnaît le cardio', () => {
    expect(estCardio(e('Marche inclinée'))).toBe(true);
    expect(estCardio(e('Exercice', { minutes: 20 }))).toBe(true);
    expect(estCardio(e('Développé Couché (Haltères)'))).toBe(false);
    expect(estCardio(e('Burpees'))).toBe(false);
  });
});

describe('ordonnerParPoste (14 décembre 2026)', () => {
  const pushB = [
    e('Développé Couché (Haltères)', { muscle: 'PECTORAUX' }),
    e('Développé Incliné (Barre)', { muscle: 'PECTORAUX' }),
    e('Développé Haltères Assis', { muscle: 'ÉPAULES' }),
    e('Tirage Menton (Upright Row)', { muscle: 'ÉPAULES' }),
    e('Extension Triceps Poulie (Corde)', { muscle: 'TRICEPS' }),
    e('Extension Haltère Nuque', { muscle: 'TRICEPS' }),
    e('Crunch Poulie Haute', { muscle: 'ABDOS' }),
    e('Marche inclinée', { muscle: 'CARDIO', minutes: 30 }),
  ];

  it('Push B : gros mouvement, banc, barre, poulies, cardio', () => {
    expect(noms(ordonnerParPoste(pushB))).toEqual([
      'Développé Couché (Haltères)',
      'Développé Haltères Assis',
      'Extension Haltère Nuque',
      'Développé Incliné (Barre)',
      'Tirage Menton (Upright Row)',
      'Extension Triceps Poulie (Corde)',
      'Crunch Poulie Haute',
      'Marche inclinée',
    ]);
  });

  it('ne perd rien, ne duplique rien, ne modifie pas la liste reçue', () => {
    const avant = noms(pushB);
    const r = ordonnerParPoste(pushB);
    expect(r).toHaveLength(pushB.length);
    expect(new Set(r).size).toBe(pushB.length);
    expect(noms(pushB)).toEqual(avant);
    r.forEach((x) => expect(pushB).toContain(x));
  });

  it('le premier exercice ne bouge jamais', () => {
    const l = [e('Curl Marteau (Hammer)'), e('Développé Couché (Haltères)'), e('Tirage Poitrine (Lat Pulldown)'), e('Écartés Couché (Haltères)')];
    expect(ordonnerParPoste(l)[0].nom).toBe('Curl Marteau (Hammer)');
  });

  it('programme sans matériel connu : l’ordre reste le même', () => {
    const l = [e('Goblet Squat'), e('Fentes Marchées'), e('Élévations Latérales (Haltères)'), e('Curl Marteau (Hammer)'), e('Kettlebell Swings')];
    expect(noms(ordonnerParPoste(l))).toEqual(noms(l));
  });

  it('une superset ne se coupe jamais et bouge en bloc', () => {
    const l = [
      e('Développé Couché (Haltères)'),
      e('Tirage Poitrine (Lat Pulldown)'),
      e('Élévations Latérales (Haltères)', { enchaine: true }),
      e('Curl Marteau (Hammer)'),
      e('Écartés Couché (Haltères)'),
    ];
    const r = ordonnerParPoste(l);
    const i = r.findIndex((x) => x.nom === 'Élévations Latérales (Haltères)');
    expect(r[i + 1].nom).toBe('Curl Marteau (Hammer)');
    expect(r[i].enchaine).toBe(true);
    expect(noms(r)).toEqual(['Développé Couché (Haltères)', 'Écartés Couché (Haltères)', 'Tirage Poitrine (Lat Pulldown)', 'Élévations Latérales (Haltères)', 'Curl Marteau (Hammer)']);
  });

  it('un circuit entièrement lié reste tel quel', () => {
    const l = [e('Wall Balls', { enchaine: true }), e('Burpees', { enchaine: true }), e('Kettlebell Swings', { enchaine: true }), e('Tirage Poitrine (Lat Pulldown)')];
    expect(noms(ordonnerParPoste(l))).toEqual(noms(l));
  });

  it('les explosifs qui ouvrent la séance restent en tête', () => {
    const l = [e('Medicine Ball Rotational Throw', { muscle: 'EXPLOSIVITÉ' }), e('Medicine Ball Chest Pass', { muscle: 'EXPLOSIVITÉ' }), e('Front Squat'), e('Développé Couché (Haltères)'), e('Face Pull'), e('Rowing Haltère (One Arm)')];
    expect(noms(ordonnerParPoste(l)).slice(0, 3)).toEqual(['Medicine Ball Rotational Throw', 'Medicine Ball Chest Pass', 'Front Squat']);
  });

  it('les abdos restent en fin de séance, puis la fin de séance, puis le cardio', () => {
    const l = [
      e('Pompes (Poids du corps)'),
      e('Dead Bug', { muscle: 'ABDOS' }),
      e('Squat Bulgare'),
      e('Tapis de course', { minutes: 15 }),
      e('Gainage Planche', { muscle: 'ABDOS', fin: true }),
      e('Hip Thrust (Poids Corps)'),
    ];
    expect(noms(ordonnerParPoste(l))).toEqual(['Pompes (Poids du corps)', 'Squat Bulgare', 'Hip Thrust (Poids Corps)', 'Dead Bug', 'Gainage Planche', 'Tapis de course']);
  });

  it('dans un poste, le gros mouvement passe avant l’isolation', () => {
    const l = [e('Squat Barre Libre'), e('Leg Extension'), e('Presse à Cuisses'), e('Leg Curl Assis')];
    expect(noms(ordonnerParPoste(l))).toEqual(['Squat Barre Libre', 'Presse à Cuisses', 'Leg Extension', 'Leg Curl Assis']);
  });

  it('regrouperParPoste est le même calcul (ancien nom, utilisé par la séance)', () => {
    expect(noms(regrouperParPoste(pushB))).toEqual(noms(ordonnerParPoste(pushB)));
  });

  it('l’ordre gardé par l’utilisateur passe après et a le dernier mot', () => {
    const garde = noms(pushB).slice().reverse().filter((n) => n !== 'Développé Couché (Haltères)');
    const r = appliquerOrdreGarde(ordonnerParPoste(pushB), ['Développé Couché (Haltères)', ...garde]);
    expect(noms(r)).toEqual(['Développé Couché (Haltères)', ...garde]);
  });

  it('chaque séance du catalogue garde tous ses exercices et son premier', () => {
    PROGRAMMES.forEach((p) => p.jours.forEach((j) => {
      if (!j.exos.length) return;
      const r = ordonnerParPoste(j.exos);
      expect(r).toHaveLength(j.exos.length);
      expect(r[0]).toBe(j.exos[0]);
      expect(new Set(r).size).toBe(j.exos.length);
      // une superset reste collée : chaque exercice lié est suivi du même exercice qu'avant
      j.exos.forEach((x, i) => { if (x.enchaine && i + 1 < j.exos.length) expect(r[r.indexOf(x) + 1]).toBe(j.exos[i + 1]); });
    }));
  });
});
