/**
 * L'ordre des exercices gardé pour un jour du programme (12 décembre 2026, comme Hevy 3.5.0 : « quand je change
 * l'ordre des exercices pendant ma séance, garder ce nouvel ordre pour les prochaines »).
 *
 * En séance de programme, monter ou descendre un exercice fait apparaître la question « Garder ce nouvel ordre
 * pour les prochaines séances ? ». Oui : l'ordre (les noms, dans l'ordre) est gardé ici pour ce jour du
 * programme, et la séance suivante du même jour le reprend (app/seance/muscu.tsx, appliquerOrdreGarde).
 * Seulement aujourd'hui : rien n'est gardé.
 *
 * Pourquoi à part, et pas dans les exercices du programme : les remplacements par case gardent leur index
 * (perso.ts), le bloc de fin et les ajouts sont recalculés à chaque lecture. On ne touche donc à aucune case :
 * l'ordre se pose à la lecture, sur les exercices présents. Un exercice absent de l'ordre gardé (nouveau,
 * remplacé) reste à sa place ; un nom gardé qui n'est plus dans la séance est ignoré.
 *
 * Clé : « programme|jour » (la même que enchainements.ts). Partagé avec tes appareils appairés (lib/v2/synchro/cles.ts).
 * Données pures plus lecture et écriture, testées dans __tests__/unit/ordreGarde.test.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signalerASynchroniser } from '@/lib/v2/synchro/cles';

export const CLE_ORDRE_GARDE = 'yoroi_ordre_exos_v1';
export const MAX_NOMS_PAR_JOUR = 40;

/** « programme|jour » : les noms des exercices, dans l'ordre voulu */
export type OrdresGardes = Record<string, string[]>;

export const cleOrdre = (programme: string, jour: string): string => `${programme}|${jour}`;

const texte = (v: unknown, max = 120): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null);

/** Lecture tolérante : une entrée abîmée est écartée, jamais tout */
export function nettoyerOrdres(x: unknown): OrdresGardes {
  const out: OrdresGardes = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  for (const [k, v] of Object.entries(x as Record<string, unknown>).slice(0, 200)) {
    if (!k || k.length > 240 || !k.includes('|') || !Array.isArray(v)) continue;
    const noms = Array.from(new Set(v.map((n) => texte(n)).filter((n): n is string => !!n))).slice(0, MAX_NOMS_PAR_JOUR);
    if (noms.length > 1) out[k] = noms;
  }
  return out;
}

/** Vrai si l'ordre des noms a changé (mêmes exercices, autre ordre, ou liste différente) */
export function ordreChange(avant: readonly string[], apres: readonly string[]): boolean {
  if (avant.length !== apres.length) return true;
  return avant.some((n, i) => n !== apres[i]);
}

/**
 * Les exercices remis dans l'ordre gardé. Seules les places des exercices nommés dans l'ordre sont
 * redistribuées : les autres ne bougent pas. Un lien de superset (enchaine) n'est gardé que si l'exercice
 * qui suit est toujours le même ; le dernier n'est jamais lié.
 */
export function appliquerOrdreGarde<E extends { nom: string; enchaine?: boolean }>(exos: readonly E[], ordre: readonly string[] | null | undefined): E[] {
  if (!ordre || ordre.length < 2 || exos.length < 2) return exos.slice();
  const rang = new Map<string, number>();
  ordre.forEach((n, i) => { if (!rang.has(n)) rang.set(n, i); });
  const places: number[] = [];
  exos.forEach((e, i) => { if (rang.has(e.nom)) places.push(i); });
  if (places.length < 2) return exos.slice();
  const ranges = places.map((i) => exos[i]).sort((a, b) => (rang.get(a.nom) ?? 0) - (rang.get(b.nom) ?? 0));
  const liste = exos.slice();
  places.forEach((p, k) => { liste[p] = ranges[k]; });
  if (!ordreChange(exos.map((e) => e.nom), liste.map((e) => e.nom))) return liste;
  const suivantAvant = new Map<string, string | undefined>();
  exos.forEach((e, i) => suivantAvant.set(e.nom, exos[i + 1]?.nom));
  return liste.map((e, i) => {
    if (!e.enchaine) return e;
    const garde = i < liste.length - 1 && suivantAvant.get(e.nom) === liste[i + 1]?.nom;
    if (garde) return e;
    const { enchaine: _e, ...reste } = e;
    return reste as E;
  });
}

/** Garde l'ordre de ce jour (une liste de moins de deux noms efface l'ordre gardé) */
export function avecOrdre(t: OrdresGardes, cle: string, noms: readonly string[]): OrdresGardes {
  const suite = { ...t };
  const propres = Array.from(new Set(noms.map((n) => texte(n)).filter((n): n is string => !!n))).slice(0, MAX_NOMS_PAR_JOUR);
  if (propres.length > 1) suite[cle] = propres;
  else delete suite[cle];
  return suite;
}

/* ---------------------------------- stockage ---------------------------------- */

let memoire: OrdresGardes = {};

export async function chargerOrdres(): Promise<OrdresGardes> {
  try {
    const raw = await AsyncStorage.getItem(CLE_ORDRE_GARDE);
    memoire = raw ? nettoyerOrdres(JSON.parse(raw)) : {};
  } catch {
    // illisible : on garde ce qu'on avait
  }
  return memoire;
}

/** L'ordre gardé de ce jour du programme, déjà lu (null tant que rien n'est gardé) */
export function ordreDuJour(t: OrdresGardes, programme: string | null | undefined, jour: string | null | undefined): string[] | null {
  if (!programme || !jour) return null;
  return t[cleOrdre(programme, jour)] ?? null;
}

let file: Promise<unknown> = Promise.resolve();
/** Garde l'ordre de ce jour du programme (relu juste avant d'écrire) */
export function garderOrdre(programme: string, jour: string, noms: readonly string[]): Promise<OrdresGardes> {
  const suite = file.then(async () => {
    const t = nettoyerOrdres(avecOrdre(await chargerOrdres(), cleOrdre(programme, jour), noms));
    memoire = t;
    try {
      await AsyncStorage.setItem(CLE_ORDRE_GARDE, JSON.stringify(t));
      signalerASynchroniser();
    } catch {
      // rien à faire : l'ordre vaut pour cette séance
    }
    return t;
  });
  file = suite.catch(() => {});
  return suite;
}
