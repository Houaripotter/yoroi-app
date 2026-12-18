/**
 * Fil social (étape 3, 5 décembre 2026) : les appels au serveur.
 *
 * Règles :
 *  - compte PRIVÉ par défaut : on te suit seulement si tu acceptes (les amis du code ami voient aussi) ;
 *  - toute écriture passe par une fonction du serveur qui vérifie (create_post, add_comment...) ;
 *  - la photo est recompressée sur le téléphone (1080 px de large, JPEG) avant l'envoi :
 *    la recompression retire les données EXIF, dont la position GPS ;
 *  - les photos sont dans un espace privé, lues par des liens signés d'une heure.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system/legacy';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { depuisBase64 } from '@/lib/v2/sauvegarde/chiffrementEnLigne';
import { codeErreur } from './compte';
import { idConnecte, obtenirClient } from './supabase';
import { getSportName } from '@/lib/sports';
import { traduire } from '@/lib/i18n/tr';
import { garderLien, lienEnCache } from './filCache';
import type { CacheLiens } from './filCache';
import type { EvenementJaime } from './filOptimiste';

/** Émis quand une publication, un j'aime, un commentaire ou un abonnement change */
export const FIL_CHANGED_EVENT = 'YOROI_FIL_CHANGED';

const ESPACE_PHOTOS = 'post_photos';
export const LONGUEUR_TEXTE = 500;
export const LONGUEUR_COMMENTAIRE = 300;

/** Le résumé d'une séance joint à une publication. Jamais de donnée de santé (pas de FC, pas de poids). */
export interface ResumePublication {
  sport?: string;
  titre?: string;
  minutes?: number;
  exercices?: number;
  series?: number;
  tonnage_kg?: number;
  distance_km?: number;
  rounds?: number;
  date?: string;
  /** 8 décembre 2026 : records de charge battus pendant la séance, et le premier en clair (« Squat, 120 kg ») */
  records?: number;
  record?: string;
}

export interface Publication {
  id: string;
  author: string;
  pseudo: string;
  avatar_key: string;
  kind: 'seance' | 'texte';
  body: string | null;
  summary: ResumePublication | null;
  photo_path: string | null;
  created_at: string;
  likes: number;
  comments: number;
  liked_by_me: boolean;
  is_mine: boolean;
  /** 7 décembre 2026 (feed_v2) : l'auteur est mon ami, ou je le suis déjà (ou demande en attente) */
  is_friend?: boolean;
  followed_by_me?: boolean;
}

/** 7 décembre 2026 (Houari : « pareil qu'INRO ») : d'où vient le fil */
export type SourceFil = 'decouvrir' | 'abonnements' | 'amis';

export interface Commentaire {
  id: string;
  author: string;
  pseudo: string;
  avatar_key: string;
  body: string;
  created_at: string;
  is_mine: boolean;
  can_delete: boolean;
}

export interface Suivi {
  user_id: string;
  pseudo: string;
  avatar_key: string;
  /** 'abonne' : la personne me suit ; 'abonnement' : je la suis */
  direction: 'abonne' | 'abonnement';
  status: 'pending' | 'accepted';
  created_at: string;
}

export interface ProfilTrouve {
  user_id: string;
  pseudo: string;
  avatar_key: string;
  private_account: boolean;
  follow_status: 'pending' | 'accepted' | null;
}

class ErreurFil extends Error {}

function changer(): void {
  DeviceEventEmitter.emit(FIL_CHANGED_EVENT);
}

async function client() {
  const c = await obtenirClient();
  if (!c) throw new ErreurFil('indisponible');
  return c;
}

/**
 * Le filtre du serveur (fonction Edge « moderer ») : vérifie le texte et la photo avant de publier ou commenter.
 * Un contenu choquant est refusé (la photo envoyée est effacée par le serveur). Le feu vert est lié à CE texte.
 */
async function verifierContenu(corps: { type: 'publication' | 'commentaire'; id?: string; texte: string; photo?: string | null }): Promise<void> {
  const c = await client();
  const { data, error } = await c.functions.invoke('moderer', { body: corps });
  if (error) {
    logger.warn('[fil] filtre indisponible', error.message);
    throw new ErreurFil('moderation_requise');
  }
  const r = data as { ok?: boolean; raison?: string } | null;
  if (!r?.ok) throw new ErreurFil(r?.raison === 'filtre_indisponible' ? 'filtre_indisponible' : 'contenu_refuse');
}

