/**
 * Importer un programme de Claude ou ChatGPT (7 décembre 2026) : lib/v2/ia/programmeIA.ts.
 * Lecture tolérante du bloc collé, rapprochement avec la bibliothèque, programme perso final.
 */
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { reconnaitreHevy } from '@/lib/v2/import/repriseHevy';
import { reconnaitreExo } from '@/lib/v2/import/vocabulaire';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import type { ExoCherchable } from '@/lib/v2/seance/rechercheExo';
import { nettoyerPerso } from '@/lib/v2/programmes/monProgramme';
import {
  choixFinal,
  dureeDe,
  exosACreer,
  lireDuree,
  lireJour,
  lireMuscle,
  lireProgrammeIA,
  lireReps,
  musclesComplets,
  rapprocher,
  versProgrammePersoIA,
  ORIGINE_IA,
} from '@/lib/v2/ia/programmeIA';
import { modeleFormat } from '@/lib/v2/ia/resumeIA';

const biblio: ExoCherchable[] = EXERCISE_LIBRARY.filter((e) => e.category === 'musculation' || e.unit === 'reps' || e.unit === 'time' || e.category === 'cardio').map((e, rang) => ({ name: e.name, autre: nomFr(e.name) !== e.name ? nomFr(e.name) : undefined, muscle: e.muscle, rang }));
const reconnaitre = (n: string) => reconnaitreHevy(n, (x) => reconnaitreExo(x, biblio), biblio);
const muscleBiblio = (n: string) => EXERCISE_LIBRARY.find((e) => e.name === n)?.muscle ?? null;

const REPONSE = `Voici ton programme. Je mise sur la force puis le volume.

\`\`\`json
{
  "yoroi_programme": 1,
  "nom": "Force et volume",
  "semaines": 8,
  "jours": [
    { "jour": "lundi", "titre": "Haut du corps", "exercices": [
      { "nom": "Bench press", "muscle": "PECTORAUX", "series": 4, "reps": "6 à 8", "repos": 120, "note": "2 reps en réserve" },
      { "nom": "Tirage poitrine au Kabuto 3000", "muscle": "DOS", "series": 3, "reps": "10-12", "repos": "90 s" },
      { "nom": "Gainage", "muscle": "ABDOS", "series": 3, "reps": "45 s", "repos": 60 }
    ]},
    { "jour": "jeudi", "titre": "Bas du corps", "exercices": [
      { "nom": "Squat", "series": 5, "reps": 5, "repos": "3 min" },
      { "nom": "Machine bizarre sans nom connu", "series": 3, "reps": 12, "repos": 60 }
    ]}
  ]
}
\`\`\`

Bon courage !`;

