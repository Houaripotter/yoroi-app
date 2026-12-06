/**
 * lib/messenger/chiffrement/base.ts : la base locale des messages, chiffrée (SQLCipher)
 *
 * 17 novembre 2026 (Houari) : phase 1 du chiffrement.
 * 1. Une base par compte, fermée par une clé de 32 octets gardée dans le coffre du téléphone.
 * 2. Si SQLCipher manque (Expo Go, ancien build), on REFUSE d'ouvrir : jamais de messages en clair sur le disque.
 * 3. Toujours des requêtes avec « ? » (jamais de texte collé dans le SQL, règle du dépôt).
 * 4. Un message et la clé qui a servi à le fermer ou l'ouvrir sont rangés dans la même transaction.
 */
import * as SQLite from 'expo-sqlite';
import * as K from './noyau';
import type { Coffre } from './coffre';
import type { ChaineEnvoiLocale, CleVue, Depot, LigneMessage, MessageLocal } from './service';

const SCHEMA = `
create table if not exists messages (
  id text primary key, conversation text not null, auteur text not null, appareil text not null,
  version_cle integer not null, compteur integer not null, cree_le text not null,
  contenu text not null, signature_interieure text not null, etat text not null, paquet text,
  type text not null default '', epingle integer not null default 0
);
create index if not exists messages_conv on messages (conversation, cree_le);
create index if not exists messages_type on messages (type, cree_le);
create table if not exists chaines_envoi (
  conversation text primary key, version_cle integer not null, cle text not null, compteur integer not null,
  cree_le integer not null, nb integer not null, destinataires text not null,
  depart text not null, en_retard text not null default '[]'
);
create table if not exists chaines_recues (
  conversation text not null, auteur text not null, appareil text not null, version_cle integer not null,
  cle text not null, compteur integer not null, sautees text not null,
  primary key (conversation, auteur, appareil, version_cle)
);
create table if not exists cles_vues (
  membre text primary key, appareil text not null, signe text not null, echange text not null,
  premiere integer not null, changee integer not null, verifie integer not null
);
create table if not exists en_attente (id text primary key, ligne text not null, recu_le integer not null);
create table if not exists derniers (conversation text primary key, quand text not null);
create table if not exists pairs (conversation text primary key, membre text not null);
create table if not exists modifs (id text primary key, corps text not null, le text not null);
`;

const hex = (o: Uint8Array) => Array.from(o, (x) => x.toString(16).padStart(2, '0')).join('');

type LigneMsg = { modif_corps?: string | null; modif_le?: string | null; id: string; conversation: string; auteur: string; appareil: string; version_cle: number; compteur: number; cree_le: string; contenu: string; signature_interieure: string; etat: MessageLocal['etat']; paquet: string | null; epingle: number };
const versMessage = (r: LigneMsg): MessageLocal => ({
  id: r.id, conversation: r.conversation, auteur: r.auteur, appareil: r.appareil, versionCle: r.version_cle, compteur: r.compteur,
  creeLe: r.cree_le, contenu: JSON.parse(r.contenu), signatureInterieure: r.signature_interieure, etat: r.etat,
  paquet: r.paquet ? JSON.parse(r.paquet) : undefined, epingle: !!r.epingle,
  modif: r.modif_corps != null && r.modif_le ? { corps: r.modif_corps, le: r.modif_le } : undefined,
});

const nomBase = (compte: string) => `inro_chat_${compte.replace(/[^a-zA-Z0-9]/g, '')}.db`;

/** Ouvre la base avec sa clé. Rend null si la clé ne l'ouvre pas (base restaurée d'une sauvegarde sans sa clé). */
async function ouvrirAvecCle(compte: string, coffre: Coffre): Promise<{ db: SQLite.SQLiteDatabase; neuve: boolean } | null> {
  const db = await SQLite.openDatabaseAsync(nomBase(compte));
  const version = await db.getFirstAsync<{ cipher_version: string }>('pragma cipher_version');
  if (!version?.cipher_version) { await db.closeAsync(); throw new Error('sqlcipher_absent'); }
  const cle = await coffre.cleBase();
  // Une clé brute en hexadécimal, fabriquée par nous : aucun texte de l'utilisateur dans cette ligne
  await db.execAsync(`pragma key = "x'${hex(cle)}'"`);
  K.oublier(cle);
  try {
    // Relecture du 17 novembre 2026 : on vérifie que la clé ouvre bien la base
    const r = await db.getFirstAsync<{ n: number }>('select count(*) as n from sqlite_master');
    return { db, neuve: (r?.n ?? 0) === 0 };
  } catch {
    await db.closeAsync().catch(() => undefined);
    return null;
  }
}

