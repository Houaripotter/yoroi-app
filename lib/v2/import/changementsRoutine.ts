/**
 * Les exercices que tu viens de commencer, et ceux que tu as laisses (5 decembre 2026).
 * Houari : un utilisateur de Hevy change sa routine au fil des semaines (un Squat avant qui arrive, des Box jumps qui
 * partent). La routine reconstruite (repriseHevy.ts, seanceType) se calcule sur les 4 dernieres fois de chaque
 * seance : un exercice tout neuf n'y entre pas encore, un exercice abandonne y reste encore. Ici on les repere pour
 * que l'ecran de reprise demande : « J'ai repéré 2 exercices que tu viens de commencer : Squat avant, Box jump. Je
 * les ajoute à ta routine ? ».
 *
 * Pur (aucun stockage, aucun React Native), teste dans __tests__/unit/changementsRoutine.test.ts. Regles, sans
 * deviner :
 *  - la periode recente : les 21 derniers jours de l'export (JOURS_RECENTS), comptes depuis la derniere seance du
 *    fichier, pas depuis aujourd'hui (un export peut dater) ;
 *  - une seance type : le meme titre (majuscules, accents et espaces ignores, cleTitre). Les titres generiques
 *    (« Morning Workout ») ne sont pas regardes ;
 *  - nouveau : absent des 4 fois d'avant (FOIS_AVANT), et present dans la derniere fois de la seance ou au moins
 *    2 fois dans la periode recente (un remplacement d'un jour, machine prise, n'est pas un nouvel exercice) ;
 *  - laisse : present au moins une fois sur deux dans les 4 fois d'avant, et absent de toutes les fois recentes,
 *    avec au moins 2 fois recentes (une seule seance sans lui ne prouve rien) ;
 *  - sans fois d'avant (seance toute nouvelle), rien n'est dit : tout serait « nouveau ».
 */
import type { ExoLu, SeanceLue } from './carnet';
import { plierHevy } from './nomsHevy';
import { cleTitre, exoDeLu, titreGenerique } from './repriseHevy';
import type { ExoRoutine, Routine, SeanceType } from './repriseHevy';

/** la periode recente, en jours, comptee depuis la derniere seance de l'export */
export const JOURS_RECENTS = 21;
/** les fois d'avant regardees pour dire qu'un exercice est nouveau ou laisse */
export const FOIS_AVANT = 4;

export type ChangementSeance = {
  /** la cle de la seance type (cleTitre), la meme que SeanceType.cle pour une seance titree */
  cle: string;
  /** le titre ecrit la derniere fois */
  titre: string;
  /** les exercices que tu viens de commencer, dans l'ordre de ta derniere seance */
  nouveaux: string[];
  /** les exercices que tu as laisses, dans l'ordre de tes seances d'avant */
  disparus: string[];
  /** nombre de fois dans la periode recente */
  recentes: number;
  /** premier jour de la periode recente, AAAA-MM-JJ */
  depuis: string;
};

const JOUR_MS = 86400000;
const msDe = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const isoDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const ordre = (a: SeanceLue, b: SeanceLue) => (a.date + (a.heure ?? '') < b.date + (b.heure ?? '') ? -1 : a.date + (a.heure ?? '') > b.date + (b.heure ?? '') ? 1 : 0);

/** les exercices faits dans une seance (au moins une serie), cle pliee vers le nom ecrit, dans l'ordre */
function exosDe(s: SeanceLue): Map<string, string> {
  const m = new Map<string, string>();
  for (const e of s.exos) if (e.series.length > 0 && !m.has(plierHevy(e.nom))) m.set(plierHevy(e.nom), e.nom);
  return m;
}

/** la cle de regroupement par defaut : le titre plie, null pour un titre generique ou vide */
const cleParDefaut = (s: SeanceLue): string | null => (titreGenerique(s.titre) ? null : cleTitre(s.titre));

