/**
 * Coach vocal : branché sur la séance de musculation en direct (app/seance/muscu.tsx) par un seul appel,
 * useCoachVocal(draft, toutesSeances). Les évènements sont lus dans le brouillon (brouillon.ts), le moteur
 * choisit la phrase (moteur.ts), le lecteur la dit en baissant ta musique (lecteur.ts).
 *
 * Rien en saisie après coup ni en modification d'une séance : seulement en direct.
 *
 * Écran verrouillé : le compte à rebours du repos est une heure de fin (restEndsAt), il reste juste.
 * Mais le JavaScript est mis en pause par iOS quand l'app est en arrière plan et que rien ne joue : les
 * repères du repos ne peuvent pas être dits téléphone verrouillé (la notification de fin de repos,
 * lib/v2/seance/rappelRepos.ts, prend le relais). Un repère en retard au retour dans l'app est oublié.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, DeviceEventEmitter } from 'react-native';
import type { MuscuDraft } from '@/lib/v2/seance/model';
import { seancesDeLExo } from '@/lib/v2/programmes/progression';
import { SEANCE_LIVE_ENREGISTREE_EVENT } from '@/lib/v2/seance/save';
import { getEspace } from '@/lib/v2/espace';
import { loadClapEnabled } from '@/lib/v2/carnet/chrono';
import { CLAQUETTES_S } from '@/lib/v2/carnet/claquettes';
import { claquettesAuLieuDuCoach, montreSonne } from '@/lib/v2/seance/sonneurRepos';
import { chargeVaMonter, evenementsEntre, prochaineEstDerniere } from './brouillon';
import { decider, etatInitial, objectifDuProfil, REPERE_REPOS_S, type EvenementCoach, type NiveauCoach, type ObjectifCoach } from './moteur';
import { useNiveauCoach } from './reglages';
import { dire, direSuite, peutDire, taire } from './lecteur';
import { clipLenteur, clipPendantSerie, clipsEntre, idAstuce } from './voixHouari';
import { comparerSerie } from '@/lib/v2/seance/direct';
import { ficheDe } from '@/lib/v2/programmes/fiches';
import { sansPrise } from '@/lib/v2/seance/prise';

type Seances = Parameters<typeof seancesDeLExo>[0];

/** une séance plus vieille que ça (brouillon repris) ne dit pas « c'est parti » */
const DEBUT_MAX_MS = 2 * 60_000;
/** un repère du repos arrivé avec plus de retard que ça (app endormie) est oublié */
const RETARD_MAX_MS = 3000;
/** 7 décembre 2026 : ce temps après la fin du repos, tu es en pleine série : une phrase pour te pousser (motivant) */
const PENDANT_SERIE_MS = 12_000;
/** repos fini depuis ce temps sans série validée, app ouverte : « concentre toi » (motivant, une fois) */
const DISTRACTION_MS = 90_000;

