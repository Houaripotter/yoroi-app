/**
 * Progression des charges d'un programme (24 octobre 2026). Donnees pures, testees dans
 * __tests__/unit/programmes.test.ts.
 *
 * Regle de l'ACSM (position stand 2009, Progression models in resistance training for healthy adults) :
 * quand tu fais une ou deux repetitions de plus que prevu sur deux seances d'affilee, la charge monte
 * de 2 a 10 %. Ici : si tes DEUX dernieres seances sur l'exercice ont atteint le haut de la fourchette
 * sur toutes les series, a la meme charge, la charge monte d'environ 5 % (arrondie a 1,25 kg, au moins
 * 1,25 kg) et tu repars du bas de la fourchette. Sinon tu gardes la charge et tu cherches une repetition
 * de plus. Au poids du corps, la progression passe par les repetitions.
 *
 * 29 novembre 2026 (audit du coach) :
 *  - le pas de charge suit le materiel : barre 2,5 kg, halteres 2 kg, kettlebell 4 kg, machine et poulie 5 kg ;
 *  - quand ce pas ferait plus de 10 % de la charge (petits exercices), la charge ne monte pas tout de suite :
 *    la fourchette s'allonge de 2 repetitions, et la charge monte quand ce nouveau haut est tenu deux fois
 *    (Plotkin 2022 : progresser en repetitions fait aussi progresser) ;
 *  - recul : deux seances de suite a la meme charge avec au moins la moitie des series sous le bas de la
 *    fourchette, la charge baisse d'environ 7,5 % (au moins un pas) ;
 *  - au poids du corps, la version plus dure ou plus facile est nommee (VARIANTES).
 */
import type { ExoProgramme } from './types';

export type SerieFaite = { weight: number; reps: number };

export type Proposition = {
  /** series pre-remplies (charge en kg, repetitions visees) */
  series: SerieFaite[];
  /** ce qui a ete decide, pour l'afficher */
  raison: 'premiere' | 'monte' | 'garde' | 'poids_du_corps' | 'variante' | 'legere' | 'baisse' | 'plus_facile';
  /** nouvelle charge quand elle monte ou baisse, en kg */
  nouvelleCharge?: number;
  /** 29 novembre 2026 : l'exercice a faire a la place (variante : plus dur, plus_facile : plus facile), nom exact de la bibliotheque */
  variante?: string;
  /** 29 novembre 2026 : le haut de la fourchette allonge quand le pas de charge est trop gros pour cet exercice */
  repsMax?: number;
};

const PAS_KG = 1.25;
export const HAUSSE = 0.05;
/** au dela, le pas de charge est trop gros : on progresse d'abord en repetitions */
export const SAUT_MAX = 0.1;
/** repetitions ajoutees au haut de la fourchette quand le pas est trop gros */
export const REPS_EN_PLUS = 2;
export const BAISSE = 0.075;

function arrondi(kg: number, pas = PAS_KG): number {
  return Math.round(kg / pas) * pas;
}

const plier = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Le plus petit pas de charge realiste pour cet exercice, d'apres son nom : barre 2,5 kg (1,25 kg par cote),
 * halteres 2 kg, kettlebell 4 kg, machine et poulie 5 kg. Sans indice : 2,5 kg.
 */
export function pasDeCharge(nom: string): number {
  const n = plier(nom);
  if (/kettlebell|\bkb\b/.test(n)) return 4;
  if (/haltere|dumbbell|goblet/.test(n)) return 2;
  if (/machine|poulie|cable|presse|leg curl|leg extension|tirage|pec deck|butterfly|pulldown|seated row|low row|face pull|crunch poulie|pull over poulie|smith|hack squat|pendulum|abducteur|adducteur|mollets debout|mollets assis|kick-back machine/.test(n)) return 5;
  return 2.5;
}

/** Charge de travail d'une seance : la plus lourde, les series d'echauffement plus legeres ne comptent pas */
export function chargeDeTravail(series: SerieFaite[]): number {
  return series.reduce((m, s) => Math.max(m, Number(s.weight) || 0), 0);
}

/** Les series faites a la charge de travail */
function seriesDeTravail(series: SerieFaite[]): SerieFaite[] {
  const w = chargeDeTravail(series);
  return series.filter((s) => (Number(s.weight) || 0) === w && (Number(s.reps) || 0) > 0);
}

