/**
 * 18 décembre 2026 : lot 4 Gym visual complet. Chaque vidéo homme du lot est reliée à un exercice (ou listée avec sa
 * raison), chaque exercice créé a son muscle, son matériel, son unité et sa vidéo, la table des versions femme ne pointe
 * que vers des vidéos femme achetées, et un profil femme voit la version femme.
 */
jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: {} }));
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { idVideoExo } from '@/lib/v2/programmes/videosExo';
import { EXO_FEMME, clesVideo, idVideoHommeDeCle } from '@/lib/v2/programmes/videosArt';
import { vignetteVideo } from '@/lib/v2/programmes/vignettesArt';
import { materielDe } from '@/lib/v2/seance/materielBiblio';
import { musclesDeExo } from '@/lib/v2/programmes/musclesExos';
import { definirGenreVideos, genreVideosDe } from '@/lib/v2/programmes/genreVideos';

/** Les vidéos homme (ou sans genre) du lot 4 */
const LOT4_HOMME: string[] = [
  '505312', '405812', '045912', '000612', '564912', '050712', '145312', '819412', '435412', '082612', '527312', '550812',
  '487912', '950012', '527512', '083212', '213012', '475612', '461912', '045412', '483812', '1126112', '1163612', '1018112',
  '518712', '002812', '297612', '727912', '1016412', '057212', '001712', '461812', '832612', '1161112', '018012', '021812',
  '119412', '030012', '298012', '1057212', '046612', '723012', '320012', '057312', '717912', '058112', '421412', '187012',
  '228512', '057912', '1101512', '075212', '343612', '410212', '503512', '1016512', '1082712', '296412', '304812', '016812',
  '866412', '474212', '807512', '059312', '405112', '649412', '152612', '175612', '159712', '1214312', '100412', '009912',
  '004612', '005412', '007812', '106312', '119712', '495012', '1210612', '1004812', '754912', '038112', '512112', '155712',
  '408912', '858312', '295112', '103912', '344812', '1080412', '085112', '1016912', '137212', '371312', '1007612', '000912',
  '407512', '372412', '015112', '386912', '025912', '396812', '030212', '130012', '075312', '107412', '391012', '496412',
  '725112', '552212', '786912', '001912', '081512', '145112', '097812', '078812', '016212', '1103212', '022012', '889912',
  '039612', '043712', '293912', '060312', '060412', '882412', '484712', '1080512', '901112', '1195412', '463212', '257112',
  '637012', '463112', '1193612', '854512', '294512', '484412', '548212', '116612', '588112', '862612', '276512', '887712',
  '695712', '321712', '635112', '424312', '1173012', '084812', '1124912', '1038512', '329312', '1060512', '438412', '382412',
  '136812', '463012', '924312', '667312', '142812', '134612', '183612', '140312', '061312', '1209112', '851312', '1138312',
  '1138212', '029312', '086712', '735912', '521812', '635712', '303712', '309112', '1214712', '1211912', '135412', '291812',
  '292712', '052912', '332312', '130612', '966912', '417012', '097912', '620112', '245912', '149612', '1038612', '349312',
  '141012', '1173612', '073412', '975212', '984912', '1212012', '045512', '1120412', '1096112', '1097212', '099312', '433912',
  '065112', '023812', '064812', '859212', '192312', '935312', '142412', '137712', '183812', '315012', '418312', '1185112',
  '424412', '514312', '1209612', '386312', '1209012', '566812', '1213412', '1213312', '1213212', '1213112', '1213012', '1212912',
  '1212812', '1212712', '1212612', '1212512', '1212412', '1212312', '1212212', '1212112', '1214812', '1214212', '1057412', '1088512',
  '904412', '330012', '472612', '777612', '297212', '496612', '502012', '370512', '155512', '461612', '482412', '737012',
  '460812', '854312', '451212', '019012', '012612', '353112', '667012', '602712', '1106212', '231212', '023012', '672512',
  '276112', '817712', '1077712', '1029512', '1029612', '1029712', '1029812', '1029912', '458812', '885212', '672912', '672712',
  '1044212', '1044312', '1044412', '1044512', '673112', '764312', '652612', '1044912', '1030012', '1030112', '1030212', '1030312',
  '1030412', '888012', '471312', '470912', '939312', '694412', '523012', '1098012', '482912', '040712', '226712',
];

