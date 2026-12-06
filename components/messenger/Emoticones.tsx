/**
 * components/messenger/Emoticones.tsx : les émoticônes d'Yoroi Chat
 *
 * 31 émoticônes douces dessinées pour YOROI (Gemini, 11 novembre 2026), jamais
 * celles de l'ancienne messagerie de Microsoft. Dans le texte d'un message,
 * une émoticône s'écrit :nom: (par exemple :coeur:) et s'affiche en image.
 *
 * 14 novembre 2026 : les visages passent en pixels, style messageries des
 * années 2000, avec 9 humeurs en plus (dessins originaux faits pour YOROI).
 *
 * 14 novembre 2026 : une série YOROI en plus, faite avec les stickers déjà
 * dessinés pour l'app (soignants, matériel, humeurs de garde). Les noms ne
 * contiennent que des lettres, pour que :nom: soit reconnu.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { STICKERS, type StickerName } from '@/components/Sticker';
import { M, vivants, R, P } from '@/components/messenger/habillage';
import * as ImagePicker from 'expo-image-picker';
import { creerEmoPerso, estCodePerso, mesEmosPerso, retirerEmoPerso, useUrlEmoPerso, type EmoPerso } from '@/lib/messenger/emosPerso';
import { dialogue } from '@/components/messenger/Dialogue';

/** 15 novembre 2026 : une émoticône perso, retrouvée par son code */
function ImageEmoPerso({ code, taille }: { code: string; taille: number }) {
  const url = useUrlEmoPerso(code);
  if (!url) return <View style={{ width: taille, height: taille }} />;
  return <Image source={{ uri: url }} style={{ width: taille, height: taille }} resizeMode="contain" />;
}

