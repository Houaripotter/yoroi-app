/**
 * Rangement des exercices de force (15 décembre 2026, Houari : Abdos + Haltères ne montrait rien).
 * Chaque exercice du choix « Ajouter un exercice » a un matériel connu et un groupe valide, rien ne disparaît
 * derrière un autre exercice affiché sous le même nom, et les croisements muscle x matériel qui ont des exercices
 * ne redeviennent jamais vides.
 */
import { EXERCISE_LIBRARY, SAME_MOVEMENT_GROUPS } from '@/constants/exerciseLibrary';
import { MUSCLE_ORDER, normName, strengthLibrary } from '@/lib/v2/seance/history';
import { chercherExos, construireCatalogue, seFaitAvecLigne } from '@/lib/v2/seance/rechercheExo';
import { FILTRES_MATERIEL, materielDe, type MaterielFiltre } from '@/lib/v2/seance/materielBiblio';

const catalogue = construireCatalogue(strengthLibrary(), new Map(), normName);
const ligne = (muscle: string, m: MaterielFiltre) => catalogue.filter((e) => e.muscle === muscle && seFaitAvecLigne(e, m));
const muscleDe = (nom: string) => EXERCISE_LIBRARY.find((e) => e.name === nom)?.muscle;

// groupes du filtre : les muscles, puis les familles qui n'ont pas un seul muscle (haltéro, cardio...)
const FAMILLES = ['COU', 'DYNAMIQUE', 'GYMNASTIQUE', 'HALTÉRO', 'PUISSANCE', 'EXPLOSIVITÉ', 'CORPS ENTIER', 'CARDIO', 'COMPLEXE', 'BENCHMARK'];

