/**
 * 11 décembre 2026 : relie l'entraînement de la montre (Apple Santé) à la séance YOROI faite au même moment.
 * Les règles (même type, mêmes heures à quelques minutes près) sont dans ./rattachementMontre.ts (pur, testé).
 *
 * Deux portes d'entrée :
 * - rattacherApresSeance(id) : juste après « Terminer » une séance en direct (lib/v2/seance/save.ts). La montre
 *   peut finir après le téléphone : nouvel essai à 20 s, 1 min, 3 min puis 8 min, sans rien bloquer ;
 * - rattacherEntrainementSante(brut) : quand Santé signale un nouvel entraînement (lib/healthConnect.ios.ts,
 *   processNewWorkout, aussi au retour au premier plan). Rattaché, il ne crée plus de deuxième séance.
 * iPhone seulement. Aucune nouvelle autorisation : la lecture des entraînements est déjà demandée.
 */
import { DeviceEventEmitter, Platform } from 'react-native';
import { deleteTraining, openDatabase } from '@/lib/database';
import { logger } from '@/lib/security/logger';
import { DATA_CHANGED_EVENT } from '@/lib/v2/useWeightData';
import { addDismissedImportIds, getDismissedImportIds } from '@/lib/v2/seances/dismissedImports';
import { copieImporteeSansAjout, lireEntrainementSante, rattachementApresSeance, rattachementPour } from './rattachementMontre';
import type { EntrainementLu, Rattachement, SeanceYoroi } from './rattachementMontre';
import { santeLisible } from './lectureMontre';

/** Émis quand une séance vient de recevoir les données de la montre : { id } */
export const SEANCE_MONTRE_RATTACHEE_EVENT = 'YOROI_SEANCE_MONTRE_RATTACHEE';

/** Délais des essais après la séance (la montre écrit parfois dans Santé quelques minutes plus tard) */
const ESSAIS_MS = [0, 20_000, 60_000, 3 * 60_000, 8 * 60_000];

const COLONNES = 'id, sport, date, start_time, duration_minutes, healthkit_uuid, exercises, calories, distance, heart_rate, max_heart_rate';

type Db = Awaited<ReturnType<typeof openDatabase>>;

type Sante = {
  lireEntrainementsDepuis?: (depuisMs: number) => Promise<unknown[] | null>;
  enrichirSeanceImportee?: (uuid: string, trainingId: number, debutIso?: string, dureeMin?: number) => Promise<void>;
};

function sante(): Sante | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('@/lib/healthConnect') as { healthConnect: Sante }).healthConnect ?? null;
  } catch {
    return null;
  }
}

const jourLocal = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Les séances YOROI sans identifiant Santé du jour de l'entraînement (et de la veille, pour minuit) */
async function seancesDuJour(db: Db, w: EntrainementLu): Promise<SeanceYoroi[]> {
  const rows = await db.getAllAsync<SeanceYoroi>(
    `SELECT ${COLONNES} FROM trainings WHERE substr(date, 1, 10) IN (?, ?) AND (healthkit_uuid IS NULL OR healthkit_uuid = '')`,
    [jourLocal(w.debutMs), jourLocal(w.debutMs - 86_400_000)],
  );
  return rows ?? [];
}

/**
 * Une copie importée du même entraînement déjà en base (la montre avait fini avant le téléphone) : à la corbeille
 * si rien n'y a été ajouté à la main. Renvoie faux si une copie complétée à la main reste : on ne rattache pas.
 */
async function retirerCopieImportee(db: Db, uuid: string, gardeId: number): Promise<boolean> {
  const rows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM trainings WHERE healthkit_uuid = ? AND id != ?', [uuid, gardeId]);
  for (const row of rows ?? []) {
    if (!copieImporteeSansAjout(row)) return false;
    await deleteTraining(Number(row.id));
  }
  return true;
}

