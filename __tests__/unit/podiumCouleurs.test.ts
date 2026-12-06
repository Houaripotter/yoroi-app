

import { morceauxPhrase } from '@/lib/v2/social/morceauxPhrase';

describe('podium de l’Accueil : les mots importants en couleur', () => {
  it('colore le chiffre, les séances et le prénom', () => {
    const m = morceauxPhrase('2 séances pour passer devant Karim.', ['Karim']);
    expect(m.filter((x) => x.fort).map((x) => x.texte)).toEqual(['2 séances', 'Karim']);
    expect(m.map((x) => x.texte).join('')).toBe('2 séances pour passer devant Karim.');
  });
  it('colore « devant tout le monde »', () => {
    expect(morceauxPhrase('Tu es devant tout le monde. Tiens bon jusqu’à la fin.', []).filter((x) => x.fort).map((x) => x.texte)).toEqual(['devant tout le monde']);
  });
});