/** Toutes les series a la charge de travail ont atteint au moins `reps` repetitions */
export function hautAtteint(series: SerieFaite[], reps: number): boolean {
  const travail = seriesDeTravail(series);
  return travail.length > 0 && travail.every((s) => s.reps >= reps);
}

/** Au moins la moitie des series de travail sous `reps` repetitions */
export function basRate(series: SerieFaite[], reps: number): boolean {
  const travail = seriesDeTravail(series);
  return travail.length > 0 && travail.filter((s) => s.reps < reps).length * 2 >= travail.length;
}

/** Charge suivante : environ +5 %, arrondie au pas du materiel, jamais moins d'un pas */
export function chargeSuivante(kg: number, pas = PAS_KG): number {
  return Math.max(arrondi(kg * (1 + HAUSSE), pas), arrondi(kg, pas) + pas);
}

/** Charge allegee : environ -7,5 %, arrondie au pas, au moins un pas de moins ; 0 si on ne peut pas descendre */
export function chargeAllegee(kg: number, pas = PAS_KG): number {
  const v = Math.min(arrondi(kg * (1 - BAISSE), pas), arrondi(kg, pas) - pas);
  return v > 0 ? v : 0;
}

/**
 * 29 novembre 2026 : au poids du corps, la version suivante. facile : quand le bas de la fourchette n'est pas tenu
 * deux fois ; dur : quand le haut est tenu deux fois. Noms exacts de constants/exerciseLibrary.ts (verifie par les tests).
 */
export const VARIANTES: Record<string, { facile?: string; dur?: string }> = {
  'Knee Push-up': { dur: 'Incline Push-up' },
  'Incline Push-up': { facile: 'Knee Push-up', dur: 'Pompes (Poids du corps)' },
  'Pompes (Poids du corps)': { facile: 'Incline Push-up', dur: 'Pompes Déclinées' },
  'Pompes Déclinées': { facile: 'Pompes (Poids du corps)', dur: 'Archer Push-ups' },
  'Pompes Diamant': { facile: 'Pompes (Poids du corps)', dur: 'Archer Push-ups' },
  'Diamond Push-ups': { facile: 'Pompes (Poids du corps)', dur: 'Archer Push-ups' },
  'Archer Push-ups': { facile: 'Pompes Déclinées', dur: 'One Arm Push-up' },
  'Pike Push-ups': { facile: 'Pompes (Poids du corps)', dur: 'Handstand Push-ups' },
  'Negative Pull-up': { facile: 'Tirage Poitrine (Lat Pulldown)', dur: 'Band Assisted Pull-up' },
  'Band Assisted Pull-up': { facile: 'Negative Pull-up', dur: 'Tractions (Pronation)' },
  'Tractions (Pronation)': { facile: 'Band Assisted Pull-up', dur: 'Tractions Lestées' },
  'Tractions (Supination)': { facile: 'Band Assisted Pull-up', dur: 'Tractions Lestées' },
  'Tractions Neutres': { facile: 'Band Assisted Pull-up', dur: 'Tractions Lestées' },
  'Tractions Larges': { facile: 'Tractions (Pronation)', dur: 'Tractions Lestées' },
  'Inverted Row': { facile: 'Ring Row', dur: 'Tractions (Supination)' },
  'Ring Row': { dur: 'Inverted Row' },
  'Band Assisted Dip': { facile: 'Dips Banc', dur: 'Dips (Focus Triceps)' },
  'Dips Banc': { dur: 'Band Assisted Dip' },
  'Dips (Focus Pectoraux)': { facile: 'Band Assisted Dip', dur: 'Dips Lestés' },
  'Dips (Focus Triceps)': { facile: 'Band Assisted Dip', dur: 'Dips Lestés' },
  'Glute Bridge': { dur: 'Hip Thrust (Poids Corps)' },
  'Hip Thrust (Poids Corps)': { facile: 'Glute Bridge', dur: 'Single Leg Hip Thrust' },
  'Single Leg Hip Thrust': { facile: 'Hip Thrust (Poids Corps)', dur: 'Hip Thrust Barre' },
  'Air Squat': { dur: 'Fentes Arrière' },
  'Fentes Arrière': { facile: 'Air Squat', dur: 'Squat Bulgare' },
  'Squat Bulgare': { facile: 'Fentes Arrière', dur: 'Shrimp Squat' },
  'Knee Plank': { dur: 'Gainage Planche' },
  'Gainage Planche': { facile: 'Knee Plank', dur: 'RKC Plank' },
  'RKC Plank': { facile: 'Gainage Planche', dur: 'Long Lever Plank' },
  'Relevé de jambes (Sol)': { dur: 'Hanging Knee Raise' },
  'Hanging Knee Raise': { facile: 'Relevé de jambes (Sol)', dur: 'Relevé de jambes Suspendu' },
  'Relevé de jambes Suspendu': { facile: 'Hanging Knee Raise', dur: 'Toes to Bar' },
  'Band Assisted Nordic Curl': { dur: 'Nordic Curl' },
  'Nordic Curl': { facile: 'Band Assisted Nordic Curl' },
};

