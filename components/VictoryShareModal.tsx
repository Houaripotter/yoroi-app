// ============================================
// VICTORY SHARE MODAL - PRO Version
// Photo-First UX + Asset-Based Footer + Re-Share Support
// ============================================

import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useCustomPopup } from '@/components/CustomPopup';
import { launchImageLibraryAsync, launchCameraAsync, requestMediaLibraryPermissionsAsync, requestCameraPermissionsAsync, MediaTypeOptions } from 'expo-image-picker';
import { shareAsync, isAvailableAsync } from 'expo-sharing';
import ViewShot from 'react-native-view-shot';
import {
  X,
  Camera,
  Share2,
  Download,
  Trophy,
  Flame,
  Clock,
  Target,
  Award,
  Image as ImageIcon,
  Gauge,
  Dumbbell,
  Timer,
} from 'lucide-react-native';
import { useTheme } from '@/lib/ThemeContext';
import { useI18n } from '@/lib/I18nContext';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { calculatePace, formatDuration, formatDistance, formatValue, BenchmarkEntry } from '@/lib/carnetService';
import { LinearGradient } from 'expo-linear-gradient';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';
import { IconeOuSticker } from '@/components/yoroi/v2/ui/StickerIcone';

export interface VictorySessionData {
  exerciseName: string;
  category: string;
  performance: string; // e.g., "100 kg × 5"
  duration?: number; // minutes
  calories?: number;
  rpe?: number;
  date: string;
  isPR?: boolean;
  // Running specific
  distanceKm?: number;
  timeSeconds?: number; // For pace calculation
  // Force specific
  reps?: number;
  weight?: number;
  weightUnit?: 'kg' | 'lbs';
  // Advanced cardio
  incline?: number;
  speed?: number;
  pace?: string;
  watts?: number;
  level?: number;
}

interface VictoryShareModalProps {
  visible: boolean;
  onClose: () => void;
  sessionData: VictorySessionData;
  clubName?: string;
}

