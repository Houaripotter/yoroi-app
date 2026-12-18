/**
 * Vidéos Gym visual des exercices (1er décembre 2026, licence achetée, facture IN021271). Fond blanc, 720p, sans son.
 * Généré depuis la correspondance du catalogue (dossier gv), ne pas modifier à la main. Clé : demoSlug(nom).
 * Dans l’app : les vidéos des exercices des programmes (hors ligne). Les autres : en ligne (videosEnLigne.ts).
 */
import { genreVideos } from './genreVideos';

const LOCALES: Record<string, number> = {
  '002512': require('../../../assets/exercices/videos/gv_002512.mp4'),
  '002712': require('../../../assets/exercices/videos/gv_002712.mp4'),
  '003212': require('../../../assets/exercices/videos/gv_003212.mp4'),
  '004212': require('../../../assets/exercices/videos/gv_004212.mp4'),
  '004312': require('../../../assets/exercices/videos/gv_004312.mp4'),
  '006012': require('../../../assets/exercices/videos/gv_006012.mp4'),
  '008512': require('../../../assets/exercices/videos/gv_008512.mp4'),
  '009112': require('../../../assets/exercices/videos/gv_009112.mp4'),
  '015012': require('../../../assets/exercices/videos/gv_015012.mp4'),
  '017512': require('../../../assets/exercices/videos/gv_017512.mp4'),
  '017812': require('../../../assets/exercices/videos/gv_017812.mp4'),
  '019412': require('../../../assets/exercices/videos/gv_019412.mp4'),
  '020012': require('../../../assets/exercices/videos/gv_020012.mp4'),
  '022712': require('../../../assets/exercices/videos/gv_022712.mp4'),
  '023712': require('../../../assets/exercices/videos/gv_023712.mp4'),
  '025112': require('../../../assets/exercices/videos/gv_025112.mp4'),
  '027612': require('../../../assets/exercices/videos/gv_027612.mp4'),
  '027912': require('../../../assets/exercices/videos/gv_027912.mp4'),
  '028512': require('../../../assets/exercices/videos/gv_028512.mp4'),
  '028912': require('../../../assets/exercices/videos/gv_028912.mp4'),
  '029212': require('../../../assets/exercices/videos/gv_029212.mp4'),
  '030812': require('../../../assets/exercices/videos/gv_030812.mp4'),
  '031312': require('../../../assets/exercices/videos/gv_031312.mp4'),
  '031412': require('../../../assets/exercices/videos/gv_031412.mp4'),
  '031712': require('../../../assets/exercices/videos/gv_031712.mp4'),
  '033412': require('../../../assets/exercices/videos/gv_033412.mp4'),
  '033612': require('../../../assets/exercices/videos/gv_033612.mp4'),
  '037812': require('../../../assets/exercices/videos/gv_037812.mp4'),
  '040512': require('../../../assets/exercices/videos/gv_040512.mp4'),
  '040612': require('../../../assets/exercices/videos/gv_040612.mp4'),
  '044712': require('../../../assets/exercices/videos/gv_044712.mp4'),
  '046312': require('../../../assets/exercices/videos/gv_046312.mp4'),
  '047212': require('../../../assets/exercices/videos/gv_047212.mp4'),
  '048812': require('../../../assets/exercices/videos/gv_048812.mp4'),
  '049912': require('../../../assets/exercices/videos/gv_049912.mp4'),
  '054912': require('../../../assets/exercices/videos/gv_054912.mp4'),
  '056212': require('../../../assets/exercices/videos/gv_056212.mp4'),
  '057712': require('../../../assets/exercices/videos/gv_057712.mp4'),
  '058412': require('../../../assets/exercices/videos/gv_058412.mp4'),
  '058512': require('../../../assets/exercices/videos/gv_058512.mp4'),
  '058612': require('../../../assets/exercices/videos/gv_058612.mp4'),
  '059412': require('../../../assets/exercices/videos/gv_059412.mp4'),
  '059712': require('../../../assets/exercices/videos/gv_059712.mp4'),
  '059912': require('../../../assets/exercices/videos/gv_059912.mp4'),
  '060212': require('../../../assets/exercices/videos/gv_060212.mp4'),
  '060512': require('../../../assets/exercices/videos/gv_060512.mp4'),
  '064312': require('../../../assets/exercices/videos/gv_064312.mp4'),
  '065212': require('../../../assets/exercices/videos/gv_065212.mp4'),
  '066212': require('../../../assets/exercices/videos/gv_066212.mp4'),
  '071512': require('../../../assets/exercices/videos/gv_071512.mp4'),
  '073912': require('../../../assets/exercices/videos/gv_073912.mp4'),
  '081112': require('../../../assets/exercices/videos/gv_081112.mp4'),
  '081412': require('../../../assets/exercices/videos/gv_081412.mp4'),
  '085712': require('../../../assets/exercices/videos/gv_085712.mp4'),
  '085912': require('../../../assets/exercices/videos/gv_085912.mp4'),
  '086012': require('../../../assets/exercices/videos/gv_086012.mp4'),
  '086112': require('../../../assets/exercices/videos/gv_086112.mp4'),
  '086812': require('../../../assets/exercices/videos/gv_086812.mp4'),
  '087212': require('../../../assets/exercices/videos/gv_087212.mp4'),
  '1015012': require('../../../assets/exercices/videos/gv_1015012.mp4'),
  '103012': require('../../../assets/exercices/videos/gv_103012.mp4'),
  '105312': require('../../../assets/exercices/videos/gv_105312.mp4'),
  '105912': require('../../../assets/exercices/videos/gv_105912.mp4'),
  '106012': require('../../../assets/exercices/videos/gv_106012.mp4'),
  '1078912': require('../../../assets/exercices/videos/gv_1078912.mp4'),
  '116012': require('../../../assets/exercices/videos/gv_116012.mp4'),
  '116212': require('../../../assets/exercices/videos/gv_116212.mp4'),
  '116312': require('../../../assets/exercices/videos/gv_116312.mp4'),
  '1184312': require('../../../assets/exercices/videos/gv_1184312.mp4'),
  '120012': require('../../../assets/exercices/videos/gv_120012.mp4'),
  '124112': require('../../../assets/exercices/videos/gv_124112.mp4'),
  '124612': require('../../../assets/exercices/videos/gv_124612.mp4'),
  '132612': require('../../../assets/exercices/videos/gv_132612.mp4'),
  '138412': require('../../../assets/exercices/videos/gv_138412.mp4'),
  '139812': require('../../../assets/exercices/videos/gv_139812.mp4'),
  '139912': require('../../../assets/exercices/videos/gv_139912.mp4'),
  '145912': require('../../../assets/exercices/videos/gv_145912.mp4'),
  '146012': require('../../../assets/exercices/videos/gv_146012.mp4'),
  '176012': require('../../../assets/exercices/videos/gv_176012.mp4'),
  '177512': require('../../../assets/exercices/videos/gv_177512.mp4'),
  '181012': require('../../../assets/exercices/videos/gv_181012.mp4'),
  '186512': require('../../../assets/exercices/videos/gv_186512.mp4'),
  '190212': require('../../../assets/exercices/videos/gv_190212.mp4'),
  '194312': require('../../../assets/exercices/videos/gv_194312.mp4'),
  '198012': require('../../../assets/exercices/videos/gv_198012.mp4'),
  '207112': require('../../../assets/exercices/videos/gv_207112.mp4'),
  '207212': require('../../../assets/exercices/videos/gv_207212.mp4'),
  '213312': require('../../../assets/exercices/videos/gv_213312.mp4'),
  '218812': require('../../../assets/exercices/videos/gv_218812.mp4'),
  '228812': require('../../../assets/exercices/videos/gv_228812.mp4'),
  '236812': require('../../../assets/exercices/videos/gv_236812.mp4'),
  '261612': require('../../../assets/exercices/videos/gv_261612.mp4'),
  '279012': require('../../../assets/exercices/videos/gv_279012.mp4'),
  '291012': require('../../../assets/exercices/videos/gv_291012.mp4'),
  '292112': require('../../../assets/exercices/videos/gv_292112.mp4'),
  '298212': require('../../../assets/exercices/videos/gv_298212.mp4'),
  '353312': require('../../../assets/exercices/videos/gv_353312.mp4'),
  '392812': require('../../../assets/exercices/videos/gv_392812.mp4'),
  '438312': require('../../../assets/exercices/videos/gv_438312.mp4'),
  '458012': require('../../../assets/exercices/videos/gv_458012.mp4'),
  '460112': require('../../../assets/exercices/videos/gv_460112.mp4'),
  '496512': require('../../../assets/exercices/videos/gv_496512.mp4'),
  '505512': require('../../../assets/exercices/videos/gv_505512.mp4'),
  '514412': require('../../../assets/exercices/videos/gv_514412.mp4'),
  '514512': require('../../../assets/exercices/videos/gv_514512.mp4'),
  '516112': require('../../../assets/exercices/videos/gv_516112.mp4'),
  '565612': require('../../../assets/exercices/videos/gv_565612.mp4'),
  '581212': require('../../../assets/exercices/videos/gv_581212.mp4'),
  '660712': require('../../../assets/exercices/videos/gv_660712.mp4'),
  '738112': require('../../../assets/exercices/videos/gv_738112.mp4'),
  '755312': require('../../../assets/exercices/videos/gv_755312.mp4'),
  '769412': require('../../../assets/exercices/videos/gv_769412.mp4'),
  '774612': require('../../../assets/exercices/videos/gv_774612.mp4'),
  '809412': require('../../../assets/exercices/videos/gv_809412.mp4'),
  '967312': require('../../../assets/exercices/videos/gv_967312.mp4'),
};

