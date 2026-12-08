/**
 * « Quoi de neuf dans YOROI » (1er novembre 2026, rubriques de la 3.0.3 le 12 novembre 2026) : la fenetre des nouveautes, une seule fois par version.
 * Logique pure, testee (__tests__/unit/quoiDeNeuf.test.ts). Fenetre : components/yoroi/v2/nouveautes/QuoiDeNeuf.tsx,
 * montee par QuoiDeNeufGate dans app/(tabs)/_layout.tsx, et revue depuis Reglages, section YOROI.
 *
 * Regles :
 *  - au lancement, sur les onglets, apres l'ecran de chargement (les onglets ne montent qu'apres app/index.tsx) ;
 *  - jamais pendant l'onboarding : un nouvel utilisateur est marque « vu » a la fin de son onboarding
 *    (markWhatsNewSeen, components/WhatsNewModal.tsx), il ne la voit donc jamais ;
 *  - jamais pendant une seance en direct, la visite guidee ou la demo : on attend, rien n'est marque ;
 *  - lecture impossible du stockage : rien (on ne derange pas au moindre doute) ;
 *  - marquee vue quand la personne la ferme.
 */
import type { NomSticker } from '@/components/yoroi/v2/stickers';

/** La version dont l'utilisateur a deja vu les nouveautes */
export const QUOI_DE_NEUF_VU_KEY = '@yoroi_quoi_de_neuf_vu_version';
/** La version que decrit la fenetre (la liste NOUVEAUTES ci dessous) */
export const VERSION_NOUVEAUTES = '3.0.5';

/** Compare deux versions « 3.0.2 » : negatif si a < b */
export function comparerVersionsApp(a: string, b: string): number {
  const pa = String(a).split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b).split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export type EtatQuoiDeNeuf = {
  /** version de l'app (app.json) ; vide si inconnue */
  versionApp: string;
  /** valeur lue de QUOI_DE_NEUF_VU_KEY : null si absente, undefined si la lecture a echoue */
  versionVue: string | null | undefined;
  /** l'ecran ouvert est un onglet (Accueil, Seances, Progres, Dojo) */
  surOnglet: boolean;
  /** une seance est en cours (brouillon), meme reduite */
  seanceEnCours?: boolean;
  /** la visite guidee est en cours */
  visiteEnCours?: boolean;
  /** la demo (Heny) est chargee */
  demo?: boolean;
};

export type DecisionQuoiDeNeuf = 'montrer' | 'attendre' | 'rien';

/** Vrai : cette version de l'app a des nouveautes que la personne n'a pas encore vues */
export function nouveautesNonVues(versionApp: string, versionVue: string | null | undefined): boolean {
  if (versionVue === undefined) return false;
  if (!versionApp || comparerVersionsApp(versionApp, VERSION_NOUVEAUTES) < 0) return false;
  return versionVue == null || comparerVersionsApp(versionVue, VERSION_NOUVEAUTES) < 0;
}

export function decisionQuoiDeNeuf(e: EtatQuoiDeNeuf): DecisionQuoiDeNeuf {
  if (!nouveautesNonVues(e.versionApp, e.versionVue)) return 'rien';
  if (e.demo || e.visiteEnCours || e.seanceEnCours || !e.surOnglet) return 'attendre';
  return 'montrer';
}

/** Les chemins des onglets (expo-router, usePathname) */
const ONGLETS = new Set(['/', '/index', '/seances', '/progres', '/dojo']);
export function estOnglet(chemin: string | null | undefined): boolean {
  if (!chemin) return false;
  return ONGLETS.has(chemin.replace(/^\/\(tabs\)/, '') || '/');
}

/** Ports du stockage, pour tester sans AsyncStorage */
export type PortsQuoiDeNeuf = {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
};

/** Lit la version vue : null si absente, undefined si la lecture echoue */
export async function lireVersionVue(p: PortsQuoiDeNeuf): Promise<string | null | undefined> {
  try {
    return await p.getItem(QUOI_DE_NEUF_VU_KEY);
  } catch {
    return undefined;
  }
}

/** Marque les nouveautes de cette version comme vues (fenetre fermee, ou nouvel utilisateur en fin d'onboarding) */
export async function marquerQuoiDeNeufVu(p: PortsQuoiDeNeuf): Promise<void> {
  try {
    await p.setItem(QUOI_DE_NEUF_VU_KEY, VERSION_NOUVEAUTES);
  } catch {
    // sans importance : au pire elle se remontre une fois
  }
}

