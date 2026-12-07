import { SELECTION_VIDE, changementsReglage, finSaisie, serieCiblee, toucherCase } from '@/lib/v2/seance/selectionSerie';
import { cibleDefilement } from '@/lib/v2/seances/defilementExo';

const s = (id: string, weight: number, reps: number, extra: Record<string, unknown> = {}) => ({ id, weight, reps, done: false, ...extra });

describe('séries : choisir une série sans clavier', () => {
  const sets = [s('e', 20, 10, { type: 'warmup', done: true }), s('a', 60, 8, { done: true }), s('b', 60, 8), s('c', 60, 8)];
  const actif = 2; // la série b est en cours

  it('sans choix, la rangée − / + reste sous la série en cours', () => {
    expect(serieCiblee(sets, actif, null)).toBe('b');
  });

  it('une série faite choisie porte la rangée − / +', () => {
    expect(serieCiblee(sets, actif, 'a')).toBe('a');
  });

  it('un choix qui n’existe plus (série supprimée) rend la rangée à la série en cours', () => {
    expect(serieCiblee(sets, actif, 'zz')).toBe('b');
    expect(serieCiblee(sets, actif, 'e')).toBe('b');
  });

  it('exercice fini : aucune rangée tant que rien n’est choisi', () => {
    expect(serieCiblee(sets, -1, null)).toBeNull();
  });

  it('premier toucher : la série est choisie, pas de clavier', () => {
    expect(toucherCase(SELECTION_VIDE, 'a', 'weight')).toEqual({ choisie: 'a', saisie: null });
  });

  it('deuxième toucher sur la même série : le clavier s’ouvre sur cette case', () => {
    const un = toucherCase(SELECTION_VIDE, 'a', 'weight');
    expect(toucherCase(un, 'a', 'reps')).toEqual({ choisie: 'a', saisie: { id: 'a', cle: 'reps' } });
  });

  it('la série en cours aussi : premier toucher sans clavier', () => {
    expect(toucherCase(SELECTION_VIDE, 'b', 'reps').saisie).toBeNull();
  });

  it('appui long : le clavier tout de suite', () => {
    expect(toucherCase(SELECTION_VIDE, 'c', 'weight', true)).toEqual({ choisie: 'c', saisie: { id: 'c', cle: 'weight' } });
  });

  it('toucher une autre série referme le clavier', () => {
    const ouvert = { choisie: 'a', saisie: { id: 'a', cle: 'weight' as const } };
    expect(toucherCase(ouvert, 'c', 'weight')).toEqual({ choisie: 'c', saisie: null });
    expect(finSaisie(ouvert)).toEqual({ choisie: 'a', saisie: null });
  });
});

describe('séries : les − / +', () => {
  const sets = [s('a', 60, 8, { done: true }), s('b', 60, 8), s('c', 60, 8), s('d', 70, 8)];

  it('série en cours : les suivantes pas faites à la même valeur suivent', () => {
    expect(changementsReglage(sets, 1, 'b', 'weight', 62.5)).toEqual([
      { id: 'b', patch: { weight: 62.5 } },
      { id: 'c', patch: { weight: 62.5 } },
    ]);
  });

  it('série déjà faite : elle seule change, rien ne suit', () => {
    expect(changementsReglage(sets, 1, 'a', 'weight', 62.5)).toEqual([{ id: 'a', patch: { weight: 62.5 } }]);
    expect(changementsReglage(sets, 1, 'a', 'reps', 9)).toEqual([{ id: 'a', patch: { reps: 9 } }]);
  });

  it('série déjà faite : jamais moins d’une répétition (elle reste cochée)', () => {
    const un = [s('a', 60, 1, { done: true }), s('b', 60, 8)];
    expect(changementsReglage(un, 1, 'a', 'reps', 0)).toEqual([]);
  });

  it('série à venir : elle seule change', () => {
    expect(changementsReglage(sets, 1, 'c', 'reps', 10)).toEqual([{ id: 'c', patch: { reps: 10 } }]);
  });

  it('les plaques suivent comme la charge sur la série en cours', () => {
    const p = [s('a', 0, 8, { plaques: 4 }), s('b', 0, 8, { plaques: 4 })];
    expect(changementsReglage(p, 0, 'a', 'plaques', 5)).toEqual([
      { id: 'a', patch: { plaques: 5 } },
      { id: 'b', patch: { plaques: 5 } },
    ]);
  });

  it('même valeur : rien à faire', () => {
    expect(changementsReglage(sets, 1, 'b', 'weight', 60)).toEqual([]);
  });

  it('série inconnue : rien', () => {
    expect(changementsReglage(sets, 1, 'zz', 'weight', 60)).toEqual([]);
  });
});

describe('séance en liste : après la dernière série d’un exercice', () => {
  const base = { vueH: 700, basMasque: 102 };

  it('le suivant est sous l’écran : la page se pose en haut de sa carte', () => {
    expect(cibleDefilement({ ...base, scrollY: 0, carteY: 900, serieBas: 1160 })).toBe(884);
  });

  it('le suivant est déjà à l’écran : la page ne bouge pas', () => {
    expect(cibleDefilement({ ...base, scrollY: 0, carteY: 300, serieBas: 560 })).toBeNull();
  });

  it('jamais plus bas que le haut de la carte suivante', () => {
    const c = cibleDefilement({ ...base, scrollY: 100, carteY: 1400, serieBas: 1660 });
    expect(c).toBe(1384);
  });
});