export default function VictoryShareModal({
  visible,
  onClose,
  sessionData,
  clubName = '',
}: VictoryShareModalProps) {
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const CARD_WIDTH = SCREEN_WIDTH - 48;
  const CARD_HEIGHT = CARD_WIDTH * 1.4;
  const styles = useMemo(() => createStyles(CARD_WIDTH, CARD_HEIGHT), [CARD_WIDTH, CARD_HEIGHT]);
  const { colors } = useTheme();
  const { locale } = useI18n();
  const { showPopup, PopupComponent } = useCustomPopup();
  const viewShotRef = useRef<ViewShot>(null);

  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // TASK 1: Default to 'dark' - Skip the "Immortalise" screen
  const [selectedTemplate, setSelectedTemplate] = useState<'dark' | 'light' | 'photo'>('dark');

  // Detect activity type
  const isRunningActivity = ['running', 'trail', 'hyrox'].includes(sessionData.category.toLowerCase());
  const isForceActivity = ['force', 'musculation', 'bodyweight'].includes(sessionData.category.toLowerCase());
  const isCardioActivity = sessionData.category.toLowerCase() === 'cardio';
  const isCombatActivity = ['jjb', 'jjb_garde', 'jjb_passage', 'jjb_soumission', 'combat', 'striking', 'lutte', 'boxe', 'mma', 'muay_thai'].includes(sessionData.category.toLowerCase());

  // TASK 4: Calculate pace correctly for running (using timeSeconds, not duration)
  const pace = isRunningActivity && sessionData.timeSeconds && sessionData.distanceKm && sessionData.distanceKm > 0
    ? calculatePace(sessionData.timeSeconds, sessionData.distanceKm)
    : null;

  // Pick photo from gallery
  const pickImage = async () => {
    const { status } = await requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showPopup(traduire('Accès aux photos'), traduire('Autorise l’accès à tes photos pour ajouter une image.'), [{ text: 'OK', style: 'primary' }]);
      return;
    }

    const result = await launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      impactAsync(ImpactFeedbackStyle.Light);
      setUserPhoto(result.assets[0].uri);
    }
  };

  // Take photo with camera
  const takePhoto = async () => {
    const { status } = await requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showPopup(traduire('Accès à la caméra'), traduire('Autorise la caméra pour prendre une photo.'), [{ text: 'OK', style: 'primary' }]);
      return;
    }

    const result = await launchCameraAsync({
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      impactAsync(ImpactFeedbackStyle.Light);
      setUserPhoto(result.assets[0].uri);
    }
  };

  // Share the card
  const shareCard = async () => {
    if (!viewShotRef.current) return;

    setIsLoading(true);
    impactAsync(ImpactFeedbackStyle.Medium);

    try {
      const uri = await viewShotRef.current.capture?.();
      if (uri && (await isAvailableAsync())) {
        await shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: traduire('Partager ma performance'),
        });
      }
    } catch (error) {
      logger.error('Error sharing:', error);
      showPopup(traduire('Oups'), traduire('La carte n’a pas pu être partagée.'), [{ text: 'OK', style: 'primary' }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Save to camera roll
  const saveToGallery = async () => {
    if (!viewShotRef.current) return;

    setIsLoading(true);
    impactAsync(ImpactFeedbackStyle.Medium);

    try {
      const uri = await viewShotRef.current.capture?.();
      if (uri) {
        if (await isAvailableAsync()) {
          await shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: traduire('Enregistrer la carte'),
          });
        }
      }
    } catch (error) {
      logger.error('Error saving:', error);
      showPopup(traduire('Oups'), traduire('La carte n’a pas pu être enregistrée.'), [{ text: 'OK', style: 'primary' }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Get category color
  const getCategoryColor = () => {
    switch (sessionData.category.toLowerCase()) {
      case 'force':
      case 'musculation':
      case 'bodyweight':
        return '#EF4444';
      case 'running':
        return '#3B82F6';
      case 'trail':
        return '#10B981';
      case 'hyrox':
        return '#F59E0B';
      case 'cardio':
        return '#06B6D4';
      case 'street_workout':
        return '#F59E0B';
      case 'jjb':
      case 'jjb_garde':
      case 'jjb_passage':
      case 'jjb_soumission':
      case 'combat':
        return '#8B5CF6';
      case 'striking':
      case 'lutte':
      case 'boxe':
        return '#EC4899';
      default:
        return colors.accent;
    }
  };

  // Get text colors based on template
  const getTextColor = () => {
    switch (selectedTemplate) {
      case 'light':
        return '#1A1A2E';
      case 'dark':
      case 'photo':
      default:
        return '#FFFFFF';
    }
  };

  const getTextShadow = () => {
    if (selectedTemplate === 'light') {
      return {};
    }
    return {
      textShadowColor: 'rgba(0,0,0,0.9)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 6,
    };
  };

  const getSecondaryTextColor = () => {
    return selectedTemplate === 'light' ? '#4A4A6A' : 'rgba(255,255,255,0.85)';
  };

  // Get template background
  const getTemplateBackground = () => {
    switch (selectedTemplate) {
      case 'light':
        return '#F8F9FA';
      case 'dark':
        return '#0D0D0D';
      case 'photo':
      default:
        return '#0D0D0D';
    }
  };

  // TASK 4: Render Running-specific layout with CORRECT data
  const renderRunningStats = () => {
    const textColor = getTextColor();
    const textShadow = getTextShadow();
    const secondaryColor = getSecondaryTextColor();

    // TASK 4: Distance = distanceKm (NOT time!)
    const distanceDisplay = sessionData.distanceKm && sessionData.distanceKm > 0
      ? formatDistance(sessionData.distanceKm)
      : null;

    // TASK 4: Time = duration in minutes OR timeSeconds converted
    const timeDisplay = sessionData.duration && sessionData.duration > 0
      ? formatDuration(sessionData.duration)
      : sessionData.timeSeconds && sessionData.timeSeconds > 0
        ? formatDuration(Math.round(sessionData.timeSeconds / 60))
        : null;

    return (
      <View style={styles.runningStatsContainer}>
        {/* Exercise Name */}
        <Text style={[styles.exerciseName, { color: textColor, marginBottom: 12 }, textShadow]}>
          {sessionData.exerciseName}
        </Text>

        {/* DISTANCE - Primary */}
        {distanceDisplay && (
          <View style={styles.runningStatBlock}>
            <Text style={[styles.runningStatLabel, { color: secondaryColor }, textShadow]}>
              {traduire("DISTANCE")}</Text>
            <Text style={[styles.runningDistanceValue, { color: textColor }, textShadow]}>
              {distanceDisplay}
            </Text>
          </View>
        )}

        {/* PACE */}
        {pace && (
          <View style={styles.runningStatBlock}>
            <Text style={[styles.runningStatLabel, { color: secondaryColor }, textShadow]}>
              {traduire("ALLURE")}</Text>
            <View style={styles.paceRow}>
              <IconeOuSticker sticker="jauge" taille={20}><Gauge size={20} color={getCategoryColor()} /></IconeOuSticker>
              <Text style={[styles.runningPaceValue, { color: textColor }, textShadow]}>
                {pace} /km
              </Text>
            </View>
          </View>
        )}

        {/* TIME */}
        {timeDisplay && (
          <View style={styles.runningStatBlock}>
            <Text style={[styles.runningStatLabel, { color: secondaryColor }, textShadow]}>
              {traduire("TEMPS")}</Text>
            <View style={styles.paceRow}>
              <IconeOuSticker sticker="chrono" taille={18}><Clock size={18} color={getCategoryColor()} /></IconeOuSticker>
              <Text style={[styles.runningTimeValue, { color: textColor }, textShadow]}>
                {timeDisplay}
              </Text>
            </View>
          </View>
        )}

        {/* Calories */}
        {!!sessionData.calories && sessionData.calories > 0 && (
          <View style={styles.runningStatRow}>
            <IconeOuSticker sticker="flamme" taille={16}><Flame size={16} color="#EF4444" /></IconeOuSticker>
            <Text style={[styles.runningCaloriesText, { color: textColor }, textShadow]}>
              {sessionData.calories} kcal
            </Text>
          </View>
        )}
      </View>
    );
  };

  // TASK 4: Render Force-specific layout
  const renderForceStats = () => {
    const textColor = getTextColor();
    const textShadow = getTextShadow();
    const secondaryColor = getSecondaryTextColor();

    return (
      <>
        {/* Exercise Name */}
        <Text style={[styles.exerciseName, { color: textColor }, textShadow]}>
          {sessionData.exerciseName}
        </Text>

        {/* Performance: Weight × Reps */}
        <View style={styles.forcePerformanceRow}>
          <IconeOuSticker sticker="musculation" taille={24}><Dumbbell size={24} color={getCategoryColor()} /></IconeOuSticker>
          <Text style={[styles.performanceValue, { color: getCategoryColor() }, textShadow]}>
            {sessionData.performance}
          </Text>
        </View>

        {/* Duration + Calories */}
        <View style={styles.statsRow}>
          {!!sessionData.duration && sessionData.duration > 0 && (
            <View style={styles.statItem}>
              <IconeOuSticker sticker="chrono" taille={14}><Clock size={14} color={textColor} /></IconeOuSticker>
              <Text style={[styles.statValue, { color: textColor }, textShadow]}>
                {formatDuration(sessionData.duration)}
              </Text>
            </View>
          )}
          {!!sessionData.calories && sessionData.calories > 0 && (
            <View style={styles.statItem}>
              <IconeOuSticker sticker="flamme" taille={14}><Flame size={14} color="#EF4444" /></IconeOuSticker>
              <Text style={[styles.statValue, { color: textColor }, textShadow]}>
                {sessionData.calories} kcal
              </Text>
            </View>
          )}
        </View>
      </>
    );
  };

  // TASK 4: Render Combat/Other layout
  const renderCombatStats = () => {
    const textColor = getTextColor();
    const textShadow = getTextShadow();
    const secondaryColor = getSecondaryTextColor();

    return (
      <>
        {/* Exercise/Session Name */}
        <Text style={[styles.exerciseName, { color: textColor }, textShadow]}>
          {sessionData.exerciseName}
        </Text>

        {/* Performance or Duration as main stat */}
        {sessionData.performance && sessionData.performance !== '--' ? (
          <Text style={[styles.performanceValue, { color: getCategoryColor() }, textShadow]}>
            {sessionData.performance}
          </Text>
        ) : sessionData.duration && sessionData.duration > 0 ? (
          <View style={styles.combatDurationRow}>
            <IconeOuSticker sticker="chrono" taille={28}><Timer size={28} color={getCategoryColor()} /></IconeOuSticker>
            <Text style={[styles.combatDurationText, { color: getCategoryColor() }, textShadow]}>
              {formatDuration(sessionData.duration)}
            </Text>
          </View>
        ) : null}

        {/* Stats Row */}
        <View style={styles.statsRow}>
          {!!sessionData.duration && sessionData.duration > 0 && sessionData.performance && sessionData.performance !== '--' && (
            <View style={styles.statItem}>
              <IconeOuSticker sticker="chrono" taille={14}><Clock size={14} color={textColor} /></IconeOuSticker>
              <Text style={[styles.statValue, { color: textColor }, textShadow]}>
                {formatDuration(sessionData.duration)}
              </Text>
            </View>
          )}
          {!!sessionData.calories && sessionData.calories > 0 && (
            <View style={styles.statItem}>
              <IconeOuSticker sticker="flamme" taille={14}><Flame size={14} color="#EF4444" /></IconeOuSticker>
              <Text style={[styles.statValue, { color: textColor }, textShadow]}>
                {sessionData.calories} kcal
              </Text>
            </View>
          )}
          {sessionData.rpe && (
            <View style={styles.statItem}>
              <IconeOuSticker sticker="objectifs" taille={14}><Target size={14} color="#F59E0B" /></IconeOuSticker>
              <Text style={[styles.statValue, { color: textColor }, textShadow]}>
                RPE {sessionData.rpe}
              </Text>
            </View>
          )}
        </View>
      </>
    );
  };

  // Render Cardio-specific layout
  const renderCardioStats = () => {
    const textColor = getTextColor();
    const textShadow = getTextShadow();
    const secondaryColor = getSecondaryTextColor();

    return (
      <View style={styles.runningStatsContainer}>
        {/* Exercise Name */}
        <Text style={[styles.exerciseName, { color: textColor, marginBottom: 12, fontSize: 22 }, textShadow]}>
          {sessionData.exerciseName}
        </Text>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 15 }}>
          {/* DISTANCE */}
          {sessionData.distanceKm !== undefined && (
            <View style={[styles.miniStatBlock, { backgroundColor: getCategoryColor() + '30', borderColor: getCategoryColor() + '50', borderWidth: 1 }]}>
              <Text style={[styles.miniStatLabel, { color: getCategoryColor() }, textShadow]}>{traduire("DISTANCE")}</Text>
              <Text style={[styles.miniStatValue, { color: textColor }, textShadow]}>{formatDistance(sessionData.distanceKm)}</Text>
            </View>
          )}

          {/* INCLINE / PENTE */}
          {sessionData.incline !== undefined && (
            <View style={[styles.miniStatBlock, { backgroundColor: '#F59E0B30', borderColor: '#F59E0B50', borderWidth: 1 }]}>
              <Text style={[styles.miniStatLabel, { color: '#F59E0B' }, textShadow]}>{traduire("PENTE")}</Text>
              <Text style={[styles.miniStatValue, { color: textColor }, textShadow]}>{sessionData.incline}%</Text>
            </View>
          )}

          {/* SPEED */}
          {sessionData.speed !== undefined && (
            <View style={[styles.miniStatBlock, { backgroundColor: '#10B98130', borderColor: '#10B98150', borderWidth: 1 }]}>
              <Text style={[styles.miniStatLabel, { color: '#10B981' }, textShadow]}>{traduire("VITESSE")}</Text>
              <Text style={[styles.miniStatValue, { color: textColor }, textShadow]}>{sessionData.speed} km/h</Text>
            </View>
          )}

          {/* WATTS */}
          {sessionData.watts !== undefined && (
            <View style={[styles.miniStatBlock, { backgroundColor: '#3B82F630', borderColor: '#3B82F650', borderWidth: 1 }]}>
              <Text style={[styles.miniStatLabel, { color: '#3B82F6' }, textShadow]}>{traduire("WATTS")}</Text>
              <Text style={[styles.miniStatValue, { color: textColor }, textShadow]}>{sessionData.watts}W</Text>
            </View>
          )}

          {/* LEVEL / RESISTANCE */}
          {sessionData.level !== undefined && (
            <View style={[styles.miniStatBlock, { backgroundColor: '#8B5CF630', borderColor: '#8B5CF650', borderWidth: 1 }]}>
              <Text style={[styles.miniStatLabel, { color: '#8B5CF6' }, textShadow]}>{traduire("NIVEAU")}</Text>
              <Text style={[styles.miniStatValue, { color: textColor }, textShadow]}>Lvl {sessionData.level}</Text>
            </View>
          )}
        </View>

        {/* PACE / ALLURE (Si disponible) */}
        {!!sessionData.pace && (
          <View style={[styles.runningStatRow, { marginTop: 4, opacity: 0.9 }]}>
            <IconeOuSticker sticker="jauge" taille={16}><Gauge size={16} color={textColor} /></IconeOuSticker>
            <Text style={[styles.statValue, { color: textColor, fontWeight: '700' }, textShadow]}>
              Allure: {sessionData.pace} /km
            </Text>
          </View>
        )}

        {/* TIME + CALORIES */}
        <View style={[styles.statsRow, { marginTop: 8 }]}>
          {!!sessionData.duration && (
            <View style={styles.statItem}>
              <IconeOuSticker sticker="chrono" taille={16}><Clock size={16} color={textColor} /></IconeOuSticker>
              <Text style={[styles.statValue, { color: textColor, fontSize: 15 }, textShadow]}>
                {formatDuration(sessionData.duration)}
              </Text>
            </View>
          )}
          {!!sessionData.calories && (
            <View style={styles.statItem}>
              <IconeOuSticker sticker="flamme" taille={16}><Flame size={16} color="#EF4444" fill="#EF4444" /></IconeOuSticker>
              <Text style={[styles.statValue, { color: textColor, fontSize: 15 }, textShadow]}>
                {sessionData.calories} kcal
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  // Choose correct renderer based on category
  const renderStats = () => {
    if (isCardioActivity) return renderCardioStats();
    if (isRunningActivity) return renderRunningStats();
    if (isForceActivity) return renderForceStats();
    return renderCombatStats();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <IconeOuSticker sticker="trophee" taille={20}><Trophy size={20} color="#F59E0B" /></IconeOuSticker>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {traduire("Victoire !")}</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* TASK 1: Share Card Preview - Always visible (removed "Immortalise" screen) */}
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
            <View style={styles.cardContainer}>
              <ViewShot
                ref={viewShotRef}
                options={{ format: 'png', quality: 1 }}
                style={styles.viewShot}
              >
                <View style={[styles.shareCard, { backgroundColor: getTemplateBackground() }]}>
                  {/* Background Photo (only for photo mode with user photo) */}
                  {selectedTemplate === 'photo' && userPhoto ? (
                    <>
                      <Image source={{ uri: userPhoto }} style={styles.cardBackground} />
                      <View style={styles.cardOverlay} />
                    </>
                  ) : null}

                  {/* Watermark Logo for Dark/Light modes (no user photo) */}
                  {(selectedTemplate === 'dark' || selectedTemplate === 'light' || (selectedTemplate === 'photo' && !userPhoto)) && (
                    <Image
                      source={require('@/assets/logo d\'app/yoroi-logo2.png')}
                      style={styles.watermarkLogo}
                      resizeMode="contain"
                    />
                  )}

                  {/* TOP BANNER - Yoroi Branding */}
                  <View style={styles.topBanner}>
                    <View style={[
                      styles.topBannerLine,
                      selectedTemplate === 'light' && { backgroundColor: 'rgba(0,0,0,0.1)' }
                    ]} />
                    <View style={styles.topBannerContent}>
                      <Image
                        source={require('@/assets/logo d\'app/yoroi-logo2.png')}
                        style={styles.topBannerLogo}
                        resizeMode="contain"
                      />
                      <Text style={[
                        styles.topBannerText,
                        selectedTemplate === 'light' && { color: '#1a1a1a' }
                      ]}>Yoroi</Text>
                    </View>
                    <View style={[
                      styles.topBannerLine,
                      selectedTemplate === 'light' && { backgroundColor: 'rgba(0,0,0,0.1)' }
                    ]} />
                  </View>

                  {/* Club Name (Below banner) */}
                  {clubName && (
                    <View style={styles.clubBanner}>
                      <Text style={[
                        styles.clubName,
                        { color: getTextColor() },
                        getTextShadow()
                      ]}>
                        {clubName.toUpperCase()}
                      </Text>
                    </View>
                  )}

                  {/* Stats Overlay (Center-Bottom) */}
                  <View style={[
                    styles.statsOverlay,
                    selectedTemplate !== 'photo' && { backgroundColor: 'transparent' }
                  ]}>
                    {/* PR Badge */}
                    {sessionData.isPR && (
                      <View style={styles.prBanner}>
                        <IconeOuSticker sticker="medaille_or" taille={16}><Award size={16} color="#F59E0B" /></IconeOuSticker>
                        <Text style={styles.prText}>{traduire("NOUVEAU RECORD")}</Text>
                      </View>
                    )}

                    {/* TASK 4: Conditional layout based on activity type */}
                    {renderStats()}

                    {/* Date */}
                    <Text style={[
                      styles.dateText,
                      { color: getSecondaryTextColor() },
                      getTextShadow()
                    ]}>
                      {new Date(sessionData.date).toLocaleDateString(locale, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      })}
                    </Text>
                  </View>

                  {/* Footer - Compact horizontal layout */}
                  <View style={styles.footerContainer}>
                    {/* Gradient - adapts to template (NO black for light mode!) */}
                    {selectedTemplate !== 'light' && (
                      <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.85)']}
                        style={styles.footerGradient}
                      />
                    )}
                    <View style={styles.proFooter}>
                      {/* Separator Line */}
                      <View style={[
                        styles.footerSeparator,
                        selectedTemplate === 'light' && { backgroundColor: 'rgba(0,0,0,0.15)' }
                      ]} />

                      {/* NEW: Horizontal Footer Layout */}
                      <View style={styles.footerRow}>
                        {/* LEFT: Logo (Large) */}
                        <View style={styles.footerLeft}>
                          <Image
                            source={require('@/assets/logo d\'app/yoroi-logo2.png')}
                            style={styles.footerLogoBig}
                            resizeMode="contain"
                          />
                        </View>

                        {/* CENTER: Yoroi + Tagline */}
                        <View style={styles.footerCenter}>
                          <Text style={[
                            styles.footerBrandName,
                            selectedTemplate === 'light' && { color: '#1a1a1a' }
                          ]}>Yoroi</Text>
                          <Text style={[
                            styles.footerTagline,
                            selectedTemplate === 'light' && { color: 'rgba(0,0,0,0.6)' }
                          ]}>{traduire("Suivi du poids & sport")}</Text>
                        </View>

                        {/* RIGHT: Store Badges */}
                        <View style={styles.footerRight}>
                          <Image
                            source={require('@/assets/images/appstore.png')}
                            style={styles.footerAppStoreIcon}
                            resizeMode="contain"
                          />
                          <Image
                            source={require('@/assets/images/android.png')}
                            style={styles.footerAndroidIcon}
                            resizeMode="contain"
                          />
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              </ViewShot>
            </View>

            {/* Template Selector */}
            <View style={styles.templateRow}>
              <Text style={[styles.templateLabel, { color: colors.textMuted }]}>Style:</Text>
              {([
                { key: 'photo', label: 'Photo' },
                { key: 'dark', label: 'Sombre' },
                { key: 'light', label: 'Clair' },
              ] as const).map(({ key, label }) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.templateBtn,
                    {
                      backgroundColor: selectedTemplate === key ? colors.accent : colors.backgroundCard,
                      borderColor: selectedTemplate === key ? colors.accent : colors.border,
                    }
                  ]}
                  onPress={() => {
                    impactAsync(ImpactFeedbackStyle.Light);
                    setSelectedTemplate(key);
                  }}
                >
                  <Text style={[
                    styles.templateBtnText,
                    { color: selectedTemplate === key ? colors.textOnAccent : colors.textPrimary }
                  ]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Photo Actions - Show picker when NO photo, show change buttons when photo exists */}
            {selectedTemplate === 'photo' && !userPhoto && (
              <View style={styles.photoPickerContainer}>
                <Text style={[styles.photoPickerTitle, { color: colors.textPrimary }]}>
                  {traduire("Ajoute ta photo")}</Text>
                <View style={styles.photoPickerButtons}>
                  <TouchableOpacity
                    style={[styles.photoPickerBtn, { backgroundColor: getCategoryColor() }]}
                    onPress={takePhoto}
                  >
                    <IconeOuSticker sticker="appareil_photo" taille={22}><Camera size={22} color="#FFFFFF" /></IconeOuSticker>
                    <Text style={styles.photoPickerBtnText}>{traduire("Prendre une photo")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.photoPickerBtn, styles.photoPickerBtnSecondary, { borderColor: getCategoryColor() }]}
                    onPress={pickImage}
                  >
                    <ImageIcon size={22} color={getCategoryColor()} />
                    <Text style={[styles.photoPickerBtnText, { color: getCategoryColor() }]}>{traduire("Galerie")}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            {selectedTemplate === 'photo' && userPhoto && (
              <View style={styles.photoActions}>
                <TouchableOpacity
                  style={[styles.photoBtn, { backgroundColor: colors.backgroundCard, borderColor: colors.border }]}
                  onPress={pickImage}
                >
                  <ImageIcon size={18} color={colors.textPrimary} />
                  <Text style={[styles.photoBtnText, { color: colors.textPrimary }]}>{traduire("Changer")}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.photoBtn, { backgroundColor: colors.backgroundCard, borderColor: colors.border }]}
                  onPress={takePhoto}
                >
                  <IconeOuSticker sticker="appareil_photo" taille={18}><Camera size={18} color={colors.textPrimary} /></IconeOuSticker>
                  <Text style={[styles.photoBtnText, { color: colors.textPrimary }]}>{traduire("Nouvelle")}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Share Actions */}
            <View style={styles.shareActions}>
              <TouchableOpacity
                style={[styles.shareBtn, { backgroundColor: getCategoryColor() }]}
                onPress={shareCard}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <IconeOuSticker sticker="partager" taille={20}><Share2 size={20} color="#FFFFFF" /></IconeOuSticker>
                    <Text style={styles.shareBtnText}>{traduire("Partager")}</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.backgroundCard, borderColor: colors.border }]}
                onPress={saveToGallery}
                disabled={isLoading}
              >
                <IconeOuSticker sticker="sauvegarde" taille={20}><Download size={20} color={colors.textPrimary} /></IconeOuSticker>
              </TouchableOpacity>
            </View>

            {/* Close Button */}
            <TouchableOpacity style={styles.skipBtn} onPress={onClose}>
              <Text style={[styles.skipText, { color: colors.textMuted }]}>{traduire("Fermer")}</Text>
            </TouchableOpacity>
        </ScrollView>
        <PopupComponent />
      </View>
    </Modal>
  );
}

