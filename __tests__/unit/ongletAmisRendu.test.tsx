/** 7 décembre 2026 : l'onglet Amis s'affiche, puis Classement et Mes amis (Houari : écran en erreur sur Classement) */
import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
const mockTheme = { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) };
jest.mock('expo-router', () => ({ useFocusEffect: (f: () => void) => { const R = require('react'); R.useEffect(() => f(), []); }, useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/yoroi', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: mockTheme }) }));
jest.mock('@/lib/v2/social/photoProfil', () => ({ estClePhoto: () => false, urlPhotoProfil: async () => null }));
jest.mock('@/components/yoroi/v2/amis/ApercuMessages', () => ({ ApercuMessages: () => null }));
jest.mock('@/lib/messenger/useBadgeMessenger', () => ({ useBadgeMessenger: () => ({ nonLus: 0, demandes: 0 }) }));
jest.mock('@/lib/v2/social/fil', () => ({ FIL_CHANGED_EVENT: 'x', lireFil: async () => [] }));
jest.mock('@/lib/v2/social/amis', () => ({ lireDemandes: async () => [], repondreAmi: async () => undefined }));
jest.mock('@/lib/v2/social/useNotifsAmis', () => ({ useNotifsAmis: () => ({ nonLues: 0, demandesRecues: 0, relire: () => {} }) }));
jest.mock('@/lib/v2/nav/barreDefilement', () => ({ useDefilementBarre: () => undefined }));
jest.mock('@/lib/v2/actualiser/useTirerPourActualiser', () => ({ useTirerPourActualiser: () => ({ refreshControl: undefined }) }));
jest.mock('@/components/yoroi/v2/fil/FeuilleOptions', () => ({ FeuilleOptions: () => null }));
jest.mock('@/components/yoroi/v2/amis/FeuilleQuiAime', () => ({ FeuilleQuiAime: () => null }));
jest.mock('@/components/yoroi/v2/fil/CartePublication', () => ({ CartePublication: () => null }));
jest.mock('@/components/yoroi/v2/social/CarteHorsLigne', () => ({ CarteHorsLigne: () => null }));
jest.mock('@/components/yoroi/v2/InkTabBar', () => ({ INK_TAB_BAR_SPACE: 100 }));
const mockE = (id: string, moi: boolean, rang: number, seances: number) => ({ id, pseudo: id, avatar: 'kabuto', moi, rang, seances, minutes: 0, jours: 0, rounds: 0, victoires: 0, poidsPct: null });
jest.mock('@/components/yoroi/v2/amis/useDefi', () => ({ useDefi: () => ({ etat: { etape: 'pret', entrees: [mockE('houari', true, 1, 7), mockE('kaho', false, 2, 0)] }, recharger: async () => {} }) }));
import AmisScreen from '@/app/(tabs)/amis';
test('classement', async () => {
  const r = render(<AmisScreen />);
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  fireEvent.press(r.getByText('Classement'));
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  fireEvent.press(r.getByText('Mes amis'));
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  expect(r.toJSON()).toBeTruthy();
});

/** 8 décembre 2026 (reprise d'INRO) : ronds terminés par « Ajouter », palier et « Comment ça marche » au classement */
test('organisation INRO', async () => {
  const r = render(<AmisScreen />);
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  expect(r.getByLabelText('Ajouter des amis')).toBeTruthy();
  expect(r.getByLabelText('Mon profil et réglages')).toBeTruthy();
  fireEvent.press(r.getByText('Classement'));
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  expect(r.getByText('Palier Diamant, 7 séances')).toBeTruthy();
  expect(r.getByText('Comment ça marche')).toBeTruthy();
});

/** 8 décembre 2026 (plan des groupes, étape 1) : la bulle du Chat à côté de la cloche */
test('bulle du Chat dans l’en-tête', async () => {
  const r = render(<AmisScreen />);
  await act(async () => { await new Promise((x) => setTimeout(x, 10)); });
  expect(r.getByLabelText('Ouvrir Yoroi Chat')).toBeTruthy();
});