export const EMOS: Record<string, ImageSourcePropType> = {
  sourire: require('@/assets/messenger/emo/e_sourire.webp'),
  grand: require('@/assets/messenger/emo/e_grand.webp'),
  clin: require('@/assets/messenger/emo/e_clin.webp'),
  langue: require('@/assets/messenger/emo/e_langue.webp'),
  amoureux: require('@/assets/messenger/emo/e_amoureux.webp'),
  coeur: require('@/assets/messenger/emo/e_coeur.webp'),
  coeurbrise: require('@/assets/messenger/emo/e_coeurbrise.webp'),
  triste: require('@/assets/messenger/emo/e_triste.webp'),
  surpris: require('@/assets/messenger/emo/e_surpris.webp'),
  gene: require('@/assets/messenger/emo/e_gene.webp'),
  ange: require('@/assets/messenger/emo/e_ange.webp'),
  lunettes: require('@/assets/messenger/emo/e_lunettes.webp'),
  dodo: require('@/assets/messenger/emo/e_dodo.webp'),
  pouce: require('@/assets/messenger/emo/e_pouce.webp'),
  merci: require('@/assets/messenger/emo/e_merci.webp'),
  fete: require('@/assets/messenger/emo/e_fete.webp'),
  gateau: require('@/assets/messenger/emo/e_gateau.webp'),
  cadeau: require('@/assets/messenger/emo/e_cadeau.webp'),
  cafe: require('@/assets/messenger/emo/e_cafe.webp'),
  pizza: require('@/assets/messenger/emo/e_pizza.webp'),
  soleil: require('@/assets/messenger/emo/e_soleil.webp'),
  lune: require('@/assets/messenger/emo/e_lune.webp'),
  etoile: require('@/assets/messenger/emo/e_etoile.webp'),
  fleur: require('@/assets/messenger/emo/e_fleur.webp'),
  arcenciel: require('@/assets/messenger/emo/e_arcenciel.webp'),
  lettre: require('@/assets/messenger/emo/e_lettre.webp'),
  ordi: require('@/assets/messenger/emo/e_ordi.webp'),
  reveil: require('@/assets/messenger/emo/e_reveil.webp'),
  pansement: require('@/assets/messenger/emo/e_pansement.webp'),
  gelule: require('@/assets/messenger/emo/e_gelule.webp'),
  wizz: require('@/assets/messenger/emo/e_wizz.webp'),
  // 15 novembre 2026 (Houari) : le signe des deux mains, en pixels
  signe: require('@/assets/messenger/emo/e_signe.webp'),
  // 15 novembre 2026 (Houari) : les bêtises entre étudiants, en pixels
  ko: require('@/assets/messenger/emo/e_ko.webp'),
  fou: require('@/assets/messenger/emo/e_fou.webp'),
  ricane: require('@/assets/messenger/emo/e_ricane.webp'),
  facepalm: require('@/assets/messenger/emo/e_facepalm.webp'),
  bave: require('@/assets/messenger/emo/e_bave.webp'),
  doigt: require('@/assets/messenger/emo/e_doigt.webp'),
  caca: require('@/assets/messenger/emo/e_caca.webp'),
  // 14 novembre 2026 : les têtes en pixels, façon années 2000
  pleure: require('@/assets/messenger/emo/e_pleure.webp'),
  colere: require('@/assets/messenger/emo/e_colere.webp'),
  diable: require('@/assets/messenger/emo/e_diable.webp'),
  malade: require('@/assets/messenger/emo/e_malade.webp'),
  bisou: require('@/assets/messenger/emo/e_bisou.webp'),
  pensif: require('@/assets/messenger/emo/e_pensif.webp'),
  mdr: require('@/assets/messenger/emo/e_mdr.webp'),
  sceptique: require('@/assets/messenger/emo/e_sceptique.webp'),
  timide: require('@/assets/messenger/emo/e_timide.webp'),
  poucebas: require('@/assets/messenger/emo/e_poucebas.webp'),
  portable: require('@/assets/messenger/emo/e_portable.webp'),
  musique: require('@/assets/messenger/emo/e_musique.webp'),
  biere: require('@/assets/messenger/emo/e_biere.webp'),
  foot: require('@/assets/messenger/emo/e_foot.webp'),
  auciel: require('@/assets/messenger/emo/e_auciel.webp'),
  chut: require('@/assets/messenger/emo/e_chut.webp'),
  cousu: require('@/assets/messenger/emo/e_cousu.webp'),
  nerd: require('@/assets/messenger/emo/e_nerd.webp'),
  fetard: require('@/assets/messenger/emo/e_fetard.webp'),
  baille: require('@/assets/messenger/emo/e_baille.webp'),
  confus: require('@/assets/messenger/emo/e_confus.webp'),
  choque: require('@/assets/messenger/emo/e_choque.webp'),
  degoute: require('@/assets/messenger/emo/e_degoute.webp'),
  malin: require('@/assets/messenger/emo/e_malin.webp'),
  coucou: require('@/assets/messenger/emo/e_coucou.webp'),
  oups: require('@/assets/messenger/emo/e_oups.webp'),
  okmain: require('@/assets/messenger/emo/e_okmain.webp'),
  rock: require('@/assets/messenger/emo/e_rock.webp'),
  sueur: require('@/assets/messenger/emo/e_sueur.webp'),
  fume: require('@/assets/messenger/emo/e_fume.webp'),
  pirate: require('@/assets/messenger/emo/e_pirate.webp'),
  cowboy: require('@/assets/messenger/emo/e_cowboy.webp'),
  noel: require('@/assets/messenger/emo/e_noel.webp'),
  froid: require('@/assets/messenger/emo/e_froid.webp'),
  escargot: require('@/assets/messenger/emo/e_escargot.webp'),
  tortue: require('@/assets/messenger/emo/e_tortue.webp'),
  mouton: require('@/assets/messenger/emo/e_mouton.webp'),
  chat: require('@/assets/messenger/emo/e_chat.webp'),
  chien: require('@/assets/messenger/emo/e_chien.webp'),
  lapin: require('@/assets/messenger/emo/e_lapin.webp'),
  photo: require('@/assets/messenger/emo/e_photo.webp'),
  film: require('@/assets/messenger/emo/e_film.webp'),
  avion: require('@/assets/messenger/emo/e_avion.webp'),
  voiture: require('@/assets/messenger/emo/e_voiture.webp'),
  parapluie: require('@/assets/messenger/emo/e_parapluie.webp'),
  pluie: require('@/assets/messenger/emo/e_pluie.webp'),
  eclairp: require('@/assets/messenger/emo/e_eclairp.webp'),
  ampoule: require('@/assets/messenger/emo/e_ampoule.webp'),
  horloge: require('@/assets/messenger/emo/e_horloge.webp'),
  argent: require('@/assets/messenger/emo/e_argent.webp'),
  cocktail: require('@/assets/messenger/emo/e_cocktail.webp'),
  ile: require('@/assets/messenger/emo/e_ile.webp'),
  manette: require('@/assets/messenger/emo/e_manette.webp'),
  rose: require('@/assets/messenger/emo/e_rose.webp'),
  // 14 novembre 2026 : la grande galerie en pixels, rangée par thèmes (voir GALERIE)
  alien: require('@/assets/messenger/emo/e_alien.webp'),
  robot: require('@/assets/messenger/emo/e_robot.webp'),
  fantome: require('@/assets/messenger/emo/e_fantome.webp'),
  crane: require('@/assets/messenger/emo/e_crane.webp'),
  clown: require('@/assets/messenger/emo/e_clown.webp'),
  vampire: require('@/assets/messenger/emo/e_vampire.webp'),
  zombie: require('@/assets/messenger/emo/e_zombie.webp'),
  ninja: require('@/assets/messenger/emo/e_ninja.webp'),
  astronaute: require('@/assets/messenger/emo/e_astronaute.webp'),
  chef: require('@/assets/messenger/emo/e_chef.webp'),
  policier: require('@/assets/messenger/emo/e_policier.webp'),
  pompier: require('@/assets/messenger/emo/e_pompier.webp'),
  infirmiere: require('@/assets/messenger/emo/e_infirmiere.webp'),
  docteur: require('@/assets/messenger/emo/e_docteur.webp'),
  roi: require('@/assets/messenger/emo/e_roi.webp'),
  reine: require('@/assets/messenger/emo/e_reine.webp'),
  magicien: require('@/assets/messenger/emo/e_magicien.webp'),
  sorciere: require('@/assets/messenger/emo/e_sorciere.webp'),
  viking: require('@/assets/messenger/emo/e_viking.webp'),
  punk: require('@/assets/messenger/emo/e_punk.webp'),
  hurle: require('@/assets/messenger/emo/e_hurle.webp'),
  tremble: require('@/assets/messenger/emo/e_tremble.webp'),
  envieux: require('@/assets/messenger/emo/e_envieux.webp'),
  boude: require('@/assets/messenger/emo/e_boude.webp'),
  rejoui: require('@/assets/messenger/emo/e_rejoui.webp'),
  fond: require('@/assets/messenger/emo/e_fond.webp'),
  joie: require('@/assets/messenger/emo/e_joie.webp'),
  etoiles: require('@/assets/messenger/emo/e_etoiles.webp'),
  dollars: require('@/assets/messenger/emo/e_dollars.webp'),
  etourdi: require('@/assets/messenger/emo/e_etourdi.webp'),
  epuise: require('@/assets/messenger/emo/e_epuise.webp'),
  siffle: require('@/assets/messenger/emo/e_siffle.webp'),
  chante: require('@/assets/messenger/emo/e_chante.webp'),
  nausee: require('@/assets/messenger/emo/e_nausee.webp'),
  coquin: require('@/assets/messenger/emo/e_coquin.webp'),
  grimace: require('@/assets/messenger/emo/e_grimace.webp'),
  moue: require('@/assets/messenger/emo/e_moue.webp'),
  lecteur: require('@/assets/messenger/emo/e_lecteur.webp'),
  meche: require('@/assets/messenger/emo/e_meche.webp'),
  envers: require('@/assets/messenger/emo/e_envers.webp'),
  casque: require('@/assets/messenger/emo/e_casque.webp'),
  aufil: require('@/assets/messenger/emo/e_aufil.webp'),
  mange: require('@/assets/messenger/emo/e_mange.webp'),
  boitcafe: require('@/assets/messenger/emo/e_boitcafe.webp'),
  fievre: require('@/assets/messenger/emo/e_fievre.webp'),
  blesse: require('@/assets/messenger/emo/e_blesse.webp'),
  masquee: require('@/assets/messenger/emo/e_masquee.webp'),
  pyjama: require('@/assets/messenger/emo/e_pyjama.webp'),
  abrite: require('@/assets/messenger/emo/e_abrite.webp'),
  bouquet: require('@/assets/messenger/emo/e_bouquet.webp'),
  offre: require('@/assets/messenger/emo/e_offre.webp'),
  ballons: require('@/assets/messenger/emo/e_ballons.webp'),
  muscu: require('@/assets/messenger/emo/e_muscu.webp'),
  course: require('@/assets/messenger/emo/e_course.webp'),
  nage: require('@/assets/messenger/emo/e_nage.webp'),
  ski: require('@/assets/messenger/emo/e_ski.webp'),
  casquette: require('@/assets/messenger/emo/e_casquette.webp'),
  motard: require('@/assets/messenger/emo/e_motard.webp'),
  drapeau: require('@/assets/messenger/emo/e_drapeau.webp'),
  detective: require('@/assets/messenger/emo/e_detective.webp'),
  salut: require('@/assets/messenger/emo/e_salut.webp'),
  poing: require('@/assets/messenger/emo/e_poing.webp'),
  check: require('@/assets/messenger/emo/e_check.webp'),
  victoire: require('@/assets/messenger/emo/e_victoire.webp'),
  croise: require('@/assets/messenger/emo/e_croise.webp'),
  prie: require('@/assets/messenger/emo/e_prie.webp'),
  stop: require('@/assets/messenger/emo/e_stop.webp'),
  muscle: require('@/assets/messenger/emo/e_muscle.webp'),
  pointe: require('@/assets/messenger/emo/e_pointe.webp'),
  tape: require('@/assets/messenger/emo/e_tape.webp'),
  garcon: require('@/assets/messenger/emo/e_garcon.webp'),
  fille: require('@/assets/messenger/emo/e_fille.webp'),
  couple: require('@/assets/messenger/emo/e_couple.webp'),
  bebe: require('@/assets/messenger/emo/e_bebe.webp'),
  calin: require('@/assets/messenger/emo/e_calin.webp'),
  coureur: require('@/assets/messenger/emo/e_coureur.webp'),
  danse: require('@/assets/messenger/emo/e_danse.webp'),
  lit: require('@/assets/messenger/emo/e_lit.webp'),
  lecture: require('@/assets/messenger/emo/e_lecture.webp'),
  famille: require('@/assets/messenger/emo/e_famille.webp'),
  cochon: require('@/assets/messenger/emo/e_cochon.webp'),
  vache: require('@/assets/messenger/emo/e_vache.webp'),
  poussin: require('@/assets/messenger/emo/e_poussin.webp'),
  poule: require('@/assets/messenger/emo/e_poule.webp'),
  canard: require('@/assets/messenger/emo/e_canard.webp'),
  grenouille: require('@/assets/messenger/emo/e_grenouille.webp'),
  poisson: require('@/assets/messenger/emo/e_poisson.webp'),
  pieuvre: require('@/assets/messenger/emo/e_pieuvre.webp'),
  dauphin: require('@/assets/messenger/emo/e_dauphin.webp'),
  baleine: require('@/assets/messenger/emo/e_baleine.webp'),
  papillon: require('@/assets/messenger/emo/e_papillon.webp'),
  coccinelle: require('@/assets/messenger/emo/e_coccinelle.webp'),
  fourmi: require('@/assets/messenger/emo/e_fourmi.webp'),
  araignee: require('@/assets/messenger/emo/e_araignee.webp'),
  serpent: require('@/assets/messenger/emo/e_serpent.webp'),
  singe: require('@/assets/messenger/emo/e_singe.webp'),
  panda: require('@/assets/messenger/emo/e_panda.webp'),
  ours: require('@/assets/messenger/emo/e_ours.webp'),
  lion: require('@/assets/messenger/emo/e_lion.webp'),
  souris: require('@/assets/messenger/emo/e_souris.webp'),
  burger: require('@/assets/messenger/emo/e_burger.webp'),
  frites: require('@/assets/messenger/emo/e_frites.webp'),
  hotdog: require('@/assets/messenger/emo/e_hotdog.webp'),
  sandwich: require('@/assets/messenger/emo/e_sandwich.webp'),
  donut: require('@/assets/messenger/emo/e_donut.webp'),
  glace: require('@/assets/messenger/emo/e_glace.webp'),
  cookie: require('@/assets/messenger/emo/e_cookie.webp'),
  chocolat: require('@/assets/messenger/emo/e_chocolat.webp'),
  pomme: require('@/assets/messenger/emo/e_pomme.webp'),
  banane: require('@/assets/messenger/emo/e_banane.webp'),
  fraise: require('@/assets/messenger/emo/e_fraise.webp'),
  cerise: require('@/assets/messenger/emo/e_cerise.webp'),
  pasteque: require('@/assets/messenger/emo/e_pasteque.webp'),
  raisin: require('@/assets/messenger/emo/e_raisin.webp'),
  carotte: require('@/assets/messenger/emo/e_carotte.webp'),
  oeuf: require('@/assets/messenger/emo/e_oeuf.webp'),
  croissant: require('@/assets/messenger/emo/e_croissant.webp'),
  baguette: require('@/assets/messenger/emo/e_baguette.webp'),
  popcorn: require('@/assets/messenger/emo/e_popcorn.webp'),
  sushi: require('@/assets/messenger/emo/e_sushi.webp'),
  lait: require('@/assets/messenger/emo/e_lait.webp'),
  jus: require('@/assets/messenger/emo/e_jus.webp'),
  the: require('@/assets/messenger/emo/e_the.webp'),
  canette: require('@/assets/messenger/emo/e_canette.webp'),
  eau: require('@/assets/messenger/emo/e_eau.webp'),
  biberon: require('@/assets/messenger/emo/e_biberon.webp'),
  champagne: require('@/assets/messenger/emo/e_champagne.webp'),
  tchin: require('@/assets/messenger/emo/e_tchin.webp'),
  bougie: require('@/assets/messenger/emo/e_bougie.webp'),
  baudruche: require('@/assets/messenger/emo/e_baudruche.webp'),
  confettis: require('@/assets/messenger/emo/e_confettis.webp'),
  chapeau: require('@/assets/messenger/emo/e_chapeau.webp'),
  sapin: require('@/assets/messenger/emo/e_sapin.webp'),
  citrouille: require('@/assets/messenger/emo/e_citrouille.webp'),
  paques: require('@/assets/messenger/emo/e_paques.webp'),
  feuartifice: require('@/assets/messenger/emo/e_feuartifice.webp'),
  neige: require('@/assets/messenger/emo/e_neige.webp'),
  flocon: require('@/assets/messenger/emo/e_flocon.webp'),
  trefle: require('@/assets/messenger/emo/e_trefle.webp'),
  couronne: require('@/assets/messenger/emo/e_couronne.webp'),
  livre: require('@/assets/messenger/emo/e_livre.webp'),
  crayon: require('@/assets/messenger/emo/e_crayon.webp'),
  ciseaux: require('@/assets/messenger/emo/e_ciseaux.webp'),
  trombone: require('@/assets/messenger/emo/e_trombone.webp'),
  cadenas: require('@/assets/messenger/emo/e_cadenas.webp'),
  cle: require('@/assets/messenger/emo/e_cle.webp'),
  marteau: require('@/assets/messenger/emo/e_marteau.webp'),
  molette: require('@/assets/messenger/emo/e_molette.webp'),
  loupe: require('@/assets/messenger/emo/e_loupe.webp'),
  punaise: require('@/assets/messenger/emo/e_punaise.webp'),
  calendrier: require('@/assets/messenger/emo/e_calendrier.webp'),
  pile: require('@/assets/messenger/emo/e_pile.webp'),
  torche: require('@/assets/messenger/emo/e_torche.webp'),
  tele: require('@/assets/messenger/emo/e_tele.webp'),
  radio: require('@/assets/messenger/emo/e_radio.webp'),
  micro: require('@/assets/messenger/emo/e_micro.webp'),
  ecouteurs: require('@/assets/messenger/emo/e_ecouteurs.webp'),
  disquette: require('@/assets/messenger/emo/e_disquette.webp'),
  cd: require('@/assets/messenger/emo/e_cd.webp'),
  sourisordi: require('@/assets/messenger/emo/e_sourisordi.webp'),
  velo: require('@/assets/messenger/emo/e_velo.webp'),
  moto: require('@/assets/messenger/emo/e_moto.webp'),
  bus: require('@/assets/messenger/emo/e_bus.webp'),
  train: require('@/assets/messenger/emo/e_train.webp'),
  bateau: require('@/assets/messenger/emo/e_bateau.webp'),
  fusee: require('@/assets/messenger/emo/e_fusee.webp'),
  taxi: require('@/assets/messenger/emo/e_taxi.webp'),
  camion: require('@/assets/messenger/emo/e_camion.webp'),
  trottinette: require('@/assets/messenger/emo/e_trottinette.webp'),
  feurouge: require('@/assets/messenger/emo/e_feurouge.webp'),
  panneau: require('@/assets/messenger/emo/e_panneau.webp'),
  immeuble: require('@/assets/messenger/emo/e_immeuble.webp'),
  hopital: require('@/assets/messenger/emo/e_hopital.webp'),
  ecole: require('@/assets/messenger/emo/e_ecole.webp'),
  tente: require('@/assets/messenger/emo/e_tente.webp'),
  montagne: require('@/assets/messenger/emo/e_montagne.webp'),
  plage: require('@/assets/messenger/emo/e_plage.webp'),
  chateau: require('@/assets/messenger/emo/e_chateau.webp'),
  globe: require('@/assets/messenger/emo/e_globe.webp'),
  pont: require('@/assets/messenger/emo/e_pont.webp'),
  arbre: require('@/assets/messenger/emo/e_arbre.webp'),
  cactus: require('@/assets/messenger/emo/e_cactus.webp'),
  champignon: require('@/assets/messenger/emo/e_champignon.webp'),
  feuille: require('@/assets/messenger/emo/e_feuille.webp'),
  tournesol: require('@/assets/messenger/emo/e_tournesol.webp'),
  tulipe: require('@/assets/messenger/emo/e_tulipe.webp'),
  herbe: require('@/assets/messenger/emo/e_herbe.webp'),
  nuage: require('@/assets/messenger/emo/e_nuage.webp'),
  tornade: require('@/assets/messenger/emo/e_tornade.webp'),
  vague: require('@/assets/messenger/emo/e_vague.webp'),
  goutte: require('@/assets/messenger/emo/e_goutte.webp'),
  feudecamp: require('@/assets/messenger/emo/e_feudecamp.webp'),
  volcan: require('@/assets/messenger/emo/e_volcan.webp'),
  comete: require('@/assets/messenger/emo/e_comete.webp'),
  saturne: require('@/assets/messenger/emo/e_saturne.webp'),
  couchant: require('@/assets/messenger/emo/e_couchant.webp'),
  glacon: require('@/assets/messenger/emo/e_glacon.webp'),
  caillou: require('@/assets/messenger/emo/e_caillou.webp'),
  coquillage: require('@/assets/messenger/emo/e_coquillage.webp'),
  basket: require('@/assets/messenger/emo/e_basket.webp'),
  tennis: require('@/assets/messenger/emo/e_tennis.webp'),
  rugby: require('@/assets/messenger/emo/e_rugby.webp'),
  haltere: require('@/assets/messenger/emo/e_haltere.webp'),
  boxe: require('@/assets/messenger/emo/e_boxe.webp'),
  kimono: require('@/assets/messenger/emo/e_kimono.webp'),
  medaille: require('@/assets/messenger/emo/e_medaille.webp'),
  damier: require('@/assets/messenger/emo/e_damier.webp'),
  des: require('@/assets/messenger/emo/e_des.webp'),
  cartes: require('@/assets/messenger/emo/e_cartes.webp'),
  pion: require('@/assets/messenger/emo/e_pion.webp'),
  guitare: require('@/assets/messenger/emo/e_guitare.webp'),
  tambour: require('@/assets/messenger/emo/e_tambour.webp'),
  piano: require('@/assets/messenger/emo/e_piano.webp'),
  trompette: require('@/assets/messenger/emo/e_trompette.webp'),
  arcade: require('@/assets/messenger/emo/e_arcade.webp'),
  puzzle: require('@/assets/messenger/emo/e_puzzle.webp'),
  bowling: require('@/assets/messenger/emo/e_bowling.webp'),
  volley: require('@/assets/messenger/emo/e_volley.webp'),
  skate: require('@/assets/messenger/emo/e_skate.webp'),
  exclam: require('@/assets/messenger/emo/e_exclam.webp'),
  question: require('@/assets/messenger/emo/e_question.webp'),
  coche: require('@/assets/messenger/emo/e_coche.webp'),
  croix: require('@/assets/messenger/emo/e_croix.webp'),
  plus: require('@/assets/messenger/emo/e_plus.webp'),
  attention: require('@/assets/messenger/emo/e_attention.webp'),
  interdit: require('@/assets/messenger/emo/e_interdit.webp'),
  fleche: require('@/assets/messenger/emo/e_fleche.webp'),
  flechehaut: require('@/assets/messenger/emo/e_flechehaut.webp'),
  coeurbleu: require('@/assets/messenger/emo/e_coeurbleu.webp'),
  coeurvert: require('@/assets/messenger/emo/e_coeurvert.webp'),
  coeurviolet: require('@/assets/messenger/emo/e_coeurviolet.webp'),
  bulle: require('@/assets/messenger/emo/e_bulle.webp'),
  pensee: require('@/assets/messenger/emo/e_pensee.webp'),
  zzz: require('@/assets/messenger/emo/e_zzz.webp'),
  notes: require('@/assets/messenger/emo/e_notes.webp'),
  paix: require('@/assets/messenger/emo/e_paix.webp'),
  yinyang: require('@/assets/messenger/emo/e_yinyang.webp'),
  cible: require('@/assets/messenger/emo/e_cible.webp'),
  cloche: require('@/assets/messenger/emo/e_cloche.webp'),
};

