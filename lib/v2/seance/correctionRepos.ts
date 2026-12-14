/**
 * 8 décembre 2026 (Houari : « je m'étais trompé de poids sur ma première série, je l'ai modifiée, et ça a repris
 * mon temps de repos à zéro alors que j'étais à la 3e série et qu'il me restait 25 secondes »).
 * La cause : pour corriger, la série 1 était décochée puis recochée. Décocher arrêtait le repos en cours, et
 * recocher passait par la validation d'une série neuve : repos relancé depuis le début, coach, son, recopie des
 * valeurs aux séries suivantes et saut vers l'exercice.
 * La règle : corriger une série déjà faite ne touche JAMAIS au repos en cours. Seule la validation d'une série
 * neuve démarre un repos, et seul le retrait de la série qui vient d'être validée (coche par erreur, « Annuler »)
 * arrête le repos qu'elle avait lancé.
 * - `derniereValidee` (dans le brouillon) : la dernière série validée comme neuve, et si elle a lancé un repos.
 * - `dejaFaite` (sur la série) : décochée pour être corrigée ; la recocher est une correction, pas une validation.
 * Données pures, testées dans __tests__/unit/correctionRepos.test.ts.
 */
import type { LiveSet, MuscuDraft } from '@/lib/v2/seance/model';
import type { Meilleurs } from '@/lib/v2/seances/correctionSerie';
import { recalculerRecords } from '@/lib/v2/seance/recordsSeance';

/** Recocher la série `index` est une correction : elle avait déjà été faite dans cette séance */
export function estCorrection(sets: readonly Pick<LiveSet, 'done' | 'dejaFaite'>[], index: number): boolean {
  const s = sets[index];
  return !!s && !s.done && !!s.dejaFaite;
}

/**
 * Retirer la coche d'une série. `depuis` : « annuler » (le bouton Annuler du message du bas), « coche » (un toucher
 * sur la coche verte d'une série faite, toujours une correction).
 * La série qui vient d'être validée (la dernière, coche par erreur ou « Annuler ») : elle redevient à faire, et le
 * repos qu'elle a lancé s'arrête. Toute autre série : elle est décochée pour être corrigée, le repos continue tel
 * quel, et son verdict du coach reste. Sans `derniereValidee` (brouillon d'avant ce changement) : une série suivie
 * d'une série faite est une correction, sinon comme avant.
 */
export function decocherSerie(d: MuscuDraft, exId: string, setId: string, depuis: 'annuler' | 'coche' = 'annuler'): MuscuDraft {
  const ex = d.exercises.find((e) => e.id === exId);
  const i = ex ? ex.sets.findIndex((s) => s.id === setId) : -1;
  if (!ex || i < 0 || !ex.sets[i].done) return d;
  const dv = d.derniereValidee;
  // 14 décembre 2026 (Houari : « j'ai changé le poids de ma série déjà validée, je l'ai revalidée, et mon repos est
  // reparti de zéro ») : toucher la coche d'une série déjà faite, même la dernière validée, c'est la corriger. Le
  // repos en cours ne bouge jamais (ni l'écran, ni la Dynamic Island, ni la montre) ; la recocher ne relance rien.
  // Seul « Annuler » (le message du bas, juste après la validation) retire vraiment la série et arrête son repos.
  const annulation = depuis === 'coche' ? false : dv ? dv.id === setId : !ex.sets.some((s, j) => j > i && s.done && s.type !== 'warmup');
  const sets = ex.sets.map((s, j): LiveSet => {
    if (j !== i) return s;
    return annulation
      ? { ...s, done: false, record: false, verdictCoach: undefined, dejaFaite: undefined }
      : { ...s, done: false, record: false, dejaFaite: true };
  });
  const exercises = d.exercises.map((e) => (e.id === exId ? { ...e, sets } : e));
  if (!annulation) return { ...d, exercises };
  // la série qui a lancé le repos est retirée : son repos s'arrête (une validation sans repos laisse l'ancien)
  return { ...d, exercises, derniereValidee: null, ...(dv && !dv.repos ? {} : { restEndsAt: null }) };
}

/**
 * Recocher une série décochée pour être corrigée : elle redevient faite avec ses valeurs, les badges « Record
 * battu » de l'exercice sont recalculés. Rien d'autre : ni repos, ni coach, ni recopie, ni exercice en cours.
 * `recordPlaques` : le record compté en plaques (calculé par l'écran), pour une série en plaques.
 */
export function recocherSerie(sets: readonly LiveSet[], index: number, h: Meilleurs, recordPlaques?: boolean): { sets: LiveSet[]; record: boolean } {
  const marquees = sets.map((s, j): LiveSet => (j === index ? { ...s, done: true, dejaFaite: undefined, ...(typeof s.plaques === 'number' ? { record: !!recordPlaques } : {}) } : s));
  const out = recalculerRecords(marquees, h);
  return { sets: out, record: !!out[index]?.record };
}
