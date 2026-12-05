/**
 * Classements entre amis, étape 1 : l'envoi du résumé de la semaine par submit_week.
 *
 *  - une fois par jour (appelé au lancement de l'app, app/_layout.tsx), ou à l'ouverture de l'écran Classements ;
 *  - jamais si l'interrupteur est éteint, si le serveur n'est pas configuré ou si personne n'est connecté ;
 *  - sans réseau, le résumé attend dans une file (AsyncStorage) et repart au prochain essai ;
 *  - le lundi, la semaine d'avant part aussi : le serveur l'accepte jusqu'au mardi 0 h UTC.
 * Le résumé est recalculé à chaque fois depuis les données locales (lib/v2/social/resumeSemaine.ts).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTrainings, getWeights } from '@/lib/database';
import { logger } from '@/lib/security/logger';
import { idConnecte, obtenirClient } from './supabase';
import { ajouterJours, dateLocale, lundiDe, resumeSemaine } from './resumeSemaine';
import type { LigneSemaine, PartagePoids, PeseePourResume, SeancePourResume } from './resumeSemaine';

export const CLE_FILE = 'yoroi.classements.file';
export const CLE_DERNIER_ENVOI = 'yoroi.classements.dernierEnvoi';
/** Copie locale de l'interrupteur « Afficher mes kilos à mes amis » (la vérité est sur le serveur) */
export const CLE_KILOS = 'yoroi.classements.kilos';
/** Copie locale du consentement au partage du poids en % (la vérité est sur le serveur) */
export const CLE_POIDS = 'yoroi.classements.poids';

interface EnAttente {
  lundi: string;
  lignes: LigneSemaine[];
}

/** Erreurs définitives : le résumé est abandonné (il sera recalculé au prochain envoi s'il a encore un sens) */
const ABANDON = new Set(['trop_frequent', 'semaine_fermee', 'semaine_future', 'semaine_invalide', 'donnees_invalides', 'profil_absent']);

async function lireFile(): Promise<EnAttente[]> {
  try {
    const brut = await AsyncStorage.getItem(CLE_FILE);
    const v = brut ? JSON.parse(brut) : [];
    return Array.isArray(v) ? (v as EnAttente[]).filter((x) => x && typeof x.lundi === 'string' && Array.isArray(x.lignes)) : [];
  } catch {
    return [];
  }
}

async function ecrireFile(file: EnAttente[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CLE_FILE, JSON.stringify(file.slice(-4)));
  } catch (e) {
    logger.warn('[classements] file d’envoi non enregistrée', e);
  }
}

export async function lirePartagePoids(): Promise<PartagePoids> {
  try {
    const [p, k] = await Promise.all([AsyncStorage.getItem(CLE_POIDS), AsyncStorage.getItem(CLE_KILOS)]);
    const poids = p === '1';
    return { poids, kilos: poids && k === '1' };
  } catch {
    return { poids: false, kilos: false };
  }
}

export async function noterPartagePoids(partage: PartagePoids): Promise<void> {
  await AsyncStorage.multiSet([
    [CLE_POIDS, partage.poids ? '1' : '0'],
    [CLE_KILOS, partage.poids && partage.kilos ? '1' : '0'],
  ]).catch(() => {});
}

/** Les semaines à envoyer aujourd'hui : la semaine en cours, et le lundi celle d'avant */
export function semainesAEnvoyer(aujourdhui: Date): string[] {
  const jour = dateLocale(aujourdhui);
  const lundi = lundiDe(jour);
  return jour === lundi ? [ajouterJours(lundi, -7), lundi] : [lundi];
}

