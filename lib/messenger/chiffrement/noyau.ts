/**
 * lib/messenger/chiffrement/noyau.ts : le coeur du chiffrement de bout en bout d'Yoroi Chat
 *
 * 17 novembre 2026 (Houari) : phase 1 du plan (claude/INRO_messenger_chiffrement_plan_15nov2026.md).
 * Ce fichier ne fait que des calculs : pas de réseau, pas de stockage, rien de branché sur l'écran.
 * Il n'est utilisé par aucun écran tant que le reste de la phase 1 n'est pas prêt et vérifié.
 *
 * Pas de cryptographie inventée : assemblage des méthodes de Signal.
 * 1. Clés d'appareil : Ed25519 (signer) et X25519 (échanger), prékey signée chaque semaine.
 * 2. Enveloppe : X3DH simplifié (identité, éphémère, prékey signée, prékey unique), puis HKDF-SHA256,
 *    puis XChaCha20-Poly1305, le tout signé par l'expéditeur. Elle transporte une clé d'envoi.
 * 3. Messages : « Sender Keys ». La clé d'envoi avance d'un cran à chaque message (HMAC-SHA256),
 *    l'ancienne est oubliée. Chaque paquet est fermé par XChaCha20-Poly1305, avec l'en tête comme
 *    données associées, et signé (signature extérieure, plus une signature intérieure cachée
 *    dans le paquet, qui ne sert qu'aux signalements).
 *
 * Le hasard vient TOUJOURS de l'appelant (expo-crypto getRandomBytes dans l'app).
 * Jamais randomBytes ni randomPrivateKey de @noble : ils plantent sous Hermes (Sentry INRO-6).
 * La vérification scripts/chiffrement/verifier.ts refuse leur présence dans ce dossier.
 */
import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { ed25519, x25519 } from '@noble/curves/ed25519';
import { hkdf } from '@noble/hashes/hkdf';
import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';

export const VERSION_PROTOCOLE = 1;
/** Au delà, un message est refusé : protège contre un compteur gonflé exprès */
export const SAUT_MAX = 1000;

export type Hasard = (n: number) => Uint8Array;
export type PaireCles = { secret: Uint8Array; public: Uint8Array };
export type Identite = { signe: PaireCles; echange: PaireCles };
export type IdentitePublique = { signe: Uint8Array; echange: Uint8Array };
export type PrekeySignee = { id: number; paire: PaireCles; signature: Uint8Array };
export type PrekeySigneePublique = { id: number; public: Uint8Array; signature: Uint8Array };
export type PrekeyUnique = { id: number; paire: PaireCles };

/* ------------------------------------------------------------------ outils */

// UTF-8 écrit à la main : TextDecoder n'existe pas partout sous Hermes
export function versOctets(t: string): Uint8Array {
  const r: number[] = [];
  for (const ch of t) {
    const c = ch.codePointAt(0) as number;
    if (c < 0x80) r.push(c);
    else if (c < 0x800) r.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) r.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else r.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(r);
}
export function versTexte(o: Uint8Array): string {
  let s = '';
  for (let i = 0; i < o.length;) {
    const a = o[i];
    let c: number, n: number;
    if (a < 0x80) { c = a; n = 1; }
    else if (a >> 5 === 6) { c = ((a & 31) << 6) | (o[i + 1] & 63); n = 2; }
    else if (a >> 4 === 14) { c = ((a & 15) << 12) | ((o[i + 1] & 63) << 6) | (o[i + 2] & 63); n = 3; }
    else { c = ((a & 7) << 18) | ((o[i + 1] & 63) << 12) | ((o[i + 2] & 63) << 6) | (o[i + 3] & 63); n = 4; }
    s += String.fromCodePoint(c);
    i += n;
  }
  return s;
}

