// ============================================
// YOROI - SERVICE PERSONNALISATION TABBAR
// ============================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import logger from '@/lib/security/logger';
import { aTraduire } from '@/lib/i18n/marqueur';

const TAB_ORDER_KEY = '@yoroi_tab_order';
export const TAB_ORDER_CHANGED_EVENT = 'YOROI_TAB_ORDER_CHANGED';

export interface TabItem {
  id: string;
  label: string;
  icon: string;
  order: number;
  side: 'left' | 'right';
  enabled: boolean;
}

// NOTE: les labels ici sont des clés de fallback seulement.
// L'affichage réel utilise t('tabLayout.*') depuis lib/i18n/fr.json
export const DEFAULT_TAB_ORDER: TabItem[] = [
  { id: 'index',    label: 'Accueil',   icon: 'Home',     order: 0, side: 'left',  enabled: true },
  { id: 'stats',    label: 'Stats',     icon: 'BarChart2', order: 1, side: 'left', enabled: true },
  { id: 'carnet',   label: 'Carnet',    icon: 'BookOpen', order: 2, side: 'left',  enabled: true },
  { id: 'planning', label: 'Planning',  icon: 'Calendar', order: 0, side: 'right', enabled: true },
  { id: 'more',     label: 'Outils',    icon: 'Wrench',   order: 1, side: 'right', enabled: true },
  // { id: 'profile' }, supprimé : onglet inexistant dans la navigation
  { id: 'settings', label: aTraduire('Réglages'),  icon: 'Settings', order: 2, side: 'right', enabled: true },
];

export const getTabOrder = async (): Promise<TabItem[]> => {
  try {
    const stored = await AsyncStorage.getItem(TAB_ORDER_KEY);
    if (stored) {
      const saved = JSON.parse(stored) as TabItem[];
      return mergeWithDefaults(saved);
    }
    return DEFAULT_TAB_ORDER;
  } catch (error) {
    logger.error('[TAB_ORDER] Erreur chargement:', error);
    return DEFAULT_TAB_ORDER;
  }
};

const mergeWithDefaults = (saved: TabItem[]): TabItem[] => {
  const merged: TabItem[] = [];

  // Keep saved items that still exist in defaults
  for (const def of DEFAULT_TAB_ORDER) {
    const savedItem = saved.find(s => s.id === def.id);
    if (savedItem) {
      merged.push({ ...def, order: savedItem.order, side: savedItem.side, enabled: savedItem.enabled ?? true });
    } else {
      merged.push(def);
    }
  }

  return merged;
};

export const saveTabOrder = async (tabs: TabItem[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(TAB_ORDER_KEY, JSON.stringify(tabs));
    DeviceEventEmitter.emit(TAB_ORDER_CHANGED_EVENT);
  } catch (error) {
    logger.error('[TAB_ORDER] Erreur sauvegarde:', error);
    throw error;
  }
};

export const resetTabOrder = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(TAB_ORDER_KEY);
    DeviceEventEmitter.emit(TAB_ORDER_CHANGED_EVENT);
  } catch (error) {
    logger.error('[TAB_ORDER] Erreur reset:', error);
    throw error;
  }
};

export const getEnabledTabs = (tabs: TabItem[]): TabItem[] =>
  tabs.filter(t => t.enabled).sort((a, b) => a.order - b.order);

export const getLeftTabs = (tabs: TabItem[]): TabItem[] =>
  tabs.filter(t => t.side === 'left' && t.enabled).sort((a, b) => a.order - b.order);

export const getRightTabs = (tabs: TabItem[]): TabItem[] =>
  tabs.filter(t => t.side === 'right' && t.enabled).sort((a, b) => a.order - b.order);

export default {
  getTabOrder,
  saveTabOrder,
  resetTabOrder,
  getEnabledTabs,
  getLeftTabs,
  getRightTabs,
  DEFAULT_TAB_ORDER,
  TAB_ORDER_CHANGED_EVENT,
};