/** Les règles de la communauté : acceptées une fois sur ce téléphone, gardées aussi sur le serveur. */
const CLE_REGLES = 'yoroi.fil.reglesAcceptees';
export async function reglesAcceptees(): Promise<boolean> {
  return (await AsyncStorage.getItem(CLE_REGLES).catch(() => null)) === '1';
}
export async function accepterRegles(): Promise<void> {
  await AsyncStorage.setItem(CLE_REGLES, '1');
  await rpc<null>('accept_community_rules').catch((e) => logger.warn('[fil] règles non notées sur le serveur', e));
}

async function rpc<T>(nom: string, params?: Record<string, unknown>): Promise<T> {
  const c = await client();
  const { data, error } = await c.rpc(nom, params ?? {});
  if (error) throw new ErreurFil(codeErreur(error));
  return data as T;
}

/** Le fil : mes publications, celles de mes amis et des gens que je suis. auteur : la page d'une seule personne. */
export async function lireFil(avant?: string | null, auteur?: string | null): Promise<Publication[]> {
  const r = await rpc<Publication[]>('feed', { p_before: avant ?? null, p_limit: 20, p_author: auteur ?? null });
  return r ?? [];
}

/** Le fil selon la source : Découvrir (tout ce que je peux voir), Abonnements, Amis */
export async function lireFilSource(source: SourceFil, avant?: string | null): Promise<Publication[]> {
  try {
    const r = await rpc<Publication[]>('feed_v2', { p_source: source, p_before: avant ?? null, p_limit: 20 });
    return r ?? [];
  } catch (e) {
    // 7 décembre 2026 (Houari : « le fil ne marche pas, même en 5G ») : si la lecture par source échoue côté serveur
    // (fonction pas encore connue de l'API, par exemple), on lit le fil d'avant plutôt que d'afficher « pas de réseau »
    const code = (e as { message?: string })?.message ?? '';
    if (code === 'reseau' || code === 'non_connecte') throw e;
    logger.warn('[fil] feed_v2, repli sur feed', code);
    return lireFil(avant);
  }
}

/** Une publication seule (pour l'écran des commentaires) : on la cherche dans la page de son auteur */
export async function lirePublication(id: string): Promise<Publication | null> {
  const c = await client();
  const { data, error } = await c.from('posts').select('author, created_at').eq('id', id).maybeSingle();
  if (error) throw new ErreurFil(codeErreur(error));
  const p = data as { author: string; created_at: string } | null;
  if (!p) return null;
  const apres = new Date(Date.parse(p.created_at) + 1).toISOString();
  const page = await lireFil(apres, p.author);
  return page.find((x) => x.id === id) ?? null;
}

/** 8 décembre 2026 : les liens signés déjà demandés, gardés 50 minutes (une carte qui revient ne redemande rien) */
const LIENS: CacheLiens = new Map();

/** 8 décembre 2026 : à la déconnexion, les liens des photos du fil sont oubliés */
export function viderCacheFil(): void {
  LIENS.clear();
}

/** Le lien signé (1 heure) d'une photo du fil */
export async function lienPhoto(chemin: string): Promise<string | null> {
  const deja = lienEnCache(LIENS, chemin, Date.now());
  if (deja) return deja;
  try {
    const c = await client();
    const { data, error } = await c.storage.from(ESPACE_PHOTOS).createSignedUrl(chemin, 3600);
    if (error) return null;
    const url = data?.signedUrl ?? null;
    if (url) garderLien(LIENS, chemin, url, Date.now());
    return url;
  } catch {
    return null;
  }
}

/**
 * Prépare une photo pour l'envoi : 1080 px de large au plus, JPEG 0,7. La recompression retire les données EXIF.
 * Chargé à la demande pour ne rien coûter à qui n'utilise pas le fil.
 */
export async function preparerPhoto(uri: string, largeur?: number): Promise<string> {
  const M = await import('expo-image-manipulator');
  const actions = largeur && largeur > 1080 ? [{ resize: { width: 1080 } }] : [];
  const r = await M.manipulateAsync(uri, actions, { compress: 0.7, format: M.SaveFormat.JPEG });
  return r.uri;
}

/** 14 décembre 2026 : qui voit une publication. 'amis' : amis et abonnés acceptés ; 'public' : tout YOROI (aussi Découvrir). */
export type VisibilitePublication = 'amis' | 'public';

/** Vrai si le serveur ne connaît pas encore create_post avec p_visibilite (vieille base, avant le 14 décembre 2026) */
export function serveurSansVisibilite(err: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === 'PGRST202') return true;
  return /could not find the function|p_visibilite/i.test(err.message ?? '');
}

