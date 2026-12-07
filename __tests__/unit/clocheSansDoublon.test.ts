jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@/lib/security/logger', () => ({ __esModule: true, default: { error: jest.fn(), warn: jest.fn(), info: jest.fn() }, logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() } }));

import { estDoublon, getNotifications, saveNotification } from '@/lib/notificationHistoryService';

describe('cloche sans doublon (7 décembre 2026)', () => {
  it('même identifiant de notification : une seule entrée', () => {
    const e = [{ title: 'A', body: 'b', type: 'weighing', timestamp: 0, data: { __nativeId: 'x1' } }];
    expect(estDoublon(e, { title: 'A', body: 'b', type: 'weighing', data: { __nativeId: 'x1' } }, 10 ** 9)).toBe(true);
    expect(estDoublon(e, { title: 'A', body: 'b', type: 'weighing', data: { __nativeId: 'x2' } }, 10 ** 9)).toBe(false);
  });

  it('même phrase dans la même minute : une seule entrée', () => {
    const e = [{ title: 'A', body: 'b', type: 't', timestamp: 1000, data: {} }];
    expect(estDoublon(e, { title: 'A', body: 'b', type: 't' }, 30_000)).toBe(true);
    expect(estDoublon(e, { title: 'A', body: 'b', type: 't' }, 1000 + 3_600_000)).toBe(false);
  });

  it('reçue puis touchée en même temps : une seule entrée', async () => {
    await Promise.all([
      saveNotification('Pesée du jour', 'Monte sur la balance', 'weighing', { __nativeId: 'n1' }),
      saveNotification('Pesée du jour', 'Monte sur la balance', 'weighing', { __nativeId: 'n1' }),
      saveNotification('Pesée du jour', 'Monte sur la balance', 'weighing', { type: 'weighing' }),
    ]);
    expect((await getNotifications()).length).toBe(1);
  });
});