// ============================================
// HELPER: Create victory data from anywhere
// ============================================
export const createVictoryData = (
  exerciseName: string,
  category: string,
  performance: string,
  options?: {
    duration?: number;
    calories?: number;
    rpe?: number;
    distanceKm?: number;
    timeSeconds?: number;
    isPR?: boolean;
    reps?: number;
    weight?: number;
    weightUnit?: 'kg' | 'lbs';
  }
): VictorySessionData => {
  return {
    exerciseName,
    category,
    performance,
    date: new Date().toISOString(),
    ...options,
  };
};

// ============================================
// TASK 2: Helper to create victory data from history entry
// ============================================
export const createVictoryFromEntry = (
  benchmarkName: string,
  category: string,
  entry: BenchmarkEntry,
  unit: string,
  isPR: boolean = false
): VictorySessionData => {
  const isRunning = ['running', 'trail', 'hyrox'].includes(category.toLowerCase());
  const isCardio = category.toLowerCase() === 'cardio';
  const isForce = category.toLowerCase() === 'force' || category.toLowerCase() === 'musculation';

  let performance = '';
  if (isForce && (unit === 'kg' || unit === 'lbs')) {
    performance = entry.reps ? `${entry.value} ${unit} × ${entry.reps} reps` : `${entry.value} ${unit}`;
  } else if ((isRunning || isCardio) && unit === 'km') {
    performance = `${entry.value} km`;
  } else {
    // formatValue handles time (seconds→"24min 50s"), reps, meters, etc.
    performance = formatValue(entry.value, unit as any);
  }

  return {
    exerciseName: benchmarkName,
    category,
    performance,
    date: entry.date,
    duration: entry.duration,
    calories: entry.calories,
    isPR,
    distanceKm: (isRunning || isCardio) ? (entry.distance || (unit === 'km' ? entry.value : undefined)) : undefined,
    // For time-unit benchmarks (e.g. 5km chrono), entry.value IS the time in seconds
    // For km-unit benchmarks, the time is in entry.duration (minutes)
    timeSeconds: (isRunning || isCardio)
      ? (unit === 'time' ? entry.value : (entry.duration ? entry.duration * 60 : undefined))
      : undefined,
    reps: entry.reps,
    weight: isForce ? entry.value : undefined,
    weightUnit: isForce ? (unit as 'kg' | 'lbs') : undefined,
    // Advanced metrics
    incline: entry.incline,
    speed: entry.speed,
    pace: entry.pace,
    watts: entry.watts,
    level: entry.level,
  };
};

