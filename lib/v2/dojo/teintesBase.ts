/**
 * 23 novembre 2026 (Houari) : les teintes de peau du Guerrier et du personnage Classique, choisies a l'onboarding.
 * Images deja dessinees (assets/avatars/app/guerrier/teintes et classique/teintes), une par rang.
 * Le Guerrier n'a pas de variante Asie (le dessin d'origine est deja japonais) : l'origine est gardee.
 */
import type { ImageSourcePropType } from 'react-native';
import type { VarianteTeinte } from './packsTeintes';

type Images = Partial<Record<VarianteTeinte, Record<'h' | 'f', ImageSourcePropType[]>>>;

export const TEINTES_GUERRIER: Images = {
  peau_foncee: {
    h: [
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_1_ashigaru_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_2_bushi_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_3_samourai_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_4_ronin_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_5_shogun_peau_foncee.webp'),
    ],
    f: [
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_1_ashigaru_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_2_bushi_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_3_samourai_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_4_ronin_peau_foncee.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_5_shogun_peau_foncee.webp'),
    ],
  },
  peau_mate: {
    h: [
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_1_ashigaru_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_2_bushi_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_3_samourai_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_4_ronin_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_h_5_shogun_peau_mate.webp'),
    ],
    f: [
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_1_ashigaru_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_2_bushi_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_3_samourai_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_4_ronin_peau_mate.webp'),
      require('@/assets/avatars/app/guerrier/teintes/guerrier_f_5_shogun_peau_mate.webp'),
    ],
  },
};

export const TEINTES_CLASSIQUE: Images = {
  peau_foncee: {
    h: [
      require('@/assets/avatars/app/classique/teintes/classique_h_1_debutant_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_2_regulier_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_3_confirme_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_4_expert_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_5_champion_peau_foncee.webp'),
    ],
    f: [
      require('@/assets/avatars/app/classique/teintes/classique_f_1_debutant_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_2_regulier_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_3_confirme_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_4_expert_peau_foncee.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_5_champion_peau_foncee.webp'),
    ],
  },
  peau_mate: {
    h: [
      require('@/assets/avatars/app/classique/teintes/classique_h_1_debutant_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_2_regulier_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_3_confirme_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_4_expert_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_5_champion_peau_mate.webp'),
    ],
    f: [
      require('@/assets/avatars/app/classique/teintes/classique_f_1_debutant_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_2_regulier_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_3_confirme_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_4_expert_peau_mate.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_5_champion_peau_mate.webp'),
    ],
  },
  asie: {
    h: [
      require('@/assets/avatars/app/classique/teintes/classique_h_1_debutant_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_2_regulier_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_3_confirme_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_4_expert_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_h_5_champion_asie.webp'),
    ],
    f: [
      require('@/assets/avatars/app/classique/teintes/classique_f_1_debutant_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_2_regulier_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_3_confirme_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_4_expert_asie.webp'),
      require('@/assets/avatars/app/classique/teintes/classique_f_5_champion_asie.webp'),
    ],
  },
};

/** Image teintee d'un rang (0 a 4), ou null si la variante n'existe pas */
export function imageTeinteBase(kind: 'guerrier' | 'classique', teinte: VarianteTeinte | null | undefined, gender: 'h' | 'f', rang: number): ImageSourcePropType | null {
  if (!teinte) return null;
  const table = kind === 'guerrier' ? TEINTES_GUERRIER : TEINTES_CLASSIQUE;
  const i = Math.max(0, Math.min(4, Math.round(Number(rang) || 0)));
  return table[teinte]?.[gender]?.[i] ?? null;
}

/**
 * 23 novembre 2026 (Houari : « si je choisis un africain, je veux des africains partout ») : la teinte du personnage
 * en cours. Posee par l'onboarding (choix de l'ecran Toi) et par l'espace (cle du personnage equipe, lib/v2/espace.ts).
 * 'origine' : le dessin d'origine choisi expressement ; null : rien de choisi.
 * guerrierImage et classiqueImage (lib/v2/dojo/personnages.ts) la suivent partout.
 */
export type TeinteCourante = VarianteTeinte | 'origine' | null;
let teinteCourante: TeinteCourante = null;
let tenueParOnboarding = false;
export function definirTeinteCourante(t: TeinteCourante): void {
  teinteCourante = t;
}
/** L'onboarding tient la teinte tant qu'il est ouvert (l'espace ne l'ecrase pas) ; null le relache */
export function teinteOnboarding(t: TeinteCourante | undefined): void {
  if (t === undefined) {
    tenueParOnboarding = false;
    return;
  }
  tenueParOnboarding = true;
  teinteCourante = t;
}
/** Depuis la cle du personnage equipe (ex. 'classique_h.peau_foncee') */
export function teinteDepuisCle(cle: string | null | undefined): void {
  if (tenueParOnboarding) return;
  const t = (cle ?? '').split('.').pop();
  teinteCourante = t === 'peau_foncee' || t === 'peau_mate' || t === 'asie' ? t : null;
}
export function lireTeinteCourante(): TeinteCourante {
  return teinteCourante;
}
/** La teinte a appliquer (null : dessin d'origine) */
export function teinteAppliquee(): VarianteTeinte | null {
  return teinteCourante && teinteCourante !== 'origine' ? teinteCourante : null;
}
