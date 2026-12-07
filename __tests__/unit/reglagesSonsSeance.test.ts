/**
 * Sons de la séance (7 décembre 2026) : choix du son de fin de repos, volumes, son après une série.
 */
import { fichierFinRepos, lireSonsSeance, sonApresSerie, SONS_SEANCE_DEFAUT, volumeJoue } from '@/lib/v2/sons/reglagesSeance';

describe('lireSonsSeance', () => {
  it('rien de réglé : le wizz, volume normal, série muette, record prévenu', () => {
    expect(lireSonsSeance(null)).toEqual(SONS_SEANCE_DEFAUT);
    expect(SONS_SEANCE_DEFAUT).toEqual({ finRepos: 'defaut', volumeMinuteur: 'normal', volumeSerie: 'coupe', recordDirect: true, volumeRecord: 'normal' });
  });
  it('garde les bons choix, remplace les mauvais', () => {
    const r = lireSonsSeance(JSON.stringify({ finRepos: 'gong', volumeMinuteur: 'fort', volumeSerie: 'bas', recordDirect: false, volumeRecord: 'coupe' }));
    expect(r).toEqual({ finRepos: 'gong', volumeMinuteur: 'normal', volumeSerie: 'bas', recordDirect: false, volumeRecord: 'normal' });
  });
  it('json abîmé : les réglages par défaut', () => {
    expect(lireSonsSeance('{')).toEqual(SONS_SEANCE_DEFAUT);
  });
});

describe('fichierFinRepos', () => {
  it('chaque choix a son fichier', () => {
    expect(fichierFinRepos('defaut')).toBe('wizz');
    expect(fichierFinRepos('gong')).toBe('gong');
    expect(fichierFinRepos('cloche')).toBe('bell');
    expect(fichierFinRepos('sonnerie')).toBe('ring');
    expect(fichierFinRepos('bip')).toBe('beep');
  });
});

describe('volumeJoue', () => {
  it('normal garde le volume habituel, élevé monte au maximum, bas le divise par deux', () => {
    expect(volumeJoue('normal', 0.8)).toBe(0.8);
    expect(volumeJoue('eleve', 0.8)).toBe(1);
    expect(volumeJoue('bas', 0.8)).toBe(0.4);
  });
  it('coupé : rien ne joue', () => {
    expect(volumeJoue('coupe', 0.8)).toBeNull();
  });
});

describe('sonApresSerie', () => {
  const r = SONS_SEANCE_DEFAUT;
  it('record prévenu : le son du record', () => {
    expect(sonApresSerie(r, true)).toBe('record');
  });
  it('série sans record, son de série coupé : rien', () => {
    expect(sonApresSerie(r, false)).toBeNull();
  });
  it('son de série activé : la série, et jamais deux sons', () => {
    expect(sonApresSerie({ ...r, volumeSerie: 'bas' }, false)).toBe('serie');
    expect(sonApresSerie({ ...r, volumeSerie: 'bas' }, true)).toBe('record');
  });
  it('record non prévenu : le son de série s’il est activé', () => {
    expect(sonApresSerie({ ...r, recordDirect: false, volumeSerie: 'normal' }, true)).toBe('serie');
    expect(sonApresSerie({ ...r, recordDirect: false }, true)).toBeNull();
  });
});
