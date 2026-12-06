/**
 * lib/messenger/chiffrement/coffre.ts : les clés secrètes d'Yoroi Chat, rangées dans un coffre
 *
 * 17 novembre 2026 (Houari) : phase 1 du chiffrement, prochaine mise à jour.
 * Ce fichier ne dépend d'aucun module du téléphone : le vrai coffre (expo-secure-store)
 * est branché dans coffreTelephone.ts, un faux coffre en mémoire sert aux vérifications.
 * 1. Un coffre par compte : se déconnecter puis se connecter avec un autre compte ne mélange rien.
 * 2. Valeurs courtes seulement (moins de 2 Ko par entrée).
 * 3. Rien de public n'est stocké : les clés publiques sont recalculées, rien ne peut être échangé en douce.
 */
import * as K from './noyau';

/** Une prékey signée change chaque semaine ; la précédente reste un mois pour les enveloppes en route */
export const DUREE_PREKEY_MS = 7 * 24 * 3600 * 1000;
const GARDE_ANCIENNE_MS = 30 * 24 * 3600 * 1000;
export const PAQUET_UNIQUES = 20;
/** Au plus 40 prékeys uniques gardées (le coffre accepte mal les grosses valeurs) */
export const MAX_UNIQUES = 40;

export interface Stockage {
  lire(cle: string): Promise<string | null>;
  ecrire(cle: string, valeur: string): Promise<void>;
  effacer(cle: string): Promise<void>;
}

type IdentiteStockee = { appareil: string; signe: string; echange: string; cree_le: number };
type PrekeyStockee = { id: number; secret: string; signature: string; cree_le: number; remplacee_le?: number };
type Prekeys = { courante: PrekeyStockee; ancienne?: PrekeyStockee };
type Uniques = { prochainId: number; secrets: Record<string, string> };

export type Coffre = ReturnType<typeof creerCoffre>;

