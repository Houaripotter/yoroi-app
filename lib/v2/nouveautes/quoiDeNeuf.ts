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
import { aTraduire } from '@/lib/i18n/marqueur';

/** La version dont l'utilisateur a deja vu les nouveautes */
export const QUOI_DE_NEUF_VU_KEY = '@yoroi_quoi_de_neuf_vu_version';
/** La version que decrit la fenetre (la liste NOUVEAUTES ci dessous) */
export const VERSION_NOUVEAUTES = '3.0.6';
/**
 * 18 decembre 2026 : l'edition de la fenetre. Une mise a jour a distance ne change pas la version de l'app :
 * pour remontrer la fenetre a ceux qui ont deja vu la 3.0.6, on monte l'edition (3.0.6.1, 3.0.6.2...).
 */
export const EDITION_NOUVEAUTES = '3.0.6.1';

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
  return versionVue == null || comparerVersionsApp(versionVue, EDITION_NOUVEAUTES) < 0;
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
    await p.setItem(QUOI_DE_NEUF_VU_KEY, EDITION_NOUVEAUTES);
  } catch {
    // sans importance : au pire elle se remontre une fois
  }
}

// ── Les nouveautes de la 3.0.6 (13 décembre 2026) ──────────────────────────
// Style Hevy : une rubrique par nouveauté, une ligne concrète. Rien sur les groupes (pas encore ouverts).
// Les rubriques de la 3.0.5 restent dans l'historique git.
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
  /** nouveaute arrivee par mise a jour a distance (edition), montree seule a qui a deja vu la version */
  edition?: string;
};

export const NOUVEAUTES: Nouveaute[] = [
  // 18 decembre 2026, edition 3.0.6.1 (mise a jour a distance) : 4 nouveautes en tete ; pour rester a 14 rubriques,
  // notifications de commentaire, photos plein ecran, sauvegardes datees et deconnexion sont retirees (historique git)
  {
    id: 'exercices_164',
    edition: EDITION_NOUVEAUTES,
    sticker: 'gants',
    ton: 'peche',
    titre: aTraduire('164 nouveaux exercices'),
    texte: aTraduire('Boxe au sac, shadow, mobilité, street workout, pliométrie et d’autres sports, chacun avec sa vidéo.'),
  },
  {
    id: 'videos_femme',
    edition: EDITION_NOUVEAUTES,
    sticker: 'play',
    ton: 'lilas',
    titre: aTraduire('Des vidéos pour toi'),
    texte: aTraduire('Si ton profil indique femme, les vidéos d’exercices te montrent une athlète.'),
  },
  {
    id: 'videos_exactes',
    edition: EDITION_NOUVEAUTES,
    sticker: 'kettlebell',
    ton: 'menthe',
    titre: aTraduire('Plus de vidéos, plus justes'),
    texte: aTraduire('140 exercices de plus ont leur vidéo, et certaines vidéos approximatives sont remplacées par le bon mouvement.'),
  },
  {
    id: 'sceaux_grand',
    edition: EDITION_NOUVEAUTES,
    sticker: 'medaille_or',
    ton: 'creme',
    titre: aTraduire('Tes sceaux en grand'),
    texte: aTraduire('Un nouveau sceau s’affiche au centre de l’écran, bien grand.'),
  },
  {
    id: 'coach_bavard',
    sticker: 'coach',
    ton: 'creme',
    titre: aTraduire('Un coach plus bavard'),
    texte: aTraduire('Sa bulle en dit plus, et chaque phrase s’appuie sur tes vrais chiffres.'),
  },
  {
    id: 'seance_series',
    sticker: 'records',
    ton: 'peche',
    titre: aTraduire('Ta séance plus lisible'),
    texte: aTraduire('« Série 2 sur 4 » avec pastilles, exercice fini replié en vert, case dorée dès que tu bats ton record.'),
  },
  {
    id: 'crans',
    sticker: 'reglage_machine',
    ton: 'menthe',
    titre: aTraduire('Le cran de la machine est revenu'),
    texte: aTraduire('Note à nouveau le réglage de ta machine pendant la séance.'),
  },
  {
    id: 'ordre_exos',
    sticker: 'fleches_haut_bas',
    ton: 'ciel',
    titre: aTraduire('Ton ordre d’exercices gardé'),
    texte: aTraduire('Tu changes l’ordre dans un programme ? Garde le pour les prochaines séances, ou seulement aujourd’hui.'),
  },
  {
    id: 'marche_montre',
    sticker: 'sport_marche',
    ton: 'menthe',
    titre: aTraduire('Ta marche reliée à l’Apple Watch'),
    texte: aTraduire('Marche, course ou vélo lancés dans YOROI reçoivent les données de ta montre, sans deuxième séance.'),
    plateforme: 'ios',
  },
  {
    id: 'montre',
    sticker: 'chrono',
    ton: 'ciel',
    titre: aTraduire('Une app montre repensée'),
    texte: aTraduire('Ta séance plus lisible au poignet, et tes records personnels de l’année.'),
    plateforme: 'ios',
  },
  {
    id: 'partage',
    sticker: 'partager',
    ton: 'lilas',
    titre: aTraduire('Partager en un seul écran'),
    texte: aTraduire('Toutes les cartes de ta séance au même endroit : choisis, puis Publier ou Story.'),
  },
  {
    id: 'cartes_3d',
    sticker: 'galerie',
    ton: 'peche',
    titre: aTraduire('De nouvelles cartes en 3D'),
    texte: aTraduire('Les objets de l’équivalent en poids sont refaits en 3D, avec de nouveaux animaux du loup à la baleine.'),
  },
  {
    id: 'nom_cartes',
    sticker: 'profil',
    ton: 'creme',
    titre: aTraduire('Ton nom sur tes cartes'),
    texte: aTraduire('Prénom, @pseudo ou rien : choisis une fois, toutes tes cartes suivent.'),
  },
  {
    id: 'integrations',
    sticker: 'sante_appareils',
    ton: 'menthe',
    titre: aTraduire('Apps et appareils connectés'),
    texte: aTraduire('Une seule page dans Réglages montre ce qui est connecté et ce qui ne l’est pas.'),
  },
];