/** Calcule les résumés et les range dans la file (une seule entrée par semaine, la plus récente) */
async function preparer(aujourdhui: Date): Promise<EnAttente[]> {
  const [seances, pesees, partage] = await Promise.all([getTrainings(30), getWeights(45), lirePartagePoids()]);
  const file = await lireFile();
  for (const lundi of semainesAEnvoyer(aujourdhui)) {
    const r = resumeSemaine(seances as unknown as SeancePourResume[], pesees as unknown as PeseePourResume[], lundi, partage);
    const i = file.findIndex((x) => x.lundi === r.lundi);
    if (i >= 0) file[i] = r;
    else file.push(r);
  }
  // les semaines trop anciennes ne seraient plus acceptées
  const limite = ajouterJours(lundiDe(dateLocale(aujourdhui)), -7);
  const gardee = file.filter((x) => x.lundi >= limite).sort((a, b) => (a.lundi < b.lundi ? -1 : 1));
  await ecrireFile(gardee);
  return gardee;
}

export type ResultatEnvoi = 'envoye' | 'rien' | 'en_attente' | 'eteint';

/** Vide la file : chaque semaine part par submit_week */
async function vider(file: EnAttente[]): Promise<ResultatEnvoi> {
  const c = await obtenirClient();
  if (!c) return 'eteint';
  let reste = [...file];
  let envoye = false;
  for (const item of file) {
    try {
      const { error } = await c.rpc('submit_week', { p_week_start: item.lundi, p_rows: item.lignes });
      if (error) {
        const code = (error.message ?? '').trim();
        if (ABANDON.has(code)) {
          if (code !== 'trop_frequent') logger.warn('[classements] semaine non acceptée', code);
          reste = reste.filter((x) => x.lundi !== item.lundi);
          continue;
        }
        // réseau ou serveur indisponible : on garde tout pour plus tard
        logger.warn('[classements] envoi reporté', code);
        break;
      }
      envoye = true;
      reste = reste.filter((x) => x.lundi !== item.lundi);
    } catch (e) {
      logger.warn('[classements] envoi reporté (réseau)', e);
      break;
    }
  }
  await ecrireFile(reste);
  if (reste.length > 0) return 'en_attente';
  return envoye ? 'envoye' : 'rien';
}

let enCours: Promise<ResultatEnvoi> | null = null;

async function envoyer(aujourdhui: Date): Promise<ResultatEnvoi> {
  if (!(await obtenirClient())) return 'eteint';
  if (!(await idConnecte())) return 'eteint';
  const file = await preparer(aujourdhui);
  const r = await vider(file);
  await AsyncStorage.setItem(CLE_DERNIER_ENVOI, aujourdhui.toISOString()).catch(() => {});
  return r;
}

function uneSeuleFois(aujourdhui: Date): Promise<ResultatEnvoi> {
  if (!enCours) {
    enCours = envoyer(aujourdhui)
      .catch((e) => {
        logger.warn('[classements] envoi', e);
        return 'en_attente' as ResultatEnvoi;
      })
      .finally(() => {
        enCours = null;
      });
  }
  return enCours;
}

async function dernierEnvoi(): Promise<Date | null> {
  try {
    const v = await AsyncStorage.getItem(CLE_DERNIER_ENVOI);
    const d = v ? new Date(v) : null;
    return d && !Number.isNaN(d.getTime()) ? d : null;
  } catch {
    return null;
  }
}

/** Au lancement de l'app : au plus une fois par jour */
export async function envoyerUneFoisParJour(maintenant: Date = new Date()): Promise<ResultatEnvoi> {
  if (!(await obtenirClient())) return 'eteint';
  const d = await dernierEnvoi();
  const file = await lireFile();
  if (d && dateLocale(d) === dateLocale(maintenant) && file.length === 0) return 'rien';
  return uneSeuleFois(maintenant);
}

/** À l'ouverture de l'écran Classements : sauf si un envoi a eu lieu il y a moins d'une heure */
export async function envoyerALOuverture(maintenant: Date = new Date()): Promise<ResultatEnvoi> {
  if (!(await obtenirClient())) return 'eteint';
  const d = await dernierEnvoi();
  if (d && maintenant.getTime() - d.getTime() < 61 * 60 * 1000) {
    const file = await lireFile();
    if (file.length === 0) return 'rien';
  }
  return uneSeuleFois(maintenant);
}