/** La série YOROI : nom dans le texte, sticker utilisé, raccourci à taper */
export const SERIE_INRO: [string, StickerName, string][] = [
  ['stetho', 'stethoscope', '(stetho)'], ['seringue', 'seringue', '(seringue)'], ['thermo', 'thermometre', '(thermo)'],
  ['ambu', 'ambulance', '(ambu)'], ['gyro', 'gyrophare', '(gyro)'], ['helico', 'helicoptere', '(helico)'],
  ['brancard', 'brancard', '(brancard)'], ['chariot', 'chariot_soins', '(chariot)'], ['scope', 'moniteur', '(scope)'],
  ['perf', 'poche', '(perf)'], ['gants', 'gants', '(gants)'], ['masque', 'masque_chirurgical', '(masque)'],
  ['sha', 'solution_hydroalcoolique', '(sha)'], ['sacmed', 'sac_medical', '(sacmed)'], ['transmi', 'transmissions', '(transmi)'],
  ['tel', 'telephone', '(tel)'], ['bip', 'cloche', '(bip)'], ['garde', 'lanterne_nuit', '(garde)'],
  ['sablier', 'sablier', '(sablier)'], ['repos', 'hamac', '(repos)'], ['maison', 'retour_maison', '(maison)'],
  ['idee', 'idee', '(idee)'], ['cerveau', 'cerveau', '(cerveau)'], ['eclair', 'eclair', '(eclair)'],
  ['trophee', 'trophee', '(trophee)'], ['doudou', 'ourson', '(doudou)'], ['abeille', 'abeille', '(abeille)'],
  ['bonbon', 'bonbon', '(bonbon)'], ['flamme', 'flamme', '(flamme)'], ['etincelles', 'etincelles', '(bravo)'],
];
SERIE_INRO.forEach(([nom, sticker]) => { if (!EMOS[nom] && STICKERS[sticker]) EMOS[nom] = STICKERS[sticker]; });

