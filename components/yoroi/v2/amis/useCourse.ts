/**
 * 7 décembre 2026, soir (Houari) : les données de la course pour la période choisie.
 *  - « Cette semaine » : le classement de la semaine (weekly_stats), tel qu'il est déjà lu par useDefi ;
 *  - « Aujourd'hui » : le serveur ne donne que la semaine. Tant que la migration des heures des séances n'est pas
 *    passée (lib/v2/social/heuresServeur.ts), on montre ce que le téléphone sait sûrement : TES séances du jour,
 *    et aucun chiffre inventé pour tes amis. Dès qu'elle existe, tout le monde court sur le jour.
 *  - Les heures des séances (quand le serveur les a, et seulement si elles collent aux scores) rejouent la course
 *    dans le temps, avec les vrais dépassements.
 * Chargé au montage, rechargé quand tes séances changent (YOROI_DATA_CHANGED) ou que la liste d'amis change.
 */
import { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import type { EntreeClassement } from '@/lib/v2/social/classement';
import { rangsAvecEgalite } from '@/lib/v2/social/course';
import { compterDans, heuresLocales, tempsCoherents } from '@/lib/v2/social/courseTemps';
import type { PeriodeCourse } from '@/lib/v2/social/courseTemps';
import { envoyerMesHeures, lireHeuresServeur, serveurSansHeures } from '@/lib/v2/social/heuresServeur';
import type { HeuresServeur } from '@/lib/v2/social/heuresServeur';
import { dateLocale, lundiDe } from '@/lib/v2/social/resumeSemaine';

export interface DonneesCourse {
  periode: PeriodeCourse;
  /** le classement complet de la période, trié (meilleur d'abord), avec les vrais rangs */
  entrees: EntreeClassement[];
  /** les heures des séances de chacun dans la fenêtre, seulement si elles collent aux scores ; sinon null */
  temps: Record<string, number[]> | null;
  /** la fenêtre rejouée par l'animation, en ms : début de la période, puis maintenant */
  debut: number;
  fin: number;
  /** « Aujourd'hui » sans les données de tes amis : toi seul sur la piste */
  seulMoi: boolean;
}

/** Minuit aujourd'hui et le lundi de la semaine du serveur (weekly_stats compte du lundi au dimanche) */
function fenetres(maintenant: number): { minuit: number; lundi: number } {
  const d = new Date(maintenant);
  const minuit = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const lundi = new Date(`${lundiDe(dateLocale(d))}T00:00:00`).getTime();
  return { minuit, lundi };
}

/** Le classement d'une période à partir des scores, ex aequo au même rang, trié comme les classements */
export function reclasser(entrees: readonly EntreeClassement[], scores: Record<string, number>): EntreeClassement[] {
  const avec = entrees.map((e) => ({ ...e, seances: scores[e.id] ?? 0, minutes: 0, jours: 0, rounds: 0, victoires: 0 }));
  const rangs = rangsAvecEgalite(avec.map((e) => ({ id: e.id, score: e.seances })));
  return avec.map((e) => ({ ...e, rang: rangs[e.id] })).sort((a, b) => b.seances - a.seances || a.pseudo.localeCompare(b.pseudo));
}

/** Construit les données de la course (partie pure, testée) */
export function construireCourse(periode: PeriodeCourse, entreesSemaine: readonly EntreeClassement[], serveur: HeuresServeur, mesHeures: readonly number[], maintenant: number): DonneesCourse {
  const { minuit, lundi } = fenetres(maintenant);
  const fin = maintenant + 1;
  if (periode === 'semaine') {
    const entrees = [...entreesSemaine];
    return { periode, entrees, temps: serveur.ok ? tempsCoherents(entrees, serveur.temps, lundi, fin) : null, debut: lundi, fin, seulMoi: false };
  }
  if (serveur.ok) {
    // seulement ceux dont on connaît les heures (toi toujours, avec tes séances du téléphone si besoin)
    const connus = new Set(serveur.connus);
    const scores: Record<string, number> = {};
    const temps: Record<string, number[]> = { ...serveur.temps };
    const presents = entreesSemaine.filter((e) => e.moi || connus.has(e.id));
    for (const e of presents) {
      if (e.moi && !connus.has(e.id)) temps[e.id] = mesHeures.filter((t) => t >= minuit && t < fin);
      scores[e.id] = compterDans(temps[e.id] ?? [], minuit, fin);
    }
    const entrees = reclasser(presents, scores);
    if (entrees.length < 2) {
      return { periode, entrees, temps: tempsCoherents(entrees, temps, minuit, fin), debut: minuit, fin, seulMoi: true };
    }
    return { periode, entrees, temps: tempsCoherents(entrees, temps, minuit, fin), debut: minuit, fin, seulMoi: false };
  }
  const moi = entreesSemaine.find((e) => e.moi);
  if (!moi) return { periode, entrees: [], temps: null, debut: minuit, fin, seulMoi: true };
  const miennes = mesHeures.filter((t) => t >= minuit && t < fin);
  const entrees = reclasser([moi], { [moi.id]: miennes.length });
  return { periode, entrees, temps: { [moi.id]: [...miennes] }, debut: minuit, fin, seulMoi: true };
}

export function useDonneesCourse(periode: PeriodeCourse, entreesSemaine: readonly EntreeClassement[]): DonneesCourse {
  const [lu, setLu] = useState<{ serveur: HeuresServeur; mesHeures: number[]; maintenant: number }>(() => ({ serveur: { ok: false, temps: {}, connus: [] }, mesHeures: [], maintenant: Date.now() }));
  const ids = useMemo(() => entreesSemaine.map((e) => e.id).sort().join(','), [entreesSemaine]);

  useEffect(() => {
    let vivant = true;
    const charger = async () => {
      const maintenant = Date.now();
      let mesHeures: number[] = [];
      try {
        const { getTrainings } = await import('@/lib/database');
        mesHeures = heuresLocales((await getTrainings(9)) as never[]);
      } catch (e) {
        logger.warn('[course] lecture de tes séances', e);
      }
      let serveur: HeuresServeur = { ok: false, temps: {}, connus: [] };
      if (ids && !serveurSansHeures()) {
        const { minuit, lundi } = fenetres(maintenant);
        await envoyerMesHeures(mesHeures, maintenant);
        serveur = await lireHeuresServeur(Math.min(minuit, lundi), maintenant + 60000);
      }
      if (vivant) setLu({ serveur, mesHeures, maintenant: Date.now() });
    };
    void charger();
    const sub = DeviceEventEmitter.addListener('YOROI_DATA_CHANGED', () => void charger());
    return () => {
      vivant = false;
      sub.remove();
    };
  }, [ids]);

  return useMemo(() => construireCourse(periode, entreesSemaine, lu.serveur, lu.mesHeures, lu.maintenant), [periode, entreesSemaine, lu]);
}