export function creerCoffre(compte: string, stockage: Stockage, hasard: K.Hasard, maintenant: () => number = Date.now) {
  const nom = (quoi: string) => `inro_chat_${quoi}_${compte.replace(/[^a-zA-Z0-9]/g, '')}`;
  const lire = async <T>(quoi: string): Promise<T | null> => {
    const v = await stockage.lire(nom(quoi));
    if (!v) return null;
    try { return JSON.parse(v) as T; } catch { return null; }
  };
  const ecrire = (quoi: string, v: unknown) => stockage.ecrire(nom(quoi), JSON.stringify(v));
  const versPrekey = (p: PrekeyStockee): K.PrekeySignee => ({ id: p.id, paire: K.paireEchangeDepuis(K.deB64(p.secret)), signature: K.deB64(p.signature) });

  return {
    /** L'identité de ce téléphone pour ce compte. Créée à la première ouverture. */
    async identite(): Promise<{ appareil: string; identite: K.Identite; nouvelle: boolean }> {
      const x = await lire<IdentiteStockee>('id');
      if (x) return { appareil: x.appareil, identite: K.identiteDepuis(K.deB64(x.signe), K.deB64(x.echange)), nouvelle: false };
      const i = K.genererIdentite(hasard);
      const appareil = K.versB64(hasard(12)).replace(/[+/=]/g, 'x').slice(0, 16);
      await ecrire('id', { appareil, signe: K.versB64(i.signe.secret), echange: K.versB64(i.echange.secret), cree_le: maintenant() } satisfies IdentiteStockee);
      return { appareil, identite: i, nouvelle: true };
    },

    /** La prékey signée à publier. Renouvelée chaque semaine ; `changee` dit qu'il faut la republier. */
    async prekeySignee(moi: K.Identite): Promise<{ prekey: K.PrekeySignee; changee: boolean }> {
      const l = await lire<Prekeys>('pk');
      if (l && maintenant() - l.courante.cree_le < DUREE_PREKEY_MS) return { prekey: versPrekey(l.courante), changee: false };
      const id = (l?.courante.id ?? 0) + 1;
      const p = K.genererPrekeySignee(moi, id, hasard);
      const courante: PrekeyStockee = { id, secret: K.versB64(p.paire.secret), signature: K.versB64(p.signature), cree_le: maintenant() };
      // Relecture du 17 novembre 2026 : l'ancienne reste 30 jours à partir de son REMPLACEMENT (retour de mission compris)
      const ancienne = l?.courante ? { ...l.courante, remplacee_le: maintenant() } : undefined;
      await ecrire('pk', { courante, ancienne } satisfies Prekeys);
      return { prekey: p, changee: true };
    },

    /** Retrouve la prékey signée nommée dans une enveloppe reçue (courante ou précédente) */
    async prekeySigneeParId(id: number): Promise<K.PrekeySignee | null> {
      const l = await lire<Prekeys>('pk');
      if (!l) return null;
      if (l.courante.id === id) return versPrekey(l.courante);
      if (l.ancienne?.id === id && maintenant() - (l.ancienne.remplacee_le ?? l.ancienne.cree_le) < GARDE_ANCIENNE_MS) return versPrekey(l.ancienne);
      return null;
    },

    /**
     * Un nouveau paquet de prékeys uniques à publier. Relecture du 17 novembre 2026 : il s'AJOUTE aux
     * précédentes (une enveloppe en route peut encore en nommer une). Rend aussi le plus petit numéro
     * gardé : le serveur oublie les plus anciennes en même temps que ce téléphone.
     */
    async nouvellesPrekeysUniques(): Promise<{ l: { id: number; public: Uint8Array }[]; garderDepuis: number }> {
      const u = (await lire<Uniques>('pu')) ?? { prochainId: 1, secrets: {} };
      const l = K.genererPrekeysUniques(u.prochainId, PAQUET_UNIQUES, hasard);
      const secrets: Record<string, string> = { ...u.secrets };
      for (const p of l) secrets[String(p.id)] = K.versB64(p.paire.secret);
      const ids = Object.keys(secrets).map(Number).sort((a, b) => a - b);
      for (const id of ids.slice(0, Math.max(0, ids.length - MAX_UNIQUES))) delete secrets[String(id)];
      const garderDepuis = Math.min(...Object.keys(secrets).map(Number));
      await ecrire('pu', { prochainId: u.prochainId + PAQUET_UNIQUES, secrets } satisfies Uniques);
      return { l: l.map((p) => ({ id: p.id, public: p.paire.public })), garderDepuis };
    },

    /** Lit une prékey unique sans l'effacer (on l'efface une fois la clé reçue bien rangée) */
    async lirePrekeyUnique(id: number): Promise<K.PrekeyUnique | null> {
      const s = (await lire<Uniques>('pu'))?.secrets[String(id)];
      return s ? { id, paire: K.paireEchangeDepuis(K.deB64(s)) } : null;
    },

    /** Elle a servi : elle disparaît, elle ne sert qu'une fois */
    async oublierPrekeyUnique(id: number): Promise<void> {
      const u = await lire<Uniques>('pu');
      if (!u || !(String(id) in u.secrets)) return;
      delete u.secrets[String(id)];
      await ecrire('pu', u);
    },

    /** Y a t il déjà une identité pour ce compte sur ce téléphone ? */
    async aIdentite(): Promise<boolean> {
      return !!(await lire<IdentiteStockee>('id'));
    },

    /** Supprimer le compte : toutes les clés de ce téléphone pour ce compte disparaissent */
    async toutEffacer(): Promise<void> {
      await Promise.all(['id', 'pk', 'pu', 'base'].map((q) => stockage.effacer(nom(q)).catch(() => undefined)));
    },

    /** La clé de la base locale des messages (créée la première fois) */
    async cleBase(): Promise<Uint8Array> {
      const x = await lire<string>('base');
      if (x) return K.deB64(x);
      const k = hasard(32);
      await ecrire('base', K.versB64(k));
      return k;
    },
  };
}