export const NOMS_EMOS = Object.keys(EMOS);

/** La grande galerie : les dessins en pixels par thème, sans raccourci, on les touche pour les ajouter */
export const GALERIE: [string, string[]][] = [
  ['Déguisés', 'alien,robot,fantome,crane,clown,vampire,zombie,ninja,astronaute,chef,policier,pompier,infirmiere,docteur,roi,reine,magicien,sorciere,viking,punk'.split(',')],
  ['Humeurs', 'hurle,tremble,envieux,boude,rejoui,fond,joie,etoiles,dollars,etourdi,epuise,siffle,chante,nausee,coquin,grimace,moue,lecteur,meche,envers'.split(',')],
  ['Accessoires', 'casque,aufil,mange,boitcafe,fievre,blesse,masquee,pyjama,abrite,bouquet,offre,ballons,muscu,course,nage,ski,casquette,motard,drapeau,detective'.split(',')],
  ['Mains', 'salut,poing,check,victoire,croise,prie,stop,muscle,pointe,tape,garcon,fille,couple,bebe,calin,coureur,danse,lit,lecture,famille'.split(',')],
  ['Animaux', 'cochon,vache,poussin,poule,canard,grenouille,poisson,pieuvre,dauphin,baleine,papillon,coccinelle,fourmi,araignee,serpent,singe,panda,ours,lion,souris'.split(',')],
  ['Manger', 'burger,frites,hotdog,sandwich,donut,glace,cookie,chocolat,pomme,banane,fraise,cerise,pasteque,raisin,carotte,oeuf,croissant,baguette,popcorn,sushi'.split(',')],
  ['Fêtes', 'lait,jus,the,canette,eau,biberon,champagne,tchin,bougie,baudruche,confettis,chapeau,sapin,citrouille,paques,feuartifice,neige,flocon,trefle,couronne'.split(',')],
  ['Objets', 'livre,crayon,ciseaux,trombone,cadenas,cle,marteau,molette,loupe,punaise,calendrier,pile,torche,tele,radio,micro,ecouteurs,disquette,cd,sourisordi'.split(',')],
  ['Voyage', 'velo,moto,bus,train,bateau,fusee,taxi,camion,trottinette,feurouge,panneau,immeuble,hopital,ecole,tente,montagne,plage,chateau,globe,pont'.split(',')],
  ['Nature', 'arbre,cactus,champignon,feuille,tournesol,tulipe,herbe,nuage,tornade,vague,goutte,feudecamp,volcan,comete,saturne,couchant,glacon,caillou,coquillage'.split(',')],
  ['Loisirs', 'basket,tennis,rugby,haltere,boxe,kimono,medaille,damier,des,cartes,pion,guitare,tambour,piano,trompette,arcade,puzzle,bowling,volley,skate'.split(',')],
  ['Symboles', 'exclam,question,coche,croix,plus,attention,interdit,fleche,flechehaut,coeurbleu,coeurvert,coeurviolet,bulle,pensee,zzz,notes,paix,yinyang,cible,cloche'.split(',')],
];

