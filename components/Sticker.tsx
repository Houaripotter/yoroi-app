/**
 * components/Sticker.tsx : les stickers d'INRO (30 octobre 2026)
 *
 * Demande de Houari : plus d'icônes ni d'animations qui servent d'illustration,
 * des stickers à la place, comme dans Yoroi. Style choisi : A, kawaii.
 * Un seul composant central. Les images sont chargées par des require()
 * statiques, comme le veut Metro.
 *
 * Les petites icônes purement fonctionnelles restent des icônes : retour,
 * croix, chevron, plus, moins, coche, recherche, partage, poubelle d'action.
 *
 * Le sticker est dessiné un peu plus grand que l'icône qu'il remplace (le
 * contour blanc prend de la place), avec une marge négative : la mise en
 * page ne bouge pas.
 */
import React from 'react';
import { Image, type ImageSourcePropType, type ImageStyle, type StyleProp } from 'react-native';
import { Ionicons } from '@/components/IoniconsRTL';
import { useTheme } from '@/hooks/useTheme';

export type StickerName =
  | 'inro' | 'inro_ouvert' | 'nouveau' | 'sapin' | 'citrouille' | 'flocon' | 'cadeau' | 'fete' | 'alerte' | 'ambulance' | 'ampoule' | 'avion_papier' | 'bacterie' | 'biberon' | 'bouclier' | 'bouee' | 'bulle' | 'cadenas' | 'calculatrice' | 'calendrier' | 'carnet' | 'cartes' | 'casque_audio' | 'casque_militaire' | 'cerveau' | 'chrono' | 'cle' | 'cloche' | 'coeur' | 'comprimes' | 'corbeille' | 'corps' | 'diplome' | 'document' | 'dossier' | 'eclair' | 'engrenage' | 'estomac' | 'etoile' | 'feuille' | 'flacon' | 'foie' | 'gants' | 'garrot' | 'gelule' | 'globe' | 'goutte' | 'graphique' | 'gyrophare' | 'helicoptere' | 'horloge' | 'idee' | 'inhalateur' | 'jauge' | 'lit' | 'livre' | 'loupe' | 'lune' | 'machine' | 'main' | 'maison' | 'masque' | 'microscope' | 'molecule' | 'moniteur' | 'montagne' | 'nuage' | 'oeil' | 'os' | 'oxygene' | 'palette' | 'pansement' | 'petri' | 'poche' | 'poison' | 'poumons' | 'profil' | 'pse' | 'radio' | 'rein' | 'repere' | 'sablier' | 'sac_medical' | 'sang' | 'seringue' | 'soleil' | 'spray' | 'stethoscope' | 'telephone' | 'thermometre' | 'transmissions' | 'trophee' | 'trousse' | 'tube' | 'virus'
  // 3 novembre 2026 : la lanterne du bouton Jour, Nuit, Auto, Tactique de l'accueil
  | 'lanterne' | 'lanterne_nuit'
  | 'avion' | 'casque_chantier' | 'passation' | 'hamac' | 'porte_hotel' | 'badge' | 'billet_avion' | 'billets' | 'ecran' | 'calendrier_croix' | 'retour_maison' | 'tour_monde'
  // 1er novembre 2026 : les stickers des raccourcis qui n'en avaient pas
  | 'badge_hopital' | 'bistouri' | 'bloc_notes' | 'boussole' | 'brancard' | 'carton_materiel' | 'cible' | 'coche_valide' | 'coeur_baisse' | 'conversion' | 'crayon' | 'cubes' | 'dossier_export' | 'ecusson_medic' | 'etiquette_triage' | 'flacon_vaccin' | 'groupe_sanguin' | 'interaction' | 'livre_ouvert' | 'masque_gaz' | 'metre_ruban' | 'micro_radio' | 'ourson' | 'pilulier' | 'poche_sang' | 'point_interrogation' | 'pourcent' | 'presse_papier' | 'qr_code' | 'respirateur' | 'tensiometre' | 'trousse_tactique'
  | 'trois'
  // anatomie (schémas muets, textes à trous)
  | 'peau_couches' | 'biceps' | 'thyroide' | 'oreille' | 'neurone' | 'intestin' | 'colonne' | 'berceau'
  // thèmes et Noël
  | 'tete_psy' | 'canne' | 'abeille' | 'moustique' | 'vitamines' | 'ruban' | 'attelle' | 'masque_anesthesie' | 'traineau' | 'bonhomme_neige' | 'bonnet_noel' | 'boule_noel' | 'sucre_orge' | 'chaussette_noel' | 'renne' | 'houx'
  // Halloween et Octobre rose (2 novembre 2026)
  | 'chauve_souris' | 'araignee' | 'fantome' | 'squelette' | 'bonbon' | 'chapeau_sorciere' | 'toile_araignee' | 'ruban_rose'
  // 2 novembre 2026 : os du Squelette, matériel, isolement, âges et plaies
  | 'os_crane' | 'os_clavicule' | 'os_sternum' | 'os_cotes' | 'os_cervicale' | 'os_lombaire' | 'os_sacrum' | 'os_bassin' | 'os_femur' | 'os_hanche' | 'os_tibia' | 'os_humerus' | 'os_calcaneum' | 'os_radius' | 'os_omoplate' | 'squelette_entier' | 'catheter_cvp' | 'picc_line' | 'sonde_urinaire' | 'sonde_gastrique' | 'sonde_intubation' | 'sonde_aspiration' | 'pouls_poignet' | 'chariot_soins' | 'masque_ffp2' | 'masque_chirurgical' | 'surblouse' | 'lunettes_protection' | 'solution_hydroalcoolique' | 'flamme' | 'bouclier_vaccin' | 'coeur_caillot' | 'age_nourrisson' | 'age_petit_enfant' | 'age_enfant' | 'age_adulte' | 'age_senior' | 'femme_enceinte' | 'pansement_bras' | 'plaie_suturee'
  | 'age_bebe_assis' | 'age_ado' | 'plaie_brulure' | 'plaie_escarre' | 'plaie_ulcere_veineux' | 'plaie_ulcere_arteriel' | 'plaie_pied_diabetique' | 'stylo_adrenaline'
  // 2 novembre 2026 : les objectifs de Mes gains
  | 'moto' | 'voiture' | 'tirelire' | 'valise' | 'bague' | 'manette' | 'appareil_photo' | 'velo'
  // 13 novembre 2026 : onboarding refait comme Yoroi (sources et tranches d'âge), stickers repris de Yoroi
  | 'groupe' | 'etincelles' | 'age_fusee' | 'age_eclair' | 'age_montagne' | 'age_bonsai' | 'age_saule';

