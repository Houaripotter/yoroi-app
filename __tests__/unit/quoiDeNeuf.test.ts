/**
 * « Quoi de neuf dans YOROI 3.0.2 » : une fois par version, jamais pour un nouvel utilisateur (lib/v2/nouveautes/quoiDeNeuf.ts).
 */
import {
  QUOI_DE_NEUF_VU_KEY,
  VERSION_NOUVEAUTES,
  EDITION_NOUVEAUTES,
  nouveautesNonVues,
  seulementEditionPour,
  comparerVersionsApp,
  decisionQuoiDeNeuf,
  estOnglet,
  lireVersionVue,
  marquerQuoiDeNeufVu,
  NOUVEAUTES,
  nouveautesPour,
  TEXTES_QUOI_DE_NEUF,
} from '@/lib/v2/nouveautes/quoiDeNeuf';

function memoire(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: async (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: async (k: string, v: string) => {
      m.set(k, v);
    },
  };
}

const base = { versionApp: '3.0.6', surOnglet: true };

describe('Quoi de neuf 3.0.6', () => {
  it('compare les versions', () => {
    expect(comparerVersionsApp('3.0.1', '3.0.2')).toBeLessThan(0);
    expect(comparerVersionsApp('3.0.10', '3.0.2')).toBeGreaterThan(0);
    expect(comparerVersionsApp('3.0.2', '3.0.2')).toBe(0);
  });

  it('utilisateur existant qui met a jour : montree une fois', async () => {
    const s = memoire();
    expect(decisionQuoiDeNeuf({ ...base, versionVue: await lireVersionVue(s) })).toBe('montrer');
    await marquerQuoiDeNeufVu(s);
    expect(s.m.get(QUOI_DE_NEUF_VU_KEY)).toBe(EDITION_NOUVEAUTES);
    expect(decisionQuoiDeNeuf({ ...base, versionVue: await lireVersionVue(s) })).toBe('rien');
  });

  it('utilisateur qui avait vu la 3.0.5 ou la 3.0.6 : montree ; qui a vu l edition 3.0.6.1 : rien', () => {
    expect(decisionQuoiDeNeuf({ ...base, versionVue: '3.0.5' })).toBe('montrer');
    expect(decisionQuoiDeNeuf({ ...base, versionVue: '3.0.6' })).toBe('montrer');
    expect(decisionQuoiDeNeuf({ ...base, versionVue: EDITION_NOUVEAUTES })).toBe('rien');
  });

  it('nouvel utilisateur : marque vu en fin d onboarding, jamais montree', async () => {
    const s = memoire();
    // fin de l'onboarding (markWhatsNewSeen appelle marquerQuoiDeNeufVu)
    await marquerQuoiDeNeufVu(s);
    expect(decisionQuoiDeNeuf({ ...base, versionVue: await lireVersionVue(s) })).toBe('rien');
  });

  it('markWhatsNewSeen pose la cle de la 3.0.6', async () => {
    jest.resetModules();
    const store = new Map<string, string>();
    jest.doMock('@react-native-async-storage/async-storage', () => ({
      __esModule: true,
      default: {
        getItem: async (k: string) => store.get(k) ?? null,
        setItem: async (k: string, v: string) => {
          store.set(k, v);
        },
      },
    }));
    jest.doMock('@/components/yoroi/v2/tour/keys', () => ({ isTourSeen: async () => false, markTourSeen: async () => {} }));
    const { markWhatsNewSeen } = require('@/components/WhatsNewModal');
    await markWhatsNewSeen();
    expect(store.get(QUOI_DE_NEUF_VU_KEY)).toBe(EDITION_NOUVEAUTES);
  });

  it('pendant une seance, la visite, la demo ou hors onglet : on attend sans marquer', () => {
    expect(decisionQuoiDeNeuf({ ...base, versionVue: null, seanceEnCours: true })).toBe('attendre');
    expect(decisionQuoiDeNeuf({ ...base, versionVue: null, visiteEnCours: true })).toBe('attendre');
    expect(decisionQuoiDeNeuf({ ...base, versionVue: null, demo: true })).toBe('attendre');
    expect(decisionQuoiDeNeuf({ ...base, versionVue: null, surOnglet: false })).toBe('attendre');
  });

  it('lecture ratee ou version inconnue : rien', async () => {
    expect(decisionQuoiDeNeuf({ ...base, versionVue: undefined })).toBe('rien');
    expect(decisionQuoiDeNeuf({ ...base, versionApp: '', versionVue: null })).toBe('rien');
    expect(decisionQuoiDeNeuf({ ...base, versionApp: '3.0.2', versionVue: null })).toBe('rien');
    const casse = { getItem: async () => { throw new Error('x'); }, setItem: async () => {} };
    expect(await lireVersionVue(casse)).toBeUndefined();
  });

  it('reconnait les onglets', () => {
    expect(estOnglet('/')).toBe(true);
    expect(estOnglet('/seances')).toBe(true);
    expect(estOnglet('/dojo')).toBe(true);
    expect(estOnglet('/seance/muscu')).toBe(false);
    expect(estOnglet('/onboarding')).toBe(false);
    expect(estOnglet(null)).toBe(false);
  });

  it('textes sans tiret, 6 a 14 rubriques (style Hevy, une ligne par nouveaute), rien sur les groupes', () => {
    expect(NOUVEAUTES.length).toBeGreaterThanOrEqual(6);
    expect(NOUVEAUTES.length).toBeLessThanOrEqual(14);
    const tous = [...NOUVEAUTES.flatMap((n) => [n.titre, n.texte, ...(n.puces ?? [])]), ...Object.values(TEXTES_QUOI_DE_NEUF)];
    for (const t of tous) expect(t).not.toMatch(/[-–—]/);
    for (const t of tous) expect(t).not.toMatch(/groupe/i);
    expect(VERSION_NOUVEAUTES).toBe('3.0.6');
  });

  it('Android ne parle jamais d Apple, iCloud ni Apple Watch ; 5 a 14 rubriques par plateforme', () => {
    const android = nouveautesPour('android');
    const ios = nouveautesPour('ios');
    for (const n of android) expect([n.titre, n.texte, ...(n.puces ?? [])].join(' ')).not.toMatch(/apple|icloud|iphone|watch/i);
    for (const l of [android, ios]) {
      expect(l.length).toBeGreaterThanOrEqual(5);
      expect(l.length).toBeLessThanOrEqual(14);
    }
  });
});

