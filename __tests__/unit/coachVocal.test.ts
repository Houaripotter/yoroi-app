/** Coach vocal (28 octobre 2026) : phrases, moteur, lecture du brouillon, réglage */
import { MOMENTS, PHRASES, TEXTES, idPhrase, textePhrase, variantes } from '@/lib/v2/coachVocal/phrases';
import { COOLDOWN_MS, MAX_ENCOURAGEMENTS, choisirVariante, decider, etatInitial, objectifDuProfil, type EvenementCoach, type ReglagesCoach } from '@/lib/v2/coachVocal/moteur';
import { autourDeLaMoitie, chargeVaMonter, evenementsEntre, prochaineEstDerniere } from '@/lib/v2/coachVocal/brouillon';
import { niveauParDefaut, niveauSuivant } from '@/lib/v2/coachVocal/reglages';
import type { LiveExercise, LiveSet, MuscuDraft } from '@/lib/v2/seance/model';

const DISCRET: ReglagesCoach = { niveau: 'discret' };
const MOTIVANT: ReglagesCoach = { niveau: 'motivant', objectif: 'combat' };
const zero = () => 0;

describe('phrases', () => {
  it('identifiants stables et uniques', () => {
    const ids = Object.keys(PHRASES);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^cv_fr_[a-z0-9_]+_\d+$/);
    expect(idPhrase('reprise', 2)).toBe('cv_fr_reprise_2');
    expect(textePhrase('cv_fr_reprise_1')).toBe(TEXTES.reprise[0]);
    expect(textePhrase('inconnue')).toBeNull();
  });

  it('courtes, sans tiret ni chiffre', () => {
    for (const t of Object.values(PHRASES)) {
      expect(t.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(10);
      expect(t).not.toMatch(/[-‐-―−]/);
      expect(t).not.toMatch(/\d/);
    }
  });

  it('assez de variantes', () => {
    for (const m of ['debut_exo', 'fin_repos_10s', 'reprise', 'derniere_serie', 'derniere_rep', 'encouragement', 'sprint', 'recup'] as const) {
      expect(TEXTES[m].length).toBeGreaterThanOrEqual(4);
      expect(TEXTES[m].length).toBeLessThanOrEqual(6);
    }
    for (const m of MOMENTS) expect(TEXTES[m].length).toBeGreaterThanOrEqual(3);
  });
});

function moment(id: string | null): string | null {
  return id ? id.replace(/^cv_fr_/, '').replace(/_\d+$/, '') : null;
}

