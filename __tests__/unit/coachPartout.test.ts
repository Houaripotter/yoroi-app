/**
 * Le coach branché partout (lib/v2/coach/coachPartout.ts) : ligne de séance, carte de l'accueil, fin de séance,
 * bilan de la section Force. Règles sur des séances fabriquées, puis sur un vrai export Hevy d'un tiers
 * (__tests__/fixtures/hevy_collegue_fr.csv, données privées : lues ici seulement, jamais copiées ailleurs).
 */
import fs from 'fs';
import path from 'path';
import type { Training } from '@/lib/database';
import type { MusclesDe, SeanceLue } from '@/lib/v2/coach/analyseHistorique';
import {
  bilanFinSeance,
  bilanForce,
  chargeSuivanteMateriel,
  conseilExo,
  conseilProchaineSeance,
  enBaisseDeuxSeances,
  nomMuscle,
  objectifCoach,
  phraseCoachAccueil,
  phraseConseilExo,
  phraseLigneFin,
  phraseRapport,
  seriesSemaineEnCours,
  texteCharge,
  verdictVolume,
  SOURCES_VOLUME,
} from '@/lib/v2/coach/coachPartout';
import { segmentsColores, sansMarquage } from '@/lib/v2/texte/segmentsColores';
import { sourceParId } from '@/lib/v2/programmes/sources';
import type { ExoProgramme } from '@/lib/v2/programmes/types';

const S = (kg: number, ...reps: number[]) => reps.map((r) => ({ weight: kg, reps: r }));
const TIRET = /[-–—]/;

const seance = (date: string, exos: { name: string; series: [number, number][] }[], id?: number): SeanceLue => ({
  id,
  date,
  exercises: exos.map((e) => ({ name: e.name, sets: e.series.length, reps: e.series[0]?.[1] ?? 0, weight: e.series[0]?.[0] ?? 0, setsData: e.series.map(([weight, reps]) => ({ weight, reps, type: 'normal' as const })) })) as Training['exercises'],
});

describe('texte à segments colorés', () => {
  it('découpe les **mots** marqués', () => {
    expect(segmentsColores('La dernière fois **20 kg × 10**. Tente **22,5 kg**.')).toEqual([
      { t: 'La dernière fois ', fort: false },
      { t: '20 kg × 10', fort: true },
      { t: '. Tente ', fort: false },
      { t: '22,5 kg', fort: true },
      { t: '.', fort: false },
    ]);
  });
  it('un marquage non fermé reste du texte, rien ne disparaît', () => {
    expect(sansMarquage('3 ** 4')).toBe('3 ** 4');
    expect(sansMarquage('**a** b')).toBe('a b');
    expect(segmentsColores('')).toEqual([]);
  });
});

describe('objectif et charges', () => {
  it('objectif du profil et du programme', () => {
    expect(objectifCoach({ objectifs: ['perte'] })).toBe('perte');
    expect(objectifCoach({ objectifs: ['perte', 'muscle'] })).toBe('recompo');
    expect(objectifCoach({ objectifs: ['muscle'] })).toBe('masse');
    expect(objectifCoach({ objectifs: [], programme: 'force' })).toBe('force');
    expect(objectifCoach({})).toBe('masse');
  });
  it('kilos et livres', () => {
    expect(texteCharge(22.5, 'kg')).toBe('22,5 kg');
    expect(texteCharge(45.359237, 'lb')).toBe('100 lb');
  });
  it('le pas suit le matériel, la pile et les livres', () => {
    expect(chargeSuivanteMateriel(20, 'Squat Avant', 'kg')).toBe(22.5); // barre : 2,5 kg
    expect(chargeSuivanteMateriel(16, 'Développé Épaules Haltères', 'kg')).toBe(18); // haltères : 2 kg
    expect(chargeSuivanteMateriel(50, 'Tirage Poitrine (Poulie)', 'kg')).toBe(55); // poulie : 5 kg
    expect(chargeSuivanteMateriel(20.3, 'Extension Triceps Corde', 'kg', 2.25)).toBe(22.5); // pile en livres
    const lb = chargeSuivanteMateriel(100 * 0.45359237, 'Squat', 'lb') / 0.45359237;
    expect(Math.round(lb)).toBe(105); // en livres : au pas de 5 lb
  });
});

