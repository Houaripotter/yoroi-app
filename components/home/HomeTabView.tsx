// ============================================
// YOROI - HOME TAB VIEW (iOS Style Horizontal Navigation)
// ============================================

import React, { useRef, useState, useEffect, memo, useMemo, useCallback } from 'react';
import { View, ScrollView, StyleSheet, NativeScrollEvent, NativeSyntheticEvent, TouchableOpacity, Text, Modal, Animated, SafeAreaView, useWindowDimensions } from 'react-native';
import { useTheme } from '@/lib/ThemeContext';
import { useI18n } from '@/lib/I18nContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { GripVertical } from 'lucide-react-native';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Page1Monitoring } from './pages/Page1Monitoring';
import { logger } from '@/lib/security/logger';

const PAGE_ORDER_KEY = '@yoroi_home_page_order';

interface PageItem {
  id: string;
  title: string;
  icon: string;
  description?: string;
}

interface HomeTabViewProps {
  // Page 1 - Monitoring
  userName?: string;
  profilePhoto?: string | null;
  dailyQuote?: string | null;
  steps?: number;
  streak?: number;
  totalPoints?: number;
  level?: number;
  rankName?: string;
  rankColor?: string;
  currentWeight?: number;
  targetWeight?: number;
  startWeight?: number;
  weightHistory?: number[];
  weightTrend?: 'up' | 'down' | 'stable';
  hydration?: number;
  hydrationGoal?: number;
  sleepHours?: number;
  sleepDebt?: number;
  sleepGoal?: number;
  sleepDate?: string;
  sleepWeeklyAvg?: number;
  workloadStatus?: 'none' | 'light' | 'moderate' | 'intense';

  // Navigation
  currentPage?: number;
  pageOrder?: PageItem[];
  onPageChange?: (index: number) => void;
  onLongPressTab?: () => void;

  // Page 3 - Performance
  dailyChallenges?: {
    id: string;
    title: string;
    completed: boolean;
  }[];

  // Page 4 - Stats
  stepsGoal?: number;
  calories?: number;
  bodyFat?: number;
  muscleMass?: number;
  waterPercentage?: number;

  // Body
  heightCm?: number;

  // Callbacks
  onAddWeight?: () => void;
  onAddWater?: (ml: number) => void;
  onRefresh?: () => Promise<void>;

  // Avatar refresh
  refreshTrigger?: number;

  // Notifications
  unreadNotifCount?: number;
  onNotifCountChange?: (count: number) => void;
}

// Default page IDs - titles are loaded dynamically via i18n
const DEFAULT_PAGE_IDS = ['home'] as const;

