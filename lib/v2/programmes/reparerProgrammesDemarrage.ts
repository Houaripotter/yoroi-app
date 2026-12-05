/**
 * Réparation des programmes déjà enregistrés, une seule fois au lancement après la mise à jour (5 décembre 2026).
 * La règle est dans reparerProgrammes.ts (données pures, testée). Ici : lire, réparer, écrire, en silence.
 *  - drapeau versionné (CLE_MIGRATION_PROGRAMMES) : posé quand tout est passé, la réparation ne tourne plus ;
 *    stockage indisponible : pas de drapeau, elle retentera au prochain lancement ;
 *  - chaque écriture passe dans la file de sa clé (suivi.ts, enFileProgramme) : jamais en même temps qu'un
 *    enregistrement de l'app ;
 *  - avant d'écrire, la valeur d'avant est gardée telle quelle (CLE_SAUVEGARDE_AVANT_REPARATION) ;
 *  - seuls les champs réparés changent (exercices, remplacements) : le reste de l'objet stocké est réécrit à l'identique,
 *    les séances faites, l'historique et les charges ne sont jamais lus ni touchés ;
 *  - un exercice réparé dans ton programme en cours ou un de tes programmes visibles : un petit message, une fois
 *    (CLE_AVIS_REPARATION, lu par components/yoroi/v2/seances/AvisReparationProgramme.tsx).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { chargerEcartes } from '@/lib/v2/seances/exercicesEcartes';
import { chargerMachinesPerso } from '@/lib/v2/seances/machinesPerso';
import { PROGRAMMES, programmeParId } from './catalogue';
import { CLE_PROGRAMMES_PERSO, chargerProgrammesPerso } from './monProgramme';
import { avisDe, reparerListePersoBrute, reparerProgrammeActifBrut } from './reparerProgrammes';
import type { AvisReparation, ContexteReparation, Reparation } from './reparerProgrammes';
import { jourDuProgramme } from './semaineLibre';
import { CLE_AVANT_MIXTE, PROGRAMME_CHANGED_EVENT, chargerMachines, chargerMateriel, enFileProgramme } from './suivi';

export const CLE_MIGRATION_PROGRAMMES = 'yoroi_migration_programmes_v1';
export const CLE_SAUVEGARDE_AVANT_REPARATION = 'yoroi_migration_programmes_v1_avant';
export const CLE_AVIS_REPARATION = 'yoroi_programmes_repares_avis_v1';
export const AVIS_REPARATION_EVENT = 'YOROI_PROGRAMMES_REPARES';
/** même clé que suivi.ts (CLE, non exportée) : la file d'écriture du programme en cours est la même */
const CLE_ACTIF = 'yoroi_programme_actif_v1';

const lireJson = (raw: string | null): unknown => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

async function contexte(): Promise<ContexteReparation> {
  const [dispo, machines, perso, ecartes] = await Promise.all([
    chargerMateriel().catch(() => null),
    chargerMachines().catch(() => null),
    chargerMachinesPerso().catch(() => []),
    chargerEcartes().catch(() => []),
  ]);
  return { dispo, machines, perso, ecartes: new Set(ecartes.map((e) => e.nom)) };
}

async function garderAvant(cle: string, raw: string): Promise<void> {
  const avant = (lireJson(await AsyncStorage.getItem(CLE_SAUVEGARDE_AVANT_REPARATION)) as Record<string, string> | null) ?? {};
  if (!(cle in avant)) await AsyncStorage.setItem(CLE_SAUVEGARDE_AVANT_REPARATION, JSON.stringify({ ...avant, [cle]: raw }));
}

export type BilanReparation = { reparations: Reparation[]; avis: AvisReparation | null; dejaFait: boolean };

let enCours: Promise<BilanReparation> | null = null;

/** Lance la réparation si elle n'a jamais tourné. Ne lance jamais d'erreur. */
export function reparerProgrammesUneFois(): Promise<BilanReparation> {
  if (!enCours) enCours = executer().finally(() => { enCours = null; });
  return enCours;
}

