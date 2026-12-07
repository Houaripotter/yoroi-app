/**
 * Préremplissage des séries, « valeurs des séances précédentes » (7 décembre 2026, Houari, d'après Hevy).
 * Trois choix :
 *  - 'exercice' : la dernière fois que tu as fait cet exercice, n'importe où (le comportement d'avant, par défaut) ;
 *  - 'programme' : la dernière fois dans ce programme, ou dans la même séance enregistrée (Mes séances). Jamais fait
 *    dans ce cadre : on retombe sur la dernière fois tout court ;
 *  - 'rien' : aucune valeur reprise de ton historique, comme une première fois. Ce que prévoit un programme ou une
 *    séance enregistrée (séries, répétitions, charges notées) reste proposé. « Refaire ta dernière » copie toujours.
 * La « dernière fois » affichée à côté de chaque série reste ta vraie dernière fois, quel que soit le choix.
 *
 * Pour savoir d'où vient une séance enregistrée, YOROI garde sur le téléphone l'origine de chaque séance lancée
 * depuis un programme ou Mes séances (CLE_ORIGINES, numéro de la séance vers « prog:<id> » ou « seance:<id> »),
 * plus les séances déjà notées par ton programme en cours (ProgrammeActif.faits). Aucune table touchée.
 * Après un changement du choix : l'événement YOROI_PREREMPLISSAGE_CHANGED.
 * Partie pure testée dans __tests__/unit/preremplissage.test.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { useEffect, useState } from 'react';
import { logger } from '@/lib/security/logger';

export type ModePrerempl = 'exercice' | 'programme' | 'rien';
export const MODES_PREREMPL: ModePrerempl[] = ['exercice', 'programme', 'rien'];
export const MODE_PREREMPL_DEFAUT: ModePrerempl = 'exercice';

export const CLE_PREREMPL = 'yoroi_preremplissage_v1';
export const PREREMPL_EVENT = 'YOROI_PREREMPLISSAGE_CHANGED';

export function lireModePrerempl(raw: string | null | undefined): ModePrerempl {
  return MODES_PREREMPL.includes(raw as ModePrerempl) ? (raw as ModePrerempl) : MODE_PREREMPL_DEFAUT;
}

// ─── Le choix ───

let cache: ModePrerempl | undefined;
let lecture: Promise<ModePrerempl> | null = null;

export function chargerModePrerempl(): Promise<ModePrerempl> {
  if (cache) return Promise.resolve(cache);
  if (!lecture) {
    lecture = (async () => {
      try {
        const raw = await AsyncStorage.getItem(CLE_PREREMPL);
        if (!cache) cache = lireModePrerempl(raw);
      } catch (e) {
        logger.warn('[préremplissage] lecture', e);
        if (!cache) cache = MODE_PREREMPL_DEFAUT;
      }
      return cache as ModePrerempl;
    })();
  }
  return lecture;
}

/** Lecture immédiate (le choix par défaut tant qu'il n'est pas lu) */
export function modePrerempl(): ModePrerempl {
  if (!cache) void chargerModePrerempl();
  return cache ?? MODE_PREREMPL_DEFAUT;
}

export async function enregistrerModePrerempl(m: ModePrerempl): Promise<void> {
  const n = lireModePrerempl(m);
  cache = n;
  DeviceEventEmitter.emit(PREREMPL_EVENT, n);
  try {
    await AsyncStorage.setItem(CLE_PREREMPL, n);
  } catch (e) {
    logger.warn('[préremplissage] écriture', e);
  }
}

