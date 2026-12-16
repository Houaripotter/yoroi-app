/**
 * Doublons de la bibliothèque fusionnés (16 décembre 2026, audit du commit 346e5a16f).
 * Pour chaque fusion (constants/exerciseLibrary.ts, EXOS_FUSIONNES) : une séance enregistrée sous l'ancien nom est
 * le même mouvement et le même historique que le nom gardé (records, « Précédent », courbe), la recherche par l'ancien
 * nom trouve le nom gardé, et « Ajouter un exercice » n'a plus qu'une ligne. Rien n'est réécrit chez l'utilisateur :
 * l'ancien nom reste dans la bibliothèque et dans toutes les tables.
 */
const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => {
  const api = {
    getItem: async (k: string) => (mockStore.has(k) ? mockStore.get(k)! : null),
    setItem: async (k: string, v: string) => { mockStore.set(k, String(v)); },
    removeItem: async (k: string) => { mockStore.delete(k); },
  };
  return { __esModule: true, default: api, ...api };
});
import type { Training } from '@/lib/database';
import { EXERCISE_LIBRARY, EXOS_FUSIONNES, estExoFusionne, exoGarde, isSameMovement, nomsFusionnes } from '@/constants/exerciseLibrary';
import { buildExerciseHistory, cleExercice, normName, strengthLibrary } from '@/lib/v2/seance/history';
import { NOMS_FR, chercherExos, construireCatalogue, nomBibliotheque, nomFr } from '@/lib/v2/seance/rechercheExo';
import { cleRecordExercice } from '@/lib/v2/seances/records';
import { computeLifts } from '@/lib/v2/progres/strength';
import { ficheDe } from '@/lib/v2/programmes/fiches';
import { musclesDeExo } from '@/lib/v2/programmes/musclesExos';
import { resoudreDemo } from '@/lib/v2/programmes/demos';
import { idVideoDeCle } from '@/lib/v2/programmes/videosArt';
import { materielDe } from '@/lib/v2/seance/materielBiblio';
import { PROGRAMMES } from '@/lib/v2/programmes/catalogue';
import { bibliothequeMuscu } from '@/lib/v2/seances/changerExo';
import { alternativesPour } from '@/lib/v2/seances/alternatives';
import { NOMS_HEVY } from '@/lib/v2/import/nomsHevy';

const PAIRES = Object.entries(EXOS_FUSIONNES);
const LIB = new Map(EXERCISE_LIBRARY.map((e) => [e.name, e]));
const catalogue = construireCatalogue(strengthLibrary(), new Map(), normName);

let id = 1;
function seance(date: string, nom: string, poids: number): Training {
  return { id: id++, date, start_time: '18:00', sport: 'musculation', exercises: [{ name: nom, sets: 3, reps: 8, weight: poids }] } as unknown as Training;
}