const RE = /:([a-z]+):/g;

/** Le texte d'un message, avec ses émoticônes en images */
export function TexteAvecEmos({ texte, couleur, taille = 16.5, gras, famille }: { texte: string; couleur: string; taille?: number; gras?: boolean; famille?: string }) {
  const morceaux: React.ReactNode[] = [];
  let dernier = 0;
  let m: RegExpExecArray | null;
  RE.lastIndex = 0;
  const seul = texte.trim().replace(RE, (x, n: string) => (EMOS[n] || estCodePerso(n) ? '' : x)).trim() === '';
  const t = seul ? 44 : Math.round(taille * 1.5);
  while ((m = RE.exec(texte))) {
    const src = EMOS[m[1]];
    const perso = !src && estCodePerso(m[1]);
    if (!src && !perso) continue;
    if (m.index > dernier) morceaux.push(texte.slice(dernier, m.index));
    morceaux.push(perso
      ? <ImageEmoPerso key={m.index} code={m[1]} taille={t} />
      : <Image key={m.index} source={src} style={{ width: t, height: t }} resizeMode="contain" />);
    dernier = m.index + m[0].length;
  }
  if (dernier < texte.length) morceaux.push(texte.slice(dernier));
  return (
    <AppText noTranslate style={{ ...P(), ...(famille ? { fontFamily: famille } : null), fontSize: taille, lineHeight: taille * 1.4, color: couleur, fontWeight: gras ? '700' : '400' }}>
      {morceaux}
    </AppText>
  );
}

