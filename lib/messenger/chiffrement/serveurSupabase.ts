/**
 * lib/messenger/chiffrement/serveurSupabase.ts : la porte du service vers Supabase
 *
 * 17 novembre 2026 (Houari) : phase 1 du chiffrement. Tables et fonctions de la migration
 * 20261117010000_chiffrement_tables.sql. Seules des clés publiques et des paquets fermés passent ici.
 */
import { sb } from '../client';
import type { LigneEnveloppe, LigneMessage, Serveur } from './service';

const COLONNES_MESSAGE = 'id, conversation_id, auteur, appareil, version_cle, compteur, nonce, ferme, signature, a_notifier, cree_le';

function verifier<T>(r: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (r.error) throw new Error(`${r.error.code ?? ''} ${r.error.message}`.trim());
  return r.data as T;
}

export function serveurSupabase(compte: string): Serveur {
  return {
    async publierCles(l) {
      verifier(await sb().rpc('publier_cles', {
        p_appareil: l.appareil, p_cle_signe: l.cle_signe, p_cle_echange: l.cle_echange,
        p_prekey_id: l.prekey_id, p_prekey_publique: l.prekey_publique, p_prekey_signature: l.prekey_signature,
      }));
    },
    async publierPrekeys(appareil, ids, publiques, garderDepuis) {
      verifier(await sb().rpc('publier_prekeys_uniques', { p_appareil: appareil, ids, publiques, garder_depuis: garderDepuis }));
    },
    async prekeysRestantes(appareil) {
      return Number(verifier(await sb().rpc('mes_prekeys_restantes', { p_appareil: appareil })) ?? 0);
    },
    async clesActives(membre) {
      return verifier(await sb().from('cles_appareils')
        .select('membre, appareil, cle_signe, cle_echange, prekey_id, prekey_publique, prekey_signature')
        .eq('membre', membre).is('desactive_le', null)) ?? [];
    },
    async prendrePrekey(membre) {
      const l = verifier(await sb().rpc('prendre_prekey', { m: membre })) as { appareil: string; id: number; publique: string }[] | null;
      return l?.[0] ?? null;
    },
    async deposerEnveloppe(l) {
      verifier(await sb().from('cles_envoi').insert(l));
    },
    async mesEnveloppes() {
      return (verifier(await sb().from('cles_envoi')
        .select('id, conversation_id, de_membre, de_appareil, pour_membre, pour_appareil, version_cle, enveloppe')
        .eq('pour_membre', compte).order('cree_le').limit(200)) ?? []) as LigneEnveloppe[];
    },
    async rangerEnveloppe(id) {
      verifier(await sb().from('cles_envoi').delete().eq('id', id));
    },
    async deposerMessage(l) {
      verifier(await sb().from('messages_fermes').insert(l));
    },
    async messagesDepuis(conv, depuis) {
      let q = sb().from('messages_fermes').select(COLONNES_MESSAGE).eq('conversation_id', conv).order('cree_le').limit(500);
      if (depuis) q = q.gte('cree_le', depuis);
      return (verifier(await q) ?? []) as LigneMessage[];
    },
    async noterLivraison(id) {
      const r = await sb().from('livraisons').insert({ message_id: id, membre: compte });
      // Déjà noté : rien à faire
      if (r.error && r.error.code !== '23505') throw new Error(r.error.message);
    },
    async conversation(conv) {
      const c = verifier(await sb().from('conversations').select('type').eq('id', conv).maybeSingle()) as { type: 'direct' | 'groupe' } | null;
      if (!c) throw new Error('conversation_inconnue');
      const m = (verifier(await sb().from('membres').select('membre').eq('conversation_id', conv)) ?? []) as { membre: string }[];
      return { type: c.type, membres: m.map((x) => x.membre) };
    },
  };
}
