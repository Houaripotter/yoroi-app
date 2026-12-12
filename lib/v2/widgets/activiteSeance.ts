/**
 * Séance de musculation sur l'écran verrouillé et dans la Dynamic Island (24 octobre 2026) : tu sors de l'app
 * (un message, une musique), ta séance reste sous tes yeux. Même Live Activity que le chrono
 * (lib/v2/widgets/activiteChrono.ts, ios/YoroiWidgets/ActiviteChrono.swift), rien à changer côté natif :
 *  - pendant l'effort : « Hip Thrust Barre, série 2 sur 4 », et le temps de séance qui monte ;
 *  - pendant le repos : « Repos » et le compte à rebours natif ;
 *  - 8 décembre 2026 : à zéro, minuteur rouge « À toi ! » jusqu'à la série suivante, et l'île s'ouvre un instant
 *    (lib/v2/widgets/finReposIle.ts). Avant, l'île repassait sur le temps de séance.
 * Le compte tourne seul côté iOS : aucun envoi chaque seconde. Sans module natif (Android, Expo Go), rien.
 */
import { useEffect, useRef } from 'react';
import { activiteChronoDisponible, arreterActiviteNatif, demarrerActiviteNatif, majActiviteNatif } from './natif';
import type { PlanIle } from '@/lib/v2/seance/actionsIle';
import { majSeanceMontre, seanceDepuisPlan } from '@/lib/v2/montre/seanceMontre';
import type { RecordExoMontre } from '@/lib/v2/montre/recordsMontre';
import { traduire } from '@/lib/i18n/tr';
import { etatFinRepos, reposArriveAuBout, reposEnCours, texteAlerte } from './finReposIle';
import type { ReposEnvoye } from './finReposIle';

export type EtatSeance = {
  /** titre de la séance (« Fessiers et ventre plat, Fessiers A ») */
  titre: string;
  /** début de la séance, en ms */
  debutMs: number;
  /** « Hip Thrust Barre, série 2 sur 4 », ou vide entre deux exercices */
  libelle: string;
  /** fin du repos en cours, en ms, ou null */
  finReposMs: number | null;
  /** durée totale du repos en cours, en secondes */
  reposTotalS: number;
  /** ce qui vient après le repos (« Ensuite : série 3 ») */
  ensuite: string;
  /**
   * 25 octobre 2026 : le plan de la séance pour les boutons « Série faite » et « +15 s » de la Dynamic Island
   * (lib/v2/seance/actionsIle.ts). Sans plan, la Live Activity reste en affichage seul.
   */
  plan?: PlanIle | null;
  /**
   * 28 octobre 2026 : pour l'Apple Watch, la charge et les répétitions de la prochaine série de chaque exercice,
   * dans l'ordre du plan (lib/v2/montre/seanceMontre.ts). La Live Activity ne les reçoit pas (limite de 4 Ko).
   * 12 décembre 2026 : avec ton record sur l'exercice (lib/v2/montre/recordsMontre.ts), pour la montre seulement.
   */
  charges?: { kg: number; reps: number; record?: RecordExoMontre | null }[] | null;
};

/** Le JSON attendu par la Live Activity du chrono (round et rounds à 0 : le libellé s'affiche) */
export function etatActivite(e: EtatSeance, maintenant: number): string {
  const repos = e.finReposMs != null && e.finReposMs > maintenant;
  return JSON.stringify(
    repos
      ? {
          titre: e.titre,
          phase: 'repos',
          libelle: e.ensuite,
          round: 0,
          rounds: 0,
          debutMs: (e.finReposMs as number) - Math.max(1, e.reposTotalS) * 1000,
          finMs: e.finReposMs,
          figeS: Math.max(0, Math.round(((e.finReposMs as number) - maintenant) / 1000)),
          enPause: false,
          monte: false,
          ...(e.plan ? { plan: JSON.stringify(e.plan) } : {}),
        }
      : {
          titre: e.titre,
          phase: 'effort',
          libelle: e.libelle,
          round: 0,
          rounds: 0,
          debutMs: e.debutMs,
          // le temps monte depuis le début de la séance ; la fin sert seulement de borne (6 heures)
          finMs: e.debutMs + 6 * 3600 * 1000,
          figeS: Math.max(0, Math.round((maintenant - e.debutMs) / 1000)),
          enPause: false,
          monte: true,
          ...(e.plan ? { plan: JSON.stringify(e.plan) } : {}),
        },
  );
}

// etat global (hors composant) : la seance continue quand l'ecran est reduit
let seanceEnDirect = false;
let minuteurRepos: ReturnType<typeof setTimeout> | null = null;
// le dernier repos envoye, et la fin de repos deja signalee par une alerte (une seule par repos)
let dernierRepos: ReposEnvoye | null = null;
let alerteFaite: number | null = null;