/** Les raccourcis d'époque : on tape :) et l'émoticône apparaît toute seule */
export const RACCOURCIS: [string, string][] = [
  ['(jul)', 'signe'], ['(ko)', 'ko'], ['(fou)', 'fou'], ['(hihi)', 'ricane'], ['(facepalm)', 'facepalm'], ['(miam)', 'bave'], ['(doigt)', 'doigt'], ['(caca)', 'caca'],
  [':)', 'sourire'], [':D', 'grand'], [';)', 'clin'], [':P', 'langue'], [':$', 'gene'],
  [':(', 'triste'], [':O', 'surpris'], ['(K)', 'amoureux'], ['(H)', 'lunettes'], ['|-)', 'dodo'],
  ['(A)', 'ange'], ['<:o)', 'fete'], ['(L)', 'coeur'], ['(U)', 'coeurbrise'], ['(c)', 'cafe'],
  ['(S)', 'lune'], ['(#)', 'soleil'], ['(*)', 'etoile'], ['(R)', 'arcenciel'], ['(F)', 'fleur'],
  ['(Y)', 'pouce'], ['(P)', 'merci'], ['(+)', 'pansement'], ['(G)', 'gelule'], ['(pi)', 'pizza'],
  ['(^)', 'gateau'], ['(g)', 'cadeau'], ['(O)', 'reveil'], ['(e)', 'lettre'], ['(co)', 'ordi'],
  [":'(", 'pleure'], [':@', 'colere'], [']:)', 'diable'], [':&', 'malade'], [':*', 'bisou'],
  [':-?', 'pensif'], ['XD', 'mdr'], [':-/', 'sceptique'], ['(ti)', 'timide'],
  ['(N)', 'poucebas'], ['(mp)', 'portable'], ['(8)', 'musique'], ['(B)', 'biere'], ['(so)', 'foot'],
  ['8-)', 'auciel'], [':-#', 'chut'], [':-x', 'cousu'], ['8-|', 'nerd'], ['(party)', 'fetard'],
  ['|-O', 'baille'], [':-S', 'confus'], ['O_O', 'choque'], ['(beurk)', 'degoute'], [';-]', 'malin'],
  ['(coucou)', 'coucou'], ['(oups)', 'oups'], ['(ok)', 'okmain'], ['(rock)', 'rock'], ['(sueur)', 'sueur'],
  ['(grr)', 'fume'], ['(pirate)', 'pirate'], ['(cowboy)', 'cowboy'], ['(noel)', 'noel'], ['(froid)', 'froid'],
  ['(sn)', 'escargot'], ['(tu)', 'tortue'], ['(bah)', 'mouton'], ['(@)', 'chat'], ['(&)', 'chien'],
  ['(lapin)', 'lapin'], ['(pa)', 'photo'], ['(~)', 'film'], ['(ap)', 'avion'], ['(au)', 'voiture'],
  ['(um)', 'parapluie'], ['(st)', 'pluie'], ['(li)', 'eclairp'], ['(i)', 'ampoule'], ['(h)', 'horloge'],
  ['(mo)', 'argent'], ['(D)', 'cocktail'], ['(ip)', 'ile'], ['(xx)', 'manette'], ['(rose)', 'rose'],
  // 14 novembre 2026 : la série YOROI
  ...SERIE_INRO.map(([nom, , r]) => [r, nom] as [string, string]),
];

