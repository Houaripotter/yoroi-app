// ============================================
// YOROI MEDIC - BODY MAP (VERSION COMPLÈTE)
// ============================================
// 70 zones anatomiques pour sportifs

import React, { useState, memo, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { setStringAsync } from 'expo-clipboard';
import { impactAsync, notificationAsync, ImpactFeedbackStyle, NotificationFeedbackType } from '@/lib/v2/vibrations';
import {
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Copy,
  Pencil,
  Maximize2,
  ZoomIn,
} from 'lucide-react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import { useTheme } from '@/lib/ThemeContext';
import { useCustomPopup } from '@/components/CustomPopup';
import { SPACING, RADIUS } from '@/constants/appTheme';
import { traduire } from '@/lib/i18n/tr';
import { IconeOuSticker } from '@/components/yoroi/v2/ui/StickerIcone';

// Limites de zoom pour éviter d'aller trop loin
const ZOOM_MIN = 1;
const ZOOM_MAX = 4;

// ============================================
// TYPES
// ============================================

export interface BodyZone {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  injuries?: string[];
}

interface BodyMapProps {
  onZonePress: (zone: BodyZone, view: 'front' | 'back') => void;
  injuredZones?: { zone_id: string; zone_view: 'front' | 'back'; eva_score: number }[];
  isCreatorMode?: boolean;
}

// ============================================
// DONNÉES CALIBRÉES - VUE DE FACE (42 zones)
// ============================================

export const INITIAL_DATA: { front: BodyZone[]; back: BodyZone[] } = {
  front: [
    // === TÊTE & COU ===
    { id: 'head', label: traduire('Tête / Visage'), x: 50, y: 6, w: 15, h: 8, injuries: ['Commotion', 'Coupure arcade', 'Contusion', 'Fracture nez'] },
    { id: 'jaw', label: traduire('Mâchoire'), x: 50, y: 13, w: 14, h: 5, injuries: ['Fracture', 'Luxation ATM', 'Contusion'] },
    { id: 'neck_front', label: traduire('Cou (avant)'), x: 50, y: 18, w: 10, h: 6, injuries: ['Torticolis', 'Contracture', traduire('Coup du lapin')] },
    
    // === ÉPAULES ===
    { id: 'shoulder_l', label: traduire('Épaule G'), x: 66, y: 23, w: 14, h: 8, injuries: ['Luxation', 'Tendinite coiffe', 'Bursite', 'Fracture clavicule'] },
    { id: 'shoulder_r', label: traduire('Épaule D'), x: 35, y: 23, w: 14, h: 9, injuries: ['Luxation', 'Tendinite coiffe', 'Bursite', 'Fracture clavicule'] },
    
    // === PECTORAUX ===
    { id: 'pec_l', label: traduire('Pectoral G'), x: 57, y: 26, w: 11, h: 9, injuries: [traduire('Déchirure'), 'Contracture', 'Claquage'] },
    { id: 'pec_r', label: traduire('Pectoral D'), x: 44, y: 26, w: 11, h: 9, injuries: [traduire('Déchirure'), 'Contracture', 'Claquage'] },
    
    // === BRAS ===
    { id: 'biceps_l', label: traduire('Biceps G'), x: 66, y: 32, w: 9, h: 7, injuries: [traduire('Déchirure'), 'Tendinite', 'Contracture'] },
    { id: 'biceps_r', label: traduire('Biceps D'), x: 35, y: 31, w: 8, h: 7, injuries: [traduire('Déchirure'), 'Tendinite', 'Contracture'] },
    
    // === COUDES ===
    { id: 'elbow_l', label: traduire('Coude G'), x: 69, y: 36, w: 12, h: 5, injuries: ['Tennis elbow', 'Golf elbow', 'Bursite', 'Hygroma'] },
    { id: 'elbow_r', label: traduire('Coude D'), x: 32, y: 36, w: 11, h: 6, injuries: ['Tennis elbow', 'Golf elbow', 'Bursite', 'Hygroma'] },
    
    // === AVANT-BRAS ===
    { id: 'forearm_l', label: traduire('Avant bras G'), x: 71, y: 42, w: 11, h: 8, injuries: ['Tendinite', 'Contracture', 'Fracture'] },
    { id: 'forearm_r', label: traduire('Avant bras D'), x: 32, y: 41, w: 8, h: 10, injuries: ['Tendinite', 'Contracture', 'Fracture'] },
    
    // === POIGNETS ===
    { id: 'wrist_l', label: traduire('Poignet G'), x: 75, y: 48, w: 9, h: 4, injuries: ['Entorse', traduire('Fracture scaphoïde'), 'Tendinite', 'Kyste synovial'] },
    { id: 'wrist_r', label: traduire('Poignet D'), x: 26, y: 48, w: 10, h: 4, injuries: ['Entorse', traduire('Fracture scaphoïde'), 'Tendinite', 'Kyste synovial'] },
    
    // === MAINS ===
    { id: 'hand_l', label: traduire('Main G'), x: 77, y: 53, w: 10, h: 11, injuries: ['Entorse doigt', traduire('Fracture métacarpe'), 'Luxation', 'Contusion'] },
    { id: 'hand_r', label: traduire('Main D'), x: 23, y: 53, w: 10, h: 10, injuries: ['Entorse doigt', traduire('Fracture métacarpe'), 'Luxation', 'Contusion'] },
    { id: 'thumb_l', label: traduire('Pouce G'), x: 82, y: 51, w: 5, h: 6, injuries: ['Entorse', 'Fracture Bennett', 'Luxation'] },
    { id: 'thumb_r', label: traduire('Pouce D'), x: 20, y: 51, w: 6, h: 6, injuries: ['Entorse', 'Fracture Bennett', 'Luxation'] },
    
    // === TRONC ===
    { id: 'sternum', label: traduire('Sternum'), x: 50, y: 26, w: 5, h: 9, injuries: ['Contusion', 'Fracture', 'Point douloureux'] },
    { id: 'ribs_l', label: traduire('Côtes G'), x: 60, y: 34, w: 8, h: 8, injuries: ['Fracture', 'Fissure', 'Contusion'] },
    { id: 'ribs_r', label: traduire('Côtes D'), x: 41, y: 34, w: 8, h: 7, injuries: ['Fracture', 'Fissure', 'Contusion'] },
    { id: 'abs', label: traduire('Abdominaux'), x: 50, y: 39, w: 12, h: 18, injuries: [traduire('Déchirure'), 'Contracture', 'Hernie'] },
    { id: 'oblique_l', label: traduire('Oblique G'), x: 59, y: 41, w: 8, h: 8, injuries: [traduire('Élongation'), traduire('Déchirure'), traduire('Point de côté')] },
    { id: 'oblique_r', label: traduire('Oblique D'), x: 41, y: 41, w: 8, h: 7, injuries: [traduire('Élongation'), traduire('Déchirure'), traduire('Point de côté')] },
    
    // === BASSIN & HANCHES ===
    { id: 'pubis', label: traduire('Pubis'), x: 50, y: 50, w: 16, h: 4, injuries: ['Pubalgie', traduire('Ostéite pubienne'), 'Tendinite adducteurs'] },
    { id: 'hip_l', label: traduire('Hanche G'), x: 61, y: 48, w: 11, h: 8, injuries: ['Bursite', 'Tendinite TFL', 'Conflit FAI', 'Arthrose'] },
    { id: 'hip_r', label: traduire('Hanche D'), x: 40, y: 48, w: 9, h: 8, injuries: ['Bursite', 'Tendinite TFL', 'Conflit FAI', 'Arthrose'] },
    { id: 'groin_l', label: traduire('Aine G'), x: 58, y: 52, w: 10, h: 6, injuries: ['Pubalgie', 'Hernie inguinale', 'Adducteurs'] },
    { id: 'groin_r', label: traduire('Aine D'), x: 47, y: 52, w: 8, h: 3, injuries: ['Pubalgie', 'Hernie inguinale', 'Adducteurs'] },
    
    // === CUISSES ===
    { id: 'quad_l', label: traduire('Quadriceps G'), x: 58, y: 59, w: 14, h: 20, injuries: ['Contracture', traduire('Élongation'), traduire('Déchirure'), 'Contusion'] },
    { id: 'quad_r', label: traduire('Quadriceps D'), x: 42, y: 59, w: 14, h: 20, injuries: ['Contracture', traduire('Élongation'), traduire('Déchirure'), 'Contusion'] },
    { id: 'adductor_l', label: traduire('Adducteur G'), x: 54, y: 55, w: 8, h: 9, injuries: [traduire('Élongation'), traduire('Déchirure'), 'Pubalgie'] },
    { id: 'adductor_r', label: traduire('Adducteur D'), x: 48, y: 55, w: 5, h: 9, injuries: [traduire('Élongation'), traduire('Déchirure'), 'Pubalgie'] },
    
    // === GENOUX ===
    { id: 'knee_l', label: traduire('Genou G'), x: 57, y: 72, w: 10, h: 9, injuries: ['Entorse LCA', 'LCL', traduire('Ménisque'), 'Tendinite rotulienne', 'Syndrome rotulien'] },
    { id: 'knee_r', label: traduire('Genou D'), x: 43, y: 72, w: 10, h: 8, injuries: ['Entorse LCA', 'LCL', traduire('Ménisque'), 'Tendinite rotulienne', 'Syndrome rotulien'] },
    
    // === JAMBES ===
    { id: 'shin_l', label: traduire('Tibia G'), x: 56, y: 82, w: 12, h: 13, injuries: [traduire('Périostite'), traduire('Fracture de fatigue'), 'Contusion'] },
    { id: 'shin_r', label: traduire('Tibia D'), x: 43, y: 82, w: 11, h: 12, injuries: [traduire('Périostite'), traduire('Fracture de fatigue'), 'Contusion'] },
    
    // === CHEVILLES ===
    { id: 'ankle_l', label: traduire('Cheville G'), x: 56, y: 91, w: 10, h: 4, injuries: ['Entorse', traduire('Fracture malléole'), traduire('Tendinite péroniers')] },
    { id: 'ankle_r', label: traduire('Cheville D'), x: 44, y: 91, w: 10, h: 4, injuries: ['Entorse', traduire('Fracture malléole'), traduire('Tendinite péroniers')] },
    
    // === PIEDS ===
    { id: 'foot_l', label: traduire('Pied G'), x: 58, y: 95, w: 13, h: 5, injuries: ['Fasciite plantaire', traduire('Fracture métatarse'), 'Entorse Lisfranc'] },
    { id: 'foot_r', label: traduire('Pied D'), x: 42, y: 95, w: 11, h: 5, injuries: ['Fasciite plantaire', traduire('Fracture métatarse'), 'Entorse Lisfranc'] },
  ],
  
  // ============================================
  // DONNÉES CALIBRÉES - VUE DE DOS (29 zones)
  // ============================================
  back: [
    // === TÊTE & COU ===
    { id: 'skull', label: traduire('Crâne'), x: 50, y: 7, w: 15, h: 10, injuries: ['Commotion', 'Contusion', 'Plaie'] },
    { id: 'neck_back', label: traduire('Nuque'), x: 50, y: 15, w: 12, h: 6, injuries: ['Torticolis', 'Cervicalgie', traduire('Contracture trapèze')] },
    
    // === TRAPÈZES & ÉPAULES ===
    { id: 'trap_l', label: traduire('Trapèze G'), x: 58, y: 18, w: 10, h: 5, injuries: ['Contracture', 'Tension', 'Point trigger'] },
    { id: 'trap_r', label: traduire('Trapèze D'), x: 43, y: 18, w: 10, h: 4, injuries: ['Contracture', 'Tension', 'Point trigger'] },
    { id: 'shoulder_back_l', label: traduire('Épaule G (arr)'), x: 66, y: 22, w: 12, h: 8, injuries: [traduire('Tendinite infra épineux'), 'Bursite', 'SLAP'] },
    { id: 'shoulder_back_r', label: traduire('Épaule D (arr)'), x: 37, y: 22, w: 12, h: 8, injuries: [traduire('Tendinite infra épineux'), 'Bursite', 'SLAP'] },
    
    // === DOS HAUT ===
    { id: 'rhomboid_l', label: traduire('Rhomboïde G'), x: 57, y: 21, w: 16, h: 10, injuries: ['Contracture', traduire('Élongation'), 'Point douloureux'] },
    { id: 'rhomboid_r', label: traduire('Rhomboïde D'), x: 45, y: 21, w: 16, h: 10, injuries: ['Contracture', traduire('Élongation'), 'Point douloureux'] },
    { id: 'thoracic', label: traduire('Dorsales'), x: 50, y: 28, w: 15, h: 15, injuries: ['Dorsalgie', traduire('Blocage vertébral'), 'Contracture'] },
    { id: 'lat_l', label: traduire('Grand dorsal G'), x: 56, y: 32, w: 12, h: 15, injuries: ['Contracture', traduire('Déchirure'), traduire('Élongation')] },
    { id: 'lat_r', label: traduire('Grand dorsal D'), x: 44, y: 32, w: 11, h: 14, injuries: ['Contracture', traduire('Déchirure'), traduire('Élongation')] },
    
    // === TRICEPS ===
    { id: 'triceps_l', label: traduire('Triceps G'), x: 66, y: 30, w: 9, h: 11, injuries: ['Tendinite', traduire('Déchirure'), 'Contracture'] },
    { id: 'triceps_r', label: traduire('Triceps D'), x: 34, y: 30, w: 11, h: 12, injuries: ['Tendinite', traduire('Déchirure'), 'Contracture'] },
    
    // === COUDES (dos) ===
    { id: 'elbow_back_l', label: traduire('Coude G (arr)'), x: 69, y: 38, w: 14, h: 6, injuries: [traduire('Bursite olécrane'), 'Tendinite triceps'] },
    { id: 'elbow_back_r', label: traduire('Coude D (arr)'), x: 31, y: 37, w: 10, h: 6, injuries: [traduire('Bursite olécrane'), 'Tendinite triceps'] },
    
    // === LOMBAIRES ===
    { id: 'lumbar', label: traduire('Lombaires'), x: 50, y: 42, w: 26, h: 9, injuries: ['Lumbago', 'Hernie discale', 'Sciatique', 'Contracture'] },
    { id: 'sacrum', label: traduire('Sacrum'), x: 50, y: 48, w: 9, h: 8, injuries: ['Sacro iliaque', 'Contusion', traduire('Fracture de fatigue')] },
    
    // === FESSIERS ===
    { id: 'glute_l', label: traduire('Fessier G'), x: 56, y: 50, w: 13, h: 10, injuries: ['Contracture', 'Syndrome piriforme', 'Tendinite moyen fessier'] },
    { id: 'glute_r', label: traduire('Fessier D'), x: 42, y: 50, w: 14, h: 11, injuries: ['Contracture', 'Syndrome piriforme', 'Tendinite moyen fessier'] },
    
    // === ISCHIO-JAMBIERS ===
    { id: 'hamstring_l', label: traduire('Ischio G'), x: 57, y: 63, w: 14, h: 17, injuries: [traduire('Élongation'), traduire('Déchirure'), 'Claquage', 'Tendinite'] },
    { id: 'hamstring_r', label: traduire('Ischio D'), x: 44, y: 63, w: 14, h: 16, injuries: [traduire('Élongation'), traduire('Déchirure'), 'Claquage', 'Tendinite'] },
    
    // === CREUX POPLITÉ ===
    { id: 'popliteal_l', label: traduire('Creux poplité G'), x: 57, y: 71, w: 13, h: 6, injuries: ['Kyste Baker', 'Tendinite', traduire('Lésion LCP')] },
    { id: 'popliteal_r', label: traduire('Creux poplité D'), x: 43, y: 71, w: 14, h: 5, injuries: ['Kyste Baker', 'Tendinite', traduire('Lésion LCP')] },
    
    // === MOLLETS ===
    { id: 'calf_l', label: 'Mollet G', x: 58, y: 78, w: 14, h: 12, injuries: ['Contracture', 'Claquage', traduire('Déchirure'), traduire('Crampe')] },
    { id: 'calf_r', label: 'Mollet D', x: 43, y: 78, w: 14, h: 12, injuries: ['Contracture', 'Claquage', traduire('Déchirure'), traduire('Crampe')] },
    
    // === TENDON D'ACHILLE ===
    { id: 'achilles_l', label: traduire('Achille G'), x: 58, y: 94, w: 11, h: 3, injuries: ['Tendinite', 'Rupture', 'Tendinopathie'] },
    { id: 'achilles_r', label: traduire('Achille D'), x: 43, y: 94, w: 12, h: 3, injuries: ['Tendinite', 'Rupture', 'Tendinopathie'] },
    
    // === TALONS ===
    { id: 'heel_l', label: traduire('Talon G'), x: 58, y: 96, w: 11, h: 3, injuries: [traduire('Épine calcanéenne'), 'Contusion', traduire('Fracture de fatigue')] },
    { id: 'heel_r', label: traduire('Talon D'), x: 43, y: 96, w: 10, h: 3, injuries: [traduire('Épine calcanéenne'), 'Contusion', traduire('Fracture de fatigue')] },
  ],
};

const FORCED_ASPECT_RATIO = 0.45;

// ============================================
// COMPOSANT PRINCIPAL
// ============================================

export const BodyMap: React.FC<BodyMapProps> = memo(({ onZonePress, injuredZones = [], isCreatorMode = false }) => {
  const { colors, isDark } = useTheme();
  const { showPopup, PopupComponent } = useCustomPopup();
  const [view, setView] = useState<'front' | 'back'>('front');
  const [zones, setZones] = useState(INITIAL_DATA);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [debug, setDebug] = useState(false); // Mode chirurgien désactivé

  // ── ZOOM & PAN avec gestures (pinch + pan)
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const updateZoomedState = useCallback((zoomed: boolean) => {
    setIsZoomed(zoomed);
  }, []);

  const resetZoom = useCallback(() => {
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    scale.value = withTiming(1, { duration: 250 });
    savedScale.value = 1;
    translateX.value = withTiming(0, { duration: 250 });
    translateY.value = withTiming(0, { duration: 250 });
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
    setIsZoomed(false);
  }, [scale, savedScale, translateX, translateY, savedTranslateX, savedTranslateY]);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, savedScale.value * e.scale));
      scale.value = next;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1.05) {
        // Snap back si quasi-1
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(updateZoomedState)(false);
      } else {
        runOnJS(updateZoomedState)(true);
      }
    });

  const panGesture = Gesture.Pan()
    .minPointers(1)
    .maxPointers(1)
    .onUpdate((e) => {
      // Pan uniquement quand zoomé
      if (savedScale.value > 1.05) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const activeZones = zones[view];
  const selectedZone = activeZones.find((z) => z.id === selectedId);
  const isUpperBody = selectedZone ? selectedZone.y < 50 : true;

  const imageSource = view === 'front'
    ? require('@/assets/body-images/body_front.webp')
    : require('@/assets/body-images/body_back.webp');

  // Fonctions d'édition
  const updateZone = (updates: Partial<BodyZone>) => {
    if (!selectedId) return;
    setZones((prev) => ({
      ...prev,
      [view]: prev[view].map((z) => z.id === selectedId ? { ...z, ...updates } : z),
    }));
  };

  const move = (dx: number, dy: number) => {
    if (!selectedZone) return;
    impactAsync(ImpactFeedbackStyle.Light);
    updateZone({ x: selectedZone.x + dx, y: selectedZone.y + dy });
  };

  const resize = (dw: number, dh: number) => {
    if (!selectedZone) return;
    impactAsync(ImpactFeedbackStyle.Light);
    updateZone({ w: Math.max(3, selectedZone.w + dw), h: Math.max(3, selectedZone.h + dh) });
  };

  const handleZonePress = (zone: BodyZone) => {
    impactAsync(ImpactFeedbackStyle.Medium);
    if (debug) {
      setSelectedId(zone.id);
    } else {
      // Appeler directement onZonePress pour gérer la détection des chevauchements
      onZonePress(zone, view);
    }
  };

  const toggleView = (newView: 'front' | 'back') => {
    if (view !== newView) {
      impactAsync(ImpactFeedbackStyle.Light);
      setSelectedId(null);
      setView(newView);
    }
  };

  const getZoneColor = (zoneId: string): string => {
    const injury = injuredZones.find((inj) => inj.zone_id === zoneId && inj.zone_view === view);
    if (!injury) return 'transparent';
    if (injury.eva_score >= 7) return 'rgba(244, 67, 54, 0.6)';
    if (injury.eva_score >= 4) return 'rgba(255, 152, 0, 0.6)';
    return 'rgba(139, 195, 74, 0.6)';
  };

  // === FONCTIONS COPIER ===
  const copyAllZones = async () => {
    const code = `// === VUE ${view.toUpperCase()} ===\n` +
      activeZones.map((z) =>
        `{ id: '${z.id}', label: '${z.label}', x: ${z.x}, y: ${z.y}, w: ${z.w}, h: ${z.h} },`
      ).join('\n');

    await setStringAsync(code);
    notificationAsync(NotificationFeedbackType.Success);
    showPopup(traduire('Copié'), traduire("{0} zones copiées.", activeZones.length), [{ text: 'OK', style: 'primary' }]);
  };

  const copySelectedZone = async () => {
    if (!selectedZone) return;
    const code = `{ id: '${selectedZone.id}', label: '${selectedZone.label}', x: ${selectedZone.x}, y: ${selectedZone.y}, w: ${selectedZone.w}, h: ${selectedZone.h} }`;
    await setStringAsync(code);
    notificationAsync(NotificationFeedbackType.Success);
    showPopup(traduire('Copié'), traduire("Zone « {0} » copiée.", selectedZone.label), [{ text: 'OK', style: 'primary' }]);
  };

  return (
    <View style={styles.container}>
      {/* HEADER - Seulement en mode créateur */}
      {isCreatorMode && (
        <View style={[styles.header, { backgroundColor: colors.backgroundCard }]}>
          <View>
            <Text style={[styles.title, { color: isDark ? colors.accent : '#000000', fontWeight: '700' }]}>
              {debug ? 'Mode Chirurgien' : traduire('Sélecteur')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {view === 'front' ? activeZones.length : activeZones.length} zones
            </Text>
          </View>
          <TouchableOpacity onPress={() => setDebug(!debug)} style={styles.iconBtn}>
            {debug ? <EyeOff size={20} color={colors.textPrimary} /> : <Eye size={20} color={colors.textPrimary} />}
          </TouchableOpacity>
        </View>
      )}

      {/* FACE/DOS + Légende - Pour tous les utilisateurs */}
      <View style={[styles.viewSwitcher, { backgroundColor: colors.backgroundCard, marginBottom: SPACING.md }]}>
        <TouchableOpacity
          onPress={() => toggleView('front')}
          style={[styles.btn, view === 'front' ? { backgroundColor: colors.accent } : { backgroundColor: colors.backgroundCard }]}
        >
          <Text style={[styles.btnText, { color: view === 'front' ? '#FFF' : colors.textPrimary }]}>
            FACE{isCreatorMode ? ` (${INITIAL_DATA.front.length})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => toggleView('back')}
          style={[styles.btn, view === 'back' ? { backgroundColor: colors.accent } : { backgroundColor: colors.backgroundCard }]}
        >
          <Text style={[styles.btnText, { color: view === 'back' ? '#FFF' : colors.textPrimary }]}>
            DOS{isCreatorMode ? ` (${INITIAL_DATA.back.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Légende des couleurs */}
      <View style={[styles.legend, { backgroundColor: colors.backgroundCard, marginBottom: SPACING.md }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: 'rgba(139, 195, 74, 0.8)' }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>{traduire("Léger")}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: 'rgba(255, 152, 0, 0.8)' }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>{traduire("Modéré")}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: 'rgba(244, 67, 54, 0.8)' }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>{traduire("Sévère")}</Text>
        </View>
      </View>

      {/* PANNEAU EN HAUT (zones du haut) */}
      {debug && selectedZone && isUpperBody && (
        <View style={[styles.controlPanel, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.controlHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <IconeOuSticker sticker="crayon" taille={13}><Pencil size={13} color="#4ADE80" /></IconeOuSticker>
              <Text style={styles.controlTitle}>{selectedZone.label.toUpperCase()}</Text>
            </View>
            <TouchableOpacity onPress={copySelectedZone} style={styles.copyBtn}>
              <IconeOuSticker sticker="dupliquer" taille={14}><Copy size={14} color="#4ADE80" /></IconeOuSticker>
              <Text style={styles.copyBtnText}>{traduire("Copier")}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.controlRow}>
            <View style={styles.padGroup}>
              <Text style={[styles.padLabel, { color: colors.textSecondary }]}>{traduire("Position")}</Text>
              <View style={styles.dpad}>
                <TouchableOpacity onPress={() => move(0, -1)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                  <ArrowUp size={14} color="white" />
                </TouchableOpacity>
                <View style={styles.dpadMid}>
                  <TouchableOpacity onPress={() => move(-1, 0)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                    <ArrowLeft size={14} color="white" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => move(1, 0)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                    <ArrowRight size={14} color="white" />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={() => move(0, 1)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                  <ArrowDown size={14} color="white" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.padGroup}>
              <Text style={[styles.padLabel, { color: colors.textSecondary }]}>Taille</Text>
              <View style={styles.sizeControls}>
                <View style={styles.sizeRow}>
                  <Text style={[styles.sizeLabel, { color: colors.textSecondary }]}>L</Text>
                  <TouchableOpacity onPress={() => resize(-1, 0)} style={styles.sbtn}><Minus size={12} color="white" /></TouchableOpacity>
                  <TouchableOpacity onPress={() => resize(1, 0)} style={styles.sbtn}><Plus size={12} color="white" /></TouchableOpacity>
                </View>
                <View style={styles.sizeRow}>
                  <Text style={[styles.sizeLabel, { color: colors.textSecondary }]}>H</Text>
                  <TouchableOpacity onPress={() => resize(0, -1)} style={styles.sbtn}><Minus size={12} color="white" /></TouchableOpacity>
                  <TouchableOpacity onPress={() => resize(0, 1)} style={styles.sbtn}><Plus size={12} color="white" /></TouchableOpacity>
                </View>
              </View>
            </View>
            <View style={styles.valuesGroup}>
              <Text style={styles.valueText}>x:{selectedZone.x} y:{selectedZone.y}</Text>
              <Text style={styles.valueText}>w:{selectedZone.w} h:{selectedZone.h}</Text>
            </View>
          </View>
        </View>
      )}

      {/* ZONE IMAGE : wrappé dans GestureDetector pour pinch + pan zoom */}
      <View style={styles.mainArea}>
        <GestureDetector gesture={composedGesture}>
          <View style={[styles.imageFrame, { aspectRatio: FORCED_ASPECT_RATIO, overflow: 'hidden' }]}>
            <Animated.View style={[{ width: '100%', height: '100%', position: 'relative' }, animatedStyle]}>
              <Image source={imageSource} style={styles.image} resizeMode="stretch" />

              {activeZones.map((zone) => {
            const isSelected = zone.id === selectedId;
            const zoneColor = getZoneColor(zone.id);
            const hasInjury = zoneColor !== 'transparent';

            // Réduit la zone tactile à 60% de sa taille originale → plus de précision.
            // L'utilisateur peut zoomer (pinch) pour cliquer précisément.
            // En mode debug (chirurgien), garder taille originale pour édition.
            const ZONE_SHRINK = debug ? 1 : 0.6;
            const w = zone.w * ZONE_SHRINK;
            const h = zone.h * ZONE_SHRINK;

            return (
              <TouchableOpacity
                key={zone.id}
                onPress={() => handleZonePress(zone)}
                activeOpacity={0.8}
                style={[
                  styles.zone,
                  {
                    left: `${zone.x - w / 2}%`,
                    top: `${zone.y - h / 2}%`,
                    width: `${w}%`,
                    height: `${h}%`,
                    backgroundColor: isSelected
                      ? 'rgba(0, 255, 0, 0.4)'
                      : debug
                      ? 'rgba(255, 0, 0, 0.15)'
                      : hasInjury
                      ? zoneColor
                      : 'transparent',
                    borderColor: isSelected ? '#00FF00' : debug ? 'rgba(255,0,0,0.5)' : hasInjury ? '#FFF' : 'transparent',
                    borderWidth: isSelected ? 2 : debug ? 1 : hasInjury ? 2 : 0,
                    zIndex: isSelected ? 100 : 10,
                  },
                ]}
              >
                {/* Cercle au centre pour les zones blessées */}
                {hasInjury && !debug && (
                  <View style={styles.injuryMarker}>
                    <View style={[styles.injuryCircle, { backgroundColor: zoneColor, borderColor: '#FFF' }]} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
            </Animated.View>

            {/* HINT pinch-to-zoom (visible uniquement quand non zoomé) */}
            {!isZoomed && !debug && (
              <View style={{
                position: 'absolute', top: 8, right: 8,
                backgroundColor: 'rgba(0,0,0,0.55)',
                paddingHorizontal: 10, paddingVertical: 5,
                borderRadius: 999,
                flexDirection: 'row', alignItems: 'center', gap: 5,
              }} pointerEvents="none">
                <ZoomIn size={12} color="#FFFFFF" strokeWidth={2.5} />
                <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>{traduire("Pince pour zoomer")}</Text>
              </View>
            )}

            {/* BOUTON RESET ZOOM (visible quand zoomé) */}
            {isZoomed && (
              <TouchableOpacity
                onPress={resetZoom}
                style={{
                  position: 'absolute', top: 8, right: 8,
                  backgroundColor: 'rgba(0,0,0,0.7)',
                  width: 36, height: 36, borderRadius: 18,
                  alignItems: 'center', justifyContent: 'center',
                  zIndex: 200,
                }}
                accessibilityLabel={traduire("Réinitialiser le zoom")}
              >
                <Maximize2 size={16} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            )}
          </View>
        </GestureDetector>
      </View>

      {/* PANNEAU EN BAS (zones du bas) */}
      {debug && selectedZone && !isUpperBody && (
        <View style={[styles.controlPanel, { backgroundColor: colors.backgroundCard }]}>
          <View style={styles.controlHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <IconeOuSticker sticker="crayon" taille={13}><Pencil size={13} color="#4ADE80" /></IconeOuSticker>
              <Text style={styles.controlTitle}>{selectedZone.label.toUpperCase()}</Text>
            </View>
            <TouchableOpacity onPress={copySelectedZone} style={styles.copyBtn}>
              <IconeOuSticker sticker="dupliquer" taille={14}><Copy size={14} color="#4ADE80" /></IconeOuSticker>
              <Text style={styles.copyBtnText}>{traduire("Copier")}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.controlRow}>
            <View style={styles.padGroup}>
              <Text style={[styles.padLabel, { color: colors.textSecondary }]}>{traduire("Position")}</Text>
              <View style={styles.dpad}>
                <TouchableOpacity onPress={() => move(0, -1)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                  <ArrowUp size={14} color="white" />
                </TouchableOpacity>
                <View style={styles.dpadMid}>
                  <TouchableOpacity onPress={() => move(-1, 0)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                    <ArrowLeft size={14} color="white" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => move(1, 0)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                    <ArrowRight size={14} color="white" />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={() => move(0, 1)} style={[styles.dbtn, { backgroundColor: colors.accent }]}>
                  <ArrowDown size={14} color="white" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.padGroup}>
              <Text style={[styles.padLabel, { color: colors.textSecondary }]}>Taille</Text>
              <View style={styles.sizeControls}>
                <View style={styles.sizeRow}>
                  <Text style={[styles.sizeLabel, { color: colors.textSecondary }]}>L</Text>
                  <TouchableOpacity onPress={() => resize(-1, 0)} style={styles.sbtn}><Minus size={12} color="white" /></TouchableOpacity>
                  <TouchableOpacity onPress={() => resize(1, 0)} style={styles.sbtn}><Plus size={12} color="white" /></TouchableOpacity>
                </View>
                <View style={styles.sizeRow}>
                  <Text style={[styles.sizeLabel, { color: colors.textSecondary }]}>H</Text>
                  <TouchableOpacity onPress={() => resize(0, -1)} style={styles.sbtn}><Minus size={12} color="white" /></TouchableOpacity>
                  <TouchableOpacity onPress={() => resize(0, 1)} style={styles.sbtn}><Plus size={12} color="white" /></TouchableOpacity>
                </View>
              </View>
            </View>
            <View style={styles.valuesGroup}>
              <Text style={styles.valueText}>x:{selectedZone.x} y:{selectedZone.y}</Text>
              <Text style={styles.valueText}>w:{selectedZone.w} h:{selectedZone.h}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Message aide + Bouton Copier Tout */}
      {debug && !selectedZone && (
        <View style={[styles.helpBox, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.helpText, { color: colors.textSecondary }]}>
            {traduire("Touche une zone pour la modifier")}</Text>
          <TouchableOpacity onPress={copyAllZones} style={styles.copyAllBtn}>
            <IconeOuSticker sticker="dupliquer" taille={18}><Copy size={18} color="white" /></IconeOuSticker>
            <Text style={styles.copyAllBtnText}>{traduire("COPIER TOUTES LES ZONES ({0})", activeZones.length)}</Text>
          </TouchableOpacity>
        </View>
      )}

      <PopupComponent />
    </View>
  );
});

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.xs,
  },
  title: { fontWeight: 'bold', fontSize: 16 },
  subtitle: { fontSize: 10 },
  iconBtn: { padding: 5 },
  mainArea: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' },
  imageFrame: { width: '92%', maxWidth: 420, position: 'relative', alignSelf: 'center' },
  image: { width: '100%', height: '100%' },
  zone: { position: 'absolute', borderRadius: 4 },
  // Marqueur de blessure
  injuryMarker: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -8 }, { translateY: -8 }],
    zIndex: 20,
  },
  injuryCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 5,
  },
  // Control Panel
  controlPanel: {
    padding: SPACING.xs,
    borderRadius: RADIUS.md,
    marginVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: '#4ADE80',
  },
  controlHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  controlTitle: { color: '#4ADE80', fontWeight: 'bold', fontSize: 12 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    gap: 4,
  },
  copyBtnText: { color: '#4ADE80', fontSize: 10, fontWeight: '600' },
  controlRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  padGroup: { alignItems: 'center' },
  padLabel: { fontSize: 8, marginBottom: 2 },
  dpad: { alignItems: 'center', gap: 1 },
  dpadMid: { flexDirection: 'row', gap: 12 },
  dbtn: { width: 24, height: 24, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  sizeControls: { gap: 2 },
  sizeRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  sizeLabel: { fontSize: 9, width: 12, fontWeight: 'bold' },
  sbtn: { backgroundColor: '#6366F1', width: 22, height: 22, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  valuesGroup: { backgroundColor: '#000', padding: 4, borderRadius: 4 },
  valueText: { color: '#00FF00', fontFamily: 'monospace', fontSize: 9 },
  helpBox: { padding: SPACING.sm, borderRadius: RADIUS.md, marginVertical: SPACING.xs, alignItems: 'center' },
  helpText: { textAlign: 'center', fontSize: 12, marginBottom: 8 },
  copyAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  copyAllBtnText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, fontWeight: '600' },
  viewSwitcher: {
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  btn: { flex: 1, paddingVertical: 12, borderRadius: RADIUS.md, alignItems: 'center' },
  btnText: { fontWeight: 'bold', fontSize: 13 },
});

export default BodyMap;
