/**
 * « Apps et appareils connectés » (12 décembre 2026) : lib/v2/reglages/integrations.ts
 */
import { compterConnectees, etatIntegration } from '@/lib/v2/reglages/integrations';

describe('etatIntegration', () => {
  it('reste vide tant que rien n’est lu', () => {
    for (const id of ['sante', 'montre', 'reprise', 'cloud', 'synchro', 'amis', 'inro'] as const) expect(etatIntegration(id, {})).toBe('inconnu');
  });
  it('Santé : relié seulement en direct', () => {
    expect(etatIntegration('sante', { santeMode: 'live' })).toBe('connecte');
    expect(etatIntegration('sante', { santeMode: 'demo' })).toBe('non_connecte');
    expect(etatIntegration('sante', { santeMode: null })).toBe('non_connecte');
  });
  it('montre : jumelée et app installée', () => {
    expect(etatIntegration('montre', { montre: { jumelee: true, installee: true } })).toBe('connecte');
    expect(etatIntegration('montre', { montre: { jumelee: true, installee: false } })).toBe('non_connecte');
    expect(etatIntegration('montre', { montre: null })).toBe('non_connecte');
  });
  it('cloud : un dossier choisi ou une copie iCloud réussie', () => {
    expect(etatIntegration('cloud', { cloud: { dossier: true, succesICloud: 0 } })).toBe('connecte');
    expect(etatIntegration('cloud', { cloud: { dossier: false, succesICloud: 1765000000000 } })).toBe('connecte');
    expect(etatIntegration('cloud', { cloud: { dossier: false, succesICloud: 0 } })).toBe('non_connecte');
    expect(etatIntegration('cloud', { cloud: null })).toBe('non_connecte');
  });
  it('synchro, reprise et compte', () => {
    expect(etatIntegration('synchro', { synchroNb: 2 })).toBe('connecte');
    expect(etatIntegration('synchro', { synchroNb: 0 })).toBe('non_connecte');
    expect(etatIntegration('reprise', { repriseFaite: true })).toBe('connecte');
    expect(etatIntegration('amis', { compte: false })).toBe('non_connecte');
  });
  it('INRO : jamais relié sans compte', () => {
    expect(etatIntegration('inro', { compte: false, inro: true })).toBe('non_connecte');
    expect(etatIntegration('inro', { compte: true, inro: true })).toBe('connecte');
    expect(etatIntegration('inro', { compte: true })).toBe('inconnu');
  });
  it('balance et fichiers : pas d’état', () => {
    expect(etatIntegration('balance', { compte: true })).toBe('inconnu');
    expect(etatIntegration('fichiers', {})).toBe('inconnu');
  });
});

describe('compterConnectees', () => {
  it('compte les lignes reliées, sans la balance ni les fichiers', () => {
    const r = compterConnectees(['sante', 'balance', 'fichiers', 'amis', 'synchro'], { santeMode: 'live', compte: true, synchroNb: 0 });
    expect(r).toEqual({ connectees: 2, total: 3 });
  });
});
