/**
 * Dates des sauvegardes (8 décembre 2026) : la date affichée, la « dernière sauvegarde en ligne » (état local ET serveur,
 * cause du « Pas encore » à tort) et la « dernière restauration ».
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CLE_RESTAURATION,
  choisirDerniereEnLigne,
  dateLongue,
  enteteImport,
  ligneDerniereRestauration,
  lireRestauration,
  noterRestauration,
  normaliserRestauration,
  phraseDerniereEnLigne,
  phraseRestauration,
  plusRecenteIso,
} from '@/lib/v2/sauvegarde/datesSauvegarde';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const LOCAL = new Date(2026, 11, 8, 14, 32).toISOString();

describe('dateLongue', () => {
  it('donne le jour, la date et l’heure', () => {
    const t = dateLongue(LOCAL, 'fr-FR');
    expect(t).toContain('mardi');
    expect(t).toContain('8 décembre 2026');
    expect(t).toContain('14 h 32');
  });
  it('vide si la date est illisible', () => {
    expect(dateLongue(null)).toBe('');
    expect(dateLongue('pas une date')).toBe('');
  });
});

describe('enteteImport', () => {
  it('la date en haut, et le téléphone d’origine si connu', () => {
    expect(enteteImport(LOCAL, 'iPhone 15')).toMatch(/8 décembre 2026.*iPhone 15/);
    expect(enteteImport(LOCAL, null)).toContain('8 décembre 2026');
    expect(enteteImport(LOCAL, null)).not.toContain('faite sur');
  });
  it('rien sans date', () => {
    expect(enteteImport(undefined, 'iPhone')).toBe('');
  });
});

describe('choisirDerniereEnLigne', () => {
  const serveur = { date: '2026-12-08T13:32:00.000Z', taille: 5000 };
  it('serveur seul : la date est montrée, pas de « Pas encore »', () => {
    const d = choisirDerniereEnLigne({ derniere: null, taille: null }, serveur);
    expect(d?.date).toBe(serveur.date);
    expect(d?.autreTelephone).toBe(true);
    expect(phraseDerniereEnLigne(d, () => '5 Ko')).toContain('5 Ko');
  });
  it('rien nulle part : « Pas encore »', () => {
    const d = choisirDerniereEnLigne({ derniere: null, taille: null }, null);
    expect(d).toBeNull();
    expect(phraseDerniereEnLigne(d, () => '')).toBe('Pas encore de sauvegarde en ligne.');
  });
  it('local plus récent que le serveur : c’est ce téléphone', () => {
    const d = choisirDerniereEnLigne({ derniere: '2026-12-08T15:00:00.000Z', taille: 10 }, serveur);
    expect(d?.source).toBe('ce_telephone');
    expect(d?.autreTelephone).toBe(false);
  });
  it('même sauvegarde à quelques secondes près : ce téléphone', () => {
    const d = choisirDerniereEnLigne({ derniere: '2026-12-08T13:32:20.000Z', taille: 10 }, serveur);
    expect(d?.autreTelephone).toBe(false);
  });
  it('serveur plus récent que le local : un autre téléphone a sauvegardé', () => {
    const d = choisirDerniereEnLigne({ derniere: '2026-12-01T10:00:00.000Z', taille: 10 }, serveur);
    expect(d?.source).toBe('serveur');
    expect(d?.autreTelephone).toBe(true);
  });
  it('local seul (sans réseau) : on le montre', () => {
    const d = choisirDerniereEnLigne({ derniere: '2026-12-01T10:00:00.000Z', taille: 10 }, null);
    expect(d?.date).toBe('2026-12-01T10:00:00.000Z');
  });
});

describe('dernière restauration', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });
  const r = { date: '2026-12-08T14:00:00.000Z', origine: 'ligne' as const, sauvegardeDu: '2026-12-07T09:05:00.000Z', appareil: 'iPhone 14', ajoutes: 12, dejaLa: 3 };

  it('se range puis se relit', async () => {
    expect(await lireRestauration()).toBeNull();
    await noterRestauration(r);
    expect(await lireRestauration()).toEqual(r);
  });
  it('un contenu abîmé donne null, jamais d’erreur', async () => {
    await AsyncStorage.setItem(CLE_RESTAURATION, '{pas du json');
    expect(await lireRestauration()).toBeNull();
    expect(normaliserRestauration({ date: 'x' })).toBeNull();
    expect(normaliserRestauration(42)).toBeNull();
  });
  it('la phrase dit la date de la sauvegarde restaurée', () => {
    expect(phraseRestauration(r)).toMatch(/^On a restauré ta sauvegarde du .*7 décembre 2026/);
    expect(phraseRestauration({ ...r, sauvegardeDu: null })).toMatch(/On a restauré ta sauvegarde le /);
    expect(phraseRestauration(null)).toBe('');
  });
  it('la ligne de l’écran : quand, et de quelle sauvegarde', () => {
    expect(ligneDerniereRestauration(r)).toContain('sauvegarde du');
    expect(ligneDerniereRestauration(null)).toBe('Aucune restauration pour l’instant.');
  });
  it('la clé n’est jamais mise dans une sauvegarde', () => {
    const { isStorageKeySkipped } = require('@/lib/v2/sauvegarde/fusion');
    expect(isStorageKeySkipped(CLE_RESTAURATION)).toBe(true);
  });
});

describe('plusRecenteIso', () => {
  it('prend la plus récente, ignore 0 et vide', () => {
    expect(plusRecenteIso(0, undefined, null)).toBeNull();
    expect(plusRecenteIso(1000, 5000, 0)).toBe(new Date(5000).toISOString());
  });
});