describe('lireProgrammeIA : formats valides', () => {
  it('lit le bloc json au milieu du texte de l’IA', () => {
    const r = lireProgrammeIA(REPONSE);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.programme.nom).toBe('Force et volume');
    expect(r.programme.semaines).toBe(8);
    expect(r.programme.jours.map((j) => j.jour)).toEqual([0, 3]);
    const [bench, tirage, gainage] = r.programme.jours[0].exos;
    expect(bench).toMatchObject({ saisi: 'Bench press', series: 4, repsMin: 6, repsMax: 8, reposSec: 120, muscle: 'PECTORAUX' });
    expect(bench.note).toBe('2 reps en réserve');
    expect(tirage).toMatchObject({ repsMin: 10, repsMax: 12, reposSec: 90 });
    expect(gainage).toMatchObject({ secondes: true, repsMin: 45, repsMax: 45 });
    expect(r.programme.jours[1].exos[0]).toMatchObject({ series: 5, repsMin: 5, repsMax: 5, reposSec: 180 });
  });

  it('lit le modèle donné à l’IA lui même', () => {
    const r = lireProgrammeIA(modeleFormat());
    expect(r.ok).toBe(true);
  });

  it('accepte les clés anglaises, les guillemets typographiques et les virgules en trop', () => {
    const t = `{ “program”: { “name”: “PPL”, “days”: [ { “day”: “Monday”, “title”: “Push”, “exercises”: [ { “name”: “Overhead press”, “sets”: 3, “reps”: “8-10”, “rest_seconds”: 90, }, ], }, ], }, }`;
    const r = lireProgrammeIA(t);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.programme.jours[0]).toMatchObject({ jour: 0, titre: 'Push' });
    expect(r.programme.jours[0].exos[0]).toMatchObject({ series: 3, repsMin: 8, repsMax: 10, reposSec: 90 });
  });

  it('place les séances sans jour sur une semaine bien répartie, et une séance en double sur un jour libre', () => {
    const r = lireProgrammeIA(JSON.stringify({ jours: [{ titre: 'A', exercices: [{ nom: 'Squat' }] }, { titre: 'B', exercices: [{ nom: 'Squat' }] }, { titre: 'C', exercices: [{ nom: 'Squat' }] }] }));
    expect(r.ok && r.programme.jours.map((j) => j.jour)).toEqual([0, 2, 4]);
    const d = lireProgrammeIA(JSON.stringify({ jours: [{ jour: 'lundi', exercices: ['Squat'] }, { jour: 'lundi', exercices: ['Dips'] }] }));
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    expect(new Set(d.programme.jours.map((j) => j.jour)).size).toBe(2);
    expect(d.programme.avertissements.length).toBeGreaterThan(0);
  });

  it('borne séries, répétitions et repos, et coupe au delà de 15 exercices', () => {
    const exos = Array.from({ length: 18 }, (_, i) => ({ nom: `Exo ${i}`, series: 40, reps: 500, repos: 5 }));
    const r = lireProgrammeIA(JSON.stringify({ jours: [{ jour: 1, exercices: exos }] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.programme.jours[0].exos).toHaveLength(15);
    expect(r.programme.jours[0].exos[0]).toMatchObject({ series: 10, repsMin: 100, reposSec: 15 });
    expect(r.programme.avertissements.join(' ')).toMatch(/3/);
  });
});

describe('lireProgrammeIA : textes invalides, jamais de plantage', () => {
  it.each([
    ['', /Colle/],
    ['   ', /Colle/],
    ['Je ne peux pas faire de programme sans plus d’infos.', /Aucun programme/],
    ['```json\n{ "jours": [ { "jour": "lundi", "exercices": [ { "nom": "Squat" \n```', /mal formé/],
    ['{ "jours": [] }', /Aucun programme|aucun exercice/],
    ['{ "jours": [ { "jour": "lundi", "exercices": [ { "series": 3 } ] } ] }', /aucun exercice/],
    ['{"a": 1}', /Aucun programme/],
  ])('« %s »', (t, attendu) => {
    const r = lireProgrammeIA(t);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erreur).toMatch(attendu);
  });

  it('null ou undefined', () => {
    expect(lireProgrammeIA(null).ok).toBe(false);
    expect(lireProgrammeIA(undefined).ok).toBe(false);
  });
});

describe('petites lectures', () => {
  it('jours', () => {
    expect(lireJour('Mercredi')).toBe(2);
    expect(lireJour('sunday')).toBe(6);
    expect(lireJour(1)).toBe(0);
    expect(lireJour('Jour 4')).toBe(3);
    expect(lireJour('n’importe')).toBeNull();
    expect(lireJour(9)).toBeNull();
  });
  it('répétitions', () => {
    expect(lireReps('8–12')).toEqual({ min: 8, max: 12 });
    expect(lireReps('12 à 8')).toEqual({ min: 8, max: 12 });
    expect(lireReps('8 to 10 reps')).toEqual({ min: 8, max: 10 });
    expect(lireReps('3x10')).toEqual({ min: 10, max: 10 });
    expect(lireReps('30-45 secondes')).toEqual({ min: 30, max: 45, secondes: true });
    expect(lireReps('1 min')).toEqual({ min: 60, max: 60, secondes: true });
    expect(lireReps('AMRAP')).toMatchObject({ approx: true });
    expect(lireReps('beaucoup')).toBeNull();
  });
  it('durées de repos', () => {
    expect(lireDuree('1:30')).toBe(90);
    expect(lireDuree('2 min')).toBe(120);
    expect(lireDuree('1 min 30')).toBe(90);
    expect(lireDuree('75s')).toBe(75);
    expect(lireDuree('repos long')).toBeNull();
  });
  it('muscles en français et en anglais', () => {
    expect(lireMuscle('Chest')).toBe('PECTORAUX');
    expect(lireMuscle('Épaules')).toBe('ÉPAULES');
    expect(lireMuscle('hamstrings')).toBe('ISCHIOS');
    expect(lireMuscle('quads')).toBe('JAMBES');
    expect(lireMuscle('rien')).toBeNull();
  });
  it('durée du programme perso', () => {
    expect(dureeDe(8)).toBe(8);
    expect(dureeDe(12)).toBe(12);
    expect(dureeDe(4)).toBe(0);
    expect(dureeDe(null)).toBe(0);
  });
});

