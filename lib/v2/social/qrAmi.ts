/**
 * Classements (5 décembre 2026) : le QR code du code ami.
 *
 * Le QR contient un lien de l'app : yoroi://ami/ABCDEFGH.
 *  - scanné avec l'appareil photo du téléphone, il ouvre YOROI sur l'écran app/ami/[code].tsx ;
 *  - scanné depuis l'app (app/scanner-ami.tsx), le code est lu directement.
 * Le dessin du QR vient de lib/vendor/qrcodeGenerator.js (MIT), sans module à installer.
 */

/** L'alphabet des codes ami (le même que le serveur) : sans 0, O, 1, I */
const CODE_VALIDE = /^[A-HJ-NP-Z2-9]{8}$/;

export function lienAmi(code: string): string {
  return `yoroi://ami/${code}`;
}

/**
 * Le code ami contenu dans un texte scanné ou collé : lien yoroi://ami/CODE, lien https://yoroiapp.com/ami/CODE,
 * ou le code seul (avec ou sans espace). null si rien de valable.
 */
export function codeDepuisTexte(texte: string | null | undefined): string | null {
  const t = (texte ?? '').trim();
  if (!t) return null;
  const lien = t.match(/(?:yoroi:\/\/|https?:\/\/(?:www\.)?yoroiapp\.com\/)ami\/([A-Za-z0-9 -]{8,10})/i);
  const brut = (lien ? lien[1] : t).replace(/[\s-]/g, '').toUpperCase();
  return CODE_VALIDE.test(brut) ? brut : null;
}

type QrBrut = {
  addData: (d: string) => void;
  make: () => void;
  getModuleCount: () => number;
  isDark: (r: number, c: number) => boolean;
};

/** La grille du QR code (vrai = case noire), niveau de correction M */
export function grilleQr(texte: string): boolean[][] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fabrique = require('@/lib/vendor/qrcodeGenerator.js') as (type: number, niveau: string) => QrBrut;
  const qr = fabrique(0, 'M');
  qr.addData(texte);
  qr.make();
  const n = qr.getModuleCount();
  const lignes: boolean[][] = [];
  for (let r = 0; r < n; r++) {
    const ligne: boolean[] = [];
    for (let c = 0; c < n; c++) ligne.push(qr.isDark(r, c));
    lignes.push(ligne);
  }
  return lignes;
}
