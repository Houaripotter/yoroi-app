/**
 * components/messenger/imagesPerso.ts : les images perso proposées dans le profil (14 novembre 2026)
 *
 * Deux sources :
 *  - les stickers de YOROI déjà présents (liste IMAGES_PERSO de lib/messenger/statuts.ts) ;
 *  - les images perso dessinées exprès pour la messagerie, rangées dans
 *    assets/messenger/perso/ (PNG carré 512 x 512, fond transparent).
 *
 * Pour ajouter une image dessinée (le canard, par exemple) : poser le fichier
 * dans assets/messenger/perso/, puis ajouter UNE ligne ci-dessous, du genre
 *   canard: require('@/assets/messenger/perso/canard.png'),
 * Elle apparaît alors toute seule dans le choix de l'image perso, et chez
 * tes contacts. Le nom (« canard ») est ce qui est gardé dans le profil :
 * ne pas le changer ensuite.
 */
import type { ImageSourcePropType } from 'react-native';
import { IMAGES_PERSO } from '@/lib/messenger/statuts';

export const IMAGES_PERSO_DESSINEES: Record<string, ImageSourcePropType> = {
  // 16 novembre 2026 (maquette v9, écran 12) : les images perso animées, dessins originaux en webp animé
  anim_clin_oeil: require('@/assets/messenger/perso/anim/clin_oeil.webp'),
  anim_fete: require('@/assets/messenger/perso/anim/fete.webp'),
  anim_dodo: require('@/assets/messenger/perso/anim/dodo.webp'),
  anim_amoureux: require('@/assets/messenger/perso/anim/amoureux.webp'),
  canard: require('@/assets/messenger/perso/canard.png'),
  bonhomme_bleu: require('@/assets/messenger/perso/bonhomme_bleu.png'),
  foot: require('@/assets/messenger/perso/foot.png'),
  fleur: require('@/assets/messenger/perso/fleur.png'),
  echecs: require('@/assets/messenger/perso/echecs.png'),
  coucher_soleil: require('@/assets/messenger/perso/coucher_soleil.png'),
  stetho_coeur: require('@/assets/messenger/perso/stetho_coeur.png'),
  // 15 novembre 2026 : la série façon photo, comme la liste d'images d'époque (photos originales Gemini)
  transats: require('@/assets/messenger/perso/transats.png'),
  fusee: require('@/assets/messenger/perso/fusee.png'),
  chiot: require('@/assets/messenger/perso/chiot.png'),
  moto_cross: require('@/assets/messenger/perso/moto_cross.png'),
  cafe_nuit: require('@/assets/messenger/perso/cafe_nuit.png'),
  ambulance_jouet: require('@/assets/messenger/perso/ambulance_jouet.png'),
  chat_dodo: require('@/assets/messenger/perso/chat_dodo.png'),
  lac_aube: require('@/assets/messenger/perso/lac_aube.png'),
  // canard_infirmier: require('@/assets/messenger/perso/canard_infirmier.png'),
  // chat_brancard: require('@/assets/messenger/perso/chat_brancard.png'),
  // coeur_stetho: require('@/assets/messenger/perso/coeur_stetho.png'),
  // cafe_nuit: require('@/assets/messenger/perso/cafe_nuit.png'),
  // pansement_sourire: require('@/assets/messenger/perso/pansement_sourire.png'),
  // ambulance_mignonne: require('@/assets/messenger/perso/ambulance_mignonne.png'),
  // lune_bonnet: require('@/assets/messenger/perso/lune_bonnet.png'),
};

/** Tout ce qu'on peut choisir comme image perso, dessins de la messagerie en premier */
export const TOUTES_IMAGES_PERSO: string[] = [...Object.keys(IMAGES_PERSO_DESSINEES), ...IMAGES_PERSO];

/** 15 novembre 2026 : le nom affiché à côté de chaque image, dans la liste du profil */
export const NOMS_IMAGES_PERSO: Record<string, string> = {
  anim_clin_oeil: 'Clin d’œil (animée)', anim_fete: 'Fête (animée)', anim_dodo: 'Dodo (animée)', anim_amoureux: 'Amoureux (animée)',
  bonhomme_bleu: 'Bonhomme bleu', canard: 'Petit canard', foot: 'Ballon de foot', fleur: 'Fleur orange',
  echecs: 'Pièces d’échecs', coucher_soleil: 'Coucher de soleil', stetho_coeur: 'Stétho en cœur',
  transats: 'Transats', fusee: 'Décollage', chiot: 'Chiot rieur', moto_cross: 'Moto cross',
  cafe_nuit: 'Café de nuit', ambulance_jouet: 'Petite ambulance', chat_dodo: 'Chat qui dort', lac_aube: 'Lac à l’aube',
};
