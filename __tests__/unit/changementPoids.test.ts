/**
 * 8 décembre 2026 (Houari, en séance : « entre les exercices, quand je change, ajouter 30 secondes pour décharger et
 * charger les poids ») : quand proposer, ajout une seule fois, réglage automatique (lib/v2/seance/changementPoids.ts).
 */
import {
  ajouterChangementPoids,
  changementApresSerie,
  changementEnCours,
  memeMaterielEtCharge,
  proposerChangementPoids,
  sansChargeAPreparer,
  secondesProposees,
} from '@/lib/v2/seance/changementPoids';
import { decocherSerie } from '@/lib/v2/seance/correctionRepos';
import { lireChangementPoids, CHANGEMENT_POIDS_DEFAUT } from '@/lib/v2/sons/reglagesSeance';
import type { LiveExercise, LiveSet, MuscuDraft } from '@/lib/v2/seance/model';

const serie = (id: string, weight: number, done: boolean): LiveSet => ({ id, weight, reps: 10, done });
const exo = (id: string, name: string, sets: LiveSet[], extra: Partial<LiveExercise> = {}): LiveExercise => ({ id, name, sets, ...extra });

const couche = (faite3: boolean) => exo('a', 'Développé Couché (Barre)', [serie('a1', 80, true), serie('a2', 80, true), serie('a3', 80, faite3)]);

describe('quand proposer le temps pour changer les poids', () => {
  it('après la dernière série, vers un exercice à charger', () => {
    const l = [couche(true), exo('b', 'Rowing Barre (Bent Over)', [serie('b1', 60, false)])];
    expect(proposerChangementPoids(l, 'a', null)).toBe(true);
  });

  it('pas après une série qui n’est pas la dernière', () => {
    const l = [couche(false), exo('b', 'Rowing Barre (Bent Over)', [serie('b1', 60, false)])];
    expect(proposerChangementPoids(l, 'a', null)).toBe(false);
  });

  it('pas avant un exercice au poids du corps ou en cardio', () => {
    expect(proposerChangementPoids([couche(true), exo('b', 'Tractions (Pronation)', [serie('b1', 0, false)])], 'a', null)).toBe(false);
    expect(proposerChangementPoids([couche(true), exo('b', 'Gainage', [serie('b1', 0, false)])], 'a', null)).toBe(false);
    expect(sansChargeAPreparer({ name: 'Tapis', cardio: { type: 'course' } as unknown as LiveExercise['cardio'] })).toBe(true);
  });

  it('pas avec le même matériel et la même charge', () => {
    const avant = exo('a', 'Curl Barre Droite', [serie('a1', 30, true)]);
    const apres = exo('b', 'Rowing Pendlay', [serie('b1', 30, false)]);
    expect(memeMaterielEtCharge(avant, apres)).toBe(true);
    expect(proposerChangementPoids([avant, apres], 'a', null)).toBe(false);
    // même barre, autre charge : on propose
    expect(proposerChangementPoids([avant, exo('b', 'Rowing Pendlay', [serie('b1', 60, false)])], 'a', null)).toBe(true);
  });

  it('exercice inconnu (créé par toi) : toujours proposé', () => {
    expect(proposerChangementPoids([couche(true), exo('b', 'Mon exercice maison', [serie('b1', 0, false)])], 'a', null)).toBe(true);
  });

  it('dernier exercice de la séance : rien à proposer', () => {
    expect(proposerChangementPoids([couche(true)], 'a', null)).toBe(false);
  });

  it('la durée proposée suit le réglage, 30 s à 0', () => {
    expect(secondesProposees(0)).toBe(30);
    expect(secondesProposees(45)).toBe(45);
    expect(secondesProposees(7)).toBe(30);
  });
});

const brouillon = (extra: Partial<MuscuDraft> = {}): MuscuDraft => ({
  kind: 'muscu',
  sport: 'musculation',
  startedAt: 1000,
  currentId: 'b',
  notes: '',
  restSec: 90,
  restEndsAt: 100_000,
  restTotal: 90,
  derniereValidee: { id: 'a3', repos: true },
  exercises: [couche(true), exo('b', 'Rowing Barre (Bent Over)', [serie('b1', 60, false)])],
  ...extra,
});

