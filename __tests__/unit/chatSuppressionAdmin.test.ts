/**
 * 8 décembre 2026 (sécurité du Chat) : qui peut effacer un message chiffré chez les autres.
 * L'auteur, ou un admin de la conversation. Le rôle admin se lit dans la table membres du serveur,
 * jamais dans le message reçu. Un ordre venu d'une autre conversation ne vaut rien.
 */
const roles: Record<string, string> = {};

jest.mock('@/lib/messenger/client', () => ({
  sb: () => ({
    from: (table: string) => {
      const filtres: Record<string, string> = {};
      const q = {
        select: () => q,
        eq: (col: string, val: string) => { filtres[col] = val; return q; },
        maybeSingle: async () => {
          if (table !== 'membres') return { data: null, error: null };
          const r = roles[`${filtres.conversation_id}/${filtres.membre}`];
          return { data: r ? { role: r } : null, error: null };
        },
      };
      return q;
    },
    rpc: async () => ({ data: null, error: null }),
  }),
}));
jest.mock('@/lib/messenger/chiffrement/coffreTelephone', () => ({ coffreTelephone: {}, hasardTelephone: () => new Uint8Array() }));
jest.mock('@/lib/messenger/chiffrement/base', () => ({ effacerBase: jest.fn(), ouvrirBase: jest.fn() }));
jest.mock('@/lib/messenger/chiffrement/sauvegarde', () => ({ fermerSauvegarde: jest.fn(), ouvrirSauvegarde: jest.fn() }));
jest.mock('@/lib/messenger/chiffrement/serveurSupabase', () => ({ serveurSupabase: jest.fn() }));

import { appliquerControles } from '@/lib/messenger/chiffrement/messagerie';
import type { Depot, MessageLocal } from '@/lib/messenger/chiffrement/service';

function msg(id: string, conversation: string, auteur: string, contenu: Record<string, unknown>): MessageLocal {
  return {
    id, conversation, auteur, appareil: 'appareil1', versionCle: 1, compteur: 0,
    creeLe: '2026-12-08T12:00:00.000Z', contenu: contenu as MessageLocal['contenu'], signatureInterieure: '', etat: 'recu',
  } as MessageLocal;
}

function depotAvec(liste: MessageLocal[]) {
  const m = new Map(liste.map((x) => [x.id, x]));
  const supprimes: string[] = [];
  const depot = {
    async message(id: string) { return m.get(id) ?? null; },
    async supprimer(id: string) { supprimes.push(id); m.delete(id); },
  } as unknown as Depot;
  return { depot, supprimes };
}

const ordre = (id: string, conv: string, de: string, cible: string) => msg(id, conv, de, { type: 'controle', action: 'supprimer', cible });

beforeEach(() => { for (const k of Object.keys(roles)) delete roles[k]; });

test("l'auteur efface son message chez les autres", async () => {
  const { depot, supprimes } = depotAvec([msg('m1', 'c1', 'alice', { type: 'texte', corps: 'salut' })]);
  await appliquerControles(depot, [ordre('o1', 'c1', 'alice', 'm1')]);
  expect(supprimes).toContain('m1');
});

test("un simple membre ne peut pas effacer le message d'un autre", async () => {
  roles['c1/bob'] = 'membre';
  const { depot, supprimes } = depotAvec([msg('m1', 'c1', 'alice', { type: 'texte', corps: 'salut' })]);
  await appliquerControles(depot, [ordre('o1', 'c1', 'bob', 'm1')]);
  expect(supprimes).not.toContain('m1');
  expect(supprimes).toContain('o1'); // l'ordre lui-même est jeté
});

test("un admin de la conversation (d'après le serveur) efface le message d'un autre", async () => {
  roles['c1/bob'] = 'admin';
  const { depot, supprimes } = depotAvec([msg('m1', 'c1', 'alice', { type: 'texte', corps: 'salut' })]);
  await appliquerControles(depot, [ordre('o1', 'c1', 'bob', 'm1')]);
  expect(supprimes).toContain('m1');
});

test("le message ne suffit pas : un rôle admin écrit dans l'ordre est ignoré", async () => {
  const { depot, supprimes } = depotAvec([msg('m1', 'c1', 'alice', { type: 'texte', corps: 'salut' })]);
  await appliquerControles(depot, [msg('o1', 'c1', 'bob', { type: 'controle', action: 'supprimer', cible: 'm1', role: 'admin' })]);
  expect(supprimes).not.toContain('m1');
});

test("un admin d'un autre groupe ne peut rien effacer ici", async () => {
  roles['c2/bob'] = 'admin';
  const { depot, supprimes } = depotAvec([msg('m1', 'c1', 'alice', { type: 'texte', corps: 'salut' })]);
  await appliquerControles(depot, [ordre('o1', 'c2', 'bob', 'm1')]);
  expect(supprimes).not.toContain('m1');
});

test("même l'auteur ne peut pas effacer depuis une autre conversation", async () => {
  const { depot, supprimes } = depotAvec([msg('m1', 'c1', 'alice', { type: 'texte', corps: 'salut' })]);
  await appliquerControles(depot, [ordre('o1', 'c2', 'alice', 'm1')]);
  expect(supprimes).not.toContain('m1');
});

test('les messages ordinaires passent', async () => {
  const { depot } = depotAvec([]);
  const r = await appliquerControles(depot, [msg('m2', 'c1', 'alice', { type: 'texte', corps: 'coucou' })]);
  expect(r.map((x) => x.id)).toEqual(['m2']);
});
