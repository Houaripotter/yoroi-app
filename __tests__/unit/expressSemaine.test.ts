import { nombreDeZones, zonesExpress } from '@/lib/v2/coach/expressSemaine';

describe('séance express selon ta semaine (bouton +)', () => {
  it('plus de temps, plus de zones', () => {
    expect([20, 30, 45, 60].map(nombreDeZones)).toEqual([2, 3, 4, 5]);
  });
  it('vise d’abord les grosses zones pas encore travaillées', () => {
    expect(zonesExpress(['pectoraux', 'epaules', 'bras'], 30)).toEqual(['dos', 'quadriceps', 'ischios']);
  });
  it('semaine vide : dos et pectoraux en 20 min', () => {
    expect(zonesExpress([], 20)).toEqual(['dos', 'pectoraux']);
  });
  it('tout est déjà travaillé : on reprend les grosses zones', () => {
    const toutes = ['dos', 'pectoraux', 'quadriceps', 'ischios', 'fessiers', 'epaules', 'abdos', 'bras', 'mollets'];
    expect(zonesExpress(toutes, 20)).toEqual(['dos', 'pectoraux']);
  });
});
