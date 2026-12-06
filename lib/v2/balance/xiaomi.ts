/**
 * Décodage des pesées diffusées en Bluetooth par les balances Xiaomi (6 décembre 2026).
 * Format retrouvé par rétro-ingénierie et publié par openScale (wiki « Xiaomi Bluetooth Mi Scale »),
 * ESPHome (xiaomi_miscale) et Gadgetbridge : aucun code repris, seulement la place des octets.
 *
 * Mi Body Composition Scale 2 (service 0x181B), 13 octets :
 *   0 : unité (bit 0 livres, bit 4 jin, sinon kg)
 *   1 : drapeaux (bit 1 impédance présente, bit 5 pesée stable, bit 7 personne descendue)
 *   2-3 : année (petit-boutiste), 4 mois, 5 jour, 6 heure, 7 minute, 8 seconde
 *   9-10 : impédance en ohms (petit-boutiste, 0xFFFE ou 0 = pas encore mesurée)
 *   11-12 : poids (petit-boutiste), divisé par 200 en kg, par 100 en livres ou en jin
 * Mi Smart Scale 2 (service 0x181D), 10 octets :
 *   0 : drapeaux (bit 0 livres, bit 4 jin, bit 5 stable, bit 7 descendue), 1-2 : poids, 3-9 : date
 */
export type PeseeBalance = {
  /** poids en kilos, arrondi à 50 g (la précision de la balance) */
  kg: number;
  /** la balance a fini de peser */
  stable: boolean;
  /** la personne est descendue de la balance */
  descendue: boolean;
  /** impédance en ohms, si la balance l'a mesurée (pieds nus) */
  impedance: number | null;
  modele: 'composition2' | 'scale2';
};

const LIVRE_EN_KG = 0.45359237;

function octets(hex: string): number[] | null {
  if (!/^[0-9a-f]*$/i.test(hex) || hex.length % 2) return null;
  const r: number[] = [];
  for (let i = 0; i < hex.length; i += 2) r.push(parseInt(hex.slice(i, i + 2), 16));
  return r;
}

function versKg(brut: number, livres: boolean, jin: boolean): number {
  if (livres) return (brut / 100) * LIVRE_EN_KG;
  if (jin) return (brut / 100) * 0.5;
  return brut / 200;
}

const arrondi = (kg: number) => Math.round(kg * 20) / 20;

/** Décode une annonce Bluetooth. null si ce n'est pas une pesée Xiaomi lisible. */
export function decoderPeseeXiaomi(service: string, hex: string): PeseeBalance | null {
  const b = octets(hex);
  if (!b) return null;
  const s = service.toLowerCase().replace(/^0x/, '');
  if (s.endsWith('181b') && b.length >= 13) {
    const livres = (b[0] & 0x01) !== 0;
    const jin = (b[0] & 0x10) !== 0;
    const drapeaux = b[1];
    const imp = b[9] | (b[10] << 8);
    const kg = versKg(b[11] | (b[12] << 8), livres, jin);
    const avecImpedance = (drapeaux & 0x02) !== 0 && imp > 0 && imp < 3000;
    if (!(kg > 0) || kg > 300) return null;
    return { kg: arrondi(kg), stable: (drapeaux & 0x20) !== 0, descendue: (drapeaux & 0x80) !== 0, impedance: avecImpedance ? imp : null, modele: 'composition2' };
  }
  if (s.endsWith('181d') && b.length >= 10) {
    const livres = (b[0] & 0x01) !== 0;
    const jin = (b[0] & 0x10) !== 0;
    const kg = versKg(b[1] | (b[2] << 8), livres, jin);
    if (!(kg > 0) || kg > 300) return null;
    return { kg: arrondi(kg), stable: (b[0] & 0x20) !== 0, descendue: (b[0] & 0x80) !== 0, impedance: null, modele: 'scale2' };
  }
  return null;
}

/** La pesée à garder : stable, personne encore dessus ou juste descendue, poids plausible. */
export function peseeFinale(p: PeseeBalance | null): boolean {
  return !!p && p.stable && p.kg >= 20;
}