/** Le raccourci d'une émoticône, pour l'afficher sous son dessin */
const RACCOURCI_DE: Record<string, string> = {};
RACCOURCIS.forEach(([r, n]) => { if (!RACCOURCI_DE[n]) RACCOURCI_DE[n] = r; });

/** Remplace les raccourcis par les émoticônes, au moment d'envoyer */
export function convertirRaccourcis(texte: string): string {
  let t = texte;
  // les plus longs d'abord, pour que <:o) ne soit pas pris pour :o)
  // 14 novembre 2026 : les codes entre parenthèses, comme (e) ou (O), ne sont convertis que seuls,
  // entourés d'espaces ou en bord de texte : « infirmier(e) » et « O(+) » restent intacts
  const echappe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  [...RACCOURCIS].sort((a, b) => b[0].length - a[0].length).forEach(([r, n]) => {
    if (r.startsWith('(')) t = t.replace(new RegExp(`(^|\\s)${echappe(r)}(?=$|\\s|[.,!?;:])`, 'g'), `$1:${n}:`);
    else t = t.split(r).join(`:${n}:`);
  });
  return t;
}

/** L'onglet Toutes : d'abord les dessins qui ont un raccourci, puis la galerie par thème */
const DANS_GALERIE = new Set(GALERIE.flatMap(([, l]) => l));
const SECTIONS_TOUTES: [string, string[]][] = [
  ['Les habituelles', NOMS_EMOS.filter((n) => n !== 'wizz' && !DANS_GALERIE.has(n) && !SERIE_INRO.some(([x]) => x === n))],
  ...GALERIE,
  ['YOROI', SERIE_INRO.map(([n]) => n)],
];

/** La fenêtre « Mes émoticônes » : Classiques avec leurs raccourcis, Toutes, Animées */
export type ClinRapide = { k: string; src: ImageSourcePropType; nom: string };

