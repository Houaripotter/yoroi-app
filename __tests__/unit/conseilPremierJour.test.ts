/**
 * Conseil du jour et premier jour de la semaine (relecture du 7 décembre 2026) : « cette semaine » et les jours
 * restants suivent le premier jour choisi (lundi ou dimanche), comme la carte Ta semaine.
 */
import { conseilDuJour } from '@/lib/v2/accueil/conseil';
import type { Training } from '@/lib/database';

const t = (date: string) => ({ date, sport: 'musculation' }) as unknown as Training;

describe('conseilDuJour et le premier jour', () => {
  // samedi 12 décembre 2026 ; séances le dimanche 6 et le vendredi 11
  const now = new Date(2026, 11, 12, 10);
  const trainings = [t('2026-12-06'), t('2026-12-11')];
  it('semaine du lundi : le dimanche 6 ne compte pas, une seule séance', () => {
    const c = conseilDuJour({ trainings, lastWeighIso: '2026-12-12', goal: 2, now, premier: 'lundi' });
    expect(c.title).not.toBe('Semaine réussie');
  });
  it('semaine du dimanche : deux séances, semaine réussie', () => {
    const c = conseilDuJour({ trainings, lastWeighIso: '2026-12-12', goal: 2, now, premier: 'dimanche' });
    expect(c.title).toBe('Semaine réussie');
  });
});
