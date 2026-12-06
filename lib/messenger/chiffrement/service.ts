/**
 * lib/messenger/chiffrement/service.ts : envoyer et recevoir des messages chiffrés de bout en bout
 *
 * 17 novembre 2026 (Houari) : phase 1 du chiffrement, prochaine mise à jour.
 * Le service ne connaît ni Supabase ni SQLite directement : il passe par trois portes,
 * le serveur (serveurSupabase.ts), la base locale (base.ts) et le coffre (coffre.ts).
 * Ça permet de le vérifier en entier sur ordinateur avec de faux téléphones (scripts/chiffrement).
 *
 * Règles (plan, parties 4.1 à 4.6) :
 * 1. Un seul appareil actif par compte (version 1).
 * 2. Première clé vue d'un contact : épinglée. Si elle change : alerte, et la conversation le montre.
 * 3. Conversation à deux : le téléphone refuse tout troisième membre, quoi que dise le serveur.
 * 4. Nouvelle clé d'envoi : départ d'un membre, changement d'appareil, au plus tard 7 jours ou 1 000 messages.
 *    Un nouveau membre reçoit la clé à sa position du moment, jamais les messages d'avant.
 * 5. Le message et la clé avancée sont rangés ensemble dans la base locale, AVANT l'envoi.
 * 6. Un message reçu sans sa clé attend (« Message en attente de clé ») et repart dès qu'elle arrive.
 */
import * as K from './noyau';
import type { Coffre } from './coffre';

export const ROTATION_MS = 7 * 24 * 3600 * 1000;
export const ROTATION_MESSAGES = 1000;
const RESTE_MIN_PREKEYS = 5;

/* ------------------------------------------------------------------ ce que voit le serveur */

export type LigneCles = {
  membre: string; appareil: string; cle_signe: string; cle_echange: string;
  prekey_id: number; prekey_publique: string; prekey_signature: string;
};
export type LigneEnveloppe = {
  id: string; conversation_id: string; de_membre: string; de_appareil: string;
  pour_membre: string; pour_appareil: string; version_cle: number; enveloppe: K.Enveloppe;
};
export type LigneMessage = {
  id: string; conversation_id: string; auteur: string; appareil: string; version_cle: number;
  compteur: number; nonce: string; ferme: string; signature: string; a_notifier: boolean; cree_le?: string;
};

export interface Serveur {
  publierCles(l: Omit<LigneCles, 'membre'>): Promise<void>;
  /** Ajoute des prékeys uniques, et oublie celles dont le numéro est plus petit que garderDepuis */
  publierPrekeys(appareil: string, ids: number[], publiques: string[], garderDepuis: number): Promise<void>;
  prekeysRestantes(appareil: string): Promise<number>;
  clesActives(membre: string): Promise<LigneCles[]>;
  prendrePrekey(membre: string): Promise<{ appareil: string; id: number; publique: string } | null>;
  deposerEnveloppe(l: Omit<LigneEnveloppe, 'id'>): Promise<void>;
  mesEnveloppes(): Promise<LigneEnveloppe[]>;
  rangerEnveloppe(id: string): Promise<void>;
  deposerMessage(l: LigneMessage): Promise<void>;
  messagesDepuis(conv: string, depuis: string | null): Promise<LigneMessage[]>;
  noterLivraison(id: string): Promise<void>;
  conversation(conv: string): Promise<{ type: 'direct' | 'groupe'; membres: string[] }>;
}

/* ------------------------------------------------------------------ ce que garde le téléphone */

export type MessageLocal = {
  id: string; conversation: string; auteur: string; appareil: string; versionCle: number; compteur: number;
  creeLe: string; contenu: K.Contenu; signatureInterieure: string;
  etat: 'a_envoyer' | 'envoye' | 'recu';
  /** Épinglé sur ce téléphone : gardé quelle que soit la durée choisie */
  epingle?: boolean;
  /** Le paquet fermé, gardé tant qu'il n'est pas parti, pour le renvoyer tel quel */
  paquet?: LigneMessage;
  /** 18 novembre 2026 : texte corrigé par son auteur (le message d'origine et sa signature restent intacts) */
  modif?: { corps: string; le: string };
};
export type ChaineEnvoiLocale = {
  versionCle: number; cle: Uint8Array; compteur: number; creeLe: number; nb: number; destinataires: string[];
  /** La clé au tout début de cette version : pour un membre qui n'avait pas encore de clés quand j'ai écrit */
  depart: Uint8Array;
  /** Membres présents mais sans clés (pas encore ouvert la nouvelle version) : ils recevront le début de la version */
  enRetard: string[];
};
export type CleVue = { membre: string; appareil: string; signe: string; echange: string; premiere: number; changee: boolean; verifie: boolean };

