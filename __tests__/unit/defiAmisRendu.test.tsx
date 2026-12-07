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

/** 7 décembre 2026, soir : la piste dessinée avec 15 coureurs, puis 60 amis (8 sur la piste, toi 27e) */
import { act } from '@testing-library/react-native';
import { CarteCourse } from '@/components/yoroi/v2/amis/Defi';
const plein = (n: number, moi: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, pseudo: `p${i}`, avatar: 'kabuto', moi: i === moi, rang: i + 1, seances: n - i, minutes: 0, jours: 0, rounds: 0, victoires: 0, poidsPct: null, poidsKg: null, balance: false, appareil: 0 }));
const dessiner = (n: number, moi: number, maxi: number, temps: Record<string, number[]> | null = null) => {
  const entrees = plein(n, moi);
  const r = render(<CarteCourse donnees={{ periode: 'semaine', entrees, temps, debut: 0, fin: 1000, seulMoi: false }} maxi={maxi} onPeriode={() => {}} onMaxi={() => {}} vehiculesImposes={Object.fromEntries(entrees.map((e) => [e.id, 'moto' as const]))} />);
  const piste = r.UNSAFE_root.findAll((x) => typeof x.props.onLayout === 'function' && x.props.style?.height > 0)[0];
  act(() => piste.props.onLayout({ nativeEvent: { layout: { width: 340, height: 200 } } }));
  return r;
};
test('15 coureurs sur la piste', () => {
  const r = dessiner(15, 3, 15);
  expect(r.getAllByText('1er').length).toBeGreaterThan(0);
  expect(r.getAllByText('15e').length).toBeGreaterThan(0);
});
test('60 amis : 8 sur la piste, toi avec ton vrai rang après le « … »', () => {
  const r = dessiner(60, 26, 8);
  expect(r.getByText('…', { includeHiddenElements: true })).toBeTruthy();
  expect(r.getAllByText('27e').length).toBeGreaterThan(0);
  expect(r.queryByText('8e')).toBeNull();
});
test('avec les heures de chacun : dessinée sans erreur', () => {
  const temps = Object.fromEntries(plein(4, 0).map((e, i) => [e.id, Array.from({ length: e.seances }, (_, k) => 100 + k * 150 + i * 20)]));
  const r = dessiner(4, 0, 8, temps);
  expect(r.toJSON()).toBeTruthy();
});
