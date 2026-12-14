/**
 * 14 décembre 2026 (Houari : « j'ai ouvert le cardio en laissant Extension haltère nuque, puis je l'ai supprimé sans
 * le voir ») : les exercices pas faits ne se perdent plus (lib/v2/seance/exosOublies.ts).
 */
import { etatExo, exosAuDessus, exosOublies, exosRestants, rappelRestants } from '@/lib/v2/seance/exosOublies';

const s = (done: boolean, type?: string) => ({ done, ...(type ? { type } : {}) });

/** La séance du 14 décembre : développé fini, extension nuque pas faite, élévations en cours, puis le cardio */
const seance = () => [
  { id: 'dev', name: 'Développé Incliné (Haltères)', sets: [s(true, 'warmup'), s(true), s(true), s(true)] },
  { id: 'ext', name: 'Extension Haltère Nuque', sets: [s(false), s(false), s(false)] },
  { id: 'elev', name: 'Élévations Latérales', sets: [s(true), s(false), s(false)] },
  { id: 'cardio', name: 'Marche inclinée sur tapis', cardio: { objectifSec: 600 }, sets: [s(false)] },
];

describe('exercices pas faits', () => {
  it('état de chaque exercice, sans compter l’échauffement', () => {
    const l = seance();
    expect(etatExo(l[0])).toBe('fini');
    expect(etatExo(l[1])).toBe('pas_commence');
    expect(etatExo(l[2])).toBe('partiel');
    expect(etatExo({ id: 'w', name: 'W', sets: [s(true, 'warmup'), s(false)] })).toBe('pas_commence');
  });

  it('ce qui reste, dans l’ordre, avec ou sans le cardio', () => {
    expect(exosRestants(seance()).map((r) => r.id)).toEqual(['ext', 'elev', 'cardio']);
    expect(exosRestants(seance(), { muscu: true }).map((r) => r.id)).toEqual(['ext', 'elev']);
    expect(exosRestants(seance(), { muscu: true })[1]).toMatchObject({ etat: 'partiel', faites: 1, total: 3 });
  });

  it('avant le cardio, la musculation pas faite est listée', () => {
    const manque = exosRestants(seance(), { muscu: true });
    expect(manque[0].name).toBe('Extension Haltère Nuque');
  });

  it('tout fait : rien ne manque, ni avant le cardio ni pour terminer', () => {
    const l = seance().map((e) => ({ ...e, sets: e.sets.map((x) => ({ ...x, done: true })) }));
    expect(exosRestants(l)).toEqual([]);
  });

  it('un exercice laissé exprès ne manque pas', () => {
    const l = seance().map((e) => (e.id === 'ext' ? { ...e, laisse: true } : e));
    expect(exosRestants(l, { muscu: true }).map((r) => r.id)).toEqual(['elev']);
    expect(exosOublies(l, 'cardio').has('ext')).toBe(false);
  });

  it('dépassé sans être fait : contour orange, pas l’exercice en cours ni ceux d’après', () => {
    expect([...exosOublies(seance(), 'elev')]).toEqual(['ext']);
    // le cardio ouvert : les élévations commencées et l'extension sont dépassées
    expect([...exosOublies(seance(), 'cardio')].sort()).toEqual(['elev', 'ext']);
    // au tout début, rien n'est oublié
    const debut = seance().map((e) => ({ ...e, sets: e.sets.map((x) => ({ ...x, done: false })) }));
    expect(exosOublies(debut, 'dev').size).toBe(0);
  });

  it('le rappel du haut : les cartes pas finies passées au dessus de l’écran', () => {
    const cartes = { dev: { y: 0, h: 120 }, ext: { y: 130, h: 300 }, elev: { y: 440, h: 300 }, cardio: { y: 750, h: 200 } };
    // liste posée à 60 du haut de la page, page descendue de 500
    const haut = exosAuDessus(cartes, 60, 500);
    expect(haut.sort()).toEqual(['dev', 'ext']);
    expect(rappelRestants(exosRestants(seance()), haut).map((r) => r.id)).toEqual(['ext']);
    // en haut de la page : pas de rappel
    expect(rappelRestants(exosRestants(seance()), exosAuDessus(cartes, 60, 0))).toEqual([]);
  });
});