export interface Depot {
  chaineEnvoi(conv: string): Promise<ChaineEnvoiLocale | null>;
  enregistrerEnvoi(conv: string, chaine: ChaineEnvoiLocale, message?: MessageLocal): Promise<void>;
  chaineRecue(conv: string, auteur: string, appareil: string, versionCle: number): Promise<K.ChaineRecue | null>;
  enregistrerReception(conv: string, auteur: string, appareil: string, versionCle: number, chaine: K.ChaineRecue, message?: MessageLocal): Promise<void>;
  message(id: string): Promise<MessageLocal | null>;
  messages(conv: string, limite?: number): Promise<MessageLocal[]>;
  marquerEnvoye(id: string): Promise<void>;
  aEnvoyer(): Promise<MessageLocal[]>;
  cleVue(membre: string): Promise<CleVue | null>;
  enregistrerCleVue(c: CleVue): Promise<void>;
  mettreEnAttente(l: LigneMessage): Promise<void>;
  enAttente(): Promise<LigneMessage[]>;
  retirerAttente(id: string): Promise<void>;
  dernierRecu(conv: string): Promise<string | null>;
  noterDernierRecu(conv: string, quand: string): Promise<void>;
  /* Pour l'affichage (pas utilisé par le service lui même) */
  epingler(id: string, oui: boolean): Promise<void>;
  supprimer(id: string): Promise<void>;
  /** 18 novembre 2026 : range la correction d'un message */
  modifier?(id: string, corps: string, le: string): Promise<void>;
  /** Le dernier message visible (les messages de contrôle ne comptent pas) */
  dernier(conv: string): Promise<MessageLocal | null>;
  nonLus(conv: string, apres: string, moi: string): Promise<number>;
  /** Efface les messages plus anciens que la date donnée, sauf les épinglés */
  purger(avant: string): Promise<void>;
  parType(type: string, limite: number): Promise<MessageLocal[]>;
  /** Conversation à deux : la personne vue la première fois, épinglée */
  pairDirect(conv: string): Promise<string | null>;
  /** Sauvegarde : tous les messages, et leur retour sur un nouveau téléphone (sans écraser ceux déjà là) */
  tout(): Promise<MessageLocal[]>;
  importer(ms: MessageLocal[]): Promise<number>;
  noterPairDirect(conv: string, membre: string): Promise<void>;
}

/* ------------------------------------------------------------------ le service */

const cleDest = (membre: string, appareil: string) => `${membre}:${appareil}`;