describe('ajout au repos', () => {
  it('sur demande : rien d’ajouté tant qu’on ne touche pas', () => {
    const r = changementApresSerie({ propose: true, setId: 'a3', reglage: { secondes: 0, toujours: false }, restEndsAt: 100_000, restTotal: 90 });
    expect(r).toEqual({ changementPoids: { setId: 'a3', secondes: 30, ajoute: false }, restEndsAt: 100_000, restTotal: 90 });
  });

  it('« Toujours ajouter » : ajouté tout de suite, avec la mention', () => {
    const r = changementApresSerie({ propose: true, setId: 'a3', reglage: { secondes: 45, toujours: true }, restEndsAt: 100_000, restTotal: 90 });
    expect(r).toEqual({ changementPoids: { setId: 'a3', secondes: 45, ajoute: true, auto: true }, restEndsAt: 145_000, restTotal: 135 });
  });

  it('sans proposition ou sans repos : rien', () => {
    expect(changementApresSerie({ propose: false, setId: 'a3', reglage: { secondes: 30, toujours: true }, restEndsAt: 100_000, restTotal: 90 }).changementPoids).toBeNull();
    expect(changementApresSerie({ propose: true, setId: 'a3', reglage: { secondes: 30, toujours: true }, restEndsAt: null, restTotal: 0 })).toEqual({ changementPoids: null, restEndsAt: null, restTotal: 0 });
  });

  it('un toucher ajoute 30 s une seule fois, la fin du repos bouge comme avec +15 s', () => {
    const d = brouillon({ changementPoids: { setId: 'a3', secondes: 30, ajoute: false } });
    const une = ajouterChangementPoids(d);
    expect(une.restEndsAt).toBe(130_000);
    expect(une.restTotal).toBe(120);
    expect(une.changementPoids?.ajoute).toBe(true);
    const deux = ajouterChangementPoids(une);
    expect(deux).toBe(une);
  });

  it('pas de bouton pour le repos d’une autre série, ni sans repos', () => {
    expect(changementEnCours(brouillon({ changementPoids: { setId: 'zz', secondes: 30, ajoute: false } }))).toBeNull();
    expect(changementEnCours(brouillon({ restEndsAt: null, changementPoids: { setId: 'a3', secondes: 30, ajoute: false } }))).toBeNull();
    expect(ajouterChangementPoids(brouillon({ restEndsAt: null, changementPoids: { setId: 'a3', secondes: 30, ajoute: false } })).restEndsAt).toBeNull();
  });

  it('décocher la série qui a lancé le repos retire aussi la proposition', () => {
    const d = decocherSerie(brouillon({ changementPoids: { setId: 'a3', secondes: 30, ajoute: false } }), 'a', 'a3');
    expect(changementEnCours(d)).toBeNull();
  });

  it('corriger une ancienne série ne touche ni au repos ni au temps ajouté', () => {
    const d = ajouterChangementPoids(brouillon({ changementPoids: { setId: 'a3', secondes: 30, ajoute: false } }));
    const c = decocherSerie(d, 'a', 'a1');
    expect(c.restEndsAt).toBe(130_000);
    expect(changementEnCours(c)?.ajoute).toBe(true);
  });
});

describe('réglage', () => {
  it('par défaut 0 s, on demande', () => {
    expect(lireChangementPoids(null)).toEqual(CHANGEMENT_POIDS_DEFAUT);
    expect(CHANGEMENT_POIDS_DEFAUT).toEqual({ secondes: 0, toujours: false });
  });
  it('relu et nettoyé', () => {
    expect(lireChangementPoids('{"secondes":45,"toujours":true}')).toEqual({ secondes: 45, toujours: true });
    expect(lireChangementPoids('{"secondes":20,"toujours":"oui"}')).toEqual({ secondes: 0, toujours: false });
    expect(lireChangementPoids('{')).toEqual(CHANGEMENT_POIDS_DEFAUT);
  });
});

// 8 décembre 2026 : la série validée depuis la Dynamic Island ou la montre suit la même règle que dans l'écran
describe('série validée depuis la Dynamic Island ou la montre', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { appliquerActionsIle } = require('@/lib/v2/seance/actionsIle') as typeof import('@/lib/v2/seance/actionsIle');
  const seance = (): MuscuDraft => ({
    kind: 'muscu',
    sport: 'musculation',
    startedAt: 1000,
    currentId: 'a',
    notes: '',
    restSec: 90,
    restEndsAt: null,
    restTotal: 0,
    exercises: [
      exo('a', 'Squat', [serie('a1', 80, true), serie('a2', 80, false)]),
      exo('b', 'Curl haltères', [serie('b1', 12, false)]),
    ],
  });
  const appui = (id: string, exoId: string) => ({ id, type: 'serie' as const, exo: exoId, at: 50_000 });

  it('dernière série de l’exercice : le bouton est proposé, sans temps ajouté', () => {
    const d = appliquerActionsIle(seance(), [appui('i1', 'a')]);
    expect(d.restEndsAt).toBe(140_000);
    expect(changementEnCours(d)).toEqual({ setId: 'a2', secondes: 30, ajoute: false });
  });

  it('« Toujours ajouter » : le temps s’ajoute tout seul, comme dans l’écran', () => {
    const d = appliquerActionsIle(seance(), [appui('i1', 'a')], { secondes: 45, toujours: true });
    expect(d.restEndsAt).toBe(185_000);
    expect(d.restTotal).toBe(135);
    expect(changementEnCours(d)).toEqual({ setId: 'a2', secondes: 45, ajoute: true, auto: true });
  });

  it('pas la dernière série : rien de proposé', () => {
    const s = seance();
    s.exercises[0].sets.push(serie('a3', 80, false));
    const d = appliquerActionsIle(s, [appui('i1', 'a')], { secondes: 30, toujours: true });
    expect(d.restEndsAt).toBe(140_000);
    expect(changementEnCours(d)).toBeNull();
  });
});