/**
 * Publier : texte, résumé de séance et photo (déjà préparée par preparerPhoto).
 * visibilite : celle de CETTE publication (le compte ne change pas). Sans elle, le réglage du compte décide, comme avant.
 * Un serveur qui ne la connaît pas encore : on publie sans, le réglage du compte décide.
 */
export async function publier(p: { texte?: string; resume?: ResumePublication | null; photoUri?: string | null; visibilite?: VisibilitePublication | null }): Promise<string> {
  const c = await client();
  const uid = await idConnecte();
  if (!uid) throw new ErreurFil('non_connecte');
  const id = Crypto.randomUUID();
  let chemin: string | null = null;

  if (p.photoUri) {
    chemin = `${uid}/${id}.jpg`;
    const octets = depuisBase64(await FileSystem.readAsStringAsync(p.photoUri, { encoding: FileSystem.EncodingType.Base64 }));
    if (octets.byteLength > 2 * 1024 * 1024) throw new ErreurFil('photo_trop_lourde');
    const envoi = await c.storage.from(ESPACE_PHOTOS).upload(chemin, octets, { contentType: 'image/jpeg', upsert: false });
    if (envoi.error) {
      logger.warn('[fil] envoi de la photo', envoi.error.message);
      throw new ErreurFil('photo_absente');
    }
  }

  const corpsTexte = (p.texte ?? '').trim().slice(0, LONGUEUR_TEXTE);
  try {
    if (corpsTexte || chemin) await verifierContenu({ type: 'publication', id, texte: corpsTexte, photo: chemin });
    const params: Record<string, unknown> = {
      p_id: id,
      p_kind: p.resume ? 'seance' : 'texte',
      p_body: corpsTexte || null,
      p_summary: p.resume ?? null,
      p_photo_path: chemin,
    };
    if (p.visibilite) {
      // le serveur refuse l'appel avant de l'exécuter s'il ne connaît pas p_visibilite : le feu vert du filtre n'est pas pris
      const r = await c.rpc('create_post', { ...params, p_visibilite: p.visibilite });
      if (r.error && serveurSansVisibilite(r.error)) {
        logger.warn('[fil] serveur sans visibilité par publication : le compte décide');
        await rpc<string>('create_post', params);
      } else if (r.error) {
        throw new ErreurFil(codeErreur(r.error));
      }
    } else {
      await rpc<string>('create_post', params);
    }
  } catch (e) {
    // la publication est refusée : la photo envoyée ne doit pas rester sur le serveur
    if (chemin) await c.storage.from(ESPACE_PHOTOS).remove([chemin]).catch(() => {});
    throw e;
  }
  changer();
  return id;
}

/**
 * 8 décembre 2026 (groupes, étape 5) : publier dans un groupe. Mêmes règles que publier (photo dans ton dossier,
 * filtre « moderer » pour le texte et la photo), mais par groupe_publier : la publication ne se voit que dans la page
 * du groupe, par ses membres, jamais dans le fil. 30 publications de groupe par jour au plus.
 */
export async function publierDansGroupe(p: { groupe: string; texte?: string; resume?: ResumePublication | null; photoUri?: string | null }): Promise<string> {
  const c = await client();
  const uid = await idConnecte();
  if (!uid) throw new ErreurFil('non_connecte');
  const id = Crypto.randomUUID();
  let chemin: string | null = null;
  if (p.photoUri) {
    chemin = `${uid}/${id}.jpg`;
    const octets = depuisBase64(await FileSystem.readAsStringAsync(p.photoUri, { encoding: FileSystem.EncodingType.Base64 }));
    if (octets.byteLength > 2 * 1024 * 1024) throw new ErreurFil('photo_trop_lourde');
    const envoi = await c.storage.from(ESPACE_PHOTOS).upload(chemin, octets, { contentType: 'image/jpeg', upsert: false });
    if (envoi.error) {
      logger.warn('[fil] envoi de la photo du groupe', envoi.error.message);
      throw new ErreurFil('photo_absente');
    }
  }
  const corpsTexte = (p.texte ?? '').trim().slice(0, LONGUEUR_TEXTE);
  try {
    if (corpsTexte || chemin) await verifierContenu({ type: 'publication', id, texte: corpsTexte, photo: chemin });
    await rpc<string>('groupe_publier', {
      p_groupe: p.groupe,
      p_id: id,
      p_texte: corpsTexte || null,
      p_photo: chemin,
      p_resume: p.resume ?? null,
    });
  } catch (e) {
    if (chemin) await c.storage.from(ESPACE_PHOTOS).remove([chemin]).catch(() => {});
    throw e;
  }
  DeviceEventEmitter.emit('YOROI_FIL_GROUPE_CHANGED');
  return id;
}