/**
 * Propose les series d'un exercice du programme.
 * `dernieres` : les seances passees sur cet exercice, de la plus recente a la plus ancienne.
 */
export function proposer(exo: ExoProgramme, dernieres: SerieFaite[][]): Proposition {
  const n = exo.series;
  const recentes = dernieres.filter((s) => s && s.length > 0);
  const derniere = recentes[0];
  const avant = recentes[1];
  const toutes = (reps: number, weight: number) => Array.from({ length: n }, () => ({ weight, reps }));

  if (!derniere) {
    return { series: toutes(exo.repsMin, 0), raison: exo.poidsDuCorps ? 'poids_du_corps' : 'premiere' };
  }

  const w = chargeDeTravail(derniere);
  const variantes = VARIANTES[exo.nom];

  if (exo.poidsDuCorps || w === 0) {
    // au poids du corps : une repetition de plus que la derniere fois, jusqu'au haut de la fourchette
    const best = derniere.reduce((m, s) => Math.max(m, Number(s.reps) || 0), 0);
    if (hautAtteint(derniere, exo.repsMax) && avant && hautAtteint(avant, exo.repsMax)) {
      return { series: toutes(exo.repsMax, w), raison: 'variante', ...(variantes?.dur ? { variante: variantes.dur } : {}) };
    }
    // trop dur deux fois de suite : la version plus facile, si elle existe
    const meilleure = (x: SerieFaite[]) => x.reduce((m, s) => Math.max(m, Number(s.reps) || 0), 0);
    if (variantes?.facile && avant && meilleure(derniere) < exo.repsMin && meilleure(avant) < exo.repsMin) {
      return { series: toutes(exo.repsMin, w), raison: 'plus_facile', variante: variantes.facile };
    }
    // exercice tenu : quelques secondes de plus (5), sinon une repetition
    const pas = exo.secondes ? 5 : 1;
    const vise = Math.min(exo.repsMax, Math.max(exo.repsMin, best + pas));
    return { series: toutes(vise, w), raison: 'poids_du_corps' };
  }

  const pas = pasDeCharge(exo.nom);
  const suivante = chargeSuivante(w, pas);
  // pas trop gros pour cette charge (petites halteres, machine a 5 kg) : la fourchette s'allonge d'abord
  const allonge = (suivante - w) / w > SAUT_MAX;
  const haut = allonge ? exo.repsMax + REPS_EN_PLUS : exo.repsMax;
  const extra = allonge ? { repsMax: haut } : {};

  const memeCharge = !!avant && chargeDeTravail(avant) === w;
  if (memeCharge && hautAtteint(derniere, haut) && hautAtteint(avant!, haut)) {
    return { series: toutes(exo.repsMin, suivante), raison: 'monte', nouvelleCharge: suivante };
  }

  // recul : deux seances sous le bas de la fourchette a la meme charge
  if (memeCharge && basRate(derniere, exo.repsMin) && basRate(avant!, exo.repsMin)) {
    const allegee = chargeAllegee(w, pas);
    if (allegee > 0) {
      const milieu = exo.repsMin + Math.ceil((exo.repsMax - exo.repsMin) / 2);
      return { series: toutes(milieu, allegee), raison: 'baisse', nouvelleCharge: allegee };
    }
  }

  // meme charge : on vise une repetition de plus que la meilleure serie de la derniere fois, sans depasser le haut
  const best = seriesDeTravail(derniere).reduce((m, s) => Math.max(m, Number(s.reps) || 0), 0);
  const vise = Math.min(haut, Math.max(exo.repsMin, best + (best < haut ? 1 : 0)));
  return { series: toutes(vise, w), raison: 'garde', ...extra };
}

