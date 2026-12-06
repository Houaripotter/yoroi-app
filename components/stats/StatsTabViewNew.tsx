// ============================================
// STATS TAB VIEW - 4 onglets avec PagerView natif
// Design avec tabs horizontaux en haut
// ============================================

import React, { useRef, useState, useMemo, useCallback, memo } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Text, useWindowDimensions, DeviceEventEmitter } from 'react-native';
import PagerView from 'react-native-pager-view';
import { useTheme } from '@/lib/ThemeContext';
import { useI18n } from '@/lib/I18nContext';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { DashboardPage } from './pages/DashboardPage';
import { CorpsTabPage } from './pages/CorpsTabPage';
import { TrainingTabPage } from './pages/TrainingTabPage';
import { VitalitePage } from './pages/VitalitePage';
import { Scale, Flame, LayoutDashboard, Moon, Footprints, Activity, Dumbbell } from 'lucide-react-native';

// Wrappers stables pour les onglets santé et séances
const SeancesPage = React.memo((props: any) => <VitalitePage {...props} forcedTab="seances" />);
const SommeilPage = React.memo((props: any) => <VitalitePage {...props} forcedTab="sommeil" />);
const PasPage = React.memo((props: any) => <VitalitePage {...props} forcedTab="pas" />);
const SignesVitauxPage = React.memo((props: any) => <VitalitePage {...props} forcedTab="signes" />);
import { ScrollProvider } from '@/lib/ScrollContext';
import { StatsErrorBoundary } from './StatsErrorBoundary';

// Memoized page wrapper, isolation par onglet via StatsErrorBoundary : si un
// onglet crash, l'utilisateur peut retry sans relancer toute l'app.
const PageWrapper = memo(({ pageId, component: PageComponent, onNavigateToTab }: {
  pageId: string;
  component: React.FC<any>;
  onNavigateToTab: (tabId: string) => void;
  isActive: boolean;
}) => {
  return (
    <View style={pageStyles.page}>
      <StatsErrorBoundary tabName={pageId}>
        {/* @ts-ignore */}
        <PageComponent onNavigateToTab={onNavigateToTab} />
      </StatsErrorBoundary>
    </View>
  );
});

const pageStyles = StyleSheet.create({
  page: {
    flex: 1,
  },
});

// Page definitions - 7 onglets
const PAGE_DEFS = [
  { id: 'dashboard', titleKey: 'Résumé',       icon: LayoutDashboard, component: DashboardPage },
  { id: 'seances',   titleKey: 'Séances',      icon: Dumbbell,        component: SeancesPage },
  { id: 'corps',     titleKey: 'Corps',        icon: Scale,           component: CorpsTabPage },
  { id: 'training',  titleKey: 'Entraînement', icon: Flame,           component: TrainingTabPage },
  { id: 'sommeil',   titleKey: 'Sommeil',      icon: Moon,            component: SommeilPage },
  { id: 'pas',       titleKey: 'Pas',          icon: Footprints,      component: PasPage },
  { id: 'signes',    titleKey: 'Signes Vitaux', icon: Activity,       component: SignesVitauxPage },
];

interface StatsTabViewNewProps {
  initialTab?: string;
}

