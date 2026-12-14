import { choixEffectif, choixValide, nettoyerNomLibre, nomSurCarte } from '@/lib/v2/partage/nomCarte';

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

describe('nom écrit à la main (14 décembre 2026)', () => {
  it('accepte le choix « libre »', () => {
    expect(choixValide('libre')).toBe('libre');
    expect(choixEffectif('libre', 'hary')).toBe('libre');
  });
  it('écrit le nom tel quel, sans @ ajouté, 24 caractères au plus', () => {
    expect(nomSurCarte('libre', 'Houari', 'hary', 'Hary le Kabuto')).toBe('Hary le Kabuto');
    expect(nomSurCarte('libre', 'Houari', 'hary', '@kabuto')).toBe('@kabuto');
    expect(nomSurCarte('libre', 'Houari', 'hary', 'a'.repeat(40))).toBe('a'.repeat(24));
  });
  it('un nom vide n’affiche rien, jamais le prénom à la place', () => {
    expect(nomSurCarte('libre', 'Houari', 'hary', '')).toBe('');
    expect(nomSurCarte('libre', 'Houari', 'hary', null)).toBe('');
  });
  it('nettoie retours à la ligne, espaces en trop et caractères invisibles', () => {
    expect(nettoyerNomLibre('  Hary \n  Kabuto  ')).toBe('Hary Kabuto');
    expect(nettoyerNomLibre('Ha​ry')).toBe('Ha ry');
    expect(nettoyerNomLibre('‮abc')).toBe('abc');
    expect(Array.from(nettoyerNomLibre('鎧'.repeat(30))).length).toBe(24);
  });
});