export function concat(...l: Uint8Array[]): Uint8Array {
  const n = l.reduce((a, x) => a + x.length, 0);
  const r = new Uint8Array(n);
  let i = 0;
  for (const x of l) { r.set(x, i); i += x.length; }
  return r;
}

export function egaux(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

/** Effacement au mieux : le JavaScript ne garantit pas qu'aucune copie ne reste */
export function oublier(...l: (Uint8Array | undefined | null)[]): void {
  for (const x of l) if (x) x.fill(0);
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function versB64(o: Uint8Array): string {
  let s = '';
  for (let i = 0; i < o.length; i += 3) {
    const a = o[i], b = o[i + 1], c = o[i + 2];
    s += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    s += b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    s += c === undefined ? '=' : B64[c & 63];
  }
  return s;
}
export function deB64(s: string): Uint8Array {
  const propre = s.replace(/=+$/, '');
  if (/[^A-Za-z0-9+/]/.test(propre)) throw new Error('b64_invalide');
  const r: number[] = [];
  let tampon = 0, bits = 0;
  for (const ch of propre) {
    tampon = (tampon << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) { bits -= 8; r.push((tampon >> bits) & 255); }
  }
  return Uint8Array.from(r);
}

function hasardSur(hasard: Hasard, n: number): Uint8Array {
  const o = hasard(n);
  if (!(o instanceof Uint8Array) || o.length !== n) throw new Error('hasard_invalide');
  // Un hasard tout à zéro trahit une source cassée : on refuse plutôt que de fabriquer une clé faible
  if (o.every((x) => x === 0)) throw new Error('hasard_invalide');
  return o;
}

/** Données associées : une chaîne d'étiquettes dans un ordre fixe, chacune préfixée par sa longueur */
function canon(etiquette: string, champs: (string | number | Uint8Array)[]): Uint8Array {
  const morceaux: Uint8Array[] = [versOctets(etiquette)];
  for (const c of champs) {
    const o = c instanceof Uint8Array ? c : versOctets(String(c));
    const l = new Uint8Array(4);
    new DataView(l.buffer).setUint32(0, o.length);
    morceaux.push(l, o);
  }
  return concat(...morceaux);
}

/* ------------------------------------------------------------------ clés d'appareil */

export function genererIdentite(hasard: Hasard): Identite {
  const s = hasardSur(hasard, 32);
  const e = hasardSur(hasard, 32);
  return {
    signe: { secret: s, public: ed25519.getPublicKey(s) },
    echange: { secret: e, public: x25519.getPublicKey(e) },
  };
}

/** Refait une identité à partir de ses deux secrets (lus dans le coffre) */
export function identiteDepuis(secretSigne: Uint8Array, secretEchange: Uint8Array): Identite {
  return { signe: { secret: secretSigne, public: ed25519.getPublicKey(secretSigne) }, echange: paireEchangeDepuis(secretEchange) };
}

export function paireEchangeDepuis(secret: Uint8Array): PaireCles {
  return { secret, public: x25519.getPublicKey(secret) };
}

export const identitePublique = (i: Identite): IdentitePublique => ({ signe: i.signe.public, echange: i.echange.public });

function genererPaireEchange(hasard: Hasard): PaireCles {
  const s = hasardSur(hasard, 32);
  return { secret: s, public: x25519.getPublicKey(s) };
}

export function genererPrekeySignee(identite: Identite, id: number, hasard: Hasard): PrekeySignee {
  const paire = genererPaireEchange(hasard);
  const signature = ed25519.sign(canon('INRO-PREKEY', [VERSION_PROTOCOLE, id, identite.echange.public, paire.public]), identite.signe.secret);
  return { id, paire, signature };
}

export function verifierPrekeySignee(ident: IdentitePublique, pk: PrekeySigneePublique): boolean {
  try {
    return ed25519.verify(pk.signature, canon('INRO-PREKEY', [VERSION_PROTOCOLE, pk.id, ident.echange, pk.public]), ident.signe);
  } catch { return false; }
}

export function genererPrekeysUniques(premierId: number, nombre: number, hasard: Hasard): PrekeyUnique[] {
  return Array.from({ length: nombre }, (_, i) => ({ id: premierId + i, paire: genererPaireEchange(hasard) }));
}

/* ------------------------------------------------------------------ enveloppes (clé d'envoi) */

export type ContexteEnveloppe = {
  conversation: string;
  deAppareil: string;
  pourAppareil: string;
  versionCle: number;
};

export type Enveloppe = {
  v: number;
  prekeySignee: number;
  prekeyUnique: number | null;
  ephemere: string;
  nonce: string;
  ferme: string;
  signature: string;
};

function enTeteEnveloppe(ctx: ContexteEnveloppe, prekeySignee: number, prekeyUnique: number | null, eph: Uint8Array): Uint8Array {
  return canon('INRO-ENV', [VERSION_PROTOCOLE, ctx.conversation, ctx.deAppareil, ctx.pourAppareil, ctx.versionCle, prekeySignee, prekeyUnique ?? -1, eph]);
}

function cleEnveloppe(dhs: Uint8Array[]): Uint8Array {
  const ikm = concat(new Uint8Array(32).fill(0xff), ...dhs);
  const k = hkdf(sha256, ikm, new Uint8Array(32), versOctets('INRO-ENV-v1'), 32);
  oublier(ikm, ...dhs);
  return k;
}

/** Ferme une clé d'envoi pour un seul appareil destinataire */
export function fermerEnveloppe(p: {
  moi: Identite;
  pour: IdentitePublique;
  prekeySignee: PrekeySigneePublique;
  prekeyUnique?: { id: number; public: Uint8Array } | null;
  contexte: ContexteEnveloppe;
  /** La clé d'envoi à sa position du moment : un nouveau membre ne reçoit jamais les anciennes */
  chaine: Chaine;
  hasard: Hasard;
}): Enveloppe {
  if (p.chaine.cle.length !== 32 || !Number.isInteger(p.chaine.compteur) || p.chaine.compteur < 0) throw new Error('cle_invalide');
  if (!verifierPrekeySignee(p.pour, p.prekeySignee)) throw new Error('prekey_invalide');
  const eph = genererPaireEchange(p.hasard);
  const dhs = [
    x25519.getSharedSecret(p.moi.echange.secret, p.prekeySignee.public),
    x25519.getSharedSecret(eph.secret, p.pour.echange),
    x25519.getSharedSecret(eph.secret, p.prekeySignee.public),
  ];
  if (p.prekeyUnique) dhs.push(x25519.getSharedSecret(eph.secret, p.prekeyUnique.public));
  const k = cleEnveloppe(dhs);
  oublier(eph.secret);
  const idUnique = p.prekeyUnique?.id ?? null;
  const ad = enTeteEnveloppe(p.contexte, p.prekeySignee.id, idUnique, eph.public);
  const nonce = hasardSur(p.hasard, 24);
  const position = new Uint8Array(4);
  new DataView(position.buffer).setUint32(0, p.chaine.compteur);
  const clair = concat(p.chaine.cle, position);
  const ferme = xchacha20poly1305(k, nonce, ad).encrypt(clair);
  oublier(k, clair);
  const signature = ed25519.sign(concat(ad, nonce, ferme), p.moi.signe.secret);
  return {
    v: VERSION_PROTOCOLE,
    prekeySignee: p.prekeySignee.id,
    prekeyUnique: idUnique,
    ephemere: versB64(eph.public),
    nonce: versB64(nonce),
    ferme: versB64(ferme),
    signature: versB64(signature),
  };
}

/**
 * Vérifie la signature d'une enveloppe SANS toucher aux prékeys (relecture du 17 novembre 2026) :
 * une enveloppe fabriquée par un tiers ne doit jamais faire effacer une prékey unique.
 */
export function verifierEnveloppe(de: IdentitePublique, contexte: ContexteEnveloppe, e: Enveloppe): boolean {
  try {
    if (e.v !== VERSION_PROTOCOLE) return false;
    const ad = enTeteEnveloppe(contexte, e.prekeySignee, e.prekeyUnique ?? null, deB64(e.ephemere));
    return ed25519.verify(deB64(e.signature), concat(ad, deB64(e.nonce), deB64(e.ferme)), de.signe);
  } catch { return false; }
}

/** Erreurs définitives : le paquet ne s'ouvrira jamais. Les autres (réseau, stockage) méritent un nouvel essai. */
export function erreurDefinitive(e: unknown): boolean {
  const m = String((e as Error)?.message ?? e);
  return /signature_invalide|version_inconnue|paquet_invalide|saut_trop_grand|cle_invalide|deja_lu_ou_perdu|prekey_inconnue|invalid tag|b64_invalide|Unexpected token|JSON/.test(m);
}

/** Ouvre une enveloppe reçue. Lance une erreur si quoi que ce soit ne colle pas. */
export function ouvrirEnveloppe(p: {
  moi: Identite;
  de: IdentitePublique;
  prekeySignee: PrekeySignee;
  prekeyUnique?: PrekeyUnique | null;
  contexte: ContexteEnveloppe;
  enveloppe: Enveloppe;
}): Chaine {
  const e = p.enveloppe;
  if (e.v !== VERSION_PROTOCOLE) throw new Error('version_inconnue');
  if (e.prekeySignee !== p.prekeySignee.id) throw new Error('prekey_inconnue');
  if ((e.prekeyUnique ?? null) !== (p.prekeyUnique?.id ?? null)) throw new Error('prekey_inconnue');
  const eph = deB64(e.ephemere);
  const nonce = deB64(e.nonce);
  const ferme = deB64(e.ferme);
  const ad = enTeteEnveloppe(p.contexte, e.prekeySignee, e.prekeyUnique ?? null, eph);
  let signee = false;
  try { signee = ed25519.verify(deB64(e.signature), concat(ad, nonce, ferme), p.de.signe); } catch { signee = false; }
  if (!signee) throw new Error('signature_invalide');
  const dhs = [
    x25519.getSharedSecret(p.prekeySignee.paire.secret, p.de.echange),
    x25519.getSharedSecret(p.moi.echange.secret, eph),
    x25519.getSharedSecret(p.prekeySignee.paire.secret, eph),
  ];
  if (p.prekeyUnique) dhs.push(x25519.getSharedSecret(p.prekeyUnique.paire.secret, eph));
  const k = cleEnveloppe(dhs);
  try {
    const clair = xchacha20poly1305(k, nonce, ad).decrypt(ferme);
    if (clair.length !== 36) throw new Error('cle_invalide');
    const compteur = new DataView(clair.buffer, clair.byteOffset + 32, 4).getUint32(0);
    const cle = clair.slice(0, 32);
    oublier(clair);
    return { cle, compteur };
  } finally { oublier(k); }
}

/* ------------------------------------------------------------------ chaîne d'envoi */

export type Chaine = { cle: Uint8Array; compteur: number };

export function nouvelleChaine(hasard: Hasard): Chaine {
  return { cle: hasardSur(hasard, 32), compteur: 0 };
}

/** Un cran : la clé du message, et la clé de chaîne suivante. L'ancienne est effacée. */
export function avancer(c: Chaine): { cleMessage: Uint8Array; compteur: number; suivante: Chaine } {
  const cleMessage = hmac(sha256, c.cle, Uint8Array.of(1));
  const suivante = { cle: hmac(sha256, c.cle, Uint8Array.of(2)), compteur: c.compteur + 1 };
  const compteur = c.compteur;
  oublier(c.cle);
  return { cleMessage, compteur, suivante };
}

/* ------------------------------------------------------------------ messages */

export type EnTeteMessage = {
  v: number;
  conversation: string;
  auteur: string;
  appareil: string;
  versionCle: number;
  compteur: number;
  id: string;
};

export type PaquetMessage = { enTete: EnTeteMessage; nonce: string; ferme: string; signature: string };

const enTeteOctets = (h: EnTeteMessage) => canon('INRO-MSG', [h.v, h.conversation, h.auteur, h.appareil, h.versionCle, h.compteur, h.id]);

/** Paliers de taille : un wizz ne se distingue pas d'un mot, un long texte reste dans un palier */
const PALIERS = [512, 2048, 8192, 32768, 131072, 262144];
function rembourrer(o: Uint8Array): Uint8Array {
  const total = o.length + 4;
  const palier = PALIERS.find((p) => p >= total) ?? Math.ceil(total / 262144) * 262144;
  const r = new Uint8Array(palier);
  new DataView(r.buffer).setUint32(0, o.length);
  r.set(o, 4);
  return r;
}
function deRembourrer(r: Uint8Array): Uint8Array {
  if (r.length < 4) throw new Error('paquet_invalide');
  const n = new DataView(r.buffer, r.byteOffset, r.byteLength).getUint32(0);
  if (n > r.length - 4) throw new Error('paquet_invalide');
  return r.slice(4, 4 + n);
}

/** Le contenu du message (texte, type, données) : n'importe quel objet JSON */
export type Contenu = Record<string, unknown>;

export function fermerMessage(p: { moi: Identite; enTete: Omit<EnTeteMessage, 'v' | 'compteur'>; chaine: Chaine; contenu: Contenu; hasard: Hasard }): { paquet: PaquetMessage; chaine: Chaine } {
  const { cleMessage, compteur, suivante } = avancer(p.chaine);
  const enTete: EnTeteMessage = { v: VERSION_PROTOCOLE, ...p.enTete, compteur };
  const ad = enTeteOctets(enTete);
  const texte = versOctets(JSON.stringify(p.contenu));
  // Signature intérieure : prouve le contenu lors d'un signalement, invisible du serveur
  const interieure = ed25519.sign(concat(ad, texte), p.moi.signe.secret);
  const clair = rembourrer(versOctets(JSON.stringify({ c: p.contenu, s: versB64(interieure) })));
  const nonce = hasardSur(p.hasard, 24);
  const ferme = xchacha20poly1305(cleMessage, nonce, ad).encrypt(clair);
  oublier(cleMessage, clair);
  const signature = ed25519.sign(concat(ad, nonce, ferme), p.moi.signe.secret);
  return { paquet: { enTete, nonce: versB64(nonce), ferme: versB64(ferme), signature: versB64(signature) }, chaine: suivante };
}

export type ChaineRecue = Chaine & { sautees: Map<number, Uint8Array> };

/**
 * Ouvre un message reçu. Gère le désordre : les clés des messages sautés sont gardées
 * (au plus SAUT_MAX d'un coup). Rend la chaîne mise à jour, à enregistrer avec le message.
 */
export function ouvrirMessage(p: { auteur: IdentitePublique; chaine: ChaineRecue; paquet: PaquetMessage }): { contenu: Contenu; signatureInterieure: string; chaine: ChaineRecue } {
  const h = p.paquet.enTete;
  if (h.v !== VERSION_PROTOCOLE) throw new Error('version_inconnue');
  if (!Number.isInteger(h.compteur) || h.compteur < 0) throw new Error('paquet_invalide');
  const ad = enTeteOctets(h);
  const nonce = deB64(p.paquet.nonce);
  const ferme = deB64(p.paquet.ferme);
  let signee = false;
  try { signee = ed25519.verify(deB64(p.paquet.signature), concat(ad, nonce, ferme), p.auteur.signe); } catch { signee = false; }
  if (!signee) throw new Error('signature_invalide');

  const sautees = new Map(p.chaine.sautees);
  let chaine: Chaine = { cle: p.chaine.cle, compteur: p.chaine.compteur };
  let cleMessage: Uint8Array | undefined;
  if (h.compteur < chaine.compteur) {
    cleMessage = sautees.get(h.compteur);
    if (!cleMessage) throw new Error('deja_lu_ou_perdu');
    sautees.delete(h.compteur);
  } else {
    if (h.compteur - chaine.compteur > SAUT_MAX) throw new Error('saut_trop_grand');
    while (chaine.compteur < h.compteur) {
      const a = avancer({ cle: Uint8Array.from(chaine.cle), compteur: chaine.compteur });
      sautees.set(a.compteur, a.cleMessage);
      chaine = a.suivante;
    }
    const a = avancer({ cle: Uint8Array.from(chaine.cle), compteur: chaine.compteur });
    cleMessage = a.cleMessage;
    chaine = a.suivante;
  }
  // On ne garde pas indéfiniment les clés sautées : les plus anciennes partent d'abord
  while (sautees.size > 2 * SAUT_MAX) {
    const plusVieux = Math.min(...sautees.keys());
    oublier(sautees.get(plusVieux));
    sautees.delete(plusVieux);
  }
  let clair: Uint8Array;
  try { clair = xchacha20poly1305(cleMessage, nonce, ad).decrypt(ferme); }
  finally { oublier(cleMessage); }
  const brut = JSON.parse(versTexte(deRembourrer(clair))) as { c: Contenu; s: string };
  oublier(clair);
  return { contenu: brut.c, signatureInterieure: brut.s, chaine: { ...chaine, sautees } };
}

/** Pour un signalement : vérifie qu'un contenu a bien été écrit par cet auteur, avec cet en tête */
export function verifierSignatureInterieure(auteur: IdentitePublique, enTete: EnTeteMessage, contenu: Contenu, signature: string): boolean {
  try {
    return ed25519.verify(deB64(signature), concat(enTeteOctets(enTete), versOctets(JSON.stringify(contenu))), auteur.signe);
  } catch { return false; }
}

/* ------------------------------------------------------------------ appels (18 novembre 2026) */

/** Signe un texte quelconque (l'offre d'un appel, qui contient l'empreinte du chiffrement du son) */
export function signerTexte(moi: Identite, texte: string): string {
  return versB64(ed25519.sign(concat(versOctets('INRO-APPEL-v1|'), versOctets(texte)), moi.signe.secret));
}
export function verifierTexte(de: IdentitePublique, texte: string, signature: string): boolean {
  try { return ed25519.verify(deB64(signature), concat(versOctets('INRO-APPEL-v1|'), versOctets(texte)), de.signe); }
  catch { return false; }
}

/* ------------------------------------------------------------------ vérifier la sécurité */

/** Code de 60 chiffres à comparer entre deux personnes (même ordre des deux côtés) */
export function codeSecurite(a: { compte: string; identite: IdentitePublique }, b: { compte: string; identite: IdentitePublique }): string {
  const moitie = (x: { compte: string; identite: IdentitePublique }) => {
    let h = sha256(concat(versOctets('INRO-SECU-v1'), versOctets(x.compte), x.identite.signe, x.identite.echange));
    for (let i = 0; i < 5200; i++) h = sha256(concat(h, x.identite.signe));
    let s = '';
    for (let i = 0; i < 6; i++) {
      const n = ((h[i * 5] * 2 ** 32) + (h[i * 5 + 1] << 24 >>> 0) + (h[i * 5 + 2] << 16) + (h[i * 5 + 3] << 8) + h[i * 5 + 4]) % 100000;
      s += String(n).padStart(5, '0');
    }
    return s;
  };
  const [p, q] = [a, b].sort((x, y) => (x.compte < y.compte ? -1 : 1));
  return moitie(p) + moitie(q);
}
