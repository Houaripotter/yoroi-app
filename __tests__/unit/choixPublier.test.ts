import { ROUTE_MA_SEANCE, ROUTE_PUBLIER, ROUTE_STORY, routeDuChoix } from '@/lib/v2/social/choixPublier';

describe('Publier : Story ou Publication ? (14 décembre 2026)', () => {
  it('Story ouvre l’écran Story', () => {
    expect(routeDuChoix('story', true)).toEqual({ route: ROUTE_STORY, repli: false });
    expect(routeDuChoix('story', null)).toEqual({ route: ROUTE_STORY, repli: false });
  });

  it('sans les stories sur le serveur, Story retombe sur la publication', () => {
    expect(routeDuChoix('story', false)).toEqual({ route: ROUTE_PUBLIER, repli: true });
  });

  it('Publication ouvre l’écran Publier', () => {
    expect(routeDuChoix('publication', true)).toEqual({ route: ROUTE_PUBLIER, repli: false });
    expect(routeDuChoix('publication', false)).toEqual({ route: ROUTE_PUBLIER, repli: false });
  });

  it('Ma séance ouvre l’écran Partager de la dernière séance', () => {
    expect(ROUTE_MA_SEANCE).toBe('/partage-seance');
  });
});
