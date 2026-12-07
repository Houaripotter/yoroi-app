/**
 * Le temps pendant la séance (lib/v2/seance/horloge.ts), 7 décembre 2026, d'après Hevy : chronomètre d'une série
 * tenue, minuteur et chronomètre de l'Horloge.
 */
import {
  chronoEcoule, chronoLancer, chronoPause, CHRONO_ZERO, cibleAtteinte, dureeCibleSerie, dureeNotee, fmtHorloge, minuteurAjuster, minuteurFini, minuteurLancer,
  minuteurPause, minuteurReste, minuteurTourne, phaseChronoSerie, serieEnDuree,
} from '../../lib/v2/seance/horloge';

describe('série en durée', () => {
  it('objectif du programme en secondes', () => {
    expect(serieEnDuree('Pompes', { secondes: true })).toBe(true);
  });
  it('exercices tenus de la bibliothèque', () => {
    expect(serieEnDuree('Gainage Planche')).toBe(true);
    expect(serieEnDuree('Wall Sit')).toBe(true);
    expect(serieEnDuree('Dead Hang')).toBe(true);
  });
  it('pas les répétitions, pas les machines de cardio', () => {
    expect(serieEnDuree('Développé Couché (Barre)')).toBe(false);
    expect(serieEnDuree('Vélo Elliptique')).toBe(false);
    expect(serieEnDuree('Exercice inventé')).toBe(false);
  });
});

describe('chronomètre de la série', () => {
  const t0 = 1_000_000;
  it('3, 2, 1 puis les secondes tenues', () => {
    expect(phaseChronoSerie(t0, t0)).toEqual({ phase: 'decompte', reste: 3 });
    expect(phaseChronoSerie(t0, t0 + 1100)).toEqual({ phase: 'decompte', reste: 2 });
    expect(phaseChronoSerie(t0, t0 + 2999)).toEqual({ phase: 'decompte', reste: 1 });
    expect(phaseChronoSerie(t0, t0 + 3000)).toEqual({ phase: 'tenue', ecoule: 0 });
    expect(phaseChronoSerie(t0, t0 + 3000 + 45_400)).toEqual({ phase: 'tenue', ecoule: 45 });
  });
  it('durée visée : objectif du programme, sinon la durée prévue, sinon rien', () => {
    expect(dureeCibleSerie({ cible: { secondes: true, repsMin: 30 }, prevu: 50 })).toBe(30);
    expect(dureeCibleSerie({ cible: { repsMin: 8 }, prevu: 40 })).toBe(40);
    expect(dureeCibleSerie({ cible: null, prevu: 0 })).toBeNull();
  });
  it('bip une seule fois, au passage de la durée visée', () => {
    expect(cibleAtteinte(29, 30, 30)).toBe(true);
    expect(cibleAtteinte(30, 31, 30)).toBe(false);
    expect(cibleAtteinte(10, 11, null)).toBe(false);
  });
  it('durée notée : secondes entières, au moins 1, au plus une heure', () => {
    expect(dureeNotee(44.6)).toBe(45);
    expect(dureeNotee(0)).toBe(1);
    expect(dureeNotee(99999)).toBe(3600);
    expect(dureeNotee(Number.NaN)).toBe(1);
  });
});

describe('minuteur libre', () => {
  const t = 5_000_000;
  it('lancer, compter, mettre en pause, reprendre', () => {
    let m = minuteurLancer({ finA: null, resteSec: 60 }, t);
    expect(minuteurTourne(m, t)).toBe(true);
    expect(minuteurReste(m, t + 10_000)).toBe(50);
    m = minuteurPause(m, t + 10_000);
    expect(m).toEqual({ finA: null, resteSec: 50, regleSec: 60 });
    expect(minuteurReste(m, t + 99_000)).toBe(50);
    m = minuteurLancer(m, t + 20_000);
    expect(minuteurReste(m, t + 70_000)).toBe(0);
    expect(minuteurTourne(m, t + 70_000)).toBe(false);
  });
  it('moins et plus 15 s, en marche comme à l arrêt, jamais sous zéro', () => {
    expect(minuteurAjuster({ finA: null, resteSec: 60 }, 15, t)).toEqual({ finA: null, resteSec: 75, regleSec: 75 });
    expect(minuteurAjuster({ finA: null, resteSec: 10 }, -15, t)).toEqual({ finA: null, resteSec: 0 });
    const enMarche = minuteurAjuster({ finA: t + 30_000, resteSec: 30 }, 15, t);
    expect(minuteurReste(enMarche, t)).toBe(45);
    expect(minuteurAjuster({ finA: t + 10_000, resteSec: 10 }, -15, t)).toEqual({ finA: null, resteSec: 0 });
  });
  it('à zéro sans durée réglée, lancer ne fait rien', () => {
    const m = { finA: null, resteSec: 0 };
    expect(minuteurLancer(m, t)).toBe(m);
  });
  it('après la sonnerie, le minuteur revient sur la durée réglée et Lancer repart dessus (relecture)', () => {
    // réglé à 1 min 30 à l'arrêt, lancé, mis en pause, repris, puis fini
    let m = minuteurAjuster({ finA: null, resteSec: 75 }, 15, t);
    m = minuteurLancer(m, t);
    m = minuteurPause(m, t + 20_000);
    expect(m.resteSec).toBe(70);
    m = minuteurLancer(m, t + 30_000);
    // plus 15 s en marche : ce tour seulement
    m = minuteurAjuster(m, 15, t + 30_000);
    expect(m.regleSec).toBe(90);
    m = minuteurFini(m);
    expect(m).toEqual({ finA: null, resteSec: 90, regleSec: 90 });
    const relance = minuteurLancer(m, t + 200_000);
    expect(minuteurTourne(relance, t + 200_000)).toBe(true);
    expect(minuteurReste(relance, t + 200_000)).toBe(90);
    // même un état à 0 (ancienne fin) repart sur la durée réglée
    expect(minuteurReste(minuteurLancer({ finA: null, resteSec: 0, regleSec: 45 }, t), t)).toBe(45);
    // rien de réglé : la minute de départ
    expect(minuteurFini({ finA: t, resteSec: 0 }).resteSec).toBe(60);
  });
});

describe('chronomètre libre', () => {
  const t = 9_000_000;
  it('compte, garde le temps en pause, reprend', () => {
    let c = chronoLancer(CHRONO_ZERO, t);
    expect(chronoEcoule(c, t + 12_500)).toBe(12);
    c = chronoPause(c, t + 12_500);
    expect(chronoEcoule(c, t + 60_000)).toBe(12);
    c = chronoLancer(c, t + 60_000);
    expect(chronoEcoule(c, t + 63_000)).toBe(15);
    expect(chronoLancer(c, t + 70_000)).toBe(c);
  });
  it('affichage', () => {
    expect(fmtHorloge(45)).toBe('0:45');
    expect(fmtHorloge(725)).toBe('12:05');
    expect(fmtHorloge(3723)).toBe('1:02:03');
  });
});
