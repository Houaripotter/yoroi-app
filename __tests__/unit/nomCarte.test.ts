import AsyncStorage from '@react-native-async-storage/async-storage';

// un stockage en mémoire, le même pour l'écran Partager, la feuille Personnaliser et les cartes
const mockMemoire: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((k: string) => Promise.resolve(k in mockMemoire ? mockMemoire[k] : null)),
    setItem: jest.fn((k: string, v: string) => { mockMemoire[k] = v; return Promise.resolve(); }),
    removeItem: jest.fn((k: string) => { delete mockMemoire[k]; return Promise.resolve(); }),
    clear: jest.fn(() => { for (const k of Object.keys(mockMemoire)) delete mockMemoire[k]; return Promise.resolve(); }),
  },
}));
import {
  choixApresNomLibre,
  choixEffectif,
  choixValide,
  CLE_CHOIX_NOM_CARTE,
  CLE_NOM_LIBRE,
  etiquetteNomLibre,
  lireChoixNomCarte,
  lireNomLibre,
  nettoyerNomLibre,
  nomDeDepart,
  nomSurCarte,
  ouvreLeChamp,
  validerNomLibre,
} from '@/lib/v2/partage/nomCarte';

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

describe('nom écrit directement sur l’écran Partager (15 décembre 2026)', () => {
  it('la puce montre le nom écrit, propre, ou rien (l’écran met alors « Écrire mon nom »)', () => {
    expect(etiquetteNomLibre('  Hary  le   Kabuto ')).toBe('Hary le Kabuto');
    expect(etiquetteNomLibre('')).toBe('');
    expect(etiquetteNomLibre(null)).toBe('');
  });
  it('le champ s’ouvre avec le nom écrit, sinon le nom déjà sur les cartes', () => {
    expect(nomDeDepart('Hary', 'Houari')).toBe('Hary');
    expect(nomDeDepart('', '@houari')).toBe('@houari');
    expect(nomDeDepart(null, '')).toBe('');
  });
  it('toucher la puce choisie, ou la puce sans nom, ouvre le champ ; sinon elle choisit seulement', () => {
    expect(ouvreLeChamp('libre', 'libre', 'Hary')).toBe(true);
    expect(ouvreLeChamp('libre', 'prenom', '')).toBe(true);
    expect(ouvreLeChamp('libre', 'prenom', 'Hary')).toBe(false);
    expect(ouvreLeChamp('prenom', 'prenom', 'Hary')).toBe(false);
    expect(ouvreLeChamp('rien', 'libre', 'Hary')).toBe(false);
  });
  it('OK avec un nom choisit « libre » ; un champ vidé revient au pseudo ou au prénom', () => {
    expect(choixApresNomLibre('Hary', null)).toBe('libre');
    expect(choixApresNomLibre('   ', 'hary')).toBe('pseudo');
    expect(choixApresNomLibre('', null)).toBe('prenom');
  });
  it('un seul stockage : ce que valide l’écran Partager est relu par la feuille Personnaliser et les cartes', async () => {
    await AsyncStorage.clear();
    const r = await validerNomLibre('  Hary\n le Kabuto ', 'hary');
    expect(r).toEqual({ nom: 'Hary le Kabuto', choix: 'libre' });
    expect(await AsyncStorage.getItem(CLE_NOM_LIBRE)).toBe('Hary le Kabuto');
    expect(await AsyncStorage.getItem(CLE_CHOIX_NOM_CARTE)).toBe('libre');
    expect(await lireNomLibre()).toBe('Hary le Kabuto');
    expect(await lireChoixNomCarte()).toBe('libre');
    expect(nomSurCarte((await lireChoixNomCarte())!, 'Houari', 'hary', await lireNomLibre())).toBe('Hary le Kabuto');
    const vide = await validerNomLibre('', 'hary');
    expect(vide).toEqual({ nom: '', choix: 'pseudo' });
    expect(await lireChoixNomCarte()).toBe('pseudo');
  });
});