export const STICKERS: Readonly<Record<StickerName, ImageSourcePropType>> = {
  inro: require('@/assets/stickers/inro.webp'),
  inro_ouvert: require('@/assets/stickers/inro_ouvert.webp'),
  // Ma mission et grand écran (31 octobre 2026)
  avion: require('@/assets/stickers/avion.webp'),
  casque_chantier: require('@/assets/stickers/casque_chantier.webp'),
  passation: require('@/assets/stickers/passation.webp'),
  hamac: require('@/assets/stickers/hamac.webp'),
  porte_hotel: require('@/assets/stickers/porte_hotel.webp'),
  badge: require('@/assets/stickers/badge.webp'),
  billet_avion: require('@/assets/stickers/billet_avion.webp'),
  billets: require('@/assets/stickers/billets.webp'),
  ecran: require('@/assets/stickers/ecran.webp'),
  calendrier_croix: require('@/assets/stickers/calendrier_croix.webp'),
  retour_maison: require('@/assets/stickers/retour_maison.webp'),
  tour_monde: require('@/assets/stickers/tour_monde.webp'),
  nouveau: require('@/assets/stickers/nouveau.webp'),
  sapin: require('@/assets/stickers/sapin.webp'),
  citrouille: require('@/assets/stickers/citrouille.webp'),
  flocon: require('@/assets/stickers/flocon.webp'),
  cadeau: require('@/assets/stickers/cadeau.webp'),
  fete: require('@/assets/stickers/fete.webp'),
  alerte: require('@/assets/stickers/alerte.webp'),
  ambulance: require('@/assets/stickers/ambulance.webp'),
  ampoule: require('@/assets/stickers/ampoule.webp'),
  avion_papier: require('@/assets/stickers/avion_papier.webp'),
  bacterie: require('@/assets/stickers/bacterie.webp'),
  biberon: require('@/assets/stickers/biberon.webp'),
  bouclier: require('@/assets/stickers/bouclier.webp'),
  bouee: require('@/assets/stickers/bouee.webp'),
  bulle: require('@/assets/stickers/bulle.webp'),
  cadenas: require('@/assets/stickers/cadenas.webp'),
  calculatrice: require('@/assets/stickers/calculatrice.webp'),
  calendrier: require('@/assets/stickers/calendrier.webp'),
  carnet: require('@/assets/stickers/carnet.webp'),
  cartes: require('@/assets/stickers/cartes.webp'),
  casque_audio: require('@/assets/stickers/casque_audio.webp'),
  casque_militaire: require('@/assets/stickers/casque_militaire.webp'),
  cerveau: require('@/assets/stickers/cerveau.webp'),
  chrono: require('@/assets/stickers/chrono.webp'),
  cle: require('@/assets/stickers/cle.webp'),
  cloche: require('@/assets/stickers/cloche.webp'),
  coeur: require('@/assets/stickers/coeur.webp'),
  comprimes: require('@/assets/stickers/comprimes.webp'),
  corbeille: require('@/assets/stickers/corbeille.webp'),
  corps: require('@/assets/stickers/corps.webp'),
  diplome: require('@/assets/stickers/diplome.webp'),
  document: require('@/assets/stickers/document.webp'),
  dossier: require('@/assets/stickers/dossier.webp'),
  eclair: require('@/assets/stickers/eclair.webp'),
  engrenage: require('@/assets/stickers/engrenage.webp'),
  estomac: require('@/assets/stickers/estomac.webp'),
  etoile: require('@/assets/stickers/etoile.webp'),
  feuille: require('@/assets/stickers/feuille.webp'),
  flacon: require('@/assets/stickers/flacon.webp'),
  foie: require('@/assets/stickers/foie.webp'),
  gants: require('@/assets/stickers/gants.webp'),
  garrot: require('@/assets/stickers/garrot.webp'),
  gelule: require('@/assets/stickers/gelule.webp'),
  globe: require('@/assets/stickers/globe.webp'),
  goutte: require('@/assets/stickers/goutte.webp'),
  graphique: require('@/assets/stickers/graphique.webp'),
  gyrophare: require('@/assets/stickers/gyrophare.webp'),
  helicoptere: require('@/assets/stickers/helicoptere.webp'),
  horloge: require('@/assets/stickers/horloge.webp'),
  idee: require('@/assets/stickers/idee.webp'),
  inhalateur: require('@/assets/stickers/inhalateur.webp'),
  jauge: require('@/assets/stickers/jauge.webp'),
  lit: require('@/assets/stickers/lit.webp'),
  livre: require('@/assets/stickers/livre.webp'),
  loupe: require('@/assets/stickers/loupe.webp'),
  lune: require('@/assets/stickers/lune.webp'),
  lanterne: require('@/assets/stickers/lanterne.webp'),
  lanterne_nuit: require('@/assets/stickers/lanterne_nuit.webp'),
  machine: require('@/assets/stickers/machine.webp'),
  main: require('@/assets/stickers/main.webp'),
  maison: require('@/assets/stickers/maison.webp'),
  masque: require('@/assets/stickers/masque.webp'),
  microscope: require('@/assets/stickers/microscope.webp'),
  molecule: require('@/assets/stickers/molecule.webp'),
  moniteur: require('@/assets/stickers/moniteur.webp'),
  montagne: require('@/assets/stickers/montagne.webp'),
  nuage: require('@/assets/stickers/nuage.webp'),
  oeil: require('@/assets/stickers/oeil.webp'),
  os: require('@/assets/stickers/os.webp'),
  oxygene: require('@/assets/stickers/oxygene.webp'),
  palette: require('@/assets/stickers/palette.webp'),
  pansement: require('@/assets/stickers/pansement.webp'),
  petri: require('@/assets/stickers/petri.webp'),
  poche: require('@/assets/stickers/poche.webp'),
  poison: require('@/assets/stickers/poison.webp'),
  poumons: require('@/assets/stickers/poumons.webp'),
  profil: require('@/assets/stickers/profil.webp'),
  pse: require('@/assets/stickers/pse.webp'),
  radio: require('@/assets/stickers/radio.webp'),
  rein: require('@/assets/stickers/rein.webp'),
  repere: require('@/assets/stickers/repere.webp'),
  sablier: require('@/assets/stickers/sablier.webp'),
  sac_medical: require('@/assets/stickers/sac_medical.webp'),
  sang: require('@/assets/stickers/sang.webp'),
  seringue: require('@/assets/stickers/seringue.webp'),
  soleil: require('@/assets/stickers/soleil.webp'),
  spray: require('@/assets/stickers/spray.webp'),
  stethoscope: require('@/assets/stickers/stethoscope.webp'),
  telephone: require('@/assets/stickers/telephone.webp'),
  thermometre: require('@/assets/stickers/thermometre.webp'),
  transmissions: require('@/assets/stickers/transmissions.webp'),
  trophee: require('@/assets/stickers/trophee.webp'),
  trousse: require('@/assets/stickers/trousse.webp'),
  tube: require('@/assets/stickers/tube.webp'),
  virus: require('@/assets/stickers/virus.webp'),
  badge_hopital: require('@/assets/stickers/badge_hopital.webp'),
  bistouri: require('@/assets/stickers/bistouri.webp'),
  bloc_notes: require('@/assets/stickers/bloc_notes.webp'),
  boussole: require('@/assets/stickers/boussole.webp'),
  brancard: require('@/assets/stickers/brancard.webp'),
  carton_materiel: require('@/assets/stickers/carton_materiel.webp'),
  cible: require('@/assets/stickers/cible.webp'),
  coche_valide: require('@/assets/stickers/coche_valide.webp'),
  coeur_baisse: require('@/assets/stickers/coeur_baisse.webp'),
  conversion: require('@/assets/stickers/conversion.webp'),
  crayon: require('@/assets/stickers/crayon.webp'),
  cubes: require('@/assets/stickers/cubes.webp'),
  dossier_export: require('@/assets/stickers/dossier_export.webp'),
  ecusson_medic: require('@/assets/stickers/ecusson_medic.webp'),
  etiquette_triage: require('@/assets/stickers/etiquette_triage.webp'),
  flacon_vaccin: require('@/assets/stickers/flacon_vaccin.webp'),
  groupe_sanguin: require('@/assets/stickers/groupe_sanguin.webp'),
  interaction: require('@/assets/stickers/interaction.webp'),
  livre_ouvert: require('@/assets/stickers/livre_ouvert.webp'),
  masque_gaz: require('@/assets/stickers/masque_gaz.webp'),
  metre_ruban: require('@/assets/stickers/metre_ruban.webp'),
  micro_radio: require('@/assets/stickers/micro_radio.webp'),
  ourson: require('@/assets/stickers/ourson.webp'),
  pilulier: require('@/assets/stickers/pilulier.webp'),
  poche_sang: require('@/assets/stickers/poche_sang.webp'),
  point_interrogation: require('@/assets/stickers/point_interrogation.webp'),
  pourcent: require('@/assets/stickers/pourcent.webp'),
  // 19 novembre 2026 (Houari) : le 3 de la règle de trois, généré avec Gemini
  trois: require('@/assets/stickers/trois.webp'),
  presse_papier: require('@/assets/stickers/presse_papier.webp'),
  qr_code: require('@/assets/stickers/qr_code.webp'),
  respirateur: require('@/assets/stickers/respirateur.webp'),
  tensiometre: require('@/assets/stickers/tensiometre.webp'),
  trousse_tactique: require('@/assets/stickers/trousse_tactique.webp'),
  peau_couches: require('@/assets/stickers/peau_couches.webp'),
  biceps: require('@/assets/stickers/biceps.webp'),
  thyroide: require('@/assets/stickers/thyroide.webp'),
  oreille: require('@/assets/stickers/oreille.webp'),
  neurone: require('@/assets/stickers/neurone.webp'),
  intestin: require('@/assets/stickers/intestin.webp'),
  colonne: require('@/assets/stickers/colonne.webp'),
  berceau: require('@/assets/stickers/berceau.webp'),
  tete_psy: require('@/assets/stickers/tete_psy.webp'),
  canne: require('@/assets/stickers/canne.webp'),
  abeille: require('@/assets/stickers/abeille.webp'),
  moustique: require('@/assets/stickers/moustique.webp'),
  vitamines: require('@/assets/stickers/vitamines.webp'),
  ruban: require('@/assets/stickers/ruban.webp'),
  attelle: require('@/assets/stickers/attelle.webp'),
  masque_anesthesie: require('@/assets/stickers/masque_anesthesie.webp'),
  traineau: require('@/assets/stickers/traineau.webp'),
  bonhomme_neige: require('@/assets/stickers/bonhomme_neige.webp'),
  bonnet_noel: require('@/assets/stickers/bonnet_noel.webp'),
  boule_noel: require('@/assets/stickers/boule_noel.webp'),
  sucre_orge: require('@/assets/stickers/sucre_orge.webp'),
  chaussette_noel: require('@/assets/stickers/chaussette_noel.webp'),
  renne: require('@/assets/stickers/renne.webp'),
  houx: require('@/assets/stickers/houx.webp'),
  chauve_souris: require('@/assets/stickers/chauve_souris.webp'),
  araignee: require('@/assets/stickers/araignee.webp'),
  fantome: require('@/assets/stickers/fantome.webp'),
  squelette: require('@/assets/stickers/squelette.webp'),
  bonbon: require('@/assets/stickers/bonbon.webp'),
  chapeau_sorciere: require('@/assets/stickers/chapeau_sorciere.webp'),
  toile_araignee: require('@/assets/stickers/toile_araignee.webp'),
  ruban_rose: require('@/assets/stickers/ruban_rose.webp'),
  os_crane: require('@/assets/stickers/os_crane.webp'),
  os_clavicule: require('@/assets/stickers/os_clavicule.webp'),
  os_sternum: require('@/assets/stickers/os_sternum.webp'),
  os_cotes: require('@/assets/stickers/os_cotes.webp'),
  os_cervicale: require('@/assets/stickers/os_cervicale.webp'),
  os_lombaire: require('@/assets/stickers/os_lombaire.webp'),
  os_sacrum: require('@/assets/stickers/os_sacrum.webp'),
  os_bassin: require('@/assets/stickers/os_bassin.webp'),
  os_femur: require('@/assets/stickers/os_femur.webp'),
  os_hanche: require('@/assets/stickers/os_hanche.webp'),
  os_tibia: require('@/assets/stickers/os_tibia.webp'),
  os_humerus: require('@/assets/stickers/os_humerus.webp'),
  os_calcaneum: require('@/assets/stickers/os_calcaneum.webp'),
  os_radius: require('@/assets/stickers/os_radius.webp'),
  os_omoplate: require('@/assets/stickers/os_omoplate.webp'),
  squelette_entier: require('@/assets/stickers/squelette_entier.webp'),
  catheter_cvp: require('@/assets/stickers/catheter_cvp.webp'),
  picc_line: require('@/assets/stickers/picc_line.webp'),
  sonde_urinaire: require('@/assets/stickers/sonde_urinaire.webp'),
  sonde_gastrique: require('@/assets/stickers/sonde_gastrique.webp'),
  sonde_intubation: require('@/assets/stickers/sonde_intubation.webp'),
  sonde_aspiration: require('@/assets/stickers/sonde_aspiration.webp'),
  pouls_poignet: require('@/assets/stickers/pouls_poignet.webp'),
  chariot_soins: require('@/assets/stickers/chariot_soins.webp'),
  masque_ffp2: require('@/assets/stickers/masque_ffp2.webp'),
  masque_chirurgical: require('@/assets/stickers/masque_chirurgical.webp'),
  surblouse: require('@/assets/stickers/surblouse.webp'),
  lunettes_protection: require('@/assets/stickers/lunettes_protection.webp'),
  solution_hydroalcoolique: require('@/assets/stickers/solution_hydroalcoolique.webp'),
  flamme: require('@/assets/stickers/flamme.webp'),
  bouclier_vaccin: require('@/assets/stickers/bouclier_vaccin.webp'),
  coeur_caillot: require('@/assets/stickers/coeur_caillot.webp'),
  age_nourrisson: require('@/assets/stickers/age_nourrisson.webp'),
  age_petit_enfant: require('@/assets/stickers/age_petit_enfant.webp'),
  age_enfant: require('@/assets/stickers/age_enfant.webp'),
  age_adulte: require('@/assets/stickers/age_adulte.webp'),
  age_senior: require('@/assets/stickers/age_senior.webp'),
  groupe: require('@/assets/stickers/groupe.webp'),
  etincelles: require('@/assets/stickers/etincelles.webp'),
  age_fusee: require('@/assets/stickers/age_fusee.webp'),
  age_eclair: require('@/assets/stickers/age_eclair.webp'),
  age_montagne: require('@/assets/stickers/age_montagne.webp'),
  age_bonsai: require('@/assets/stickers/age_bonsai.webp'),
  age_saule: require('@/assets/stickers/age_saule.webp'),
  femme_enceinte: require('@/assets/stickers/femme_enceinte.webp'),
  pansement_bras: require('@/assets/stickers/pansement_bras.webp'),
  plaie_suturee: require('@/assets/stickers/plaie_suturee.webp'),
  age_bebe_assis: require('@/assets/stickers/age_bebe_assis.webp'),
  age_ado: require('@/assets/stickers/age_ado.webp'),
  plaie_brulure: require('@/assets/stickers/plaie_brulure.webp'),
  plaie_escarre: require('@/assets/stickers/plaie_escarre.webp'),
  plaie_ulcere_veineux: require('@/assets/stickers/plaie_ulcere_veineux.webp'),
  plaie_ulcere_arteriel: require('@/assets/stickers/plaie_ulcere_arteriel.webp'),
  plaie_pied_diabetique: require('@/assets/stickers/plaie_pied_diabetique.webp'),
  stylo_adrenaline: require('@/assets/stickers/stylo_adrenaline.webp'),
  // 2 novembre 2026 : les objectifs de Mes gains
  moto: require('@/assets/stickers/moto.webp'),
  voiture: require('@/assets/stickers/voiture.webp'),
  tirelire: require('@/assets/stickers/tirelire.webp'),
  valise: require('@/assets/stickers/valise.webp'),
  bague: require('@/assets/stickers/bague.webp'),
  manette: require('@/assets/stickers/manette.webp'),
  appareil_photo: require('@/assets/stickers/appareil_photo.webp'),
  velo: require('@/assets/stickers/velo.webp'),
};