/**
 * Les changements recents de chaque seance type. Les seances passees ici doivent etre celles qui servent a la
 * routine (apres appliquerChoix), pour que les noms soient les memes que dans SeanceType.exos.
 */
export function changementsRecents(
  seances: readonly SeanceLue[],
  o: { jours?: number; foisAvant?: number; cleDe?: (s: SeanceLue) => string | null } = {},
): ChangementSeance[] {
  const jours = Math.max(1, Math.round(o.jours ?? JOURS_RECENTS));
  const foisAvant = Math.max(1, Math.round(o.foisAvant ?? FOIS_AVANT));
  const cleDe = o.cleDe ?? cleParDefaut;
  const valides = seances.filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s.date) && s.exos.some((e) => e.series.length > 0));
  if (!valides.length) return [];
  const derniere = valides.reduce((m, s) => (s.date > m ? s.date : m), valides[0].date);
  const depuis = isoDe(msDe(derniere) - (jours - 1) * JOUR_MS);

  const groupes = new Map<string, SeanceLue[]>();
  for (const s of valides) {
    const k = cleDe(s);
    if (!k) continue;
    const l = groupes.get(k) ?? [];
    l.push(s);
    groupes.set(k, l);
  }

  const out: ChangementSeance[] = [];
  for (const [cle, l] of groupes) {
    const tri = [...l].sort(ordre);
    const recentes = tri.filter((s) => s.date >= depuis);
    const avant = tri.filter((s) => s.date < depuis).slice(-foisAvant);
    if (!recentes.length || !avant.length) continue;
    const exosAvant = avant.map(exosDe);
    const exosRecents = recentes.map(exosDe);
    const dansAvant = (k: string) => exosAvant.filter((m) => m.has(k)).length;
    const dansRecents = (k: string) => exosRecents.filter((m) => m.has(k)).length;
    const derniereFois = exosRecents[exosRecents.length - 1];

    // nouveaux : dans l'ordre de la derniere seance, puis des seances recentes d'avant
    const nouveaux = new Map<string, string>();
    for (let i = exosRecents.length - 1; i >= 0; i--) {
      for (const [k, nom] of exosRecents[i]) {
        if (nouveaux.has(k) || dansAvant(k) > 0) continue;
        if (derniereFois.has(k) || dansRecents(k) >= 2) nouveaux.set(k, nom);
      }
    }
    // laisses : dans l'ordre des seances d'avant, la plus recente d'abord
    const disparus = new Map<string, string>();
    if (recentes.length >= 2) {
      for (let i = exosAvant.length - 1; i >= 0; i--) {
        for (const [k, nom] of exosAvant[i]) {
          if (disparus.has(k) || dansRecents(k) > 0) continue;
          if (dansAvant(k) >= Math.ceil(avant.length / 2)) disparus.set(k, nom);
        }
      }
    }
    if (!nouveaux.size && !disparus.size) continue;
    out.push({ cle, titre: (tri[tri.length - 1].titre ?? '').trim(), nouveaux: [...nouveaux.values()], disparus: [...disparus.values()], recentes: recentes.length, depuis });
  }
  return out.sort((a, b) => a.titre.localeCompare(b.titre));
}

export type Proposition = {
  cle: string;
  titre: string;
  /** les nouveaux exercices qui ne sont pas encore dans la seance type reconstruite */
  ajouter: string[];
  /** les exercices laisses qui sont encore dans la seance type reconstruite */
  retirer: string[];
};

/**
 * Ce qu'il faut vraiment demander : seanceType garde deja un exercice fait au moins une fois sur deux dans les 4
 * dernieres fois, donc un nouvel exercice peut y etre deja (rien a demander), et un exercice laisse peut y etre encore.
 */
