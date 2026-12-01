/**
 * Illustrations Everkinetic adaptées (généré par _propositions/everkinetic_2026-11-01/outils/registre.py, ne pas
 * modifier à la main). Source : github.com/everkinetic/data, commit 446bb9a3, licence CC BY-SA 4.0
 * (assets/exos/everkinetic/LICENSE.md). Adaptation : poses alignées, trait recoloré en bleu nuit, fond transparent.
 * _a position de départ (relaxation), _b position d'arrivée (tension).
 */
import type { ImageSourcePropType } from 'react-native';

/** numéro Everkinetic -> les deux poses */
// 1er décembre 2026 : images retirées de l'app avant les vidéos Gym visual (historique git)
export const IMAGES_EVERKINETIC: Record<string, [ImageSourcePropType, ImageSourcePropType]> = {};

/** demoSlug(nom de la bibliothèque YOROI) -> numéro Everkinetic (même mouvement, même matériel) */
export const CORRESPONDANCE_EVERKINETIC: Record<string, string> = {
  abducteurs_machine: '0156', // Abducteurs Machine
  adducteurs_machine: '0157', // Adducteurs Machine
  barre_au_front_skullcrusher: '0183', // Barre au front (Skullcrusher)
  bicycle_crunches: '0284', // Bicycle Crunches
  box_squat: '0133', // Box Squat
  chest_press_machine: '0066', // Chest Press (Machine)
  close_grip_bench_press: '0049', // Close Grip Bench Press
  cross_body_curl: '0221', // Cross Body Curl
  crunch_inverse: '0287', // Crunch Inversé
  curl_concentre: '0220', // Curl Concentré
  curl_disque: '0241', // Curl Disque
  curl_incline_halteres: '0214', // Curl Incliné (Haltères)
  curl_larry_scott_pupitre: '0239', // Curl Larry Scott (Pupitre)
  curl_machine: '0253', // Curl Machine
  curl_poulie_basse: '0212', // Curl Poulie Basse
  curl_zottman: '0251', // Curl Zottman
  decline_crunch: '0292', // Decline Crunch
  developpe_couche_barre: '0042', // Développé Couché (Barre)
  developpe_couche_halteres: '0055', // Développé Couché (Haltères)
  developpe_decline_barre: '0051', // Développé Décliné (Barre)
  developpe_decline_halteres: '0052', // Développé Décliné (Haltères)
  developpe_incline_barre: '0043', // Développé Incliné (Barre)
  dips_focus_pectoraux: '0054', // Dips (Focus Pectoraux)
  dips_focus_triceps: '0172', // Dips (Focus Triceps)
  drag_curl: '0222', // Drag Curl
  ecartes_a_la_poulie_haute: '0048', // Écartés à la Poulie Haute
  ecartes_couche_halteres: '0056', // Écartés Couché (Haltères)
  ecartes_incline_halteres: '0062', // Écartés Incliné (Haltères)
  elevations_frontales_halteres: '0033', // Élévations Frontales (Haltères)
  extension_haltere_nuque_2_mains: '0198', // Extension Haltère Nuque (2 mains)
  extension_triceps_poulie_barre: '0205', // Extension Triceps Poulie (Barre)
  extension_triceps_poulie_corde: '0206', // Extension Triceps Poulie (Corde)
  extension_triceps_poulie_v_bar: '0207', // Extension Triceps Poulie (V-Bar)
  front_squat: '0138', // Front Squat
  gainage_lateral: '0113', // Gainage Latéral
  good_morning: '0101', // Good Morning
  hyperextensions: '0103', // Hyperextensions
  incline_cable_fly: '0060', // Incline Cable Fly
  inverted_row: '0086', // Inverted Row
  jm_press: '0175', // JM Press
  kickback_triceps_haltere: '0204', // Kickback Triceps (Haltère)
  leg_curl_assis: '0119', // Leg Curl Assis
  leg_curl_couche: '0117', // Leg Curl Couché
  leg_curl_debout: '0120', // Leg Curl Debout
  leg_extension: '0142', // Leg Extension
  leg_press_calf_raise: '0273', // Leg Press Calf Raise
  leg_press_narrow: '0143', // Leg Press (Narrow)
  mollets_a_la_presse: '0273', // Mollets à la Presse
  mollets_assis_machine: '0279', // Mollets Assis (Machine)
  mollets_debout_machine: '0282', // Mollets Debout (Machine)
  oiseau_poulie_basse: '0017', // Oiseau Poulie Basse
  pompes_declinees: '0075', // Pompes Déclinées
  pompes_diamant: '0188', // Pompes Diamant
  prone_incline_curl: '0225', // Prone Incline Curl
  pull_over_haltere: '0079', // Pull Over (Haltère)
  pull_over_poulie_haute: '0092', // Pull Over Poulie Haute
  reverse_grip_pushdown: '0189', // Reverse Grip Pushdown
  rowing_t_bar: '0029', // Rowing T-Bar
  shrugs_barre_trapezes: '0030', // Shrugs Barre (Trapèzes)
  side_bend: '0294', // Side Bend
  single_arm_pushdown: '0166', // Single Arm Pushdown
  smith_machine_squat: '0124', // Smith Machine Squat
  squat_zercher: '0161', // Squat Zercher
  tate_press: '0203', // Tate Press
  tirage_horizontal_seated_row: '0025', // Tirage Horizontal (Seated Row)
  tirage_serre_v_bar: '0096', // Tirage Serré (V-Bar)
  tractions_larges: '0091', // Tractions Larges
  tractions_pronation: '0087', // Tractions (Pronation)
  triceps_machine: '0210', // Triceps Machine
};
