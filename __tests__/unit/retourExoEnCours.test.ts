import { cibleRetourExo, exerciceEnCoursListe, exoFini, reposVientDeFinir } from '@/lib/v2/seances/retourExoEnCours';

const s = (done: boolean, type?: string) => ({ done, type });

describe('exerciceEnCoursListe : quelle carte viser à la fin du repos', () => {
  const a = { id: 'a', sets: [s(true), s(true)] };
  const b = { id: 'b', sets: [s(true), s(false)] };
  const c = { id: 'c', sets: [s(false), s(false)] };

  it("l'exercice ouvert, s'il n'est pas fini", () => {
    expect(exerciceEnCoursListe([a, b, c], 'b')).toBe('b');
  });

  it("superset : l'exercice ouvert est déjà le suivant du groupe, c'est lui qu'on vise", () => {
    expect(exerciceEnCoursListe([a, b, c], 'c')).toBe('c');
  });

  it("l'exercice ouvert est fini : le premier pas fini", () => {
    expect(exerciceEnCoursListe([a, b, c], 'a')).toBe('b');
  });

  it("sans exercice ouvert : le premier de la liste s'il n'est pas fini", () => {
    expect(exerciceEnCoursListe([c, a], null)).toBe('c');
  });

  it('tout est fait : rien à viser', () => {
    expect(exerciceEnCoursListe([a], 'a')).toBeNull();
  });

  it("les séries d'échauffement ne comptent pas, le cardio n'est jamais « fini » ainsi", () => {
    expect(exoFini({ id: 'w', sets: [s(false, 'warmup'), s(true)] })).toBe(true);
    expect(exoFini({ id: 'v', cardio: true, sets: [s(true)] })).toBe(false);
    expect(exoFini({ id: 'x', sets: [] })).toBe(false);
  });
});

describe('cibleRetourExo : où défiler, quand ne pas bouger', () => {
  const base = { vueH: 800, basMasque: 100, carteH: 500 };

  it('page descendue sous la carte : on remonte la poser sous l en-tête, avec la marge', () => {
    expect(cibleRetourExo({ ...base, scrollY: 1400, carteY: 600 })).toBe(584);
  });

  it('carte bien visible en haut : on ne bouge pas', () => {
    expect(cibleRetourExo({ ...base, scrollY: 580, carteY: 600 })).toBeNull();
    expect(cibleRetourExo({ ...base, scrollY: 400, carteY: 600 })).toBeNull();
  });

  it("carte visible mais tout en bas de l'écran : on la remonte", () => {
    expect(cibleRetourExo({ ...base, scrollY: 0, carteY: 600 })).toBe(584);
  });

  it('haut de la carte coupé de peu : on la repose', () => {
    expect(cibleRetourExo({ ...base, scrollY: 650, carteY: 600 })).toBe(584);
  });

  it('petite carte entièrement visible : on ne bouge pas', () => {
    expect(cibleRetourExo({ ...base, carteH: 200, scrollY: 100, carteY: 450 })).toBeNull();
  });

  it('jamais plus bas que le bout de la liste', () => {
    expect(cibleRetourExo({ ...base, scrollY: 0, carteY: 2000, contenuH: 2400 })).toBe(1600);
  });

  it('première carte : jamais au dessus du début', () => {
    expect(cibleRetourExo({ ...base, scrollY: 900, carteY: 8 })).toBe(0);
  });

  it('déjà à la bonne place (moins de 2 points) : on ne bouge pas', () => {
    expect(cibleRetourExo({ ...base, scrollY: 585, carteY: 600, carteH: 2000 })).toBeNull();
  });

  it('mesures pas encore prises : rien', () => {
    expect(cibleRetourExo({ ...base, vueH: 0, scrollY: 0, carteY: 600 })).toBeNull();
    expect(cibleRetourExo({ ...base, carteH: 0, scrollY: 0, carteY: 600 })).toBeNull();
  });
});

describe('reposVientDeFinir', () => {
  it('seulement au passage de lancé à terminé', () => {
    expect(reposVientDeFinir(true, false)).toBe(true);
    expect(reposVientDeFinir(false, true)).toBe(false);
    expect(reposVientDeFinir(true, true)).toBe(false);
    expect(reposVientDeFinir(false, false)).toBe(false);
  });
});