describe('1. pendant la séance', () => {
  const f = { min: 8, max: 12 };
  it('historique trop court : rien', () => {
    expect(conseilExo({ nom: 'Squat Avant', dernieres: [S(20, 12, 12, 12)], unite: 'kg', fourchette: f })).toBeNull();
    // 6 décembre 2026 : sans aucune séance, le coach donne maintenant la fourchette de départ (voir plus bas)
    expect(conseilExo({ nom: 'Squat Avant', dernieres: [], unite: 'kg', fourchette: f })?.type).toBe('depart');
  });
  it('haut de la fourchette sur toutes les séries : la charge monte au pas du matériel', () => {
    const c = conseilExo({ nom: 'Squat Avant', dernieres: [S(40, 12, 12, 12), S(40, 11, 10, 10)], unite: 'kg', fourchette: f })!;
    expect(c.type).toBe('monte');
    expect(c.charge).toBe(42.5);
    expect(c.sources).toEqual(['plotkin2022']);
    expect(phraseConseilExo(c, 'kg')).toBe('La dernière fois **40 kg × 12**. Aujourd’hui, tente **42,5 kg**.');
  });
  it('20 kg à la barre : 2,5 kg font plus de 10 %, la fourchette s’allonge d’abord (comme les programmes)', () => {
    const c = conseilExo({ nom: 'Squat Avant', dernieres: [S(20, 12, 12, 12), S(20, 11, 10, 10)], unite: 'kg', fourchette: f })!;
    expect(c.type).toBe('reps');
    expect(c.reps).toBe(13);
  });
  it('sinon une répétition de plus, à la même charge', () => {
    const c = conseilExo({ nom: 'Squat Avant', dernieres: [S(20, 11, 10, 10), S(20, 10, 10, 9)], unite: 'kg', fourchette: f })!;
    expect(c.type).toBe('reps');
    expect(c.reps).toBe(12);
    expect(phraseConseilExo(c, 'kg')).toBe('La dernière fois **20 kg × 11**. Reste à **20 kg**, vise **12** répétitions.');
  });
  it('pas trop gros pour la charge (haltères de 10 kg) : la fourchette s’allonge de 2 répétitions avant de monter', () => {
    const c = conseilExo({ nom: 'Élévation Latérale Haltères', dernieres: [S(10, 12, 12, 12), S(10, 12, 11, 10)], unite: 'kg', fourchette: f })!;
    expect(c.type).toBe('reps');
    expect(c.reps).toBe(13);
  });
  it('en baisse depuis 2 séances : on ne monte pas, on le dit avec douceur', () => {
    const d = [S(20, 9, 8), S(20, 10, 9), S(20, 12, 12, 12)];
    expect(enBaisseDeuxSeances(d)).toBe(true);
    const c = conseilExo({ nom: 'Squat Avant', dernieres: d, unite: 'kg', fourchette: f })!;
    expect(c.type).toBe('doucement');
    expect(c.charge).toBe(20);
    expect(c.sources).toEqual([]);
    expect(phraseConseilExo(c, 'kg')).toContain('sans forcer');
  });
  it('une seule séance plus basse n’est pas une baisse', () => expect(enBaisseDeuxSeances([S(20, 9), S(20, 12), S(20, 11)])).toBe(false));
  it('en perte de poids : on ne monte qu’après deux séances au haut', () => {
    const une = conseilExo({ nom: 'Squat Avant', dernieres: [S(40, 12, 12), S(40, 11, 10)], unite: 'kg', fourchette: f, objectif: 'perte' })!;
    expect(une.type).toBe('reps');
    const deux = conseilExo({ nom: 'Squat Avant', dernieres: [S(40, 12, 12), S(40, 12, 12)], unite: 'kg', fourchette: f, objectif: 'perte' })!;
    expect(deux.type).toBe('monte');
  });
  it('au poids du corps : une répétition de plus', () => {
    const c = conseilExo({ nom: 'Tractions', dernieres: [S(0, 12, 12, 11), S(0, 12, 11)], unite: 'kg', fourchette: f })!;
    expect(c.type).toBe('pdc');
    expect(phraseConseilExo(c, 'kg')).toBe('La dernière fois **12** répétitions. Aujourd’hui, vise **13**.');
  });
  it('en livres', () => {
    const c = conseilExo({ nom: 'Squat', dernieres: [S(100 * 0.45359237, 12, 12, 12), S(100 * 0.45359237, 10, 10)], unite: 'lb', fourchette: f })!;
    expect(phraseConseilExo(c, 'lb')).toBe('La dernière fois **100 lb × 12**. Aujourd’hui, tente **105 lb**.');
  });
  it('programme : la même décision que les séries préremplies', () => {
    const c = conseilExo({ nom: 'Squat', dernieres: [S(60, 10, 10, 10), S(60, 10, 10, 10)], unite: 'kg', programme: { raison: 'monte', nouvelleCharge: 62.5, repsMax: 10 } })!;
    expect(c.type).toBe('monte');
    expect(c.charge).toBe(62.5);
    const a = conseilExo({ nom: 'Squat', dernieres: [S(60, 5, 5, 6), S(60, 5, 6, 5)], unite: 'kg', programme: { raison: 'baisse', nouvelleCharge: 55, repsMax: 10 } })!;
    expect(a.type).toBe('allege');
    expect(conseilExo({ nom: 'Squat', dernieres: [S(60, 8), S(60, 8)], unite: 'kg', programme: { raison: 'legere', repsMax: 10 } })).toBeNull();
  });
});