/**
 * 6 décembre 2026, soir (compte commun INRO + YOROI, Houari : « deux fils séparés, mais je choisis ce qui passe »).
 * Partage aussi la publication dans le fil d'INRO (table publications d'INRO, type « sport »), visible par tes
 * amis INRO. La photo est recopiée dans l'espace « fil » d'INRO, dans ton dossier. N'est proposé qu'avec un profil
 * INRO (lireProfilInro). Une erreur ici ne défait jamais la publication YOROI : elle est seulement notée.
 * 7 décembre 2026 : se partage aussi directement depuis la fin de séance (PartagerInro), sans publier dans YOROI.
 */
// 8 décembre 2026 (Houari : « je l'ai effacé dans YOROI et je le voyais toujours dans INRO ») : postYoroi relie la copie
// INRO à la publication YOROI. Le serveur efface la copie (et sa photo) quand la publication YOROI est effacée.
export async function partagerDansInro(p: { texte?: string; resume?: ResumePublication | null; photoUri?: string | null; postYoroi?: string | null }): Promise<number | null> {
  // 7 décembre 2026 (Houari) : passe par la fonction publier_seance_yoroi du serveur, qui range la carte
  // dans le fil INRO ET donne les points sport de la ligue INRO (20 points, une fois par jour).
  // Renvoie les points gagnés (0 si déjà comptés aujourd'hui), ou null si le partage a échoué.
  try {
    const c = await client();
    const uid = await idConnecte();
    if (!uid) return null;
    const texte = (p.texte ?? '').trim();
    const r = p.resume ?? null;
    const sport = r?.sport ? getSportName(r.sport) : '';
    const titre = (sport ? traduire('Séance de {0}', sport) : texte.split('\n')[0] || traduire('Séance du jour')).slice(0, 80);
    const morceaux: string[] = [];
    if (r?.minutes) morceaux.push(traduire('{0} min', r.minutes));
    if (r?.exercices) morceaux.push(traduire('{0} exercices', r.exercices));
    if (r?.tonnage_kg) morceaux.push(traduire('{0} kg soulevés', r.tonnage_kg.toLocaleString()));
    if (r?.distance_km) morceaux.push(traduire('{0} km', r.distance_km));
    let photo: string | null = null;
    if (p.photoUri) {
      const octets = depuisBase64(await FileSystem.readAsStringAsync(p.photoUri, { encoding: FileSystem.EncodingType.Base64 }));
      const chemin = `${uid}/${Date.now()}.jpg`;
      const envoi = await c.storage.from('fil').upload(chemin, octets, { contentType: 'image/jpeg', upsert: false });
      if (!envoi.error) photo = chemin;
      else logger.warn('[fil] photo vers INRO', envoi.error.message);
    }
    const base = {
      p_titre: titre,
      p_detail: morceaux.join(', ').slice(0, 140),
      p_legende: sport ? texte.slice(0, 200) : texte.split('\n').slice(1).join(' ').slice(0, 200),
      p_photo: photo,
    };
    let { data, error } = await c.rpc('publier_seance_yoroi', { ...base, ...(p.postYoroi ? { p_post_yoroi: p.postYoroi } : {}) });
    // 18 décembre 2026 : si le serveur n'a pas encore la version qui relie la copie INRO à la publication YOROI
    // (migration 20261208120000_effacer_copie_inro), on publie quand même, sans ce lien.
    if (error && p.postYoroi && /p_post_yoroi|PGRST202|could not find the function|publication_inconnue/i.test(`${error.code ?? ''} ${error.message ?? ''}`)) {
      ({ data, error } = await c.rpc('publier_seance_yoroi', base));
    }
    if (error) {
      if (photo) await c.storage.from('fil').remove([photo]).catch(() => {});
      logger.warn('[fil] partage vers INRO', error.message);
      return null;
    }
    return Number((data as { points?: number } | null)?.points ?? 0);
  } catch (e) {
    logger.warn('[fil] partage vers INRO', e);
    return null;
  }
}

export async function supprimerPublication(p: Pick<Publication, 'id' | 'photo_path'>): Promise<void> {
  const c = await client();
  if (p.photo_path) await c.storage.from(ESPACE_PHOTOS).remove([p.photo_path]).catch(() => {});
  await rpc<null>('delete_post', { p_id: p.id });
  changer();
}