// ── Les nouveautes de la 3.0.5 (8 décembre 2026) ───────────────────────────
// Ce qui arrive avec la 3.0.5, rien de plus (pas les groupes, pas encore ouverts). Les rubriques de la 3.0.4 restent dans l'historique git.
// plateforme : rubrique reservee a iOS ou a Android (jamais Apple, iCloud ni Apple Watch sur Android).
// Textes en francais, passes par traduire() a l'affichage.

export type Nouveaute = {
  id: string;
  sticker: NomSticker;
  ton: 'peche' | 'menthe' | 'creme' | 'lilas' | 'ciel';
  titre: string;
  texte: string;
  puces?: string[];
  plateforme?: 'ios' | 'android';
};

export const NOUVEAUTES: Nouveaute[] = [
  {
    id: 'stories',
    sticker: 'galerie',
    ton: 'lilas',
    titre: 'Les stories arrivent',
    texte: 'Touche le + sur ta photo dans Amis : une story en texte ou en photo, visible 24 h. Tu vois qui l’a vue avec « Vue par ».',
  },
  {
    id: 'fil',
    sticker: 'coeur',
    ton: 'peche',
    titre: 'Un fil à ta façon',
    texte: 'Découvrir, Abonnements ou Amis : choisis d’où vient ton fil. Double toucher pour aimer, appui long sur le j’aime pour Respect, Record ou Courage. Et « Tu es à jour » quand tu as tout vu.',
  },
  {
    id: 'seance_coach',
    sticker: 'coach',
    ton: 'creme',
    titre: 'Un coach qui te suit série après série',
    texte: 'Il annonce « une de plus » et le tableau le préremplit. Il te félicite ou s’adapte. Tu bats un record plusieurs fois dans la même séance : « Nouveau record en vue » t’avertit. Corriger une ancienne série ne relance plus le repos.',
  },
  {
    id: 'poids_repos',
    sticker: 'sablier',
    ton: 'menthe',
    titre: 'Les poids et le repos, plus simples',
    texte: 'Les + et − montent de 1 en 1 avec accélération, et les petits pas de 0,1 sont là. Entre deux exercices : « +30 s pour changer les poids ». La pastille de repos est plus belle et tu peux la déplacer. « Remplacer l’exercice » passe en tête du menu.',
  },
  {
    id: 'dynamic_island',
    sticker: 'chrono',
    ton: 'ciel',
    titre: 'Un vrai minuteur dans la Dynamic Island',
    texte: 'Le repos s’y décompte, et tout devient rouge quand il est fini.',
    plateforme: 'ios',
  },
  {
    id: 'chat',
    sticker: 'enveloppe',
    ton: 'ciel',
    titre: 'Tes messages en haut d’Amis',
    texte: 'La bulle du Chat te montre tes messages non lus d’un coup d’œil.',
  },
  {
    id: 'signaler',
    sticker: 'bouclier',
    ton: 'menthe',
    titre: 'Signaler, masquer, bloquer',
    texte: 'Les trois points de chaque publication te donnent tout de suite ces choix, sans les chercher.',
  },
  {
    id: 'vie_privee',
    sticker: 'conditions',
    ton: 'creme',
    titre: 'Ta vie privée d’abord',
    texte: 'La mesure d’usage ne part que si tu l’acceptes. Tu peux changer d’avis dans Réglages, Confidentialité.',
  },
];

/** Les rubriques a montrer sur cette plateforme */
export function nouveautesPour(os: string): Nouveaute[] {
  const p = os === 'android' ? 'android' : 'ios';
  return NOUVEAUTES.filter((n) => !n.plateforme || n.plateforme === p);
}

/** 3.0.3 : l'app parle 28 langues, le mot « les traductions arrivent bientot » n'est plus montre */
export const MOT_TRADUCTIONS = false;

/** Les textes de la fenetre, hors rubriques (pour a_traduire.json) */
export const TEXTES_QUOI_DE_NEUF = {
  titre: 'Quoi de neuf dans YOROI {0}',
  sousTitre: 'Tout ce qui arrive avec cette mise à jour.',
  traductionsTitre: 'Les traductions arrivent bientôt',
  traductionsTexte: 'Avec toutes ces nouveautés, certaines parties de l’app sont encore en français. Désolé pour la gêne, on s’en occupe.',
  bouton: 'C’est parti',
  reglage: 'Quoi de neuf',
  reglageSous: 'Les nouveautés de la version {0}',
};