describe('doublons fusionnés', () => {
  it('22 fusions, chaque nom existe toujours dans la bibliothèque, même muscle et même catégorie de force', () => {
    expect(PAIRES).toHaveLength(22);
    for (const [ancien, garde] of PAIRES) {
      expect(LIB.has(ancien)).toBe(true);
      expect(LIB.has(garde)).toBe(true);
      expect(estExoFusionne(ancien)).toBe(true);
      expect(estExoFusionne(garde)).toBe(false);
      expect(exoGarde(ancien)).toBe(garde);
    }
  });

  it.each(PAIRES)('%s -> %s : même mouvement, même historique, mêmes records, même courbe', (ancien, garde) => {
    expect(isSameMovement(ancien, garde)).toBe(true);
    // le nom de la bibliothèque et le nom français affiché, ancien et gardé : une seule clé
    const noms = [ancien, garde, nomFr(ancien), nomFr(garde), NOMS_FR[ancien], `${ancien} (prise large)`.replace(/ \(prise large\)$/, '')].filter((n): n is string => !!n);
    const cles = new Set(noms.map(cleExercice));
    expect(cles.size).toBe(1);
    expect(new Set(noms.map(cleRecordExercice)).size).toBe(1);
    // une prise ajoutée au nom suit aussi
    expect(cleExercice(`${ancien} (prise large)`)).toBe(cleExercice(`${garde} (prise large)`));
    // une séance sous l'ancien nom et une sous le nom gardé : un seul historique de 2 séances, le record le plus lourd
    const { map } = buildExerciseHistory([seance('2026-12-01', ancien, 60), seance('2026-12-08', garde, 50)]);
    expect(map.size).toBe(1);
    const h = map.get(garde);
    expect(h?.count).toBe(2);
    expect(h?.bestWeight).toBe(60);
    expect(map.get(ancien)).toBe(h);
    // « Précédent » quand on choisit la ligne de la liste (nom français affiché)
    expect(map.get(nomFr(garde))).toBe(h);
    // Progrès : une seule courbe
    const lifts = computeLifts([seance('2026-12-01', ancien, 60), seance('2026-12-08', garde, 50)]);
    expect(lifts).toHaveLength(1);
    expect(lifts[0].sessions).toBe(2);
  });

  it.each(PAIRES)('%s -> %s : une seule ligne visible, trouvée par l’ancien nom', (ancien, garde) => {
    expect(strengthLibrary().some((e) => e.name === ancien)).toBe(false);
    const lignes = catalogue.filter((e) => [e.name, e.autre, ...(e.noms ?? [])].some((n) => n === ancien || n === garde || n === nomFr(garde)));
    expect(lignes.map((e) => e.name)).toEqual([nomFr(garde)]);
    expect(chercherExos(catalogue, ancien).slice(0, 3).map((e) => e.name)).toContain(nomFr(garde));
    if (NOMS_FR[ancien]) expect(chercherExos(catalogue, NOMS_FR[ancien]).slice(0, 3).map((e) => e.name)).toContain(nomFr(garde));
    // l'ancien nom s'affiche comme le nom gardé (programmes et séances perso qui le citent)
    expect(nomFr(ancien)).toBe(nomFr(garde));
  });

  it('un historique enregistré sous l’ancien nom reste sur la ligne du nom gardé, sans ligne en plus', () => {
    for (const [ancien, garde] of PAIRES) {
      const { map } = buildExerciseHistory([seance('2026-12-01', ancien, 40)]);
      const cat = construireCatalogue(strengthLibrary(), map, normName);
      const avecHist = cat.filter((e) => e.history);
      expect(avecHist.map((e) => e.name)).toEqual([nomFr(garde)]);
      expect(avecHist[0].count).toBe(1);
      expect(cat).toHaveLength(catalogue.length);
    }
  });

  it.each(PAIRES)('%s -> %s : même fiche, mêmes muscles, même vidéo, un matériel', (ancien, garde) => {
    expect(ficheDe(ancien)).toBe(ficheDe(garde));
    expect(ficheDe(garde)).toBeDefined();
    expect(musclesDeExo(ancien)).toBe(musclesDeExo(garde));
    // la ligne visible a une vidéo ; l'ancien nom garde la sienne (aucune vidéo achetée ne devient orpheline)
    expect(resoudreDemo(garde, idVideoDeCle)).toBeTruthy();
    expect(resoudreDemo(ancien, idVideoDeCle)).toBeTruthy();
    expect(materielDe(garde).length).toBeGreaterThan(0);
  });

  it('la clé d’historique du nom gardé ne change pas (rien à réécrire chez l’utilisateur)', () => {
    expect(cleExercice('Pompes Diamant')).toBe('diamond push-ups');
    expect(cleExercice('Face Pull')).toBe('face pull');
    expect(cleExercice('Deadlift Sumo')).toBe('deadlift sumo');
    expect(cleExercice('Écartés à la Poulie Haute')).toBe('ecartes a la poulie haute');
    expect(cleExercice('Banded Walks')).toBe('banded walks');
    expect(nomBibliotheque('Fentes arrière')).toBe('Reverse Lunges');
  });

  it('les programmes et les séances perso qui citent un ancien nom marchent toujours', () => {
    const cites = new Set<string>();
    for (const p of PROGRAMMES) for (const j of p.jours) for (const e of j.exos) if (estExoFusionne(e.nom)) cites.add(e.nom);
    for (const n of cites) {
      expect(LIB.has(n)).toBe(true);
      expect(nomFr(n)).toBe(nomFr(exoGarde(n)!));
      expect(ficheDe(n)).toBeDefined();
    }
  });

  it('changer d’exercice et les alternatives ne proposent jamais un ancien nom ni deux fois le même exercice', () => {
    expect(bibliothequeMuscu().filter((f) => estExoFusionne(f.nom))).toEqual([]);
    for (const garde of ['Face Pull', 'Pec Deck (Butterfly)', 'Mollets Debout (Machine)', 'Crunch Machine']) {
      const alt = alternativesPour(garde, { max: 50 });
      expect(alt.filter((n) => isSameMovement(n, garde))).toEqual([]);
    }
  });

  it('la reprise Hevy va sur le nom gardé', () => {
    expect(Object.values(NOMS_HEVY).filter(estExoFusionne)).toEqual([]);
  });

  it('nomsFusionnes : le nom gardé d’abord', () => {
    expect(nomsFusionnes('Facepull Poulie')).toEqual(['Face Pull', 'Facepull Poulie']);
    expect(nomsFusionnes('Développé Couché (Barre)')).toEqual(['Développé Couché (Barre)']);
  });
});