const createStyles = (CARD_WIDTH: number, CARD_HEIGHT: number) => StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },

  // ============================================
  // TASK 3: Photo-First UX Styles
  // ============================================
  photoFirstContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 80,
  },
  photoFirstTitle: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  photoFirstSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 32,
  },
  photoFirstButtons: {
    width: '100%',
    gap: 16,
  },
  photoFirstBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    borderRadius: 16,
    gap: 12,
  },
  photoFirstBtnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 2,
  },
  photoFirstBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  skipPhotoBtn: {
    marginTop: 32,
    paddingVertical: 12,
  },
  skipPhotoText: {
    fontSize: 14,
  },

  // ============================================
  // Card Styles
  // ============================================
  cardContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  viewShot: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  shareCard: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  cardBackground: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  watermarkLogo: {
    position: 'absolute',
    width: 340,
    height: 340,
    top: '12%',
    left: '50%',
    marginLeft: -170,
    opacity: 0.3,
  },
  // TOP BANNER - Style Yoroi
  topBanner: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBannerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  topBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topBannerLogo: {
    width: 22,
    height: 22,
  },
  topBannerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 3,
  },
  clubBanner: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  clubName: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  statsOverlay: {
    position: 'absolute',
    bottom: 75, // Space for compact footer
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  prBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  prText: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  performanceValue: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 12,
  },
  forcePerformanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  combatDurationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  combatDurationText: {
    fontSize: 36,
    fontWeight: '800',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
    marginTop: 4,
  },

  // ============================================
  // Running-Specific Styles
  // ============================================
  runningStatsContainer: {
    alignItems: 'flex-start',
    gap: 8,
  },
  runningStatBlock: {
    marginBottom: 4,
  },
  runningStatLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  runningDistanceValue: {
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: -1,
  },
  runningPaceValue: {
    fontSize: 28,
    fontWeight: '700',
    marginLeft: 6,
  },
  runningTimeValue: {
    fontSize: 24,
    fontWeight: '600',
    marginLeft: 6,
  },
  paceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  runningStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  runningCaloriesText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // ============================================
  // COMPACT FOOTER - Horizontal Layout
  // ============================================
  footerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70, // Plus compact
  },
  footerGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  proFooter: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  footerSeparator: {
    width: '100%',
    height: 2,
    backgroundColor: '#D4AF37',
    marginBottom: 8,
    borderRadius: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLeft: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  footerLogoBig: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  footerBrandName: {
    color: '#D4AF37',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
  },
  footerTagline: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 1,
  },
  footerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
  },
  footerAppStoreIcon: {
    width: 70,
    height: 22,
  },
  footerAndroidIcon: {
    width: 70,
    height: 22,
  },

  // ============================================
  // Template & Action Styles
  // ============================================
  templateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  templateLabel: {
    fontSize: 13,
    marginRight: 8,
  },
  templateBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  templateBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  // Photo Picker (when no photo selected)
  photoPickerContainer: {
    paddingHorizontal: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  photoPickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  photoPickerButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  photoPickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  photoPickerBtnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 2,
  },
  photoPickerBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 12,
    justifyContent: 'center',
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  photoBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  shareActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  saveBtn: {
    width: 56,
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  skipText: {
    fontSize: 14,
  },
  miniStatBlock: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 60,
  },
  miniStatLabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  miniStatValue: {
    fontSize: 14,
    fontWeight: '900',
  },
});
