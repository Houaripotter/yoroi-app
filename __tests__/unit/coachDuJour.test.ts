import { messageCoach, planDuJour } from '@/lib/v2/coach/coachDuJour';

describe('Le coach du jour (21A et 21B)', () => {
  it('un jour de séance : ta nuit, la séance, ta semaine', () => {
    const m = messageCoach({ prenom: 'Houari', seance: { nom: 'Push A', minutes: 75 }, faite: false, prochaine: null, nuitMin: 430, restantes: 2 });
    expect(m).toContain('Bonjour Houari.');
    expect(m).toContain('**7 h 10**');
    expect(m).toContain('**Push A**');
    expect(m).toContain('**1**');
  });
  it('un jour de repos : la récupération et la prochaine séance', () => {
    const m = messageCoach({ prenom: null, seance: null, faite: false, prochaine: { nom: 'Pull A', quand: 'demain' }, nuitMin: null, restantes: 1 });
    expect(m).toContain('**repos**');
    expect(m).toContain('**Pull A**, demain');
  });
  it('le plan : échauffement, 3 exercices avec leur cible, le reste, le cardio', () => {
    const p = planDuJour({
      echauffementMin: 5,
      exos: [
        { nom: 'A', kg: 52.5, vise: 10 },
        { nom: 'B', kg: null, vise: 12 },
        { nom: 'C', kg: 14, vise: 12 },
        { nom: 'D', kg: 20, vise: 10 },
        { nom: 'E', kg: 10, vise: 15 },
      ],
      cardio: '20 min de marche inclinée',
      nomExo: (n) => n,
      charge: (kg) => `${kg} kg`,
    });
    expect(p.map((l) => l.texte)).toEqual(['Échauffement', 'A : **52.5 kg × 10**', 'B : **12** répétitions', 'C : **14 kg × 12**', 'Puis 2 autres exercices', '20 min de marche inclinée']);
  });
  it('une date abrégée qui finit par un point ne double pas le point final', () => {
    const m = messageCoach({ prenom: 'Wary', seance: null, faite: true, prochaine: { nom: 'Upper A', quand: 'jeu. 10 déc.' }, nuitMin: null, restantes: 1 });
    expect(m).toContain('jeu. 10 déc.');
    expect(m).not.toContain('..');
  });
});
