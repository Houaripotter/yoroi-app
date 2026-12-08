/**
 * Fin du repos dans la Dynamic Island et sur l'écran verrouillé (8 décembre 2026, retour de Houari en séance :
 * « dès qu'il est à zéro, je veux qu'il se mette en rouge et qu'il affiche quelque chose pour voir que c'est fini »).
 *
 * Quand le repos arrive à zéro, la Live Activity garde l'état « repos » avec sa fin passée : l'extension le dessine
 * en rouge, 0:00 et « À toi ! » (ios/YoroiWidgets/Partage/SeanceIle.swift, AfficheIle), jusqu'à la série suivante.
 * La première fois, l'état porte une alerte : iOS ouvre l'île un instant (module natif, updateChrono).
 * Données pures, testées dans __tests__/unit/finReposIle.test.ts.
 */
import type { PlanIle } from '@/lib/v2/seance/actionsIle';

/** Le strict nécessaire de l'état de la séance (voir EtatSeance, activiteSeance.ts) */
export type SeanceFinRepos = {
  titre: string;
  libelle: string;
  finReposMs: number | null;
  reposTotalS: number;
  ensuite: string;
  plan?: PlanIle | null;
};

/** Le dernier repos envoyé à l'île : sa fin, sa durée et l'avancement de la séance à ce moment */
export type ReposEnvoye = { finMs: number; totalS: number; cle: string };

/** Marge : un repos passé à « rien » dans la dernière seconde et demie est un repos arrivé au bout */
export const MARGE_FIN_MS = 1500;

/** L'avancement de la séance : change dès qu'une série est validée ou que l'exercice change */
export function cleAvancement(e: SeanceFinRepos): string {
  return JSON.stringify([e.libelle, e.plan?.cur ?? null, e.plan ? e.plan.exos.map((x) => x.faites) : null]);
}

/** Le repos à retenir après un envoi (null : pas de repos en cours) */
export function reposEnCours(e: SeanceFinRepos, maintenant: number): ReposEnvoye | null {
  if (e.finReposMs == null || e.finReposMs <= maintenant) return null;
  return { finMs: e.finReposMs, totalS: Math.max(1, e.reposTotalS), cle: cleAvancement(e) };
}

/**
 * Vrai si l'écran de la séance vient d'effacer le repos parce qu'il est arrivé au bout (et pas « Passer » avant la fin,
 * ni une nouvelle série) : l'île doit alors rester sur le rouge « À toi ! » au lieu de repasser sur le temps de séance.
 */
export function reposArriveAuBout(precedent: ReposEnvoye | null, e: SeanceFinRepos, maintenant: number): boolean {
  if (!precedent || e.finReposMs != null) return false;
  return precedent.finMs <= maintenant + MARGE_FIN_MS && cleAvancement(e) === precedent.cle;
}

/**
 * Le JSON de la Live Activity pour un repos arrivé au bout : phase « repos », fin passée, 0 seconde.
 * Avec alerte (titre et texte déjà traduits) : l'île s'ouvre un instant ; le natif ne l'applique que si l'île
 * montre toujours ce même repos (pas d'appui « Série faite » ou « +15 s » depuis).
 */
export function etatFinRepos(
  e: SeanceFinRepos,
  repos: { finMs: number; totalS: number },
  alerte: { titre: string; corps: string } | null,
): string {
  return JSON.stringify({
    titre: e.titre,
    phase: 'repos',
    libelle: e.ensuite,
    round: 0,
    rounds: 0,
    debutMs: repos.finMs - Math.max(1, repos.totalS) * 1000,
    finMs: repos.finMs,
    figeS: 0,
    enPause: false,
    monte: false,
    ...(e.plan ? { plan: JSON.stringify(e.plan) } : {}),
    ...(alerte ? { alerte } : {}),
  });
}

/** Le texte de l'alerte : « Repos terminé », puis ce qui vient (« Ensuite : Squat, série 3 ») */
export function texteAlerte(e: SeanceFinRepos, reposFiniParDefaut: string): { titre: string; corps: string } {
  const titre = e.plan?.t.reposFini || reposFiniParDefaut;
  return { titre, corps: e.ensuite || e.libelle || e.titre };
}
