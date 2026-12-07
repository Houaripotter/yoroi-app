/** 7 décembre 2026 : la carte du défi (duel à deux, podium à trois) se dessine */
import React from 'react';
import { render } from '@testing-library/react-native';
jest.mock('expo-router', () => ({ useFocusEffect: (f: () => void) => { const R = require('react'); R.useEffect(() => f(), []); }, useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/lib/v2/social/photoProfil', () => ({ estClePhoto: () => false, urlPhotoProfil: async () => null }));
jest.mock('@/components/yoroi', () => ({ useYoroiTheme: () => ({ theme: { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) } }) }));
jest.mock('@/components/yoroi/YoroiThemeProvider', () => ({ useYoroiTheme: () => ({ theme: { isDark: false, colors: new Proxy({}, { get: () => '#123456' }) } }) }));
import { CarteDefi } from '@/components/yoroi/v2/amis/Defi';
const e = (id: string, moi: boolean, rang: number, seances: number) => ({ id, pseudo: id, avatar: 'kabuto', moi, rang, seances, minutes: 0, jours: 0, rounds: 0, victoires: 0, poidsPct: null } as never);
test('duel', () => {
  const r = render(<CarteDefi entrees={[e('houari', true, 1, 1), e('kaho', false, 2, 0)]} onOuvrir={() => {}} />);
  expect(r.toJSON()).toBeTruthy();
});
test('trois', () => {
  const r = render(<CarteDefi entrees={[e('a', true, 1, 3), e('b', false, 2, 2), e('c', false, 3, 0)]} />);
  expect(r.toJSON()).toBeTruthy();
});