export function useModePrerempl(): [ModePrerempl, (m: ModePrerempl) => void] {
  const [m, setM] = useState<ModePrerempl>(cache ?? MODE_PREREMPL_DEFAUT);
  useEffect(() => {
    let vivant = true;
    chargerModePrerempl().then((v) => vivant && setM(v), () => {});
    const sub = DeviceEventEmitter.addListener(PREREMPL_EVENT, (v: ModePrerempl) => setM(lireModePrerempl(v)));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  return [m, (v) => { setM(v); void enregistrerModePrerempl(v); }];
}

// ─── Partie pure ───

/**
 * Les valeurs à reprendre selon le choix : `toutes` lit ton historique entier, `duCadre` le même programme ou la
 * même séance. Rien dans le cadre : on retombe sur tout l'historique. 'rien' : liste vide.
 */
export function selonMode<R>(mode: ModePrerempl, toutes: () => R[], duCadre: () => R[]): R[] {
  if (mode === 'rien') return [];
  if (mode === 'programme') {
    const c = duCadre();
    if (c.length > 0) return c;
  }
  return toutes();
}

/** Même règle pour un historique par exercice (lib/v2/seance/history.ts) */
export function historiqueSelonMode<H>(mode: ModePrerempl, nom: string, toutes: { get(n: string): H | undefined }, duCadre: { get(n: string): H | undefined } | null | undefined): H | undefined {
  if (mode === 'rien') return undefined;
  if (mode === 'programme') {
    const c = duCadre?.get(nom);
    if (c) return c;
  }
  return toutes.get(nom);
}

// ─── D'où vient chaque séance ───

export const CLE_ORIGINES = 'yoroi_origine_seances_v1';
const MAX_ORIGINES = 600;

/** numéro de la séance enregistrée vers son cadre */
export type Origines = Record<string, string>;

/** Le cadre d'une séance : son programme, sinon sa séance enregistrée, sinon aucun */
export function cadreDe(d: { programme?: { id: string } | null; maSeance?: string | null }): string | null {
  if (d.programme?.id) return `prog:${d.programme.id}`;
  if (d.maSeance) return `seance:${d.maSeance}`;
  return null;
}

/** Lecture tolérante : une entrée abîmée est écartée, jamais toute la liste */
export function lireOrigines(raw: string | null | undefined): Origines {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: Origines = {};
    for (const [k, x] of Object.entries(v)) if (/^\d+$/.test(k) && typeof x === 'string' && /^(prog|seance):./.test(x)) out[k] = x;
    return out;
  } catch {
    return {};
  }
}

/** L'origine ajoutée (la plus récente en dernier), bornée aux MAX_ORIGINES dernières séances */
export function avecOrigine(o: Origines, trainingId: number | null | undefined, cadre: string | null): Origines {
  if (!cadre || !trainingId || !Number.isFinite(trainingId)) return o;
  const k = String(Math.round(trainingId));
  const { [k]: _ancien, ...reste } = o;
  return Object.fromEntries(Object.entries({ ...reste, [k]: cadre }).slice(-MAX_ORIGINES));
}

/** Les séances déjà notées par ton programme en cours comptent aussi (sans écraser une origine connue) */
export function avecFaitsDuProgramme(o: Origines, programmeId: string | null | undefined, faits: readonly { trainingId?: number }[] | null | undefined): Origines {
  if (!programmeId || !faits?.length) return o;
  const out = { ...o };
  for (const f of faits) if (f.trainingId && !out[String(f.trainingId)]) out[String(f.trainingId)] = `prog:${programmeId}`;
  return out;
}

/** Les séances enregistrées faites dans ce cadre */
export function seancesDuCadre<T extends { id?: number | null }>(trainings: readonly T[], o: Origines, cadre: string | null): T[] {
  if (!cadre) return [];
  return trainings.filter((t) => t.id != null && o[String(t.id)] === cadre);
}

export async function chargerOrigines(): Promise<Origines> {
  try {
    return lireOrigines(await AsyncStorage.getItem(CLE_ORIGINES));
  } catch {
    return {};
  }
}

let file: Promise<unknown> = Promise.resolve();

/** Garde l'origine d'une séance qui vient d'être enregistrée. Écritures une par une. */
export function retenirOrigine(trainingId: number | null | undefined, cadre: string | null): Promise<void> {
  if (!cadre || !trainingId) return Promise.resolve();
  const p = file.then(async () => {
    try {
      const raw = await AsyncStorage.getItem(CLE_ORIGINES);
      await AsyncStorage.setItem(CLE_ORIGINES, JSON.stringify(avecOrigine(lireOrigines(raw), trainingId, cadre)));
    } catch (e) {
      logger.warn('[préremplissage] origine', e);
    }
  });
  file = p.catch(() => undefined);
  return p;
}