describe('moteur', () => {
  it('off : rien', () => {
    const d = decider(etatInitial(), { type: 'record' }, { niveau: 'off' }, 0);
    expect(d.phrase).toBeNull();
  });

  it('discret : l’utile seulement', () => {
    const e = etatInitial();
    expect(moment(decider(e, { type: 'sessionStart' }, DISCRET, 0, zero).phrase)).toBe('debut_seance');
    expect(decider(e, { type: 'exerciseStart' }, DISCRET, 0).phrase).toBeNull();
    expect(decider(e, { type: 'setDone', index: 1, total: 3 }, DISCRET, 0).phrase).toBeNull();
    expect(decider(e, { type: 'sessionHalf' }, DISCRET, 0).phrase).toBeNull();
    expect(decider(e, { type: 'distraction' }, DISCRET, 0).phrase).toBeNull();
    expect(moment(decider(e, { type: 'restTick', remaining: 10 }, DISCRET, 0).phrase)).toBe('fin_repos_10s');
    expect(decider(e, { type: 'restTick', remaining: 9 }, DISCRET, 0).phrase).toBeNull();
    expect(moment(decider(e, { type: 'restEnd' }, DISCRET, 0).phrase)).toBe('reprise');
    expect(moment(decider(e, { type: 'restEnd', derniereSerie: true }, DISCRET, 0).phrase)).toBe('derniere_serie');
    expect(moment(decider(e, { type: 'record' }, DISCRET, 0).phrase)).toBe('record_battu');
    expect(moment(decider(e, { type: 'sessionEnd' }, DISCRET, 0).phrase)).toBe('fin_seance');
  });

  it('motivant : encouragements, objectif, concentration', () => {
    const e = etatInitial();
    expect(moment(decider(e, { type: 'exerciseStart' }, MOTIVANT, 0).phrase)).toBe('debut_exo');
    expect(moment(decider(e, { type: 'setDone', index: 1, total: 3 }, MOTIVANT, 0).phrase)).toBe('encouragement');
    expect(moment(decider(e, { type: 'setDone', index: 0, total: 3 }, MOTIVANT, 0).phrase)).toBe('encouragement');
    expect(moment(decider(e, { type: 'sessionHalf' }, MOTIVANT, 0).phrase)).toBe('rappel_objectif_combat');
    expect(moment(decider(e, { type: 'sessionHalf' }, { niveau: 'motivant' }, 0).phrase)).toBe('mi_seance');
    expect(moment(decider(e, { type: 'sessionHalf' }, { niveau: 'motivant', objectif: 'forme' }, 0).phrase)).toBe('rappel_objectif_forme');
    expect(moment(decider(e, { type: 'lastReps' }, MOTIVANT, 0).phrase)).toBe('derniere_rep');
    const c = decider(e, { type: 'distraction' }, MOTIVANT, 0);
    expect(moment(c.phrase)).toBe('concentration');
    expect(decider(c.etat, { type: 'distraction' }, MOTIVANT, COOLDOWN_MS * 10).phrase).toBeNull();
  });

  it('20 s entre deux phrases, sauf les repères du repos', () => {
    let e = decider(etatInitial(), { type: 'record' }, DISCRET, 0).etat;
    expect(decider(e, { type: 'record' }, DISCRET, COOLDOWN_MS - 1).phrase).toBeNull();
    expect(decider(e, { type: 'restEnd' }, DISCRET, 1000).phrase).not.toBeNull();
    expect(decider(e, { type: 'restTick', remaining: 10 }, DISCRET, 1000).phrase).not.toBeNull();
    e = decider(e, { type: 'record' }, DISCRET, COOLDOWN_MS).etat;
    expect(e.dernierMs).toBe(COOLDOWN_MS);
  });

  it('jamais la même variante deux fois de suite', () => {
    let e = etatInitial();
    let prec: string | null = null;
    for (let i = 0; i < 200; i++) {
      const d = decider(e, { type: 'restEnd' }, DISCRET, i * 1000, () => (i * 0.37) % 1);
      expect(d.phrase).not.toBe(prec);
      prec = d.phrase;
      e = d.etat;
    }
    expect(choisirVariante('reprise', { ...etatInitial(), parMoment: { reprise: 'cv_fr_reprise_1' } }, zero)).toBe('cv_fr_reprise_2');
  });

  it('encouragements plafonnés par séance', () => {
    let e = etatInitial();
    let dits = 0;
    for (let i = 0; i < 20; i++) {
      const d = decider(e, { type: 'setDone', index: 1, total: 3 }, MOTIVANT, i * COOLDOWN_MS);
      if (d.phrase) dits++;
      e = d.etat;
    }
    expect(dits).toBe(MAX_ENCOURAGEMENTS);
  });

  it('début et fin une seule fois', () => {
    const a = decider(etatInitial(), { type: 'sessionStart' }, DISCRET, 0);
    expect(decider(a.etat, { type: 'sessionStart' }, DISCRET, COOLDOWN_MS * 2).phrase).toBeNull();
    const b = decider(etatInitial(), { type: 'sessionEnd' }, DISCRET, 0);
    expect(decider(b.etat, { type: 'sessionEnd' }, DISCRET, 1).phrase).toBeNull();
  });

  it('intervalles, pour le sprint plus tard', () => {
    const e = etatInitial();
    const ev = (x: EvenementCoach) => moment(decider(e, x, DISCRET, 0).phrase);
    expect(ev({ type: 'intervalStart', phase: 'echauffement' })).toBe('echauffement');
    expect(ev({ type: 'intervalStart', phase: 'sprint' })).toBe('sprint');
    expect(ev({ type: 'intervalStart', phase: 'sprint', dernier: true })).toBe('dernier_sprint');
    expect(ev({ type: 'intervalStart', phase: 'recup' })).toBe('recup');
    expect(ev({ type: 'intervalsEnd' })).toBe('fin_intervalles');
  });

  it('objectif de l’onboarding', () => {
    expect(objectifDuProfil(['lose'])).toBe('perte');
    expect(objectifDuProfil(['gain', 'combat'])).toBe('muscle');
    expect(objectifDuProfil(['combat'])).toBe('combat');
    expect(objectifDuProfil(['maintain'])).toBe('forme');
    expect(objectifDuProfil([])).toBeNull();
    expect(objectifDuProfil(null)).toBeNull();
  });

  it('chaque moment a des variantes', () => {
    for (const m of MOMENTS) expect(variantes(m).length).toBe(TEXTES[m].length);
  });
});

let n = 0;
function serie(weight: number, reps: number, done = false, extra: Partial<LiveSet> = {}): LiveSet {
  return { id: `s${n++}`, weight, reps, done, ...extra };
}
function exo(name: string, sets: LiveSet[], extra: Partial<LiveExercise> = {}): LiveExercise {
  return { id: `e_${name}`, name, sets, ...extra };
}
function brouillon(exercises: LiveExercise[], currentId: string | null = exercises[0]?.id ?? null): MuscuDraft {
  return { kind: 'muscu', sport: 'musculation', startedAt: 0, exercises, currentId, notes: '', restSec: 90, restEndsAt: null, restTotal: 0 };
}
function valider(d: MuscuDraft, exId: string, i: number, extra: Partial<LiveSet> = {}): MuscuDraft {
  return { ...d, exercises: d.exercises.map((e) => (e.id === exId ? { ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, done: true, ...extra } : s)) } : e)) };
}

