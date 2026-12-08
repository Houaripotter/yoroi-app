/**
 * Groupes, étape 3 (8 décembre 2026) : la logique pure des groupes, sans réseau ni écran.
 * Le même fichier dans YOROI et dans INRO (seul APP change) : codes, liens, contrôles de saisie,
 * ordre des membres et mots d'erreur du serveur (supabase/migrations/20261208160000_groupes_etape3.sql).
 */

export type AppGroupes = 'yoroi' | 'inro';
export type GenreYoroi = 'club' | 'salle' | 'equipe' | 'autre';
export type GenreInro = 'promo' | 'service' | 'garde' | 'autre';
export type GenreGroupe = GenreYoroi | GenreInro;
export type RoleGroupe = 'admin' | 'membre';

/** Les types de groupe proposés, dans l'ordre des pastilles */
export const GENRES: Record<AppGroupes, readonly GenreGroupe[]> = {
  yoroi: ['club', 'salle', 'equipe', 'autre'],
  inro: ['promo', 'service', 'garde', 'autre'],
};

/** Durées d'un nouveau code, en jours */
export const DUREES_CODE = [1, 7, 30] as const;
export type DureeCode = (typeof DUREES_CODE)[number];

export const NOM_MIN = 2;
export const NOM_MAX = 40;
export const DESCRIPTION_MAX = 300;
export const TAILLE_MAX = 200;

/** Même alphabet que les codes ami : sans 0, O, 1, I */
const CODE_VALIDE = /^[A-HJ-NP-Z2-9]{8}$/;

export function lienGroupe(app: AppGroupes, code: string): string {
  return `${app}://groupe/${code}`;
}

/**
 * Le code de groupe contenu dans un texte scanné, collé ou tapé : lien yoroi://groupe/CODE ou inro://groupe/CODE,
 * ou le code seul (minuscules, espaces et tirets acceptés). null si rien de valable.
 * Le lien de l'autre app est refusé : les groupes de YOROI et d'INRO restent à part.
 */
export function codeGroupeDepuisTexte(texte: string | null | undefined, app: AppGroupes): string | null {
  const t = (texte ?? '').trim();
  if (!t) return null;
  const lien = t.match(/^([a-z]+):\/\/groupe\/([A-Za-z0-9 -]{8,11})\/?$/i);
  if (lien && lien[1].toLowerCase() !== app) return null;
  if (!lien && /:\/\//.test(t)) return null;
  const brut = (lien ? lien[2] : t).replace(/[\s-]/g, '').toUpperCase();
  return CODE_VALIDE.test(brut) ? brut : null;
}

/** Vrai si le texte est un code de groupe (et non l'identifiant d'un groupe) */
export function estCodeGroupe(texte: string | null | undefined): boolean {
  return CODE_VALIDE.test((texte ?? '').toUpperCase());
}

/** Un identifiant de groupe (uuid) */
export function estIdGroupe(texte: string | null | undefined): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(texte ?? '');
}

/** Le code affiché en deux blocs de 4, plus facile à dicter */
export function codeLisible(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code;
}

/** Le nom tel que le serveur le gardera : espaces en trop retirés */
export function nomNet(nom: string): string {
  return nom.replace(/\s+/g, ' ').trim();
}

export function nomValide(nom: string): boolean {
  const n = nomNet(nom);
  return n.length >= NOM_MIN && n.length <= NOM_MAX;
}

export function descriptionValide(description: string): boolean {
  return description.trim().length <= DESCRIPTION_MAX;
}

export function genreValide(app: AppGroupes, genre: string | null | undefined): genre is GenreGroupe {
  return !!genre && (GENRES[app] as readonly string[]).includes(genre);
}

/** Ordre de la liste des membres : admins d'abord, puis par pseudo */
export function trierMembres<T extends { role: RoleGroupe | string; pseudo: string }>(liste: readonly T[]): T[] {
  return [...liste].sort((a, b) => {
    const ra = a.role === 'admin' ? 0 : 1;
    const rb = b.role === 'admin' ? 0 : 1;
    if (ra !== rb) return ra - rb;
    return a.pseudo.localeCompare(b.pseudo, 'fr', { sensitivity: 'base' });
  });
}

/** Le dernier admin d'un groupe où d'autres restent doit nommer quelqu'un avant de partir */
export function doitNommerAvantDePartir(moi: { role: RoleGroupe | string }, membres: readonly { role: RoleGroupe | string; moi?: boolean }[]): boolean {
  if (moi.role !== 'admin') return false;
  const autres = membres.filter((m) => !m.moi);
  return autres.length > 0 && !autres.some((m) => m.role === 'admin');
}

/** Combien de jours reste t il à un code (arrondi au jour supérieur), 0 s'il a expiré */
export function joursRestants(expireLe: string | null | undefined, maintenant: Date = new Date()): number {
  if (!expireLe) return 0;
  const fin = Date.parse(expireLe);
  if (!Number.isFinite(fin)) return 0;
  const ms = fin - maintenant.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / 86400000);
}

/**
 * Le serveur n'a pas encore les fonctions des groupes (migration pas lancée) : l'app affiche
 * « Les groupes arrivent bientôt » au lieu d'une erreur.
 */
export function estIndisponible(e: unknown): boolean {
  const x = e as { code?: string; message?: string } | null;
  const code = x?.code ?? '';
  const m = x?.message ?? '';
  return code === 'PGRST202' || code === '42883' || code === 'PGRST205' || code === '42P01' || /could not find the function|schema cache|does not exist/i.test(m);
}

