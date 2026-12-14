import { estCardio, niveau, ordonnerParPoste, posteDe, regrouperParPoste } from '@/lib/v2/programmes/ordrePostes';
import { ordreDeLaSeance } from '@/lib/v2/programmes/ordreSeance';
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
  it('sépare gros mouvements, isolations et abdos', () => {
    expect(niveau('Développé Couché (Barre)')).toBe(0);
    expect(niveau('Tirage Poitrine (Lat Pulldown)')).toBe(0);
    expect(niveau('Rowing Haltère (One Arm)')).toBe(0);
    expect(niveau('Medicine Ball Rotational Throw', 'EXPLOSIVITÉ')).toBe(0);
    expect(niveau('Écartés Couché (Haltères)')).toBe(1);
    expect(niveau('Curl Incliné (Haltères)')).toBe(1);
    expect(niveau('Barre au front (Skullcrusher)')).toBe(1);
    expect(niveau('Élévations Latérales (Haltères)')).toBe(1);
    expect(niveau('Crunch Poulie Haute', 'ABDOS')).toBe(2);
    expect(niveau('Gainage Planche')).toBe(2);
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

  it('Push B de Houari : les gros mouvements (banc puis barre), puis les isolations (banc puis poulies), puis le cardio', () => {
    expect(noms(ordonnerParPoste(pushB))).toEqual([
      'Développé Couché (Haltères)',
      'Développé Haltères Assis',
      'Développé Incliné (Barre)',
      'Tirage Menton (Upright Row)',
      'Extension Haltère Nuque',
      'Extension Triceps Poulie (Corde)',
      'Crunch Poulie Haute',
      'Marche inclinée',
    ]);
  });

  const jourDu = (programme: string, jour: string) => {
    const j = PROGRAMMES.find((p) => p.id === programme)?.jours.find((x) => x.id === jour);
    if (!j) throw new Error(`${programme} ${jour} introuvable`);
    return j.exos;
  };

  it('Pecs priorité, Upper A : les écartés couché passent après le développé couché à la barre et les tractions', () => {
    expect(noms(ordonnerParPoste(jourDu('pecs-priorite-4j', 'haut-a')))).toEqual([
      'Développé Incliné (Haltères)',
      'Rowing Haltère (One Arm)',
      'Développé Couché (Barre)',
      'Tractions (Pronation)',
      'Écartés Couché (Haltères)',
      'Overhead Extension Poulie',
    ]);
  });

  it('Upper Lower, Upper A : le curl et la barre au front après le tirage poitrine, on reste aux poulies pour les écartés', () => {
    expect(noms(ordonnerParPoste(jourDu('haut-bas-4j', 'haut-a')))).toEqual([
      'Développé Couché (Barre)',
      'Rowing Barre (Bent Over)',
      'Développé Haltères Assis',
      'Tirage Poitrine (Lat Pulldown)',
      'Écartés à la Poulie Haute',
      'Élévations Latérales (Haltères)',
      'Curl Barre EZ',
      'Barre au front (Skullcrusher)',
    ]);
  });

  it('le dernier poste des gros mouvements est le premier des isolations quand c’est possible', () => {
    const l = [e('Squat Barre Libre'), e('Leg Extension'), e('Tirage Poitrine (Lat Pulldown)'), e('Presse à Cuisses'), e('Pushdown Poulie'), e('Leg Curl Assis')];
    // la presse (machine) passe en dernier des gros mouvements : les isolations commencent aux machines
    expect(noms(ordonnerParPoste(l))).toEqual(['Squat Barre Libre', 'Tirage Poitrine (Lat Pulldown)', 'Presse à Cuisses', 'Leg Extension', 'Leg Curl Assis', 'Pushdown Poulie']);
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

  it('programme sans matériel connu : seul le gros mouvement remonte avant les isolations', () => {
    const l = [e('Goblet Squat'), e('Fentes Marchées'), e('Élévations Latérales (Haltères)'), e('Curl Marteau (Hammer)'), e('Kettlebell Swings')];
    expect(noms(ordonnerParPoste(l))).toEqual(['Goblet Squat', 'Fentes Marchées', 'Kettlebell Swings', 'Élévations Latérales (Haltères)', 'Curl Marteau (Hammer)']);
    const deja = [e('Goblet Squat'), e('Fentes Marchées'), e('Kettlebell Swings'), e('Élévations Latérales (Haltères)'), e('Curl Marteau (Hammer)')];
    expect(noms(ordonnerParPoste(deja))).toEqual(noms(deja));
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
    // la superset d'isolation passe après le gros mouvement (tirage), sans être coupée
    expect(noms(r)).toEqual(['Développé Couché (Haltères)', 'Tirage Poitrine (Lat Pulldown)', 'Élévations Latérales (Haltères)', 'Curl Marteau (Hammer)', 'Écartés Couché (Haltères)']);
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

  it('l’ordre réel de la séance (ordreSeance.ts) : postes, puis l’ordre gardé qui a le dernier mot', () => {
    const exos = jourDu('haut-bas-4j', 'haut-a');
    expect(noms(ordreDeLaSeance(exos))).toEqual(noms(ordonnerParPoste(exos)));
    const garde = noms(exos).slice().reverse();
    const r = ordreDeLaSeance(exos, { ordres: { 'haut-bas-4j|haut-a': garde }, programme: 'haut-bas-4j', jour: 'haut-a' });
    expect(noms(r)).toEqual(garde);
    // un ordre gardé pour un autre jour ne change rien
    expect(noms(ordreDeLaSeance(exos, { ordres: { 'haut-bas-4j|bas-a': garde }, programme: 'haut-bas-4j', jour: 'haut-a' }))).toEqual(noms(ordonnerParPoste(exos)));
  });

  it('dans tout le catalogue, aucune isolation avant un gros mouvement (hors supersets)', () => {
    PROGRAMMES.forEach((p) => p.jours.forEach((j) => {
      const r = ordonnerParPoste(j.exos);
      let isolation = '';
      r.forEach((x, i) => {
        if (i === 0 || x.enchaine || r[i - 1].enchaine || (x as { fin?: boolean }).fin || estCardio(x)) return;
        const n = niveau(x.nom, x.muscle);
        if (n === 1) isolation = isolation || x.nom;
        if (n === 0 && isolation) throw new Error(`${p.id} ${j.id} : ${isolation} avant ${x.nom}`);
      });
    }));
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
