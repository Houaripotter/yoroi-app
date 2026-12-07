import { SONS_COACH } from '@/lib/v2/coachVocal/sons';

// 7 décembre 2026 : voix anglaise Melissa (VoiceStudio). Chaque phrase française du coach a sa version anglaise.
describe('voix anglaise du coach', () => {
  const ids = Object.keys(SONS_COACH);
  const francais = ids.filter((id) => id.startsWith('cv_fr_') || id.startsWith('hv_fr_'));

  it('il y a des phrases françaises à vérifier', () => {
    expect(francais.length).toBeGreaterThan(100);
  });

  it('chaque phrase cv_fr_ et hv_fr_ a son équivalent _en_', () => {
    const manquants = francais.map((id) => id.replace('_fr_', '_en_')).filter((id) => !(id in SONS_COACH));
    expect(manquants).toEqual([]);
  });
});
