/**
 * Sons de la séance (7 décembre 2026, Houari, d'après les réglages de Hevy) :
 *  - le son de fin de repos : Par défaut (le wizz), Gong, Cloche, Sonnerie ou Bip ;
 *  - le volume du minuteur : Élevé, Normal, Bas ou Coupé ;
 *  - un son quand tu coches une série : Désactivé (par défaut), Bas, Normal ou Élevé ;
 *  - prévenir d'un record en direct (activé par défaut) et le volume de ce son.
 * Un seul module de stockage, lu par la séance et modifié depuis la feuille « Réglages de la séance » comme depuis
 * Réglages, Séances. L'interrupteur général « Sons de l'app » (lib/v2/sons/reglage.ts) reste au dessus de tout :
 * coupé, rien ne sonne (lib/soundManager.ts le vérifie avant chaque son).
 * Après chaque changement : l'événement YOROI_SONS_SEANCE_CHANGED.
 * Partie pure testée dans __tests__/unit/reglagesSonsSeance.test.ts. Les sons eux mêmes : lib/v2/sons/jouerSeance.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { useEffect, useState } from 'react';
import { logger } from '@/lib/security/logger';

export const CLE_SONS_SEANCE = 'yoroi_sons_seance_v1';
export const SONS_SEANCE_EVENT = 'YOROI_SONS_SEANCE_CHANGED';

export type SonFinRepos = 'defaut' | 'gong' | 'cloche' | 'sonnerie' | 'bip';
export type Volume = 'eleve' | 'normal' | 'bas';
export type VolumeOuCoupe = Volume | 'coupe';

export type ReglagesSonsSeance = {
  finRepos: SonFinRepos;
  volumeMinuteur: VolumeOuCoupe;
  /** son quand tu coches une série : coupé par défaut */
  volumeSerie: VolumeOuCoupe;
  recordDirect: boolean;
  volumeRecord: Volume;
};

export const SONS_SEANCE_DEFAUT: ReglagesSonsSeance = {
  finRepos: 'defaut',
  volumeMinuteur: 'normal',
  volumeSerie: 'coupe',
  recordDirect: true,
  volumeRecord: 'normal',
};

export const SONS_FIN_REPOS: SonFinRepos[] = ['defaut', 'gong', 'cloche', 'sonnerie', 'bip'];
export const VOLUMES: Volume[] = ['eleve', 'normal', 'bas'];

/** Le fichier joué pour chaque choix (noms de lib/soundManager.ts) */
export type FichierSon = 'wizz' | 'gong' | 'bell' | 'ring' | 'beep';
const FICHIER: Record<SonFinRepos, FichierSon> = { defaut: 'wizz', gong: 'gong', cloche: 'bell', sonnerie: 'ring', bip: 'beep' };

export function fichierFinRepos(s: SonFinRepos): FichierSon {
  return FICHIER[s] ?? 'wizz';
}

/**
 * Le volume joué (0 à 1). `base` est le volume habituel du son (0,8 pour le wizz de fin de repos) : Normal le garde,
 * Élevé monte au maximum, Bas le divise par deux. Coupé : null, rien ne joue.
 */
export function volumeJoue(v: VolumeOuCoupe, base: number): number | null {
  if (v === 'coupe') return null;
  const b = Math.max(0, Math.min(1, base));
  if (v === 'eleve') return 1;
  if (v === 'bas') return Math.round(b * 50) / 100;
  return b;
}

/**
 * Quel son après une série cochée : le record s'il vient de tomber et que tu veux en être prévenu, sinon le petit
 * son de série s'il est activé, sinon rien. Jamais les deux à la fois.
 */
export function sonApresSerie(r: ReglagesSonsSeance, record: boolean): 'record' | 'serie' | null {
  if (record && r.recordDirect) return 'record';
  if (r.volumeSerie !== 'coupe') return 'serie';
  return null;
}

