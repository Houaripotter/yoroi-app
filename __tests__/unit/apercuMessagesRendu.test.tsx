/**
 * 8 décembre 2026 : la partie Messages de l'onglet Amis, pareille qu'INRO (liste des conversations).
 * Sans compte Chat : l'invitation ; avec : les conversations, la plus récente en haut, les non lus en avant.
 */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

const mockTheme = { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) };
const mockPush = jest.fn();
let mockMessenger: unknown = null;
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/components/yoroi', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/messenger/ui', () => ({ Avatar: () => null }));
jest.mock('@/lib/messenger/MessengerContext', () => ({ useMessengerSiDispo: () => mockMessenger }));
jest.mock('@/components/yoroi/v2/classements/kit', () => {
  const { Text, View } = require('react-native');
  return {
    Carte: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    TeteCarte: ({ titre, texte }: { titre: string; texte?: string }) => <View><Text>{titre}</Text><Text>{texte}</Text></View>,
    tapLeger: () => undefined,
  };
});
jest.mock('@/components/yoroi/v2/ui/BoutonPrincipal', () => {
  const { Pressable, Text } = require('react-native');
  return { BoutonPrincipal: ({ label, onPress }: { label: string; onPress: () => void }) => <Pressable onPress={onPress}><Text>{label}</Text></Pressable> };
});

import { ApercuMessages } from '@/components/yoroi/v2/amis/ApercuMessages';

beforeEach(() => mockPush.mockClear());

test('sans compte Chat : l’invitation, le bouton ouvre l’écran d’entrée', () => {
  mockMessenger = { configuree: true, connecte: false, moi: null, convs: [], demandes: [] };
  const r = render(<ApercuMessages />);
  expect(r.getByText('Parle à tes amis')).toBeTruthy();
  fireEvent.press(r.getByText('Ouvrir Yoroi Chat'));
  expect(mockPush).toHaveBeenCalledWith('/messenger');
});

test('messagerie absente : l’invitation aussi', () => {
  mockMessenger = null;
  const r = render(<ApercuMessages />);
  expect(r.getByText('Parle à tes amis')).toBeTruthy();
});

test('avec compte : conversations triées, non lus, demandes, ouverture directe', () => {
  mockMessenger = {
    configuree: true, connecte: true, moi: { id: 'moi' },
    demandes: [{ id: 'd1', de: 'x', pour: 'moi', etat: 'en_attente' }, { id: 'd2', de: 'moi', pour: 'y', etat: 'en_attente' }],
    convs: [
      { id: 'a', type: 'direct', autre: { pseudo: 'Kaho' }, nonLus: 0, dernier: { cree_le: '2026-01-02T10:00:00Z' }, membres: [] },
      { id: 'b', type: 'direct', autre: { pseudo: 'Lyes' }, nonLus: 3, dernier: { cree_le: '2026-01-05T10:00:00Z' }, membres: [] },
      { id: 'c', type: 'groupe', titre: 'JJB', nonLus: 0, membres: [], moi: { archivee: true } },
    ],
  };
  const r = render(<ApercuMessages />);
  expect(r.getByText('3 nouveaux messages')).toBeTruthy();
  expect(r.getByText('Une demande d’ajout à valider')).toBeTruthy();
  expect(r.queryByText('JJB')).toBeNull();
  const noms = r.getAllByText(/^(Kaho|Lyes)$/).map((n) => n.props.children);
  expect(noms).toEqual(['Lyes', 'Kaho']);
  fireEvent.press(r.getByLabelText('Lyes. 3 nouveaux messages'));
  expect(mockPush).toHaveBeenCalledWith('/messenger/conversation/b');
});
