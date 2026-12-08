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
import { CartePublication } from '@/components/yoroi/v2/fil/CartePublication';

const p = {
  id: 'p1', author: 'a', pseudo: 'kaho', avatar_key: 'koi', kind: 'seance' as const, body: 'Bonne séance',
  summary: { sport: 'musculation', minutes: 50 }, photo_path: null, created_at: new Date().toISOString(),
  likes: 2, comments: 0, liked_by_me: false, is_mine: false,
};

beforeEach(() => { mockBasculer.mockReset(); mockToast.mockReset(); });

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
