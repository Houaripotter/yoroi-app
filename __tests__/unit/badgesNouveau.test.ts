/**
 * Badges « Nouveau » (3.0.5) : affiché jusqu'à la première utilisation, 14 jours au plus, une clé par endroit.
 */
import { ENDROITS_NOUVEAU, MAX_BADGES_NOUVEAU, chargerBadge, cleBadge, decisionBadge, marquerBadgeUtilise } from '@/lib/v2/nouveautes/badgesNouveau';

const JOUR = 24 * 60 * 60 * 1000;

function memoire() {
  const m = new Map<string, string>();
  return { m, getItem: async (k: string) => (m.has(k) ? (m.get(k) as string) : null), setItem: async (k: string, v: string) => { m.set(k, v); } };
}

describe('badges Nouveau', () => {
  it('première fois : montré, et la date de départ est notée', () => {
    const d = decisionBadge(null, 1000);
    expect(d.montrer).toBe(true);
    expect(d.ecrire).toEqual({ debut: 1000, utilise: false });
  });

  it('encore montré avant 14 jours, caché après', () => {
    const brut = JSON.stringify({ debut: 0, utilise: false });
    expect(decisionBadge(brut, 13 * JOUR).montrer).toBe(true);
    expect(decisionBadge(brut, 15 * JOUR).montrer).toBe(false);
  });

  it('caché dès que l\'endroit a été utilisé', async () => {
    const s = memoire();
    expect(await chargerBadge(s, 'fil', 0)).toBe(true);
    await marquerBadgeUtilise(s, 'fil', 5000);
    expect(await chargerBadge(s, 'fil', 6000)).toBe(false);
    expect(JSON.parse(s.m.get(cleBadge('fil')) as string).debut).toBe(0);
  });

  it('une clé par endroit : utiliser l\'un ne cache pas les autres', async () => {
    const s = memoire();
    await chargerBadge(s, 'fil', 0);
    await chargerBadge(s, 'bulle_chat', 0);
    await marquerBadgeUtilise(s, 'fil', 10);
    expect(await chargerBadge(s, 'bulle_chat', 20)).toBe(true);
    expect(new Set(ENDROITS_NOUVEAU.map((e) => cleBadge(e))).size).toBe(ENDROITS_NOUVEAU.length);
  });

  it('valeur illisible : traitée comme une première fois ; stockage en panne : rien', async () => {
    expect(decisionBadge('pas du json', 7).montrer).toBe(true);
    const casse = { getItem: async () => { throw new Error('x'); }, setItem: async () => {} };
    expect(await chargerBadge(casse, 'fil', 0)).toBe(false);
  });

  it('6 badges au plus, aucun sur les groupes', () => {
    expect(ENDROITS_NOUVEAU.length).toBeLessThanOrEqual(MAX_BADGES_NOUVEAU);
    for (const e of ENDROITS_NOUVEAU) expect(e).not.toMatch(/groupe/i);
  });
});
