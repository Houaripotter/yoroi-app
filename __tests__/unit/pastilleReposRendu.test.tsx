/** 8 décembre 2026 : la pastille de repos réduite, rendu et boutons (components/yoroi/v2/seance/PastilleRepos.tsx) */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
const mockTheme = { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) };
let mockSombre = false;
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: mockTheme, isDark: mockSombre }) }));
jest.mock('@/components/yoroi/v2/seance/fin/useMouvementReduit', () => ({ useMouvementReduit: () => true }));
jest.mock('expo-blur', () => ({ BlurView: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }) }));
jest.mock('@/lib/v2/vibrations', () => ({ impactAsync: async () => undefined, ImpactFeedbackStyle: { Light: 'light' } }));
import { PastilleRepos } from '@/components/yoroi/v2/seance/PastilleRepos';

const base = { total: 90, bottom: 46, silencieux: false, onSkip: () => {}, onAdd: () => {} };

test('repos : le temps lisible et dit au lecteur d’écran', () => {
  const r = render(<PastilleRepos {...base} left={75} />);
  expect(r.getByText('1:15')).toBeTruthy();
  expect(r.getByText('Repos')).toBeTruthy();
  expect(r.getByLabelText('Repos, 1:15')).toBeTruthy();
});

test('10 dernières secondes puis fini : le libellé change', () => {
  const r = render(<PastilleRepos {...base} left={6} />);
  expect(r.getByText('Prêt ? Ça repart')).toBeTruthy();
  expect(r.getByLabelText('Repos, 6 secondes')).toBeTruthy();
  r.rerender(<PastilleRepos {...base} left={0} />);
  expect(r.getByText('Ça repart')).toBeTruthy();
});

test('moins, plus 15 s, passer et agrandir', () => {
  const onAdd = jest.fn();
  const onSkip = jest.fn();
  const onAgrandir = jest.fn();
  mockSombre = true;
  const r = render(<PastilleRepos {...base} left={40} onAdd={onAdd} onSkip={onSkip} onAgrandir={onAgrandir} />);
  fireEvent.press(r.getByLabelText('Enlever 15 secondes de repos'));
  fireEvent.press(r.getByLabelText('Ajouter 15 secondes de repos'));
  fireEvent.press(r.getByLabelText('Passer le repos'));
  fireEvent.press(r.getByLabelText('Agrandir le repos'));
  expect(onAdd.mock.calls).toEqual([[-15], [15]]);
  expect(onSkip).toHaveBeenCalledTimes(1);
  expect(onAgrandir).toHaveBeenCalledTimes(1);
});

test('sans fenêtre à rouvrir, pas de flèche', () => {
  const r = render(<PastilleRepos {...base} left={40} />);
  expect(r.queryByLabelText('Agrandir le repos')).toBeNull();
});