/** Les vidéos femme du lot 4 */
const LOT4_FEMME: string[] = [
  '824112', '094512', '1081112', '573412', '380112', '1079812', '244412', '528012', '244812', '466012', '643012', '1080812',
  '254012', '701612', '913412', '1132812', '1163512', '1083512', '1131112', '364812', '1083912', '1078112', '252912', '089512',
  '1161212', '603212', '359812', '1130712', '248412', '298112', '1082812', '1078712', '360712', '1077212', '310012', '1078612',
  '1139312', '1078412', '707112', '1079612', '361812', '080412', '1070512', '578212', '1080612', '056412', '296512', '275612',
  '231312', '088112', '575412', '1078212', '317712', '519812', '263412', '1121712', '1214412', '574912', '222712', '263812',
  '247812', '222612', '572212', '943812', '735012', '221912', '232212', '429512', '1078812', '464812', '237712', '344712',
  '114312', '403212', '1072212', '266812', '572512', '1072312', '252812', '091312', '975312', '267812', '974812', '261512',
  '699412', '1071712', '742212', '1140912', '1081412', '1083412', '1076912', '257512', '511012', '225012', '1072512', '223012',
  '706312', '1146912', '740212', '343112', '710112', '1205112', '310712', '107512', '1209412', '256912', '616712', '825512',
  '805212', '877312', '826412', '590412', '518512', '051212', '1146712', '1173112', '393112', '257412', '805112', '1070112',
  '639012', '432312', '429812', '428912', '843812', '184912', '185012', '545412', '1142412', '525112', '381712', '014612',
  '047712', '1214012', '1210212', '1210112', '1214612', '256312', '1211812', '1071312', '254512', '715912', '952712', '314112',
  '568612', '1210412', '1210312', '703112', '222812', '1173212', '669612', '1202412', '1107312', '631412', '1208912', '1211012',
  '1213912', '376412', '1211112', '1154512', '711612', '1209712', '825212', '826512', '668512', '025412', '1210812', '1210912',
  '1213512', '315112', '1141112', '1146612', '1213812', '1211512', '1209812', '1209512', '1210512', '1209912', '1211412', '1211712',
  '1211212', '1210712', '1209312', '1214512', '1214112', '1213712', '1213612', '1211612', '1210012', '1088612', '527012', '780912',
  '297312', '1069912', '716712', '499812', '222012', '508212', '511212', '510912', '1068212', '789812', '093612', '258112',
  '303312', '380212', '596112', '602812', '1106112', '708312', '1203012', '585212', '1203212', '840912', '990412', '1098612',
  '848312', '881012', '717512', '259712', '260812',
];

