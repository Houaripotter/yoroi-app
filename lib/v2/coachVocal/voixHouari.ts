/**
 * 7 décembre 2026 (Houari : « j'ai mis ma voix sur VoiceStudio, rajoute ma voix sur les voix qui manquent ») :
 * les phrases écrites du repos (lib/v2/seance/direct.ts) dites avec la voix de Houari, clonée dans VoiceStudio.
 * La voix d'Antonin (cv_fr_*) reste pour tout le reste : début, repos, reprise, fin.
 *
 * Après une série validée, jusqu'à trois clips à la suite :
 *  1. la phrase de la carte (phraseApresSerie) : record, dernière série de l'exercice, ou une des cinq ;
 *  2. ta série face à la dernière fois (sans les chiffres : ils changent à chaque fois) ;
 *  3. ce qui reste sur l'exercice (une, deux ou trois séries ; au delà, rien).
 * Les textes suivent mot pour mot ceux de direct.ts : si une phrase change là bas, le clip doit être refait.
 *
 * 8 décembre 2026 (Houari : « il faut qu'il me félicite quand j'ajoute, qu'il s'adapte si je réduis ») : avec un
 * verdict (lib/v2/seance/objectifCoach.ts), la première phrase devient celle du verdict, comme sur la carte :
 * félicitation (plus), validation courte (pile) ou encouragement (moins). Ses clips (hv_fr_verdict_*) suivent
 * phraseVerdict mot pour mot. Sans clip dans la langue de l'app (dispo), la phrase habituelle reste.
 */
import type { Comparaison } from '@/lib/v2/seance/direct';
import { NB_PHRASES, type Verdict } from '@/lib/v2/seance/objectifCoach';

const APRES_SERIE = ['hv_fr_apres_serie_1', 'hv_fr_apres_serie_2', 'hv_fr_apres_serie_3', 'hv_fr_apres_serie_4', 'hv_fr_apres_serie_5'];
const LENTEUR = ['hv_fr_lenteur_1', 'hv_fr_lenteur_2', 'hv_fr_lenteur_3'];
const BILAN: Record<Comparaison, string> = { mieux: 'hv_fr_bilan_mieux', pareil: 'hv_fr_bilan_pareil', moins: 'hv_fr_bilan_moins' };
const RESTE: Record<number, string> = { 1: 'hv_fr_reste_1', 2: 'hv_fr_reste_2', 3: 'hv_fr_reste_3' };

/** le clip de la phrase du verdict, au même rang que phraseVerdict(v, n) */
export function clipVerdict(v: Verdict, n: number): string {
  return `hv_fr_verdict_${v}_${(Math.abs(n) % NB_PHRASES[v]) + 1}`;
}

/** 8 décembre 2026 : le clip « Encore un record ! », dit seulement s'il existe */
export const CLIP_RECORD_ENCORE = 'hv_fr_record_encore';

/** n : le nombre de séries faites dans la séance, le même que pour la phrase écrite (elles varient ensemble) */
export function clipsSerieValidee(o: { n: number; record?: boolean; encore?: boolean; derniereExo?: boolean; comparaison?: Comparaison | null; restantes: number; verdict?: Verdict | null; dispo?: (id: string) => boolean }): string[] {
  const out: string[] = [];
  // 8 décembre 2026 : un deuxième record sur l'exercice aujourd'hui, « Encore un record ! » quand sa voix existe
  // (CLIP_RECORD_ENCORE, rangé dans sons.ts le jour où il est enregistré), sinon la phrase du record
  if (o.record && o.encore && (o.dispo ? o.dispo(CLIP_RECORD_ENCORE) : false)) {
    out.push(CLIP_RECORD_ENCORE);
    if (o.comparaison) out.push(BILAN[o.comparaison]);
    if (!o.derniereExo && RESTE[o.restantes]) out.push(RESTE[o.restantes]);
    return out;
  }
  const verdict = o.verdict ? clipVerdict(o.verdict, o.n) : null;
  const avecVerdict = !!verdict && (o.dispo ? o.dispo(verdict) : true);
  out.push(o.record ? 'hv_fr_record' : o.derniereExo ? 'hv_fr_derniere_exo' : avecVerdict && verdict ? verdict : APRES_SERIE[Math.abs(o.n) % APRES_SERIE.length]);
  if (o.comparaison) out.push(BILAN[o.comparaison]);
  if (!o.derniereExo && RESTE[o.restantes]) out.push(RESTE[o.restantes]);
  return out;
}

/**
 * 7 décembre 2026 (Houari : « durant l'exercice, un audio qui encourage : allez ne lâche pas, focus champion ou
 * championne selon son sexe ») : pendant la série, une phrase courte. Quatre pour tout le monde, deux accordées.
 */