describe('brouillon', () => {
  it('série validée, record, exercice suivant', () => {
    const a = brouillon([exo('a', [serie(50, 10), serie(50, 10), serie(50, 10)]), exo('b', [serie(20, 12)])]);
    const b = valider(a, 'e_a', 0);
    expect(evenementsEntre(a, b)).toEqual([{ type: 'setDone', index: 0, total: 3 }]);
    const c = valider(b, 'e_a', 1, { record: true });
    expect(evenementsEntre(b, c)[0]).toEqual({ type: 'record' });
    expect(evenementsEntre(b, c)).toContainEqual({ type: 'setDone', index: 1, total: 3 });
    const d = { ...c, currentId: 'e_b' };
    expect(evenementsEntre(c, d)).toEqual([{ type: 'exerciseStart' }]);
    expect(evenementsEntre(null, d)).toEqual([]);
    expect(evenementsEntre(d, d)).toEqual([]);
  });

  it('moitié de séance', () => {
    const a = brouillon([exo('a', [serie(50, 10, true), serie(50, 10), serie(50, 10), serie(50, 10)])]);
    expect(autourDeLaMoitie(a)).toBe(false);
    const b = valider(a, 'e_a', 1);
    expect(autourDeLaMoitie(b)).toBe(true);
    expect(evenementsEntre(a, b)).toContainEqual({ type: 'sessionHalf' });
    const c = valider(b, 'e_a', 2);
    expect(autourDeLaMoitie(c)).toBe(false);
  });

  it('charge validée : la règle de progression de l’app, deux séances au haut', () => {
    const cible = { repsMin: 8, repsMax: 10, reposSec: 90 };
    const fait = exo('dc', [serie(60, 10, true), serie(60, 10, true), serie(60, 10, true)], { cible });
    expect(chargeVaMonter(fait, [[{ weight: 60, reps: 10 }, { weight: 60, reps: 10 }, { weight: 60, reps: 10 }]])).toBe(true);
    expect(chargeVaMonter(fait, [[{ weight: 60, reps: 9 }, { weight: 60, reps: 10 }, { weight: 60, reps: 10 }]])).toBe(false);
    expect(chargeVaMonter(fait, [])).toBe(false);
    const rate = exo('dc', [serie(60, 10, true), serie(60, 8, true)], { cible });
    expect(chargeVaMonter(rate, [[{ weight: 60, reps: 10 }, { weight: 60, reps: 10 }]])).toBe(false);
    const legere = exo('dc', fait.sets, { cible: { ...cible, raison: 'legere' } });
    expect(chargeVaMonter(legere, [[{ weight: 60, reps: 10 }]])).toBe(false);
    // hors programme : ta meilleure série tenue partout, deux fois de suite
    const libre = exo('sq', [serie(80, 6, true), serie(80, 6, true)]);
    expect(chargeVaMonter(libre, [[{ weight: 80, reps: 6 }, { weight: 80, reps: 6 }]])).toBe(true);
    expect(chargeVaMonter(libre, [[{ weight: 75, reps: 6 }]])).toBe(false);
  });

  it('progression annoncée quand l’exercice est fini', () => {
    const a = brouillon([exo('a', [serie(50, 10, true), serie(50, 10)])]);
    const b = valider(a, 'e_a', 1);
    expect(evenementsEntre(a, b, () => true)).toContainEqual({ type: 'progressionOk' });
    expect(evenementsEntre(a, b, () => { throw new Error('x'); })).not.toContainEqual({ type: 'progressionOk' });
  });

  it('dernière série à venir', () => {
    const a = brouillon([exo('a', [serie(50, 10, true), serie(50, 10, true), serie(50, 10)])]);
    expect(prochaineEstDerniere(a)).toBe(true);
    expect(prochaineEstDerniere(valider(a, 'e_a', 2))).toBe(false);
    expect(prochaineEstDerniere(brouillon([exo('a', [serie(50, 10)])]))).toBe(false);
  });
});

describe('réglage', () => {
  it('par défaut', () => {
    expect(niveauParDefaut(0, false)).toEqual({ niveau: 'off', enregistrer: false });
    expect(niveauParDefaut(10, false)).toEqual({ niveau: 'motivant', enregistrer: true });
    expect(niveauParDefaut(10, true)).toEqual({ niveau: 'motivant', enregistrer: true });
  });
  it('niveau suivant', () => {
    expect(niveauSuivant('off')).toBe('discret');
    expect(niveauSuivant('discret')).toBe('motivant');
    expect(niveauSuivant('motivant')).toBe('off');
  });
});