/**
 * Ouvre la base des messages. `neuve` dit qu'elle vient d'être créée : si une identité existait déjà
 * dans le coffre (iPhone : le trousseau survit à la désinstallation), l'appelant repart de zéro.
 */
export async function ouvrirBase(compte: string, coffre: Coffre): Promise<{ depot: Depot; fermer: () => Promise<void>; neuve: boolean }> {
  let o = await ouvrirAvecCle(compte, coffre);
  if (!o) {
    // Base illisible (restaurée sans sa clé) : on la remplace par une neuve, l'app continue de marcher
    await SQLite.deleteDatabaseAsync(nomBase(compte)).catch(() => undefined);
    o = await ouvrirAvecCle(compte, coffre);
    if (!o) throw new Error('base_illisible');
  }
  const { db, neuve } = o;
  await db.execAsync('pragma journal_mode = wal;');
  await db.execAsync(SCHEMA);

  const ecrireMessage = (m: MessageLocal) => db.runAsync(
    'insert or replace into messages (id, conversation, auteur, appareil, version_cle, compteur, cree_le, contenu, signature_interieure, etat, paquet, type, epingle) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    m.id, m.conversation, m.auteur, m.appareil, m.versionCle, m.compteur, m.creeLe, JSON.stringify(m.contenu), m.signatureInterieure, m.etat, m.paquet ? JSON.stringify(m.paquet) : null,
    String(m.contenu.type ?? ''), m.epingle ? 1 : 0,
  );
  const sautVersTexte = (s: Map<number, Uint8Array>) => JSON.stringify([...s].map(([n, k]) => [n, K.versB64(k)]));
  const sautDepuisTexte = (t: string) => new Map((JSON.parse(t) as [number, string][]).map(([n, k]) => [n, K.deB64(k)]));

  const depot: Depot = {
    async chaineEnvoi(c) {
      const r = await db.getFirstAsync<{ version_cle: number; cle: string; compteur: number; cree_le: number; nb: number; destinataires: string; depart: string; en_retard: string }>('select * from chaines_envoi where conversation = ?', c);
      return r ? { versionCle: r.version_cle, cle: K.deB64(r.cle), compteur: r.compteur, creeLe: r.cree_le, nb: r.nb, destinataires: JSON.parse(r.destinataires), depart: K.deB64(r.depart), enRetard: JSON.parse(r.en_retard) } : null;
    },
    async enregistrerEnvoi(c, ch: ChaineEnvoiLocale, m) {
      await db.withTransactionAsync(async () => {
        await db.runAsync('insert or replace into chaines_envoi (conversation, version_cle, cle, compteur, cree_le, nb, destinataires, depart, en_retard) values (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          c, ch.versionCle, K.versB64(ch.cle), ch.compteur, ch.creeLe, ch.nb, JSON.stringify(ch.destinataires), K.versB64(ch.depart), JSON.stringify(ch.enRetard));
        if (m) await ecrireMessage(m);
      });
    },
    async chaineRecue(c, a, ap, v) {
      const r = await db.getFirstAsync<{ cle: string; compteur: number; sautees: string }>('select cle, compteur, sautees from chaines_recues where conversation = ? and auteur = ? and appareil = ? and version_cle = ?', c, a, ap, v);
      return r ? { cle: K.deB64(r.cle), compteur: r.compteur, sautees: sautDepuisTexte(r.sautees) } : null;
    },
    async enregistrerReception(c, a, ap, v, ch, m) {
      await db.withTransactionAsync(async () => {
        await db.runAsync('insert or replace into chaines_recues (conversation, auteur, appareil, version_cle, cle, compteur, sautees) values (?, ?, ?, ?, ?, ?, ?)',
          c, a, ap, v, K.versB64(ch.cle), ch.compteur, sautVersTexte(ch.sautees));
        if (m) await ecrireMessage(m);
      });
    },
    async message(id) {
      const r = await db.getFirstAsync<LigneMsg>('select m.*, d.corps as modif_corps, d.le as modif_le from messages m left join modifs d on d.id = m.id where m.id = ?', id);
      return r ? versMessage(r) : null;
    },
    async messages(c, limite = 300) {
      const l = await db.getAllAsync<LigneMsg>('select * from (select m.*, d.corps as modif_corps, d.le as modif_le from messages m left join modifs d on d.id = m.id where m.conversation = ? order by m.cree_le desc limit ?) order by cree_le', c, limite);
      return l.map(versMessage);
    },
    async marquerEnvoye(id) { await db.runAsync("update messages set etat = 'envoye', paquet = null where id = ?", id); },
    async aEnvoyer() { return (await db.getAllAsync<LigneMsg>("select * from messages where etat = 'a_envoyer' order by cree_le")).map(versMessage); },
    async cleVue(m) {
      const r = await db.getFirstAsync<{ membre: string; appareil: string; signe: string; echange: string; premiere: number; changee: number; verifie: number }>('select * from cles_vues where membre = ?', m);
      return r ? { ...r, changee: !!r.changee, verifie: !!r.verifie } : null;
    },
    async enregistrerCleVue(c: CleVue) {
      await db.runAsync('insert or replace into cles_vues (membre, appareil, signe, echange, premiere, changee, verifie) values (?, ?, ?, ?, ?, ?, ?)',
        c.membre, c.appareil, c.signe, c.echange, c.premiere, c.changee ? 1 : 0, c.verifie ? 1 : 0);
    },
    async mettreEnAttente(l: LigneMessage) { await db.runAsync('insert or ignore into en_attente (id, ligne, recu_le) values (?, ?, ?)', l.id, JSON.stringify(l), Date.now()); },
    async enAttente() {
      // Au delà de 30 jours, plus aucune chance que la clé arrive
      await db.runAsync('delete from en_attente where recu_le < ?', Date.now() - 30 * 24 * 3600 * 1000);
      return (await db.getAllAsync<{ ligne: string }>('select ligne from en_attente order by recu_le')).map((r) => JSON.parse(r.ligne) as LigneMessage);
    },
    async retirerAttente(id) { await db.runAsync('delete from en_attente where id = ?', id); },
    async dernierRecu(c) { return (await db.getFirstAsync<{ quand: string }>('select quand from derniers where conversation = ?', c))?.quand ?? null; },
    async noterDernierRecu(c, q) { await db.runAsync('insert or replace into derniers (conversation, quand) values (?, ?)', c, q); },
    async epingler(id, oui) { await db.runAsync('update messages set epingle = ? where id = ?', oui ? 1 : 0, id); },
    async supprimer(id) { await db.runAsync('delete from messages where id = ?', id); await db.runAsync('delete from modifs where id = ?', id); },
    async modifier(id, corps, le) { await db.runAsync('insert or replace into modifs (id, corps, le) values (?, ?, ?)', id, corps, le); },
    async dernier(c) {
      const r = await db.getFirstAsync<LigneMsg>("select m.*, d.corps as modif_corps, d.le as modif_le from messages m left join modifs d on d.id = m.id where m.conversation = ? and m.type <> 'controle' order by m.cree_le desc limit 1", c);
      return r ? versMessage(r) : null;
    },
    async nonLus(c, apres, moi) {
      const r = await db.getFirstAsync<{ n: number }>("select count(*) as n from messages where conversation = ? and auteur <> ? and cree_le > ? and type not in ('controle', 'systeme', 'reponse_dispo')", c, moi, apres);
      return r?.n ?? 0;
    },
    async purger(avant) { await db.runAsync('delete from messages where cree_le < ? and epingle = 0', avant); await db.runAsync('delete from modifs where id not in (select id from messages)'); },
    async parType(t, limite) { return (await db.getAllAsync<LigneMsg>('select * from messages where type = ? order by cree_le desc limit ?', t, limite)).map(versMessage); },
    async tout() { return (await db.getAllAsync<LigneMsg>("select m.*, d.corps as modif_corps, d.le as modif_le from messages m left join modifs d on d.id = m.id where m.type not in ('controle') order by m.cree_le")).map(versMessage); },
    async importer(ms) {
      let n = 0;
      await db.withTransactionAsync(async () => {
        for (const m of ms) {
          const r = await db.runAsync(
            'insert or ignore into messages (id, conversation, auteur, appareil, version_cle, compteur, cree_le, contenu, signature_interieure, etat, paquet, type, epingle) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, null, ?, ?)',
            m.id, m.conversation, m.auteur, m.appareil, m.versionCle, m.compteur, m.creeLe, JSON.stringify(m.contenu), m.signatureInterieure,
            m.etat === 'a_envoyer' ? 'envoye' : m.etat, String(m.contenu.type ?? ''), m.epingle ? 1 : 0,
          );
          n += r.changes;
        }
      });
      return n;
    },
    async pairDirect(c) { return (await db.getFirstAsync<{ membre: string }>('select membre from pairs where conversation = ?', c))?.membre ?? null; },
    async noterPairDirect(c, m) { await db.runAsync('insert or ignore into pairs (conversation, membre) values (?, ?)', c, m); },
  };
  return { depot, fermer: () => db.closeAsync(), neuve };
}

/** Supprimer le compte : la base de ce compte disparaît du téléphone */
export async function effacerBase(compte: string): Promise<void> {
  await SQLite.deleteDatabaseAsync(nomBase(compte)).catch(() => undefined);
}
