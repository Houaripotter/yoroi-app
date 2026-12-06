import { basculer, cartesDeVoirPlus, deplacer, propreHaut } from '@/lib/v2/accueil/hautAccueil';

describe('Accueil à ta façon', () => {
  it('par défaut Ta journée puis tes amis ; le reste dans Voir plus', () => {
    expect(propreHaut(null)).toEqual(['journee', 'podium']);
    expect(cartesDeVoirPlus(['journee', 'podium'])).toEqual(['poids', 'seance', 'semaine', 'motivation', 'outils']);
  });
  it('monte, descend, met en haut et renvoie dans Voir plus', () => {
    expect(deplacer(['journee', 'podium', 'poids'], 'poids', -1)).toEqual(['journee', 'poids', 'podium']);
    expect(deplacer(['journee', 'podium'], 'journee', -1)).toEqual(['journee', 'podium']);
    expect(basculer(['journee'], 'semaine')).toEqual(['journee', 'semaine']);
    expect(basculer(['journee', 'semaine'], 'journee')).toEqual(['semaine']);
  });
  it('ignore ce qui est inconnu ou en double', () => {
    expect(propreHaut(['poids', 'truc', 'poids', 3])).toEqual(['poids']);
  });
});