/** Toutes les vidéos femme achetées (lots 1 à 4) */
const FEMMES = new Set<string>([
  '013512', '014612', '015612', '025412', '027512', '028012', '046512', '047712', '050912', '051012', '051112', '051212',
  '051612', '055912', '056412', '066512', '067112', '067612', '069212', '078112', '080412', '082512', '088112', '089212',
  '089512', '089612', '089912', '090512', '090712', '091312', '091412', '091812', '092012', '093612', '094512', '1000112',
  '1006712', '1011112', '1017112', '105612', '1057812', '1058512', '1067912', '106812', '1068212', '1069812', '1069912', '1070012',
  '1070112', '107012', '1070512', '1070712', '1070812', '1071312', '1071612', '1071712', '1072012', '1072212', '1072312', '1072512',
  '107512', '1076912', '1077112', '1077212', '1077312', '1077412', '1077512', '1077812', '1077912', '1078012', '1078112', '1078212',
  '1078412', '1078612', '1078712', '1078812', '1079012', '1079212', '1079412', '1079612', '1079712', '1079812', '1079912', '1080012',
  '1080612', '1080812', '1080912', '1081112', '1081212', '1081312', '1081412', '1081512', '1082412', '1082612', '1082812', '1082912',
  '1083312', '1083412', '1083512', '1083612', '1083812', '1083912', '1084012', '1084112', '108512', '1088312', '1088412', '1088612',
  '1089212', '109112', '109212', '1097912', '1098112', '1098212', '1098412', '1098512', '1098612', '110412', '1106112', '110712',
  '1107312', '1109412', '111312', '1121712', '1122212', '1122812', '1122912', '112312', '1123912', '112812', '1130712', '1131012',
  '1131112', '1131212', '1131312', '1132112', '1132512', '1132812', '1133012', '1133112', '1136612', '1138812', '1139312', '1139412',
  '1139712', '1139912', '1140512', '1140612', '1140712', '1140912', '1141012', '1141112', '1142412', '1142512', '1142612', '114312',
  '1145312', '1145912', '1146112', '1146612', '1146712', '1146812', '1146912', '1149412', '1149712', '1149812', '1150312', '1150512',
  '1150912', '1151012', '1151812', '1153712', '1154512', '1155212', '1156012', '1157212', '1161212', '1163512', '1173112', '1173212',
  '1177212', '118212', '1202412', '1203012', '1203212', '1205112', '1208912', '1209312', '1209412', '1209512', '1209712', '1209812',
  '1209912', '1210012', '1210112', '1210212', '1210312', '1210412', '1210512', '1210712', '1210812', '1210912', '1211012', '1211112',
  '1211212', '1211412', '1211512', '1211612', '1211712', '1211812', '1213512', '1213612', '1213712', '1213812', '1213912', '1214012',
  '1214112', '1214412', '1214512', '1214612', '140212', '140612', '184712', '184912', '185012', '214512', '214612', '216012',
  '219612', '219712', '221012', '221112', '221312', '221412', '221512', '221612', '221812', '221912', '222012', '222112',
  '222212', '222312', '222412', '222612', '222712', '222812', '223012', '223212', '223312', '223412', '223712', '223812',
  '223912', '224212', '224612', '224712', '224812', '224912', '225012', '225112', '225212', '225312', '225412', '225612',
  '225712', '226212', '226412', '228012', '228112', '229012', '229912', '231312', '232212', '233212', '235612', '236912',
  '237212', '237412', '237712', '237912', '238012', '238312', '238412', '238612', '238812', '239012', '239112', '239212',
  '242712', '243512', '243712', '243812', '244012', '244112', '244412', '244512', '244812', '245212', '245312', '245712',
  '246012', '247112', '247212', '247612', '247712', '247812', '247912', '248012', '248212', '248412', '248812', '249712',
  '250112', '250212', '250312', '251012', '251412', '251712', '252012', '252412', '252812', '252912', '253012', '253712',
  '253812', '254012', '254512', '254612', '255812', '256312', '256512', '256912', '257312', '257412', '257512', '258112',
  '258412', '259612', '259712', '260412', '260812', '260912', '261512', '263412', '263812', '263912', '264612', '265512',
  '266812', '267712', '267812', '269212', '269712', '275612', '279412', '282212', '284312', '284612', '286112', '287212',
  '287312', '296512', '297312', '298112', '298312', '298512', '300912', '303312', '305012', '305412', '307112', '310012',
  '310412', '310612', '310712', '311112', '311512', '313312', '314112', '315112', '317712', '318212', '320512', '320812',
  '325212', '326212', '336612', '343112', '344712', '359212', '359712', '359812', '359912', '360512', '360712', '361112',
  '361212', '361412', '361812', '362012', '362412', '362712', '362912', '364812', '376412', '380112', '380212', '381112',
  '381712', '381812', '382012', '384412', '389812', '390212', '393112', '394812', '403212', '428912', '429512', '429812',
  '431912', '432312', '442712', '451712', '451912', '452512', '453212', '464212', '464512', '464812', '466012', '466212',
  '477412', '481112', '490212', '499612', '499812', '508212', '510912', '511012', '511212', '518512', '519812', '520912',
  '521712', '525112', '525212', '525312', '526412', '526812', '527012', '528012', '528512', '530012', '545112', '545412',
  '547612', '568612', '569412', '571712', '571812', '571912', '572012', '572112', '572212', '572512', '572612', '572912',
  '573412', '573512', '574912', '575212', '575412', '575812', '575912', '576112', '577212', '577612', '577712', '577812',
  '578112', '578212', '578612', '585212', '590412', '596112', '598012', '602812', '603212', '616712', '621212', '631012',
  '631412', '639012', '643012', '644112', '648412', '656712', '668512', '669612', '673412', '679812', '699412', '700212',
  '700312', '700512', '700712', '700812', '701112', '701612', '703112', '704512', '705012', '706312', '706412', '707112',
  '708012', '708112', '708312', '709012', '710112', '711612', '712712', '715712', '715912', '716612', '716712', '717112',
  '717412', '717512', '725312', '735012', '740012', '740112', '740212', '741012', '742012', '742212', '742512', '742812',
  '745412', '758912', '779312', '780912', '786712', '789812', '797112', '800012', '804312', '804412', '804712', '805112',
  '805212', '808712', '809812', '810312', '810612', '824112', '825212', '825512', '825912', '826412', '826512', '837212',
  '840912', '843812', '848312', '869612', '872212', '877312', '881012', '882512', '913412', '943812', '952612', '952712',
  '953212', '960012', '968612', '968812', '973012', '973912', '974812', '975312', '990412',
]);

