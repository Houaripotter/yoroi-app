/**
 * Sauvegarde en ligne chiffrée (5 décembre 2026) : le chiffrement, de bout en bout.
 *
 * Le serveur ne reçoit qu'un fichier illisible. Tout est chiffré sur le téléphone, avant l'envoi.
 *
 * Deux secrets, tous deux tirés au hasard sur le téléphone :
 *  - la clé des données K (256 bits) chiffre la sauvegarde, en AES 256 GCM (chiffrement authentifié) ;
 *  - le code de récupération R (160 bits, 32 caractères) n'est jamais envoyé. Il sert à envelopper K :
 *    chaque fichier porte K chiffrée par une clé tirée de R (HKDF SHA 256). Sur un nouveau téléphone,
 *    le code seul suffit à rouvrir la sauvegarde. 160 bits au hasard : impossible à deviner, pas besoin
 *    d'une dérivation lente.
 *
 * Format du fichier, version 1 (tout est en octets) :
 *   0..3     « YRSV »
 *   4        version du format (1)
 *   5..12    empreinte de K (8 octets, HMAC SHA 256) : distingue « mauvaise clé » de « fichier modifié »
 *   13..28   sel de l'enveloppe (16)
 *   29..40   nonce de l'enveloppe (12)
 *   41..88   K enveloppée (32 octets chiffrés + 16 d'étiquette)
 *   89..100  nonce des données (12)
 *   101..    données chiffrées + étiquette (16)
 * L'enveloppe authentifie les octets 0..28 ; les données authentifient tout l'en tête (0..100).
 * Changer un seul octet, n'importe où, fait refuser le fichier.
 *
 * Le moteur AES GCM est injecté : sur le téléphone, expo-crypto (CryptoKit sur iPhone, javax.crypto sur Android,
 * déjà dans l'app, aucun module natif ajouté) ; dans les tests, WebCrypto de Node. Même algorithme, même format.
 * HKDF et HMAC passent par crypto-js (déjà dans l'app) : ils ne touchent que quelques octets.
 */
import CryptoJS from 'crypto-js';

export const VERSION_FORMAT = 1;
export const MAGIE = [0x59, 0x52, 0x53, 0x56]; // « YRSV »
export const TAILLE_CLE = 32;
export const TAILLE_CODE = 20;
const TAILLE_EMPREINTE = 8;
const TAILLE_SEL = 16;
const TAILLE_NONCE = 12;
const TAILLE_ETIQUETTE = 16;
const POS_EMPREINTE = 5;
const POS_SEL = POS_EMPREINTE + TAILLE_EMPREINTE; // 13
const POS_NONCE_ENV = POS_SEL + TAILLE_SEL; // 29
const POS_CLE_ENV = POS_NONCE_ENV + TAILLE_NONCE; // 41
const POS_NONCE_DONNEES = POS_CLE_ENV + TAILLE_CLE + TAILLE_ETIQUETTE; // 89
export const TAILLE_ENTETE = POS_NONCE_DONNEES + TAILLE_NONCE; // 101

const INFO_ENVELOPPE = 'yoroi sauvegarde en ligne v1 enveloppe';
const INFO_EMPREINTE = 'yoroi sauvegarde en ligne v1 empreinte';

/** AES 256 GCM, nonce de 12 octets, étiquette de 16 octets, données associées (AAD) */
export interface MoteurAes {
  aleatoire(n: number): Uint8Array;
  /** renvoie le texte chiffré suivi de l'étiquette */
  chiffrer(cle: Uint8Array, nonce: Uint8Array, clair: Uint8Array, aad: Uint8Array): Promise<Uint8Array>;
  /** lève une erreur si l'étiquette ne correspond pas */
  dechiffrer(cle: Uint8Array, nonce: Uint8Array, chiffreEtEtiquette: Uint8Array, aad: Uint8Array): Promise<Uint8Array>;
}

export type CodeErreurChiffrement = 'format_inconnu' | 'version_future' | 'trop_court' | 'mauvaise_cle' | 'mauvais_code' | 'altere';

export class ErreurChiffrement extends Error {
  code: CodeErreurChiffrement;
  constructor(code: CodeErreurChiffrement) {
    super(code);
    this.code = code;
  }
}

