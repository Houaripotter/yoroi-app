/** 8 décembre 2026 : la story en plein écran s'affiche, la mienne avec « Qui a vu » et Supprimer, celle d'un autre avec Répondre */
import React from 'react';
import { render, act, fireEvent } from '@testing-library/react-native';
const mockTheme = { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) };
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/yoroi', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/lib/v2/social/photoProfil', () => ({ estClePhoto: () => false, urlPhotoProfil: async () => null }));
jest.mock('@/lib/v2/social/fil', () => ({ lienPhoto: async () => null }));
jest.mock('@/lib/v2/social/profilSocial', () => ({ ouvrirConversation: async () => null }));
const mockVue = jest.fn(async () => undefined);
jest.mock('@/lib/v2/social/stories', () => ({
  marquerStoryVue: (...a: unknown[]) => mockVue(...(a as [])),
  quiAVuStory: async () => [{ id: 'k', pseudo: 'kaho', avatar_key: 'kabuto', seen_at: '2026-12-08T10:00:00Z' }],
  supprimerStory: async () => undefined,
}));
import { LecteurStories } from '@/components/yoroi/v2/stories/LecteurStories';
import type { GroupeStories } from '@/lib/v2/social/storiesCalcul';

const groupe = (mien: boolean): GroupeStories => ({
  auteur: mien ? 'moi' : 'zoe', pseudo: mien ? 'houari' : 'zoe', avatar: 'kabuto', mien,
  stories: [{ id: 's1', author: mien ? 'moi' : 'zoe', pseudo: 'zoe', avatar_key: 'kabuto', body: 'Séance validée', photo_path: null, fond: 'yoroi', created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 3600e3).toISOString(), is_mine: mien, seen_by_me: false, views: 1 }],
});

test('story d’un autre : marquée vue, Répondre et Plus d’options', async () => {
  const onVue = jest.fn();
  const onOptions = jest.fn();
  const r = render(<LecteurStories groupes={[groupe(false)]} depart={{ groupe: 0, index: 0 }} onFermer={() => {}} onVue={onVue} onSupprimee={() => {}} onAjouter={() => {}} onOptions={onOptions} />);
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  expect(r.getByText('Séance validée')).toBeTruthy();
  expect(r.getByText('Répondre en message')).toBeTruthy();
  expect(onVue).toHaveBeenCalled();
  expect(mockVue).toHaveBeenCalledWith('s1');
  fireEvent.press(r.getByLabelText('Plus d’options'));
  expect(onOptions).toHaveBeenCalled();
  r.unmount();
});

test('ma story : Vue par, Supprimer, Ajouter', async () => {
  const r = render(<LecteurStories groupes={[groupe(true)]} depart={{ groupe: 0, index: 0 }} onFermer={() => {}} onVue={() => {}} onSupprimee={() => {}} onAjouter={() => {}} onOptions={() => {}} />);
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  expect(r.getByText('Ta story')).toBeTruthy();
  expect(r.getByText('Vue par 1 personne')).toBeTruthy();
  expect(r.getByLabelText('Supprimer cette story')).toBeTruthy();
  expect(r.getByLabelText('Ajouter une story')).toBeTruthy();
  expect(r.queryByText('Répondre en message')).toBeNull();
  r.unmount();
});
