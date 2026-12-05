/**
 * Le bilan après import, côté app (5 décembre 2026) : prépare les séances importées, lit le profil (espace et dernière
 * pesée), calcule le bilan (lib/v2/coach/bilanImport.ts, pur) et garde le DERNIER bilan pour le rouvrir plus tard
 * (écran app/bilan-import.tsx, lien « Revoir mon bilan » de la reprise).
 */
import { uniteDepuisReglage, type UnitePoids } from '@/lib/v2/unitePoids';
import { chargerPasPile, pasDe } from '@/lib/v2/seances/pasPile';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLatestWeight } from '@/lib/database';
import type { Training } from '@/lib/database';
import { logger } from '@/lib/security/logger';
import type { SeanceLue as SeanceCarnet } from '@/lib/v2/import/carnet';
import { dureeEstimee, versExercice } from '@/lib/v2/import/enregistrerCarnet';
import { adapterMusclesExercice } from '@/lib/v2/coach/analyseHistorique';
import type { SeanceLue } from '@/lib/v2/coach/analyseHistorique';
import { musclesExercice } from '@/lib/v2/seances/musclesExercices';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { traduire } from '@/lib/i18n/tr';
import { calculerBilanImport } from './bilanImport';
import type { BilanApresImport, ProfilBilan } from './bilanImport';

export const CLE_BILAN_IMPORT = 'yoroi_bilan_import_dernier';

/** Les séances lues dans le fichier, au format des séances enregistrées (le même que enregistrerCarnet) */
export function versSeancesBilan(l: readonly SeanceCarnet[]): SeanceLue[] {
  return l.map((s) => ({
    date: s.date,
    exercises: s.exos.map(versExercice) as Training['exercises'],
    notes: [s.titre, s.description].filter(Boolean).join('\n') || undefined,
    duration_minutes: dureeEstimee(s),
  }));
}

const aujourdhuiIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Ce que le profil sait : jamais d'erreur, un profil vide au pire */
export async function lireProfilBilan(): Promise<ProfilBilan> {
  const p: ProfilBilan = {};
  try {
    const { getEspace } = await import('@/lib/v2/espace');
    const e = await getEspace();
    Object.assign(p, { objectifs: e.objectifs ?? null, objectifsCoach: e.objectifsCoach ?? null, experience: e.experience ?? null, tempsSeance: e.tempsSeance ?? null, joursSemaine: e.joursSemaine ?? null });
  } catch (e) {
    logger.warn('[BilanImport] espace illisible', e);
  }
  try {
    const w = await getLatestWeight();
    if (w && w.weight > 0) p.poidsKg = w.weight;
  } catch {
    // sans poids, les conseils de nutrition restent en grammes par kilo
  }
  return p;
}

/** L'unité de poids des réglages (@yoroi_settings, weight_unit), kg par défaut */
async function lireUnite(): Promise<UnitePoids> {
  try {
    const raw = await AsyncStorage.getItem('@yoroi_settings');
    return uniteDepuisReglage(raw ? JSON.parse(raw)?.weight_unit : null);
  } catch {
    return 'kg';
  }
}

/** Calcule le bilan des séances importées et le garde comme dernier bilan */
export async function preparerEtGarderBilan(seances: readonly SeanceCarnet[]): Promise<BilanApresImport | null> {
  try {
    const profil = await lireProfilBilan();
    const b = calculerBilanImport(versSeancesBilan(seances), profil, {
      aujourdhui: aujourdhuiIso(),
      musclesDe: adapterMusclesExercice((e) => musclesExercice(e)),
      nomExo: (n) => traduire(nomFr(n)),
      unite: await lireUnite(),
      pasPile: pasDe.bind(null, await chargerPasPile()),
    });
    await AsyncStorage.setItem(CLE_BILAN_IMPORT, JSON.stringify(b));
    return b;
  } catch (e) {
    logger.error('[BilanImport] bilan impossible', e);
    return null;
  }
}

/** Le dernier bilan gardé, null s'il n'y en a pas */
export async function lireDernierBilan(): Promise<BilanApresImport | null> {
  try {
    const t = await AsyncStorage.getItem(CLE_BILAN_IMPORT);
    if (!t) return null;
    const b = JSON.parse(t) as BilanApresImport;
    return b && b.version === 1 && Array.isArray(b.corriger) ? b : null;
  } catch {
    return null;
  }
}