/** Les vidéos du lot 4 qui ne sont reliées à rien, avec la raison */
const NON_RELIEES: Record<string, string> = {
  '950012': "Suspender Pike : c’est l’exercice Pike (Sangles TRX), déjà dans l’app ; Jack Knife (Suspension) reste sans vidéo",
  '1132812': "Curl Un Bras (Poulie) a sa vidéo homme 019012 et sa version femme exacte 258112 ; 1132812 (version 2) pas utilisée",
  '060312': "Lever Shoulder Press (plate loaded) 060312 : même machine que la vidéo déjà reliée (version 3, 231812), rien à créer",
  '1209412': "PVC Pass Through (female) 1209412 : un bâton au lieu de la serviette, pas la même version du mouvement",
  '1060512': "même mouvement que Dips Triceps (Assisté), déjà relié (machine assistée à genoux)",
  '966912': "Plank from Knees 966912 : même exercice que Knee Plank, déjà relié",
  '097912': "même mouvement que Pallof Press (Élastique), déjà relié (424012)",
  '073412': "Sit (wall) 073412 : même exercice que Wall Sit, déjà relié",
  '1202412': "Cable Single Leg Romanian Deadlift (female) 1202412 : à la poulie, pas la version femme de l’exercice à l’haltère ; un exercice poulie à part gênerait la recherche « curl poulie »",
  '1097212': "Dumbbell Incline Stretch Curl 1097212 : même exercice que Curl Incliné (Haltères), déjà relié",
  '065112': "Pull-up (wide grip) 065112 : même exercice que Tractions Larges, déjà relié",
  '859212': "Pigeon Pose 859212 : même étirement que Étirement Pigeon, déjà relié",
  '192312': "étirement des ischios aidé par un partenaire (192312) : Étirement Ischios Allongé a déjà sa vidéo exacte (avec serviette)",
  '935312': "Wall Supported Front Leg Swing 935312 : même mouvement que Leg Swings, déjà relié",
  '137712': "Calf Stretch With Hands Against Wall 137712 : même étirement que Étirement Mollet au Mur, déjà relié",
  '418312': "Dumbbell Seated Cuban Press 418312 : même exercice que Cuban Press, déjà relié",
  '1209612': "Barbell Staggered Stance Hip Thrust 1209612 : même exercice que B-Stance Hip Thrust, déjà relié",
  '854312': "90 to 90 Switch 854312 : même mouvement que 90 90 Hip Switch, déjà relié",
};