describe('edition 3.0.6.1 (mise a jour a distance)', () => {
  it('remontre la fenetre a qui a vu la 3.0.6, pas a qui a vu la 3.0.6.1', () => {
    expect(nouveautesNonVues('3.0.6', '3.0.6')).toBe(true);
    expect(nouveautesNonVues('3.0.6', EDITION_NOUVEAUTES)).toBe(false);
  });
});

describe('fenetre du 18 decembre : seulement les nouveautes du jour', () => {
  it('a qui a vu la 3.0.6 : les 4 nouveautes seules ; nouveau venu : tout', () => {
    expect(seulementEditionPour('3.0.6')).toBe(true);
    expect(seulementEditionPour(null)).toBe(false);
    expect(seulementEditionPour('3.0.5')).toBe(false);
    expect(nouveautesPour('ios', true).map((n) => n.id)).toEqual(['exercices_164', 'videos_femme', 'videos_exactes', 'sceaux_grand']);
    expect(TEXTES_QUOI_DE_NEUF.titreEdition).not.toMatch(/\d+\.\d+/);
  });
});

describe('chaque nouveaute a une vraie illustration', () => {
  it('le sticker existe dans STICKERS (sinon la case reste vide)', () => {
    const fs = require('fs') as typeof import('fs');
    const src: string = fs.readFileSync(require('path').join(__dirname, '../../components/yoroi/v2/stickers.ts'), 'utf8');
    const bloc = src.slice(src.indexOf('export const STICKERS = {'), src.indexOf('export const ANCIENNES'));
    const cles = new Set(Array.from(bloc.matchAll(/^  ([a-z_]+): require/gm)).map((m) => m[1]));
    for (const n of NOUVEAUTES) expect(cles.has(n.sticker)).toBe(true);
  });
});

describe('revoir les nouveautes depuis la cloche', () => {
  it('une notification par edition, rien si la lecture echoue', () => {
    const { doitDeposerNotifNouveautes } = require('@/lib/v2/nouveautes/quoiDeNeuf');
    expect(doitDeposerNotifNouveautes(null)).toBe(true);
    expect(doitDeposerNotifNouveautes('3.0.6')).toBe(true);
    expect(doitDeposerNotifNouveautes(EDITION_NOUVEAUTES)).toBe(false);
    expect(doitDeposerNotifNouveautes(undefined)).toBe(false);
  });
  it('toucher la notification rouvre la fenetre du jour', () => {
    const { cibleDeNotification } = require('@/lib/v2/notifications/toucher');
    expect(cibleDeNotification({ type: 'nouveautes' }, {})).toEqual({ type: 'route', href: '/quoi-de-neuf?edition=1' });
  });
});