const estDans = <T extends string>(l: readonly T[], v: unknown): v is T => typeof v === 'string' && (l as readonly string[]).includes(v);

/** Le réglage relu depuis le stockage (texte JSON), toujours complet */
export function lireSonsSeance(raw: string | null | undefined): ReglagesSonsSeance {
  let o: Record<string, unknown> = {};
  try {
    const p = raw ? JSON.parse(raw) : null;
    if (p && typeof p === 'object') o = p as Record<string, unknown>;
  } catch {
    o = {};
  }
  const d = SONS_SEANCE_DEFAUT;
  const avecCoupe = [...VOLUMES, 'coupe'] as VolumeOuCoupe[];
  return {
    finRepos: estDans(SONS_FIN_REPOS, o.finRepos) ? o.finRepos : d.finRepos,
    volumeMinuteur: estDans(avecCoupe, o.volumeMinuteur) ? o.volumeMinuteur : d.volumeMinuteur,
    volumeSerie: estDans(avecCoupe, o.volumeSerie) ? o.volumeSerie : d.volumeSerie,
    recordDirect: typeof o.recordDirect === 'boolean' ? o.recordDirect : d.recordDirect,
    volumeRecord: estDans(VOLUMES, o.volumeRecord) ? o.volumeRecord : d.volumeRecord,
  };
}

let cache: ReglagesSonsSeance | undefined;
let lecture: Promise<ReglagesSonsSeance> | null = null;

export function chargerSonsSeance(): Promise<ReglagesSonsSeance> {
  if (cache) return Promise.resolve(cache);
  if (!lecture) {
    lecture = (async () => {
      try {
        const raw = await AsyncStorage.getItem(CLE_SONS_SEANCE);
        if (!cache) cache = lireSonsSeance(raw);
      } catch (e) {
        logger.warn('[sons seance] lecture', e);
        if (!cache) cache = SONS_SEANCE_DEFAUT;
      }
      return cache as ReglagesSonsSeance;
    })();
  }
  return lecture;
}

/** Lecture immédiate pour jouer un son sans attendre (les réglages par défaut tant qu'ils ne sont pas lus) */
export function sonsSeance(): ReglagesSonsSeance {
  if (!cache) void chargerSonsSeance();
  return cache ?? SONS_SEANCE_DEFAUT;
}

export async function changerSonsSeance(patch: Partial<ReglagesSonsSeance>): Promise<ReglagesSonsSeance> {
  const base = cache ?? (await chargerSonsSeance());
  const n = lireSonsSeance(JSON.stringify({ ...base, ...patch }));
  cache = n;
  DeviceEventEmitter.emit(SONS_SEANCE_EVENT, n);
  try {
    await AsyncStorage.setItem(CLE_SONS_SEANCE, JSON.stringify(n));
  } catch (e) {
    logger.warn('[sons seance] écriture', e);
  }
  return n;
}

/** Pour les tests : oublie ce qui est en mémoire */
export function _oublierSonsSeance(): void {
  cache = undefined;
  lecture = null;
}

/** Les réglages, à jour dès qu'ils changent ailleurs */
export function useSonsSeance(): [ReglagesSonsSeance, (p: Partial<ReglagesSonsSeance>) => void] {
  const [r, setR] = useState<ReglagesSonsSeance>(cache ?? SONS_SEANCE_DEFAUT);
  useEffect(() => {
    let vivant = true;
    chargerSonsSeance().then((v) => vivant && setR(v), () => {});
    const sub = DeviceEventEmitter.addListener(SONS_SEANCE_EVENT, (v: ReglagesSonsSeance) => setR(v));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  const changer = (p: Partial<ReglagesSonsSeance>) => {
    setR((x) => ({ ...x, ...p }));
    void changerSonsSeance(p);
  };
  return [r, changer];
}

// lu dès le chargement du module, pour que le premier son respecte déjà le réglage
void chargerSonsSeance();