/** Les exercices créés pour le lot 4 */
const CREES: string[] = [
  "Curl Marteau (Kettlebell)",
  "Squat Tirage (Sangles TRX)",
  "Tirage Croisé à Genou (Élastique)",
  "Rowing Haut (Machine à Disques)",
  "Pont Fessier Une Jambe Tendue Tenu",
  "Squat Sumo Pause 3 Secondes",
  "Split Squat Bulgare Goblet (Haltère)",
  "Fentes Latérales (Haltère)",
  "Pompes Inclinées aux Anneaux",
  "Oiseau Penché Prise Pronation (Poulie)",
  "Rotation autour de la Tête (Kettlebell)",
  "Dislocations d’Épaules (Serviette)",
  "Étirement Bretzel Allongé",
  "Squat Cosaque",
  "Étirement Grenouille Balancé",
  "Rotations Contrôlées de Hanche (CARs)",
  "Rotation Thoracique à Genoux",
  "Étirement Scorpion",
  "Rotations Contrôlées d’Épaules (CARs)",
  "Enfiler l’Aiguille",
  "Glissements Scapulaires au Mur",
  "Saut en Contrebas (Depth Jump)",
  "Sauts sur Une Jambe",
  "Fentes Sautées",
  "Marche du Crabe",
  "Pompes Dive Bomber",
  "Pronation de l’Avant-bras",
  "Extension des Doigts (Élastique)",
  "Lift Poulie à Genou",
  "Pompes Hindoues",
  "Squat Hindou",
  "Lancer de Médecine Ball au-dessus de la Tête",
  "Lancer de Médecine Ball par en Dessous",
  "Extension du Cou au Harnais",
  "Épaulé Suspendu (Sac de Sable)",
  "Sac de Sable sur l’Épaule",
  "Tractions Archer",
  "Body Saw (Gainage)",
  "Pompes Pseudo Planche",
  "Cercles de Chevilles",
  "Balancier de Jambe Latéral",
  "Rotation du Cou Assis",
  "Rotations des Épaules",
  "Genou Poitrine Debout",
  "Cercles de Poignets",
  "Étirement Grand Dorsal à Genoux",
  "Étirement du Cou en Flexion",
  "Étirement Latéral du Cou",
  "Étirement Quadriceps Allongé sur le Côté",
  "Étirement Soléaire en Fente Profonde",
  "Étirement Latéral Debout",
  "Étirement Extenseurs du Poignet",
  "Étirement Fléchisseurs du Poignet",
  "Halo (Disque)",
  "Rowing au Traîneau",
  "Marche Valise (Barre)",
  "Bottoms Up Press à Genou (Kettlebell)",
  "Arraché Double (Kettlebell)",
  "Demi Turkish Get-up (Kettlebell)",
  "Gainage de l’Ours",
  "Bûcheron au Poids du Corps",
  "Retournement de Pneu",
  "Coups de Masse sur Pneu",
  "Port de Sac de Sable sur l’Épaule",
  "Squat Une Jambe sur Box",
  "Fentes Latérales (Barre)",
  "Step Down",
  "Soulevé de Terre Roumain Une Jambe (Haltère)",
  "Clamshell en Gainage Latéral",
  "Curl des Doigts (Barre)",
  "Curl Poignets Inversé (Machine)",
  "Razor Curl",
  "Oiseau (Élastique)",
  "Pull Over (Barre)",
  "Posture 90/90 Penché en Avant",
  "Squat Sumo Profond Tenu",
  "Étirement Fessier Assis",
  "Rotation de Hanche Debout",
  "Étirement Extenseurs du Cou",
  "Rentrée du Menton",
  "Jefferson Curl (Kettlebell)",
  "Port Kettlebell au-dessus de la Tête",
  "Sled Drag (Traîneau Tiré)",
  "Z Press (Barre)",
  "Squat Landmine",
  "Curl 21 (Barre EZ)",
  "Élévation LU (Haltères)",
  "Rowing Un Bras avec Rotation (Poulie)",
  "Traction Sautée",
  "Power Jerk (Barre)",
  "Squat Bulgare Sauté",
  "Élévation du Soléaire en Fente",
  "Développé Épaules sur Butées (Barre)",
  "Muscle-up Sauté",
  "Transition Muscle-up (Barre Basse)",
  "Pompes en Équilibre Excentriques",
  "Équilibre contre le Mur",
  "Équilibre Tirage des Talons",
  "Équilibre Tirage des Orteils",
  "Pompes Tuck Planche",
  "Planche Demi Tendue",
  "Planche Demi Écartée",
  "Tuck Planche Avancée",
  "Grenouille Bras Tendus",
  "Front Lever Demi Tendu",
  "Front Lever Une Jambe",
  "Front Lever Écarté",
  "Tirage Corde à Genoux (Poulie)",
  "Curl Poignets (Pince à Ressort)",
  "Roulé sur Ballon Suisse",
  "Goblet Squat Talons Surélevés (Haltère)",
  "Réception Une Jambe (Box)",
  "Étirement Mollet Genou sur Box",
  "Passage par-dessus la Box",
  "Balle sous l’Extérieur de la Cuisse",
  "Back Lever Groupé",
  "Front Lever Groupé Avancé",
  "Planche Penchée",
  "Traction Commando",
  "Essuie-glace Allongé Buste Relevé",
  "Squat Thrust",
  "Punch en Diagonale",
  "Frappe vers le Bas (Ground and Pound)",
  "Shin Box",
  "Étirement Adducteurs en Fente Latérale",
  "Punchs Alternés",
  "Punch en Avançant",
  "Chien Tête en Haut",
  "Esquive et Punch Latéral",
  "Flexion Dorsale de Cheville",
  "Punchs Latéraux",
  "Jab au Sac",
  "Cross au Sac",
  "Crochet Haut au Sac",
  "Crochet Bas au Sac",
  "Uppercut au Sac",
  "Cross Hook Kick",
  "Enchaînement Cross Crochet Cross",
  "Enchaînement Droite Crochet Gauche",
  "Enchaînement Jab Cross Crochet Uppercut",
  "Enchaînement Jab Cross Esquive Cross Crochet",
  "Enchaînement Cross Uppercut Cross Crochet",
  "Enchaînement Esquive Esquive Crochet Cross",
  "Uppercuts Vitesse Max",
  "Esquive et Punchs Avant",
  "Uppercuts sur Place",
  "Jab en Trottinant",
  "Jab Lesté (Haltères)",
  "Cross Lesté (Haltères)",
  "Crochet Haut Lesté (Haltères)",
  "Crochet Bas Lesté (Haltères)",
  "Uppercut Lesté (Haltères)",
  "Jab à la Poulie",
  "Front Kicks Alternés sur Place",
  "Tir en Suspension",
  "Frappe de Baseball",
  "Roller",
  "Corde à Sauter Pas Alternés",
  "Presse à Cuisses Assise (Machine)",
  "Squat Large au Poids du Corps",
  "Slam Ball derrière la Tête",
  "Pompes Claquées",
  "Donkey Kick (Smith)",
  "Flexion Latérale sur Banc à 45 Degrés",
];