/** demoSlug(nom) -> identifiant Gym visual */
const EXO: Record<string, string> = {
  // 1er décembre 2026, vérification complète : vidéos exactes retrouvées dans le pack
  'guillotine_press': '004512',
  'stiff_leg_deadlift': '154312',
  'sdt_jambes_tendues': '154312',
  'one_arm_push_up': '072512',
  // 7 décembre 2026 (audit) : deux vidéos déjà achetées qui n'étaient reliées à aucun exercice
  'rowing_debout_poulie': '024612',
  'rowing_penche_elastique': '389912',
  'developpe_debout_disque': '122512',
  // « Rowing Penché (Haltère) » (deux mains) : 029312 (lot 4, plus bas). 029212 est le rowing un bras sur banc, déjà relié
  // 1er décembre 2026 : la marche inclinée (cardio de fin de séance), vidéo en ligne
  'marche_inclinee_sur_tapis': '366612',
  'marche_inclinee_matrix': '366612',
  '1000m_rameur': '116112',
  '1000m_skierg': '214212',
  '100_wall_balls': '516112',
  '100m_sandbag_lunges': '1131412',
  '1km_run_hyrox': '068512',
  '200m_farmers_carry': '213312',
  '50m_sled_pull': '993912',
  '50m_sled_push': '442812',
  '80m_burpee_broad_jumps': '996712',
  '90_90_hip_switch': '455512',
  'ab_machine': '185712',
  'ab_rollout': '085712',
  'abducteurs_machine': '059712',
  'abduction_hanche_elastique': '403112',
  'adducteurs_machine': '059812',
  'air_squat': '119712', // Bodyweight Squat (male) (18 décembre 2026 : vidéo exacte du lot 4, avant 480512)
  'anderson_squat': '570112',
  'archer_push_ups': '329412',
  'arm_circles': '390512',
  'arnold_press': '213712',
  'assault_bike': '389312',
  'assault_bike_airbike': '389312',
  'assault_bike_cal': '389312',
  'b_stance_hip_thrust': '547612',
  'b_stance_rdl': '475712',
  'back_lever_hold': '329712',
  'banc_a_lombaires': '048812',
  'band_assisted_dip': '420512',
  'band_assisted_nordic_curl': '420412',
  'band_assisted_pull_up': '299712',
  'band_pull_apart': '150312',
  'banded_walks': '660712',
  'bar_muscle_up': '063112',
  'barbell_muscle_clean': '507512',
  'barbell_step_ups': '011412',
  'barre_au_front_skullcrusher': '006012',
  'battle_ropes': '012812',
  'bear_crawl': '336012',
  'belt_squat': '295012',
  'bench_press_pause': '501312',
  'bicycle_crunches': '621112',
  'bird_dog': '124112',
  'block_pull': '007412',
  'bob_and_weave': '673012',
  'bottoms_up_press_kettlebell': '373612',
  'box_jumps': '496512',
  'box_jumps_hiit': '496512',
  'box_squat': '496212',
  'bradford_press': '010512',
  'burpee_box_jumps': '870412',
  'burpees': '116012',
  'burpees_hiit': '116012',
  'bus_driver': '1120112',
  'cable_crossover': '015512',
  'cable_crunch': '017512',
  'cable_curl': '086812',
  'cable_lateral_raise': '017812',
  'cable_overhead_extension': '019412',
  'cable_pull_through': '120612',
  'captain_chair': '428712',
  'chat_vache': '458012',
  'chest_press_incline_machine': '129912',
  'chest_press_machine': '057712',
  'chest_supported_row': '032712',
  'cheville_genou_au_mur': '671212',
  'chop_poulie_a_genoux': '758412',
  'clamshells': '487012',
  'clean_high_pull': '570512',
  'clean_jerk': '519012',
  'clean_pull': '151712',
  'close_grip_bench_press': '003012',
  'cluster_clean_thruster': '519212',
  'combinaisons_1_2': '390912',
  'combinaisons_1_2_3': '1044012',
  'combinaisons_1_2_3_2': '1044012',
  'copenhagen_plank': '177512',
  'corde_a_sauter': '261212',
  'corde_a_sauter_rounds': '261212',
  'corde_a_sauter_speed': '261212',
  'cou_extension_couche_disque': '104212',
  'cou_flexion_couche_disque': '104312',
  'cou_isometrique_4_directions': '514512',
  'couch_stretch': '455712',
  'course_tapis_matrix': '068412',
  'crochet_hook': '227112',
  'cross_body_curl': '029812',
  'cross_technique': '227312',
  'crunch_abdominal': '027412',
  'crunch_inverse': '087212',
  'crunch_machine': '145212',
  'crunch_poulie_haute': '017512',
  'cuban_press': '1100412',
  'curl_21s': '546912',
  'curl_barre_droite': '003112',
  'curl_barre_ez': '044712',
  'curl_biceps_elastique': '406312',
  'curl_biceps_sangles_trx': '592612',
  'curl_concentre': '029712',
  'curl_disque': '669812',
  'curl_halteres_alterne': '028512',
  'curl_halteres_simultane': '039112',
  'curl_incline_halteres': '031712',
  'curl_larry_scott_pupitre': '007012',
  'curl_machine': '057512',
  'curl_marteau_hammer': '031312',
  'curl_poignets_flexion': '557912',
  'curl_poulie_basse': '086812',
  'curl_poulie_haute_spider': '163612',
  'curl_zottman': '043912',
  'curtsy_lunges': '515012',
  'cyclist_squat': '757712',
  'dead_bug': '027612',
  'dead_hang': '505512',
  'deadlift_roumain': '008512',
  'deadlift_souleve_de_terre': '003212',
  'deadlift_sumo': '011712',
  'decline_crunch': '027712',
  'deficit_deadlift': '570212',
  'deficit_hspu': '047112',
  'developpe_couche_barre': '002512',
  'developpe_couche_halteres': '028912',
  'developpe_couche_smith': '074812',
  'developpe_decline_barre': '003312',
  'developpe_decline_halteres': '030112',
  'developpe_epaules_elastique': '520512',
  'developpe_epaules_kettlebell': '995712',
  'developpe_epaules_smith': '122412',
  'developpe_halteres_assis': '040512',
  'developpe_halteres_debout': '042612',
  'developpe_incline_barre': '004712',
  'developpe_incline_halteres': '031412',
  'developpe_incline_smith': '075712',
  'developpe_militaire_assis': '009112',
  'developpe_militaire_barre': '116212',
  'developpe_poitrine_elastique': '378012',
  'developpe_serre_smith': '075112',
  'devil_press': '416412',
  'diamond_push_ups': '028312',
  'dips_banc': '139912',
  'dips_focus_pectoraux': '025112',
  'dips_focus_triceps': '081412',
  'dips_lestes': '175512',
  'donkey_calf_raise': '028412',
  'donkey_kicks': '1212012', // Donkey Kickback (male) (18 décembre 2026 : vidéo exacte du lot 4, avant 603812)
  'double_jab': '672812',
  'double_leg_stretch': '1137712',
  'double_unders': '516812', // 15 décembre 2026 : Double Under Jump Rope
  'drag_curl': '163212',
  'dragon_flag': '498212',
  'dumbbell_clean_jerk': '340012',
  'dumbbell_snatch': '388812',
  'ecartes_a_la_poulie_basse': '017912',
  'ecartes_a_la_poulie_haute': '022712',
  'ecartes_couche_halteres': '030812',
  'ecartes_incline_halteres': '031912',
  'elevations_frontales_barre': '004112',
  'elevations_frontales_halteres': '031012',
  'elevations_laterales_elastique': '150812',
  'elevations_laterales_halteres': '033412',
  'elevations_laterales_machine': '058412',
  'elevations_laterales_poulie': '017812',
  'etirement_adducteurs_jambes_ecartees': '190212',
  'etirement_epaule_bras_croise': '198012',
  'etirement_fente_basse': '105312',
  'etirement_fessier_allonge': '769412',
  'etirement_ischios_allonge': '1184312',
  'etirement_ischios_assis': '738112',
  'etirement_mollet_au_mur': '139812',
  'etirement_papillon': '967312',
  'etirement_pectoral_au_mur': '755312',
  'etirement_pigeon': '194312',
  'etirement_quadriceps_debout': '105912',
  'etirement_triceps': '064312',
  'extension_haltere_nuque': '043012',
  'extension_haltere_nuque_2_mains': '218812',
  'extension_poignets': '279012',
  'extension_triceps_elastique': '393912',
  'extension_triceps_poulie_barre': '020112',
  'extension_triceps_poulie_corde': '020012',
  'extension_triceps_poulie_v_bar': '024112',
  'extension_triceps_sangles_trx': '587612',
  'face_pull': '565612',
  'face_pull_elastique': '560712',
  'face_pull_sangles_trx': '1138012',
  'facepull_poulie': '565612',
  'fallout_sangles_trx': '080512',
  'farmer_walk': '213312',
  'fentes_arriere': '581212',
  'fentes_avant_halteres': '033612',
  'fentes_avant_kettlebell': '357412',
  'fentes_bulgares': '353312',
  'fentes_marchees': '146012',
  'figure_8_kettlebell': '053212',
  'fire_hydrants': '737512',
  'floor_press_halteres': '366812', // 15 décembre 2026 : Dumbbell Lying on Floor Chest Press : les deux bras, 298212 est alterné
  'foam_rolling': '294712',
  'french_press': '622112',
  'frog_pump': '318212',
  'front_lever_hold': '1079312',
  'front_rack_lunge': '339912',
  'front_squat': '004212',
  'front_squat_crossfit': '004212',
  'front_squat_kettlebell': '053312',
  'gainage_dynamique': '393012',
  'gainage_lateral': '071512',
  'gainage_planche': '046312',
  'genoux_poitrine': '181012',
  'ghd_hip_extensions': '547112',
  'ghd_sit_ups': '476312',
  'glute_bridge': '247112', // 15 décembre 2026 : Glute Bridge Two Legs on Floor (version femme, seule filmée au sol) : 352312 a les pieds sur un banc
  'glute_ham_raise': '489012',
  'goblet_squat': '176012',
  'goblet_squat_kettlebell': '053412',
  'good_morning': '004412',
  'good_morning_elastique': '151312',
  'gripper_hand_grip': '228812',
  'hack_squat': '074312',
  'hack_squat_inverse': '158312',
  'halo_kettlebell': '833112',
  'handstand_atr': '330212',
  'handstand_push_ups': '047112',
  'handstand_push_ups_kipping': '047112',
  'handstand_push_ups_strict': '047112',
  'handstand_walk': '437612',
  'hang_clean': '152012',
  'hang_clean_kettlebell': '053512',
  'hang_snatch': '152212',
  'hang_squat_clean': '152012',
  'hang_squat_snatch': '152212',
  'hanging_knee_raise': '981912',
  'helms_row': '1099412',
  'hex_press': '800012',
  'high_knees': '370112',
  'hip_circles': '428612',
  'hip_hinge_machine': '228612',
  'hip_thrust_barre': '106012',
  'hip_thrust_machine': '1078912',
  'hip_thrust_poids_corps': '207212',
  'hollow_hold': '124612',
  'hspu_wall': '047112',
  'human_flag_drapeau': '330312',
  'hyperextensions': '048812',
  'inchworm': '147112',
  'incline_cable_fly': '017112',
  'incline_push_up': '049312',
  'inverted_row': '049912',
  'jab_technique': '227212',
  'jefferson_deadlift': '005112',
  'jm_press': '986012',
  'jump_lunges': '344012',
  'jump_squats': '051412',
  'jumping_jacks': '309412',
  'kas_glute_bridge': '1083212',
  'kb_clean': '454212',
  'kb_snatch': '746812',
  'kettlebell_swings': '054912',
  'kick_back_machine': '660112',
  'kickback_fessier_elastique': '390312',
  'kickback_triceps_haltere': '033312',
  'kickback_triceps_poulie': '086012',
  'kipping_toes_to_bar': '389112',
  'knee_plank': '323812',
  'knee_push_up': '321112',
  'kroc_row': '1032912',
  'l_pull_up': '341812',
  'l_sit': '1079512',
  'landmine_press': '507412',
  'landmine_press_epaules': '507412',
  'landmine_rotation': '056212',
  'larsen_press': '627012',
  'lateral_band_walk': '660712',
  'lead_hook': '227112',
  'lead_uppercut': '227512',
  'leaning_lateral_raise': '388012',
  'leg_curl_assis': '059912',
  'leg_curl_couche': '058612',
  'leg_curl_debout': '154712',
  'leg_extension': '058512',
  'leg_extension_single': '157112',
  'leg_press_calf_raise': '233512',
  'leg_press_narrow': '073912',
  'leg_press_wide': '074012',
  'leg_swings': '350212',
  'legless_rope_climb': '068012',
  'long_lever_plank': '046312',
  'low_row_machine': '135012',
  'lu_raises': '1011412',
  'lying_leg_curl_single': '159012',
  'machine_lateral_raise': '058412',
  'marche_inclinee': '366612',
  'meadows_row': '403812',
  'meadows_row_landmine': '403812',
  'medicine_ball_chest_pass': '514412',
  'medicine_ball_rotational_throw': '438312',
  'mollets_a_la_presse': '233512',
  'mollets_assis_machine': '059412',
  'mollets_debout_machine': '060512',
  'mollets_halteres_debout': '041712',
  'mollets_smith': '077312',
  'mollets_unilateral': '138412',
  'monster_walk': '062812',
  'mountain_climbers': '063012',
  'mountain_climbers_hiit': '063012',
  'muscle_up': '063112',
  'muscle_ups_bar': '063112',
  'muscle_ups_ring': '063112',
  'negative_pull_up': '738512',
  'nordic_curl': '774612',
  'oiseau_halteres_rear_delts': '037812',
  'oiseau_machine_reverse_pec_deck': '060212',
  'oiseau_poulie_basse': '391412',
  'one_arm_pull_up': '751712',
  'overhead_extension_poulie': '019412',
  'overhead_squat': '006912',
  'overhead_triceps_extension': '218812',
  'overhead_walking_lunge': '507612',
  'pallof_press': '120212', // 15 décembre 2026 : Cable horizontal Pallof Press : le Pallof Press des programmes se tend, il ne se tient pas
  'pallof_press_elastique': '424012',
  'pause_squat': '501712',
  'pec_deck_butterfly': '103012',
  'pendulum_squat': '495112',
  'pike_push_ups': '292112',
  'pike_sangles_trx': '727412',
  'pilates_hundred': '618312',
  'pilates_roll_up': '869612',
  'pin_squat': '570112',
  'pistol_squat': '298412',
  'pistols': '298412',
  'planche_hold': '329912',
  'plate_pinch': '104412',
  'plyo_push_ups': '130612', // Plyo Push-up (18 décembre 2026 : vidéo exacte du lot 4, avant 127312)
  'pogo_jumps': '907012',
  'pompes_declinees': '027912',
  'pompes_diamant': '028312',
  'pompes_poids_du_corps': '066212',
  'pompes_sangles_trx': '080612',
  'power_clean': '064812', // Power Clean (18 décembre 2026 : vidéo exacte du lot 4, avant 528512)
  'power_snatch': '153012',
  'presse_a_cuisses': '073912',
  'presse_a_cuisses_pieds_bas': '073912',
  'presse_a_cuisses_pieds_hauts': '073912',
  'presse_unilaterale': '142512',
  'prone_incline_curl': '162812',
  'prone_t_raise': '322512',
  'prone_w_raise': '1164812',
  'prone_y_raise': '635012', // 15 décembre 2026 : Lying Prone Y Raise : allongé au sol, 624512 est aux anneaux
  'pull_over_haltere': '037512',
  'pull_over_poulie_haute': '023712',
  'pull_ups_kipping': '065212',
  'push_jerk': '438912',
  'push_press': '120012',
  'rack_pull': '007412',
  'rameur': '116112',
  'rameur_concept2': '116112',
  'rear_hook': '317112',
  'rear_uppercut': '227412',
  'releve_de_jambes_banc': '116312',
  'releve_de_jambes_sol': '116312',
  'releve_de_jambes_suspendu': '047212',
  'reverse_curl_avant_bras': '008012',
  'reverse_grip_pushdown': '020712',
  'reverse_lunges': '581212',
  'ring_dips': '067712',
  'ring_muscle_up': '063112',
  'ring_row': '765512',
  'rkc_plank': '046312',
  'romanian_deadlift_halteres': '145912',
  'rope_climb': '068012',
  'rope_climb_legless': '068012',
  'rotation_externe_elastique': '809412',
  'rotation_thoracique_allonge': '460112',
  'roulette_abdos_abs_wheel': '085712',
  'row_cal': '116112',
  'rowing_barre_bent_over': '002712',
  'rowing_elastique': '389612',
  'rowing_haltere_one_arm': '029212',
  'rowing_kettlebell': '054112',
  'rowing_pendlay': '301712',
  'rowing_sangles_trx': '080812',
  'rowing_smith': '135912',
  'rowing_t_bar': '134912',
  'running_crossfit': '068512',
  'russian_twist': '068712',
  'russian_twist_leste': '068712',
  'safety_bar_squat': '421812',
  'salutation_au_soleil': '1157312',
  'saw': '286112',
  'scapula_push_up': '302112',
  'scott_press': '239712',
  'seal_row': '004912',
  'seated_calf_raise': '059412',
  'seated_forward_fold': '521912',
  'seated_leg_curl': '059912',
  'shoulder_press_machine': '231812',
  'shrimp_squat': '582912',
  'shrugs_barre_trapezes': '009512',
  'shrugs_halteres_trapezes': '040612',
  'shrugs_smith': '076712',
  'side_bend': '040712', // Dumbbell Side Bend (18 décembre 2026 : vidéo exacte du lot 4, avant 000212)
  'single_arm_lat_pulldown': '356312',
  'single_arm_pushdown': '172312',
  'single_leg_calf_raise': '505212',
  'single_leg_deadlift': '392812',
  'single_leg_deadlift_kettlebell': '618712',
  'single_leg_hip_thrust': '207112',
  'single_leg_press': '673412',
  'single_leg_stretch': '430912',
  'sit_ups': '000112',
  'skater_jump': '336112',
  'skierg': '214212',
  'skierg_cal': '214212',
  'skierg_pm5': '214212',
  'skin_the_cat': '1089112',
  'skullcrusher_halteres': '035112',
  'slam_ball': '135412', // Medicine Ball Overhead Slam (18 décembre 2026 : vidéo exacte du lot 4, avant 653012)
  'slider_leg_curl': '339512',
  'smith_machine_hip_thrust': '311012',
  'smith_machine_squat': '077012',
  'snatch': '153312',
  'snatch_balance': '153412',
  'snatch_grip_deadlift': '723812',
  'snatch_high_pull': '518912',
  'snatch_pull': '077612',
  'souleve_de_terre_kettlebell': '332212',
  'spider_curl': '162812',
  'spinal_twist': '149112',
  'spine_stretch': '136312',
  'spinning_back_kick': '231012',
  'spinning_hook_kick': '230612',
  'split_jerk': '153812',
  'split_squat': '236812',
  'split_squat_smith': '076912',
  'spoto_press': '501312',
  'sprint_100m': '521612',
  'sprint_200m': '521612',
  'sprint_400m': '521612',
  'sprint_intervalles_tapis': '521612',
  'sprint_intervals': '521612',
  'squat_barre_basse': '143512',
  'squat_barre_haute': '143612',
  'squat_barre_libre': '004312',
  'squat_bulgare': '353312',
  'squat_clean': '528712',
  'squat_profond_tenu': '1029212',
  'squat_sac_leste_bear_hug': '1038412',
  'squat_sissy': '148912',
  'squat_snatch': '153312',
  'squat_zercher': '154512',
  'stairmaster_escaliers': '1172812',
  'standing_broad_jump': '745612', // 15 décembre 2026 : Broad Long Jump : un saut, 996712 en enchaîne trois
  'standing_calf_raise': '060512',
  'step_up_halteres': '043112',
  'straddle_planche': '329812',
  'straight_arm_pulldown': '023812', // Cable Straight Arm Pulldown (18 décembre 2026 : vidéo exacte du lot 4, avant 023712)
  'strict_muscle_up': '063112',
  'strict_ring_dip': '067712',
  'strict_toes_to_bar': '389112',
  'suitcase_carry': '291012',
  'sumo_deadlift': '011712',
  'sumo_deadlift_high_pull': '119912',
  'sumo_high_pull_kettlebell': '054812',
  'svend_press': '122512',
  'swiss_ball_leg_curl': '503612',
  'tapis_de_course': '068412',
  'tate_press': '043612',
  'teaser': '882512',
  'tenue_trap_bar': '291212',
  'thruster': '330512',
  'thruster_kettlebell': '055012',
  'tibialis_raise': '980312',
  'tirage_horizontal_seated_row': '086112',
  'tirage_horizontal_unilateral': '120512',
  'tirage_menton_smith': '077512',
  'tirage_menton_upright_row': '012012',
  'tirage_nuque': '020512',
  'tirage_poitrine_lat_pulldown': '015012',
  'tirage_serre_v_bar': '261612',
  'tirage_vertical_elastique': '097412',
  'toes_to_bar': '389112',
  'tractions_larges': '142912',
  'tractions_lestees': '084112',
  'tractions_neutres': '186512',
  'tractions_pronation': '065212',
  'tractions_supination': '132612',
  'trap_bar_deadlift': '081112',
  'traversee_de_disques_pince': '104412',
  'triceps_machine': '060712',
  'tuck_front_lever': '904312',
  'tuck_jumps': '370612',
  'tuck_planche': '751112',
  'turkish_get_up': '055112',
  'uppercut': '227412',
  'v_sit': '504612',
  'v_ups': '362212',
  'vario_technogym': '214112',
  'velo_de_biking_spinning': '213812',
  'velo_elliptique': '214112',
  'velo_statique_technogym': '213812',
  'viking_press': '885012',
  'waiter_curl': '520112',
  'wall_balls': '516112',
  'wall_sit': '755712',
  'wall_walk': '523412',
  'warrior_sequence': '797112',
  'weighted_plank': '046312',
  'windmill_kettlebell': '055412',
  'windshield_wipers': '670512',
  'woodchop_poulie': '802312',
  'world_s_greatest_stretch': '463312',
  'wrist_roller': '085912',
  'y_raise_sangles_trx': '950812',
  'y_raises': '624512',
  'z_press': '486612',
  // 15 décembre 2026 : vidéos déjà achetées reliées à l’exercice existant qui fait exactement ce mouvement
  'flexions_du_cou_en_position_couchee': '1016612', // Lying Neck Flexion
  'split_squat_bulgare_haltere': '229012', // Dumbbell Bulgarian Split Squat (version femme, seule filmée)
  'tirage_a_genoux_elastique': '090512', // Band Kneeling Pulldown (version femme, seule filmée)
  'chest_press_convergent_machine': '057712', // Lever Chest Press (Converging Chest Press des salles)
  'developpe_epaules_machine_a_disques': '231812', // Lever Shoulder Press (plate loaded)
  'coup_de_pied_arriere_machine': '1077712', // Lever Pure Rear Kick (male) (18 décembre 2026 : vidéo exacte du lot 4, avant 660112)
  'ecarte_machine': '103012', // Lever Pec Deck Fly
  'curl_pupitre_machine': '057512', // Lever Biceps Curl
  // 15 décembre 2026 : exercices ajoutés à la bibliothèque pour une vidéo déjà achetée
  'pallof_press_isometrique': '1015012', // Standing Isometric Pallof Press Hold
  'pont_fessier_pieds_sur_banc': '352312', // Glute Bridge Two Legs on Bench
  'floor_press_alterne_halteres': '298212', // Dumbbell Alternating Floor Press
  'triple_broad_jump': '996712', // Triple Broad Jump
  'ecartes_a_la_poulie_mi_hauteur': '018812', // Cable Middle Fly
  'extension_poignets_elastique': '099412', // Band Reverse Wrist Curl
  'etirement_pectoral_dans_un_coin': '178112', // Coner Wall Chest Stretch
  'curl_alterne_elastique': '096812', // Band alternating biceps curl
  'pushdown_triceps_elastique': '468812', // Resistance Band Triceps Pushdown
  'kickback_fessier_debout_elastique': '679812', // Resistance Band Standing Balance Glute Kickback (female)
  'curl_biceps_un_bras_sangles_trx': '592712', // Suspender One Arm Biceps Curl
  'developpe_epaules_assis_smith': '076512', // Smith Seated Shoulder Press
  'tractions_a_la_corde': '1171412', // Bodyweight Rope Pull-up
  'developpe_alterne_kettlebell': '052012', // Kettlebell Alternating Press
  'z_press_un_bras_haltere': '1150512', // Dumbbell Single Arm Z Press (female)
  'developpe_epaules_assis_elastique': '312212', // Resistance Band Seated Shoulder Press
  'foam_roller_pectoraux': '294812', // Roll Pec Foam Rolling
  'foam_roller_grand_dorsal': '294912', // Roll Lat Foam Rolling
  'foam_roller_extension_thoracique': '1196812', // Foam Roll Thoracic Extension
  'kick_back_poulie_a_genoux': '808812', // Cable Kneeling Glute Kickback
  'etirement_papillon_penche_en_avant': '966412', // Butterfly Forward Leaning
  // 18 décembre 2026 : lot 4 Gym visual (520 vidéos, en ligne), reliées à l’exercice de l’app qui fait exactement ce mouvement
  'child_pose': '505312', // Child Pose (male)
  'biceps_wall_stretch': '824112', // Standing Chest and Biceps Stretch against Wall (female), version femme, seule filmée
  'dragonfly': '405812', // Leg Raise Dragon Flag
  'battements_de_jambes': '045912', // Flutter Kicks
  'touchers_de_talons': '000612', // Alternate Heel Touchers
  'hollow_rock': '564912', // Hollow Rock (male)
  'sit_up_jackknife': '050712', // Jackknife Sit Up
  'rotation_buste_machine': '145312', // Lever Seated Twist
  'releve_de_genoux_allonge': '819412', // Lying Knee Raise (male)
  'crunch_oblique': '435412', // Alternate Oblique Crunch
  'releve_de_jambe_barres_paralleles': '082612', // Vertical Leg Raise (on parallel bars)
  'touchers_d_epaule_gainage': '527312', // Plank Shoulder Tap
  'abdos_ciseaux': '550812', // Lying Vertical Scissors on Floor
  'spiderman': '487912', // Spiderman Plank
  'toucher_orteils': '527512', // Lying Toe Touch
  'crunch_leste': '083212', // Weighted Crunch
  'crunch_decline_leste': '213012', // Weighted decline crunch
  'sit_up_leste': '475612', // Dumbbell Sit-up
  'curl_poignets_paumes_vers_le_haut_assis': '012612', // Barbell Wrist Curl
  'curl_marteau_elastique': '461912', // Band Standing Hammer Curl
  'curl_araignee_barre': '045412', // EZ-Barbell Spider Curl
  'bayesian_curl': '483812', // Cable Unilateral Biceps Curl (Bayesian Curl)
  'curl_un_bras_poulie': '019012', // Cable One Arm Curl
  'curl_poulie_basse_corde': '1126112', // Cable Standing Biceps Curl (rope attachment) (VERSION 3)
  'burpee_par_dessus_la_barre': '1018112', // Burpee Over the Bar (male)
  'burpee_saut_en_longueur': '518712', // Burpee Long Jump with Push-up (male)
  'epaule_developpe': '002812', // Barbell Clean and Press
  'squat_developpe_barre_t': '297612', // Landmine Squat and Press
  'extension_du_cou_en_position_couchee': '1016412', // Lying Neck Extension
  'traction_supination_assiste': '057212', // Lever Assisted Chin-up
  'traction_assistee': '001712', // Assisted Pull-up
  'souleve_de_terre_elastique': '461812', // Band Deadlift
  'tirage_poitrine_prise_inversee_poulie': '1161112', // Cable Twin Handle Reverse Grip Lat Pulldown
  'rowing_poulie_assis_prise_en_v': '018012', // Cable Low Seated Row
  'rowing_poulie_assis_prise_large': '021812', // Cable Seated Wide grip Row
  'rowing_barre_t_buste_appuye': '119412', // Lever Lying T-bar Row
  'souleve_de_terre_haltere': '030012', // Dumbbell Deadlift
  'renegade_row_haltere': '298012', // Dumbbell Renegade Row
  'seal_row_haltere': '1057212', // Dumbbell Lying Seal Row on Rack
  'tractions_sternum_gironda': '046612', // Sternum Pull-up (Gironda)
  'rowing_gorille_kettlebell': '723012', // Kettlebell Gorilla Row (male)
  'rowing_landmine_barre': '320012', // Landmine Bent over Row with V-bar (plate loaded)
  'extension_dos_machine': '057312', // Lever Back Extension
  'tirage_vertical_machine_convergente': '717912', // Lever Cross Lat Pulldown (VERSION 2) (male)
  'tirage_bas_iso_lateral': '421412', // Lever Low Row (plate loaded)
  'tirage_poitrine_machine': '187012', // Lever Lateral Pulldown (plate loaded)
  'pull_over_machine': '228512', // Lever Pullover (plate loaded)
  'traction_verticale_machine': '057912', // Lever Front Pulldown
  'tractions_scapulaires': '1101512', // Scapular Pull-up (VERSION 2)
  'souleve_de_terre_smith': '075212', // Smith Deadlift
  'superman': '343612', // Superman (male)
  'tractions_supination_leste': '410212', // Weighted Chin-up (male)
  'extension_dos_hyperextension_lestee': '503512', // Weighted Hyperextension
  'sauts_de_grenouille': '1016512', // Frog Jump
  'box_jump_lateral': '1082712', // Lateral Box Jump (male)
  'pont_fessier_barre': '296412', // Barbell Glute Bridge (hands on bar)
  'abduction_hanche_poulie': '304812', // Cable hip abduction (version 2) (male)
  'adduction_hanche_poulie': '016812', // Cable Hip Adduction
  'fentes_croisees_haltere': '866412', // Dumbbell Curtsey Lunge (male)
  'releve_de_bassin_haltere': '474212', // Dumbbell Hip Thrust
  'releve_de_bassin_une_jambe_haltere': '807512', // Dumbbell Single Leg Hip Thrust
  'hyperextension_inversee': '059312', // Lever Reverse Hyperextension (plate loaded)
  'releves_de_jambe_lateraux': '405112', // Side Lying Leg Raise
  'barbell_muscle_snatch': '152612', // Barbell Muscle Snatch
  'souleve_de_terre_roumain_une_jambe_barre': '175612', // Barbell Single Leg Deadlift
  'souleve_de_terre_roumain_smith': '159712', // Smith Stiff Legged Deadlift
  'spanish_squat': '1214312', // Band Supported Squat (Spanish Squat) (male)
  'squat_elastique': '100412', // Band Squat
  'split_squat_bulgare_barre': '009912', // Barbell Single Leg Split Squat
  'hack_squat_barre': '004612', // Barbell Hack Squat
  'fentes_barre': '005412', // Barbell Lunge
  'fentes_inversees_barre': '007812', // Barbell Rear Lunge
  'squat_sumo_barre': '106312', // Barbell sumo squat
  'fentes': '495012', // Bodyweight Forward Lunge (Smaller Stance Upright Torso)
  'step_up': '1210612', // Step-up (male)
  'step_up_poulie': '1004812', // Cable Step-up (male)
  'fentes_inversees_haltere': '038112', // Dumbbell Rear Lunge
  'squat_sumo_haltere': '512112', // Dumbbell Sumo Squat (male)
  'fentes_marchees_haltere': '155712', // Dumbbell Walking Lunge
  'squat_sumo_kettlebell': '408912', // Kettlebell Sumo Squat (male)
  'squat_lateral': '858312', // Bodyweight Side Squat Step (male)
  'presse_a_cuisses_horizontale': '295112', // Lever Horizontal Leg Press
  'squat_machine': '103912', // Lever Full Squat
  'fentes_laterales': '297212', // Side Lunge
  'squat_suspension': '1080412', // Suspender Squat (male)
  'sissy_squat_leste': '085112', // Weighted Sissy Squat
  'extension_mollet_debout_une_jambe_barre': '1016912', // Barbell Standing Single Leg Calf Raise
  'extension_mollets_debout_barre': '137212', // Barbell Standing Calf Raise
  'extension_mollet_debout_une_jambe_haltere': '371312', // Dumbbell Standing Single Leg Calf Raise
  'extension_mollet_debout_une_jambe_machine': '1007612', // Lever Standing Single Leg Calf Raise
  'dips_pectoraux_assiste': '000912', // Assisted Chest Dip (kneeling)
  'ecarte_elastique': '407512', // Band Chest Fly (male)
  'developpe_au_sol_barre': '372412', // Barbell Floor Chest Press
  'developpe_couche_poulie': '015112', // Cable Bench Press
  'ecartes_a_la_poulie_assis': '386912', // Cable Seated Chest Fly
  'pompes_prise_serree': '025912', // Close Grip Push-up
  'around_the_world': '396812', // Dumbbell Flat Around the World
  'ecarte_decline_haltere': '030212', // Dumbbell Decline Fly
  'developpe_decline_machine': '130012', // Lever Decline Chest Press
  'developpe_decline_smith': '075312', // Smith Decline Bench Press
  'ecarte_suspension': '107412', // Suspender Fly
  'pompes_leste': '391012', // Weighted Push-up with Vest
  'jump_shrug': '496412', // Jump Shrug
  'front_lever_raise': '725112', // Hanging Front Lever Raise (male)
  'traction_aux_anneaux': '552212', // Ring Pull-up
  'dips_triceps_assiste': '001912', // Assisted Triceps Dip (kneeling)
  'dips_triceps_au_sol': '081512', // Triceps Dip Floor
  'dips_assis_machine': '145112', // Lever Seated Dip
  'elevation_frontale_elastique': '097812', // Band front raise
  'behind_neck_press': '078812', // Standing Behind Neck Press
  'elevation_frontale_poulie': '016212', // Cable Front Raise
  'shrug_poulie': '022012', // Cable Shrug
  'elevation_en_y_debout_poulie': '889912', // Cable Standing Y raise (VERSION 2) (male)
  'elevation_laterale_assis_haltere': '039612', // Dumbbell Seated Lateral Raise
  'rowing_debout_haltere': '043712', // Dumbbell Upright Row
  'shrug_machine': '060412', // Lever Shrug (plate loaded)
  'elevation_disque_frontale': '882412', // Weighted Plate Standing Front Raise Drive (male)
  'elevation_de_disque_au_dessus_de_la_tete': '484712', // Weighted Plate Standing High Front Raise
  'elevation_frontale_suspension': '1080512', // Suspender Front Raise (male)
  'rowing_penche_haltere': '029312', // Dumbbell Bent Over Row
  'planche_inversee': '086712', // Reverse plank
  'flexion_laterale_kettlebell': '735912', // Kettlebell Side Bend
  'chien_tete_en_bas': '521812', // Downward Dog
  'coude_genou': '231212', // Lying Elbow to Knee
  'press_under': '496612', // Press Under
  'squat_haltere': '155512', // Dumbbell Squat
  'rotation_buste_poulie_bas_vers_haut': '023012', // Cable Standing Lift
  'running_drills_high_knees': '635712', // High Knee Run (male)
  'running_drills_butt_kicks': '303712', // Butt Kicks (male)
  'running_drills_a_skip': '309112', // High Knee Skips (male)
  // 18 décembre 2026 : vidéos déjà achetées (lots 1 à 3) reliées à un exercice de l’app qui fait le même mouvement
  'crunchs_velo_jambes_surelevees': '621112', // Bicycle Crunch (male)
  'tirage_corde_bras_tendus': '023712', // Cable Straight Arm Pulldown (with rope)
  'frog_pumps_haltere': '318212', // Weighted Frog Pump (female), version femme, seule filmée
  'fentes_haltere_au_dessus_de_la_tete': '507612', // Dumbbell Overhead Lunge
  'fentes_marchees_sac_de_sable': '1131412', // Weighted Sandbag Walking Lunge (male)
  'extension_mollets_machine': '060512', // Lever Standing Calf Raise
  'souleve_de_terre_tirage_haut': '119912', // Sumo Deadlift High Pull
  'tirage_haut_kettlebell': '054812', // Kettlebell Sumo High Pull
  'sled_push': '442812', // Power Sled Push (male)
  'tirage_de_traineau': '993912', // Power Sled Pull (male)
  // 18 décembre 2026 : lot 4 Gym visual, exercices créés ou reliés pour les mouvements qui n’avaient pas de vidéo
  'curl_marteau_kettlebell': '1163612', // Kettlebell Standing Hammer Curl (male)
  'squat_tirage_sangles_trx': '727912', // Suspender Squat Power Pull (male)
  'tirage_croise_a_genou_elastique': '832612', // Resistance Band Kneeling Cross Body Lat Pulldown (male)
  'rowing_haut_machine_a_disques': '058112', // Lever High Row (plate loaded)
  'pont_fessier_une_jambe_tendue_tenu': '649412', // Single Straight Leg Glute Bridge Hold (male)
  'squat_complet': '004312', // Barbell Full Squat
  'squat_sumo_pause_3_secondes': '735012', // 3 Sec Sumo Squat (female)
  'split_squat_bulgare_goblet_haltere': '754912', // Dumbbell Goblet Bulgarian Split Squat
  'fentes_laterales_haltere': '344812', // Dumbbell Side Lunge (VERSION 3)
  'pompes_inclinees_aux_anneaux': '786912', // Ring Incline Push-up (male)
  'oiseau_penche_prise_pronation_poulie': '1103212', // Cable Bent Over Overhand Grip Rear Delt Fly (male)
  'rotation_autour_de_la_tete_kettlebell': '293912', // Kettlebell Around Head Rotation
  'dislocations_d_epaules_serviette': '901112', // Pass Through with Towel (male)
  'etirement_bretzel_allonge': '1195412', // Lying Pretzel Stretch (male)
  'squat_cosaque': '463212', // Cossack Squat
  'etirement_grenouille_balance': '257112', // Rocking Frog Stretch
  'rotations_controlees_de_hanche_cars': '825512', // Prone Hip CARs (female)
  'rotation_thoracique_a_genoux': '637012', // Kneeling Thoracic Rotation (male)
  'etirement_scorpion': '463112', // Scorpion Stretch
  'rotations_controlees_d_epaules_cars': '1193612', // Prone Shoulders CARs (male)
  'enfiler_l_aiguille': '854512', // Kneeling Thread the Needle (male)
  'glissements_scapulaires_au_mur': '294512', // Scapula Slide Back to Wall
  'saut_en_contrebas_depth_jump': '484412', // Depth Jump
  'sauts_sur_une_jambe': '548212', // Single Leg Hopping
  'fentes_sautees': '116612', // Jump Split (male)
  'marche_du_crabe': '588112', // Crab Walk (male)
  'pompes_dive_bomber': '862612', // Dive Bomber Push-up (male)
  'pronation_de_l_avant_bras': '276512', // Forearm - Pronation
  'extension_des_doigts_elastique': '887712', // Resistance Band Fingers Extension (male)
  'lift_poulie_a_genou': '695712', // Cable Half Kneeling Lift (male)
  'pompes_hindoues': '321712', // Modified Hindu Push-up (male)
  'squat_hindou': '635112', // Hindu Squat
  'lancer_de_medecine_ball_au_dessus_de_la_tete': '424312', // Medicine Ball Overhead Throw
  'lancer_de_medecine_ball_par_en_dessous': '1173012', // Medicine Ball Scoop Toss (male)
  'extension_du_cou_au_harnais': '084812', // Weighted Seated Neck Extension (with head harness)
  'epaule_suspendu_sac_de_sable': '1124912', // Weighted Sandbag Hang Power Clean
  'sac_de_sable_sur_l_epaule': '1038512', // Weighted Sandbag Shouldering (male)
  'tractions_archer': '329312', // Archer Pull-up
  'body_saw_gainage': '438412', // Body Saw Plank
  'pompes_pseudo_planche': '382412', // Pseudo Planche Push-up
  'cercles_de_chevilles': '136812', // Ankle Circles
  'balancier_de_jambe_lateral': '463012', // Side to Side Leg Swings (male)
  'rotation_du_cou_assis': '924312', // Seated Neck Rotation (male)
  'rotations_des_epaules': '1070112', // Standing Shoulders Roll (female)
  'genou_poitrine_debout': '667312', // Knee Hug Glute Stretch (male)
  'cercles_de_poignets': '142812', // Wrist Circles
  'etirement_grand_dorsal_a_genoux': '134612', // Kneeling Lat Stretch
  'etirement_du_cou_en_flexion': '183612', // Forward Flexion Neck Stretch
  'etirement_lateral_du_cou': '140312', // Neck Side Stretch
  'etirement_quadriceps_allonge_sur_le_cote': '061312', // Lying (side) Quadriceps Stretch
  'etirement_soleaire_en_fente_profonde': '1209112', // Soleus Deep Lunge
  'etirement_lateral_debout': '851312', // Standing Side Bend Stretch (male)
  'etirement_extenseurs_du_poignet': '1138312', // Wrist Extensor Stretch (male)
  'etirement_flechisseurs_du_poignet': '1138212', // Seated Wrist Flexors Stretch (male)
  'halo_disque': '1214712', // Weighted Plate Halo (male)
  'rowing_au_traineau': '1211912', // Power Sled Pull Row (male)
  'marche_valise_barre': '291812', // Barbell Suitcase Carry
  'bottoms_up_press_a_genou_kettlebell': '292712', // Kettlebell Kneeling One Arm Bottoms-up Press
  'arrache_double_kettlebell': '052912', // Kettlebell Double Snatch
  'demi_turkish_get_up_kettlebell': '332312', // Kettlebell Half Turkish Get-Up
  'gainage_de_l_ours': '417012', // Bear Plank
  'bucheron_au_poids_du_corps': '620112', // Bodyweight Woodchoppers (male)
  'retournement_de_pneu': '245912', // Tire Flip
  'coups_de_masse_sur_pneu': '149612', // Sledgehammer Slam
  'port_de_sac_de_sable_sur_l_epaule': '1038612', // Weighted Sandbag Carry (Shoulders) (male)
  'squat_une_jambe_sur_box': '349312', // Single Leg Low Box Squat
  'fentes_laterales_barre': '141012', // Barbell Lateral Lunge
  'step_down': '1173612', // Bodyweight Step Down (male)
  'souleve_de_terre_roumain_une_jambe_haltere': '975212', // Dumbbell Single Leg Romanian Deadlift (male)
  'clamshell_en_gainage_lateral': '984912', // Side Plank Clamshell (male)
  'curl_des_doigts_barre': '045512', // Barbell Finger Curls
  'curl_poignets_inverse_machine': '1120412', // Lever Reverse Wrist Curl (male)
  'razor_curl': '1096112', // Razor Curl (male)
  'oiseau_elastique': '099312', // Band Reverse fly
  'pull_over_barre': '433912', // Barbell Pullover
  'posture_90_90_penche_en_avant': '826512', // 90 to 90 Hip Leans (female)
  'squat_sumo_profond_tenu': '668512', // Deep Sumo Squat Hold (female)
  'etirement_fessier_assis': '142412', // Seated Glute Stretch
  'rotation_de_hanche_debout': '1213512', // Standing Hip Internal External Rotation (female)
  'etirement_extenseurs_du_cou': '183812', // Neck Extensor And Rotational Stretch
  'rentree_du_menton': '315012', // Assisted Chin Tuck
  'jefferson_curl_kettlebell': '1185112', // Kettlebell Jefferson Curl (male)
  'port_kettlebell_au_dessus_de_la_tete': '424412', // Kettlebell Overhead Carry
  'sled_drag_traineau_tire': '514312', // Power Sled Drag
  'z_press_barre': '486612', // Barbell Z Press
  'squat_landmine': '1209812', // Landmine Squat (female)
  'curl_21_barre_ez': '1209512', // EZ bar 21s (female)
  'elevation_lu_halteres': '1210512', // Dumbbell LU Raise (female)
  'rowing_un_bras_avec_rotation_poulie': '1211412', // Cable Single Arm Row with Rotation (VERSION 3) (female)
  'traction_sautee': '1211712', // Jumping Pull-up (female)
  'power_jerk_barre': '1210712', // Barbell Power Jerk (female)
  'squat_bulgare_saute': '386312', // Bulgarian Jump Squat
  'elevation_du_soleaire_en_fente': '1209012', // Soleus Raise in Lunge Position
  'developpe_epaules_sur_butees_barre': '566812', // Barbell Standing Shoulder Pin Press
  'muscle_up_saute': '1213412', // Jumping Muscle Up
  'transition_muscle_up_barre_basse': '1213312', // Low Bar Muscle-up Transition
  'pompes_en_equilibre_excentriques': '1213212', // Eccentric Handstand Push Up
  'equilibre_contre_le_mur': '1213112', // Handstand with Wall Supported
  'equilibre_tirage_des_talons': '1213012', // Handstand Heel Pull
  'equilibre_tirage_des_orteils': '1212912', // Handstand Toe Pull
  'pompes_tuck_planche': '1212812', // Tuck Planche Push Up
  'planche_demi_tendue': '1212712', // Half Lay Planche
  'planche_demi_ecartee': '1212612', // Half Straddle Planche
  'tuck_planche_avancee': '1212512', // Advanced Tuck Planche
  'grenouille_bras_tendus': '1212412', // Straight Arm Frog Stand
  'front_lever_demi_tendu': '1212312', // Half Lay Front Lever
  'front_lever_une_jambe': '1212212', // Single Leg Front Lever
  'front_lever_ecarte': '1212112', // Straddle Front Lever
  'tirage_corde_a_genoux_poulie': '1214812', // Cable Kneeling Rope Pulldown (sitting on heels)
  'curl_poignets_pince_a_ressort': '1214512', // Hand Spring Wrist Curl (female)
  'roule_sur_ballon_suisse': '1214212', // Stability Ball Rounded Rollout (male)
  'goblet_squat_talons_sureleves_haltere': '1057412', // Dumbbell Elevated Heel Goblet Squat
  'reception_une_jambe_box': '1213712', // Box Drop to Single Leg Land (female)
  'etirement_mollet_genou_sur_box': '1213612', // Knee to Box Calf Stretch (female)
  'passage_par_dessus_la_box': '1211612', // Bodyweight Step over Box (female)
  'balle_sous_l_exterieur_de_la_cuisse': '1210012', // Roll Ball Outside Thigh Tractus Iliotibialis (female)
  'back_lever_groupe': '1088512', // Back Lever Tuck (male)
  'front_lever_groupe_avance': '904412', // Hanging Advanced Tucked Front Lever Hold (male)
  'planche_penchee': '330012', // Lean Planche
  'traction_commando': '472612', // Commando Pull-up
  'essuie_glace_allonge_buste_releve': '777612', // Lying Raised Shoulders Windshield Wiper (male)
  'straight_knee': '502012', // Knee Thrust
  'squat_thrust': '370512', // Squat Thrust
  'front_kick_teep': '461612', // Leg Front Kick
  'punch_en_diagonale': '482412', // Diagonal Punch
  'frappe_vers_le_bas_ground_and_pound': '737012', // Downward Punch (male)
  'shin_box': '460812', // Shin Box Switch
  'etirement_adducteurs_en_fente_laterale': '451212', // Adductor Stretch (male)
  'punchs_alternes': '353112', // Alternate Punching
  'side_kick': '667012', // Standing Side Kick (male)
  'punch_en_avancant': '602712', // Punch Step Forward (male)
  'chien_tete_en_haut': '1106212', // Upwards Facing Dog (male)
  'esquive_et_punch_lateral': '672512', // Duck and Side Punch (male)
  'flexion_dorsale_de_cheville': '276112', // Ankle - Dorsal Flexion
  'punchs_lateraux': '817712', // Side to Side Punches (male)
  'jab_au_sac': '1029512', // Boxing Jab (with bag and gloves)
  'cross_au_sac': '1029612', // Boxing Cross (with bag and gloves)
  'crochet_haut_au_sac': '1029712', // Boxing-up Hook (with bag and gloves)
  'crochet_bas_au_sac': '1029812', // Boxing Low Hook (with bag and gloves)
  'uppercut_au_sac': '1029912', // Boxing Full Uppercut (with bag and gloves)
  'hook_kick': '458812', // Hook Kick Kickboxing (with boxing bag)
  'cross_hook_kick': '885212', // Right Cross Hook Kick (Kickboxing) (male)
  'enchainement_cross_crochet_cross': '672912', // Boxing Cross Hook Cross (male)
  'enchainement_droite_crochet_gauche': '672712', // Boxing Right Left Hook (male)
  'enchainement_jab_cross_crochet_uppercut': '1044212', // Jab Cross Left Hook Uppercut (combo)
  'enchainement_jab_cross_esquive_cross_crochet': '1044312', // Jab Cross Slip Right Cross Left Hook (combo)
  'enchainement_cross_uppercut_cross_crochet': '1044412', // Cross Left Uppercut Cross Left Hook (combo)
  'enchainement_esquive_esquive_crochet_cross': '1044512', // Slip Right Slip Left Left Hook Cross (combo)
  'uppercuts_vitesse_max': '673112', // Max Speed Uppercut (male)
  'esquive_et_punchs_avant': '764312', // Duck and Forward Punches (male)
  'uppercuts_sur_place': '652612', // Uppercuts Step in Place (male)
  'jab_en_trottinant': '1044912', // Jogging Jab (male)
  'jab_leste_halteres': '1030012', // Boxing Jab (with Dumbbell)
  'cross_leste_halteres': '1030112', // Boxing Cross (with Dumbbell)
  'crochet_haut_leste_halteres': '1030212', // Boxing-up Hook (with Dumbbell)
  'crochet_bas_leste_halteres': '1030312', // Boxing Low Hook (with Dumbbell)
  'uppercut_leste_halteres': '1030412', // Boxing Full Uppercut (with Dumbbell)
  'jab_a_la_poulie': '888012', // Cable Standing Jab (male)
  'front_kicks_alternes_sur_place': '471312', // Alternate Front Kick in Place
  'tir_en_suspension': '470912', // Basketball Shot Jump
  'frappe_de_baseball': '939312', // Baseball Hit (male)
  'crawl_freestyle': '694412', // Swimming Crawl Style (male)
  'footing_endurance': '523012', // Long Distance Running
  'roller': '1098012', // Inline Skating (male)
  'corde_a_sauter_pas_alternes': '482912', // Jump Skip Rope
  'flexion_laterale': '040712', // Dumbbell Side Bend
  'presse_a_cuisses_assise_machine': '226712', // Lever Seated Leg Press
  'squat_large_au_poids_du_corps': '480512', // Wide Air Squat
  'slam_ball_derriere_la_tete': '653012', // Behind the Head Ball Slam (male)
  'pompes_claquees': '127312', // Clap Push-Up
  'donkey_kick_smith': '603812', // Smith Donkey Kick
  'flexion_laterale_sur_banc_a_45_degres': '000212', // 45 degrees Side Bend
};