const PENDANT = ['hv_fr_pendant_lache_pas', 'hv_fr_pendant_encore_une', 'hv_fr_pendant_pousse', 'hv_fr_pendant_respire'];
export function clipPendantSerie(n: number, femme: boolean): string {
  const l = [...PENDANT, femme ? 'hv_fr_pendant_focus_f' : 'hv_fr_pendant_focus_m', femme ? 'hv_fr_pendant_termine_f' : 'hv_fr_pendant_termine_m'];
  return l[Math.abs(n) % l.length];
}

/**
 * 8 décembre 2026 (Houari : « le coach lit le message puis s'arrête, l'astuce 💡 n'est pas dite ») : la cause,
 * aucune voix n'existe pour les astuces. Le coach ne dit que des fichiers enregistrés (lecteur.ts : pas de voix
 * du téléphone, expo-speech n'est pas dans l'app), et seules les phrases fixes en ont. Les astuces viennent des
 * fiches technique (lib/v2/programmes/fiches.ts et fichesBiblio.ts), une par exercice et par rang.
 * Le nom du clip d'une astuce, prêt pour le jour où ses voix seront faites (puis rangées dans sons.ts) :
 * hv_fr_astuce_<nom de l'exercice sans accents>_<rang à partir de 1>. Sans fichier, rien n'est dit.
 */
export function idAstuce(nom: string, rang: number): string {
  const slug = nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `hv_fr_astuce_${slug}_${rang + 1}`;
}

/** tu traînes après le repos : la même phrase que la carte (phraseLenteur) */
export function clipLenteur(n: number): string {
  return LENTEUR[Math.abs(n) % LENTEUR.length];
}

type SerieLue = { id: string; done: boolean; type?: string; weight: number; reps: number; record?: boolean; prevWeight?: number; prevReps?: number; plaques?: number; prevPlaques?: number; verdictCoach?: Verdict; dejaFaite?: boolean };
type BrouillonLu = { exercises: { id?: string; name?: string; sets: SerieLue[] }[] };

/**
 * Les clips à dire entre deux états du brouillon : la série de travail qui vient d'être cochée, ou rien
 * (série décochée, échauffement, plusieurs séries cochées d'un coup comme une reprise de brouillon).
 */
export function clipsEntre(
  avant: BrouillonLu,
  apres: BrouillonLu,
  comparer: (poids: number, reps: number, avantPoids?: number, avantReps?: number) => Comparaison | null,
  dispo?: (id: string) => boolean,
  /** l'astuce de l'exercice à dire après le message (une fois par exercice : à l'appelant de s'en souvenir), ou null */
  astuce?: (ex: { id?: string; name?: string }, n: number) => string | null,
): string[] {
  const dejaFaites = new Set<string>();
  // 8 décembre 2026 : une série recochée après correction (dejaFaite) n'est pas une série neuve, le coach se tait
  for (const e of avant.exercises) for (const x of e.sets) if (x.done || x.dejaFaite) dejaFaites.add(x.id);
  let trouve: { ex: BrouillonLu["exercises"][number]; x: SerieLue } | null = null;
  let nouvelles = 0;
  for (const ex of apres.exercises) {
    for (const x of ex.sets) {
      if (!x.done || dejaFaites.has(x.id)) continue;
      nouvelles++;
      if (x.type !== 'warmup') trouve = { ex, x };
    }
  }
  if (nouvelles !== 1 || !trouve) return [];
  const { ex, x } = trouve;
  const travail = ex.sets.filter((s) => s.type !== 'warmup');
  // le même n que la carte du repos (séries faites de l'exercice) : la voix dit la phrase écrite
  const n = travail.filter((s) => s.done).length;
  // en plaques : on compare les plaques, jamais les kilos d'un autre jour
  const comparaison = typeof x.plaques === 'number'
    ? (typeof x.prevPlaques === 'number' ? comparer(x.plaques, x.reps, x.prevPlaques, x.prevReps) : null)
    : comparer(x.weight, x.reps, x.prevWeight, x.prevReps);
  const derniereExo = ex.sets.length > 0 && ex.sets.every((s) => s.done);
  const clips = clipsSerieValidee({
    n,
    record: !!x.record,
    encore: !!x.record && ex.sets.some((s) => s.id !== x.id && s.done && !!s.record),
    derniereExo,
    comparaison,
    restantes: travail.filter((s) => !s.done).length,
    verdict: x.verdictCoach ?? null,
    dispo,
  });
  // l'astuce affichée sur la carte du repos est celle de cet exercice tant qu'il reste une série (même rang n)
  const a = !derniereExo && astuce ? astuce(ex, n) : null;
  return a ? [...clips, a] : clips;
}
