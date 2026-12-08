/**
 * 8 décembre 2026 (Houari, au rowing barre : « le bouton pour ajouter du poids doit monter de 1 en 1, comme avant.
 * Là c'est abusé, c'est 2,5. Après un certain nombre de clics, ça accélère, 5, 10 ») : les gros − / + sous la
 * série (ListeSeries, commit 8ebc4371d) reprennent l'ancien fonctionnement du Stepper.
 *
 * D'où venait le 2,5 : ListeSeries recevait pas={pasDeCharge(unite)} (lib/v2/seance/direct.ts), le plus petit pas
 * de charge du coach (2,5 kg, 5 lb), fait pour ses propositions de progression, pas pour la saisie. Il n'existe pas
 * de réglage d'incrément de poids dans l'app : le pas de base est 1 (kg ou lb, dans ton unité).
 *
 * La règle d'accélération est celle du Stepper depuis le 17 novembre 2026 (lib/v2/seances/pasRapide.ts) : 10 pas
 * normaux, en appuis rapprochés comme en appui maintenu, puis 5 jusqu'au 15e, puis 10 (en livres : 10 puis 20,
 * comme le Stepper). Les valeurs sont celles réglées avec Houari (commits 506497c7e et 75a0e7ed9, 17 novembre
 * 2026) : 300 ms au plus entre deux appuis rapprochés, appui long après 280 ms, un pas toutes les 150 ms, 250 ms
 * pour les gros pas, répétitions 150 puis 120 puis 90 ms. Rien n'est recopié : le code est celui de pasRapide.ts. Un appui lent, ou l'autre
 * bouton, et tout repart de 1. Plaques : 1, puis 2, puis 5. Répétitions : toujours 1, l'appui maintenu prend
 * seulement un peu de vitesse après 10 pas (delaiRepetition). Jamais sous 0.
 * Toutes les valeurs ici sont dans l'unité affichée (kilos, livres, plaques, répétitions). Données pures.
 */
import { compterTape, pasAccelere, valeurSuivante, type Rafale } from '@/lib/v2/seances/pasRapide';

export type CleReglage = 'weight' | 'reps' | 'plaques';

/**
 * le pas de base et le saut : 10 kg, 20 lb (comme saut={lb ? 20 : 10} du Stepper), 5 plaques (saut={5}) ;
 * aucun pour les répétitions. Le pas de base est 1 dans toutes les unités.
 */
export function pasDuReglage(cle: CleReglage, pasBase?: number, lb = false): { pas: number; saut: number | null } {
  // pasBase : un pas imposé (5 secondes pour une série tenue), sans accélération
  if (pasBase && pasBase > 0) return { pas: pasBase, saut: null };
  if (cle === 'reps') return { pas: 1, saut: null };
  if (cle === 'plaques') return { pas: 1, saut: 5 };
  return { pas: 1, saut: lb ? 20 : 10 };
}

/** un appui (toucher) : la nouvelle valeur, la rafale à garder, et le gros pas utilisé (null : le pas de base) */
export function appuiReglage(r: Rafale, cle: CleReglage, dir: 1 | -1, valeur: number, maintenant: number, max = Infinity, pasBase?: number, lb = false): { valeur: number; rafale: Rafale; gros: number | null } {
  const { pas, saut } = pasDuReglage(cle, pasBase, lb);
  if (!saut) return { valeur: valeurSuivante(valeur, dir, pas, null, 0, max), rafale: { bouton: `${cle}${dir}`, derniere: maintenant, compte: 1 }, gros: null };
  const t = compterTape(r, `${cle}${dir}`, maintenant);
  const gros = t.saut ? pasAccelere(t.rafale.compte, saut, pas) : null;
  return { valeur: valeurSuivante(valeur, dir, pas, gros, 0, max), rafale: t.rafale, gros };
}

/** appui maintenu : le gros pas du rang-ième pas (1 pour le premier), null pour le pas de base */
export function grosPasMaintenu(cle: CleReglage, rang: number, pasBase?: number, lb = false): number | null {
  const { pas, saut } = pasDuReglage(cle, pasBase, lb);
  return saut ? pasAccelere(rang, saut, pas) : null;
}

/** le petit retour visuel quand le pas change : « +5 », « −10 » ; null au pas de base */
export function etiquettePas(dir: 1 | -1, gros: number | null): string | null {
  if (!gros) return null;
  return `${dir > 0 ? '+' : '−'}${gros}`;
}

/**
 * 8 décembre 2026 (Houari, à l'Oiseau Machine : « le 0,1 pour ajouter sur les poids a disparu aussi ») : les petits
 * boutons −0,1 et +0,1 reviennent sous les gros − / + de la charge. Ils existaient depuis le commit 0cbf87ce0
 * (6 décembre 2026, « petits boutons −0,1 et +0,1 sous les gros boutons de 1 kg ») : Stepper avec fine={0.1}, en kilos
 * comme en livres. La liste façon Hevy (8ebc4371d, f995f368f) ne les avait pas repris.
 * Même fonctionnement qu'alors : 0,1 dans l'unité affichée, jamais d'accélération (ni en appuis rapprochés, ni en appui
 * maintenu, qui répète 0,1 toutes les 150 ms), jamais sous 0. Un appui fin coupe la rafale des gros boutons.
 */
export const PAS_FIN = 0.1;

/** un appui sur −0,1 ou +0,1 : la nouvelle valeur, arrondie au centième, bornée entre 0 et max */
export function appuiFin(valeur: number, dir: 1 | -1, max = Infinity): number {
  return valeurSuivante(valeur, dir, PAS_FIN, null, 0, max);
}

/**
 * Ce qu'on tape au clavier dans une case : « 31,5 », « 31.5 », « 31, 5 » donnent 31,5. Null si ce n'est pas un
 * nombre positif (case vide, lettres). Les espaces (y compris insécables) sont ignorés.
 */
export function lireSaisie(texte: string): number | null {
  const t = String(texte ?? '').replace(/[\s  ]/g, '').replace(/,/g, '.');
  if (!t || (t.match(/\./g) ?? []).length > 1) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