describe('exercices inconnus et programme final', () => {
  const lu = lireProgrammeIA(REPONSE);
  if (!lu.ok) throw new Error('lecture');
  const machines = [{ nom: 'Tirage poitrine au Kabuto 3000', muscle: 'DOS' }];
  const liste = rapprocher(lu.programme, reconnaitre, machines, muscleBiblio);

  it('rapproche de la bibliothèque, de tes exercices, ou crée un exercice à toi', () => {
    const par = Object.fromEntries(liste.map((r) => [r.saisi, r]));
    expect(par['Bench press']).toMatchObject({ source: 'bibliotheque', nom: 'Développé Couché (Barre)', muscle: 'PECTORAUX', exact: true });
    expect(par['Tirage poitrine au Kabuto 3000']).toMatchObject({ source: 'a_toi', nom: 'Tirage poitrine au Kabuto 3000', muscle: 'DOS' });
    expect(par['Machine bizarre sans nom connu']).toMatchObject({ source: 'nouveau', nom: 'Machine bizarre sans nom connu', muscle: null });
    expect(EXERCISE_LIBRARY.some((e) => e.name === par.Squat.nom)).toBe(true);
  });

  it('demande le muscle manquant, puis crée les exercices à toi', () => {
    expect(musclesComplets(liste)).toBe(false);
    const fin = liste.map((r) => choixFinal(r, new Set(), { 'Machine bizarre sans nom connu': 'JAMBES' }));
    expect(musclesComplets(fin)).toBe(true);
    expect(exosACreer(fin)).toEqual([{ nom: 'Machine bizarre sans nom connu', muscle: 'JAMBES' }]);
  });

  it('« garder mon nom » fait d’un exercice reconnu un exercice à toi', () => {
    const r = choixFinal(liste.find((x) => x.saisi === 'Bench press')!, new Set(['Bench press']));
    expect(r).toMatchObject({ source: 'nouveau', nom: 'Bench press', muscle: 'PECTORAUX' });
  });

  it('donne un programme perso valide, qui passe la lecture stricte de monProgramme', () => {
    const fin = liste.map((r) => choixFinal(r, new Set(), { 'Machine bizarre sans nom connu': 'JAMBES' }));
    const pp = versProgrammePersoIA(lu.programme, fin, { maintenant: new Date(2026, 11, 7, 10) });
    expect(pp).not.toBeNull();
    if (!pp) return;
    expect(pp.origine).toBe(ORIGINE_IA);
    expect(pp.duree).toBe(8);
    expect(pp.semaine[0]?.titre).toBe('Haut du corps');
    expect(pp.semaine[0]?.exos[0]).toMatchObject({ nom: 'Développé Couché (Barre)', series: 4, repsMin: 6, repsMax: 8, reposSec: 120, conseil: '2 reps en réserve' });
    expect(pp.semaine[0]?.exos[2]).toMatchObject({ secondes: true });
    expect(pp.semaine[3]?.exos.map((e) => e.nom)).toContain('Machine bizarre sans nom connu');
    expect(pp.semaine[1]).toBeNull();
    const propre = nettoyerPerso(pp);
    expect(propre).not.toBeNull();
    expect(propre?.semaine[0]?.exos).toHaveLength(3);
  });
});
