/**
 * 8 décembre 2026 (Houari : « je m'étais trompé de poids sur ma première série, je l'ai modifiée, et ça a repris
 * mon temps de repos à zéro ») : corriger une série déjà faite ne touche jamais au repos en cours.
 */
import { decocherSerie, estCorrection, recocherSerie } from '@/lib/v2/seance/correctionRepos';
import { appliquerActionsIle } from '@/lib/v2/seance/actionsIle';
import { evenementsEntre } from '@/lib/v2/coachVocal/brouillon';
import { clipsEntre } from '@/lib/v2/coachVocal/voixHouari';
import type { MuscuDraft } from '@/lib/v2/seance/model';

const FIN = 1_000_000;

/** Rowing barre : séries 1 et 2 faites à 60 x 10, série 3 en cours, repos lancé par la série 2 */
const seance = (): MuscuDraft => ({
  kind: 'muscu',
  sport: 'musculation',
  startedAt: 1000,
  currentId: 'r',
  notes: '',
  restSec: 90,
  restEndsAt: FIN,
  restTotal: 150,
  derniereValidee: { id: 'r2', repos: true },
  exercises: [
    {
      id: 'r',
      name: 'Rowing Barre',
      sets: [
        { id: 'r1', weight: 60, reps: 10, done: true, record: true, verdictCoach: 'pile' },
        { id: 'r2', weight: 60, reps: 10, done: true },
        { id: 'r3', weight: 60, reps: 10, done: false },
      ],
    },
  ],
});

const serie = (d: MuscuDraft, id: string) => d.exercises[0].sets.find((s) => s.id === id)!;

describe('corriger une ancienne série pendant le repos', () => {
  it('décocher la série 1 la prépare à la correction, le repos garde sa fin et sa durée', () => {
    const d = decocherSerie(seance(), 'r', 'r1');
    expect(d.restEndsAt).toBe(FIN);
    expect(d.restTotal).toBe(150);
    expect(serie(d, 'r1')).toMatchObject({ done: false, dejaFaite: true, verdictCoach: 'pile' });
    expect(d.currentId).toBe('r');
    expect(d.derniereValidee).toEqual({ id: 'r2', repos: true });
  });

  it('la recocher est une correction : repos intact, séries suivantes et exercice en cours inchangés', () => {
    const d1 = decocherSerie(seance(), 'r', 'r1');
    expect(estCorrection(d1.exercises[0].sets, 0)).toBe(true);
    const corrige = d1.exercises[0].sets.map((s) => (s.id === 'r1' ? { ...s, weight: 62.5 } : s));
    const r = recocherSerie(corrige, 0, { bestWeight: 50, bestE1rm: 60 });
    expect(r.sets[0]).toMatchObject({ id: 'r1', weight: 62.5, done: true, record: true });
    expect(r.sets[0].dejaFaite).toBeUndefined();
    expect(r.sets[2]).toEqual(seance().exercises[0].sets[2]);
    // le brouillon complet garde son repos
    const d2: MuscuDraft = { ...d1, exercises: [{ ...d1.exercises[0], sets: r.sets }] };
    expect(d2.restEndsAt).toBe(FIN);
  });

  it('une série jamais faite n est pas une correction', () => {
    expect(estCorrection(seance().exercises[0].sets, 2)).toBe(false);
    expect(estCorrection(seance().exercises[0].sets, 0)).toBe(false);
  });

  it('le coach se tait quand une série corrigée est recochée', () => {
    const d1 = decocherSerie(seance(), 'r', 'r1');
    const d2: MuscuDraft = { ...d1, exercises: [{ ...d1.exercises[0], sets: recocherSerie(d1.exercises[0].sets, 0, null).sets }] };
    expect(evenementsEntre(d1, d2)).toEqual([]);
    expect(clipsEntre(d1, d2, () => null)).toEqual([]);
  });

  it('la Dynamic Island valide la série en cours, pas la série en correction', () => {
    const d1 = decocherSerie(seance(), 'r', 'r1');
    const d2 = appliquerActionsIle(d1, [{ id: 'x', type: 'serie', exo: 'r', at: 2000 }]);
    expect(serie(d2, 'r1').done).toBe(false);
    expect(serie(d2, 'r3').done).toBe(true);
  });
});

describe('retirer la série qui vient d être validée (coche par erreur, « Annuler »)', () => {
  it('le repos qu elle a lancé s arrête et elle redevient une série neuve', () => {
    const d = decocherSerie(seance(), 'r', 'r2');
    expect(d.restEndsAt).toBeNull();
    expect(serie(d, 'r2')).toMatchObject({ done: false });
    expect(serie(d, 'r2').dejaFaite).toBeUndefined();
    expect(estCorrection(d.exercises[0].sets, 1)).toBe(false);
    expect(d.derniereValidee).toBeNull();
  });

  it('une validation sans repos (superset, drop set) retirée laisse le repos d avant', () => {
    const d = decocherSerie({ ...seance(), derniereValidee: { id: 'r2', repos: false } }, 'r', 'r2');
    expect(d.restEndsAt).toBe(FIN);
  });

  it('brouillon d avant ce changement : une série suivie d une série faite se corrige sans toucher au repos', () => {
    const vieux = { ...seance(), derniereValidee: undefined };
    expect(decocherSerie(vieux, 'r', 'r1').restEndsAt).toBe(FIN);
    expect(decocherSerie(vieux, 'r', 'r2').restEndsAt).toBeNull();
  });
});
