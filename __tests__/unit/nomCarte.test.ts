import { choixEffectif, choixValide, nomSurCarte } from '@/lib/v2/partage/nomCarte';

describe('nom sur les cartes', () => {
  it('lit seulement un des trois choix', () => {
    expect(choixValide('prenom')).toBe('prenom');
    expect(choixValide('pseudo')).toBe('pseudo');
    expect(choixValide('rien')).toBe('rien');
    expect(choixValide('autre')).toBeNull();
    expect(choixValide(null)).toBeNull();
  });
  it('sans choix enregistré : le pseudo s’il existe, sinon le prénom', () => {
    expect(choixEffectif(null, 'hary')).toBe('pseudo');
    expect(choixEffectif(null, '  ')).toBe('prenom');
    expect(choixEffectif(null, null)).toBe('prenom');
    expect(choixEffectif('rien', 'hary')).toBe('rien');
    expect(choixEffectif('prenom', 'hary')).toBe('prenom');
  });
  it('écrit @pseudo, le prénom tel quel, ou rien', () => {
    expect(nomSurCarte('pseudo', 'Houari', 'hary')).toBe('@hary');
    expect(nomSurCarte('pseudo', 'Houari', '@hary')).toBe('@hary');
    expect(nomSurCarte('prenom', ' Houari ', 'hary')).toBe('Houari');
    expect(nomSurCarte('rien', 'Houari', 'hary')).toBe('');
  });
  it('un pseudo choisi mais absent n’affiche jamais le prénom', () => {
    expect(nomSurCarte('pseudo', 'Houari', null)).toBe('');
    expect(nomSurCarte('pseudo', 'Houari', '')).toBe('');
  });
});