// ---------------------------------------------------------------------------------------------
// Le moteur du téléphone : expo-crypto (chargé à la demande, rien ne s'exécute tant que la sauvegarde en ligne est éteinte)
// ---------------------------------------------------------------------------------------------
export function moteurExpo(): MoteurAes {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const C = require('expo-crypto') as typeof import('expo-crypto');
  return {
    aleatoire: (n) => C.getRandomBytes(n),
    async chiffrer(cle, nonce, clair, aad) {
      const k = await C.AESEncryptionKey.import(cle);
      const scelle = await C.aesEncryptAsync(clair, k, { nonce: { bytes: nonce }, additionalData: aad, tagLength: TAILLE_ETIQUETTE });
      return await scelle.ciphertext({ includeTag: true, encoding: 'bytes' });
    },
    async dechiffrer(cle, nonce, chiffreEtEtiquette, aad) {
      const k = await C.AESEncryptionKey.import(cle);
      const scelle = C.AESSealedData.fromParts(nonce, chiffreEtEtiquette, TAILLE_ETIQUETTE);
      return await C.aesDecryptAsync(scelle, k, { additionalData: aad });
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Octets, UTF 8, base64
// ---------------------------------------------------------------------------------------------
export function concat(...parts: Uint8Array[]): Uint8Array {
  const n = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(n);
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

export function egaux(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

/** UTF 8 écrit à la main (repli si TextEncoder manque) */
export function utf8VersOctetsManuel(s: string): Uint8Array {
  const out = new Uint8Array(s.length * 3);
  let j = 0;
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) {
        c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
        i++;
      }
    }
    if (c < 0x80) out[j++] = c;
    else if (c < 0x800) {
      out[j++] = 0xc0 | (c >> 6);
      out[j++] = 0x80 | (c & 63);
    } else if (c < 0x10000) {
      out[j++] = 0xe0 | (c >> 12);
      out[j++] = 0x80 | ((c >> 6) & 63);
      out[j++] = 0x80 | (c & 63);
    } else {
      out[j++] = 0xf0 | (c >> 18);
      out[j++] = 0x80 | ((c >> 12) & 63);
      out[j++] = 0x80 | ((c >> 6) & 63);
      out[j++] = 0x80 | (c & 63);
    }
  }
  return out.slice(0, j);
}

/** Décodage UTF 8 à la main (repli si TextDecoder manque) */
export function octetsVersUtf8Manuel(b: Uint8Array): string {
  const morceaux: string[] = [];
  let codes: number[] = [];
  let i = 0;
  while (i < b.length) {
    const x = b[i++];
    let c: number;
    if (x < 0x80) c = x;
    else if (x < 0xe0) c = ((x & 31) << 6) | (b[i++] & 63);
    else if (x < 0xf0) c = ((x & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else c = ((x & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    if (c > 0xffff) {
      c -= 0x10000;
      codes.push(0xd800 + (c >> 10), 0xdc00 + (c & 1023));
    } else codes.push(c);
    if (codes.length >= 8192) {
      morceaux.push(String.fromCharCode(...codes));
      codes = [];
    }
  }
  if (codes.length) morceaux.push(String.fromCharCode(...codes));
  return morceaux.join('');
}

export function utf8VersOctets(s: string): Uint8Array {
  const TE = (globalThis as { TextEncoder?: typeof TextEncoder }).TextEncoder;
  return TE ? new TE().encode(s) : utf8VersOctetsManuel(s);
}

export function octetsVersUtf8(b: Uint8Array): string {
  const TD = (globalThis as { TextDecoder?: typeof TextDecoder }).TextDecoder;
  if (TD) {
    try {
      return new TD('utf-8', { fatal: true }).decode(b);
    } catch {
      // on retombe sur le décodage écrit à la main
    }
  }
  return octetsVersUtf8Manuel(b);
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Octets vers base64 : par btoa (natif dans Hermes) quand il existe, sinon à la main */
export function versBase64(b: Uint8Array): string {
  const btoaGlobal = (globalThis as { btoa?: (s: string) => string }).btoa;
  if (btoaGlobal) {
    try {
      const morceaux: string[] = [];
      // par blocs de 3 × 10 922 octets : chaque bloc donne un base64 complet, sans « = » au milieu
      const BLOC = 32766;
      for (let i = 0; i < b.length; i += BLOC) {
        morceaux.push(btoaGlobal(String.fromCharCode.apply(null, Array.from(b.subarray(i, i + BLOC)))));
      }
      return morceaux.join('');
    } catch {
      // on retombe sur la version écrite à la main
    }
  }
  return versBase64Manuel(b);
}

export function versBase64Manuel(b: Uint8Array): string {
  const morceaux: string[] = [];
  let ligne = '';
  let i = 0;
  for (; i + 2 < b.length; i += 3) {
    const n = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
    ligne += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
    if (ligne.length >= 16384) {
      morceaux.push(ligne);
      ligne = '';
    }
  }
  const reste = b.length - i;
  if (reste === 1) {
    const n = b[i] << 16;
    ligne += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + '==';
  } else if (reste === 2) {
    const n = (b[i] << 16) | (b[i + 1] << 8);
    ligne += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + '=';
  }
  morceaux.push(ligne);
  return morceaux.join('');
}

const B64_TABLE = (() => {
  const t = new Uint8Array(128).fill(255);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

/** Base64 vers octets (plusieurs Mo : table de correspondance, pas de chaîne intermédiaire) */
/** Base64 vers octets : par atob (natif dans Hermes) quand il existe, sinon à la main */
export function depuisBase64(s: string): Uint8Array {
  const atobGlobal = (globalThis as { atob?: (s: string) => string }).atob;
  if (atobGlobal) {
    try {
      const bin = atobGlobal(s.replace(/[^A-Za-z0-9+/=]/g, ''));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    } catch {
      // on retombe sur la version écrite à la main
    }
  }
  return depuisBase64Manuel(s);
}

export function depuisBase64Manuel(s: string): Uint8Array {
  const out = new Uint8Array(Math.floor((s.length * 3) / 4) + 3);
  let j = 0;
  let acc = 0;
  let bits = 0;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    const v = code < 128 ? B64_TABLE[code] : 255;
    if (v === 255) continue; // « = », retours à la ligne, espaces
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[j++] = (acc >> bits) & 255;
    }
    acc &= 0xffff;
  }
  return out.slice(0, j);
}

// ---------------------------------------------------------------------------------------------
// HMAC et HKDF SHA 256 (RFC 5869), par crypto-js
// ---------------------------------------------------------------------------------------------
function versMots(b: Uint8Array): CryptoJS.lib.WordArray {
  const mots: number[] = [];
  for (let i = 0; i < b.length; i++) mots[i >>> 2] |= b[i] << (24 - (i % 4) * 8);
  return CryptoJS.lib.WordArray.create(mots, b.length);
}

function depuisMots(w: CryptoJS.lib.WordArray): Uint8Array {
  const out = new Uint8Array(w.sigBytes);
  for (let i = 0; i < w.sigBytes; i++) out[i] = (w.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 255;
  return out;
}

export function hmacSha256(cle: Uint8Array, message: Uint8Array): Uint8Array {
  return depuisMots(CryptoJS.HmacSHA256(versMots(message), versMots(cle)));
}

export function hkdfSha256(ikm: Uint8Array, sel: Uint8Array, info: Uint8Array, longueur: number): Uint8Array {
  const prk = hmacSha256(sel.length ? sel : new Uint8Array(32), ikm);
  const out = new Uint8Array(longueur);
  let t = new Uint8Array(0);
  let pos = 0;
  for (let i = 1; pos < longueur; i++) {
    t = new Uint8Array(hmacSha256(prk, concat(t, info, new Uint8Array([i]))));
    out.set(t.slice(0, Math.min(t.length, longueur - pos)), pos);
    pos += t.length;
  }
  return out;
}

export function empreinteCle(cle: Uint8Array): Uint8Array {
  return hmacSha256(cle, utf8VersOctets(INFO_EMPREINTE)).slice(0, TAILLE_EMPREINTE);
}

// ---------------------------------------------------------------------------------------------
// Le code de récupération : 20 octets, en base32 de Crockford (pas de I, L, O, U), 8 groupes de 4
// ---------------------------------------------------------------------------------------------
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function formaterCode(octets: Uint8Array): string {
  let bits = 0;
  let valeur = 0;
  let s = '';
  for (const o of octets) {
    valeur = (valeur << 8) | o;
    bits += 8;
    while (bits >= 5) {
      s += B32[(valeur >>> (bits - 5)) & 31];
      bits -= 5;
    }
    valeur &= (1 << bits) - 1;
  }
  if (bits > 0) s += B32[(valeur << (5 - bits)) & 31];
  return (s.match(/.{1,4}/g) ?? []).join(' ');
}

/** Le code tapé ou collé : majuscules, sans espace ni ponctuation, O lu 0, I et L lus 1. null si illisible. */
export function lireCode(saisie: string): Uint8Array | null {
  const s = saisie
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  if (s.length !== 32) return null;
  const out: number[] = [];
  let bits = 0;
  let valeur = 0;
  for (const ch of s) {
    const v = B32.indexOf(ch);
    if (v < 0) return null;
    valeur = (valeur << 5) | v;
    bits += 5;
    if (bits >= 8) {
      out.push((valeur >>> (bits - 8)) & 255);
      bits -= 8;
    }
    valeur &= (1 << bits) - 1;
  }
  return out.length === TAILLE_CODE ? new Uint8Array(out) : null;
}

// ---------------------------------------------------------------------------------------------
// Sceller et ouvrir
// ---------------------------------------------------------------------------------------------
export interface Entete {
  version: number;
  empreinte: Uint8Array;
}

/** Lit et vérifie l'en tête, sans rien déchiffrer */
export function lireEntete(fichier: Uint8Array): Entete {
  if (fichier.length < 4 || MAGIE.some((m, i) => fichier[i] !== m)) throw new ErreurChiffrement('format_inconnu');
  if (fichier.length < 5) throw new ErreurChiffrement('trop_court');
  const version = fichier[4];
  if (version > VERSION_FORMAT) throw new ErreurChiffrement('version_future');
  if (version !== 1) throw new ErreurChiffrement('format_inconnu');
  if (fichier.length < TAILLE_ENTETE + TAILLE_ETIQUETTE) throw new ErreurChiffrement('trop_court');
  return { version, empreinte: fichier.slice(POS_EMPREINTE, POS_SEL) };
}

function cleEnveloppe(code: Uint8Array, sel: Uint8Array): Uint8Array {
  return hkdfSha256(code, sel, utf8VersOctets(INFO_ENVELOPPE), TAILLE_CLE);
}

/** Chiffre la sauvegarde avec K, et y joint K enveloppée par le code de récupération */
export async function sceller(m: MoteurAes, cle: Uint8Array, code: Uint8Array, clair: Uint8Array): Promise<Uint8Array> {
  if (cle.length !== TAILLE_CLE || code.length !== TAILLE_CODE) throw new Error('cle_ou_code_invalide');
  const sel = m.aleatoire(TAILLE_SEL);
  const nonceEnv = m.aleatoire(TAILLE_NONCE);
  const nonceDonnees = m.aleatoire(TAILLE_NONCE);
  const debut = concat(new Uint8Array(MAGIE), new Uint8Array([VERSION_FORMAT]), empreinteCle(cle), sel);
  const enveloppe = await m.chiffrer(cleEnveloppe(code, sel), nonceEnv, cle, debut);
  const entete = concat(debut, nonceEnv, enveloppe, nonceDonnees);
  if (entete.length !== TAILLE_ENTETE) throw new Error('entete_invalide');
  const donnees = await m.chiffrer(cle, nonceDonnees, clair, entete);
  return concat(entete, donnees);
}

async function ouvrirDonnees(m: MoteurAes, cle: Uint8Array, fichier: Uint8Array): Promise<Uint8Array> {
  const entete = fichier.slice(0, TAILLE_ENTETE);
  try {
    return await m.dechiffrer(cle, fichier.slice(POS_NONCE_DONNEES, TAILLE_ENTETE), fichier.slice(TAILLE_ENTETE), entete);
  } catch {
    throw new ErreurChiffrement('altere');
  }
}

/** Ouvre avec la clé gardée sur ce téléphone */
export async function ouvrirAvecCle(m: MoteurAes, cle: Uint8Array, fichier: Uint8Array): Promise<Uint8Array> {
  const e = lireEntete(fichier);
  if (!egaux(e.empreinte, empreinteCle(cle))) throw new ErreurChiffrement('mauvaise_cle');
  return ouvrirDonnees(m, cle, fichier);
}

/** Sur un nouveau téléphone : retrouve K grâce au code de récupération, puis ouvre */
export async function ouvrirAvecCode(m: MoteurAes, code: Uint8Array, fichier: Uint8Array): Promise<{ cle: Uint8Array; clair: Uint8Array }> {
  const e = lireEntete(fichier);
  const sel = fichier.slice(POS_SEL, POS_NONCE_ENV);
  let cle: Uint8Array;
  try {
    cle = await m.dechiffrer(cleEnveloppe(code, sel), fichier.slice(POS_NONCE_ENV, POS_CLE_ENV), fichier.slice(POS_CLE_ENV, POS_NONCE_DONNEES), fichier.slice(0, POS_NONCE_ENV));
  } catch {
    throw new ErreurChiffrement('mauvais_code');
  }
  if (cle.length !== TAILLE_CLE || !egaux(e.empreinte, empreinteCle(cle))) throw new ErreurChiffrement('altere');
  return { cle, clair: await ouvrirDonnees(m, cle, fichier) };
}