export const StatsTabViewNew: React.FC<StatsTabViewNewProps> = ({ initialTab }) => {
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const { colors, isDark, themeColor, screenBackground, screenText, screenTextMuted } = useTheme();
  const { t } = useI18n();

  // Memoize pages to avoid new object references on every render
  const PAGES = useMemo(() => PAGE_DEFS.map(page => ({
    ...page,
    title: page.titleKey.includes('.') ? t(page.titleKey) : page.titleKey,
  })), [t]);

  const pagerRef = useRef<PagerView>(null);
  const tabScrollRef = useRef<ScrollView>(null);
  const [currentPage, setCurrentPage] = useState(() => {
    if (initialTab) {
      const idx = PAGE_DEFS.findIndex(p => p.id === initialTab);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });

  // Lazy mounting: only render pages that have been visited
  const [visitedPages, setVisitedPages] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    if (initialTab) {
      const idx = PAGE_DEFS.findIndex(p => p.id === initialTab);
      initial.add(idx >= 0 ? idx : 0);
    } else {
      initial.add(0);
    }
    return initial;
  });

  // Calculer si tous les onglets rentrent dans l'écran
  const tabWidth = 44;
  const tabGap = 12;
  const totalTabsWidth = (PAGES.length * (tabWidth + tabGap)) + 32;
  const allTabsFit = totalTabsWidth <= SCREEN_WIDTH;

  const handlePageSelected = useCallback((e: any) => {
    const page = e.nativeEvent.position;
    setCurrentPage(page);
    // Mark page as visited (triggers lazy mount)
    setVisitedPages(prev => {
      if (prev.has(page)) return prev;
      const next = new Set(prev);
      next.add(page);
      return next;
    });

    // Notifie les pages du changement d'onglet actif
    DeviceEventEmitter.emit('YOROI_STATS_PAGE_FOCUS', { pageId: PAGE_DEFS[page]?.id });

    // Auto-scroll tabs if they don't fit
    if (totalTabsWidth > SCREEN_WIDTH) {
      const scrollOffset = page * (tabWidth + tabGap) - SCREEN_WIDTH / 2 + (tabWidth / 2) + 16;
      tabScrollRef.current?.scrollTo({
        x: Math.max(0, scrollOffset),
        animated: true,
      });
    }
  }, [totalTabsWidth]);

  const scrollToPage = useCallback((pageIndex: number) => {
    pagerRef.current?.setPage(pageIndex);
    // Mettre à jour immédiatement sans attendre onPageSelected (qui peut ne pas se déclencher)
    setCurrentPage(pageIndex);
    setVisitedPages(prev => {
      if (prev.has(pageIndex)) return prev;
      const next = new Set(prev);
      next.add(pageIndex);
      return next;
    });
    DeviceEventEmitter.emit('YOROI_STATS_PAGE_FOCUS', { pageId: PAGE_DEFS[pageIndex]?.id });
    impactAsync(ImpactFeedbackStyle.Light);
  }, []);

  const handleNavigateToTab = useCallback((tabId: string) => {
    const index = PAGE_DEFS.findIndex(p => p.id === tabId);
    if (index >= 0) {
      scrollToPage(index);
    }
  }, [scrollToPage]);

  return (
    <ScrollProvider>
      <View style={[styles.container, { backgroundColor: screenBackground }]}>
        {/* Header avec tabs circulaires */}
        <View style={[styles.header, { backgroundColor: screenBackground }]}>
          <ScrollView
            ref={tabScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            scrollEnabled={!allTabsFit}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.tabsContent,
              allTabsFit ? styles.tabsContentCentered : null
            ]}
            style={styles.tabsScroll}
          >
            {PAGES.map((page, index) => {
              const Icon = page.icon;
              const isActive = currentPage === index;
              // Theme-safe : screenText pour l'icone et le label inactifs, opacity pour la nuance
              // Thème blanc : fond clair → cercles inactifs visibles avec bordure foncée
              const isBlancTheme = themeColor === 'blanc';
              const inactiveCircleBg = isDark ? 'rgba(255,255,255,0.1)' : (isBlancTheme ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.18)');
              const inactiveCircleBorder = isDark ? (colors.companion + '40') : (isBlancTheme ? colors.border : 'rgba(255,255,255,0.3)');
              return (
                <TouchableOpacity
                  key={page.id}
                  style={styles.tabWrapper}
                  onPress={() => scrollToPage(index)}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <View style={[
                    styles.circleTab,
                    {
                      backgroundColor: isActive
                        ? (isBlancTheme ? colors.accent : (isDark ? colors.accent : '#FFFFFF'))
                        : inactiveCircleBg,
                      borderWidth: isActive ? 0 : 1,
                      borderColor: isActive ? 'transparent' : inactiveCircleBorder,
                    },
                  ]}>
                    <Icon
                      size={18}
                      color={isActive
                        ? (isBlancTheme ? colors.textOnAccent : (isDark ? colors.textOnAccent : colors.accent))
                        : screenText}
                      strokeWidth={2.5}
                      style={{ opacity: isActive ? 1 : 0.7 }}
                    />
                  </View>
                  <Text style={[
                    styles.tabLabel,
                    {
                      color: isActive
                        ? (isBlancTheme ? colors.accent : (isDark ? colors.accent : '#FFFFFF'))
                        : screenText,
                      opacity: isActive ? 1 : 0.7,
                    },
                  ]}>
                    {page.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Native PagerView - proper gesture handling with nested ScrollViews */}
        <PagerView
          ref={pagerRef}
          style={styles.pager}
          initialPage={currentPage}
          onPageSelected={handlePageSelected}
          overdrag={false}
        >
          {PAGES.map((page, index) => (
            <View key={page.id} style={styles.pagerPage}>
              {visitedPages.has(index) ? (
                <PageWrapper
                  pageId={page.id}
                  component={page.component}
                  onNavigateToTab={handleNavigateToTab}
                  isActive={currentPage === index}
                />
              ) : (
                <View style={[styles.pagerPage, { backgroundColor: colors.background }]} />
              )}
            </View>
          ))}
        </PagerView>
      </View>
    </ScrollProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 8,
  },
  tabsScroll: {
    flexGrow: 0,
  },
  tabsContent: {
    paddingHorizontal: 16,
    gap: 12,
    alignItems: 'flex-start',
  },
  tabsContentCentered: {
    paddingHorizontal: 16,
    justifyContent: 'center',
    flexGrow: 1,
  },
  tabWrapper: {
    alignItems: 'center',
    gap: 4,
    minWidth: 44,
  },
  circleTab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  pager: {
    flex: 1,
  },
  pagerPage: {
    flex: 1,
  },
});