// Composant HomeTabView optimisé avec React.memo
export const HomeTabView: React.FC<HomeTabViewProps> = memo(({
  userName,
  profilePhoto,
  dailyQuote,
  steps = 0,
  streak = 0,
  totalPoints = 0,
  level = 1,
  rankName = 'Novice',
  rankColor = '#94A3B8',
  currentWeight,
  targetWeight,
  startWeight,
  weightHistory = [],
  weightTrend,
  hydration = 0,
  hydrationGoal = 2500,
  sleepHours = 0,
  sleepDebt = 0,
  sleepGoal = 8,
  sleepDate,
  sleepWeeklyAvg = 0,
  workloadStatus = 'none',
  dailyChallenges = [],
  stepsGoal = 10000,
  calories = 0,
  bodyFat,
  muscleMass,
  waterPercentage,
  heightCm,
  onAddWeight,
  onAddWater,
  onRefresh,
  refreshTrigger = 0,
  unreadNotifCount = 0,
  onNotifCountChange,
}) => {
  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const styles = useMemo(() => createStyles(SCREEN_WIDTH, SCREEN_HEIGHT), [SCREEN_WIDTH, SCREEN_HEIGHT]);
  const { colors, isDark, screenBackground } = useTheme();
  const { t } = useI18n();
  const scrollViewRef = useRef<ScrollView>(null);
  const tabScrollRef = useRef<ScrollView>(null);
  const [currentPage, setCurrentPage] = useState(0);

  // Create default pages with translations, mémoïsé pour éviter de recréer à chaque render
  const getDefaultPages = useCallback((): PageItem[] => [
    { id: 'home', title: t('home.title'), icon: '', description: t('home.dashboard') },
  ], [t]);

  const [pageOrder, setPageOrder] = useState<PageItem[]>(() => getDefaultPages());
  const [editMode, setEditMode] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // Update page titles when language changes
  useEffect(() => {
    setPageOrder(prevOrder => {
      const defaultPages = getDefaultPages();
      return prevOrder.map(page => {
        const defaultPage = defaultPages.find(p => p.id === page.id);
        return defaultPage ? { ...page, title: defaultPage.title, description: defaultPage.description } : page;
      });
    });
  }, [getDefaultPages]);

  // Animation de tremblement en mode édition
  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;

    if (editMode) {
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -1, duration: 100, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0, duration: 100, useNativeDriver: true }),
        ])
      );
      animation.start();
    } else {
      shakeAnim.setValue(0);
    }

    return () => {
      if (animation) {
        animation.stop();
      }
    };
  }, [editMode]);

  const loadPageOrder = useCallback(async () => {
    try {
      const defaultPages = getDefaultPages();
      const saved = await AsyncStorage.getItem(PAGE_ORDER_KEY);
      if (saved) {
        const savedOrder: PageItem[] = JSON.parse(saved);
        // Filtrer pour ne garder que les pages valides
        const validIds = new Set(DEFAULT_PAGE_IDS);
        const validPages = savedOrder.filter(page => validIds.has(page.id as any));
        // Si des pages manquent ou ont ete filtrees, reset aux valeurs par defaut
        if (validPages.length !== defaultPages.length) {
          setPageOrder(defaultPages);
          await AsyncStorage.setItem(PAGE_ORDER_KEY, JSON.stringify(defaultPages));
        } else {
          // Ajouter les descriptions si elles manquent (migration) + update titles from translations
          const pagesWithDescriptions = validPages.map(page => {
            const defaultPage = defaultPages.find(p => p.id === page.id);
            return {
              ...page,
              title: defaultPage?.title || page.title,
              description: defaultPage?.description || page.description || '',
            };
          });
          setPageOrder(pagesWithDescriptions);
        }
      }
    } catch (error) {
      logger.error('Error loading page order:', error);
    }
  }, [getDefaultPages]);

  // Charger l'ordre des pages au montage
  useEffect(() => {
    loadPageOrder();
  }, [loadPageOrder]);

  const savePageOrder = useCallback(async (order: PageItem[]) => {
    try {
      await AsyncStorage.setItem(PAGE_ORDER_KEY, JSON.stringify(order));
      setPageOrder(order);
    } catch (error) {
      logger.error('Error saving page order:', error);
    }
  }, []);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const page = SCREEN_WIDTH > 0 ? Math.round(offsetX / SCREEN_WIDTH) : 0;
    if (page !== currentPage) {
      setCurrentPage(page);

      // Calculer la largeur totale des onglets
      const tabWidth = 44;
      const tabGap = 12;
      const totalTabsWidth = (pageOrder.length * (tabWidth + tabGap)) + 32;

      // Si tous les onglets rentrent dans l'écran, ne pas scroller
      if (totalTabsWidth <= SCREEN_WIDTH) {
        return;
      }

      // Sinon, auto-scroll pour centrer l'onglet actif
      const scrollOffset = page * (tabWidth + tabGap) - SCREEN_WIDTH / 2 + (tabWidth / 2) + 16;
      tabScrollRef.current?.scrollTo({
        x: Math.max(0, scrollOffset),
        animated: true,
      });
    }
  }, [SCREEN_WIDTH, currentPage, pageOrder.length]);

  const scrollToPage = useCallback((pageIndex: number) => {
    scrollViewRef.current?.scrollTo({
      x: pageIndex * SCREEN_WIDTH,
      animated: true,
    });
    impactAsync(ImpactFeedbackStyle.Light);
  }, [SCREEN_WIDTH]);

  const handleLongPressDot = useCallback(() => {
    impactAsync(ImpactFeedbackStyle.Medium);
    setEditMode(true);
  }, []);

  const handleDoneEditing = useCallback(() => {
    impactAsync(ImpactFeedbackStyle.Light);
    setEditMode(false);
    savePageOrder(pageOrder);
  }, [savePageOrder, pageOrder]);

  const renderPage = useCallback((pageId: string) => {
    switch (pageId) {
      case 'home':
        return (
          <Page1Monitoring
            userName={userName}
            profilePhoto={profilePhoto}
            dailyQuote={dailyQuote}
            steps={steps}
            calories={calories}
            streak={streak}
            totalPoints={totalPoints}
            level={level}
            rankName={rankName}
            rankColor={rankColor}
            currentWeight={currentWeight}
            targetWeight={targetWeight}
            startWeight={startWeight}
            weightHistory={weightHistory}
            weightTrend={weightTrend}
            hydration={hydration}
            hydrationGoal={hydrationGoal}
            sleepHours={sleepHours}
            sleepDebt={sleepDebt}
            sleepGoal={sleepGoal}
            sleepDate={sleepDate}
            sleepWeeklyAvg={sleepWeeklyAvg}
            workloadStatus={workloadStatus}
            onAddWeight={onAddWeight}
            refreshTrigger={refreshTrigger}
            onRefresh={onRefresh}
            onAddWater={onAddWater}
            bodyFat={bodyFat}
            muscleMass={muscleMass}
            waterPercentage={waterPercentage}
            heightCm={heightCm}
            unreadNotifCount={unreadNotifCount}
            onNotifCountChange={onNotifCountChange}
          />
        );
      default:
        return null;
    }
  }, [
    userName, profilePhoto, dailyQuote, steps, calories, streak, totalPoints,
    level, rankName, rankColor, currentWeight, targetWeight, startWeight,
    weightHistory, weightTrend, hydration, hydrationGoal, sleepHours, sleepDebt,
    sleepGoal, sleepDate, sleepWeeklyAvg, workloadStatus, onAddWeight,
    refreshTrigger, onRefresh, onAddWater, bodyFat, muscleMass, waterPercentage,
    heightCm, unreadNotifCount, onNotifCountChange,
  ]);

  // Calculer si tous les onglets rentrent dans l'écran
  const tabWidth = 44;
  const tabGap = 12;
  const totalTabsWidth = (pageOrder.length * (tabWidth + tabGap)) + 32;
  const allTabsFit = totalTabsWidth <= SCREEN_WIDTH;

  return (
    <View style={[styles.container, { backgroundColor: screenBackground }]}>
      {/* Dots indicateurs */}
      {pageOrder.length > 1 && (
        <View style={styles.dotsContainer}>
          {pageOrder.map((page, index) => (
            <TouchableOpacity
              key={page.id}
              onPress={() => scrollToPage(index)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: currentPage === index
                      ? colors.accent
                      : isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)',
                    width: currentPage === index ? 20 : 7,
                  },
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Pages horizontales */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
      >
        {pageOrder.map((page) => (
          <View key={page.id} style={styles.page}>
            {renderPage(page.id)}
          </View>
        ))}
      </ScrollView>

      {/* Modal de réorganisation */}
      <Modal
        visible={editMode}
        animationType="slide"
        transparent={true}
        onRequestClose={handleDoneEditing}
      >
        <SafeAreaView style={styles.modalOverlay}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={handleDoneEditing}
            />
            <View style={[styles.modalContent, { backgroundColor: colors.backgroundCard }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                  {t('screens.modal.organizePages')}
                </Text>
                <TouchableOpacity
                  style={[styles.doneButton, { backgroundColor: colors.accent }]}
                  onPress={handleDoneEditing}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.doneButtonText, { color: colors.textOnAccent }]}>{t('screens.modal.done')}</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalSubtitle, { color: colors.textMuted }]}>
                {t('screens.modal.dragToReorganize')}
              </Text>

              <DraggableFlatList
                data={pageOrder}
                onDragEnd={({ data }) => setPageOrder(data)}
                keyExtractor={(item) => item.id}
                renderItem={({ item, drag, isActive }: RenderItemParams<PageItem>) => (
                  <ScaleDecorator>
                    <TouchableOpacity
                      onLongPress={drag}
                      disabled={isActive}
                      style={[
                        styles.pageItem,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                          opacity: isActive ? 0.5 : 1,
                        }
                      ]}
                      activeOpacity={0.8}
                    >
                      <View style={styles.pageItemLeft}>
                        <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
                          {item.title}
                        </Text>
                      </View>
                      <GripVertical size={20} color={colors.textMuted} />
                    </TouchableOpacity>
                  </ScaleDecorator>
                )}
              />
            </View>
          </GestureHandlerRootView>
        </SafeAreaView>
      </Modal>
    </View>
  );
});

