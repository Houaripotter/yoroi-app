import { aTraduire } from '@/lib/i18n/marqueur';
/**
 * Sport Options Constants
 *
 * Définitions des sous-options pour chaque sport
 * (Exercices, techniques, styles, etc.)
 */

export type SportOption = {
  id: string;
  label: string;
  icon?: string;
  color?: string;
  group?: string;
};

export const SPORT_OPTIONS: Record<string, SportOption[]> = {
  // ═══════════════════════════════════════════
  // COMBAT - GRAPPLING
  // ═══════════════════════════════════════════
  jjb: [
    // TYPE D'ENTRAÎNEMENT
    { id: 'jjb_tech', label: 'Technique', icon: 'school', color: '#8B5CF6', group: 'TYPE' },
    { id: 'jjb_drill', label: 'Drill', icon: 'refresh', color: '#3B82F6', group: 'TYPE' },
    { id: 'jjb_spar', label: 'Sparring', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'jjb_roll', label: 'Rolling', icon: 'refresh-circle', color: '#10B981', group: 'TYPE' },
    { id: 'jjb_comp', label: aTraduire('Compétition'), icon: 'trophy', color: '#EAB308', group: 'TYPE' },
    { id: 'jjb_flow', label: 'Flow Roll', icon: 'water', color: '#06B6D4', group: 'TYPE' },
    { id: 'jjb_pos', label: 'Positional', icon: 'target', color: '#F97316', group: 'TYPE' },
    // GARDES
    { id: 'g_closed', label: aTraduire('Garde Fermée'), icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_half', label: 'Demi Garde', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_open', label: 'Garde Ouverte', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_dlr', label: aTraduire('De La Riva'), icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_rdlr', label: 'Reverse DLR', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_spider', label: 'Spider Guard', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_lasso', label: 'Lasso Guard', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_xguard', label: 'X Guard', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_slx', label: 'Single Leg X', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_butterfly', label: 'Papillon', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_rubber', label: 'Rubber Guard', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_worm', label: 'Worm Guard', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_50', label: '50/50', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    { id: 'g_kguard', label: 'K Guard', icon: 'shield', color: '#06B6D4', group: 'GARDES' },
    // PASSAGES
    { id: 'p_knee', label: 'Knee Cut', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_tor', label: 'Torreando', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_stack', label: 'Stack Pass', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_smash', label: 'Smash Pass', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_legdrag', label: 'Leg Drag', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_bodylock', label: 'Body Lock', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_xpass', label: 'X Pass', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_overunder', label: 'Over/Under', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    { id: 'p_hq', label: 'Headquarters', icon: 'arrow-right-bold', color: '#84CC16', group: 'PASSAGES' },
    // SOUMISSIONS
    { id: 's_arm', label: 'Armbar', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_tri', label: 'Triangle', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_kim', label: 'Kimura', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_rnc', label: 'RNC', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_guil', label: 'Guillotine', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_darce', label: 'D\'arce', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_ana', label: 'Anaconda', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_omo', label: 'Omoplata', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    { id: 's_bow', label: 'Bow & Arrow', icon: 'hand-back-left', color: '#EC4899', group: 'SOUMISSIONS' },
    // LEG LOCKS
    { id: 'll_heel', label: 'Heel Hook', icon: 'shoe-formal', color: '#DC2626', group: 'LEG LOCKS' },
    { id: 'll_ankle', label: 'Ankle Lock', icon: 'shoe-formal', color: '#DC2626', group: 'LEG LOCKS' },
    { id: 'll_knee', label: 'Kneebar', icon: 'shoe-formal', color: '#DC2626', group: 'LEG LOCKS' },
    { id: 'll_toe', label: 'Toe Hold', icon: 'shoe-formal', color: '#DC2626', group: 'LEG LOCKS' },
    { id: 'll_calf', label: 'Calf Slicer', icon: 'shoe-formal', color: '#DC2626', group: 'LEG LOCKS' },
    // SWEEPS
    { id: 'sw_scis', label: 'Scissor', icon: 'swap-vertical', color: '#14B8A6', group: 'SWEEPS' },
    { id: 'sw_hip', label: 'Hip Bump', icon: 'swap-vertical', color: '#14B8A6', group: 'SWEEPS' },
    { id: 'sw_flower', label: 'Flower', icon: 'swap-vertical', color: '#14B8A6', group: 'SWEEPS' },
    { id: 'sw_butterfly', label: 'Butterfly', icon: 'swap-vertical', color: '#14B8A6', group: 'SWEEPS' },
    { id: 'sw_berim', label: 'Berimbolo', icon: 'swap-vertical', color: '#14B8A6', group: 'SWEEPS' },
    // LUTTE
    { id: 'l_sing', label: 'Single Leg', icon: 'arrow-down-bold', color: '#F97316', group: 'LUTTE' },
    { id: 'l_doub', label: 'Double Leg', icon: 'arrow-down-bold', color: '#F97316', group: 'LUTTE' },
    { id: 'l_snap', label: 'Snapdown', icon: 'arrow-down-bold', color: '#F97316', group: 'LUTTE' },
    { id: 'l_armdrag', label: 'Arm Drag', icon: 'arrow-down-bold', color: '#F97316', group: 'LUTTE' },
    { id: 'l_collar', label: 'Collar Drag', icon: 'arrow-down-bold', color: '#F97316', group: 'LUTTE' },
    { id: 'l_ankle', label: 'Ankle Pick', icon: 'arrow-down-bold', color: '#F97316', group: 'LUTTE' },
  ],

  judo: [
    // TYPE
    { id: 'j_rand', label: 'Randori', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'j_uchi', label: 'Uchi komi', icon: 'refresh', color: '#3B82F6', group: 'TYPE' },
    { id: 'j_nage', label: 'Nage komi', icon: 'arrow-down', color: '#8B5CF6', group: 'TYPE' },
    { id: 'j_kata', label: 'Kata', icon: 'account-group', color: '#10B981', group: 'TYPE' },
    { id: 'j_newaza', label: aTraduire('Ne waza'), icon: 'floor-plan', color: '#F59E0B', group: 'TYPE' },
    // PROJECTIONS JAMBES
    { id: 't_osoto', label: 'O soto gari', icon: 'shoe-sneaker', color: '#F97316', group: 'ASHI-WAZA' },
    { id: 't_ouchi', label: 'O uchi gari', icon: 'shoe-sneaker', color: '#F97316', group: 'ASHI-WAZA' },
    { id: 't_kouchi', label: 'Ko uchi gari', icon: 'shoe-sneaker', color: '#F97316', group: 'ASHI-WAZA' },
    { id: 't_deashi', label: aTraduire('De ashi barai'), icon: 'shoe-sneaker', color: '#F97316', group: 'ASHI-WAZA' },
    { id: 't_sasae', label: 'Sasae', icon: 'shoe-sneaker', color: '#F97316', group: 'ASHI-WAZA' },
    // PROJECTIONS HANCHES
    { id: 't_ogoshi', label: 'O goshi', icon: 'human', color: '#EAB308', group: 'KOSHI-WAZA' },
    { id: 't_harai', label: 'Harai goshi', icon: 'human', color: '#EAB308', group: 'KOSHI-WAZA' },
    { id: 't_uchimata', label: 'Uchi mata', icon: 'human', color: '#EAB308', group: 'KOSHI-WAZA' },
    { id: 't_hanegoshi', label: 'Hane goshi', icon: 'human', color: '#EAB308', group: 'KOSHI-WAZA' },
    // PROJECTIONS BRAS
    { id: 't_seoi', label: 'Seoi nage', icon: 'hand-front-right', color: '#14B8A6', group: 'TE-WAZA' },
    { id: 't_ippon', label: 'Ippon seoi', icon: 'hand-front-right', color: '#14B8A6', group: 'TE-WAZA' },
    { id: 't_tai', label: 'Tai otoshi', icon: 'hand-front-right', color: '#14B8A6', group: 'TE-WAZA' },
    { id: 't_kata', label: 'Kata guruma', icon: 'hand-front-right', color: '#14B8A6', group: 'TE-WAZA' },
    // SACRIFICES
    { id: 't_tomoe', label: 'Tomoe nage', icon: 'rotate-3d-variant', color: '#EC4899', group: 'SUTEMI' },
    { id: 't_sumi', label: 'Sumi gaeshi', icon: 'rotate-3d-variant', color: '#EC4899', group: 'SUTEMI' },
    { id: 't_tani', label: 'Tani otoshi', icon: 'rotate-3d-variant', color: '#EC4899', group: 'SUTEMI' },
    // SOL
    { id: 'n_kesa', label: 'Kesa gatame', icon: 'floor-plan', color: '#F59E0B', group: 'NE-WAZA' },
    { id: 'n_juji', label: 'Juji gatame', icon: 'floor-plan', color: '#F59E0B', group: 'NE-WAZA' },
    { id: 'n_sankaku', label: 'Sankaku', icon: 'floor-plan', color: '#F59E0B', group: 'NE-WAZA' },
    { id: 'n_hadaka', label: 'Hadaka jime', icon: 'floor-plan', color: '#F59E0B', group: 'NE-WAZA' },
  ],

  lutte: [
    // TYPE
    { id: 'lu_tech', label: 'Technique', icon: 'school', color: '#8B5CF6', group: 'TYPE' },
    { id: 'lu_spar', label: 'Combat', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'lu_greco', label: aTraduire('Gréco Romaine'), icon: 'human-male', color: '#F59E0B', group: 'TYPE' },
    { id: 'lu_libre', label: 'Lutte Libre', icon: 'run', color: '#3B82F6', group: 'TYPE' },
    { id: 'lu_chain', label: 'Chain Wrestling', icon: 'link', color: '#10B981', group: 'TYPE' },
    // TAKEDOWNS
    { id: 'lu_sing', label: 'Single Leg', icon: 'human-male', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_doub', label: 'Double Leg', icon: 'run', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_high', label: 'High Crotch', icon: 'arrow-up-bold', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_fire', label: 'Fireman\'s Carry', icon: 'arm-flex', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_ankle', label: 'Ankle Pick', icon: 'shoe-sneaker', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_duck', label: 'Duck Under', icon: 'arrow-down', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_slide', label: 'Slide By', icon: 'arrow-right', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_snap', label: 'Snap Down', icon: 'arrow-down-bold', color: '#3B82F6', group: 'TAKEDOWNS' },
    { id: 'lu_front', label: 'Front Headlock', icon: 'head', color: '#3B82F6', group: 'TAKEDOWNS' },
    // GRÉCO
    { id: 'lu_arm', label: 'Arm Throw', icon: 'arm-flex', color: '#F59E0B', group: 'GRÉCO' },
    { id: 'lu_sup', label: 'Suplex', icon: 'rotate-3d', color: '#F59E0B', group: 'GRÉCO' },
    { id: 'lu_hip', label: 'Hip Toss', icon: 'human', color: '#F59E0B', group: 'GRÉCO' },
    { id: 'lu_body', label: 'Body Lock', icon: 'account-multiple', color: '#F59E0B', group: 'GRÉCO' },
    { id: 'lu_lateral', label: 'Lateral Drop', icon: 'arrow-left-right', color: '#F59E0B', group: 'GRÉCO' },
    // PAR TERRE
    { id: 'lu_break', label: 'Breakdown', icon: 'floor-plan', color: '#10B981', group: 'PAR TERRE' },
    { id: 'lu_gut', label: 'Gut Wrench', icon: 'stomach', color: '#10B981', group: 'PAR TERRE' },
    { id: 'lu_leg', label: 'Leg Riding', icon: 'shoe-formal', color: '#10B981', group: 'PAR TERRE' },
    { id: 'lu_cradle', label: 'Cradle', icon: 'baby-carriage', color: '#10B981', group: 'PAR TERRE' },
    { id: 'lu_half', label: 'Half Nelson', icon: 'hand-back-right', color: '#10B981', group: 'PAR TERRE' },
    // ESCAPES
    { id: 'lu_stand', label: 'Stand Up', icon: 'arrow-up', color: '#EC4899', group: 'ESCAPES' },
    { id: 'lu_sit', label: 'Sit Out', icon: 'seat', color: '#EC4899', group: 'ESCAPES' },
    { id: 'lu_switch', label: 'Switch', icon: 'swap-horizontal', color: '#EC4899', group: 'ESCAPES' },
    { id: 'lu_granby', label: 'Granby Roll', icon: 'rotate-3d-variant', color: '#EC4899', group: 'ESCAPES' },
  ],

  // ═══════════════════════════════════════════
  // COMBAT - STRIKING
  // ═══════════════════════════════════════════
  boxe: [
    // TYPE
    { id: 'bo_shad', label: 'Shadow', icon: 'human-handsup', color: '#3B82F6', group: 'TYPE' },
    { id: 'bo_bag', label: aTraduire('Sac de frappe'), icon: 'bag-personal', color: '#8B5CF6', group: 'TYPE' },
    { id: 'bo_pads', label: aTraduire('Pattes d\'ours'), icon: 'hand-back-left', color: '#F59E0B', group: 'TYPE' },
    { id: 'bo_spar', label: 'Sparring', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'bo_sparlight', label: 'Sparring Light', icon: 'sword-cross', color: '#10B981', group: 'TYPE' },
    { id: 'bo_tech', label: 'Technique', icon: 'school', color: '#14B8A6', group: 'TYPE' },
    // FRAPPES
    { id: 'bo_jab', label: 'Jab', icon: 'boxing-glove', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'bo_cross', label: 'Cross', icon: 'boxing-glove', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'bo_hook', label: 'Crochet', icon: 'boxing-glove', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'bo_upper', label: 'Uppercut', icon: 'boxing-glove', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'bo_over', label: 'Overhand', icon: 'boxing-glove', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'bo_body', label: 'Body Shots', icon: 'boxing-glove', color: '#3B82F6', group: 'FRAPPES' },
    // COMBOS
    { id: 'bo_12', label: 'Jab Cross (1, 2)', icon: 'numeric-2-box', color: '#8B5CF6', group: 'COMBOS' },
    { id: 'bo_123', label: '1-2-Hook', icon: 'numeric-3-box', color: '#8B5CF6', group: 'COMBOS' },
    { id: 'bo_1232', label: '1-2-Hook-Cross', icon: 'numeric-4-box', color: '#8B5CF6', group: 'COMBOS' },
    // FOCUS
    { id: 'bo_foot', label: 'Footwork', icon: 'shoe-sneaker', color: '#06B6D4', group: 'FOCUS' },
    { id: 'bo_def', label: aTraduire('Défense'), icon: 'shield', color: '#EC4899', group: 'FOCUS' },
    { id: 'bo_speed', label: 'Vitesse', icon: 'lightning-bolt', color: '#EAB308', group: 'FOCUS' },
    { id: 'bo_power', label: 'Puissance', icon: 'arm-flex', color: '#DC2626', group: 'FOCUS' },
    { id: 'bo_counter', label: 'Counter', icon: 'undo', color: '#10B981', group: 'FOCUS' },
    { id: 'bo_clinch', label: 'Clinch', icon: 'account-multiple', color: '#F97316', group: 'FOCUS' },
  ],

  muay_thai: [
    // TYPE
    { id: 'mt_pads', label: 'Paos Thai', icon: 'hand-back-left', color: '#F59E0B', group: 'TYPE' },
    { id: 'mt_spar', label: 'Sparring', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'mt_tech', label: 'Technique', icon: 'school', color: '#8B5CF6', group: 'TYPE' },
    { id: 'mt_shad', label: 'Shadow', icon: 'human-handsup', color: '#3B82F6', group: 'TYPE' },
    { id: 'mt_bag', label: 'Heavy Bag', icon: 'bag-personal', color: '#10B981', group: 'TYPE' },
    { id: 'mt_cond', label: 'Conditioning', icon: 'fire', color: '#DC2626', group: 'TYPE' },
    // TECHNIQUES
    { id: 'mt_teep', label: 'Teep', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'mt_low', label: 'Low Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'mt_body', label: 'Body Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'mt_head', label: 'Head Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'mt_switch', label: 'Switch Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'mt_question', label: 'Question Mark', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    // CLINCH
    { id: 'mt_clinch', label: 'Clinch', icon: 'account-multiple', color: '#3B82F6', group: 'CLINCH' },
    { id: 'mt_elbows', label: 'Coudes', icon: 'arm-flex', color: '#06B6D4', group: 'CLINCH' },
    { id: 'mt_knees', label: 'Genoux', icon: 'human-male', color: '#EC4899', group: 'CLINCH' },
    { id: 'mt_dump', label: 'Dump', icon: 'arrow-down-bold', color: '#F97316', group: 'CLINCH' },
    { id: 'mt_sweep', label: 'Sweep', icon: 'swap-vertical', color: '#14B8A6', group: 'CLINCH' },
    // DÉFENSE
    { id: 'mt_check', label: 'Check', icon: 'shield', color: '#EC4899', group: 'DÉFENSE' },
    { id: 'mt_catch', label: 'Catch & Kick', icon: 'hand-back-right', color: '#EC4899', group: 'DÉFENSE' },
  ],

  mma: [
    // TYPE
    { id: 'mma_spar', label: 'Sparring', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'mma_sparlight', label: 'Sparring Light', icon: 'sword-cross', color: '#10B981', group: 'TYPE' },
    { id: 'mma_tech', label: 'Technique', icon: 'school', color: '#8B5CF6', group: 'TYPE' },
    { id: 'mma_shad', label: 'Shadow MMA', icon: 'human-handsup', color: '#3B82F6', group: 'TYPE' },
    { id: 'mma_pads', label: 'Pads MMA', icon: 'hand-back-left', color: '#F59E0B', group: 'TYPE' },
    // STRIKING
    { id: 'mma_strike', label: 'Striking', icon: 'boxing-glove', color: '#3B82F6', group: 'STRIKING' },
    { id: 'mma_dirty', label: 'Dirty Boxing', icon: 'boxing-glove', color: '#F97316', group: 'STRIKING' },
    { id: 'mma_kicks', label: 'Leg Kicks', icon: 'shoe-sneaker', color: '#06B6D4', group: 'STRIKING' },
    { id: 'mma_elbow', label: 'Coudes', icon: 'arm-flex', color: '#EC4899', group: 'STRIKING' },
    { id: 'mma_knee', label: 'Genoux', icon: 'human-male', color: '#14B8A6', group: 'STRIKING' },
    { id: 'mma_gnp', label: 'Ground & Pound', icon: 'fist', color: '#DC2626', group: 'STRIKING' },
    // GRAPPLING
    { id: 'mma_wall', label: 'Wall Wrestling', icon: 'wall', color: '#8B5CF6', group: 'GRAPPLING' },
    { id: 'mma_cage', label: 'Cage Work', icon: 'vector-polygon', color: '#8B5CF6', group: 'GRAPPLING' },
    { id: 'mma_td', label: 'Takedowns', icon: 'arrow-down-bold', color: '#8B5CF6', group: 'GRAPPLING' },
    { id: 'mma_tdd', label: 'TD Defense', icon: 'shield', color: '#EC4899', group: 'GRAPPLING' },
    { id: 'mma_sub', label: 'Submissions', icon: 'hand-back-left', color: '#DC2626', group: 'GRAPPLING' },
    { id: 'mma_getup', label: 'Get Up', icon: 'arrow-up', color: '#10B981', group: 'GRAPPLING' },
    // TRANSITIONS
    { id: 'mma_trans', label: 'Transitions', icon: 'swap-horizontal', color: '#F59E0B', group: 'TRANSITIONS' },
    { id: 'mma_sprawl', label: 'Sprawl & Brawl', icon: 'human-handsdown', color: '#F97316', group: 'TRANSITIONS' },
  ],

  kickboxing: [
    { id: 'kb_shad', label: 'Shadow', icon: 'human-handsup', color: '#3B82F6', group: 'TYPE' },
    { id: 'kb_bag', label: 'Heavy Bag', icon: 'bag-personal', color: '#8B5CF6', group: 'TYPE' },
    { id: 'kb_pads', label: 'Pads', icon: 'hand-back-left', color: '#F59E0B', group: 'TYPE' },
    { id: 'kb_spar', label: 'Sparring', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'kb_front', label: 'Front Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'kb_round', label: 'Roundhouse', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'kb_side', label: 'Side Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'kb_hook', label: 'Hook Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'kb_axe', label: 'Axe Kick', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'kb_spin', label: 'Spinning', icon: 'rotate-3d', color: '#EC4899', group: 'KICKS' },
    { id: 'kb_combo', label: 'Combos', icon: 'link', color: '#10B981', group: 'TECHNIQUE' },
  ],

  karate: [
    { id: 'ka_kata', label: 'Kata', icon: 'account-group', color: '#10B981', group: 'TYPE' },
    { id: 'ka_kihon', label: 'Kihon', icon: 'school', color: '#3B82F6', group: 'TYPE' },
    { id: 'ka_kumite', label: 'Kumite', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'ka_bunkai', label: 'Bunkai', icon: 'puzzle', color: '#8B5CF6', group: 'TYPE' },
    { id: 'ka_gyaku', label: 'Gyaku zuki', icon: 'boxing-glove', color: '#06B6D4', group: 'TSUKI' },
    { id: 'ka_oi', label: 'Oi zuki', icon: 'boxing-glove', color: '#06B6D4', group: 'TSUKI' },
    { id: 'ka_mae', label: 'Mae geri', icon: 'shoe-sneaker', color: '#F59E0B', group: 'GERI' },
    { id: 'ka_mawa', label: 'Mawashi geri', icon: 'shoe-sneaker', color: '#F59E0B', group: 'GERI' },
    { id: 'ka_yoko', label: 'Yoko geri', icon: 'shoe-sneaker', color: '#F59E0B', group: 'GERI' },
    { id: 'ka_ushiro', label: 'Ushiro geri', icon: 'shoe-sneaker', color: '#F59E0B', group: 'GERI' },
    { id: 'ka_age', label: 'Age uke', icon: 'shield', color: '#EC4899', group: 'UKE' },
    { id: 'ka_soto', label: 'Soto uke', icon: 'shield', color: '#EC4899', group: 'UKE' },
    { id: 'ka_gedan', label: 'Gedan barai', icon: 'shield', color: '#EC4899', group: 'UKE' },
  ],

  krav_maga: [
    { id: 'km_drill', label: 'Drills', icon: 'refresh', color: '#3B82F6', group: 'TYPE' },
    { id: 'km_scenario', label: aTraduire('Scénarios'), icon: 'alert', color: '#EF4444', group: 'TYPE' },
    { id: 'km_stress', label: 'Stress Drills', icon: 'head-flash', color: '#DC2626', group: 'TYPE' },
    { id: 'km_choke', label: 'Choke Defense', icon: 'hand-back-right', color: '#EC4899', group: 'DÉFENSE' },
    { id: 'km_head', label: 'Headlock Defense', icon: 'head', color: '#EC4899', group: 'DÉFENSE' },
    { id: 'km_bear', label: 'Bear Hug Defense', icon: 'bear', color: '#EC4899', group: 'DÉFENSE' },
    { id: 'km_knife', label: 'Knife Defense', icon: 'knife', color: '#F97316', group: 'ARMES' },
    { id: 'km_gun', label: 'Gun Defense', icon: 'pistol', color: '#F97316', group: 'ARMES' },
    { id: 'km_palm', label: 'Palm Strike', icon: 'hand-back-left', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'km_hammer', label: 'Hammer Fist', icon: 'fist', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'km_elbow', label: 'Elbow', icon: 'arm-flex', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'km_knee', label: 'Knee', icon: 'human-male', color: '#3B82F6', group: 'FRAPPES' },
    { id: 'km_ground', label: 'Ground Defense', icon: 'floor-plan', color: '#8B5CF6', group: 'SOL' },
    { id: 'km_multi', label: 'Multiple Attackers', icon: 'account-group', color: '#DC2626', group: 'AVANCÉ' },
  ],

  // ═══════════════════════════════════════════
  // MUSCULATION (PAR GROUPE MUSCULAIRE)
  // ═══════════════════════════════════════════
  musculation: [
    // PECTORAUX
    { id: 'm_c_be', label: aTraduire('Développé Couché (Barre)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_be_h', label: aTraduire('Développé Couché (Haltères)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_in', label: aTraduire('Développé Incliné (Barre)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_in_h', label: aTraduire('Développé Incliné (Haltères)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_dec', label: aTraduire('Développé Décliné (Barre)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_dec_h', label: aTraduire('Développé Décliné (Haltères)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_fl', label: aTraduire('Écartés (Haltères)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_fl_ph', label: aTraduire('Écartés Poulie Haute'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_fl_pb', label: aTraduire('Écartés Poulie Basse'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_pec', label: 'Pec Deck (Butterfly)', icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_chest_m', label: 'Chest Press (Machine)', icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_dip', label: 'Dips (Pectoraux)', icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_pump', label: 'Pompes', icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_pump_dec', label: aTraduire('Pompes Déclinées'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_pump_dia', label: 'Pompes Diamant', icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_cable', label: 'Cable Cross over', icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_pullover', label: aTraduire('Pull Over (Haltère)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_land', label: 'Landmine Press', icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    { id: 'm_c_floor', label: aTraduire('Floor Press (Haltères)'), icon: 'arm-flex', color: '#EF4444', group: 'PECTORAUX' },
    // DOS
    { id: 'm_b_pu', label: 'Tractions (Pronation)', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pu_sup', label: 'Tractions (Supination)', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pu_neu', label: 'Tractions Neutres', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pu_lar', label: 'Tractions Larges', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pd', label: 'Tirage Vertical (Lat Pulldown)', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pd_nq', label: 'Tirage Nuque', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pd_vb', label: aTraduire('Tirage Serré (V Bar)'), icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_ro', label: 'Rowing Barre (Bent Over)', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_ro_h', label: aTraduire('Rowing Haltère (One Arm)'), icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_tbar', label: 'T Bar Row', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pendlay', label: 'Rowing Pendlay', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_hr', label: 'Tirage Horizontal (Seated Row)', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_hr_uni', label: aTraduire('Tirage Horizontal Unilatéral'), icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_dl', label: aTraduire('Soulevé de Terre'), icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_dl_rom', label: 'Deadlift Roumain', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_dl_sumo', label: 'Deadlift Sumo', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_pullover_ph', label: 'Pull Over Poulie Haute', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_lom', label: aTraduire('Banc à Lombaires'), icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_hyper', label: 'Hyperextensions', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_gm', label: 'Good Morning', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_seal', label: 'Seal Row', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_meadows', label: 'Meadows Row', icon: 'human', color: '#3B82F6', group: 'DOS' },
    { id: 'm_b_fp', label: 'Face Pull', icon: 'human', color: '#3B82F6', group: 'DOS' },
    // ÉPAULES
    { id: 'm_s_pr', label: aTraduire('Développé Militaire (Barre)'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_pr_as', label: aTraduire('Développé Militaire Assis'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_pr_h', label: aTraduire('Développé Haltères Assis'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_pr_hd', label: aTraduire('Développé Haltères Debout'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_arnold', label: 'Arnold Press', icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_pushpr', label: 'Push Press', icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_la', label: aTraduire('Élévations Latérales (Haltères)'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_la_p', label: aTraduire('Élévations Latérales (Poulie)'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_la_m', label: aTraduire('Élévations Latérales (Machine)'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_fr', label: aTraduire('Élévations Frontales (Haltères)'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_fr_b', label: aTraduire('Élévations Frontales (Barre)'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_oi', label: 'Oiseau (Rear Delts)', icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_oi_m', label: 'Oiseau Machine (Reverse Pec)', icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_sh', label: aTraduire('Shrugs (Trapèzes)'), icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_fp', label: 'Face Pull', icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_lu', label: 'Lu Raises', icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    { id: 'm_s_upr', label: 'Tirage Menton (Upright Row)', icon: 'triangle', color: '#F59E0B', group: 'ÉPAULES' },
    // BICEPS
    { id: 'm_bi_ez', label: 'Curl Barre EZ', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_dr', label: 'Curl Barre Droite', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_alt', label: aTraduire('Curl Haltères Alterné'), icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_sim', label: aTraduire('Curl Haltères Simultané'), icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_a_hammer', label: 'Curl Marteau (Hammer)', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_a_preacher', label: 'Preacher Curl (Pupitre)', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_incl', label: aTraduire('Curl Incliné (Haltères)'), icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_conc', label: aTraduire('Curl Concentré'), icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_pb', label: 'Curl Poulie Basse', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_spider', label: 'Curl Spider (Poulie Haute)', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_mach', label: 'Curl Machine', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_21', label: 'Curl 21s', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_drag', label: 'Drag Curl', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_zott', label: 'Curl Zottman', icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    { id: 'm_bi_rev', label: aTraduire('Reverse Curl (Avant bras)'), icon: 'arm-flex', color: '#8B5CF6', group: 'BICEPS' },
    // TRICEPS
    { id: 'm_tr_pc', label: 'Pushdown Corde', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_pb', label: 'Pushdown Barre', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_vb', label: 'Pushdown V Bar', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_skull', label: 'Skullcrusher (Barre)', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_skull_h', label: aTraduire('Skullcrusher (Haltères)'), icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_a_tr', label: 'Dips (Triceps)', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_dips_b', label: 'Dips Banc', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_a_extnuque', label: 'Extension Nuque (1 main)', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_ext2', label: 'Extension Nuque (2 mains)', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_kick', label: aTraduire('Kickback (Haltère)'), icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_kick_p', label: 'Kickback (Poulie)', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_cgbp', label: 'Close Grip Bench Press', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_jm', label: 'JM Press', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_mach', label: 'Triceps Machine', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_diam', label: 'Diamond Push ups', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    { id: 'm_tr_oh', label: 'Overhead Extension Poulie', icon: 'arm-flex-outline', color: '#7C3AED', group: 'TRICEPS' },
    // AVANT-BRAS
    { id: 'm_a_av', label: 'Curl Poignets (Flexion)', icon: 'arm-flex', color: '#6366F1', group: 'AVANT-BRAS' },
    { id: 'm_av_ext', label: 'Extension Poignets', icon: 'arm-flex', color: '#6366F1', group: 'AVANT-BRAS' },
    { id: 'm_av_farmer', label: 'Farmer Walk', icon: 'walk', color: '#6366F1', group: 'AVANT-BRAS' },
    { id: 'm_av_hang', label: 'Dead Hang', icon: 'human', color: '#6366F1', group: 'AVANT-BRAS' },
    { id: 'm_av_grip', label: 'Gripper / Hand Grip', icon: 'hand-grip', color: '#6366F1', group: 'AVANT-BRAS' },
    { id: 'm_av_wrist', label: 'Wrist Roller', icon: 'arm-flex', color: '#6366F1', group: 'AVANT-BRAS' },
    // QUADRICEPS
    { id: 'm_l_sq', label: 'Squat Barre Libre', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_sq_h', label: 'Squat Barre Haute', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_sq_b', label: 'Squat Barre Basse', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_fsq', label: 'Front Squat', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_gsq', label: 'Goblet Squat', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_bulg', label: 'Squat Bulgare', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_sissy', label: 'Squat Sissy', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_zq', label: 'Squat Zercher', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_pr', label: aTraduire('Presse à Cuisses'), icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_pr_uni', label: aTraduire('Presse Unilatérale'), icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_le', label: 'Leg Extension', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_hack', label: 'Hack Squat', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_hack_inv', label: aTraduire('Hack Squat Inversé'), icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_pend', label: 'Pendulum Squat', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_smith', label: 'Smith Machine Squat', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_lu', label: aTraduire('Fentes Avant (Haltères)'), icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_lu_ar', label: aTraduire('Fentes Arrière'), icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_lu_ma', label: aTraduire('Fentes Marchées'), icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_stepup', label: aTraduire('Step Up (Haltères)'), icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_boxsq', label: 'Box Squat', icon: 'human-male', color: '#06B6D4', group: 'QUADRICEPS' },
    { id: 'm_l_box', label: 'Box Jump', icon: 'arrow-up-bold', color: '#06B6D4', group: 'QUADRICEPS' },
    // ISCHIOS-JAMBIERS
    { id: 'm_is_lcc', label: aTraduire('Leg Curl Couché'), icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_is_lca', label: 'Leg Curl Assis', icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_is_lcd', label: 'Leg Curl Debout', icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_l_lc', label: 'SDT Jambes Tendues', icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_l_rdl', label: aTraduire('Romanian Deadlift (Haltères)'), icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_is_sldl', label: 'Single Leg Deadlift', icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_is_nordic', label: 'Nordic Curl', icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_is_ghr', label: 'Glute Ham Raise', icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    { id: 'm_is_slider', label: 'Slider Leg Curl', icon: 'human-male', color: '#0284C7', group: 'ISCHIOS' },
    // FESSIERS
    { id: 'm_l_ht', label: 'Hip Thrust (Barre)', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_ht_m', label: 'Hip Thrust Machine', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_ht_sl', label: 'Single Leg Hip Thrust', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_gb', label: 'Glute Bridge', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_l_add', label: 'Adducteurs Machine', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_l_abd', label: 'Abducteurs Machine', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_kb', label: 'Kick back Poulie', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_dk', label: 'Donkey Kicks', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_fh', label: 'Fire Hydrants', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_clam', label: 'Clamshells', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_cpt', label: 'Cable Pull Through', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_bw', label: 'Banded Walks', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_rev', label: 'Reverse Lunges', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    { id: 'm_fe_curtsy', label: 'Curtsy Lunges', icon: 'human-male', color: '#EC4899', group: 'FESSIERS' },
    // MOLLETS
    { id: 'm_l_mo', label: 'Mollets Debout (Machine)', icon: 'human-male', color: '#14B8A6', group: 'MOLLETS' },
    { id: 'm_mo_as', label: 'Mollets Assis (Machine)', icon: 'human-male', color: '#14B8A6', group: 'MOLLETS' },
    { id: 'm_mo_pr', label: aTraduire('Mollets à la Presse'), icon: 'human-male', color: '#14B8A6', group: 'MOLLETS' },
    { id: 'm_mo_h', label: aTraduire('Mollets Haltères (Debout)'), icon: 'human-male', color: '#14B8A6', group: 'MOLLETS' },
    { id: 'm_mo_uni', label: aTraduire('Mollets Unilatéral'), icon: 'human-male', color: '#14B8A6', group: 'MOLLETS' },
    { id: 'm_mo_don', label: 'Donkey Calf Raise', icon: 'human-male', color: '#14B8A6', group: 'MOLLETS' },
    { id: 'm_mo_tib', label: 'Tibialis Raise', icon: 'human-male', color: '#14B8A6', group: 'MOLLETS' },
    // ABDOMINAUX
    { id: 'm_abs_c', label: 'Crunch Abdominal', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_ci', label: aTraduire('Crunch Inversé'), icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_cable', label: 'Crunch Poulie Haute', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_mach', label: 'Crunch Machine', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_r', label: aTraduire('Relevé de Jambes Suspendu'), icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_rb', label: aTraduire('Relevé de Jambes (Banc)'), icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_rs', label: aTraduire('Relevé de Jambes (Sol)'), icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_p', label: 'Gainage Planche', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_pl', label: aTraduire('Gainage Latéral'), icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_t', label: 'Russian Twist', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_tl', label: aTraduire('Russian Twist (Lesté)'), icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_w', label: 'Roulette Abdos (Abs Wheel)', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_su', label: 'Sit ups', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_vu', label: 'V ups', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_bc', label: 'Bicycle Crunches', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_mc', label: 'Mountain Climbers', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_dead', label: 'Dead Bug', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_bd', label: 'Bird Dog', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_hollow', label: 'Hollow Hold', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_lsit', label: 'L Sit', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_ttb', label: 'Toes to Bar', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_ww', label: 'Windshield Wipers', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_df', label: 'Dragon Flag', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_pallof', label: 'Pallof Press', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    { id: 'm_abs_wc', label: 'Woodchop Poulie', icon: 'view-grid', color: '#84CC16', group: 'ABDOMINAUX' },
    // COMPOUND / HALTÉROPHILIE
    { id: 'm_cp_sumo', label: 'Squat Sumo', icon: 'human-male', color: '#DC2626', group: 'COMPOUND' },
    { id: 'm_cp_cleanpress', label: 'Clean & Press', icon: 'weight-lifter', color: '#DC2626', group: 'COMPOUND' },
    { id: 'm_cp_thruster', label: 'Thruster', icon: 'weight-lifter', color: '#DC2626', group: 'COMPOUND' },
    { id: 'm_cp_snatch', label: 'Snatch', icon: 'weight-lifter', color: '#DC2626', group: 'COMPOUND' },
    { id: 'm_cp_clean', label: aTraduire('Clean (Épaulé)'), icon: 'weight-lifter', color: '#DC2626', group: 'COMPOUND' },
    { id: 'm_cp_jerk', label: aTraduire('Jerk (Jeté)'), icon: 'weight-lifter', color: '#DC2626', group: 'COMPOUND' },
    { id: 'm_cp_fsq', label: 'Front Squat Olym.', icon: 'weight-lifter', color: '#DC2626', group: 'COMPOUND' },
    // KETTLEBELL
    { id: 'm_ket_sw', label: 'Kettlebell Swing', icon: 'kettlebell', color: '#F59E0B', group: 'KETTLEBELL' },
    { id: 'm_ket_sn', label: 'KB Snatch', icon: 'kettlebell', color: '#F59E0B', group: 'KETTLEBELL' },
    { id: 'm_ket_cl', label: 'KB Clean & Press', icon: 'kettlebell', color: '#F59E0B', group: 'KETTLEBELL' },
    { id: 'm_ket_tgu', label: 'Turkish Get up', icon: 'kettlebell', color: '#F59E0B', group: 'KETTLEBELL' },
    { id: 'm_ket_gob', label: 'Goblet Squat KB', icon: 'kettlebell', color: '#F59E0B', group: 'KETTLEBELL' },
    { id: 'm_ket_dl', label: 'KB Deadlift', icon: 'kettlebell', color: '#F59E0B', group: 'KETTLEBELL' },
    { id: 'm_ket_row', label: 'KB Row', icon: 'kettlebell', color: '#F59E0B', group: 'KETTLEBELL' },
    // CARDIO
    { id: 'm_car_tre', label: aTraduire('Tapis de course'), icon: 'run-fast', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_inc', label: aTraduire('Marche Inclinée'), icon: 'trending-up', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_bik', label: aTraduire('Vélo Stationnaire'), icon: 'bike', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_row', label: 'Rameur', icon: 'rowing', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_stai', label: 'Stairmaster', icon: 'stairs', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_elli', label: 'Elliptique', icon: 'bike-fast', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_ski', label: 'SkiErg', icon: 'ski', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_ab', label: 'Assault Bike', icon: 'bike', color: '#10B981', group: 'CARDIO' },
    { id: 'm_car_corde', label: aTraduire('Corde à sauter'), icon: 'jump-rope', color: '#10B981', group: 'CARDIO' },
  ],

  // ═══════════════════════════════════════════
  // RUNNING
  // ═══════════════════════════════════════════
  running: [
    // SÉANCE - Type d'entraînement
    { id: 'r_endu', label: aTraduire('Endurance Fondamentale'), icon: 'clock-outline', color: '#10B981', group: 'SÉANCE' },
    { id: 'r_long', label: 'Sortie Longue', icon: 'map-marker-distance', color: '#10B981', group: 'SÉANCE' },
    { id: 'r_recup', label: aTraduire('Footing Récup'), icon: 'sleep', color: '#06B6D4', group: 'SÉANCE' },
    { id: 'r_frac', label: aTraduire('Fractionné'), icon: 'chart-line', color: '#EF4444', group: 'SÉANCE' },
    { id: 'r_tempo', label: 'Tempo / Seuil', icon: 'speedometer', color: '#F59E0B', group: 'SÉANCE' },
    { id: 'r_fart', label: 'Fartlek', icon: 'shuffle', color: '#8B5CF6', group: 'SÉANCE' },
    { id: 'r_cotes', label: aTraduire('Côtes / Dénivelé'), icon: 'trending-up', color: '#F97316', group: 'SÉANCE' },
    { id: 'r_sprint', label: 'VMA / Sprint', icon: 'flash', color: '#DC2626', group: 'SÉANCE' },
    { id: 'r_ppg', label: 'PPG (Renfo)', icon: 'arm-flex', color: '#8B5CF6', group: 'SÉANCE' },
    // OBJECTIF - Distance cible
    { id: 'r_5k', label: '5 KM', icon: 'run', color: '#3B82F6', group: 'OBJECTIF' },
    { id: 'r_10k', label: '10 KM', icon: 'run-fast', color: '#3B82F6', group: 'OBJECTIF' },
    { id: 'r_semi', label: 'Semi Marathon', icon: 'trophy', color: '#3B82F6', group: 'OBJECTIF' },
    { id: 'r_mara', label: 'Marathon', icon: 'medal', color: '#EAB308', group: 'OBJECTIF' },
    { id: 'r_ultra', label: 'Ultra', icon: 'infinity', color: '#DC2626', group: 'OBJECTIF' },
    // TERRAIN - Surface de course
    { id: 'r_route', label: 'Route', icon: 'road', color: '#3B82F6', group: 'TERRAIN' },
    { id: 'r_piste', label: aTraduire('Piste Athlé'), icon: 'stadium', color: '#10B981', group: 'TERRAIN' },
    { id: 'r_trai', label: 'Trail / Chemin', icon: 'terrain', color: '#F97316', group: 'TERRAIN' },
    { id: 'r_trea', label: 'Tapis', icon: 'run-fast', color: '#8B5CF6', group: 'TERRAIN' },
    { id: 'r_sable', label: 'Sable / Plage', icon: 'beach', color: '#EAB308', group: 'TERRAIN' },
    // INTENSITÉ - Niveau d'effort
    { id: 'r_z1', label: aTraduire('Zone 1 (Récup)'), icon: 'heart-outline', color: '#10B981', group: 'INTENSITÉ' },
    { id: 'r_z2', label: 'Zone 2 (Endu)', icon: 'heart', color: '#3B82F6', group: 'INTENSITÉ' },
    { id: 'r_z3', label: 'Zone 3 (Tempo)', icon: 'heart-pulse', color: '#F59E0B', group: 'INTENSITÉ' },
    { id: 'r_z4', label: 'Zone 4 (Seuil)', icon: 'heart-flash', color: '#F97316', group: 'INTENSITÉ' },
    { id: 'r_z5', label: 'Zone 5 (VMA)', icon: 'heart-broken', color: '#DC2626', group: 'INTENSITÉ' },
  ],

  trail: [
    { id: 'tr_endu', label: 'Endurance', icon: 'clock-outline', color: '#10B981', group: 'TYPE' },
    { id: 'tr_tech', label: 'Technique', icon: 'terrain', color: '#F59E0B', group: 'TYPE' },
    { id: 'tr_dplus', label: aTraduire('Dénivelé +'), icon: 'trending-up', color: '#EF4444', group: 'TYPE' },
    { id: 'tr_desc', label: 'Descente', icon: 'trending-down', color: '#8B5CF6', group: 'TYPE' },
    { id: 'tr_ultra', label: 'Ultra', icon: 'infinity', color: '#DC2626', group: 'TYPE' },
    { id: 'tr_rando', label: 'Rando Course', icon: 'hiking', color: '#3B82F6', group: 'TYPE' },
    { id: 'tr_baton', label: aTraduire('Bâtons'), icon: 'ski-pole', color: '#14B8A6', group: 'ÉQUIPEMENT' },
  ],

  // ═══════════════════════════════════════════
  // NATATION
  // ═══════════════════════════════════════════
  natation: [
    // STYLES
    { id: 'sw_crawl', label: 'Crawl', icon: 'swim', color: '#3B82F6', group: 'STYLES' },
    { id: 'sw_brasse', label: 'Brasse', icon: 'swim', color: '#3B82F6', group: 'STYLES' },
    { id: 'sw_dos', label: aTraduire('Dos Crawlé'), icon: 'swim', color: '#3B82F6', group: 'STYLES' },
    { id: 'sw_pap', label: 'Papillon', icon: 'swim', color: '#3B82F6', group: 'STYLES' },
    { id: 'sw_4nages', label: '4 Nages', icon: 'swim', color: '#8B5CF6', group: 'STYLES' },
    // TYPE
    { id: 'sw_endu', label: 'Endurance', icon: 'clock-outline', color: '#10B981', group: 'TYPE' },
    { id: 'sw_speed', label: 'Vitesse', icon: 'lightning-bolt', color: '#EF4444', group: 'TYPE' },
    { id: 'sw_tech', label: 'Technique', icon: 'school', color: '#F59E0B', group: 'TYPE' },
    { id: 'sw_educ', label: aTraduire('Éducatifs'), icon: 'school-outline', color: '#8B5CF6', group: 'TYPE' },
    // ÉQUIPEMENT
    { id: 'sw_pull', label: 'Pull Buoy', icon: 'swim', color: '#06B6D4', group: 'ÉQUIPEMENT' },
    { id: 'sw_plaq', label: 'Plaquettes', icon: 'hand-back-left', color: '#06B6D4', group: 'ÉQUIPEMENT' },
    { id: 'sw_palm', label: 'Palmes', icon: 'shoe-formal', color: '#06B6D4', group: 'ÉQUIPEMENT' },
    // LIEU
    { id: 'sw_piscine', label: 'Piscine', icon: 'pool', color: '#3B82F6', group: 'LIEU' },
    { id: 'sw_libre', label: aTraduire('Eau Libre'), icon: 'waves', color: '#14B8A6', group: 'LIEU' },
  ],

  // ═══════════════════════════════════════════
  // VÉLO
  // ═══════════════════════════════════════════
  velo: [
    { id: 've_road', label: aTraduire('Vélo de Route'), icon: 'bike-fast', color: '#3B82F6', group: 'TYPE' },
    { id: 've_vtt', label: 'VTT / Cross', icon: 'terrain', color: '#10B981', group: 'TYPE' },
    { id: 've_indoor', label: 'Home Trainer', icon: 'bike', color: '#8B5CF6', group: 'TYPE' },
    { id: 've_spinning', label: 'Spinning/RPM', icon: 'fire', color: '#EF4444', group: 'TYPE' },
    { id: 've_zwift', label: 'Zwift', icon: 'monitor', color: '#F59E0B', group: 'TYPE' },
    { id: 've_endu', label: 'Endurance', icon: 'clock-outline', color: '#10B981', group: 'INTENSITÉ' },
    { id: 've_frac', label: aTraduire('Fractionné'), icon: 'chart-line', color: '#EF4444', group: 'INTENSITÉ' },
    { id: 've_ftp', label: 'FTP Test', icon: 'speedometer', color: '#DC2626', group: 'INTENSITÉ' },
    { id: 've_sweet', label: 'Sweet Spot', icon: 'target', color: '#F59E0B', group: 'INTENSITÉ' },
    { id: 've_col', label: aTraduire('Col / Montée'), icon: 'trending-up', color: '#F97316', group: 'TERRAIN' },
    { id: 've_plat', label: 'Plat', icon: 'minus', color: '#3B82F6', group: 'TERRAIN' },
    { id: 've_sprint', label: 'Sprint', icon: 'flash', color: '#DC2626', group: 'TECHNIQUE' },
    { id: 've_cadence', label: 'Cadence', icon: 'rotate-right', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 've_force', label: 'Force', icon: 'weight', color: '#F97316', group: 'TECHNIQUE' },
  ],

  marche: [
    { id: 'ma_walk', label: 'Marche Active', icon: 'walk', color: '#10B981', group: 'TYPE' },
    { id: 'ma_incl', label: aTraduire('Marche Inclinée'), icon: 'trending-up', color: '#F59E0B', group: 'TYPE' },
    { id: 'ma_nord', label: 'Marche Nordique', icon: 'ski-pole', color: '#3B82F6', group: 'TYPE' },
    { id: 'ma_hike', label: aTraduire('Randonnée'), icon: 'terrain', color: '#10B981', group: 'LIEU' },
    { id: 'ma_urban', label: 'Marche Urbaine', icon: 'city', color: '#3B82F6', group: 'LIEU' },
    { id: 'ma_tapis', label: 'Tapis', icon: 'run-fast', color: '#8B5CF6', group: 'LIEU' },
  ],

  // ═══════════════════════════════════════════
  // CROSSFIT / FONCTIONNEL
  // ═══════════════════════════════════════════
  crossfit: [
    { id: 'cf_wod', label: 'WOD', icon: 'clipboard-text', color: '#EF4444', group: 'TYPE' },
    { id: 'cf_emom', label: 'EMOM', icon: 'timer', color: '#3B82F6', group: 'TYPE' },
    { id: 'cf_amrap', label: 'AMRAP', icon: 'infinity', color: '#8B5CF6', group: 'TYPE' },
    { id: 'cf_fortime', label: 'For Time', icon: 'clock-fast', color: '#F59E0B', group: 'TYPE' },
    { id: 'cf_skill', label: 'Skill Work', icon: 'school', color: '#10B981', group: 'TYPE' },
    { id: 'cf_strength', label: 'Strength', icon: 'weight', color: '#DC2626', group: 'TYPE' },
    { id: 'cf_oly', label: aTraduire('Haltérophilie'), icon: 'weight-lifter', color: '#F97316', group: 'MOUVEMENTS' },
    { id: 'cf_gym', label: 'Gymnastique', icon: 'human-handsup', color: '#EC4899', group: 'MOUVEMENTS' },
    { id: 'cf_cardio', label: 'Cardio', icon: 'run-fast', color: '#06B6D4', group: 'MOUVEMENTS' },
    { id: 'cf_kb', label: 'Kettlebell', icon: 'kettlebell', color: '#84CC16', group: 'MOUVEMENTS' },
  ],

  hyrox: [
    { id: 'hy_full', label: 'Simulation', icon: 'timer', color: '#EF4444', group: 'TYPE' },
    { id: 'hy_station', label: 'Stations', icon: 'dumbbell', color: '#3B82F6', group: 'TYPE' },
    { id: 'hy_run', label: 'Course', icon: 'run', color: '#10B981', group: 'TYPE' },
    { id: 'hy_trans', label: 'Transition Training', icon: 'swap-horizontal', color: '#8B5CF6', group: 'TYPE' },
    { id: 'hy_pacing', label: 'Pacing Strategy', icon: 'speedometer', color: '#F59E0B', group: 'TYPE' },
    { id: 'hy_ski', label: 'SkiErg', icon: 'ski', color: '#06B6D4', group: 'STATIONS' },
    { id: 'hy_sled_push', label: 'Sled Push', icon: 'cart', color: '#8B5CF6', group: 'STATIONS' },
    { id: 'hy_sled_pull', label: 'Sled Pull', icon: 'cart', color: '#8B5CF6', group: 'STATIONS' },
    { id: 'hy_burpee', label: 'Burpee Broad Jump', icon: 'human-handsup', color: '#F59E0B', group: 'STATIONS' },
    { id: 'hy_row', label: 'Rameur', icon: 'rowing', color: '#EC4899', group: 'STATIONS' },
    { id: 'hy_farmer', label: 'Farmers Carry', icon: 'weight', color: '#84CC16', group: 'STATIONS' },
    { id: 'hy_lunge', label: 'Sandbag Lunges', icon: 'bag-carry-on', color: '#F97316', group: 'STATIONS' },
    { id: 'hy_wall', label: 'Wall Balls', icon: 'basketball', color: '#DC2626', group: 'STATIONS' },
    { id: 'hy_amrap', label: 'AMRAP Hyrox', icon: 'infinity', color: '#EF4444', group: 'CONDITIONING' },
    { id: 'hy_emom', label: 'EMOM Hyrox', icon: 'timer', color: '#3B82F6', group: 'CONDITIONING' },
  ],

  street_workout: [
    { id: 'sw_stat', label: 'Statiques', icon: 'human', color: '#8B5CF6', group: 'TYPE' },
    { id: 'sw_dyn', label: 'Dynamiques', icon: 'arrow-up-bold', color: '#3B82F6', group: 'TYPE' },
    { id: 'sw_planche', label: 'Planche', icon: 'human', color: '#EC4899', group: 'STATIQUES' },
    { id: 'sw_fl', label: 'Front Lever', icon: 'human', color: '#EC4899', group: 'STATIQUES' },
    { id: 'sw_bl', label: 'Back Lever', icon: 'human', color: '#EC4899', group: 'STATIQUES' },
    { id: 'sw_flag', label: 'Human Flag', icon: 'flag', color: '#EC4899', group: 'STATIQUES' },
    { id: 'sw_hs', label: 'Handstand', icon: 'human-handsup', color: '#EC4899', group: 'STATIQUES' },
    { id: 'sw_mu', label: aTraduire('Muscle Up'), icon: 'arrow-up-bold', color: '#10B981', group: 'DYNAMIQUES' },
    { id: 'sw_oap', label: 'One Arm Pull up', icon: 'arm-flex', color: '#10B981', group: 'DYNAMIQUES' },
    { id: 'sw_hspu', label: 'HSPU', icon: 'human-handsup', color: '#10B981', group: 'DYNAMIQUES' },
    { id: 'sw_pistol', label: 'Pistol Squat', icon: 'human-male', color: '#10B981', group: 'DYNAMIQUES' },
  ],

  // ═══════════════════════════════════════════
  // YOGA / PILATES / STRETCHING
  // ═══════════════════════════════════════════
  yoga: [
    { id: 'yo_hatha', label: 'Hatha', icon: 'meditation', color: '#10B981', group: 'STYLE' },
    { id: 'yo_vinyasa', label: 'Vinyasa', icon: 'waves', color: '#3B82F6', group: 'STYLE' },
    { id: 'yo_ashtanga', label: 'Ashtanga', icon: 'fire', color: '#EF4444', group: 'STYLE' },
    { id: 'yo_yin', label: 'Yin', icon: 'moon-waning-crescent', color: '#8B5CF6', group: 'STYLE' },
    { id: 'yo_power', label: 'Power', icon: 'arm-flex', color: '#F59E0B', group: 'STYLE' },
    { id: 'yo_rest', label: 'Restauratif', icon: 'sleep', color: '#06B6D4', group: 'STYLE' },
    { id: 'yo_hot', label: 'Hot Yoga', icon: 'thermometer', color: '#DC2626', group: 'STYLE' },
    { id: 'yo_salut', label: 'Salutation Soleil', icon: 'white-balance-sunny', color: '#F59E0B', group: 'SÉQUENCE' },
  ],

  pilates: [
    { id: 'pi_mat', label: 'Mat', icon: 'yoga', color: '#10B981', group: 'TYPE' },
    { id: 'pi_reform', label: 'Reformer', icon: 'bed', color: '#8B5CF6', group: 'TYPE' },
    { id: 'pi_core', label: 'Core', icon: 'view-grid', color: '#3B82F6', group: 'FOCUS' },
    { id: 'pi_flex', label: aTraduire('Flexibilité'), icon: 'yoga', color: '#F59E0B', group: 'FOCUS' },
    { id: 'pi_posture', label: 'Posture', icon: 'human', color: '#EC4899', group: 'FOCUS' },
  ],

  stretching: [
    { id: 'st_global', label: 'Global', icon: 'yoga', color: '#10B981', group: 'TYPE' },
    { id: 'st_haut', label: aTraduire('Haut du Corps'), icon: 'human-handsup', color: '#3B82F6', group: 'ZONE' },
    { id: 'st_bas', label: aTraduire('Bas du Corps'), icon: 'human-male', color: '#8B5CF6', group: 'ZONE' },
    { id: 'st_dos', label: 'Dos', icon: 'human', color: '#F59E0B', group: 'ZONE' },
    { id: 'st_foam', label: 'Foam Rolling', icon: 'cylinder', color: '#EC4899', group: 'TYPE' },
    { id: 'st_mob', label: aTraduire('Mobilité'), icon: 'rotate-3d', color: '#06B6D4', group: 'TYPE' },
  ],

  hiit: [
    { id: 'hi_circuit', label: 'Circuit', icon: 'refresh', color: '#EF4444', group: 'TYPE' },
    { id: 'hi_tabata', label: 'Tabata', icon: 'timer', color: '#F59E0B', group: 'TYPE' },
    { id: 'hi_emom', label: 'EMOM', icon: 'clock', color: '#3B82F6', group: 'TYPE' },
    { id: 'hi_amrap', label: 'AMRAP', icon: 'infinity', color: '#8B5CF6', group: 'TYPE' },
    { id: 'hi_full', label: 'Full Body', icon: 'human', color: '#10B981', group: 'FOCUS' },
    { id: 'hi_upper', label: 'Upper Body', icon: 'arm-flex', color: '#06B6D4', group: 'FOCUS' },
    { id: 'hi_lower', label: 'Lower Body', icon: 'human-male', color: '#EC4899', group: 'FOCUS' },
    { id: 'hi_cardio', label: 'Cardio', icon: 'heart-pulse', color: '#DC2626', group: 'FOCUS' },
  ],

  // ═══════════════════════════════════════════
  // SPORTS COLLECTIFS
  // ═══════════════════════════════════════════
  football: [
    { id: 'fb_match', label: 'Match', icon: 'soccer', color: '#10B981', group: 'TYPE' },
    { id: 'fb_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'fb_tech', label: 'Technique', icon: 'school', color: '#8B5CF6', group: 'TYPE' },
    { id: 'fb_tact', label: 'Tactique', icon: 'strategy', color: '#F59E0B', group: 'TYPE' },
    { id: 'fb_physique', label: 'Physique', icon: 'run', color: '#EF4444', group: 'TYPE' },
  ],

  basketball: [
    { id: 'bb_match', label: 'Match', icon: 'basketball', color: '#F59E0B', group: 'TYPE' },
    { id: 'bb_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'bb_shoot', label: 'Tirs', icon: 'basketball-hoop', color: '#10B981', group: 'TECHNIQUE' },
    { id: 'bb_dribble', label: 'Dribble', icon: 'hand-ball', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 'bb_layup', label: 'Lay ups', icon: 'basketball', color: '#EC4899', group: 'TECHNIQUE' },
  ],

  rugby: [
    { id: 'ru_match', label: 'Match', icon: 'rugby', color: '#10B981', group: 'TYPE' },
    { id: 'ru_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'ru_melee', label: aTraduire('Mêlée'), icon: 'account-group', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 'ru_touche', label: 'Touche', icon: 'arrow-up', color: '#F59E0B', group: 'TECHNIQUE' },
    { id: 'ru_plaquage', label: 'Plaquage', icon: 'human-male', color: '#EF4444', group: 'TECHNIQUE' },
  ],

  // ═══════════════════════════════════════════
  // SPORTS DE RAQUETTE
  // ═══════════════════════════════════════════
  tennis: [
    { id: 'te_match', label: 'Match', icon: 'tennis', color: '#84CC16', group: 'TYPE' },
    { id: 'te_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'te_service', label: 'Service', icon: 'tennis-ball', color: '#F59E0B', group: 'TECHNIQUE' },
    { id: 'te_droit', label: 'Coup Droit', icon: 'tennis', color: '#10B981', group: 'TECHNIQUE' },
    { id: 'te_revers', label: 'Revers', icon: 'tennis', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 'te_volee', label: aTraduire('Volée'), icon: 'tennis', color: '#EC4899', group: 'TECHNIQUE' },
  ],

  padel: [
    { id: 'pa_match', label: 'Match', icon: 'tennis', color: '#3B82F6', group: 'TYPE' },
    { id: 'pa_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#8B5CF6', group: 'TYPE' },
    { id: 'pa_smash', label: 'Smash', icon: 'arrow-down-bold', color: '#EF4444', group: 'TECHNIQUE' },
    { id: 'pa_bandeja', label: 'Bandeja', icon: 'tennis', color: '#F59E0B', group: 'TECHNIQUE' },
    { id: 'pa_vibora', label: 'Vibora', icon: 'tennis', color: '#10B981', group: 'TECHNIQUE' },
    { id: 'pa_mur', label: aTraduire('Jeu au Mur'), icon: 'wall', color: '#06B6D4', group: 'TECHNIQUE' },
  ],

  badminton: [
    { id: 'ba_match', label: 'Match', icon: 'badminton', color: '#10B981', group: 'TYPE' },
    { id: 'ba_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'ba_smash', label: 'Smash', icon: 'arrow-down-bold', color: '#EF4444', group: 'TECHNIQUE' },
    { id: 'ba_clear', label: 'Clear', icon: 'arrow-up', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 'ba_drop', label: 'Drop Shot', icon: 'arrow-down', color: '#F59E0B', group: 'TECHNIQUE' },
  ],

  // ═══════════════════════════════════════════
  // ESCALADE
  // ═══════════════════════════════════════════
  escalade: [
    { id: 'es_bloc', label: 'Bloc', icon: 'wall', color: '#F59E0B', group: 'TYPE' },
    { id: 'es_voie', label: 'Voie', icon: 'arrow-up', color: 'EF4444', group: 'TYPE' },
    { id: 'es_moulinette', label: 'Moulinette', icon: 'rope', color: '#3B82F6', group: 'TYPE' },
    { id: 'es_poutre', label: 'Poutre', icon: 'hand-back-right', color: '#8B5CF6', group: 'ENTRAÎNEMENT' },
    { id: 'es_campus', label: 'Campus Board', icon: 'arm-flex', color: '#10B981', group: 'ENTRAÎNEMENT' },
    { id: 'es_pan', label: 'Pan', icon: 'wall', color: '#EC4899', group: 'ENTRAÎNEMENT' },
    { id: 'es_projet', label: 'Projets', icon: 'target', color: '#DC2626', group: 'TYPE' },
  ],

  // ═══════════════════════════════════════════
  // RAMEUR (ROWING)
  // ═══════════════════════════════════════════
  rameur: [
    { id: 'row_endu', label: 'Endurance', icon: 'clock-outline', color: '#10B981', group: 'TYPE' },
    { id: 'row_frac', label: aTraduire('Fractionné'), icon: 'chart-line', color: '#EF4444', group: 'TYPE' },
    { id: 'row_2k', label: 'Test 2000m', icon: 'speedometer', color: '#DC2626', group: 'TYPE' },
    { id: 'row_500', label: 'Sprint 500m', icon: 'flash', color: '#F59E0B', group: 'TYPE' },
    { id: 'row_tech', label: 'Technique', icon: 'school', color: '#8B5CF6', group: 'TYPE' },
    { id: 'row_z1', label: aTraduire('Zone 1 (Récup)'), icon: 'heart-outline', color: '#10B981', group: 'INTENSITÉ' },
    { id: 'row_z2', label: 'Zone 2 (Endu)', icon: 'heart', color: '#3B82F6', group: 'INTENSITÉ' },
    { id: 'row_z3', label: 'Zone 3 (Tempo)', icon: 'heart-pulse', color: '#F59E0B', group: 'INTENSITÉ' },
    { id: 'row_z4', label: 'Zone 4 (Seuil)', icon: 'heart-flash', color: '#F97316', group: 'INTENSITÉ' },
    { id: 'row_z5', label: 'Zone 5 (Max)', icon: 'heart-broken', color: '#DC2626', group: 'INTENSITÉ' },
  ],

  // ═══════════════════════════════════════════
  // COURSE D'OBSTACLES (OCR / SPARTAN)
  // ═══════════════════════════════════════════
  obstacle: [
    { id: 'ocr_simu', label: 'Simulation', icon: 'timer', color: '#EF4444', group: 'TYPE' },
    { id: 'ocr_obst', label: 'Obstacles', icon: 'wall', color: '#8B5CF6', group: 'TYPE' },
    { id: 'ocr_course', label: 'Course', icon: 'run', color: '#10B981', group: 'TYPE' },
    { id: 'ocr_renfo', label: aTraduire('Renfo Spécifique'), icon: 'arm-flex', color: '#3B82F6', group: 'TYPE' },
    { id: 'ocr_comp', label: aTraduire('Compétition'), icon: 'trophy', color: '#EAB308', group: 'TYPE' },
    { id: 'ocr_corde', label: 'Corde', icon: 'rope', color: '#F97316', group: 'OBSTACLES' },
    { id: 'ocr_monkey', label: 'Monkey Bars', icon: 'hand-back-right', color: '#F97316', group: 'OBSTACLES' },
    { id: 'ocr_carry', label: 'Carry', icon: 'weight', color: '#F97316', group: 'OBSTACLES' },
    { id: 'ocr_rampe', label: 'Rampe', icon: 'trending-up', color: '#F97316', group: 'OBSTACLES' },
    { id: 'ocr_mur', label: 'Mur', icon: 'wall', color: '#F97316', group: 'OBSTACLES' },
    { id: 'ocr_barbeles', label: aTraduire('Barbelés'), icon: 'arrow-down', color: '#F97316', group: 'OBSTACLES' },
  ],

  // ═══════════════════════════════════════════
  // TRIATHLON
  // ═══════════════════════════════════════════
  triathlon: [
    { id: 'tri_natation', label: 'Natation', icon: 'swim', color: '#3B82F6', group: 'DISCIPLINE' },
    { id: 'tri_velo', label: aTraduire('Vélo'), icon: 'bike', color: '#10B981', group: 'DISCIPLINE' },
    { id: 'tri_course', label: 'Course', icon: 'run', color: '#F59E0B', group: 'DISCIPLINE' },
    { id: 'tri_trans', label: 'Transition', icon: 'swap-horizontal', color: '#8B5CF6', group: 'DISCIPLINE' },
    { id: 'tri_brick', label: aTraduire('Brick (enchaîné)'), icon: 'link', color: '#EC4899', group: 'DISCIPLINE' },
    { id: 'tri_sprint', label: 'Sprint', icon: 'flash', color: '#06B6D4', group: 'FORMAT' },
    { id: 'tri_m', label: 'M / Olympique', icon: 'medal', color: '#3B82F6', group: 'FORMAT' },
    { id: 'tri_half', label: 'Half Ironman', icon: 'trophy', color: '#F97316', group: 'FORMAT' },
    { id: 'tri_iron', label: 'Ironman', icon: 'infinity', color: '#DC2626', group: 'FORMAT' },
  ],

  // ═══════════════════════════════════════════
  // DANSE
  // ═══════════════════════════════════════════
  danse: [
    { id: 'da_classique', label: 'Classique', icon: 'human-female', color: '#EC4899', group: 'STYLE' },
    { id: 'da_contemp', label: 'Contemporain', icon: 'human-handsup', color: '#8B5CF6', group: 'STYLE' },
    { id: 'da_hiphop', label: 'Hip Hop', icon: 'music', color: '#3B82F6', group: 'STYLE' },
    { id: 'da_salsa', label: 'Salsa', icon: 'music-note', color: '#EF4444', group: 'STYLE' },
    { id: 'da_rock', label: 'Rock', icon: 'music', color: '#F59E0B', group: 'STYLE' },
    { id: 'da_afro', label: 'Afro', icon: 'music-note', color: '#10B981', group: 'STYLE' },
    { id: 'da_training', label: aTraduire('Entraînement'), icon: 'dumbbell', color: '#06B6D4', group: 'TYPE' },
    { id: 'da_choreo', label: aTraduire('Chorégraphie'), icon: 'clipboard-text', color: '#F97316', group: 'TYPE' },
    { id: 'da_spectacle', label: 'Spectacle', icon: 'star', color: '#EAB308', group: 'TYPE' },
  ],

  // ═══════════════════════════════════════════
  // GYMNASTIQUE
  // ═══════════════════════════════════════════
  gymnastique: [
    { id: 'gy_sol', label: 'Sol', icon: 'yoga', color: '#10B981', group: 'APPAREIL' },
    { id: 'gy_barres', label: 'Barres', icon: 'minus', color: '#3B82F6', group: 'APPAREIL' },
    { id: 'gy_poutre', label: 'Poutre', icon: 'minus', color: '#8B5CF6', group: 'APPAREIL' },
    { id: 'gy_anneaux', label: 'Anneaux', icon: 'circle-outline', color: '#F59E0B', group: 'APPAREIL' },
    { id: 'gy_cheval', label: aTraduire('Cheval d\'arçons'), icon: 'horse', color: '#EC4899', group: 'APPAREIL' },
    { id: 'gy_saut', label: 'Saut', icon: 'arrow-up-bold', color: '#EF4444', group: 'APPAREIL' },
    { id: 'gy_training', label: aTraduire('Entraînement'), icon: 'dumbbell', color: '#06B6D4', group: 'TYPE' },
    { id: 'gy_souplesse', label: 'Souplesse', icon: 'human-handsup', color: '#14B8A6', group: 'TYPE' },
    { id: 'gy_comp', label: aTraduire('Compétition'), icon: 'trophy', color: '#EAB308', group: 'TYPE' },
  ],

  // ═══════════════════════════════════════════
  // TAEKWONDO
  // ═══════════════════════════════════════════
  taekwondo: [
    { id: 'tk_poomsae', label: 'Poomsae', icon: 'account-group', color: '#10B981', group: 'TYPE' },
    { id: 'tk_combat', label: 'Combat', icon: 'sword-cross', color: '#EF4444', group: 'TYPE' },
    { id: 'tk_tech', label: 'Technique', icon: 'school', color: '#8B5CF6', group: 'TYPE' },
    { id: 'tk_casse', label: 'Casse', icon: 'hand-back-left', color: '#F59E0B', group: 'TYPE' },
    { id: 'tk_cond', label: 'Conditioning', icon: 'fire', color: '#DC2626', group: 'TYPE' },
    { id: 'tk_dollyo', label: 'Dollyo chagi', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'tk_ap', label: 'Ap chagi', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'tk_yop', label: 'Yop chagi', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'tk_naeryeo', label: 'Naeryeo chagi', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'tk_dwi', label: 'Dwi chagi', icon: 'shoe-sneaker', color: '#06B6D4', group: 'KICKS' },
    { id: 'tk_spin', label: 'Spinning Kick', icon: 'rotate-3d', color: '#EC4899', group: 'KICKS' },
  ],

  // ═══════════════════════════════════════════
  // SPORTS COLLECTIFS - ADDITIONNELS
  // ═══════════════════════════════════════════
  handball: [
    { id: 'hb_match', label: 'Match', icon: 'handball', color: '#10B981', group: 'TYPE' },
    { id: 'hb_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'hb_tact', label: 'Tactique', icon: 'strategy', color: '#F59E0B', group: 'TYPE' },
    { id: 'hb_physique', label: 'Physique', icon: 'run', color: '#EF4444', group: 'TYPE' },
    { id: 'hb_tir', label: 'Tirs', icon: 'target', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 'hb_def', label: aTraduire('Défense'), icon: 'shield', color: '#EC4899', group: 'TECHNIQUE' },
  ],

  volleyball: [
    { id: 'vb_match', label: 'Match', icon: 'volleyball', color: '#10B981', group: 'TYPE' },
    { id: 'vb_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'vb_tact', label: 'Tactique', icon: 'strategy', color: '#F59E0B', group: 'TYPE' },
    { id: 'vb_physique', label: 'Physique', icon: 'run', color: '#EF4444', group: 'TYPE' },
    { id: 'vb_service', label: 'Service', icon: 'arrow-up-bold', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 'vb_smash', label: 'Smash', icon: 'arrow-down-bold', color: '#DC2626', group: 'TECHNIQUE' },
    { id: 'vb_bloc', label: 'Bloc', icon: 'shield', color: '#EC4899', group: 'TECHNIQUE' },
    { id: 'vb_recep', label: aTraduire('Réception'), icon: 'hand-back-right', color: '#06B6D4', group: 'TECHNIQUE' },
  ],

  // ═══════════════════════════════════════════
  // SPORTS DE RAQUETTE - ADDITIONNELS
  // ═══════════════════════════════════════════
  golf: [
    { id: 'go_parcours', label: 'Parcours', icon: 'golf', color: '#10B981', group: 'TYPE' },
    { id: 'go_practice', label: 'Practice', icon: 'golf-tee', color: '#3B82F6', group: 'TYPE' },
    { id: 'go_putting', label: 'Putting', icon: 'golf', color: '#8B5CF6', group: 'TYPE' },
    { id: 'go_chipping', label: 'Chipping', icon: 'golf', color: '#F59E0B', group: 'TYPE' },
    { id: 'go_driving', label: 'Driving', icon: 'golf', color: '#EF4444', group: 'TYPE' },
  ],

  squash: [
    { id: 'sq_match', label: 'Match', icon: 'tennis', color: '#10B981', group: 'TYPE' },
    { id: 'sq_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'sq_solo', label: 'Solo / Mur', icon: 'wall', color: '#8B5CF6', group: 'TYPE' },
    { id: 'sq_physique', label: 'Physique', icon: 'run', color: '#EF4444', group: 'TYPE' },
  ],

  tennis_de_table: [
    { id: 'pp_match', label: 'Match', icon: 'table-tennis', color: '#10B981', group: 'TYPE' },
    { id: 'pp_train', label: aTraduire('Entraînement'), icon: 'whistle', color: '#3B82F6', group: 'TYPE' },
    { id: 'pp_service', label: 'Service', icon: 'arrow-up', color: '#8B5CF6', group: 'TECHNIQUE' },
    { id: 'pp_top', label: 'Topspin', icon: 'rotate-right', color: '#F59E0B', group: 'TECHNIQUE' },
    { id: 'pp_bloc', label: 'Bloc', icon: 'shield', color: '#EC4899', group: 'TECHNIQUE' },
  ],
};

// Options par défaut pour les sports sans options spécifiques
export const DEFAULT_OPTIONS: SportOption[] = [
  { id: 'training', label: aTraduire('Entraînement'), icon: 'dumbbell', color: '#3B82F6' },
  { id: 'technique', label: 'Technique', icon: 'school', color: '#8B5CF6' },
  { id: 'match', label: aTraduire('Match/Compétition'), icon: 'trophy', color: '#10B981' },
  { id: 'conditioning', label: 'Conditioning', icon: 'fire', color: '#F59E0B' },
  { id: 'recovery', label: aTraduire('Récupération'), icon: 'sleep', color: '#06B6D4' },
];