/** L’identifiant Gym visual de cette clé d’exercice, ou null. Profil femme : la version femme quand elle existe */
export function idVideoDeCle(cle: string): string | null {
  const id = EXO[cle];
  if (!id) return null;
  return (genreVideos() === 'femme' ? EXO_FEMME[cle] : undefined) ?? id;
}

/** Les clés reliées à une vidéo (pour les tests) */
export const clesVideo = (): string[] => Object.keys(EXO);
/** La vidéo homme (ou seule) d’une clé, sans tenir compte du genre */
export const idVideoHommeDeCle = (cle: string): string | null => EXO[cle] ?? null;

/** La vidéo rangée dans l’app (module require), ou null si elle est en ligne */
export function videoLocale(id: string): number | null {
  return LOCALES[id] ?? null;
}

/**
 * 18 décembre 2026 (Houari : « les vidéos femme, tu les montres aux femmes ») : la version femme de la vidéo, même clé
 * que EXO. Rendue seulement quand le profil est femme (genreVideos.ts) ; sinon, genre inconnu ou autre : la vidéo de EXO.
 * Seulement des vidéos achetées et en ligne. L’image fixe reste celle de la vidéo homme (plus léger, même mouvement).
 */
export const EXO_FEMME: Record<string, string> = {
  '1000m_rameur': '226212', // Rowing (with rowing machine) (female)
  '1000m_skierg': '1131012', // Ski Ergometer (female)
  '100_wall_balls': '1080912', // Medicine Ball Throw Squat with Wall (female)
  '100m_sandbag_lunges': '1131312', // Weighted Sandbag Walking Lunge (female)
  '1km_run_hyrox': '219612', // Run (female)
  '200m_farmers_carry': '577612', // Farmers walk (female)
  '50m_sled_pull': '1131212', // Power Sled Pull (female)
  '50m_sled_push': '252412', // Power Sled Push (female)
  '90_90_hip_switch': '789812', // 90 to 90 Switch (female)
  'ab_rollout': '233212', // Wheel Rollout (female)
  'abdos_ciseaux': '643012', // Lying Vertical Scissors on Floor (female)
  'abducteurs_machine': '361112', // Lever Seated Hip Abduction (female)
  'abduction_hanche_elastique': '089912', // Band Hip Abduction (female)
  'abduction_hanche_poulie': '275612', // Cable Hip Abduction (Toe In) (female)
  'adducteurs_machine': '361212', // Lever Seated Hip Adduction (female)
  'adduction_hanche_poulie': '231312', // Cable Hip Adduction (female)
  'air_squat': '943812', // Bodyweight Arms Out Squat (female)
  'archer_push_ups': '1211812', // Archer Push-up (female)
  'arm_circles': '025412', // Circles Arm (female)
  'arnold_press': '238612', // Dumbbell Arnold Press (female)
  'assault_bike': '1083812', // Assault Bike Run (female)
  'assault_bike_airbike': '1083812', // Assault Bike Run (female)
  'assault_bike_cal': '1083812', // Assault Bike Run (female)
  'b_stance_rdl': '872212', // Dumbbell Staggered Stance Romanian Deadlift (female)
  'back_lever_groupe': '1088612', // Back Lever Tuck (female)
  'back_lever_hold': '1088312', // Back Lever (female)
  'balancier_de_jambe_lateral': '257412', // Side to Side Leg Swings (female)
  'banc_a_lombaires': '1136612', // Hyperextension (on bench) (female)
  'band_assisted_dip': '1141012', // Band Assisted Dip (female)
  'band_assisted_nordic_curl': '1145312', // Resistance Band Assisted Nordic Hamstring Curl (female)
  'band_assisted_pull_up': '384412', // Band Assisted Pull-Up (VERSION 3) (female)
  'band_pull_apart': '810612', // Band Pull Apart (female)
  'banded_walks': '246012', // Resistance Band Lateral Walk (female)
  'barbell_step_ups': '250112', // Barbell Step-up (female)
  'barre_au_front_skullcrusher': '269212', // Barbell Lying Triceps Extension Skull Crusher (female)
  'battements_de_jambes': '573412', // Flutter Kicks (version 2) (female)
  'battle_ropes': '256512', // Battling Ropes (female)
  'bear_crawl': '1067912', // Bear Crawl (female)
  'belt_squat': '968612', // Lever Belt Squat (female)
  'bicycle_crunches': '621212', // Bicycle Crunch (female)
  'bird_dog': '314112', // Bird Dog (female)
  'block_pull': '572012', // Barbell Rack Pull (female)
  'bottoms_up_press_a_genou_kettlebell': '1139912', // Kettlebell Kneeling One Arm Bottoms Up Press (female)
  'box_jump_lateral': '056412', // Lateral Box Jump (female)
  'box_jumps': '715912', // Jump Box (female)
  'box_jumps_hiit': '715912', // Jump Box (female)
  'box_squat': '1072012', // Barbell Box Squat (female)
  'bradford_press': '1211112', // Barbell Standing Bradford Press (female)
  'bucheron_au_poids_du_corps': '568612', // Bodyweight Woodchoppers (female)
  'burpee_par_dessus_la_barre': '1083512', // Burpee Over the Bar (female)
  'burpee_saut_en_longueur': '1131112', // Burpee Long Jump with Push-up (female)
  'burpees': '279412', // Burpee (female)
  'burpees_hiit': '279412', // Burpee (female)
  'cable_crunch': '236912', // Cable Kneeling Crunch (female)
  'cable_curl': '015612', // Cable Curl (female)
  'cable_lateral_raise': '305412', // Cable Lateral Raise (female)
  'cable_overhead_extension': '224812', // Cable Overhead Triceps Extension (rope attachment) (female)
  'cable_pull_through': '573512', // Cable Pull Through (female)
  'captain_chair': '325212', // Knee Raise (female)
  'cercles_de_chevilles': '393112', // Ankle Circles (female)
  'cercles_de_poignets': '432312', // Wrist Circles (female)
  'chat_vache': '525212', // Cat Cow Stretch (female)
  'chest_press_convergent_machine': '245712', // Lever Chest Press (female)
  'chest_press_incline_machine': '709012', // Lever Incline Chest Press (female)
  'chest_press_machine': '245712', // Lever Chest Press (female)
  'chest_supported_row': '251012', // Dumbbell Incline Row (female)
  'chien_tete_en_bas': '525112', // Downward Facing Dog (female)
  'chien_tete_en_haut': '1106112', // Upwards Facing Dog (female)
  'child_pose': '094512', // Child Pose (female)
  'clamshell_en_gainage_lateral': '1107312', // Side Plank Clamshell (female)
  'clamshells': '631012', // Hip Clam Shell (female)
  'clean_jerk': '1109412', // Barbell Clean and Jerk (female)
  'clean_pull': '1079212', // Barbell Clean Pull (female)
  'close_grip_bench_press': '239112', // Barbell Close Grip Bench Press (female)
  'copenhagen_plank': '578112', // Side Plank Hip Adduction (female)
  'corde_a_sauter': '051112', // Jump Rope (female)
  'corde_a_sauter_rounds': '051112', // Jump Rope (female)
  'corde_a_sauter_speed': '051112', // Jump Rope (female)
  'cou_extension_couche_disque': '1077912', // Weighted Lying Neck Extension (female)
  'cou_flexion_couche_disque': '1077812', // Weighted Lying Neck Flexion (female)
  'coude_genou': '708312', // Lying Elbow to Knee (female)
  'coup_de_pied_arriere_machine': '990412', // Lever Pure Rear Kick (female)
  'course_tapis_matrix': '219712', // Run on Treadmill (female)
  'crawl_freestyle': '848312', // Swimming Crawl Style (female)
  'cross_au_sac': '1098612', // Boxing Cross (with bag and gloves) (female)
  'crunch_abdominal': '027512', // Crunch Floor (female)
  'crunch_decline_leste': '701612', // Weighted Decline Crunch (female)
  'crunch_inverse': '067112', // Reverse Crunch (female)
  'crunch_leste': '254012', // Weighted Crunch (female)
  'crunch_machine': '244512', // Lever Seated Crunch (female)
  'crunch_oblique': '528012', // Alternate Oblique Crunch (female)
  'crunch_poulie_haute': '236912', // Cable Kneeling Crunch (female)
  'crunchs_velo_jambes_surelevees': '621212', // Bicycle Crunch (female)
  'curl_araignee_barre': '786712', // EZ Barbell Spider Curl (female)
  'curl_barre_droite': '359212', // Barbell Curl (female)
  'curl_barre_ez': '223812', // EZ Barbell Curl (female)
  'curl_biceps_sangles_trx': '107012', // Suspender Arm Curl (female)
  'curl_biceps_un_bras_sangles_trx': '112312', // Suspender One Arm Biceps Curl (female)
  'curl_concentre': '237212', // Dumbbell Concentration Curl (female)
  'curl_des_doigts_barre': '1211012', // Barbell Finger Curls (female)
  'curl_disque': '1057812', // Weighted Plate Standing Biceps Curl (female)
  'curl_halteres_alterne': '258412', // Dumbbell Alternate Biceps Curl (female)
  'curl_halteres_simultane': '740112', // Dumbbell Seated Curl (female)
  'curl_incline_halteres': '376412', // Dumbbell Incline Biceps Curl (VERSION 2) (female)
  'curl_larry_scott_pupitre': '249712', // Barbell Preacher Curl (female)
  'curl_machine': '741012', // Lever Biceps Curl (female)
  'curl_marteau_elastique': '913412', // Resistance Band Hammer Curl (female)
  'curl_marteau_hammer': '223912', // Dumbbell Hammer Curl (female)
  'curl_marteau_kettlebell': '1163512', // Kettlebell Standing Hammer Curl (female)
  'curl_poignets_flexion': '1156012', // EZ Bar Seated Wrist Curl (female)
  'curl_poignets_paumes_vers_le_haut_assis': '303312', // Barbell Wrist Curl (female)
  'curl_poulie_basse': '015612', // Cable Curl (female)
  'curl_pupitre_machine': '741012', // Lever Biceps Curl (female)
  'curl_un_bras_poulie': '258112', // Cable One Arm Curl (female)
  'curl_zottman': '706412', // Dumbbell Zottman Curl (female)
  'curtsy_lunges': '809812', // Curtsy Lunge Slide with Towel (female)
  'dead_bug': '307112', // Dead Bug (female)
  'dead_hang': '1079712', // Dead Hang Stretch (female)
  'deadlift_roumain': '221312', // Barbell Romanian Deadlift (female)
  'deadlift_souleve_de_terre': '221412', // Barbell Deadlift (female)
  'deadlift_sumo': '251712', // Barbell Sumo Deadlift (female)
  'decline_crunch': '708112', // Decline Crunch (female)
  'deficit_deadlift': '1132512', // Barbell Deadlift from Deficit (female)
  'deficit_hspu': '238312', // Handstand Push-Up (female)
  'developpe_au_sol_barre': '975312', // Barbell Floor Chest Press (female)
  'developpe_couche_barre': '244012', // Barbell Bench Press (female)
  'developpe_couche_halteres': '225412', // Dumbbell Bench Press (female)
  'developpe_couche_poulie': '267812', // Cable Bench Press (female)
  'developpe_couche_smith': '700212', // Smith Bench Press (female)
  'developpe_debout_disque': '1071612', // Standing Plate Press (female)
  'developpe_decline_barre': '245312', // Barbell Decline Bench Press (female)
  'developpe_decline_halteres': '245212', // Dumbbell Decline Bench Press (female)
  'developpe_decline_machine': '1071712', // Lever Decline Chest Press (female)
  'developpe_decline_smith': '742212', // Smith Decline Bench Press (female)
  'developpe_epaules_assis_elastique': '313312', // Resistance Band Seated Shoulder Press (female)
  'developpe_epaules_assis_smith': '362012', // Smith Seated Shoulder Press (female)
  'developpe_epaules_elastique': '808712', // Resistance Band Overhead Shoulder Press (female)
  'developpe_epaules_machine_a_disques': '1205112', // Lever Shoulder Press (plate loaded) (female)
  'developpe_epaules_smith': '700712', // Smith Standing Shoulder Press (female)
  'developpe_halteres_assis': '223712', // Dumbbell Seated Shoulder Press (female)
  'developpe_halteres_debout': '238012', // Dumbbell Standing Overhead Press (female)
  'developpe_incline_barre': '238812', // Barbell Incline Bench Press (female)
  'developpe_incline_halteres': '244112', // Dumbbell Incline Bench Press (female)
  'developpe_incline_smith': '700312', // Smith Incline Bench Press (female)
  'developpe_militaire_assis': '260412', // Barbell Seated Overhead Press (female)
  'developpe_poitrine_elastique': '092012', // Band Standing Chest Press (female)
  'developpe_serre_smith': '740012', // Smith Close Grip Bench Press (female)
  'diamond_push_ups': '269712', // Diamond Push-up (female)
  'dips_assis_machine': '225012', // Lever Seated Dip (female)
  'dips_banc': '254612', // Bench dip on floor (female)
  'dips_focus_pectoraux': '359912', // Chest Dip (female)
  'dips_focus_triceps': '311512', // Triceps Dip (female)
  'dips_pectoraux_assiste': '252812', // Assisted Chest Dip (kneeling) (female)
  'dips_triceps_assiste': '257512', // Assisted Triceps Dip (kneeling) (female)
  'dips_triceps_au_sol': '511012', // Triceps Dip Floor (female)
  'donkey_calf_raise': '267712', // Donkey Calf Raise (female)
  'donkey_kick_smith': '1177212', // Smith Donkey Kick (female)
  'donkey_kicks': '631412', // Donkey Kickback (female)
  'double_leg_stretch': '284312', // Double Leg Stretch (female)
  'double_unders': '1097912', // Double Under Jump Rope (female)
  'drag_curl': '1133012', // Cable Drag Curl (female)
  'dragon_flag': '526412', // Negative Dragon Flag (female)
  'dragonfly': '1081112', // Leg Raise Dragon Flag (female)
  'dumbbell_clean_jerk': '1140512', // Dumbbell Clean and Press (female)
  'dumbbell_snatch': '578612', // Dumbbell One Arm Snatch (female)
  'ecarte_decline_haltere': '699412', // Dumbbell Decline Fly (female)
  'ecarte_elastique': '091312', // Band Middle Fly (female)
  'ecarte_machine': '242712', // Lever Pec Deck Fly (female)
  'ecartes_a_la_poulie_assis': '974812', // Cable Seated Chest Fly (female)
  'ecartes_a_la_poulie_basse': '225212', // Cable Low Fly (female)
  'ecartes_a_la_poulie_mi_hauteur': '973012', // Cable Middle Fly (female)
  'ecartes_couche_halteres': '225312', // Dumbbell Fly (female)
  'ecartes_incline_halteres': '251412', // Dumbbell Incline Fly (female)
  'elevation_en_y_debout_poulie': '1146912', // Cable Standing Y raise (VERSION 2) (female)
  'elevation_frontale_elastique': '1072512', // Band Front Raise (female)
  'elevation_frontale_poulie': '223012', // Cable Front Raise (female)
  'elevation_frontale_suspension': '107512', // Suspender Front Raise (female)
  'elevation_laterale_assis_haltere': '740212', // Dumbbell Seated Lateral Raise (female)
  'elevations_frontales_barre': '247712', // Barbell Front Raise (female)
  'elevations_frontales_halteres': '223312', // Dumbbell Front Raise (female)
  'elevations_laterales_machine': '362912', // Lever Lateral Raise (female)
  'elevations_laterales_poulie': '305412', // Cable Lateral Raise (female)
  'enfiler_l_aiguille': '590412', // Thread the Needle Pose (female)
  'epaule_developpe': '364812', // Barbell Clean and Press (female)
  'esquive_et_punch_lateral': '585212', // Duck and Side Punch (female)
  'essuie_glace_allonge_buste_releve': '780912', // Lying Raised Shoulders Windshield Wiper (female)
  'etirement_adducteurs_en_fente_laterale': '093612', // Adductor Stretch (female)
  'etirement_extenseurs_du_poignet': '184912', // Wrist Extensor Stretch (female)
  'etirement_fente_basse': '725312', // Kneeling Hip Flexor Stretch (female)
  'etirement_fessier_allonge': '105612', // Lying Glute Stretch (female)
  'etirement_fessier_assis': '1210812', // Seated Glute Stretch (female)
  'etirement_flechisseurs_du_poignet': '185012', // Wrist Flexor Stretch (female)
  'etirement_grand_dorsal_a_genoux': '429812', // Kneeling Lat Stretch (female)
  'etirement_grenouille_balance': '616712', // Rocking Frog Stretch (female)
  'etirement_ischios_assis': '069212', // Seated Single Leg Hamstring Stretch (female)
  'etirement_lateral_du_cou': '428912', // Neck Side Stretch (female)
  'etirement_mollet_au_mur': '1210912', // Calf Stretch With Hands Against Wall (female)
  'etirement_papillon': '953212', // Sitting Legs Extended to Butterfly Stretch (female)
  'etirement_papillon_penche_en_avant': '952612', // Butterfly Forward Leaning (female)
  'etirement_pectoral_au_mur': '1142512', // Doorway Chest Stretch (female)
  'etirement_pectoral_dans_un_coin': '960012', // Coner Wall Chest Stretch (female)
  'etirement_pigeon': '228012', // Pigeon Hip Stretch (female)
  'etirement_quadriceps_allonge_sur_le_cote': '843812', // Side Lying Quadriceps Stretch (female)
  'etirement_quadriceps_debout': '837212', // Standing Quadriceps Stretch (female)
  'etirement_scorpion': '877312', // Scorpion Stretch (female)
  'etirement_triceps': '569412', // Overhead Triceps Stretch (female)
  'extension_dos_hyperextension_lestee': '578212', // Weighted Hyperextension (female)
  'extension_dos_machine': '360712', // Lever Back Extension (female)
  'extension_du_cou_en_position_couchee': '1078112', // Lying Neck Extension (female)
  'extension_haltere_nuque': '239012', // Dumbbell Standing Triceps Extension (female)
  'extension_haltere_nuque_2_mains': '248812', // Dumbbell Seated Triceps Extension (female)
  'extension_mollet_debout_une_jambe_barre': '1072212', // Barbell Standing Single Leg Calf Raise (female)
  'extension_mollet_debout_une_jambe_haltere': '572512', // Dumbbell Standing Single Leg Calf Raise (female)
  'extension_mollet_debout_une_jambe_machine': '1072312', // Lever Standing Single Leg Calf Raise (female)
  'extension_mollets_debout_barre': '266812', // Barbell Standing Calf Raise (female)
  'extension_mollets_machine': '221112', // Lever Standing Calf Raise (female)
  'extension_poignets_elastique': '1146112', // Band Reverse Wrist Curl (female)
  'extension_triceps_elastique': '091412', // Band overhead triceps extension (female)
  'extension_triceps_poulie_barre': '973912', // Cable Pushdown (female)
  'extension_triceps_poulie_corde': '243812', // Cable Pushdown (with rope attachment) (female)
  'extension_triceps_poulie_v_bar': '224912', // Cable Triceps Pushdown (V bar) (female)
  'extension_triceps_sangles_trx': '110412', // Suspender Triceps Extension (female)
  'face_pull': '1122212', // Cable Standing Face Pull (with rope) (female)
  'face_pull_elastique': '089612', // Band Face Pull
  'face_pull_sangles_trx': '111312', // Suspender Face Pull (female)
  'facepull_poulie': '1122212', // Cable Standing Face Pull (with rope) (female)
  'farmer_walk': '577612', // Farmers walk (female)
  'fentes_arriere': '067612', // Reverse Lunge (leg kick) (female)
  'fentes_avant_halteres': '221812', // Dumbbell Lunge (female)
  'fentes_avant_kettlebell': '452512', // Kettlebell Forward Lunge (female)
  'fentes_barre': '247812', // Barbell Lunge (female)
  'fentes_croisees_haltere': '088112', // Dumbbell Curtsey Lunge (female)
  'fentes_haltere_au_dessus_de_la_tete': '1081212', // Dumbbell Overhead Lunge (female)
  'fentes_inversees_barre': '222612', // Barbell Rear Lunge (female)
  'fentes_inversees_haltere': '221912', // Dumbbell Rear Lunge (female)
  'fentes_laterales': '297312', // Side Lunge (female)
  'fentes_laterales_barre': '222812', // Barbell Lateral Lunge (female)
  'fentes_laterales_haltere': '344712', // Dumbbell Side Lunge (VERSION 3) (female)
  'fentes_marchees': '381112', // Walking Lunge (female)
  'fentes_marchees_haltere': '429512', // Dumbbell Walking Lunge (female)
  'fentes_marchees_sac_de_sable': '1131312', // Weighted Sandbag Walking Lunge (female)
  'fentes_sautees': '051212', // Jump Split (female)
  'fire_hydrants': '656712', // Kneeling Single Kickback Fire Hydrant (female)
  'flexion_dorsale_de_cheville': '1203212', // Ankle Dorsal Flexion (female)
  'flexion_laterale': '259712', // Dumbbell Side Bend (female)
  'flexion_laterale_kettlebell': '1142412', // Kettlebell Side Bend (female)
  'flexion_laterale_sur_banc_a_45_degres': '243512', // 45 degrees Side Bend (female)
  'flexions_du_cou_en_position_couchee': '1078012', // Lying Neck Flexion (female)
  'floor_press_alterne_halteres': '298312', // Dumbbell Alternating Floor Press (female)
  'floor_press_halteres': '742812', // Dumbbell Lying on Floor Chest Press (female)
  'footing_endurance': '881012', // Long Distance Running (female)
  'frappe_vers_le_bas_ground_and_pound': '510912', // Downward Punch (female)
  'french_press': '1122912', // Dumbbell Standing French Press (female)
  'front_kick_teep': '508212', // Leg Front Kick (female)
  'front_lever_hold': '1083312', // Front Lever Hold (female)
  'front_lever_raise': '1083412', // Hanging Front Lever Raise (female)
  'front_rack_lunge': '571712', // Barbell Front Rack Lunge (female)
  'front_squat': '250212', // Barbell Front Squat (female)
  'front_squat_crossfit': '250212', // Barbell Front Squat (female)
  'front_squat_kettlebell': '263912', // Kettlebell Front Squat (female)
  'gainage_dynamique': '464212', // Plank Jack (female)
  'gainage_planche': '046512', // Front Plank (female)
  'genou_poitrine_debout': '639012', // Knee Hug Glute Stretch (female)
  'glissements_scapulaires_au_mur': '518512', // Scapula Slide Back to Wall (female)
  'goblet_squat': '228112', // Dumbbell Goblet Squat (female)
  'goblet_squat_kettlebell': '235612', // Kettlebell Goblet Squat (female)
  'goblet_squat_talons_sureleves_haltere': '1214112', // Dumbbell Elevated Heel Goblet Squat (female)
  'good_morning': '221512', // Barbell Good Morning (female)
  'gripper_hand_grip': '1208912', // Lever Gripper Hands (plate loaded) (female)
  'guillotine_press': '1211212', // Barbell Guillotine Bench Press (female)
  'hack_squat': '238412', // Sled Hack Squat (female)
  'hack_squat_barre': '263812', // Barbell Hack Squat (female)
  'halo_disque': '1214612', // Weighted Plate Halo (female)
  'halo_kettlebell': '1209912', // Kettlebell Half Kneeling Halo (female)
  'handstand_push_ups': '238312', // Handstand Push-Up (female)
  'handstand_push_ups_kipping': '238312', // Handstand Push-Up (female)
  'handstand_push_ups_strict': '238312', // Handstand Push-Up (female)
  'hang_clean': '1098112', // Barbell Hang Clean (female)
  'hang_snatch': '1098212', // Barbell Hang Snatch (female)
  'hang_squat_clean': '1098112', // Barbell Hang Clean (female)
  'hang_squat_snatch': '1098212', // Barbell Hang Snatch (female)
  'hanging_knee_raise': '1142612', // Hanging Knee Raise (female)
  'helms_row': '1140712', // Dumbbell Chest Supported Row (female)
  'high_knees': '716612', // High Knee Sprints (female)
  'hip_circles': '184712', // Hip Circles Stretch (female)
  'hip_hinge_machine': '968812', // Lever Hip Extension (VERSION 2) (female)
  'hip_thrust_barre': '221612', // Barbell Hip Thrust (female)
  'hip_thrust_machine': '214612', // Lever Hip Thrust
  'hip_thrust_poids_corps': '214512', // Hip Thrusts (Female)
  'hollow_hold': '715712', // Hollow Hold (female)
  'hollow_rock': '1079812', // Hollow Rock (female)
  'hspu_wall': '238312', // Handstand Push-Up (female)
  'hyperextension_inversee': '317712', // Lever Reverse Hyperextension (plate loaded) (female)
  'hyperextensions': '1136612', // Hyperextension (on bench) (female)
  'inchworm': '466212', // Inchworm (female)
  'incline_cable_fly': '305012', // Cable Incline Fly (female)
  'incline_push_up': '1132112', // Incline Push-up (female)
  'inverted_row': '229912', // Inverted Row (female)
  'jump_shrug': '1081412', // Jump Shrug (female)
  'jump_squats': '237412', // Jump Squat (female)
  'jumping_jacks': '051612', // Jumping Jack (female)
  'kas_glute_bridge': '545112', // Barbell KAS Glute Bridge (female)
  'kettlebell_swings': '253712', // Kettlebell Swing (female)
  'kick_back_poulie_a_genoux': '758912', // Cable Kneeling Glute Kickback (female)
  'kickback_fessier_elastique': '216012', // Resistance Band One Leg Kickback (Bent Position) (female)
  'kickback_triceps_haltere': '243712', // Dumbbell Kickback (female)
  'kickback_triceps_poulie': '106812', // Cable kickback (VERSION 2) (female)
  'kipping_toes_to_bar': '1011112', // Hanging Toes to Bar (female)
  'knee_plank': '952712', // Plank from Knees (female)
  'knee_push_up': '118212', // Kneeling Push-up (female)
  'l_sit': '140212', // L-sit
  'lancer_de_medecine_ball_au_dessus_de_la_tete': '1146712', // Medicine Ball Overhead Throw (female)
  'lancer_de_medecine_ball_par_en_dessous': '1173112', // Medicine Ball Scoop Toss (female)
  'landmine_rotation': '360512', // Landmine 180 (female)
  'larsen_press': '1077512', // Barbell Larsen Press (female)
  'lateral_band_walk': '246012', // Resistance Band Lateral Walk (female)
  'leaning_lateral_raise': '1151012', // Cable Leaning Lateral Raise (female)
  'leg_curl_assis': '225712', // Lever Seated Leg Curl (female)
  'leg_curl_couche': '222312', // Lever Lying Leg Curl (female)
  'leg_curl_debout': '1139412', // Cable Standing Leg Curl (female)
  'leg_extension': '225612', // Lever Leg Extension (female)
  'leg_extension_single': '572612', // Lever One Leg Extension (female)
  'leg_press_calf_raise': '255812', // Lever Seated Calf Press (female)
  'leg_press_narrow': '222412', // Sled 45 degrees Leg Press (female)
  'leg_swings': '257312', // Back Forward Leg Swings (female)
  'long_lever_plank': '046512', // Front Plank (female)
  'low_row_machine': '224612', // Lever Seated Row (female)
  'lu_raises': '1077312', // Weighted Plate LU Raise (female)
  'lying_leg_curl_single': '442712', // Lever Lying Single Leg Curl (female)
  'machine_lateral_raise': '362912', // Lever Lateral Raise (female)
  'marche_inclinee': '520912', // Walking on Incline Treadmill (female)
  'marche_inclinee_matrix': '520912', // Walking on Incline Treadmill (female)
  'marche_inclinee_sur_tapis': '520912', // Walking on Incline Treadmill (female)
  'meadows_row': '1079912', // Landmine One Arm Bent Over Row (female)
  'meadows_row_landmine': '1079912', // Landmine One Arm Bent Over Row (female)
  'medicine_ball_chest_pass': '1149412', // Medicine Ball Chest Pass against Wall (female)
  'mollets_a_la_presse': '255812', // Lever Seated Calf Press (female)
  'mollets_assis_machine': '310612', // Lever Seated Calf Raise (plate loaded) (female)
  'mollets_debout_machine': '221112', // Lever Standing Calf Raise (female)
  'mollets_halteres_debout': '221012', // Dumbbell Standing Calf Raise (female)
  'mollets_smith': '265512', // Smith Standing Leg Calf Raise (female)
  'mollets_unilateral': '1153712', // Hack One Leg Calf Raise (female)
  'mountain_climbers': '464512', // Mountain Climber (female)
  'mountain_climbers_hiit': '464512', // Mountain Climber (female)
  'negative_pull_up': '477412', // Pull-up (negative) (female)
  'nordic_curl': '1080012', // Nordic Hamstring Curl (female)
  'oiseau_elastique': '1154512', // Band Reverse Fly (female)
  'oiseau_halteres_rear_delts': '239212', // Dumbbell Rear Fly (female)
  'oiseau_machine_reverse_pec_deck': '282212', // Lever Seated Reverse Fly (female)
  'oiseau_poulie_basse': '1151812', // Cable Rear Delt Row (female)
  'one_arm_push_up': '1083612', // Single Arm Push-up (female)
  'overhead_extension_poulie': '224812', // Cable Overhead Triceps Extension (rope attachment) (female)
  'overhead_squat': '1081312', // Barbell Overhead Squat (female)
  'overhead_triceps_extension': '248812', // Dumbbell Seated Triceps Extension (female)
  'overhead_walking_lunge': '1081212', // Dumbbell Overhead Lunge (female)
  'pallof_press': '804312', // Cable Horizontal Pallof Press (female)
  'pallof_press_elastique': '804412', // Resistance Band Horizontal Pallof Press (female)
  'pallof_press_isometrique': '1210212', // Standing Isometric Pallof Press Hold (female)
  'pec_deck_butterfly': '242712', // Lever Pec Deck Fly (female)
  'pendulum_squat': '577812', // Lever Pendulum Squat (plate loaded) (female)
  'pike_push_ups': '381812', // Pike Push-up (female)
  'pike_sangles_trx': '108512', // Suspender Pike (female)
  'pilates_hundred': '284612', // Hundred
  'pistol_squat': '298512', // Pistol Squat to Box (female)
  'pistols': '298512', // Pistol Squat to Box (female)
  'planche_inversee': '545412', // Reverse Plank (female)
  'plate_pinch': '1214012', // Plate Pinch (female)
  'pompes_claquees': '701112', // Clap Push-up (female)
  'pompes_declinees': '028012', // Decline Push-up (female)
  'pompes_diamant': '269712', // Diamond Push-up (female)
  'pompes_leste': '1140912', // Weighted Push up with Vest (female)
  'pompes_poids_du_corps': '066512', // Push-up (female)
  'pompes_prise_serree': '261512', // Close Grip Push-up (female)
  'pompes_sangles_trx': '112812', // Suspender Push-up (female)
  'pont_fessier_barre': '296512', // Barbell Glute Bridge (hands on bar) (female)
  'pont_fessier_pieds_sur_banc': '247212', // Glute Bridge Two Legs on Bench (female)
  'pont_fessier_une_jambe_tendue_tenu': '519812', // Single Straight Leg Glute Bridge Hold (female)
  'port_de_sac_de_sable_sur_l_epaule': '1210412', // Weighted Sandbag Carry (Shoulders) (female)
  'port_kettlebell_au_dessus_de_la_tete': '1141112', // Kettlebell Overhead Carry (female)
  'power_clean': '528512', // Barbell Power Clean (female)
  'power_snatch': '1098412', // Barbell Power Snatch (female)
  'press_under': '1069912', // Press Under (female)
  'presse_a_cuisses': '222412', // Sled 45 degrees Leg Press (female)
  'presse_a_cuisses_assise_machine': '260812', // Lever Seated Leg Press (female)
  'presse_a_cuisses_horizontale': '237712', // Lever Horizontal Leg Press (female)
  'presse_a_cuisses_pieds_bas': '222412', // Sled 45 degrees Leg Press (female)
  'presse_a_cuisses_pieds_hauts': '222412', // Sled 45 degrees Leg Press (female)
  'presse_unilaterale': '260912', // Sled 45 degrees One Leg Press (female)
  'prone_incline_curl': '786712', // EZ Barbell Spider Curl (female)
  'prone_t_raise': '320512', // Floor T Raise (female)
  'prone_y_raise': '1122812', // Lying Prone Y Raise (female)
  'pull_over_machine': '1078412', // Lever Pullover (plate loaded) (female)
  'pull_over_poulie_haute': '1070812', // Cable Straight Arm Pulldown (with rope) (female)
  'punch_en_avancant': '602812', // Punch Step Forward (female)
  'punch_en_diagonale': '511212', // Diagonal Punch (female)
  'punchs_alternes': '380212', // Alternate Punching (female)
  'punchs_lateraux': '840912', // Side to Side Punches (female)
  'push_press': '1082412', // Push Press (female)
  'pushdown_triceps_elastique': '526812', // Resistance Band Triceps Pushdown (female)
  'rack_pull': '572012', // Barbell Rack Pull (female)
  'rameur': '226212', // Rowing (with rowing machine) (female)
  'rameur_concept2': '226212', // Rowing (with rowing machine) (female)
  'razor_curl': '1213912', // Razor Curl (female)
  'releve_de_bassin_haltere': '575412', // Dumbbell Hip Thrust (VERSION 2) (female)
  'releve_de_bassin_une_jambe_haltere': '1078212', // Dumbbell Single Leg Hip Thrust (female)
  'releve_de_jambe_barres_paralleles': '244812', // Vertical Leg Raise (On Parallel Bars) (female)
  'releve_de_jambes_banc': '326212', // Lying Leg raise (female)
  'releve_de_jambes_sol': '326212', // Lying Leg raise (female)
  'releves_de_jambe_lateraux': '326212', // Lying Leg raise (female)
  'renegade_row_haltere': '298112', // Dumbbell Renegade Row (female)
  'rentree_du_menton': '315112', // Chin Tuck (female)
  'reverse_curl_avant_bras': '247912', // Barbell Reverse Curl (female)
  'reverse_grip_pushdown': '252012', // Cable Reverse grip Pushdown (female)
  'reverse_lunges': '067612', // Reverse Lunge (leg kick) (female)
  'ring_dips': '1079412', // Ring Dip (female)
  'rkc_plank': '046512', // Front Plank (female)
  'roller': '717512', // Inline Skating (female)
  'romanian_deadlift_halteres': '222212', // Dumbbell Romanian Deadlift (female)
  'rotation_autour_de_la_tete_kettlebell': '710112', // Kettlebell Around Head Rotation (female)
  'rotation_buste_machine': '244412', // Lever Seated Twist (female)
  'rotation_buste_poulie_bas_vers_haut': '1203012', // Cable Standing Lift (female)
  'rotation_du_cou_assis': '805112', // Seated Neck Rotation (female)
  'rotation_externe_elastique': '644112', // Resistance Band Standing External Rotation (female)
  'rotation_thoracique_a_genoux': '805212', // Kneeling Thoracic Rotation (female)
  'rotation_thoracique_allonge': '825212', // Side Lying Thoracic Open Book (female)
  'rotations_controlees_d_epaules_cars': '826412', // Prone Shoulders CARs (female)
  'roulette_abdos_abs_wheel': '233212', // Wheel Rollout (female)
  'row_cal': '226212', // Rowing (with rowing machine) (female)
  'rowing_au_traineau': '256312', // Power Sled Pull Row (female)
  'rowing_barre_bent_over': '224212', // Barbell Bent Over Row (female)
  'rowing_barre_t_buste_appuye': '1130712', // Lever Lying T bar Row (female)
  'rowing_debout_haltere': '343112', // Dumbbell Upright Row (female)
  'rowing_debout_poulie': '223212', // Cable Upright Row (female)
  'rowing_elastique': '091812', // Band seated row (female)
  'rowing_gorille_kettlebell': '1078712', // Kettlebell Gorilla Row (female)
  'rowing_haltere_one_arm': '248212', // Dumbbell Bent Over Row (female)
  'rowing_haut_machine_a_disques': '310012', // Lever High Row (plate loaded) (female)
  'rowing_penche_elastique': '089212', // Band Bent over Row (female)
  'rowing_penche_haltere': '248212', // Dumbbell Bent Over Row (female)
  'rowing_pendlay': '1149812', // Barbell Pendlay Row (female)
  'rowing_poulie_assis_prise_en_v': '603212', // Cable Low Seated Row with V bar (female)
  'rowing_poulie_assis_prise_large': '359812', // Cable Seated Wide grip Row (female)
  'rowing_sangles_trx': '109212', // Suspender Row (female)
  'rowing_t_bar': '310412', // Lever Reverse T-Bar Row (female)
  'running_crossfit': '219612', // Run (female)
  'running_drills_a_skip': '047712', // High Knee Skips (female)
  'running_drills_butt_kicks': '014612', // Butt Kicks (female)
  'running_drills_high_knees': '381712', // High Knee Run (female)
  'russian_twist': '253812', // Russian Twist (female)
  'russian_twist_leste': '253812', // Russian Twist (female)
  'safety_bar_squat': '1155212', // Safety Bar Front Squat (female)
  'salutation_au_soleil': '598012', // Sun Salutation A (female)
  'sauts_de_grenouille': '1080612', // Frog Jump (female)
  'sdt_jambes_tendues': '572112', // Barbell Stiff Legged Deadlift (female)
  'seal_row': '250312', // Barbell Incline Row (female)
  'seated_calf_raise': '310612', // Lever Seated Calf Raise (plate loaded) (female)
  'seated_forward_fold': '525312', // Seated Forward Bend Yoga Pose (female)
  'seated_leg_curl': '225712', // Lever Seated Leg Curl (female)
  'shin_box': '1068212', // Shin Box Switch (female)
  'shoulder_press_machine': '1006712', // Lever Shoulder Press (plate loaded) (VERSION 3) (female)
  'shrimp_squat': '336612', // Shrimp Squat (female)
  'shrug_machine': '310712', // Lever Shrug (plate loaded) (female)
  'shrug_poulie': '706312', // Cable Shrug (female)
  'shrugs_barre_trapezes': '248012', // Barbell Shrug (female)
  'shrugs_halteres_trapezes': '259612', // Dumbbell Shrug (female)
  'shrugs_smith': '705012', // Smith Shrug (female)
  'side_bend': '259712', // Dumbbell Side Bend (female)
  'side_kick': '596112', // Standing Side Kick (female)
  'single_arm_lat_pulldown': '1133112', // Cable One Arm Pulldown (female)
  'single_arm_pushdown': '742512', // Cable One Arm Triceps Pushdown (female)
  'single_leg_calf_raise': '1082612', // Single Leg Calf Raise Off Step (female)
  'single_leg_deadlift': '810312', // Bodyweight Single Leg Deadlift (female)
  'single_leg_stretch': '287212', // Single Leg Stretch (bent knee) (female)
  'sissy_squat_leste': '403212', // Weighted Sissy Squat (female)
  'sit_up_leste': '1071312', // Dumbbell Sit-up (female)
  'sit_ups': '247612', // 3-4 Sit-up (female)
  'skater_jump': '382012', // Skater Hops (female)
  'skierg': '1131012', // Ski Ergometer (female)
  'skierg_cal': '1131012', // Ski Ergometer (female)
  'skierg_pm5': '1131012', // Ski Ergometer (female)
  'skin_the_cat': '1089212', // Skin the Cat (female)
  'skullcrusher_halteres': '225112', // Dumbbell Lying Triceps Extension (female)
  'slam_ball': '254512', // Medicine Ball Overhead Slam (female)
  'slam_ball_derriere_la_tete': '717412', // Behind the Head Ball Slam (female)
  'sled_drag_traineau_tire': '1146612', // Power Sled Drag (female)
  'sled_push': '252412', // Power Sled Push (female)
  'slider_leg_curl': '577212', // Sliding Leg Curl on Floor with Towel (female)
  'smith_machine_hip_thrust': '576112', // Smith Hip Thrust (female)
  'snatch_grip_deadlift': '1209712', // Barbell Snatch grip Deadlift (female)
  'snatch_high_pull': '1070012', // Snatch High Pull (female)
  'souleve_de_terre_elastique': '089512', // Band Deadlift (female)
  'souleve_de_terre_haltere': '248412', // Dumbbell Deadlift (female)
  'souleve_de_terre_kettlebell': '390212', // Kettlebell deadlift (female)
  'souleve_de_terre_roumain_smith': '1121712', // Smith Stiff Legged Deadlift (female)
  'souleve_de_terre_roumain_une_jambe_barre': '263412', // Barbell Single Leg Deadlift (female)
  'souleve_de_terre_smith': '361812', // Smith Deadlift (female)
  'souleve_de_terre_tirage_haut': '1084112', // Sumo Deadlift High Pull (female)
  'spanish_squat': '1214412', // Band Supported Squat (Spanish Squat) (female)
  'spider_curl': '786712', // EZ Barbell Spider Curl (female)
  'split_jerk': '1098512', // Barbell Split Jerk (female)
  'split_squat_bulgare_barre': '222712', // Barbell Single Leg Split Squat (female)
  'split_squat_smith': '311112', // Smith Split Squat (female)
  'spoto_press': '1213812', // Barbell Spoto Press (female)
  'sprint_100m': '521712', // Sprint (female)
  'sprint_200m': '521712', // Sprint (female)
  'sprint_400m': '521712', // Sprint (female)
  'sprint_intervalles_tapis': '521712', // Sprint (female)
  'sprint_intervals': '521712', // Sprint (female)
  'squat_barre_basse': '571912', // Barbell Low Bar Squat (female)
  'squat_bulgare_saute': '1209312', // Bulgarian Jump Squat (female)
  'squat_clean': '1084012', // Barbell Full Clean (female)
  'squat_cosaque': '256912', // Cossack Squat (female)
  'squat_developpe_barre_t': '1083912', // Landmine Squat and Press (female)
  'squat_elastique': '574912', // Band squat (female)
  'squat_haltere': '222012', // Dumbbell Squat (female)
  'squat_lateral': '464812', // Bodyweight Side Squat Step (female)
  'squat_profond_tenu': '779312', // Bodyweight Squat Hold (female)
  'squat_sac_leste_bear_hug': '1210312', // Weighted Sandbag Squat (female)
  'squat_sissy': '572912', // Sissy Squat Bodyweight (female)
  'squat_sumo_barre': '572212', // Barbell Sumo Squat (female)
  'squat_sumo_haltere': '232212', // Dumbbell Sumo Squat (female)
  'squat_sumo_kettlebell': '1078812', // Kettlebell Sumo Squat (VERSION 2) (female)
  'squat_suspension': '114312', // Suspender Squat (female)
  'squat_thrust': '499812', // Squat Thrust (female)
  'squat_une_jambe_sur_box': '703112', // Single Leg Low Box Squat (female)
  'squat_zercher': '575212', // Barbell full Zercher Squat (female)
  'standing_broad_jump': '1140612', // Broad Long Jump (female)
  'standing_calf_raise': '221112', // Lever Standing Calf Raise (female)
  'step_down': '1173212', // Bodyweight Step Down (female)
  'step_up_halteres': '222112', // Dumbbell Step-up (female)
  'stiff_leg_deadlift': '572112', // Barbell Stiff Legged Deadlift (female)
  'straight_knee': '716712', // Knee Thrust (female)
  'strict_ring_dip': '1079412', // Ring Dip (female)
  'strict_toes_to_bar': '1011112', // Hanging Toes to Bar (female)
  'suitcase_carry': '1139712', // Dumbbell Suitcase Carry (female)
  'sumo_deadlift': '251712', // Barbell Sumo Deadlift (female)
  'sumo_deadlift_high_pull': '1084112', // Sumo Deadlift High Pull (female)
  'sumo_high_pull_kettlebell': '1079012', // Kettlebell Sumo High Pull (female)
  'superman': '080412', // Superman (female)
  'svend_press': '1071612', // Standing Plate Press (female)
  'tapis_de_course': '219712', // Run on Treadmill (female)
  'tate_press': '1077112', // Dumbbell Tate Press (female)
  'tenue_trap_bar': '575912', // Trap Bar Farmers Carry (female)
  'thruster': '1081512', // Barbell Thruster (female)
  'thruster_kettlebell': '451712', // Kettlebell Thruster (female)
  'tibialis_raise': '1210112', // Standing Tibialis Raise Wall Supported (female)
  'tirage_bas_iso_lateral': '1078612', // Lever Low Row (plate loaded) (female)
  'tirage_corde_bras_tendus': '1070812', // Cable Straight Arm Pulldown (with rope) (female)
  'tirage_de_traineau': '1131212', // Power Sled Pull (female)
  'tirage_haut_kettlebell': '1079012', // Kettlebell Sumo High Pull (female)
  'tirage_horizontal_seated_row': '708012', // Cable Seated Row (female)
  'tirage_horizontal_unilateral': '359712', // Cable One Arm Twisting Seated Row (female)
  'tirage_menton_smith': '1150912', // Smith Upright Row (female)
  'tirage_poitrine_lat_pulldown': '224712', // Cable Bar Lateral Pulldown (female)
  'tirage_poitrine_machine': '1139312', // Lever Lateral Pulldown (plate loaded) (female)
  'tirage_poitrine_prise_inversee_poulie': '1161212', // Cable Twin Handle Reverse Grip Lat Pulldown (female)
  'tirage_vertical_machine_convergente': '1077212', // Lever Cross Lat Pulldown (VERSION 2) (female)
  'toes_to_bar': '1011112', // Hanging Toes to Bar (female)
  'toucher_orteils': '1080812', // Lying Toe Touch (female)
  'touchers_d_epaule_gainage': '466012', // Shoulder Tap (female)
  'touchers_de_talons': '380112', // Alternate Heel Touchers (female)
  'traction_assistee': '252912', // Assisted Pull-up (female)
  'traction_aux_anneaux': '1076912', // Ring Pull-up (female)
  'traction_commando': '527012', // Commando Pull-up (female)
  'traction_verticale_machine': '707112', // Lever Front Pulldown (female)
  'tractions_larges': '362712', // Wide Grip Pull-Up (female)
  'tractions_lestees': '1070712', // Weighted Pull-up (female)
  'tractions_neutres': '711612', // Pull-up (neutral grip) (female)
  'tractions_scapulaires': '1079612', // Scapular Pull-up (female)
  'tractions_sternum_gironda': '1082812', // Sternum Pull-up (Gironda) (female)
  'tractions_supination': '237912', // Chin-Up (female)
  'tractions_supination_leste': '1070512', // Weighted Chin-up (female)
  'trap_bar_deadlift': '575812', // Trap Bar Deadlift (female)
  'traversee_de_disques_pince': '1214012', // Plate Pinch (female)
  'triceps_machine': '361412', // Lever Triceps Extension (female)
  'tuck_front_lever': '1088412', // Hanging Tucked Front Lever Hold (female)
  'tuck_jumps': '717112', // Squat Tuck Jump (female)
  'turkish_get_up': '1149712', // Kettlebell Turkish Get-up (Squat style) (female)
  'v_ups': '082512', // V-up (female)
  'vario_technogym': '362412', // Walk Elliptical Cross Trainer (female)
  'velo_de_biking_spinning': '226412', // Stationary Bike Run (version 3) (female)
  'velo_elliptique': '362412', // Walk Elliptical Cross Trainer (female)
  'velo_statique_technogym': '226412', // Stationary Bike Run (version 3) (female)
  'viking_press': '1146812', // Lever Standing Viking Press (female)
  'waiter_curl': '1077412', // Dumbbell Waiter Biceps Curl (female)
  'wall_balls': '1080912', // Medicine Ball Throw Squat with Wall (female)
  'wall_sit': '669612', // Sit (wall) (female)
  'weighted_plank': '046512', // Front Plank (female)
  'windmill_kettlebell': '451912', // Kettlebell Windmill (female)
  'woodchop_poulie': '804712', // Cable Standing Wood Chopper (female)
  'wrist_roller': '1082912', // Wrist Roller (female)
  'z_press': '1211512', // Barbell Z Press (female)
  'z_press_barre': '1211512', // Barbell Z Press (female)
};

/** La vidéo homme dont cette vidéo femme est la version femme (pour reprendre son image fixe) */
const HOMME_DE_FEMME: Record<string, string> = {};
for (const [cle, f] of Object.entries(EXO_FEMME)) if (EXO[cle] && !HOMME_DE_FEMME[f]) HOMME_DE_FEMME[f] = EXO[cle];
export const videoHommeDe = (id: string): string | null => HOMME_DE_FEMME[id] ?? null;