describe('2. accueil', () => {
  const exos: ExoProgramme[] = [
    { nom: 'Développé Couché', muscle: 'PECTORAUX', series: 3, repsMin: 8, repsMax: 10, reposSec: 120 },
    { nom: 'Squat', muscle: 'JAMBES', series: 3, repsMin: 8, repsMax: 10, reposSec: 120 },
  ];
  const t = (date: string, squat: number[], dc: number[]) => ({ date, exercises: [{ name: 'Squat', setsData: squat.map((r) => ({ weight: 60, reps: r })) }, { name: 'Développé Couché', setsData: dc.map((r) => ({ weight: 50, reps: r })) }] });
  it('une montée de charge passe avant une répétition à aller chercher', () => {
    const c = conseilProchaineSeance(exos, [t('2026-12-01', [10, 10, 10], [9, 8, 8]), t('2026-11-28', [10, 10, 10], [8, 8, 8])], { unite: 'kg' })!;
    expect(c.nom).toBe('Squat');
    expect(c.type).toBe('monte');
    expect(phraseCoachAccueil(c, 'Squat', 'kg')).toBe('Coach : **Squat**, tente **62,5 kg**.');
  });
  it('sans historique : rien', () => expect(conseilProchaineSeance(exos, [], { unite: 'kg' })).toBeNull());
});