const cle = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

describe('lot 4 Gym visual complet', () => {
  afterEach(() => definirGenreVideos('homme'));

  it('chaque vidéo homme du lot 4 est reliée, ou listée avec sa raison', () => {
    const reliees = new Set<string>([...clesVideo().map((c) => idVideoHommeDeCle(c) as string), ...Object.values(EXO_FEMME)]);
    const oubliees = LOT4_HOMME.filter((id) => !reliees.has(id) && !NON_RELIEES[id]);
    expect(oubliees).toEqual([]);
    for (const [id, raison] of Object.entries(NON_RELIEES)) expect({ id, raison: raison.length > 10 }).toEqual({ id, raison: true });
  });

  it('chaque exercice créé : dans la bibliothèque, muscle, matériel, unité, vidéo et image fixe', () => {
    const faux: string[] = [];
    for (const nom of CREES) {
      const e = EXERCISE_LIBRARY.find((x) => x.name === nom);
      if (!e) { faux.push(`${nom} : absent`); continue; }
      if (!e.muscle) faux.push(`${nom} : muscle`);
      if (!e.unit) faux.push(`${nom} : unité`);
      if (!materielDe(nom).length) faux.push(`${nom} : matériel`);
      if (!musclesDeExo(nom)) faux.push(`${nom} : muscles`);
      const id = idVideoExo(nom);
      if (!id) faux.push(`${nom} : vidéo`);
      else if (!vignetteVideo(id)) faux.push(`${nom} : image fixe`);
    }
    expect(faux).toEqual([]);
  });

  it('aucun doublon de nom dans la bibliothèque', () => {
    const vus = new Map<string, string>();
    const doublons: string[] = [];
    for (const e of EXERCISE_LIBRARY) {
      const k = cle(e.name);
      if (vus.has(k)) doublons.push(`${vus.get(k)} / ${e.name}`);
      vus.set(k, e.name);
    }
    expect(doublons).toEqual([]);
  });

  it('EXO_FEMME : seulement des vidéos femme achetées, sur une clé reliée à une autre vidéo', () => {
    const faux = Object.entries(EXO_FEMME).filter(([k, f]) => !FEMMES.has(f) || !idVideoHommeDeCle(k) || idVideoHommeDeCle(k) === f);
    expect(faux).toEqual([]);
    expect(Object.keys(EXO_FEMME).length).toBeGreaterThan(500);
    expect(LOT4_FEMME.every((id) => FEMMES.has(id))).toBe(true);
  });

  it('profil femme : la version femme avec l’image fixe de la vidéo homme ; sinon la vidéo homme', () => {
    expect(idVideoExo('Power Clean')).toBe('064812');
    definirGenreVideos('femme');
    expect(idVideoExo('Power Clean')).toBe('528512');
    expect(idVideoExo('Child Pose')).toBe('094512');
    expect(vignetteVideo(idVideoExo('Child Pose') as string)).toBe(vignetteVideo('505312'));
    // sans version femme : la vidéo homme
    expect(idVideoExo('Squat Tirage (Sangles TRX)')).toBe('727912');
    definirGenreVideos('homme');
    expect(idVideoExo('Child Pose')).toBe('505312');
  });

  it('genre inconnu ou autre : homme par défaut', () => {
    expect(genreVideosDe({ gender: 'female' })).toBe('femme');
    expect(genreVideosDe({ gender: 'female', genreDeclare: 'autre' })).toBe('homme');
    expect(genreVideosDe({ gender: 'neutral' })).toBe('homme');
    expect(genreVideosDe({ gender: 'male' })).toBe('homme');
    expect(genreVideosDe(null)).toBe('homme');
  });

  it('les cas douteux : l’exercice exact', () => {
    expect(idVideoExo('Curl Marteau (Kettlebell)')).toBe('1163612');
    expect(idVideoExo('Squat Tirage (Sangles TRX)')).toBe('727912');
    expect(idVideoExo('Rowing Haut (Machine à Disques)')).toBe('058112');
    expect(idVideoExo('Pont Fessier Une Jambe Tendue Tenu')).toBe('649412');
    expect(idVideoExo('Squat Sumo Pause 3 Secondes')).toBe('735012');
    expect(idVideoExo('Pompes Inclinées aux Anneaux')).toBe('786912');
    expect(idVideoExo('Oiseau Penché Prise Pronation (Poulie)')).toBe('1103212');
    expect(idVideoExo('Rotation autour de la Tête (Kettlebell)')).toBe('293912');
    expect(idVideoExo('Front Kick (Teep)')).toBe('461612');
    expect(idVideoExo('Flexion Dorsale de Cheville')).toBe('276112');
    expect(idVideoExo('Air Squat')).toBe('119712');
    expect(idVideoExo('Squat Complet')).toBe('004312');
    expect(idVideoExo('Pike (Sangles TRX)')).toBe('727412');
    expect(idVideoExo('Coup de Pied Arrière (Machine)')).toBe('1077712');
  });
});
