/**
 * 8 décembre 2026 (Houari, en séance : « entre les exercices, quand je change, est-ce que c'est possible de demander
 * si on veut ajouter 30 secondes pour décharger et charger les poids ? »).
 * Au repos qui suit la DERNIÈRE série d'un exercice (on passe au suivant), le repos propose « +30 s pour changer les
 * poids ». Un toucher ajoute ce temps au repos en cours, une seule fois par changement d'exercice. La case
 * « Toujours ajouter » (réglage dans lib/v2/sons/reglagesSeance.ts) l'ajoute toute seule aux séances suivantes.
 * Pas de proposition quand l'exercice suivant est au poids du corps ou en cardio (tractions, gainage, course), ni
 * quand les deux exercices utilisent le même matériel avec la même charge (table lib/v2/seance/materielBiblio.ts).
 * Sans ces informations (exercice créé par toi), la proposition est toujours faite.
 * Données pures, testées dans __tests__/unit/changementPoids.test.ts.
 */
import type { LiveExercise, MuscuDraft } from '@/lib/v2/seance/model';
import { seriesRestantes } from '@/lib/v2/seance/model';
import { materielDe } from '@/lib/v2/seance/materielBiblio';
import type { MaterielFiltre } from '@/lib/v2/seance/materielBiblio';
import { sansPrise } from '@/lib/v2/seance/prise';
import { exerciceSuivant } from '@/lib/v2/seances/cardioSeance';

/** Les durées au choix dans les réglages ; 0 : on te demande, avec 30 s proposées */
export const SECONDES_CHANGEMENT = [0, 15, 30, 45, 60] as const;
export const SECONDES_CHANGEMENT_DEFAUT = 30;

/** Le temps proposé par le bouton : la valeur choisie dans les réglages, 30 s si elle est à 0 */
export function secondesProposees(reglage: number): number {
  return (SECONDES_CHANGEMENT as readonly number[]).includes(reglage) && reglage > 0 ? reglage : SECONDES_CHANGEMENT_DEFAUT;
}

/** Le changement de poids retenu dans le brouillon pour le repos en cours */
export type ChangementPoids = {
  /** la série validée qui a lancé ce repos */
  setId: string;
  secondes: number;
  /** déjà ajouté à ce repos : le bouton ne se repropose pas */
  ajoute: boolean;
  /** ajouté tout seul par « Toujours ajouter » */
  auto?: boolean;
};

// matériel sans disque à charger
const SANS_DISQUE: readonly MaterielFiltre[] = ['corps', 'elastique', 'sangles'];
// exercice inconnu de la table : les noms qui se font sans charge
const NOM_SANS_CHARGE = /^(gainage|planche|plank|course|footing|jogging|corde à sauter|burpees?|tractions?|pompes?|dips)\b/i;

const base = (nom: string) => sansPrise(nom).base;

/** L'exercice se fait sans charge à préparer : cardio, poids du corps, élastique ou sangles */
export function sansChargeAPreparer(ex: Pick<LiveExercise, 'name' | 'cardio'>): boolean {
  if (ex.cardio) return true;
  const m = materielDe(base(ex.name));
  if (m.length > 0) return m.every((x) => SANS_DISQUE.includes(x));
  return NOM_SANS_CHARGE.test(base(ex.name).trim());
}

const proche = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** Même matériel connu et même charge : rien à décharger ni à recharger */
export function memeMaterielEtCharge(avant: Pick<LiveExercise, 'name' | 'sets'>, apres: Pick<LiveExercise, 'name' | 'sets'>): boolean {
  const ma = [...materielDe(base(avant.name))].sort();
  const mb = [...materielDe(base(apres.name))].sort();
  if (!ma.length || ma.length !== mb.length || ma.some((x, i) => x !== mb[i])) return false;
  const faites = avant.sets.filter((s) => s.done && s.type !== 'warmup');
  const chargeAvant = faites[faites.length - 1]?.weight ?? 0;
  const chargeApres = (apres.sets.find((s) => !s.done) ?? apres.sets[0])?.weight ?? 0;
  return chargeAvant > 0 && chargeApres > 0 && proche(chargeAvant, chargeApres);
}

/**
 * Après une série validée (séries déjà à jour dans `exercises`) : l'exercice suivant si cette série était la
 * dernière de l'exercice, sinon null. `suivantId` : celui choisi par la séance (superset), sinon le prochain à faire.
 */
export function exerciceApresChangement(exercises: readonly LiveExercise[], exId: string, suivantId: string | null): LiveExercise | null {
  const ex = exercises.find((e) => e.id === exId);
  if (!ex || seriesRestantes(ex) > 0) return null;
  const suivant = (suivantId && suivantId !== exId ? exercises.find((e) => e.id === suivantId) : undefined) ?? exerciceSuivant(exercises, exId);
  return suivant && suivant.id !== exId ? suivant : null;
}

/** Faut-il proposer le temps pour changer les poids après cette série ? */
export function proposerChangementPoids(exercises: readonly LiveExercise[], exId: string, suivantId: string | null): boolean {
  const ex = exercises.find((e) => e.id === exId);
  const suivant = exerciceApresChangement(exercises, exId, suivantId);
  if (!ex || !suivant) return false;
  if (sansChargeAPreparer(suivant)) return false;
  return !memeMaterielEtCharge(ex, suivant);
}

/**
 * Le repos qui démarre après la série `setId`. Sans proposition ou sans repos : rien. Avec « Toujours ajouter » :
 * le temps est ajouté tout de suite, le minuteur affiche la mention.
 */
export function changementApresSerie(o: {
  propose: boolean;
  setId: string;
  reglage: { secondes: number; toujours: boolean };
  restEndsAt: number | null;
  restTotal: number;
}): { changementPoids: ChangementPoids | null; restEndsAt: number | null; restTotal: number } {
  if (!o.propose || o.restEndsAt === null) return { changementPoids: null, restEndsAt: o.restEndsAt, restTotal: o.restTotal };
  const secondes = secondesProposees(o.reglage.secondes);
  if (!o.reglage.toujours) return { changementPoids: { setId: o.setId, secondes, ajoute: false }, restEndsAt: o.restEndsAt, restTotal: o.restTotal };
  return {
    changementPoids: { setId: o.setId, secondes, ajoute: true, auto: true },
    restEndsAt: o.restEndsAt + secondes * 1000,
    restTotal: o.restTotal + secondes,
  };
}

/** Le changement de poids du repos en cours, s'il y en a un (le repos de la série qui vient d'être validée) */
export function changementEnCours(d: Pick<MuscuDraft, 'restEndsAt' | 'derniereValidee' | 'changementPoids'>): ChangementPoids | null {
  const cp = d.changementPoids;
  if (!cp || d.restEndsAt === null || !d.derniereValidee || d.derniereValidee.id !== cp.setId) return null;
  return cp;
}

/**
 * Le toucher sur « +30 s pour changer les poids » : ajoute le temps au repos en cours, une seule fois.
 * Même calcul que les boutons +15 s : la fin du repos (date absolue, lue par la Dynamic Island) et le total.
 */
export function ajouterChangementPoids<D extends Pick<MuscuDraft, 'restEndsAt' | 'restTotal' | 'derniereValidee' | 'changementPoids'>>(d: D): D {
  const cp = changementEnCours(d);
  if (!cp || cp.ajoute || d.restEndsAt === null) return d;
  return {
    ...d,
    restEndsAt: d.restEndsAt + cp.secondes * 1000,
    restTotal: d.restTotal + cp.secondes,
    changementPoids: { ...cp, ajoute: true },
  };
}