async function executer(): Promise<BilanReparation> {
  try {
    if ((await AsyncStorage.getItem(CLE_MIGRATION_PROGRAMMES)) === 'fait') return { reparations: [], avis: null, dejaFait: true };
    const ctx = await contexte();
    const toutes: Reparation[] = [];
    const aDire: Reparation[] = [];

    // 1. tes programmes (construits, gardés, mixtes) : leurs exercices recopiés
    await enFileProgramme(CLE_PROGRAMMES_PERSO, async () => {
      const raw = await AsyncStorage.getItem(CLE_PROGRAMMES_PERSO);
      const r = reparerListePersoBrute(lireJson(raw), PROGRAMMES, ctx);
      if (!r || !raw) return;
      await garderAvant(CLE_PROGRAMMES_PERSO, raw);
      await AsyncStorage.setItem(CLE_PROGRAMMES_PERSO, JSON.stringify(r.liste));
      toutes.push(...r.reparations);
      // le message ne parle que de tes programmes visibles (pas des archivés)
      for (const pp of r.liste as { id?: string; archive?: string }[]) {
        if (pp && typeof pp.id === 'string' && !pp.archive && r.parProgramme[pp.id]) aDire.push(...r.parProgramme[pp.id]);
      }
    });
    // le registre (programmeParId) relit tes programmes réparés
    await chargerProgrammesPerso().catch(() => []);

    // 2. le programme en cours, puis sa copie gardée avant une semaine mixte : remplacements et changements datés
    for (const cle of [CLE_ACTIF, CLE_AVANT_MIXTE]) {
      await enFileProgramme(cle, async () => {
        const raw = await AsyncStorage.getItem(cle);
        const brut = lireJson(raw) as { id?: unknown } | null;
        if (!raw || !brut || typeof brut.id !== 'string') return;
        const p = programmeParId(brut.id);
        if (!p) return;
        const r = reparerProgrammeActifBrut(brut, (jourId) => jourDuProgramme(p, jourId), ctx);
        if (!r) return;
        await garderAvant(cle, raw);
        await AsyncStorage.setItem(cle, JSON.stringify(r.actif));
        toutes.push(...r.reparations);
        if (cle === CLE_ACTIF) aDire.push(...r.reparations);
      });
    }

    const avis = avisDe(aDire);
    if (avis) await AsyncStorage.setItem(CLE_AVIS_REPARATION, JSON.stringify(avis));
    await AsyncStorage.setItem(CLE_MIGRATION_PROGRAMMES, 'fait');
    if (toutes.length) {
      logger.info(`Programmes réparés : ${toutes.length} exercice(s) hors zone remplacé(s)`);
      try {
        DeviceEventEmitter.emit(PROGRAMME_CHANGED_EVENT);
        if (avis) DeviceEventEmitter.emit(AVIS_REPARATION_EVENT);
      } catch {
        // rien à faire : les écrans relisent au prochain chargement
      }
    }
    return { reparations: toutes, avis, dejaFait: false };
  } catch (err) {
    logger.error('Erreur réparation des programmes:', err);
    return { reparations: [], avis: null, dejaFait: false };
  }
}

/** Le message à montrer une fois (null : rien à dire), lu strictement */
export async function lireAvisReparation(): Promise<AvisReparation | null> {
  try {
    const v = lireJson(await AsyncStorage.getItem(CLE_AVIS_REPARATION)) as AvisReparation | null;
    if (!v || typeof v !== 'object' || !Number.isInteger(v.n) || v.n < 1) return null;
    return {
      n: v.n,
      ...(typeof v.seance === 'string' && v.seance.trim() ? { seance: v.seance.trim().slice(0, 60) } : {}),
      ...(v.retires === 'haut' || v.retires === 'bas' ? { retires: v.retires } : {}),
    };
  } catch {
    return null;
  }
}

/** Le message a été montré : il ne revient plus */
export async function oublierAvisReparation(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CLE_AVIS_REPARATION);
  } catch {
    // rien à faire
  }
}