describe('rangement des exercices de force', () => {
  it('chaque exercice de force a un matériel connu', () => {
    const ids = new Set(FILTRES_MATERIEL.map((f) => f.id));
    const fautifs = strengthLibrary().filter((e) => materielDe(e.name).length === 0 || materielDe(e.name).some((m) => !ids.has(m)));
    expect(fautifs.map((e) => e.name)).toEqual([]);
  });

  it('chaque exercice de force est dans un groupe valide', () => {
    const valides = new Set([...MUSCLE_ORDER, ...FAMILLES]);
    expect(strengthLibrary().filter((e) => !valides.has(e.muscle)).map((e) => `${e.name} : ${e.muscle}`)).toEqual([]);
  });

  it('le nom entre parenthèses fait foi pour le matériel', () => {
    const regle: [RegExp, MaterielFiltre][] = [
      [/\((?:[^)]*\s)?halt[eè]res?\)/i, 'halteres'],
      [/^(?!.*poulie).*\(barre\)/i, 'barre'], // Extension Triceps Poulie (Barre) : la barre est l'accroche de la poulie
      [/\(kettlebell\)/i, 'kettlebell'],
      [/\(poulie\)/i, 'poulie'],
      [/\((?:machine|smith)\)/i, 'machine'],
      [/\(élastique\)/i, 'elastique'],
      [/\((?:sangles trx|suspension)\)/i, 'sangles'],
    ];
    const fautifs: string[] = [];
    for (const e of strengthLibrary()) for (const [re, m] of regle) if (re.test(e.name) && !materielDe(e.name).includes(m)) fautifs.push(`${e.name} sans ${m}`);
    expect(fautifs).toEqual([]);
  });

  it('un exercice affiché sous le même nom qu’un autre garde son matériel dans le filtre', () => {
    // 16 décembre 2026 : Side Bend est fusionné dans Flexion Latérale (EXOS_FUSIONNES), une seule ligne
    const fl = catalogue.find((e) => e.name === 'Flexion Latérale');
    expect(catalogue.filter((e) => [e.name, e.autre, ...(e.noms ?? [])].includes('Side Bend'))).toEqual([]);
    expect(fl && seFaitAvecLigne(fl, 'halteres')).toBe(true);
    // nom affiché qui ne diffère que par un tiret : Pull-over (haltère) reste dans Haltères
    const po = catalogue.find((e) => e.autre === 'Pull Over (Haltère)' || e.noms?.includes('Pull Over (Haltère)'));
    expect(po && seFaitAvecLigne(po, 'halteres')).toBe(true);
    // et chaque exercice de la bibliothèque est derrière une ligne de la liste
    const noms = new Set(catalogue.flatMap((e) => [e.name, e.autre, ...(e.noms ?? [])].filter(Boolean).map((n) => normName(n as string))));
    expect(strengthLibrary().filter((e) => !noms.has(e.key)).map((e) => e.name)).toEqual([]);
  });

  it('le nom anglais d’un exercice caché par un homonyme se cherche', () => {
    expect(chercherExos(catalogue, 'reverse lunges').slice(0, 3).map((e) => e.name)).toContain('Fentes Arrière');
    expect(chercherExos(catalogue, 'side bend').slice(0, 3).map((e) => e.name)).toContain('Flexion Latérale');
  });

  it('un nom de ton historique (prise ajoutée) garde son matériel', () => {
    expect(seFaitAvecLigne({ name: 'Tirage Poitrine (Lat Pulldown) (prise large)' }, 'poulie')).toBe(true);
  });

  it('les croisements muscle x matériel qui ont des exercices ne sont jamais vides', () => {
    const attendus: [string, MaterielFiltre][] = [
      ['PECTORAUX', 'barre'], ['PECTORAUX', 'halteres'], ['PECTORAUX', 'machine'], ['PECTORAUX', 'poulie'], ['PECTORAUX', 'corps'], ['PECTORAUX', 'elastique'], ['PECTORAUX', 'sangles'], ['PECTORAUX', 'accessoire'],
      ['DOS', 'barre'], ['DOS', 'halteres'], ['DOS', 'machine'], ['DOS', 'poulie'], ['DOS', 'corps'], ['DOS', 'kettlebell'], ['DOS', 'elastique'], ['DOS', 'sangles'], ['DOS', 'accessoire'],
      ['ÉPAULES', 'barre'], ['ÉPAULES', 'halteres'], ['ÉPAULES', 'machine'], ['ÉPAULES', 'poulie'], ['ÉPAULES', 'corps'], ['ÉPAULES', 'kettlebell'], ['ÉPAULES', 'elastique'], ['ÉPAULES', 'sangles'], ['ÉPAULES', 'accessoire'],
      ['JAMBES', 'barre'], ['JAMBES', 'halteres'], ['JAMBES', 'machine'], ['JAMBES', 'poulie'], ['JAMBES', 'corps'], ['JAMBES', 'kettlebell'], ['JAMBES', 'elastique'], ['JAMBES', 'sangles'], ['JAMBES', 'accessoire'],
      ['FESSIERS', 'barre'], ['FESSIERS', 'halteres'], ['FESSIERS', 'machine'], ['FESSIERS', 'poulie'], ['FESSIERS', 'corps'], ['FESSIERS', 'kettlebell'], ['FESSIERS', 'elastique'],
      ['ISCHIOS', 'barre'], ['ISCHIOS', 'halteres'], ['ISCHIOS', 'machine'], ['ISCHIOS', 'corps'], ['ISCHIOS', 'kettlebell'], ['ISCHIOS', 'elastique'], ['ISCHIOS', 'accessoire'],
      ['BICEPS', 'barre'], ['BICEPS', 'halteres'], ['BICEPS', 'machine'], ['BICEPS', 'poulie'], ['BICEPS', 'kettlebell'], ['BICEPS', 'elastique'], ['BICEPS', 'sangles'],
      ['TRICEPS', 'barre'], ['TRICEPS', 'halteres'], ['TRICEPS', 'machine'], ['TRICEPS', 'poulie'], ['TRICEPS', 'corps'], ['TRICEPS', 'elastique'], ['TRICEPS', 'sangles'],
      ['ABDOS', 'barre'], ['ABDOS', 'halteres'], ['ABDOS', 'machine'], ['ABDOS', 'poulie'], ['ABDOS', 'corps'], ['ABDOS', 'kettlebell'], ['ABDOS', 'elastique'], ['ABDOS', 'sangles'], ['ABDOS', 'accessoire'],
      ['MOLLETS', 'barre'], ['MOLLETS', 'halteres'], ['MOLLETS', 'machine'], ['MOLLETS', 'corps'],
      ['AVANT-BRAS', 'barre'], ['AVANT-BRAS', 'halteres'], ['AVANT-BRAS', 'poulie'], ['AVANT-BRAS', 'corps'], ['AVANT-BRAS', 'elastique'], ['AVANT-BRAS', 'accessoire'],
    ];
    expect(attendus.filter(([g, m]) => ligne(g, m).length === 0).map(([g, m]) => `${g} x ${m}`)).toEqual([]);
  });

  it('quelques rangements de coach', () => {
    expect(muscleDe('Deadlift Roumain')).toBe('ISCHIOS');
    expect(muscleDe('Good Morning')).toBe('ISCHIOS');
    expect(muscleDe('Face Pull')).toBe('ÉPAULES');
    expect(muscleDe('Reverse Curl (Avant-bras)')).toBe('AVANT-BRAS');
    expect(muscleDe('Pike Push-ups')).toBe('ÉPAULES');
    expect(muscleDe('Tractions Lestées')).toBe('DOS');
    expect(muscleDe('Handstand Push-ups (Strict)')).toBe('ÉPAULES');
    expect(muscleDe('Strict Toes to Bar')).toBe('ABDOS');
    expect(muscleDe('Kettlebell Swings')).toBe('FESSIERS');
  });

  it('deux noms d’un même mouvement sont dans le même muscle', () => {
    const ecarts = SAME_MOVEMENT_GROUPS.filter((g) => new Set(g.map(muscleDe)).size > 1).map((g) => g.join(' / '));
    expect(ecarts).toEqual([]);
  });
});