/** Les rubriques a montrer sur cette plateforme ; seulementEdition : juste les nouveautes de la derniere edition */
export function nouveautesPour(os: string, seulementEdition = false): Nouveaute[] {
  const p = os === 'android' ? 'android' : 'ios';
  return NOUVEAUTES.filter((n) => (!n.plateforme || n.plateforme === p) && (!seulementEdition || n.edition === EDITION_NOUVEAUTES));
}

/** 18 decembre 2026 (Houari) : a qui a deja vu la version, la fenetre montre seulement les nouveautes du jour, sans numero de version */
export function seulementEditionPour(versionVue: string | null | undefined): boolean {
  return !!versionVue && comparerVersionsApp(versionVue, VERSION_NOUVEAUTES) >= 0 && comparerVersionsApp(versionVue, EDITION_NOUVEAUTES) < 0;
}

/** 3.0.3 : l'app parle 28 langues, le mot « les traductions arrivent bientot » n'est plus montre */
export const MOT_TRADUCTIONS = false;

/** Les textes de la fenetre, hors rubriques (pour a_traduire.json) */
export const TEXTES_QUOI_DE_NEUF = {
  titre: aTraduire('Quoi de neuf dans YOROI {0}'),
  /** titre de la fenetre des nouveautes d'une mise a jour a distance */
  titreEdition: aTraduire('Les nouveautés du 18 décembre'),
  sousTitre: aTraduire('Tout ce qui arrive avec cette mise à jour.'),
  traductionsTitre: aTraduire('Les traductions arrivent bientôt'),
  traductionsTexte: aTraduire('Avec toutes ces nouveautés, certaines parties de l’app sont encore en français. Désolé pour la gêne, on s’en occupe.'),
  bouton: aTraduire('C’est parti'),
  reglage: aTraduire('Quoi de neuf'),
  reglageSous: aTraduire('Les nouveautés de la version {0}'),
};

/** 18 decembre 2026 : la cle qui retient que la notification de cette edition est deja dans la cloche */
export const NOUVEAUTES_NOTIF_KEY = '@yoroi_nouveautes_notif_edition';

/** Vrai s'il faut deposer la notification « Les nouveautes du … » dans la cloche (une fois par edition) */
export function doitDeposerNotifNouveautes(editionDeposee: string | null | undefined): boolean {
  if (editionDeposee === undefined) return false;
  return editionDeposee !== EDITION_NOUVEAUTES;
}
