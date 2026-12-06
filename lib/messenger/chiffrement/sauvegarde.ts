/**
 * lib/messenger/chiffrement/sauvegarde.ts : la sauvegarde chiffrée des messages d'Yoroi Chat
 *
 * 17 novembre 2026 (Houari) : « pour qu'il ne perde rien ». Comme la sauvegarde chiffrée de WhatsApp :
 * 1. L'utilisateur choisit un mot de passe de sauvegarde. Il ne quitte jamais le téléphone.
 * 2. La clé du fichier est tirée du mot de passe par scrypt (lent exprès : deviner le mot de passe coûte cher).
 * 3. Le contenu est fermé par XChaCha20-Poly1305 : modifié ou mauvais mot de passe, le fichier refuse de s'ouvrir.
 * 4. Le fichier peut aller n'importe où (iCloud Drive, Google Drive, mail) : sans le mot de passe, il est illisible,
 *    pour Apple, Google et YOROI. Mot de passe oublié : personne ne peut le rouvrir.
 * Ce fichier ne fait que des calculs (pas de stockage) : il est vérifié sur ordinateur (scripts/chiffrement/verifier.ts).
 */
import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { scrypt } from '@noble/hashes/scrypt';
import * as K from './noyau';

export const FORMAT = 'INRO-CHAT-SAUVEGARDE';
const N = 2 ** 14, R = 8, P = 1;
export const MOT_DE_PASSE_MIN = 8;

export type Sauvegarde = { f: string; v: number; kdf: { nom: 'scrypt'; N: number; r: number; p: number; sel: string }; nonce: string; ferme: string };

const enTete = (s: Pick<Sauvegarde, 'f' | 'v' | 'kdf'>) => K.versOctets(`${s.f}|${s.v}|${s.kdf.nom}|${s.kdf.N}|${s.kdf.r}|${s.kdf.p}|${s.kdf.sel}`);

export function fermerSauvegarde(contenu: unknown, motDePasse: string, hasard: K.Hasard): Sauvegarde {
  if (motDePasse.length < MOT_DE_PASSE_MIN) throw new Error('mot_de_passe_court');
  const sel = hasard(16);
  const kdf = { nom: 'scrypt' as const, N, r: R, p: P, sel: K.versB64(sel) };
  const cle = scrypt(K.versOctets(motDePasse.normalize('NFC')), sel, { N, r: R, p: P, dkLen: 32 });
  const nonce = hasard(24);
  const base = { f: FORMAT, v: 1, kdf };
  const ferme = xchacha20poly1305(cle, nonce, enTete(base)).encrypt(K.versOctets(JSON.stringify(contenu)));
  K.oublier(cle);
  return { ...base, nonce: K.versB64(nonce), ferme: K.versB64(ferme) };
}

export function ouvrirSauvegarde<T>(texte: string, motDePasse: string): T {
  let s: Sauvegarde;
  try { s = JSON.parse(texte) as Sauvegarde; } catch { throw new Error('fichier_inconnu'); }
  if (s?.f !== FORMAT || s.v !== 1 || s.kdf?.nom !== 'scrypt') throw new Error('fichier_inconnu');
  // Bornes : un fichier fabriqué exprès ne doit pas bloquer le téléphone
  if (s.kdf.N > 2 ** 17 || s.kdf.r > 16 || s.kdf.p > 4) throw new Error('fichier_inconnu');
  const cle = scrypt(K.versOctets(motDePasse.normalize('NFC')), K.deB64(s.kdf.sel), { N: s.kdf.N, r: s.kdf.r, p: s.kdf.p, dkLen: 32 });
  try {
    const clair = xchacha20poly1305(cle, K.deB64(s.nonce), enTete(s)).decrypt(K.deB64(s.ferme));
    return JSON.parse(K.versTexte(clair)) as T;
  } catch {
    throw new Error('mot_de_passe_faux');
  } finally { K.oublier(cle); }
}