export function ChoixEmos({ onChoix, onFermer, clins, onClin, onPlusClins }: { onChoix: (code: string) => void; onFermer?: () => void; clins?: ClinRapide[]; onClin?: (k: string) => void; onPlusClins?: () => void }) {
  // 15 novembre 2026 (Houari) : trois onglets seulement, tout le reste réuni et rangé par thème
  const [onglet, setOnglet] = React.useState<'emos' | 'clins' | 'miennes'>('emos');
  // 15 novembre 2026 : les émoticônes perso, chargées quand on ouvre l'onglet
  const [miennes, setMiennes] = React.useState<EmoPerso[] | null>(null);
  const [creation, setCreation] = React.useState(false);
  React.useEffect(() => {
    if (onglet !== 'miennes' || miennes) return;
    mesEmosPerso().then(setMiennes).catch(() => setMiennes([]));
  }, [onglet, miennes]);
  const creer = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { dialogue('Photos', 'Autorise l’accès à tes photos pour créer une émoticône.'); return; }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9, exif: false });
    if (r.canceled || !r.assets?.[0]) return;
    setCreation(true);
    try {
      const e = await creerEmoPerso(r.assets[0].uri);
      setMiennes((l) => [e, ...(l ?? [])]);
    } catch {
      dialogue('Oups', 'L’émoticône n’a pas pu être créée. Vérifie ta connexion et réessaie.');
    } finally {
      setCreation(false);
    }
  };
  const retirer = (e: EmoPerso) => dialogue('Retirer cette émoticône ?', 'Elle disparaîtra aussi des messages déjà envoyés.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: () => { void retirerEmoPerso(e.code); setMiennes((l) => (l ?? []).filter((x) => x.code !== e.code)); } },
  ]);
  // le raccourci sous chaque dessin qui en a un : le wizz d'abord, puis les classiques
  const avecRaccourci: { nom: string; label: string }[] = [
    { nom: 'wizz', label: 'wizz' },
    ...RACCOURCIS.filter(([, n]) => !SERIE_INRO.some(([x]) => x === n)).map(([r, n]) => ({ nom: n, label: r })),
  ];
  const caseEmo = (e: { nom: string; label?: string }, large?: boolean) => (
    <PressableDoux
      key={e.nom + (e.label ?? '')}
      onPress={() => { void Haptics.selectionAsync(); onChoix(e.nom === 'wizz' ? ':wizz:' : `:${e.nom}:`); }}
      style={({ pressed }) => [s.case, large && s.caseLarge, pressed && { backgroundColor: M.teinte }]}
      accessibilityRole="button"
      accessibilityLabel={e.label ?? e.nom}
    >
      <Image source={EMOS[e.nom]} style={s.img} resizeMode="contain" />
      {e.label ? <AppText noTranslate style={s.racc} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{e.label}</AppText> : null}
    </PressableDoux>
  );
  return (
    <View style={s.boite}>
      <View style={s.onglets}>
        {/* 15 novembre 2026 : les onglets défilent, plus rien de coupé à droite */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 4, alignItems: 'flex-end' }}>
        {(clins?.length ? [['emos', 'Émoticônes'], ['clins', 'Clins d’œil'], ['miennes', 'Les miennes']] as const : [['emos', 'Émoticônes'], ['miennes', 'Les miennes']] as const).map(([k, l]) => (
          <PressableDoux key={k} onPress={() => setOnglet(k)} style={[s.onglet, onglet === k && s.ongletOn]}>
            <AppText style={[s.ongletTxt, onglet === k && { fontWeight: '800' }]}>{l}</AppText>
          </PressableDoux>
        ))}
        </ScrollView>
        {onFermer ? <PressableDoux onPress={onFermer} hitSlop={8} style={{ padding: 6 }}><AppText noTranslate style={s.ongletTxt}>×</AppText></PressableDoux> : null}
      </View>
      <AppText style={s.aide}>{onglet === 'clins' ? 'Touche un clin d’œil pour l’envoyer. Plus… ouvre la grande fenêtre.' : onglet === 'miennes' ? 'Crée tes émoticônes avec tes photos. Appui long pour en retirer une.' : 'Touche une émoticône, ou tape son raccourci : elle apparaît toute seule.'}</AppText>
      {onglet === 'clins' && clins ? (
        // 15 novembre 2026 : les clins d'œil à côté des émoticônes, comme la fenêtre de 2009, avec « Plus… »
        <ScrollView contentContainerStyle={s.grille} keyboardShouldPersistTaps="handled">
          {clins.map((c) => (
            <PressableDoux key={c.k} onPress={() => { void Haptics.selectionAsync(); onClin?.(c.k); }} style={({ pressed }) => [s.caseClin, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button" accessibilityLabel={c.nom}>
              <Image source={c.src} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            </PressableDoux>
          ))}
          {onPlusClins ? (
            <PressableDoux onPress={onPlusClins} style={s.plus} accessibilityRole="button">
              <AppText style={s.plusTxt}>Plus…</AppText>
            </PressableDoux>
          ) : null}
        </ScrollView>
      ) : onglet === 'miennes' ? (
        <ScrollView contentContainerStyle={s.grille} keyboardShouldPersistTaps="handled">
          <PressableDoux onPress={() => { if (!creation) void creer(); }} style={({ pressed }) => [s.case, pressed && { backgroundColor: M.teinte }]} accessibilityRole="button" accessibilityLabel="Créer une émoticône">
            <AppText noTranslate style={{ ...P(), fontSize: 26, color: M.encre2 }}>{creation ? '…' : '+'}</AppText>
            <AppText style={s.racc} numberOfLines={1}>Créer</AppText>
          </PressableDoux>
          {(miennes ?? []).map((e) => (
            <PressableDoux
              key={e.code}
              onPress={() => { void Haptics.selectionAsync(); onChoix(`:${e.code}:`); }}
              onLongPress={() => retirer(e)}
              delayLongPress={350}
              style={({ pressed }) => [s.case, pressed && { backgroundColor: M.teinte }]}
              accessibilityRole="button"
              accessibilityLabel="Mon émoticône"
            >
              <Image source={{ uri: e.url }} style={s.img} resizeMode="contain" />
            </PressableDoux>
          ))}
        </ScrollView>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 8 }}>
          <AppText style={s.titreSection}>Avec un raccourci</AppText>
          <View style={s.grille}>{avecRaccourci.map((e) => caseEmo(e))}</View>
          <AppText style={s.titreSection}>YOROI</AppText>
          <View style={s.grille}>{SERIE_INRO.map(([n, , r]) => caseEmo({ nom: n, label: r }, true))}</View>
          {GALERIE.map(([titre, noms]) => (
            <View key={titre}>
              <AppText style={s.titreSection}>{titre}</AppText>
              <View style={s.grille}>
                {noms.filter((n) => EMOS[n]).map((n) => (
                  <PressableDoux
                    key={n}
                    onPress={() => { void Haptics.selectionAsync(); onChoix(`:${n}:`); }}
                    style={({ pressed }) => [s.petite, pressed && { backgroundColor: M.teinte }]}
                    accessibilityRole="button"
                    accessibilityLabel={RACCOURCI_DE[n] ?? n}
                  >
                    <Image source={EMOS[n]} style={s.imgPetite} resizeMode="contain" />
                  </PressableDoux>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const s = vivants(() => ({
  boite: { maxHeight: 320, backgroundColor: M.surface, borderTopWidth: 1, borderTopColor: M.sep },
  onglets: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingHorizontal: 8, paddingTop: 6, borderBottomWidth: 1, borderBottomColor: M.sep, backgroundColor: M.fond1 },
  onglet: { paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderBottomWidth: 0, borderColor: M.sep, borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: M.fond2 },
  ongletOn: { backgroundColor: M.surface, borderTopWidth: 3, borderTopColor: '#F0A020' },
  ongletTxt: { ...P(), fontSize: 14, color: M.encre },
  aide: { ...P(), fontSize: 14, color: M.encre2, paddingHorizontal: 10, paddingTop: 6 },
  // 14 novembre 2026 : grille plus dense, sept par ligne, comme la grande fenêtre d'époque
  grille: { flexDirection: 'row', flexWrap: 'wrap', padding: 6, gap: 4 },
  // la série YOROI a des raccourcis plus longs : cinq par ligne
  caseLarge: { width: '18.6%', aspectRatio: 0.95 },
  case: { width: '13.4%', aspectRatio: 0.82, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1, borderRadius: R(6), borderWidth: 1, borderColor: M.sep, backgroundColor: M.surface },
  img: { width: '72%', height: '56%' },
  // onglet Toutes : huit par ligne, sans texte, avec un titre par thème
  titreSection: { ...P(), fontSize: 13, fontWeight: '700', color: M.encre2, paddingHorizontal: 10, paddingTop: 8 },
  petite: { width: '11.6%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: R(6) },
  imgPetite: { width: '82%', height: '82%' },
  racc: { ...P(), fontSize: 10.5, color: M.encre2, marginTop: 1, textAlign: 'center' },
  caseClin: { width: '23.5%', aspectRatio: 1, padding: 3, borderRadius: R(6) },
  plus: { width: '100%', alignItems: 'flex-end', paddingRight: 8, paddingTop: 2 },
  plusTxt: { ...P(), fontSize: 15, fontWeight: '700', color: M.accent, textDecorationLine: 'underline' },
}));
