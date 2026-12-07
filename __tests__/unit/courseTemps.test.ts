/**
 * 7 décembre 2026, soir : la course entre amis rejouée dans le temps (rangs, couloirs, qui roule sur la piste,
 * dépassements, figures, période du jour ou de la semaine, données du jour sans serveur).
 */
import { choisirCoureurs, geometriePiste, maxiPropre, placerCoureurs, rangsAvecEgalite } from '@/lib/v2/social/course';
import {
  bornesPeriode,
  clesFigure,
  clesSimple,
  clesTrajet,
  compterDans,
  depassements,
  DUREE_FIGURE,
  figureDe,
  hasard01,
  heuresLocales,
  heureSeance,
  instants,
  instantsRangs,
  momentsFigures,
  rampes,
  rangsAuTemps,
  tempsCoherents,
  tirageDemo,
} from '@/lib/v2/social/courseTemps';
import { erreurAbsenceHeures, lireLignesHeures } from '@/lib/v2/social/heuresServeur';
import { periodePropre } from '@/lib/v2/social/reglagesCourse';

jest.mock('@/lib/v2/social/supabase', () => ({ obtenirClient: jest.fn(async () => null) }));
jest.mock('@/lib/database', () => ({ getTrainings: jest.fn(async () => []) }));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { construireCourse, reclasser } = require('@/components/yoroi/v2/amis/useCourse');

const croissant = (l: number[]) => l.every((x, i) => i === 0 || x > l[i - 1]);

describe('rangs avec ex aequo', () => {
  it('même score, même rang, puis on saute', () => {
    expect(rangsAvecEgalite([{ id: 'a', score: 5 }, { id: 'b', score: 3 }, { id: 'c', score: 5 }, { id: 'd', score: 1 }])).toEqual({ a: 1, c: 1, b: 3, d: 4 });
  });
  it('tout le monde à zéro : tous premiers', () => {
    expect(rangsAvecEgalite([{ id: 'a', score: 0 }, { id: 'b', score: 0 }])).toEqual({ a: 1, b: 1 });
  });
  it('un score illisible compte zéro', () => {
    expect(rangsAvecEgalite([{ id: 'a', score: NaN }, { id: 'b', score: 2 }])).toEqual({ b: 1, a: 2 });
  });
});

describe('couloirs : chacun lisible, de 4 à 15 coureurs', () => {
  for (const n of [4, 5, 6, 7, 8, 10, 15]) {
    it(`${n} coureurs collés au départ : un couloir chacun`, () => {
      const e = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, seances: 0, moi: i === 0 }));
      const p = placerCoureurs(e, 340, 30, 48);
      const g = geometriePiste(n);
      expect(new Set(p.map((q) => q.couloir)).size).toBe(n);
      expect(new Set(p.map((q) => q.dy)).size).toBe(n);
      // deux couloirs voisins sont toujours séparés d'au moins un tiers de la hauteur d'un véhicule
      expect(g.pas).toBeGreaterThanOrEqual((g.largeur * 37) / 64 / 3);
    });
  }
  it('le 4e ne recouvre plus le 1er (bug relevé à la relecture)', () => {
    const e = ['a', 'b', 'c', 'd'].map((id) => ({ id, seances: 3, moi: id === 'b' }));
    const p = placerCoureurs(e, 300, 30, 48);
    const d = p.find((q) => q.e.id === 'd')!;
    const a = p.find((q) => q.e.id === 'a')!;
    expect(d.dy).not.toBe(a.dy);
  });
  it('véhicules et badges rapetissent avec le nombre, sans devenir illisibles', () => {
    expect(geometriePiste(15).largeur).toBeLessThan(geometriePiste(2).largeur);
    expect(geometriePiste(15).largeur).toBeGreaterThanOrEqual(34);
    expect(geometriePiste(15).badge).toBeGreaterThanOrEqual(9);
  });
});