describe('paires gardées séparées (matériel différent)', () => {
  const PAIRES_DISTINCTES: [string, string][] = [
    ['Deadlift Roumain', 'Romanian Deadlift (Haltères)'],
    ['Seal Row', 'Seal Row (Haltère)'],
    ['Curtsy Lunges', 'Fentes Croisées (Haltère)'],
    ['Monster Walk', 'Banded Walks'],
  ];

  it.each(PAIRES_DISTINCTES)('%s et %s restent deux exercices, deux noms affichés', (a, b) => {
    expect(isSameMovement(a, b)).toBe(false);
    expect(cleExercice(a)).not.toBe(cleExercice(b));
    expect(nomFr(a)).not.toBe(nomFr(b));
    expect(catalogue.filter((e) => e.name === nomFr(a))).toHaveLength(1);
    expect(catalogue.filter((e) => e.name === nomFr(b))).toHaveLength(1);
  });

  it('le matériel se lit dans le nom', () => {
    expect(nomFr('Deadlift Roumain')).toBe('Soulevé de terre roumain (barre)');
    expect(nomFr('Romanian Deadlift (Haltères)')).toBe('Soulevé de terre roumain (haltères)');
    expect(nomFr('Seal Row')).toBe('Rowing allongé à la barre (seal row)');
    expect(nomFr('Seal Row (Haltère)')).toBe('Rowing allongé aux haltères (seal row)');
    expect(nomFr('Curtsy Lunges')).toBe('Fentes croisées (poids du corps)');
    expect(materielDe('Deadlift Roumain')).toEqual(['barre']);
    expect(materielDe('Seal Row')).toEqual(['barre']);
    expect(materielDe('Curtsy Lunges')).toEqual(['corps']);
  });

  it('une séance enregistrée sous l’ancien nom français affiché reste reliée', () => {
    expect(cleExercice('Soulevé de terre roumain')).toBe(cleExercice('Deadlift Roumain'));
    expect(cleExercice('Rowing allongé (seal row)')).toBe(cleExercice('Seal Row'));
    expect(cleExercice('Fentes croisées')).toBe(cleExercice('Curtsy Lunges'));
    expect(cleExercice('Soulevé de terre roumain (barre)')).toBe(cleExercice('Deadlift Roumain'));
    expect(cleExercice('Rowing allongé aux haltères (seal row)')).toBe(cleExercice('Seal Row (Haltère)'));
    const { map } = buildExerciseHistory([seance('2026-12-01', 'Soulevé de terre roumain', 80), seance('2026-12-08', 'Deadlift Roumain', 70)]);
    expect(map.size).toBe(1);
  });
});