describe('3. fin de séance', () => {
  const avant = [
    seance('2026-11-20', [{ name: 'Curl Haltères', series: [[16, 8], [16, 8]] }], 0),
    seance('2026-11-25', [{ name: 'Squat', series: [[60, 8], [60, 8]] }, { name: 'Curl Haltères', series: [[14, 10], [14, 10]] }], 1),
    seance('2026-11-28', [{ name: 'Squat', series: [[60, 9], [60, 8]] }, { name: 'Curl Haltères', series: [[14, 10], [14, 10]] }], 2),
  ];
  it('record, répétitions en plus et la prochaine fois, 3 lignes au plus', () => {
    const auj = seance('2026-12-01', [{ name: 'Squat', series: [[62.5, 8], [62.5, 8]] }, { name: 'Curl Haltères', series: [[14, 14], [14, 14], [14, 14]] }], 3);
    const l = bilanFinSeance(auj, [...avant, auj], { unite: 'kg', fourchette: () => ({ min: 8, max: 12 }) });
    expect(l.length).toBeLessThanOrEqual(3);
    expect(l[0]).toEqual({ type: 'record', nom: 'Squat', kg: 62.5, reps: 8 });
    expect(l[1]).toEqual({ type: 'reps_en_plus', nom: 'Curl Haltères', kg: 14, plus: 22 });
    const textes = l.map((x) => phraseLigneFin(x, (n) => n, 'kg'));
    expect(textes[0]).toBe('Record sur **Squat** : **62,5 kg × 8**.');
    expect(textes[2]).toBe('La prochaine fois, **Curl Haltères** : tente **16 kg**.');
    for (const x of textes) expect(x).not.toMatch(TIRET);
  });
  it('exercice du programme : la prochaine fois suit la règle du programme (deux séances au haut)', () => {
    const auj = seance('2026-12-01', [{ name: 'Curl Haltères', series: [[14, 14], [14, 14], [14, 14]] }], 3);
    const exo: ExoProgramme = { nom: 'Curl Haltères', muscle: 'BICEPS', series: 3, repsMin: 10, repsMax: 12, reposSec: 60 };
    const l = bilanFinSeance(auj, [...avant, auj], { unite: 'kg', fourchette: () => ({ min: 8, max: 12 }), exoProgramme: (n) => (n === 'Curl Haltères' ? exo : null) });
    expect(l.some((x) => x.type === 'prochaine')).toBe(false);
  });
  it('première séance sur un exercice : rien à comparer', () => {
    const auj = seance('2026-12-01', [{ name: 'Rowing', series: [[40, 10]] }], 3);
    expect(bilanFinSeance(auj, [...avant, auj], { unite: 'kg' })).toEqual([]);
  });
});

describe('4. bilan de la section Force', () => {
  it('verdict du volume : 10 à 20 séries', () => {
    expect(verdictVolume(5.6)).toBe('bas');
    expect(verdictVolume(14)).toBe('cible');
    expect(verdictVolume(22)).toBe('haut');
  });
  it('rapports dits comme des constats', () => {
    expect(phraseRapport('pousser', 1.2)).toBe('Pousser et tirer : **1,2** pour 1. **Équilibré**.');
    expect(phraseRapport('quadri', 2.7)).toContain('ischios travaillent **bien moins**');
  });
  it('toutes les sources citées existent dans sources.ts', () => {
    for (const id of [...SOURCES_VOLUME, 'plotkin2022', 'helms2014', 'garthe2011']) expect(sourceParId(id)).toBeTruthy();
  });
  it('noms des muscles', () => expect(nomMuscle('ischio_jambiers')).toBe('Ischios'));
});

