/** 8 décembre 2026 (passe premium) : double toucher pour aimer, cœur tout de suite, retour arrière si refus */
import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
const mockTheme = { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) };
jest.mock('@/components/yoroi', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/lib/v2/social/photoProfil', () => ({ estClePhoto: () => false, urlPhotoProfil: async () => null }));
const mockBasculer = jest.fn();
jest.mock('@/lib/v2/social/fil', () => ({
  basculerJaime: (...a: unknown[]) => mockBasculer(...a),
  lienPhoto: async () => null,
  masquerPublication: async () => undefined,
  supprimerPublication: async () => undefined,
}));
const mockToast = jest.fn();
jest.mock('@/lib/v2/actualiser/toast', () => ({ montrerToast: (...a: unknown[]) => mockToast(...a) }));
const mockReagir = jest.fn();
jest.mock('@/lib/v2/social/reactions', () => ({ reagir: (...a: unknown[]) => mockReagir(...a) }));
// 8 décembre 2026 : la feuille « Plus d'options » est remplacée par un témoin qui montre ce qu'elle reçoit
jest.mock('@/components/yoroi/v2/fil/FeuilleOptions', () => {
  const { Text } = require('react-native');
  return { FeuilleOptions: ({ cible }: { cible: { genre: string; aMoi?: boolean; suivi?: boolean } }) => <Text>{`options ${cible.genre} ${cible.aMoi ? 'moi' : 'autre'} ${cible.suivi ? 'suivi' : 'libre'}`}</Text> };
});
import { CartePublication } from '@/components/yoroi/v2/fil/CartePublication';

const p = {
  id: 'p1', author: 'a', pseudo: 'kaho', avatar_key: 'koi', kind: 'seance' as const, body: 'Bonne séance',
  summary: { sport: 'musculation', minutes: 50 }, photo_path: null, created_at: new Date().toISOString(),
  likes: 2, comments: 0, liked_by_me: false, is_mine: false,
};

beforeEach(() => { mockBasculer.mockReset(); mockToast.mockReset(); mockReagir.mockReset(); });

test('double toucher sur la séance : aimé tout de suite, un seul appel', async () => {
  mockBasculer.mockResolvedValue(true);
  const r = render(<CartePublication p={p} onSignaler={() => {}} onRetiree={() => {}} />);
  const zone = r.getByHintText('Touche deux fois pour aimer');
  fireEvent.press(zone);
  fireEvent.press(zone);
  expect(r.getByLabelText('Ne plus aimer')).toBeTruthy();
  expect(r.getByText('3')).toBeTruthy();
  await act(async () => { await Promise.resolve(); });
  expect(mockBasculer).toHaveBeenCalledTimes(1);
});

test('le serveur refuse : le cœur revient et un message le dit', async () => {
  mockBasculer.mockRejectedValue(new Error('reseau'));
  const r = render(<CartePublication p={p} onSignaler={() => {}} onRetiree={() => {}} />);
  fireEvent.press(r.getByLabelText('J’aime'));
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(r.getByLabelText('J’aime')).toBeTruthy();
  expect(r.getByText('2')).toBeTruthy();
  expect(mockToast).toHaveBeenCalledWith(expect.stringContaining('Ton j’aime n’est pas passé'), 'erreur');
});

test('sans réactions sur le serveur : pas de bulle, le simple j’aime', () => {
  const r = render(<CartePublication p={p} onSignaler={() => {}} onRetiree={() => {}} />);
  fireEvent(r.getByLabelText('J’aime'), 'longPress');
  expect(r.queryByLabelText('Respect')).toBeNull();
});

test('appui long : Respect choisi tout de suite, compte aussi comme j’aime', async () => {
  mockReagir.mockResolvedValue(undefined);
  const r = render(<CartePublication p={p} onSignaler={() => {}} onRetiree={() => {}} reactions={{ compte: {}, moi: null }} />);
  fireEvent(r.getByLabelText('J’aime'), 'longPress');
  fireEvent.press(r.getByLabelText('Respect'));
  expect(r.getByLabelText('Ne plus aimer')).toBeTruthy();
  expect(r.getByText('3')).toBeTruthy();
  await act(async () => { await Promise.resolve(); });
  expect(mockReagir).toHaveBeenCalledWith('p1', 'respect');
  expect(mockBasculer).not.toHaveBeenCalled();
});

test('réaction refusée : retour arrière et message', async () => {
  mockReagir.mockRejectedValue(new Error('reseau'));
  const r = render(<CartePublication p={p} onSignaler={() => {}} onRetiree={() => {}} reactions={{ compte: {}, moi: null }} />);
  fireEvent(r.getByLabelText('J’aime'), 'longPress');
  fireEvent.press(r.getByLabelText('Courage'));
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(r.getByLabelText('J’aime')).toBeTruthy();
  expect(r.getByText('2')).toBeTruthy();
  expect(mockToast).toHaveBeenCalledWith(expect.stringContaining('Ta réaction n’est pas passée'), 'erreur');
});

test('« Plus d’options » (44 px) ouvre la feuille douce, avec Ne plus suivre si je suis la personne', () => {
  const r = render(<CartePublication p={{ ...p, followed_by_me: true }} onRetiree={() => {}} />);
  expect(r.queryByText(/^options/)).toBeNull();
  fireEvent.press(r.getByLabelText('Plus d’options'));
  expect(r.getByText('options publication autre suivi')).toBeTruthy();
});

test('ma publication : la feuille sait que c’est la mienne', () => {
  const r = render(<CartePublication p={{ ...p, is_mine: true }} onRetiree={() => {}} />);
  fireEvent.press(r.getByLabelText('Plus d’options'));
  expect(r.getByText('options publication moi libre')).toBeTruthy();
});