/** Écrit le rattachement ; renvoie l'id de la séance YOROI, null si rien n'a été écrit */
async function appliquer(db: Db, r: Rattachement, w: EntrainementLu): Promise<number | null> {
  if (r.type === 'deja') {
    await addDismissedImportIds([w.id]);
    return r.id;
  }
  if (!(await retirerCopieImportee(db, w.id, r.id))) return null;
  if (r.type === 'seance') {
    const p = r.patch;
    const res = await db.runAsync(
      `UPDATE trainings SET healthkit_uuid = ?, duration_minutes = ?, distance = ?, heart_rate = ?, max_heart_rate = ?, calories = ?,
         calories_source = COALESCE(?, calories_source), calories_appareil = COALESCE(?, calories_appareil), calories_mesurees = COALESCE(?, calories_mesurees)
       WHERE id = ? AND (healthkit_uuid IS NULL OR healthkit_uuid = '')`,
      [p.healthkit_uuid, p.duration_minutes, p.distance, p.heart_rate, p.max_heart_rate, p.calories,
        p.calories_source ?? null, p.calories_appareil ?? null, p.calories_mesurees ?? null, r.id],
    );
    if ((res?.changes ?? 0) === 0) return null;
    // la trace GPS, la courbe de FC et les zones, comme pour une séance importée
    const s = sante();
    if (s?.enrichirSeanceImportee) {
      s.enrichirSeanceImportee(w.id, r.id, w.debutIso, p.duration_minutes).catch((e) => logger.warn('[lierMontre] Détails de la montre non lus', e));
    }
  } else {
    await db.runAsync('UPDATE trainings SET exercises = ? WHERE id = ?', [JSON.stringify(r.exercises), r.id]);
    if (r.calories) {
      await db.runAsync(
        'UPDATE trainings SET calories = ?, calories_source = ?, calories_appareil = ?, calories_mesurees = ? WHERE id = ? AND (calories IS NULL OR calories = 0)',
        [r.calories.calories, r.calories.calories_source, r.calories.calories_appareil, r.calories.calories_mesurees, r.id],
      );
    }
    // l'entraînement vit dans l'exercice : il ne revient pas comme une séance à part
    await addDismissedImportIds([w.id]);
  }
  DeviceEventEmitter.emit(DATA_CHANGED_EVENT);
  DeviceEventEmitter.emit(SEANCE_MONTRE_RATTACHEE_EVENT, { id: r.id });
  logger.info(`[lierMontre] Entraînement de la montre relié à la séance #${r.id} (${r.type})`);
  return r.id;
}

/**
 * Appelé pour chaque nouvel entraînement de Santé, avant de l'importer. Renvoie l'id de la séance YOROI qui l'a
 * reçu (l'entraînement n'est alors pas importé à part), ou null (import normal).
 */
export async function rattacherEntrainementSante(brut: unknown): Promise<{ trainingId: number } | null> {
  if (Platform.OS !== 'ios') return null;
  try {
    const w = lireEntrainementSante(brut as Parameters<typeof lireEntrainementSante>[0]);
    if (!w || !w.famille) return null;
    const db = await openDatabase();
    const r = rattachementPour(w, await seancesDuJour(db, w));
    if (!r) return null;
    const id = await appliquer(db, r, w);
    return id ? { trainingId: id } : null;
  } catch (e) {
    logger.warn('[lierMontre] Rattachement impossible, import normal', e);
    return null;
  }
}

/** Identifiants Santé déjà portés par une autre séance YOROI ou rangés dans un exercice */
async function idsPris(db: Db, id: number): Promise<Set<string>> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    "SELECT * FROM trainings WHERE healthkit_uuid IS NOT NULL AND healthkit_uuid != '' AND id != ?",
    [id],
  );
  const pris = new Set<string>(await getDismissedImportIds().catch(() => new Set<string>()));
  // une copie importée sans ajout n'est pas « prise » : elle partira au rattachement
  for (const row of rows ?? []) if (!copieImporteeSansAjout(row)) pris.add(String(row.healthkit_uuid));
  return pris;
}

/** Un essai : vrai si la séance est reliée (ou ne peut plus l'être), faux pour réessayer plus tard */
async function essai(id: number): Promise<boolean> {
  const db = await openDatabase();
  const t = await db.getFirstAsync<SeanceYoroi>(`SELECT ${COLONNES} FROM trainings WHERE id = ?`, [id]);
  if (!t) return true;
  if (t.healthkit_uuid) return true;
  const s = sante();
  if (!s?.lireEntrainementsDepuis) return true;
  const debut = new Date(`${String(t.date).slice(0, 10)}T00:00:00`).getTime() - 86_400_000;
  const brut = await s.lireEntrainementsDepuis(Number.isFinite(debut) ? debut : Date.now() - 2 * 86_400_000);
  const liste = (brut ?? []).map((b) => lireEntrainementSante(b as Parameters<typeof lireEntrainementSante>[0])).filter((w): w is EntrainementLu => !!w);
  const trouve = rattachementApresSeance(t, liste, await idsPris(db, id));
  if (!trouve) return false;
  return (await appliquer(db, trouve.r, trouve.w)) !== null;
}

const enCours = new Set<number>();

/** Après une séance en direct : cherche l'entraînement de la montre maintenant, puis encore quelques fois */
export function rattacherApresSeance(id: number): void {
  if (Platform.OS !== 'ios' || !id || enCours.has(id) || !santeLisible()) return;
  enCours.add(id);
  let n = 0;
  const suivant = () => {
    if (n >= ESSAIS_MS.length) {
      enCours.delete(id);
      return;
    }
    const delai = ESSAIS_MS[n] - (n > 0 ? ESSAIS_MS[n - 1] : 0);
    n += 1;
    setTimeout(() => {
      essai(id)
        .then((fini) => (fini ? enCours.delete(id) : suivant()))
        .catch((e) => {
          logger.warn('[lierMontre] Essai de rattachement raté', e);
          suivant();
        });
    }, delai);
  };
  suivant();
}