/**
 * Nom d'icône (Ionicons ou MaterialCommunityIcons, sans le suffixe -outline
 * ou -sharp) vers le sticker qui la remplace quand elle sert d'illustration.
 */
export const STICKER_ICONE: Readonly<Record<string, StickerName>> = {
  // Préparer, calculer
  calculator: 'calculatrice', calculatrice: 'calculatrice', 'calculator-variant': 'calculatrice',
  syringe: 'seringue', needle: 'seringue', eyedropper: 'seringue',
  water: 'goutte', droplet: 'goutte', drop: 'goutte', 'water-percent': 'goutte', opacity: 'goutte',
  flask: 'tube', beaker: 'tube', 'test-tube': 'tube', 'flask-outline': 'tube',
  medkit: 'trousse', medical: 'trousse', 'medical-bag': 'trousse', 'bag-personal': 'sac_medical',
  pill: 'gelule', pills: 'comprimes', capsule: 'gelule', bandage: 'pansement',
  // Corps et soin
  heart: 'coeur', 'heart-pulse': 'coeur', pulse: 'moniteur', fitness: 'coeur', 'heart-half': 'coeur',
  body: 'corps', 'human-handsup': 'corps', accessibility: 'corps', man: 'corps', woman: 'corps',
  brain: 'cerveau', lungs: 'poumons', lung: 'poumons', eye: 'oeil', bone: 'os', stomach: 'estomac', kidney: 'rein',
  skull: 'poison', 'skull-crossbones': 'poison', bug: 'bacterie', virus: 'virus', microscope: 'microscope',
  thermometer: 'thermometre', 'blood-bag': 'poche', bed: 'lit', baby: 'biberon', 'baby-bottle': 'biberon',
  // Urgence et terrain
  ambulance: 'ambulance', car: 'ambulance', warning: 'alerte', 'alert-circle': 'alerte', alert: 'alerte',
  flash: 'eclair', 'flash-outline': 'eclair', 'lightning-bolt': 'eclair', alarm: 'gyrophare', siren: 'gyrophare',
  call: 'telephone', phone: 'telephone', 'phone-portrait': 'telephone', radio: 'radio', walkie: 'radio',
  airplane: 'helicoptere', helicopter: 'helicoptere', 'hand-left': 'main', hand: 'main', 'hand-right': 'main',
  // Temps et organisation
  time: 'horloge', clock: 'horloge', timer: 'chrono', stopwatch: 'chrono', hourglass: 'sablier',
  calendar: 'calendrier', 'calendar-month': 'calendrier', today: 'calendrier',
  location: 'repere', pin: 'repere', navigate: 'repere', map: 'repere',
  document: 'document', 'document-text': 'document', documents: 'document', reader: 'document', newspaper: 'document',
  clipboard: 'transmissions', 'clipboard-list': 'transmissions', 'clipboard-check': 'transmissions', checklist: 'transmissions', list: 'transmissions', 'clipboard-text': 'transmissions',
  analytics: 'graphique', 'stats-chart': 'graphique', 'bar-chart': 'graphique', 'trending-up': 'graphique', 'chart-line': 'graphique',
  speedometer: 'jauge', gauge: 'jauge', 'shield-checkmark': 'bouclier', shield: 'bouclier',
  // Apprendre
  book: 'livre', library: 'livre', school: 'diplome', bulb: 'idee', 'lightbulb-on': 'idee', lightbulb: 'idee',
  layers: 'cartes', copy: 'cartes', chatbubble: 'bulle', chatbubbles: 'bulle', 'chatbubble-ellipses': 'bulle',
  headset: 'casque_audio', mic: 'casque_audio', 'volume-high': 'casque_audio', create: 'carnet', journal: 'carnet', 'notebook': 'carnet',
  // Réglages
  notifications: 'cloche', bell: 'cloche', 'lock-closed': 'cadenas', lock: 'cadenas', key: 'cle',
  'color-palette': 'palette', palette: 'palette', globe: 'globe', language: 'globe', earth: 'globe',
  moon: 'lune', sunny: 'soleil', sun: 'soleil', star: 'etoile', sparkles: 'etoile',
  person: 'profil', 'person-circle': 'profil', people: 'profil', send: 'avion_papier', 'paper-plane': 'avion_papier',
  cloud: 'nuage', 'cloud-upload': 'nuage', 'cloud-download': 'nuage', folder: 'dossier', 'folder-open': 'dossier', archive: 'dossier',
  'help-circle': 'bouee', 'help-buoy': 'bouee', settings: 'engrenage', cog: 'engrenage', construct: 'machine', build: 'machine',
  home: 'maison',
  // 1er novembre 2026
  information: 'idee', info: 'idee', 'information-circle': 'idee', trash: 'corbeille', 'credit-card': 'billets', refresh: 'conversion', download: 'nuage', favorite: 'coeur', share: 'avion_papier',
  shuffle: 'cubes', 'refresh-circle': 'conversion', 'qr-code': 'qr_code', 'git-compare': 'interaction', 'id-card': 'badge_hopital', compass: 'boussole', leaf: 'feuille', trophy: 'trophee', medal: 'trophee', ribbon: 'trophee',
  text: 'oeil', 'text-outline': 'oeil',
  snow: 'montagne', 'image-filter-hdr': 'montagne', mask: 'masque', 'hand-wash': 'gants',
  // 2 novembre 2026
  albums: 'cartes', happy: 'ourson', cut: 'bistouri', pricetags: 'etiquette_triage', pricetag: 'etiquette_triage',
};