/** L'état « repos fini » (rouge, « À toi ! »), avec l'alerte la première fois pour ce repos */
function jsonFinRepos(etat: EtatSeance, repos: ReposEnvoye): string {
  const alerte = alerteFaite !== repos.finMs ? texteAlerte(etat, traduire('Repos terminé')) : null;
  alerteFaite = repos.finMs;
  return etatFinRepos(etat, repos, alerte);
}

/** Vrai pendant une seance en direct : le chrono ne lance pas sa propre Live Activity (ils partagent la meme) */
export const activiteSeanceEnCours = (): boolean => seanceEnDirect;

function envoyer(etat: EtatSeance): void {
  const maintenant = Date.now();
  let json: string;
  if (dernierRepos && reposArriveAuBout(dernierRepos, etat, maintenant)) {
    // l'ecran a efface le repos arrive au bout : l'ile reste sur le rouge « À toi ! » jusqu'a la serie suivante
    json = jsonFinRepos(etat, dernierRepos);
  } else {
    json = etatActivite(etat, maintenant);
    dernierRepos = reposEnCours(etat, maintenant);
  }
  // demarrer remplace toute Live Activity du chrono (le natif termine les precedentes) : jamais d'etat perdu
  if (!seanceEnDirect) {
    seanceEnDirect = true;
    demarrerActiviteNatif(json, 'seance');
  } else {
    majActiviteNatif(json);
  }
  if (minuteurRepos) clearTimeout(minuteurRepos);
  minuteurRepos = null;
  // 8 decembre 2026 : le repos arrive au bout, l'ile passe au rouge et s'ouvre un instant (alerte), meme ecran ferme
  // (minuteur global). L'ile passe deja seule au rouge a la fin (date de peremption) ; cet envoi ajoute l'alerte.
  // Sans risque en arriere plan : le natif ignore cet envoi si un appui dans l'ile a change le repos depuis.
  const repos = dernierRepos;
  if (repos && repos.finMs > Date.now()) {
    minuteurRepos = setTimeout(() => {
      minuteurRepos = null;
      if (seanceEnDirect && dernierRepos === repos) majActiviteNatif(jsonFinRepos(etat, repos));
    }, repos.finMs - Date.now() + 100);
  }
}

/** Démarre et met à jour la Live Activity de la séance (etat null : rien). L'arrêt : terminerActiviteSeance. */
export function useActiviteSeance(etat: EtatSeance | null): void {
  // le plan entier : series ajoutees, repos change, rappel autorise, appuis de l'ile
  const faites = etat?.plan ? JSON.stringify(etat.plan) : '';
  const cle = etat ? `${etat.titre}|${etat.debutMs}|${etat.libelle}|${etat.finReposMs ?? 0}|${faites}` : '';
  const dernier = useRef('');
  useEffect(() => {
    if (!activiteChronoDisponible() || !etat) return;
    // a la reprise de l'ecran (meme cle), une mise a jour suffit ; le natif garde l'activite
    if (dernier.current === cle && seanceEnDirect) return;
    dernier.current = cle;
    envoyer(etat);
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  // 28 octobre 2026 : la meme seance guidee sur l'Apple Watch (charge comprise), sans toucher a la Live Activity
  const cleMontre = etat ? JSON.stringify([etat.titre, etat.debutMs, etat.finReposMs ?? 0, etat.reposTotalS, etat.plan?.cur ?? 0, etat.plan?.exos ?? [], etat.charges ?? []]) : '';
  useEffect(() => {
    if (!etat) return;
    majSeanceMontre(seanceDepuisPlan(etat));
  }, [cleMontre]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Appuis de l'île appliqués : l'ancien minuteur de repos ne doit pas renvoyer un état périmé */
export function annulerMinuteurRepos(): void {
  if (minuteurRepos) clearTimeout(minuteurRepos);
  minuteurRepos = null;
}

/**
 * Fin de la séance (enregistrée, abandonnée, remplacée) : la Live Activity s'arrête. Appelée par clearDraft
 * (lib/v2/seance/model.ts). Quitter l'écran avec « Réduire » ne l'arrête PAS : la séance continue.
 */
export function terminerActiviteSeance(): void {
  if (minuteurRepos) clearTimeout(minuteurRepos);
  minuteurRepos = null;
  dernierRepos = null;
  alerteFaite = null;
  // la montre quitte la seance guidee
  majSeanceMontre(null);
  if (!seanceEnDirect) return;
  seanceEnDirect = false;
  if (activiteChronoDisponible()) arreterActiviteNatif();
}
