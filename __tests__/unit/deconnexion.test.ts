/**
 * 8 décembre 2026 : « Se déconnecter » (lib/v2/social/deconnexionCalcul.ts).
 * L'ordre des étapes, la session fermée même quand le réseau manque, et jamais une donnée du suivi effacée.
 */
import { avecDelai, clesAOublier, deconnecter, estCleSessionSupabase, estProtegee } from '@/lib/v2/social/deconnexionCalcul';
import type { EtapesDeconnexion } from '@/lib/v2/social/deconnexionCalcul';

function etapes(journal: string[], surcharge: Partial<EtapesDeconnexion> = {}): EtapesDeconnexion {
  return {
    desinscrire: [async () => { journal.push('desinscrire_amis'); }, async () => { journal.push('desinscrire_chat'); }],
    arreterTempsReel: async () => { journal.push('temps_reel'); },
    fermerSession: async () => { journal.push('session'); },
    oublierLocal: async () => { journal.push('local'); },
    prevenirEcrans: () => { journal.push('ecrans'); },
    ...surcharge,
  };
}

describe('deconnecter', () => {
  it('désinscrit le téléphone AVANT de fermer la session, puis prévient les écrans en dernier', async () => {
    const j: string[] = [];
    const r = await deconnecter(etapes(j));
    expect(r).toEqual({ ok: true, echecs: [] });
    expect(j.indexOf('desinscrire_amis')).toBeLessThan(j.indexOf('session'));
    expect(j.indexOf('desinscrire_chat')).toBeLessThan(j.indexOf('session'));
    expect(j.indexOf('temps_reel')).toBeLessThan(j.indexOf('session'));
    expect(j.slice(-3)).toEqual(['session', 'local', 'ecrans']);
  });

  it('sans réseau : la désinscription échoue, la session est quand même fermée', async () => {
    const j: string[] = [];
    const r = await deconnecter(etapes(j, { desinscrire: [async () => { throw new Error('reseau'); }] }));
    expect(r.ok).toBe(true);
    expect(r.echecs).toEqual(['desinscrire']);
    expect(j).toEqual(['temps_reel', 'session', 'local', 'ecrans']);
  });

  it('une étape qui traîne ne bloque pas la déconnexion', async () => {
    jest.useFakeTimers();
    const j: string[] = [];
    const p = deconnecter(etapes(j, { desinscrire: [() => new Promise<void>(() => undefined)] }), 1000);
    await jest.advanceTimersByTimeAsync(1500);
    const r = await p;
    jest.useRealTimers();
    expect(r.ok).toBe(true);
    expect(j).toContain('session');
    expect(j).toContain('ecrans');
  });

  it('session impossible à fermer : ok faux, mais les écrans sont prévenus', async () => {
    const j: string[] = [];
    const r = await deconnecter(etapes(j, { fermerSession: async () => { throw new Error('x'); } }));
    expect(r.ok).toBe(false);
    expect(r.echecs).toContain('session');
    expect(j).toContain('local');
    expect(j).toContain('ecrans');
  });
});

describe('clesAOublier', () => {
  it('garde les clés du compte, sans doublon, plus le fil vu des groupes', () => {
    const k = clesAOublier(['yoroi.classements.file', 'yoroi.classements.dernierEnvoi', 'yoroi.classements.file']);
    expect(k).toEqual(['yoroi.classements.file', 'yoroi.classements.dernierEnvoi', 'yoroi.groupes.filVu']);
  });

  it('ne touche jamais le suivi, les sauvegardes ni l’interrupteur des classements', () => {
    const k = clesAOublier(['yoroi.sauvegardeEnLigne.actif', 'yoroi.sauvegardeEnLigne.etat', 'yoroi.classements.actif', '@yoroi_backup', 'yoroi.seances', 'yoroi.pesees.photo']);
    expect(k).toEqual(['yoroi.groupes.filVu']);
    expect(estProtegee('yoroi.classements.actif')).toBe(true);
    expect(estProtegee('yoroi.classements.file')).toBe(false);
  });
});

describe('estCleSessionSupabase', () => {
  it('reconnaît la session rangée par Supabase, rien d’autre', () => {
    expect(estCleSessionSupabase('sb-abcdefgh-auth-token')).toBe(true);
    expect(estCleSessionSupabase('sb-abcdefgh-auth-token-code-verifier')).toBe(true);
    expect(estCleSessionSupabase('yoroi.classements.session')).toBe(false);
    expect(estCleSessionSupabase('messenger_sons_actifs')).toBe(false);
  });
});

describe('avecDelai', () => {
  it('rend la valeur si elle arrive à temps', async () => {
    await expect(avecDelai(Promise.resolve(3), 100)).resolves.toBe(3);
  });
});