/** Les mots d'erreur que le serveur des groupes peut rendre */
export type ErreurGroupe =
  | 'non_connecte' | 'chat_requis' | 'profil_requis' | 'donnees_invalides' | 'nom_reserve' | 'description_reserve'
  | 'ressemble_patient' | 'acces_bientot' | 'trop_de_creations' | 'trop_de_groupes_admin' | 'trop_de_groupes'
  | 'code_inconnu' | 'code_expire' | 'interdit' | 'groupe_complet' | 'trop_d_essais' | 'nommer_admin'
  | 'pas_membre' | 'pas_admin' | 'action_impossible'
  // étapes 4 et 5 : la discussion et le fil du groupe
  | 'groupe_lie' | 'moderation_requise' | 'contenu_refuse' | 'filtre_indisponible' | 'trop_de_publications'
  | 'publication_inconnue' | 'photo_absente' | 'photo_trop_lourde' | 'deja_publie'
  | 'indisponible' | 'reseau' | 'inconnu';

const ERREURS: readonly ErreurGroupe[] = [
  'non_connecte', 'chat_requis', 'profil_requis', 'donnees_invalides', 'nom_reserve', 'description_reserve',
  'ressemble_patient', 'acces_bientot', 'trop_de_creations', 'trop_de_groupes_admin', 'trop_de_groupes',
  'code_inconnu', 'code_expire', 'interdit', 'groupe_complet', 'trop_d_essais', 'nommer_admin',
  'pas_membre', 'pas_admin', 'action_impossible',
  'groupe_lie', 'moderation_requise', 'contenu_refuse', 'filtre_indisponible', 'trop_de_publications',
  'publication_inconnue', 'photo_absente', 'photo_trop_lourde', 'deja_publie',
];

/** Le mot d'erreur d'une réponse du serveur (message de raise exception), ou indisponible, reseau, inconnu */
export function erreurGroupe(e: unknown): ErreurGroupe {
  if (estIndisponible(e)) return 'indisponible';
  const m = ((e as { message?: string } | null)?.message ?? String(e ?? '')).trim();
  if ((ERREURS as readonly string[]).includes(m)) return m as ErreurGroupe;
  if (/network|fetch|timeout|internet|réseau/i.test(m)) return 'reseau';
  return 'inconnu';
}

// ---------------------------------------------------------------------------------------------
// Étapes 4 et 5 (8 décembre 2026) : la discussion et le fil du groupe
// (supabase/migrations/20261208170000_groupes_etape4.sql et 20261208171000_groupes_etape5.sql)
// ---------------------------------------------------------------------------------------------

/** Longueur d'une publication de groupe : celle du fil de chaque app */
export const PUBLICATION_MAX: Record<AppGroupes, number> = { yoroi: 500, inro: 1000 };
/** Publications de groupe par jour et par personne, les deux apps ensemble */
export const PUBLICATIONS_PAR_JOUR = 30;

/** Le texte du badge des non lus : rien à 0, « 99+ » au delà de 99 */
export function texteBadge(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '';
  return n > 99 ? '99+' : String(Math.floor(n));
}

/** Vrai si une publication de groupe peut partir : un texte (pas trop long), une photo ou un résumé */
export function publicationGroupeValide(app: AppGroupes, texte: string, avecPhoto: boolean, avecResume = false): boolean {
  const t = (texte ?? '').trim();
  if (t.length > PUBLICATION_MAX[app]) return false;
  return t.length > 0 || avecPhoto || avecResume;
}

/** Du nouveau dans un groupe : une publication des autres après mon dernier passage sur son fil */
export function aDuNouveau(dernier: string | null | undefined, vu: string | null | undefined): boolean {
  if (!dernier) return false;
  const d = Date.parse(dernier);
  if (!Number.isFinite(d)) return false;
  if (!vu) return true;
  const v = Date.parse(vu);
  return !Number.isFinite(v) || d > v;
}

/** Les pastilles « Tes groupes » : ceux qui ont du nouveau d'abord, puis la publication la plus récente, puis le nom */
export function trierPastilles<T extends { id: string; nom: string; dernier: string | null }>(
  liste: readonly T[],
  vus: Readonly<Record<string, string | null | undefined>>,
): (T & { nouveau: boolean })[] {
  return liste
    .map((g) => ({ ...g, nouveau: aDuNouveau(g.dernier, vus[g.id]) }))
    .sort((a, b) => {
      if (a.nouveau !== b.nouveau) return a.nouveau ? -1 : 1;
      const da = a.dernier ? Date.parse(a.dernier) : 0;
      const db = b.dernier ? Date.parse(b.dernier) : 0;
      if (da !== db) return db - da;
      return a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' });
    });
}

/** L'app d'où vient une conversation du Chat liée à un groupe, ou null pour une conversation ordinaire */
export function appDeConversation(
  liens: readonly { conversation_id: string; app: string }[],
  conversation: string,
): AppGroupes | null {
  const l = liens.find((x) => x.conversation_id === conversation);
  return l && (l.app === 'yoroi' || l.app === 'inro') ? l.app : null;
}

/** Le nom de fichier d'une photo de groupe ({groupe}/{photo}.jpg), qui sert aussi de preuve pour le filtre */
export function preuvePhoto(chemin: string | null | undefined): string | null {
  const m = /^[0-9a-f-]{36}\/([0-9a-f-]{36})\.jpg$/.exec(chemin ?? '');
  return m ? m[1] : null;
}
