/**
 * Vidéos Gym visual des exercices (1er décembre 2026, licence achetée, facture IN021271). Fond blanc, 720p, sans son.
 * Généré depuis la correspondance du catalogue (dossier gv), ne pas modifier à la main. Clé : demoSlug(nom).
 * Dans l’app : les vidéos des exercices des programmes (hors ligne). Les autres : en ligne (videosEnLigne.ts).
 */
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
  'air_squat': '480512',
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
  'cable_kickback': '086012',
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
  'donkey_kicks': '603812',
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
  'kick_back_poulie': '086012',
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
  'plyo_push_ups': '127312',
  'pogo_jumps': '907012',
  'pompes_declinees': '027912',
  'pompes_diamant': '028312',
  'pompes_poids_du_corps': '066212',
  'pompes_sangles_trx': '080612',
  'power_clean': '528512',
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
  'side_bend': '000212',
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
  'slam_ball': '653012',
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
  'straight_arm_pulldown': '023712',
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
  'coup_de_pied_arriere_machine': '660112', // Lever Glute Press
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
};

/** L’identifiant Gym visual de cette clé d’exercice, ou null */
export function idVideoDeCle(cle: string): string | null {
  return EXO[cle] ?? null;
}

/** La vidéo rangée dans l’app (module require), ou null si elle est en ligne */
export function videoLocale(id: string): number | null {
  return LOCALES[id] ?? null;
}