/** Le nom d'icône sans -outline ni -sharp */
export function nomIcone(nom: string): string {
  // Les noms du composant Icon d'INRO sont en camelCase (heartPulse) : on les ramène en kebab-case
  return nom.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/-(outline|sharp)$/, '');
}

/** Le sticker d'une icône, s'il en existe un */
export function stickerPourIcone(nom: string | undefined): StickerName | undefined {
  if (!nom) return undefined;
  return STICKER_ICONE[nomIcone(nom)];
}

/** Un sticker à une taille donnée (côté du carré, en points) */
/**
 * 3 novembre 2026 (Houari) : en mode tactique, rien de coloré ni d'éclairé. Le sticker
 * devient une silhouette rouge sombre, à la même place, pour ne pas casser la mise en page.
 */
function useTactique(): { tac: boolean; accent: string } {
  try {
    const t = useTheme();
    return { tac: t.isTactical, accent: t.colors.accent };
  } catch {
    return { tac: false, accent: '#FF3B30' };
  }
}

export function Sticker({ nom, taille, style }: { nom: StickerName; taille: number; style?: StyleProp<ImageStyle> }) {
  const { tac, accent } = useTactique();
  return (
    <Image
      source={STICKERS[nom]}
      style={[{ width: taille, height: taille }, style, tac && { tintColor: accent, opacity: 0.45 }]}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
    />
  );
}

/**
 * À la place d'une icône d'illustration : le sticker s'il existe, sinon
 * l'icône d'avant. Le sticker est 30 % plus grand, centré par une marge
 * négative, pour que la mise en page ne bouge pas.
 */
export function IconeSticker({
  name, size, color, sticker,
}: {
  name: string;
  size: number;
  color?: string;
  /** Impose un sticker précis */
  sticker?: StickerName;
}) {
  const { tac, accent } = useTactique();
  const nom = sticker ?? stickerPourIcone(name);
  if (tac) return <Ionicons name={name as any} size={size} color={color ?? accent} />;
  if (nom) {
    const t = Math.round(size * 1.3);
    const m = -Math.round((t - size) / 2);
    return <Sticker nom={nom} taille={t} style={{ margin: m }} />;
  }
  return <Ionicons name={name as any} size={size} color={color} />;
}