const MOIS: Record<string, number> = { 'janv.': 1, 'févr.': 2, mars: 3, 'avr.': 4, mai: 5, juin: 6, 'juil.': 7, août: 8, 'sept.': 9, 'oct.': 10, 'nov.': 11, 'déc.': 12 };
function ligneCsv(l: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < l.length; i++) {
    const c = l[i];
    if (q) {
      if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}
function lireHevy(): SeanceLue[] {
  const p = path.resolve(__dirname, '..', 'fixtures', 'hevy_collegue_fr.csv');
  const lignes = fs.readFileSync(p, 'utf8').split(/\r?\n/).filter(Boolean);
  const tete = ligneCsv(lignes[0]);
  const col = (n: string) => tete.indexOf(n);
  const parSeance = new Map<string, { date: string; titre: string; minutes: number; exos: Map<string, { weight: number; reps: number; type: string }[]> }>();
  const date = (s: string) => {
    const [j, m, a] = s.split(',')[0].split(' ');
    return `${a}-${String(MOIS[m]).padStart(2, '0')}-${j.padStart(2, '0')}`;
  };
  const minutes = (s: string) => { const [h, mi] = s.split(', ')[1].split(':').map(Number); return h * 60 + mi; };
  for (const l of lignes.slice(1)) {
    const c = ligneCsv(l);
    const cle = c[col('start_time')] + c[col('title')];
    const s = parSeance.get(cle) ?? { date: date(c[col('start_time')]), titre: c[col('title')], minutes: minutes(c[col('end_time')]) - minutes(c[col('start_time')]), exos: new Map() };
    const exo = c[col('exercise_title')];
    const liste = s.exos.get(exo) ?? [];
    liste.push({ weight: Number(c[col('weight_kg')]) || 0, reps: Number(c[col('reps')]) || 0, type: c[col('set_type')] === 'warmup' ? 'warmup' : 'normal' });
    s.exos.set(exo, liste);
    parSeance.set(cle, s);
  }
  return Array.from(parSeance.values()).map((s) => ({
    date: s.date,
    notes: s.titre,
    duration_minutes: s.minutes,
    exercises: Array.from(s.exos.entries()).map(([name, setsData]) => ({ name, sets: setsData.length, reps: setsData[0].reps, weight: setsData[0].weight, setsData })) as Training['exercises'],
  }));
}

/** Muscles des exercices du collègue (repère d'anatomie, comme lib/v2/programmes/musclesExos.ts) */
const MUSCLES_HEVY: [RegExp, string[], string[]][] = [
  [/^tractions$|tirage poitrine|tirage haut/i, ['dorsaux'], ['biceps']],
  [/rowing/i, ['dorsaux'], ['deltoide_post', 'biceps']],
  [/élévation latérale/i, ['deltoide_ant'], []],
  [/oiseau/i, ['deltoide_post'], ['trapeze']],
  [/extension triceps|dips/i, ['triceps'], []],
  [/curl (marteau|biceps|pupitre)/i, ['biceps'], ['avant_bras']],
  [/leg curl/i, ['ischio_jambiers'], []],
  [/soulevé de terre roumain|romanian/i, ['ischio_jambiers'], ['fessiers', 'lombaires']],
  [/relevé de bassin/i, ['fessiers'], ['ischio_jambiers']],
  [/extension jambes|squat|hack|presse à cuisses|fente|box jump/i, ['quadriceps'], ['fessiers']],
  [/mollets/i, ['mollets'], []],
  [/développé épaules|presse épaules|pompes en pic/i, ['deltoide_ant'], ['triceps']],
  [/développé|chest press|pompes|butterfly/i, ['pectoraux'], ['triceps', 'deltoide_ant']],
  [/shrug/i, ['trapeze'], []],
  [/crunch/i, ['abdominaux'], []],
  [/extension dos/i, ['lombaires'], ['fessiers', 'ischio_jambiers']],
];
const musclesHevy: MusclesDe = (nom) => {
  const m = MUSCLES_HEVY.find(([re]) => re.test(nom));
  return m ? { principaux: m[1], secondaires: m[2] } : null;
};


const fixture = path.resolve(__dirname, '..', 'fixtures', 'hevy_collegue_fr.csv');
(fs.existsSync(fixture) ? describe : describe.skip)('vraies données (export Hevy d’un tiers)', () => {
  const seances = lireHevy();
  const b = bilanForce(seances, { objectif: 'masse', aujourdhui: '2026-12-05', musclesDe: musclesHevy, unite: 'kg' });
  it('bilan : stagnations avec consigne, ischios sous le repère, rien qui ressemble à un tiret', () => {
    expect(b.pret).toBe(true);
    expect(b.stagnations.length).toBeGreaterThan(0);
    expect(b.stagnations.every((s) => s.regleDeCoach)).toBe(true);
    expect(b.muscles.find((m) => m.muscle === 'ischio_jambiers')!.verdict).toBe('bas');
    expect(b.textesEquilibres.length).toBe(2);
    for (const t of [...b.stagnations.map((s) => s.texte), ...b.textesEquilibres]) expect(t).not.toMatch(TIRET);
  });
  it('séries de la semaine en cours : lundi 30 novembre au 5 décembre', () => {
    const s = seriesSemaineEnCours(seances, '2026-12-05', musclesHevy);
    expect(Object.values(s).reduce((a, x) => a + x, 0)).toBeGreaterThan(0);
  });
  it('fin de séance sur la dernière séance réelle', () => {
    const tri = [...seances].sort((x, y) => (x.date < y.date ? -1 : 1));
    const derniere = tri[tri.length - 1];
    const l = bilanFinSeance(derniere, tri.slice(0, -1), { unite: 'kg', objectif: 'masse', fourchette: () => ({ min: 8, max: 12 }) });
    expect(l.length).toBeLessThanOrEqual(3);
    for (const x of l) expect(phraseLigneFin(x, (n) => n, 'kg')).not.toMatch(TIRET);
  });
  it('affiche les exemples (pour le rapport)', () => {
    const tri = [...seances].sort((x, y) => (x.date < y.date ? -1 : 1));
    const derniere = tri[tri.length - 1];
    const fin = bilanFinSeance(derniere, tri.slice(0, -1), { unite: 'kg', objectif: 'masse', fourchette: () => ({ min: 8, max: 12 }) }).map((x) => phraseLigneFin(x, (n) => n, 'kg'));
    const sq = tri.filter((t) => (t.exercises as { name: string }[]).some((e) => e.name === 'Squat Avant'));
    const dern = sq.slice(-4).reverse().map((t) => ((t.exercises as { name: string; setsData: { weight: number; reps: number; type: string }[] }[]).find((e) => e.name === 'Squat Avant')!.setsData.filter((x) => x.type !== 'warmup')));
    const live = conseilExo({ nom: 'Squat Avant', dernieres: dern, unite: 'kg', fourchette: { min: 8, max: 12 } });
    const push = tri.filter((t) => String(t.notes ?? '').startsWith('PUSH A')).slice(-1)[0];
    const exosPush: ExoProgramme[] = (push.exercises as { name: string }[]).map((e) => ({ nom: e.name, muscle: '', series: 3, repsMin: 10, repsMax: 12, reposSec: 90 }));
    const acc = conseilProchaineSeance(exosPush, tri as never, { unite: 'kg' });
    process.stdout.write(`\nACCUEIL (PUSH A): ${acc ? phraseCoachAccueil(acc, acc.nom, 'kg') : 'rien'}\n`);
    process.stdout.write(`\nSEANCE Squat Avant: ${live ? phraseConseilExo(live, 'kg') : 'rien'}\nFIN (${derniere.date} ${derniere.notes}):\n${fin.join('\n')}\nBILAN:\n${b.stagnations.map((s) => s.texte).join('\n')}\n${b.muscles.map((m) => `${m.muscle} semaine ${m.semaine} moyenne ${m.moyenne} ${m.verdict}`).join('\n')}\n${b.textesEquilibres.join('\n')}\n`);
    expect(true).toBe(true);
  });
});

describe('6 décembre 2026 : la première fois sur un exercice, le coach donne la fourchette de ton objectif', () => {
  it('sans historique : la fourchette et 2 répétitions en réserve, en perte de poids', () => {
    const { conseilExo: c, phraseConseilExo: ph } = jest.requireActual('@/lib/v2/coach/coachPartout');
    const r = c({ nom: 'Squat Avant', dernieres: [], unite: 'kg', fourchette: { min: 10, max: 12 }, objectif: 'perte' });
    expect(r.type).toBe('depart');
    expect(ph(r, 'kg')).toContain('**10 à 12**');
    expect(ph(r, 'kg')).toContain('sécher');
  });
  it('sans fourchette connue : rien', () => {
    const { conseilExo: c } = jest.requireActual('@/lib/v2/coach/coachPartout');
    expect(c({ nom: 'Squat Avant', dernieres: [], unite: 'kg' })).toBeNull();
  });
});