export function propositions(routine: Pick<Routine, 'seances'>, changements: readonly ChangementSeance[]): Proposition[] {
  const out: Proposition[] = [];
  for (const c of changements) {
    const t = routine.seances.find((s) => s.cle === c.cle);
    if (!t) continue;
    const dans = new Set(t.exos.map((e) => plierHevy(e.nom)));
    const ajouter = c.nouveaux.filter((n) => !dans.has(plierHevy(n)));
    const retirer = c.disparus.filter((n) => dans.has(plierHevy(n)));
    if (ajouter.length || retirer.length) out.push({ cle: c.cle, titre: t.titre, ajouter, retirer });
  }
  return out;
}

/** le dernier passage d'un exercice dans une seance type (charges et repetitions de la derniere fois) */
function dernierPassage(seances: readonly SeanceLue[], cle: string, nom: string, cleDe: (s: SeanceLue) => string | null): { exo: ExoLu; seance: SeanceLue } | null {
  const k = plierHevy(nom);
  const tri = seances.filter((s) => cleDe(s) === cle).sort(ordre);
  for (let i = tri.length - 1; i >= 0; i--) {
    const e = tri[i].exos.find((x) => x.series.length > 0 && plierHevy(x.nom) === k);
    if (e) return { exo: e, seance: tri[i] };
  }
  return null;
}

/**
 * La routine avec les choix de l'utilisateur : `ajouter` et `retirer` contiennent des cles « cle|nom plie »
 * (choixCle). Un exercice ajoute prend les charges et repetitions de sa derniere fois (exoDeLu) et se place apres
 * l'exercice qui le precedait dans cette seance, sinon a la fin. Rien d'autre ne bouge.
 */
export const choixCle = (cle: string, nom: string): string => `${cle}|${plierHevy(nom)}`;

export function appliquerPropositions(
  routine: Routine,
  seances: readonly SeanceLue[],
  props: readonly Proposition[],
  choix: { ajouter: ReadonlySet<string>; retirer: ReadonlySet<string> },
  o: { cleDe?: (s: SeanceLue) => string | null } = {},
): Routine {
  const cleDe = o.cleDe ?? cleParDefaut;
  const parCle = new Map(props.map((p) => [p.cle, p]));
  const seancesTypes = routine.seances.map((t): SeanceType => {
    const p = parCle.get(t.cle);
    if (!p) return t;
    let exos: ExoRoutine[] = t.exos.filter((e) => !(p.retirer.some((n) => plierHevy(n) === plierHevy(e.nom)) && choix.retirer.has(choixCle(t.cle, e.nom))));
    for (const nom of p.ajouter) {
      if (!choix.ajouter.has(choixCle(t.cle, nom))) continue;
      if (exos.some((e) => plierHevy(e.nom) === plierHevy(nom))) continue;
      const d = dernierPassage(seances, t.cle, nom, cleDe);
      if (!d) continue;
      const nouvel = exoDeLu(d.exo);
      // la place : apres le dernier exercice qui le precedait dans cette seance et qui est dans la routine
      const faits = d.seance.exos.filter((x) => x.series.length > 0).map((x) => plierHevy(x.nom));
      const ici = faits.indexOf(plierHevy(nom));
      let pos = exos.length;
      for (let i = ici - 1; i >= 0; i--) {
        const j = exos.findIndex((e) => plierHevy(e.nom) === faits[i]);
        if (j >= 0) {
          pos = j + 1;
          break;
        }
        if (i === 0) pos = 0;
      }
      if (ici === 0) pos = 0;
      // un exercice enchaine (superset) ne s'enchaine pas avec un exercice insere entre les deux
      if (pos > 0 && exos[pos - 1]?.enchaine) exos = exos.map((e, k) => (k === pos - 1 ? { ...e, enchaine: undefined } : e));
      exos = [...exos.slice(0, pos), nouvel, ...exos.slice(pos)];
    }
    return { ...t, exos: exos.map((e) => (e.enchaine === undefined ? (({ enchaine: _x, ...r }) => r)(e) : e)) };
  });
  return { ...routine, seances: seancesTypes };
}
