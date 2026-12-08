/** 8 décembre 2026 : le palier, « Comment ça marche » et l'aperçu de profil s'affichent (reprise d'INRO) */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
const mockTheme = { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) };
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/yoroi', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/lib/v2/social/photoProfil', () => ({ estClePhoto: () => false, urlPhotoProfil: async () => null }));
jest.mock('@/lib/v2/social/profilSocial', () => ({ ouvrirConversation: async () => null }));
jest.mock('@/components/yoroi/v2/fil/FeuilleOptions', () => ({ FeuilleOptions: () => null }));
import { CartePalier, CommentCaMarche } from '@/components/yoroi/v2/amis/PalierSemaine';
import { ApercuProfil } from '@/components/yoroi/v2/amis/ApercuProfil';

test('palier argent avec 3 séances', () => {
  const r = render(<CartePalier seances={3} />);
  expect(r.getByText('Palier Argent, 3 séances')).toBeTruthy();
  expect(r.getByText('Encore 2 séances pour Or')).toBeTruthy();
});

test('comment ça marche se déplie', () => {
  const r = render(<CommentCaMarche />);
  expect(r.queryByText('Diamant')).toBeNull();
  fireEvent.press(r.getByText('Comment ça marche'));
  expect(r.getByText('Diamant')).toBeTruthy();
});

test('aperçu de profil d’un ami : Lui écrire, sans poids', () => {
  const r = render(<ApercuProfil profil={{ id: 'x', pseudo: 'kaho', avatar: 'koi', seances: 2 }} onFermer={() => {}} />);
  expect(r.getByText('kaho')).toBeTruthy();
  expect(r.getByText('2 séances cette semaine')).toBeTruthy();
  expect(r.getByText('Lui écrire')).toBeTruthy();
  expect(r.queryByText(/kg/)).toBeNull();
});

test('aperçu de mon profil : pas de bouton pour m’écrire', () => {
  const r = render(<ApercuProfil profil={{ id: 'm', pseudo: 'houari', avatar: 'kabuto', moi: true }} onFermer={() => {}} />);
  expect(r.getByText('Toi')).toBeTruthy();
  expect(r.queryByText('Lui écrire')).toBeNull();
});
