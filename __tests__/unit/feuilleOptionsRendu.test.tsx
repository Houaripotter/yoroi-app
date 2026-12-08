/** 8 décembre 2026 (comme INRO) : la feuille « Plus d'options », signaler puis merci, bloquer avec confirmation */
import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
const mockTheme = { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) };
jest.mock('@/components/yoroi', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/yoroi/v2/seances/ui', () => ({ Sheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) => (visible ? children : null) }));
jest.mock('@/components/yoroi/v2/seances/kitA', () => ({ CarreSticker: () => null }));
jest.mock('@/components/yoroi/v2/ui/BoutonPrincipal', () => {
  const { Pressable, Text } = require('react-native');
  return { BoutonPrincipal: ({ label, onPress }: { label: string; onPress: () => void }) => <Pressable onPress={onPress} accessibilityRole="button"><Text>{label}</Text></Pressable> };
});
jest.mock('@/lib/v2/vibrations', () => ({ notificationAsync: async () => undefined, NotificationFeedbackType: { Success: 'success' }, impactAsync: async () => undefined, ImpactFeedbackStyle: { Light: 'light' } }));
const mockToast = jest.fn();
jest.mock('@/lib/v2/actualiser/toast', () => ({ montrerToast: (...a: unknown[]) => mockToast(...a) }));
const mockSignaler = jest.fn();
const mockBloquer = jest.fn();
jest.mock('@/lib/v2/social/compte', () => ({
  signaler: (...a: unknown[]) => mockSignaler(...a),
  bloquer: (...a: unknown[]) => mockBloquer(...a),
  codeErreur: () => 'reseau',
  messageErreur: () => 'Pas de réseau. Réessaie plus tard.',
}));
const mockMasquer = jest.fn();
const mockNePlusSuivre = jest.fn();
jest.mock('@/lib/v2/social/fil', () => ({
  masquerPublication: (...a: unknown[]) => mockMasquer(...a),
  nePlusSuivre: (...a: unknown[]) => mockNePlusSuivre(...a),
}));
import { FeuilleOptions } from '@/components/yoroi/v2/fil/FeuilleOptions';
import type { CibleOptions } from '@/components/yoroi/v2/fil/FeuilleOptions';

const pub: CibleOptions = { genre: 'publication', id: 'p1', auteurId: 'u2', pseudo: 'kaho', suivi: true };

beforeEach(() => { mockSignaler.mockReset(); mockBloquer.mockReset(); mockMasquer.mockReset(); mockNePlusSuivre.mockReset(); mockToast.mockReset(); });

test('signaler : une raison, une touche, puis un merci clair', async () => {
  mockSignaler.mockResolvedValue(undefined);
  const r = render(<FeuilleOptions cible={pub} onFermer={() => {}} />);
  expect(r.getByText('Masquer cette publication')).toBeTruthy();
  expect(r.getByText('Ne plus suivre kaho')).toBeTruthy();
  fireEvent.press(r.getByText('Signaler cette publication'));
  await act(async () => { fireEvent.press(r.getByText('Contenu choquant')); });
  expect(mockSignaler).toHaveBeenCalledWith({ type: 'post', id: 'p1' }, 'contenu_choquant');
  expect(r.getByText('Merci de nous l’avoir dit')).toBeTruthy();
});

test('signalement refusé : le message le dit, on reste sur les raisons', async () => {
  mockSignaler.mockRejectedValue(new Error('reseau'));
  const r = render(<FeuilleOptions cible={pub} onFermer={() => {}} />);
  fireEvent.press(r.getByText('Signaler cette publication'));
  await act(async () => { fireEvent.press(r.getByText('Pub ou spam')); });
  expect(r.getByText('Pas de réseau. Réessaie plus tard.')).toBeTruthy();
  expect(r.queryByText('Merci de nous l’avoir dit')).toBeNull();
});

test('bloquer demande confirmation ; la carte sort APRÈS la fermeture', async () => {
  mockBloquer.mockResolvedValue(undefined);
  const fermer = jest.fn();
  const retire = jest.fn();
  const r = render(<FeuilleOptions cible={pub} onFermer={fermer} onRetire={retire} />);
  fireEvent.press(r.getByLabelText('Bloquer kaho'));
  expect(mockBloquer).not.toHaveBeenCalled();
  expect(r.getByText('Bloquer kaho ?')).toBeTruthy();
  await act(async () => { fireEvent.press(r.getByLabelText('Bloquer kaho')); });
  expect(mockBloquer).toHaveBeenCalledWith('u2');
  expect(retire).not.toHaveBeenCalled();
  fireEvent.press(r.getByText('Fermer'));
  expect(fermer).toHaveBeenCalled();
  expect(retire).toHaveBeenCalledWith('bloque', pub);
});

test('masquer : tout de suite, avec un petit mot, puis la carte sort', async () => {
  mockMasquer.mockResolvedValue(undefined);
  const retire = jest.fn();
  const r = render(<FeuilleOptions cible={pub} onFermer={() => {}} onRetire={retire} />);
  await act(async () => { fireEvent.press(r.getByText('Masquer cette publication')); });
  expect(mockMasquer).toHaveBeenCalledWith('p1');
  expect(mockToast).toHaveBeenCalled();
  expect(retire).toHaveBeenCalledWith('masque', pub);
});

test('ma publication : seulement Supprimer, avec confirmation', async () => {
  const supprimer = jest.fn().mockResolvedValue(undefined);
  const retire = jest.fn();
  const r = render(<FeuilleOptions cible={{ ...pub, aMoi: true }} onFermer={() => {}} onRetire={retire} onSupprimer={supprimer} />);
  expect(r.queryByText('Signaler cette publication')).toBeNull();
  fireEvent.press(r.getByText('Supprimer cette publication'));
  expect(supprimer).not.toHaveBeenCalled();
  await act(async () => { fireEvent.press(r.getByLabelText('Supprimer')); });
  expect(supprimer).toHaveBeenCalled();
  expect(retire).toHaveBeenCalledWith('supprime', expect.objectContaining({ id: 'p1' }));
});
