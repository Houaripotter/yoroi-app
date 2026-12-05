/**
 * La copie iCloud sans données venues d'Apple Santé (5 décembre 2026). Pur, testé dans
 * __tests__/unit/sauvegardeSansSante.test.ts.
 *
 * Règle Apple 5.1.3 (ii) : une app ne doit pas ranger de données de santé personnelles dans iCloud.
 * La copie automatique iCloud (coffre de l'app, dossier iCloud Drive relié) passe donc par copieSansSante().
 * La sauvegarde locale (fichier exporté) et la sauvegarde en ligne chiffrée gardent tout.
 * Rien n'est perdu : sur un nouveau téléphone, ces données reviennent d'Apple Santé elle même.
 *
 * Ce qui est retiré :
 *  1. la table health_data (pas, fréquence cardiaque, VFC, calories, distance... lus dans Santé) ;
 *  2. pour une séance importée de Santé : fréquence cardiaque (moyenne, max, min) et détail de l'entraînement ;
 *  3. les pesées et les compositions dont la source n'est pas une saisie de YOROI ;
 *  4. les nuits venues de Santé ;
 *  5. les dernières valeurs lues dans Santé (@yoroi_health_last_*, FC de repos, VFC, pas du jour...).
 * Une source inconnue compte comme « venue de Santé » : dans le doute, elle ne va pas dans iCloud.
 */

/** Sources écrites par YOROI lui même (saisie, onboarding, photo de balance, imports de fichiers) */
const SOURCES_APP = new Set([
  '', 'manual', 'manuel', 'saisie', 'onboarding', 'import', 'csv', 'balance_photo', 'camera', 'photo', 'scan',
  'measurement', 'composition', 'weight', 'record', 'seance', 'seances', 'programme', 'yoroi',
]);

/** Clés de l'app qui ne contiennent que des valeurs lues dans Santé */
const CLES_SANTE: RegExp[] = [
  /^@yoroi_health_last_/,
  /^@yoroi_health_max_hr$/,
  /^@yoroi_hrv_current$/,
  /^@yoroi_resting_heart_rate$/,
  /^@yoroi_steps_today$/,
  /^@yoroi_stats_health_base_v3$/,
  /^@yoroi_last_sleep_quality$/,
];

/** Listes de nuits : on garde les nuits saisies, on retire celles de Santé */
const CLES_NUITS = new Set(['@yoroi_sleep_entries', '@yoroi_sleep_history']);
/** Liste des compositions corporelles : on garde celles saisies dans l'app */
const CLES_COMPOSITIONS = new Set(['@yoroi_body_composition']);

const CHAMPS_FC = ['heart_rate', 'max_heart_rate', 'min_heart_rate', 'avg_heart_rate', 'average_heart_rate', 'averageHeartRate', 'maxHeartRate', 'workout_details_json', 'heart_rate_json', 'hr_series_json'];

export function cleSante(cle: string): boolean {
  return CLES_SANTE.some((r) => r.test(cle));
}

export function sourceDeLApp(source: unknown): boolean {
  if (source === null || source === undefined) return true;
  return SOURCES_APP.has(String(source).trim().toLowerCase());
}

/** Une séance importée d'Apple Santé (ou d'une montre via Santé) */
export function seanceDeSante(s: Record<string, unknown>): boolean {
  if (s.healthkit_uuid) return true;
  return /apple|health|sante|santé|watch/i.test(String(s.source ?? ''));
}

function nuitDeSante(n: Record<string, unknown>): boolean {
  return /healthkit|apple|health|sante|santé|watch/i.test(String(n?.source ?? ''));
}

function sansFc<T extends Record<string, unknown>>(s: T): T {
  if (!seanceDeSante(s)) return s;
  const c: Record<string, unknown> = { ...s };
  for (const k of CHAMPS_FC) if (k in c) c[k] = null;
  return c as T;
}

const objet = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Filtre une liste rangée en texte JSON ; renvoie le texte tel quel s'il n'est pas lisible */
function filtrerTexte(brut: string, garder: (x: Record<string, unknown>) => boolean): string {
  try {
    const v = JSON.parse(brut);
    if (!Array.isArray(v)) return brut;
    return JSON.stringify(v.filter((x) => !objet(x) || garder(x)));
  } catch {
    return brut;
  }
}

function filtrerCarte(carte: unknown): Record<string, string> | unknown {
  if (!objet(carte)) return carte;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(carte)) {
    if (cleSante(k)) continue;
    if (typeof v === 'string' && CLES_NUITS.has(k)) out[k] = filtrerTexte(v, (n) => !nuitDeSante(n));
    else if (typeof v === 'string' && CLES_COMPOSITIONS.has(k)) out[k] = filtrerTexte(v, (c) => sourceDeLApp(c.source));
    else out[k] = v;
  }
  return out;
}

/**
 * Une copie de la sauvegarde sans rien d'origine Santé. L'objet reçu n'est jamais modifié.
 * Le bloc integrity est retiré : l'appelant le recalcule sur la copie.
 */
export function copieSansSante<T>(donnees: T): T {
  const d = JSON.parse(JSON.stringify(donnees)) as Record<string, unknown>;
  delete d.integrity;

  if (Array.isArray(d.weights)) d.weights = (d.weights as Record<string, unknown>[]).filter((w) => !objet(w) || sourceDeLApp(w.source));
  if (Array.isArray(d.trainings)) d.trainings = (d.trainings as Record<string, unknown>[]).map((s) => (objet(s) ? sansFc(s) : s));
  if (Array.isArray(d.sleepEntries)) d.sleepEntries = (d.sleepEntries as Record<string, unknown>[]).filter((n) => !objet(n) || !nuitDeSante(n));
  if (Array.isArray(d.bodyCompositions)) d.bodyCompositions = (d.bodyCompositions as Record<string, unknown>[]).filter((c) => !objet(c) || sourceDeLApp(c.source));

  if (objet(d.allTables)) {
    const t = { ...(d.allTables as Record<string, unknown>) };
    delete t.health_data;
    for (const nom of ['trash_trainings', 'trainings']) {
      if (Array.isArray(t[nom])) t[nom] = (t[nom] as Record<string, unknown>[]).map((s) => (objet(s) ? sansFc(s) : s));
    }
    if (Array.isArray(t.weights)) t.weights = (t.weights as Record<string, unknown>[]).filter((w) => !objet(w) || sourceDeLApp(w.source));
    d.allTables = t;
  }
  d.allStorage = filtrerCarte(d.allStorage);
  d.allSecure = filtrerCarte(d.allSecure);
  return d as T;
}