function uuid(hasard: K.Hasard): string {
  const o = hasard(16);
  o[6] = (o[6] & 0x0f) | 0x40;
  o[8] = (o[8] & 0x3f) | 0x80;
  const h = Array.from(o, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const enTeteDe = (l: LigneMessage): K.EnTeteMessage => ({
  v: K.VERSION_PROTOCOLE, conversation: l.conversation_id, auteur: l.auteur, appareil: l.appareil,
  versionCle: l.version_cle, compteur: l.compteur, id: l.id,
});

export type Appareil = { membre: string; appareil: string; identite: K.IdentitePublique; prekey: K.PrekeySigneePublique; alerte: boolean };

export type Rapport = { recus: MessageLocal[]; enAttente: number; refuses: number; alertes: string[] };

export function creerService(p: { compte: string; serveur: Serveur; depot: Depot; coffre: Coffre; hasard: K.Hasard; maintenant?: () => number }) {
  const { compte, serveur, depot, coffre, hasard } = p;
  const maintenant = p.maintenant ?? Date.now;
  let moi: { appareil: string; identite: K.Identite } | null = null;

  /** Ouvre le coffre, publie mes clés si besoin, et recharge mes prékeys uniques */
  async function preparer(): Promise<{ appareil: string; identite: K.Identite }> {
    const i = await coffre.identite();
    const { prekey, changee } = await coffre.prekeySignee(i.identite);
    if (i.nouvelle || changee || !moi) {
      await serveur.publierCles({
        appareil: i.appareil,
        cle_signe: K.versB64(i.identite.signe.public),
        cle_echange: K.versB64(i.identite.echange.public),
        prekey_id: prekey.id,
        prekey_publique: K.versB64(prekey.paire.public),
        prekey_signature: K.versB64(prekey.signature),
      });
    }
    if ((await serveur.prekeysRestantes(i.appareil)) < RESTE_MIN_PREKEYS) {
      const { l, garderDepuis } = await coffre.nouvellesPrekeysUniques();
      await serveur.publierPrekeys(i.appareil, l.map((x) => x.id), l.map((x) => K.versB64(x.public)), garderDepuis);
    }
    moi = { appareil: i.appareil, identite: i.identite };
    return moi;
  }
  const assurerMoi = async () => moi ?? preparer();

  /** L'appareil actif d'un membre, sa clé vérifiée et épinglée */
  async function appareilDe(membre: string): Promise<Appareil | null> {
    const lignes = await serveur.clesActives(membre);
    // Version 1 : un seul appareil actif. Plusieurs : on ne fait confiance à aucun.
    if (lignes.length !== 1) return null;
    const l = lignes[0];
    const identite = { signe: K.deB64(l.cle_signe), echange: K.deB64(l.cle_echange) };
    const prekey = { id: l.prekey_id, public: K.deB64(l.prekey_publique), signature: K.deB64(l.prekey_signature) };
    if (!K.verifierPrekeySignee(identite, prekey)) return null;
    const vue = await depot.cleVue(membre);
    let alerte = false;
    if (!vue) {
      await depot.enregistrerCleVue({ membre, appareil: l.appareil, signe: l.cle_signe, echange: l.cle_echange, premiere: maintenant(), changee: false, verifie: false });
    } else if (vue.signe !== l.cle_signe || vue.echange !== l.cle_echange) {
      alerte = true;
      await depot.enregistrerCleVue({ membre, appareil: l.appareil, signe: l.cle_signe, echange: l.cle_echange, premiere: maintenant(), changee: true, verifie: false });
    } else if (vue.changee) {
      alerte = true;
    }
    return { membre, appareil: l.appareil, identite, prekey, alerte };
  }

  /** Les autres membres, vérifiés côté téléphone (pas de troisième dans une conversation à deux) */
  async function autresMembres(conv: string): Promise<string[]> {
    const c = await serveur.conversation(conv);
    const autres = c.membres.filter((x) => x !== compte);
    if (!c.membres.includes(compte)) throw new Error('pas_membre');
    if (c.type === 'direct' && autres.length > 1) throw new Error('membre_fantome');
    return autres;
  }

  /** La clé d'envoi de cette conversation, distribuée à tous les appareils des membres */
  async function assurerChaine(conv: string): Promise<{ chaine: ChaineEnvoiLocale; alertes: string[]; nouveaux: string[] }> {
    const m = await assurerMoi();
    const autres = await autresMembres(conv);
    const appareils = (await Promise.all(autres.map(appareilDe))).filter(Boolean) as Appareil[];
    const dests = appareils.map((a) => cleDest(a.membre, a.appareil));
    let chaine = await depot.chaineEnvoi(conv);
    // Qui avait déjà reçu une clé de moi dans cette conversation (toutes versions) : les autres sont nouveaux
    const dejaConnus = new Set((chaine?.destinataires ?? []).map((d) => d.split(':')[0]));
    const premiereFois = !chaine;
    const retardAvant = new Set(chaine?.enRetard ?? []);
    const parti = chaine ? chaine.destinataires.some((d) => !dests.includes(d)) : false;
    if (!chaine || parti || maintenant() - chaine.creeLe > ROTATION_MS || chaine.nb >= ROTATION_MESSAGES) {
      const n = K.nouvelleChaine(hasard);
      chaine = { versionCle: (chaine?.versionCle ?? 0) + 1, cle: n.cle, compteur: 0, creeLe: maintenant(), nb: 0, destinataires: [], depart: Uint8Array.from(n.cle), enRetard: [] };
      // Relecture du 17 novembre 2026 : la nouvelle clé est rangée AVANT d'être distribuée.
      // Si un envoi d'enveloppe échoue, le prochain essai reprend la même clé, jamais une autre sous le même numéro.
      await depot.enregistrerEnvoi(conv, chaine);
    }
    // Présents mais sans clés : on s'en souvient pour leur donner le début de la version plus tard
    const sansCles = autres.filter((x) => !appareils.some((a) => a.membre === x));
    let changeRetard = false;
    for (const x of sansCles) if (!chaine.enRetard.includes(x) && !chaine.destinataires.some((d) => d.startsWith(`${x}:`))) { chaine.enRetard = [...chaine.enRetard, x]; changeRetard = true; }
    const manquants = appareils.filter((a) => !chaine!.destinataires.includes(cleDest(a.membre, a.appareil)));
    for (const a of manquants) {
      const enRetard = chaine.enRetard.includes(a.membre);
      const position = enRetard ? { cle: Uint8Array.from(chaine.depart), compteur: 0 } : { cle: Uint8Array.from(chaine.cle), compteur: chaine.compteur };
      const unique = await serveur.prendrePrekey(a.membre);
      const env = K.fermerEnveloppe({
        moi: m.identite,
        pour: a.identite,
        prekeySignee: a.prekey,
        prekeyUnique: unique && unique.appareil === a.appareil ? { id: unique.id, public: K.deB64(unique.publique) } : null,
        contexte: { conversation: conv, deAppareil: m.appareil, pourAppareil: a.appareil, versionCle: chaine.versionCle },
        chaine: position,
        hasard,
      });
      await serveur.deposerEnveloppe({ conversation_id: conv, de_membre: compte, de_appareil: m.appareil, pour_membre: a.membre, pour_appareil: a.appareil, version_cle: chaine.versionCle, enveloppe: env });
      chaine.destinataires = [...chaine.destinataires, cleDest(a.membre, a.appareil)];
      if (enRetard) chaine.enRetard = chaine.enRetard.filter((x) => x !== a.membre);
      // Noté après chaque enveloppe : une panne au milieu ne renvoie pas deux fois, n'oublie personne
      await depot.enregistrerEnvoi(conv, chaine);
    }
    if (changeRetard && !manquants.length) await depot.enregistrerEnvoi(conv, chaine);
    // Un membre qui reçoit ma clé pour la première fois, en dehors du tout premier envoi : on le montre
    const nouveaux = premiereFois ? [] : [...new Set(manquants.map((a) => a.membre))].filter((x) => !dejaConnus.has(x) && !sansCles.includes(x) && !retardAvant.has(x));
    return { chaine, alertes: appareils.filter((a) => a.alerte).map((a) => a.membre), nouveaux };
  }

  /** Envoie un message. Il est rangé dans la base AVANT de partir : un plantage ne réutilise jamais un compteur. */
  async function envoyer(conv: string, contenu: K.Contenu, aNotifier = true): Promise<{ message: MessageLocal; alertes: string[]; nouveaux: string[] }> {
    const m = await assurerMoi();
    const { chaine, alertes, nouveaux } = await assurerChaine(conv);
    const id = uuid(hasard);
    const r = K.fermerMessage({
      moi: m.identite,
      enTete: { conversation: conv, auteur: compte, appareil: m.appareil, versionCle: chaine.versionCle, id },
      chaine: { cle: Uint8Array.from(chaine.cle), compteur: chaine.compteur },
      contenu,
      hasard,
    });
    const ligne: LigneMessage = {
      id, conversation_id: conv, auteur: compte, appareil: m.appareil, version_cle: chaine.versionCle,
      compteur: r.paquet.enTete.compteur, nonce: r.paquet.nonce, ferme: r.paquet.ferme, signature: r.paquet.signature, a_notifier: aNotifier,
    };
    const message: MessageLocal = {
      id, conversation: conv, auteur: compte, appareil: m.appareil, versionCle: chaine.versionCle, compteur: ligne.compteur,
      creeLe: new Date(maintenant()).toISOString(), contenu, signatureInterieure: '', etat: 'a_envoyer', paquet: ligne,
    };
    await depot.enregistrerEnvoi(conv, { ...chaine, cle: r.chaine.cle, compteur: r.chaine.compteur, nb: chaine.nb + 1 }, message);
    try {
      await serveur.deposerMessage(ligne);
      await depot.marquerEnvoye(id);
      message.etat = 'envoye';
    } catch { /* il repartira avec renvoyer() */ }
    return { message, alertes, nouveaux };
  }

  /** Renvoie les messages restés sur le téléphone faute de réseau */
  async function renvoyer(): Promise<number> {
    let n = 0;
    for (const x of await depot.aEnvoyer()) {
      if (!x.paquet) continue;
      try { await serveur.deposerMessage(x.paquet); await depot.marquerEnvoye(x.id); n++; }
      catch (e) {
        // Déjà arrivé sur le serveur (réponse perdue en route) : la contrainte d'unicité le refuse, c'est bon
        // Seulement si c'est bien CE message (même identifiant) : un autre conflit n'est pas une réussite
        if (/messages_fermes_pkey/i.test(String((e as Error)?.message ?? e))) { await depot.marquerEnvoye(x.id); n++; }
      }
    }
    return n;
  }

  /** Range les clés d'envoi reçues */
  async function recevoirEnveloppes(): Promise<{ rangees: number; refusees: number }> {
    const m = await assurerMoi();
    let rangees = 0, refusees = 0;
    for (const l of await serveur.mesEnveloppes()) {
      const contexte = { conversation: l.conversation_id, deAppareil: l.de_appareil, pourAppareil: l.pour_appareil, versionCle: l.version_cle };
      try {
        if (l.pour_appareil !== m.appareil) throw new Error('prekey_inconnue');
        const de = await appareilDe(l.de_membre);
        // Plus d'appareil actif connu pour l'expéditeur (il a changé de téléphone) : cette clé ne servira plus
        if (!de || de.appareil !== l.de_appareil) throw new Error('signature_invalide');
        // Relecture du 17 novembre 2026 : la signature d'abord. Une enveloppe fabriquée par un tiers
        // ne doit jamais faire effacer une prékey unique.
        if (!K.verifierEnveloppe(de.identite, contexte, l.enveloppe)) throw new Error('signature_invalide');
        const deja = await depot.chaineRecue(l.conversation_id, l.de_membre, l.de_appareil, l.version_cle);
        // Une clé déjà rangée pour cette version n'est jamais remplacée : une vieille enveloppe rejouée ne fait pas reculer la chaîne
        if (!deja) {
          const pk = await coffre.prekeySigneeParId(l.enveloppe.prekeySignee);
          if (!pk) throw new Error('prekey_inconnue');
          const pu = l.enveloppe.prekeyUnique != null ? await coffre.lirePrekeyUnique(l.enveloppe.prekeyUnique) : null;
          if (l.enveloppe.prekeyUnique != null && !pu) throw new Error('prekey_inconnue');
          const recue = K.ouvrirEnveloppe({ moi: m.identite, de: de.identite, prekeySignee: pk, prekeyUnique: pu, contexte, enveloppe: l.enveloppe });
          await depot.enregistrerReception(l.conversation_id, l.de_membre, l.de_appareil, l.version_cle, { ...recue, sautees: new Map() });
          // La prékey unique n'est oubliée qu'une fois la clé bien rangée
          if (pu) await coffre.oublierPrekeyUnique(pu.id);
        }
        rangees++;
        await serveur.rangerEnveloppe(l.id).catch(() => undefined);
      } catch (e) {
        // Refus définitif : l'enveloppe quitte le serveur. Panne (réseau, stockage) : elle reste pour le prochain essai.
        if (K.erreurDefinitive(e)) { refusees++; await serveur.rangerEnveloppe(l.id).catch(() => undefined); }
      }
    }
    return { rangees, refusees };
  }

  /** Ouvre un message du serveur. Rend null s'il doit attendre sa clé. */
  async function ouvrir(l: LigneMessage): Promise<MessageLocal | 'attente' | 'refuse' | 'deja'> {
    if (await depot.message(l.id)) return 'deja';
    const chaine = await depot.chaineRecue(l.conversation_id, l.auteur, l.appareil, l.version_cle);
    if (!chaine) return 'attente';
    const auteur = await appareilDe(l.auteur);
    if (!auteur || auteur.appareil !== l.appareil) return 'attente';
    try {
      const r = K.ouvrirMessage({ auteur: auteur.identite, chaine, paquet: { enTete: enTeteDe(l), nonce: l.nonce, ferme: l.ferme, signature: l.signature } });
      const message: MessageLocal = {
        id: l.id, conversation: l.conversation_id, auteur: l.auteur, appareil: l.appareil, versionCle: l.version_cle, compteur: l.compteur,
        creeLe: l.cree_le ?? new Date(maintenant()).toISOString(), contenu: r.contenu, signatureInterieure: r.signatureInterieure, etat: 'recu',
      };
      await depot.enregistrerReception(l.conversation_id, l.auteur, l.appareil, l.version_cle, r.chaine, message);
      return message;
    } catch (e) {
      if ((e as Error).message === 'deja_lu_ou_perdu') return 'deja';
      // Une panne de stockage n'est pas un refus : le message attend et sera réessayé
      return K.erreurDefinitive(e) ? 'refuse' : 'attente';
    }
  }

  /** Récupère les nouveaux messages d'une conversation, les range, et prévient le serveur qu'ils sont arrivés */
  async function recevoir(conv: string): Promise<Rapport> {
    await recevoirEnveloppes();
    const rapport: Rapport = { recus: [], enAttente: 0, refuses: 0, alertes: [] };
    // Relecture du 17 novembre 2026 : à deux, seul le contact épinglé peut écrire (le serveur ne peut ni ajouter ni remplacer quelqu'un)
    const autres = await autresMembres(conv);
    const c = await serveur.conversation(conv);
    if (c.type === 'direct' && autres[0]) {
      const pair = await depot.pairDirect(conv);
      if (!pair) await depot.noterPairDirect(conv, autres[0]);
      else if (pair !== autres[0]) throw new Error('membre_fantome');
    }
    const dernier0 = await depot.dernierRecu(conv);
    // Deux minutes de recouvrement : un message enregistré un peu en retard par le serveur n'est jamais raté
    // (les doublons sont écartés par l'identifiant)
    const depuis = dernier0 ? new Date(Date.parse(dernier0) - 120000).toISOString() : null;
    const lignes = await serveur.messagesDepuis(conv, depuis);
    for (const l of lignes) {
      if (l.auteur === compte) continue;
      if (!autres.includes(l.auteur)) { rapport.refuses++; continue; }
      const r = await ouvrir(l);
      if (r === 'attente') { await depot.mettreEnAttente(l); rapport.enAttente++; continue; }
      if (r === 'refuse') { rapport.refuses++; continue; }
      if (r !== 'deja') rapport.recus.push(r);
      await serveur.noterLivraison(l.id).catch(() => undefined);
    }
    const dernier = lignes.map((l) => l.cree_le).filter(Boolean).sort().pop();
    if (dernier) await depot.noterDernierRecu(conv, dernier);
    rapport.recus.push(...(await reprendreAttente()));
    // Quelqu'un attendait mes clés (il n'avait pas encore la nouvelle version) : s'il en a maintenant, il les reçoit
    const mienne = await depot.chaineEnvoi(conv);
    if (mienne?.enRetard.length) await assurerChaine(conv).catch(() => undefined);
    return rapport;
  }

  /** Les messages qui attendaient leur clé : on réessaie */
  async function reprendreAttente(): Promise<MessageLocal[]> {
    const ok: MessageLocal[] = [];
    for (const l of await depot.enAttente()) {
      const r = await ouvrir(l);
      if (r === 'attente') continue;
      await depot.retirerAttente(l.id);
      if (r !== 'refuse') await serveur.noterLivraison(l.id).catch(() => undefined);
      if (r !== 'refuse' && r !== 'deja') ok.push(r);
    }
    return ok;
  }

  /** Le code de 60 chiffres à comparer avec un contact (écran « Vérifier la sécurité ») */
  async function codeSecurite(membre: string): Promise<string | null> {
    const m = await assurerMoi();
    const a = await appareilDe(membre);
    if (!a) return null;
    return K.codeSecurite({ compte, identite: K.identitePublique(m.identite) }, { compte: membre, identite: a.identite });
  }

  /** Après avoir comparé le code : la conversation affiche « Vérifié » et l'alerte tombe */
  async function marquerVerifie(membre: string): Promise<void> {
    const v = await depot.cleVue(membre);
    if (v) await depot.enregistrerCleVue({ ...v, changee: false, verifie: true });
  }

  /** 18 novembre 2026 : signer un texte (l'offre d'un appel) avec la clé de ce téléphone */
  async function signer(texte: string): Promise<string> {
    const m = await assurerMoi();
    return K.signerTexte(m.identite, texte);
  }
  /** Vérifier qu'un texte vient bien de l'appareil épinglé de ce membre */
  async function verifier(membre: string, texte: string, signature: string): Promise<boolean> {
    const a = await appareilDe(membre);
    return !!a && K.verifierTexte(a.identite, texte, signature);
  }

  return { preparer, envoyer, renvoyer, recevoir, recevoirEnveloppes, reprendreAttente, codeSecurite, marquerVerifie, appareilDe, signer, verifier };
}

export type Service = ReturnType<typeof creerService>;