describe('qui roule sur la piste', () => {
  const classe = (scores: number[], moi: number) => scores.map((s, i) => ({ id: `p${i}`, seances: s, moi: i === moi }));
  it('tout le monde quand il y a de la place', () => {
    const r = choisirCoureurs(classe([5, 4, 3], 2), 8);
    expect(r.coureurs).toHaveLength(3);
    expect(r.loin).toBe(false);
  });
  it('toi dans le haut : le haut seulement', () => {
    const r = choisirCoureurs(classe([9, 8, 7, 6, 5, 4, 3, 2, 1, 0], 1), 5);
    expect(r.coureurs.map((e) => e.id)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4']);
    expect(r.loin).toBe(false);
  });
  it('toi loin derrière : le haut, puis toi, avec le « … »', () => {
    const scores = Array.from({ length: 60 }, (_, i) => 60 - i);
    const r = choisirCoureurs(classe(scores, 26), 8);
    expect(r.coureurs).toHaveLength(8);
    expect(r.coureurs[7].id).toBe('p26');
    expect(r.coureurs.slice(0, 7).map((e) => e.id)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
    expect(r.loin).toBe(true);
  });
  it('toi toujours présent, quel que soit le maximum', () => {
    const scores = Array.from({ length: 40 }, (_, i) => 40 - i);
    for (const m of [3, 5, 8, 10, 15]) {
      const r = choisirCoureurs(classe(scores, 39), m);
      expect(r.coureurs).toHaveLength(m);
      expect(r.coureurs.some((e) => e.moi)).toBe(true);
    }
  });
  it('ex aequo avec ceux cachés : pas de « … » (même rang)', () => {
    const r = choisirCoureurs(classe([5, 4, 2, 2, 2, 2], 5), 3);
    expect(r.coureurs.map((e) => e.id)).toEqual(['p0', 'p1', 'p5']);
    expect(r.loin).toBe(false);
  });
  it('le réglage n’accepte que 3, 5, 8, 10 ou 15 (8 sinon)', () => {
    expect(maxiPropre('10')).toBe(10);
    expect(maxiPropre(15)).toBe(15);
    expect(maxiPropre('7')).toBe(8);
    expect(maxiPropre(null)).toBe(8);
    expect(periodePropre('jour')).toBe('jour');
    expect(periodePropre('nimporte')).toBe('semaine');
  });
});

describe('période : jour et semaine', () => {
  it('aujourd’hui : de minuit à minuit', () => {
    const { debut, fin } = bornesPeriode('jour', new Date(2026, 11, 9, 15, 30));
    expect(debut).toEqual(new Date(2026, 11, 9, 0, 0));
    expect(fin).toEqual(new Date(2026, 11, 10, 0, 0));
  });
  it('cette semaine, du lundi (mercredi 9 décembre 2026)', () => {
    const { debut, fin } = bornesPeriode('semaine', new Date(2026, 11, 9, 15, 30), 'lundi');
    expect(debut).toEqual(new Date(2026, 11, 7));
    expect(fin).toEqual(new Date(2026, 11, 14));
  });
  it('cette semaine, du dimanche', () => {
    const { debut, fin } = bornesPeriode('semaine', new Date(2026, 11, 9, 15, 30), 'dimanche');
    expect(debut).toEqual(new Date(2026, 11, 6));
    expect(fin).toEqual(new Date(2026, 11, 13));
  });
  it('un dimanche soir : fin de semaine à minuit (lundi), ou semaine qui commence (dimanche)', () => {
    const dim = new Date(2026, 11, 13, 23, 59);
    expect(bornesPeriode('semaine', dim, 'lundi').fin).toEqual(new Date(2026, 11, 14));
    expect(bornesPeriode('semaine', dim, 'dimanche').debut).toEqual(new Date(2026, 11, 13));
    expect(bornesPeriode('jour', dim).fin).toEqual(new Date(2026, 11, 14));
  });
});

describe('heures des séances', () => {
  it('date et heure locale, midi si l’heure manque', () => {
    expect(heureSeance({ date: '2026-12-07', start_time: '07:45' })).toBe(new Date(2026, 11, 7, 7, 45).getTime());
    expect(heureSeance({ date: '2026-12-07' })).toBe(new Date(2026, 11, 7, 12, 0).getTime());
    expect(heureSeance({ date: 'cassé' })).toBeNull();
  });
  it('une séance présente deux fois ne compte qu’une fois', () => {
    const t = heuresLocales([
      { id: 1, date: '2026-12-07', start_time: '18:00', sync_uid: 'x' },
      { id: 2, date: '2026-12-07', start_time: '18:00', sync_uid: 'x' },
      { id: 3, date: '2026-12-07', start_time: '07:00' },
    ]);
    expect(t).toHaveLength(2);
    expect(t[0]).toBeLessThan(t[1]);
  });
  it('les heures ne servent que si elles collent aux scores de tout le monde', () => {
    const e = [{ id: 'a', seances: 2 }, { id: 'b', seances: 1 }];
    expect(tempsCoherents(e, { a: [10, 20], b: [15] }, 0, 100)).toEqual({ a: [10, 20], b: [15] });
    expect(tempsCoherents(e, { a: [10], b: [15] }, 0, 100)).toBeNull();
    expect(tempsCoherents(e, null, 0, 100)).toBeNull();
    expect(compterDans([1, 5, 10], 5, 10)).toBe(1);
  });
  it('lecture des lignes du serveur : qui envoie, et ses heures', () => {
    const r = lireLignesHeures([
      { user_id: 'a', started_at: null },
      { user_id: 'a', started_at: '2026-12-07T08:00:00Z' },
      { user_id: 'b', started_at: null },
      { user_id: 3, started_at: 'x' },
    ]);
    expect(r.ok).toBe(true);
    expect(r.connus.sort()).toEqual(['a', 'b']);
    expect(r.temps.a).toHaveLength(1);
    expect(r.temps.b).toBeUndefined();
    expect(erreurAbsenceHeures({ code: 'PGRST202' })).toBe(true);
    expect(erreurAbsenceHeures({ message: 'Network request failed' })).toBe(false);
  });
});

describe('positions dans le temps', () => {
  it('une avancée par séance, jamais deux à la fois, finies avant l’arrivée', () => {
    const r = rampes([0.5, 0.5, 0.99]);
    expect(r).toHaveLength(3);
    for (let i = 1; i < r.length; i++) expect(r[i].debut).toBeGreaterThanOrEqual(r[i - 1].fin - 1e-9);
    expect(r[r.length - 1].fin).toBeLessThanOrEqual(1);
    expect(r[0].debut).toBeGreaterThanOrEqual(0);
  });
  it('beaucoup de séances au même moment tiennent quand même', () => {
    const r = rampes(Array(21).fill(1));
    expect(r).toHaveLength(21);
    expect(r[0].debut).toBeGreaterThanOrEqual(0);
    expect(r[20].fin).toBeLessThanOrEqual(1);
  });
  it('le trajet monte par paliers jusqu’à la place réelle', () => {
    const c = clesTrajet(rampes([0.2, 0.6]), 4);
    expect(croissant(c.entree)).toBe(true);
    expect(c.entree[0]).toBe(0);
    expect(c.entree[c.entree.length - 1]).toBe(1);
    expect(c.sortie[c.sortie.length - 1]).toBe(0.5);
    for (let i = 1; i < c.sortie.length; i++) expect(c.sortie[i]).toBeGreaterThanOrEqual(c.sortie[i - 1]);
  });
  it('sans séance : reste au départ ; trajet simple jusqu’à la place', () => {
    expect(clesTrajet([], 3).sortie.every((x) => x === 0)).toBe(true);
    const s = clesSimple(0.75);
    expect(croissant(s.entree)).toBe(true);
    expect(s.sortie[s.sortie.length - 1]).toBe(0.75);
  });
  it('les instants suivent la fenêtre', () => {
    expect(instants([0, 50, 100, 200], 0, 100)).toEqual([0, 0.5, 1, 1]);
  });
});

describe('dépassements', () => {
  it('le lève tôt mène, puis l’autre le dépasse vraiment', () => {
    // A : une séance tôt. B : deux séances plus tard. B passe devant A à sa 2e séance.
    const s = { A: rampes([0.1]), B: rampes([0.4, 0.7]) };
    const d = depassements(s);
    expect(d).toHaveLength(1);
    expect(d[0].qui).toBe('B');
    expect(d[0].sur).toBe('A');
    expect(d[0].u).toBeCloseTo(s.B[1].debut);
  });
  it('rejoindre n’est pas dépasser, le départ non plus', () => {
    expect(depassements({ A: rampes([0.1]), B: rampes([0.5]) })).toEqual([]);
  });
  it('dépassement puis contre dépassement', () => {
    // A revient à égalité puis B repart : B n'a jamais été derrière, un seul dépassement
    const d = depassements({ A: rampes([0.1, 0.5]), B: rampes([0.3, 0.35, 0.8, 0.85]) });
    expect(d.map((x) => `${x.qui}>${x.sur}`)).toEqual(['B>A']);
    const d2 = depassements({ A: rampes([0.1, 0.6, 0.65]), B: rampes([0.3, 0.35]) });
    expect(d2.map((x) => `${x.qui}>${x.sur}`)).toEqual(['B>A', 'A>B']);
  });
  it('les rangs suivent la course, rien pour qui n’a pas encore avancé', () => {
    const s = { A: rampes([0.1]), B: rampes([0.4, 0.7]), C: [] };
    expect(rangsAuTemps(s, 0)).toEqual({ A: null, B: null, C: null });
    expect(rangsAuTemps(s, 0.3)).toEqual({ A: 1, B: null, C: null });
    expect(rangsAuTemps(s, 0.6)).toEqual({ A: 1, B: 1, C: null });
    expect(rangsAuTemps(s, 1)).toEqual({ A: 2, B: 1, C: null });
    expect(croissant(instantsRangs(s))).toBe(true);
  });
});

describe('figures', () => {
  it('chaque véhicule a sa figure', () => {
    expect(figureDe('moto')).toBe('cabre');
    expect(figureDe('velo')).toBe('cabre');
    expect(figureDe('trottinette')).toBe('cabre');
    expect(figureDe('cheval')).toBe('cabre');
    expect(figureDe('voiture')).toBe('derapage');
    expect(figureDe('kart')).toBe('derapage');
    expect(figureDe('skate')).toBe('ollie');
    expect(figureDe('fusee')).toBe('fusee');
  });
  it('moments stables pour un identifiant, différents d’un coureur à l’autre', () => {
    const m = [{ debut: 0.12, fin: 0.88 }];
    expect(momentsFigures('abc', 'moto', [], m)).toEqual(momentsFigures('abc', 'moto', [], m));
    expect(hasard01('abc')).toBe(hasard01('abc'));
    const vus = new Set(Array.from({ length: 20 }, (_, i) => momentsFigures(`ami-${i}`, 'moto', [], m)[0]));
    expect(vus.size).toBeGreaterThan(10);
  });
  it('au moins une figure par course pour qui avance, aucune pour qui reste au départ', () => {
    expect(momentsFigures('x', 'skate', [], [{ debut: 0.12, fin: 0.88 }])).toHaveLength(1);
    expect(momentsFigures('x', 'skate', [], [])).toEqual([]);
  });
  it('le dérapage sans dépassement arrive dans la dernière partie', () => {
    for (let i = 0; i < 10; i++) expect(momentsFigures(`k${i}`, 'kart', [], [{ debut: 0.12, fin: 0.88 }])[0]).toBeGreaterThanOrEqual(0.6);
  });
  it('à chaque dépassement (trois au plus), et finie avant l’arrivée', () => {
    const m = momentsFigures('x', 'moto', [0.2, 0.5, 0.7, 0.95], []);
    expect(m.length).toBeLessThanOrEqual(3);
    for (const u of m) expect(u + DUREE_FIGURE.cabre).toBeLessThanOrEqual(1 + 1e-9);
  });
  it('les clés des figures sont utilisables par interpolate (strictement croissantes)', () => {
    for (const f of ['cabre', 'derapage', 'ollie', 'fusee'] as const) {
      const c = clesFigure(f, [0.2, 0.55]);
      for (const canal of [c.rot, c.dy, c.effet]) {
        expect(croissant(canal.entree)).toBe(true);
        expect(canal.entree).toHaveLength(canal.sortie.length);
        expect(canal.sortie[canal.sortie.length - 1]).toBe(0);
      }
    }
    // le cabré lève le nez de 15 à 25 degrés
    const r = clesFigure('cabre', [0.3]).rot.sortie;
    expect(Math.min(...r)).toBeLessThanOrEqual(-15);
    expect(Math.min(...r)).toBeGreaterThanOrEqual(-25);
  });
});

describe('données de la course', () => {
  const e = (id: string, moi: boolean, seances: number, rang: number) => ({ id, pseudo: id, avatar: 'kabuto', moi, rang, seances, minutes: 0, jours: 0, rounds: 0, victoires: 0, poidsPct: null, poidsKg: null, balance: false, appareil: 0 });
  const semaine = [e('moi', true, 4, 1), e('kaho', false, 2, 2)];
  const maintenant = new Date(2026, 11, 9, 18, 0).getTime();
  const aujourdhui = (h: number) => new Date(2026, 11, 9, h, 0).getTime();

  it('aujourd’hui sans le serveur : toi seul, avec tes séances du jour, rien d’inventé pour les autres', () => {
    const d = construireCourse('jour', semaine, { ok: false, temps: {}, connus: [] }, [aujourdhui(7), aujourdhui(12), new Date(2026, 11, 8, 9).getTime()], maintenant);
    expect(d.seulMoi).toBe(true);
    expect(d.entrees).toHaveLength(1);
    expect(d.entrees[0].seances).toBe(2);
    expect(d.entrees.find((x: { id: string }) => x.id === 'kaho')).toBeUndefined();
  });
  it('aujourd’hui avec le serveur : ceux qui envoient leurs heures, reclassés sur le jour', () => {
    const d = construireCourse('jour', semaine, { ok: true, temps: { moi: [aujourdhui(7)], kaho: [aujourdhui(8), aujourdhui(10)] }, connus: ['moi', 'kaho'] }, [], maintenant);
    expect(d.seulMoi).toBe(false);
    expect(d.entrees.map((x: { id: string; rang: number }) => `${x.id}${x.rang}`)).toEqual(['kaho1', 'moi2']);
    expect(d.temps).not.toBeNull();
  });
  it('cette semaine : le classement du serveur, les heures seulement si elles collent', () => {
    const d = construireCourse('semaine', semaine, { ok: false, temps: {}, connus: [] }, [], maintenant);
    expect(d.entrees).toEqual(semaine);
    expect(d.temps).toBeNull();
  });
  it('reclasser : ex aequo au même rang', () => {
    const r = reclasser([e('a', false, 0, 0), e('b', true, 0, 0), e('c', false, 0, 0)], { a: 1, b: 1, c: 0 });
    expect(r.map((x: { id: string; rang: number }) => `${x.id}${x.rang}`)).toEqual(['a1', 'b1', 'c3']);
  });
  it('la démo : tirage stable pour une graine, toi le premier', () => {
    const a = tirageDemo(15, 3, 'semaine', 0, 7 * 86400000, ['kabuto', 'oni']);
    const b = tirageDemo(15, 3, 'semaine', 0, 7 * 86400000, ['kabuto', 'oni']);
    expect(a).toEqual(b);
    expect(a[0].moi).toBe(true);
    expect(a.every((x) => x.temps.every((t) => t >= 0 && t < 7 * 86400000))).toBe(true);
    expect(tirageDemo(60, 1, 'jour', 0, 86400000, [])).toHaveLength(60);
  });
});