/** Seances passees d'un exercice, de la plus recente a la plus ancienne (series lues comme dans l'historique) */
export function seancesDeLExo(
  trainings: { date: string; start_time?: string | null; exercises?: { name?: string; sets?: number; reps?: number; weight?: number; setsData?: { weight: number; reps: number; type?: string }[] }[] | null }[],
  nom: string,
  combien = 2,
): SerieFaite[][] {
  const plier = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const cle = plier(nom);
  const tri = [...trainings].sort((a, b) => (`${a.date.slice(0, 10)} ${a.start_time ?? '00:00'}` < `${b.date.slice(0, 10)} ${b.start_time ?? '00:00'}` ? 1 : -1));
  const out: SerieFaite[][] = [];
  for (const t of tri) {
    const e = (t.exercises ?? []).find((x) => x && x.name && plier(x.name) === cle);
    if (!e) continue;
    let series: SerieFaite[];
    if (Array.isArray(e.setsData) && e.setsData.length > 0) {
      // les series d'echauffement ne comptent pas dans la progression
      series = e.setsData.filter((s) => s?.type !== 'warmup').map((s) => ({ weight: Number(s.weight) || 0, reps: Number(s.reps) || 0 }));
    } else {
      const n = Math.max(1, Math.min(Number(e.sets) || 1, 20));
      series = Array.from({ length: n }, () => ({ weight: Number(e.weight) || 0, reps: Number(e.reps) || 0 }));
    }
    series = series.filter((s) => s.weight > 0 || s.reps > 0);
    if (series.length === 0) continue;
    out.push(series);
    if (out.length >= combien) break;
  }
  return out;
}

/**
 * Semaine legere (Bell 2023, consensus Delphi : baisser les series ou les repetitions en gardant la charge) :
 * moitie moins de series (arrondi au-dessus), la charge de ta derniere seance, le bas de la fourchette.
 */
export function proposerLegere(exo: ExoProgramme, dernieres: SerieFaite[][]): Proposition {
  const n = Math.max(1, Math.ceil(exo.series / 2));
  const derniere = dernieres.find((s) => s && s.length > 0);
  const w = derniere ? chargeDeTravail(derniere) : 0;
  return { series: Array.from({ length: n }, () => ({ weight: w, reps: exo.repsMin })), raison: 'legere' };
}

/**
 * Seance libre, hors programme (24 octobre 2026) : la meme regle de l'ACSM 2009, sans fourchette ecrite.
 * La cible, c'est ta meilleure serie de la derniere fois. Tu l'as tenue sur TOUTES tes series de travail deux
 * seances de suite, a la meme charge : la charge monte d'environ 5 %. Sinon : meme charge, la meme cible partout.
 * null : premiere fois, poids du corps, ou rien d'exploitable (on ne propose rien plutot que d'inventer).
 */
export type PropositionLibre = { raison: 'monte' | 'garde'; charge: number; reps: number };

export function proposerLibre(dernieres: SerieFaite[][], nom?: string): PropositionLibre | null {
  const recentes = dernieres.filter((s) => s && s.length > 0);
  const derniere = recentes[0];
  if (!derniere) return null;
  const w = chargeDeTravail(derniere);
  if (!(w > 0)) return null;
  const cible = derniere.filter((s) => (Number(s.weight) || 0) === w).reduce((m, s) => Math.max(m, Number(s.reps) || 0), 0);
  if (!(cible > 0) || cible > 30) return null;
  const avant = recentes[1];
  if (avant && chargeDeTravail(avant) === w && hautAtteint(derniere, cible) && hautAtteint(avant, cible)) {
    return { raison: 'monte', charge: chargeSuivante(w, nom ? pasDeCharge(nom) : undefined), reps: cible };
  }
  return { raison: 'garde', charge: w, reps: cible };
}
