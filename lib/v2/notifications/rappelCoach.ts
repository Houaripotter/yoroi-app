/**
 * Rappel de séance du coach (5 décembre 2026) : logique pure, testée dans __tests__/unit/rappelCoach.test.ts.
 *
 *  - au plus un rappel par jour (un seul identifiant, reprogrammé à chaque ouverture et après chaque séance) ;
 *  - seulement un jour où ton programme prévoit une séance, et seulement si rien n'est encore noté ce jour là ;
 *  - à ton heure habituelle de séance, calculée sur tes séances passées (heure de début notée) : la médiane du même
 *    jour de la semaine s'il y en a au moins 3, sinon la médiane de toutes, arrondie au quart d'heure ;
 *    sans au moins 3 heures connues, pas de rappel du coach (le rappel d'entraînement classique reste là) ;
 *  - le texte reprend le brief du jour (lib/v2/coach/assistant.ts) en une phrase.
 * Seuils (3 séances, 60 jours, quart d'heure) : règles de coach, pas d'étude.
 */
import { traduire } from '@/lib/i18n/tr';
import { sansMarquage } from '@/lib/v2/texte/segmentsColores';
import { phraseObjectif, texteMinutes, type EntreeBrief } from '@/lib/v2/coach/assistant';

export const ID_RAPPEL_COACH = 'yoroi-rappel-coach';
export const TYPE_RAPPEL_COACH = 'rappel_coach';
export const SEANCES_HEURE_MIN = 3;
export const JOURS_HEURE = 60;

const HHMM = /^(\d{1,2}):(\d{2})/;
const p2 = (n: number) => String(n).padStart(2, '0');
export const isoLocal = (d: Date): string => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const jourJs = (iso: string) => new Date(`${iso}T12:00:00`).getDay();
const ecartJours = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 86400000);

function mediane(l: number[]): number {
  const s = [...l].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Ton heure habituelle de séance (« 18:15 ») pour un jour de la semaine (Date.getDay, 0 = dimanche), sur tes séances
 * des 60 derniers jours qui ont une heure de début. null : pas assez d'heures connues.
 */
export function heureHabituelle(seances: readonly { date?: string | null; start_time?: string | null }[], jourSemaine: number | null, aujourdhui: string): string | null {
  // une seule heure par jour : la première séance du jour
  const parJour = new Map<string, number>();
  for (const t of seances) {
    const d = String(t?.date ?? '').slice(0, 10);
    const m = HHMM.exec(String(t?.start_time ?? ''));
    if (!d || !m || d > aujourdhui || ecartJours(d, aujourdhui) > JOURS_HEURE) continue;
    const h = Number(m[1]);
    const mn = Number(m[2]);
    if (h > 23 || mn > 59) continue;
    // minuit pile : le plus souvent une heure inconnue (séance importée sans heure)
    if (h === 0 && mn === 0) continue;
    const min = h * 60 + mn;
    parJour.set(d, Math.min(parJour.get(d) ?? min, min));
  }
  const toutes = [...parJour].map(([d, min]) => ({ j: jourJs(d), min }));
  const memeJour = jourSemaine === null ? [] : toutes.filter((x) => x.j === jourSemaine);
  const l = memeJour.length >= SEANCES_HEURE_MIN ? memeJour : toutes.length >= SEANCES_HEURE_MIN ? toutes : null;
  if (!l) return null;
  const q = Math.round(mediane(l.map((x) => x.min)) / 15) * 15;
  const r = Math.min(q, 23 * 60 + 45);
  return `${p2(Math.floor(r / 60))}:${p2(r % 60)}`;
}

export type JourCoach = { date: string; jour: unknown; statut: string };

export type DecisionRappel =
  | { envoyer: true; jour: JourCoach; quand: Date; heure: string }
  | { envoyer: false; raison: 'eteint' | 'notifications_coupees' | 'pas_autorise' | 'pas_de_seance' | 'heure_inconnue' };

/**
 * Faut il un rappel du coach, et quand ? Le premier jour prévu par ton programme, pas encore fait, dont l'heure
 * habituelle n'est pas déjà passée. Rien si le rappel est éteint, si les notifications sont coupées dans YOROI ou
 * pas autorisées par le téléphone.
 */
export function decisionRappelCoach(o: {
  actif: boolean;
  notificationsYoroi: boolean;
  autorise: boolean;
  jours: readonly JourCoach[];
  seances: readonly { date?: string | null; start_time?: string | null }[];
  now: Date;
}): DecisionRappel {
  if (!o.actif) return { envoyer: false, raison: 'eteint' };
  if (!o.notificationsYoroi) return { envoyer: false, raison: 'notifications_coupees' };
  if (!o.autorise) return { envoyer: false, raison: 'pas_autorise' };
  const auj = isoLocal(o.now);
  const faits = new Set(o.seances.map((t) => String(t?.date ?? '').slice(0, 10)).filter(Boolean));
  const prevus = o.jours.filter((j) => !!j.jour && j.date >= auj && (j.statut === 'aujourdhui' || j.statut === 'avenir') && !faits.has(j.date));
  if (!prevus.length) return { envoyer: false, raison: 'pas_de_seance' };
  let inconnue = false;
  for (const j of prevus) {
    const heure = heureHabituelle(o.seances, jourJs(j.date), auj);
    if (!heure) {
      inconnue = true;
      continue;
    }
    const [h, m] = heure.split(':').map(Number);
    const [a, mo, d] = j.date.split('-').map(Number);
    const quand = new Date(a, mo - 1, d, h, m, 0, 0);
    if (quand.getTime() <= o.now.getTime() + 60000) continue;
    return { envoyer: true, jour: j, quand, heure };
  }
  return { envoyer: false, raison: inconnue ? 'heure_inconnue' : 'pas_de_seance' };
}

/** Le texte du rappel : le titre dit la séance (« Aujourd’hui : Push »), le corps l'objectif du brief, en une phrase */
export function texteRappelCoach(e: Omit<EntreeBrief, 'restantes'>): { title: string; body: string } {
  const title = traduire('Aujourd’hui : {0}', e.nom);
  if (e.conseil) {
    return { title, body: sansMarquage(phraseObjectif(e.conseil, e.nomExo(e.conseil.nom), e.unite)) };
  }
  return { title, body: sansMarquage(e.minutes > 0 ? traduire('Environ **{0}**, ta séance t’attend.', texteMinutes(e.minutes)) : traduire('Ta séance t’attend.')) };
}
