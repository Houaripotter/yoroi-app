jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import * as H from 'expo-haptics';
import { changerVibrations, impactAsync, notificationAsync, selectionAsync, ImpactFeedbackStyle, NotificationFeedbackType } from '@/lib/v2/vibrations';

describe('vibrations (6 décembre 2026)', () => {
  beforeEach(() => jest.clearAllMocks());
  it('vibre par défaut', async () => {
    await impactAsync(ImpactFeedbackStyle.Light);
    expect(H.impactAsync).toHaveBeenCalledWith('light');
  });
  it('ne vibre plus du tout une fois coupé', async () => {
    await changerVibrations(false);
    jest.clearAllMocks();
    await impactAsync(ImpactFeedbackStyle.Heavy);
    await notificationAsync(NotificationFeedbackType.Success);
    await selectionAsync();
    expect(H.impactAsync).not.toHaveBeenCalled();
    expect(H.notificationAsync).not.toHaveBeenCalled();
    expect(H.selectionAsync).not.toHaveBeenCalled();
    await changerVibrations(true);
    await selectionAsync();
    expect(H.selectionAsync).toHaveBeenCalled();
  });
});