export function useCoachVocal(draft: MuscuDraft | null, toutesSeances?: Seances, femme = false): void {
  const [niveau] = useNiveauCoach();
  // Premium plus tard : const { isPremium } = usePremium(); et actif seulement si isPremium
  const actif = !!draft && !draft.form && !draft.editId && niveau !== 'off';
  const [objectif, setObjectif] = useState<ObjectifCoach | null>(null);

  const etat = useRef(etatInitial());
  const avant = useRef<MuscuDraft | null>(null);
  const brouillon = useRef(draft);
  brouillon.current = draft;
  const seances = useRef(toutesSeances);
  seances.current = toutesSeances;
  const effectif: NiveauCoach = actif ? niveau : 'off';
  const reglages = useRef({ niveau: effectif, objectif });
  reglages.current = { niveau: effectif, objectif };
  const distraction = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lenteurDite = useRef(false);
  const compteurPendant = useRef(0);
  const pendant = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 8 décembre 2026 : l'astuce technique, une fois par exercice et par séance (pas à chaque repos)
  const astucesDites = useRef(new Set<string>());
  const astuce = useCallback((ex: { id?: string; name?: string }, n: number): string | null => {
    if (!ex.id || !ex.name || astucesDites.current.has(ex.id)) return null;
    const base = sansPrise(ex.name).base;
    const fiche = ficheDe(base);
    if (!fiche || !fiche.consignes.length) return null;
    const id = idAstuce(base, n % fiche.consignes.length);
    if (!peutDire(id)) return null;
    astucesDites.current.add(ex.id);
    return id;
  }, []);
  const femmeRef = useRef(femme);
  femmeRef.current = femme;

  const emettre = useCallback((evs: EvenementCoach[], muet = false) => {
    try {
      const r = reglages.current;
      if (r.niveau === 'off') return;
      for (const ev of evs) {
        const d = decider(etat.current, ev, r, Date.now());
        etat.current = d.etat;
        if (d.phrase) {
          if (!muet) void dire(d.phrase);
          return;
        }
      }
    } catch {
      // le coach ne gêne jamais la séance
    }
  }, []);

  const annulerDistraction = useCallback(() => {
    if (distraction.current) clearTimeout(distraction.current);
    distraction.current = null;
    if (pendant.current) clearTimeout(pendant.current);
    pendant.current = null;
  }, []);

  // 7 novembre 2026 : claquettes des 10 s allumées, elles remplacent la phrase des 10 s (pas de voix par dessus)
  const clapOn = useRef(true);
  useEffect(() => {
    loadClapEnabled().then((v) => { clapOn.current = v; }, () => undefined);
  }, []);

  // ton objectif de l'onboarding, sans chiffre
  useEffect(() => {
    getEspace().then((e) => setObjectif(objectifDuProfil(e?.objectifs)), () => undefined);
  }, []);

  // coach coupé : la phrase en cours s'arrête
  useEffect(() => {
    if (niveau === 'off') taire();
  }, [niveau]);

  // relecture du 7 décembre : séance quittée, le coach se tait (et les phrases enchaînées ne partent plus)
  useEffect(() => () => taire(), []);

  // début de séance (une fois, seulement une séance qui vient de commencer)
  useEffect(() => {
    if (!actif || !draft || etat.current.debutFait) return;
    const jeune = Date.now() - draft.startedAt < DEBUT_MAX_MS;
    const rien = draft.exercises.every((e) => e.sets.every((s) => !s.done));
    if (jeune && rien) emettre([{ type: 'sessionStart' }]);
  }, [actif, draft, emettre]);

  // séries, records, charge validée, moitié, exercice suivant : lus en comparant au brouillon d'avant
  useEffect(() => {
    const prec = avant.current;
    avant.current = draft;
    if (!draft || !prec || !actif) return;
    const evs = evenementsEntre(prec, draft, (ex) => chargeVaMonter(ex, seancesDeLExo(seances.current ?? [], ex.name, 2)));
    if (evs.some((e) => e.type === 'setDone')) annulerDistraction();
    // 7 décembre 2026 : en motivant, une série cochée, c'est la voix de Houari qui parle (voixHouari.ts).
    // Le moteur tourne quand même pour tenir ses comptes (record, moitié, garde fous), mais se tait cette fois.
    const clips = reglages.current.niveau === 'motivant' && evs.some((e) => e.type === 'setDone') ? clipsEntre(prec, draft, comparerSerie, peutDire, astuce) : [];
    if (clips.length) {
      emettre(evs, true);
      void direSuite(clips);
    } else if (evs.length) emettre(evs);
  }, [draft, actif, emettre, annulerDistraction, astuce]);

  // repos : dix secondes avant la fin, puis la reprise (ou la dernière série)
  const finRepos = draft?.restEndsAt ?? null;
  useEffect(() => {
    if (!actif || !finRepos) return;
    const fin = finRepos;
    const minuteurs: ReturnType<typeof setTimeout>[] = [];
    const t10 = fin - REPERE_REPOS_S * 1000 - Date.now();
    if (t10 > 1500) {
      minuteurs.push(setTimeout(() => {
        const d = brouillon.current;
        if (d?.restEndsAt !== fin || Date.now() - (fin - REPERE_REPOS_S * 1000) > RETARD_MAX_MS) return;
        // les claquettes jouent à 10 s (barre de repos, ou la montre qui sonne ce repos) : le coach se tait
        if (claquettesAuLieuDuCoach({ clapOn: clapOn.current && d.restTotal > CLAQUETTES_S, appActive: AppState.currentState === 'active', surMontre: montreSonne(d) })) return;
        emettre([{ type: 'restTick', remaining: REPERE_REPOS_S }]);
      }, t10));
    }
    const tf = fin - Date.now();
    if (tf > 0) {
      minuteurs.push(setTimeout(() => {
        const d = brouillon.current;
        if (!d || d.restEndsAt !== fin || Date.now() - fin > RETARD_MAX_MS) return;
        emettre([{ type: 'restEnd', derniereSerie: prochaineEstDerniere(d) }]);
        annulerDistraction();
        // en pleine série : « allez, ne lâche pas », « focus, champion » (championne si ton profil le dit)
        // (minuteur à part : la fin du repos relance cet effet et viderait « minuteurs »)
        if (pendant.current) clearTimeout(pendant.current);
        pendant.current = setTimeout(() => {
          pendant.current = null;
          const now = brouillon.current;
          if (!now || (now.restEndsAt && now.restEndsAt !== fin) || AppState.currentState !== 'active' || reglages.current.niveau !== 'motivant') return;
          if (now.derniereSerie && now.derniereSerie > fin) return; // série déjà validée
          compteurPendant.current += 1;
          void dire(clipPendantSerie(compteurPendant.current - 1, femmeRef.current));
        }, PENDANT_SERIE_MS);
        distraction.current = setTimeout(() => {
          distraction.current = null;
          const now = brouillon.current;
          if (!now || now.restEndsAt || AppState.currentState !== 'active') return;
          // 7 décembre 2026 : en motivant, « ne relâche pas » avec la voix de Houari, comme sur la carte (une fois par séance)
          if (reglages.current.niveau === 'motivant' && !lenteurDite.current) {
            lenteurDite.current = true;
            const faites = now.exercises.reduce((m, e) => m + e.sets.filter((x) => x.done && x.type !== 'warmup').length, 0);
            void dire(clipLenteur(faites));
            return;
          }
          emettre([{ type: 'distraction' }]);
        }, DISTRACTION_MS);
      }, tf));
    }
    return () => minuteurs.forEach(clearTimeout);
  }, [actif, finRepos, emettre, annulerDistraction]);

  // fin de séance : dite quand la séance en direct est enregistrée (lib/v2/seance/save.ts)
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(SEANCE_LIVE_ENREGISTREE_EVENT, () => emettre([{ type: 'sessionEnd' }]));
    return () => {
      sub.remove();
      annulerDistraction();
    };
  }, [emettre, annulerDistraction]);
}