const createStyles = (SCREEN_WIDTH: number, SCREEN_HEIGHT: number) => StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'visible',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    zIndex: 50,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  scrollContent: {
    flexDirection: 'row',
  },
  page: {
    width: SCREEN_WIDTH,
    minHeight: SCREEN_HEIGHT,
    overflow: 'visible',
    zIndex: 10,
  },

  // Header avec tabs circulaires - fond limité au centre
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 52,
    paddingBottom: 0,
    alignItems: 'center',
    zIndex: 100,
    // Pas de backgroundColor ici - transparent pour laisser voir les côtés
  },
  tabsBackground: {
    // Fond limité au centre pour ne pas couper les cercles sur les côtés
    borderRadius: 20,
    paddingVertical: 4,
    alignSelf: 'center',
    // La largeur sera définie par le contenu des onglets
  },
  tabsScroll: {
    flexGrow: 0,
  },
  tabsContent: {
    paddingLeft: 16,
    paddingRight: 16,
    gap: 12,
    alignItems: 'flex-start',
  },
  tabsContentCentered: {
    paddingLeft: 16,
    paddingRight: 16,
    justifyContent: 'center',
    flexGrow: 1,
  },
  tabWrapper: {
    alignItems: 'center',
    gap: 4,
  },
  circleTab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabTitle: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  descriptionContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  pageDescription: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 20,
  },
  doneButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  pageItemLeft: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
});
