/**
 * Les chiffres des cartes de partage classiques d'une séance de musculation (1er décembre 2026, Houari :
 * « que les utilisateurs retrouvent les cartes qu'ils avaient avant, sans trop innover »).
 * Durée, volume, records, exercices et leurs séries, muscles travaillés, groupes pour le radar, 7 derniers jours.
 * Données pures, aucun composant.
 */
import { getTrainingById, getTrainings } from '@/lib/database';
import type { Training } from '@/lib/database';
import { logger } from '@/lib/security/logger';
import { durationOf, exercisesOf, tonnage, workSetsOf } from '@/lib/v2/trainingWeek';
import { dedupeTrainings } from '@/lib/v2/seances/dedupe';
import { recordsDe, trier } from '@/lib/v2/cartes/exploits';
import { musclesDeSeance } from '@/lib/v2/cartes/donneesEnPlus';
import { jourDe } from '@/lib/v2/dateLocale';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { LANG, LANGUES_INFO, traduire } from '@/lib/i18n/tr';
import type { ZoneId } from '@/lib/v2/programmes/zones';
import { meilleureSerie, nomVraiSport } from './toutesCartes';
import type { MeilleureSerie } from './toutesCartes';

export type GroupeRadar = 'Pectoraux' | 'Dos' | 'Épaules' | 'Bras' | 'Jambes' | 'Abdos';
export const GROUPES_RADAR: GroupeRadar[] = ['Dos', 'Jambes', 'Pectoraux', 'Bras', 'Abdos', 'Épaules'];

export type SeanceClassique = {
  titre: string;
  dureeMin: number;
  volumeKg: number;
  /** 8 décembre 2026 (comme Hevy) : la meilleure série de chaque exercice, et s'il y a un record dessus */
  exercices: { nom: string; series: number; meilleure?: MeilleureSerie | null; record?: boolean }[];
  records: { valeur: string; unite: string; exercice: string }[];
  zones: ZoneId[];
  radar: Record<GroupeRadar, number>;
  /** les 7 derniers jours jusqu'au jour de la séance, du plus ancien au plus récent */
  jours: { lettre: string; fait: boolean }[];
};

/** « 1h 8min », « 45min » */
export function dureeTexte(min: number): string {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}min` : `${m}min`;
}

/** « 6 815 » */
  // séparateur des milliers de la langue du téléphone (6 815 en français, 6,815 en japonais)
export function milliers(n: number): string {
  return String(Math.round(Math.max(0, n))).replace(/\B(?=(\d{3})+(?!\d))/g, LANGUES_INFO[LANG].milliers);
}

function moinsJours(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() - n);
  return jourDe(d);
}

export async function chargerSeanceClassique(id: number): Promise<SeanceClassique | null> {
  const t = await getTrainingById(id);
  if (!t) return null;
  let tous: Training[] = [];
  try {
    tous = dedupeTrainings((await getTrainings()) ?? []);
  } catch (e) {
    logger.warn('[cartes classiques] séances', e);
  }
  if (!tous.some((x) => x.id === id)) tous = [...tous, t];
  const tries = trier(tous);
  const avant = tries.slice(0, Math.max(0, tries.findIndex((x) => x.id === id)));
  const records = recordsDe(t, avant)
    .filter((r) => r.type === 'record_charge')
    .map((r) => ({ valeur: r.hero.value, unite: r.hero.unit ?? 'kg', exercice: r.accroche }));
  const avecRecord = new Set(records.map((r) => r.exercice.trim().toLowerCase()));
  const exercices = exercisesOf(t)
    .map((e) => {
      const series = workSetsOf(e);
      const nom = sansTiret(traduire(e.name ?? ''));
      return { nom, series: series.length, meilleure: meilleureSerie(series), record: avecRecord.has(nom.trim().toLowerCase()) || avecRecord.has(sansTiret(e.name ?? '').trim().toLowerCase()) };
    })
    .filter((e) => e.nom && e.series > 0);
  const m = musclesDeSeance(t);
  const radar = Object.fromEntries(GROUPES_RADAR.map((g) => [g, 0])) as Record<GroupeRadar, number>;
  for (const g of m?.groupes ?? []) if (g.nom in radar) radar[g.nom as GroupeRadar] += g.series;
  const jour = jourDe(t.date);
  const faits = new Set(tous.map((x) => jourDe(x.date)));
  const lettres = traduire('D,L,M,M,J,V,S').split(',');
  const jours = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const d = moinsJours(jour, n);
    return { lettre: lettres[new Date(`${d}T12:00:00`).getDay()] ?? '', fait: faits.has(d) };
  });
  return {
    // 8 décembre 2026 : le vrai nom du sport, jamais « Autre »
    titre: nomVraiSport(t.sport),
    dureeMin: durationOf(t),
    volumeKg: tonnage(t),
    exercices,
    records,
    zones: (m?.zones ?? []) as ZoneId[],
    radar,
    jours,
  };
}