/**
 * Aimer ou ne plus aimer. Renvoie vrai si c'est aimé après l'appui.
 * 8 décembre 2026 (passe premium) : l'événement dit QUEL j'aime a changé ; les fils ouverts corrigent seulement
 * cette carte au lieu de tout relire (plus de rechargement à chaque cœur, la position de lecture reste).
 */
export async function basculerJaime(id: string): Promise<boolean> {
  const r = !!(await rpc<boolean>('toggle_like', { p_post: id }));
  const ev: EvenementJaime = { genre: 'jaime', id, aime: r };
  DeviceEventEmitter.emit(FIL_CHANGED_EVENT, ev);
  return r;
}

export async function masquerPublication(id: string): Promise<void> {
  await rpc<null>('hide_post', { p_post: id });
  changer();
}

export async function lireCommentaires(id: string): Promise<Commentaire[]> {
  return (await rpc<Commentaire[]>('post_comments_list', { p_post: id })) ?? [];
}

export async function commenter(id: string, texte: string): Promise<void> {
  const corps = texte.trim().slice(0, LONGUEUR_COMMENTAIRE).trim();
  await verifierContenu({ type: 'commentaire', texte: corps });
  await rpc<string>('add_comment', { p_post: id, p_body: corps });
  changer();
}

export async function supprimerCommentaire(id: string): Promise<void> {
  await rpc<null>('delete_comment', { p_id: id });
  changer();
}

// ----------------------------------------------------------------------------------------------
// Suivre
// ----------------------------------------------------------------------------------------------

/** Trouver quelqu'un par son pseudo EXACT (pas d'annuaire, pas de recherche partielle) */
export async function trouverPseudo(pseudo: string): Promise<ProfilTrouve | null> {
  const r = await rpc<ProfilTrouve[]>('find_profile', { p_pseudo: pseudo.trim() });
  return r?.[0] ?? null;
}

export async function suivre(id: string): Promise<'pending' | 'accepted'> {
  const r = await rpc<'pending' | 'accepted'>('follow_user', { p_other: id });
  changer();
  return r;
}

export async function nePlusSuivre(id: string): Promise<void> {
  await rpc<null>('unfollow_user', { p_other: id });
  changer();
}

/** Accepter ou refuser une demande ; refuser un abonné déjà accepté le retire */
export async function repondreDemande(id: string, accepter: boolean): Promise<void> {
  await rpc<null>('respond_follow', { p_follower: id, p_accept: accepter });
  changer();
}

export async function lireSuivis(): Promise<Suivi[]> {
  return (await rpc<Suivi[]>('my_follows')) ?? [];
}

export async function compteDefinirPrive(prive: boolean): Promise<void> {
  await rpc<null>('set_private_account', { p_on: prive });
  changer();
}

/** 18 décembre 2026 : les exercices et les séries arrivent parfois en texte JSON (base locale) ou en objet : on accepte tout, sans planter. */
function enListe<T>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (typeof v === 'string') {
    try {
      const x = JSON.parse(v);
      return Array.isArray(x) ? (x as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/** Le résumé publiable d'une séance de l'app. Aucune donnée de santé : ni FC, ni calories, ni poids du corps. */
export function resumeDeSeance(s: {
  sport?: string | null;
  date?: string | null;
  duration_minutes?: number | null;
  distance?: number | null;
  rounds?: number | null;
  exercises?: { sets?: { weight?: number | null; reps?: number | null }[] | null }[] | string | null;
  technical_theme?: string | null;
}): ResumePublication {
  const exos = enListe<{ sets?: unknown }>(s.exercises);
  let series = 0;
  let tonnage = 0;
  for (const e of exos) {
    for (const set of enListe<{ weight?: number | null; reps?: number | null }>(e?.sets)) {
      series += 1;
      const w = Number(set.weight ?? 0);
      const r = Number(set.reps ?? 0);
      if (w > 0 && r > 0) tonnage += w * r;
    }
  }
  const r: ResumePublication = {};
  if (s.sport) r.sport = String(s.sport).split(',')[0].trim().slice(0, 40);
  if (s.technical_theme) r.titre = String(s.technical_theme).slice(0, 80);
  if (s.duration_minutes && s.duration_minutes > 0) r.minutes = Math.round(s.duration_minutes);
  if (exos.length) r.exercices = exos.length;
  if (series) r.series = series;
  if (tonnage) r.tonnage_kg = Math.round(tonnage);
  if (s.distance && s.distance > 0) r.distance_km = Math.round(s.distance * 100) / 100;
  if (s.rounds && s.rounds > 0) r.rounds = s.rounds;
  if (s.date) r.date = String(s.date).slice(0, 10);
  return r;
}

export { ErreurFil };
