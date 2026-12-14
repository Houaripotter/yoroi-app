/**
 * lib/messenger/api.ts : tous les appels de la messagerie au service en ligne
 *
 * Les règles (qui lit quoi, limites, blocages, effacement après 72 h) sont
 * tenues par la base elle-même : ici on ne fait que demander.
 * Jamais de contenu de message dans Sentry ni dans Analytics.
 */
import { APP_CONFIG } from '@/lib/appConfig';
import { Platform } from 'react-native';
import { oublierAppareil } from './push';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { sb } from './client';
import * as Chiffre from './chiffrement/messagerie';
// Mesure des gestes seulement (13 novembre 2026), jamais de contenu. Rien ne part sans accord.
import { track } from '@/lib/messenger/suivi';
import { tOutsideReact } from '@/utils/i18n';

/** Le robot de test (même identifiant que ROBOT_ID dans MessengerContext) */
const ID_ROBOT = '00000000-0000-4000-8000-00000000b075';
import type { ConvListe, Demande, InvitationGroupe, Message, Membre, Nouvelle, Profil, StatutId, TypeMessage } from './types';
import { aTraduire } from '@/lib/i18n/marqueur';

/* ------------------------------------------------------------------ compte */

/** Envoie un code à 6 chiffres par mail (connexion ou inscription, c'est le même geste) */
export async function envoyerCode(mail: string): Promise<void> {
  const { error } = await sb().auth.signInWithOtp({ email: mail.trim().toLowerCase(), options: { shouldCreateUser: true } });
  if (error) throw error;
}

/*
 * 14 novembre 2026 (Houari) : se connecter avec Apple ou Google, sans mail ni code.
 * Apple : la fenêtre d'Apple sur iPhone, puis Supabase vérifie le jeton (signInWithIdToken).
 * Google : la page de Google dans un navigateur intégré, puis retour dans l'app.
 * Le code par mail reste en secours.
 */
export async function appleDisponible(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try { return await AppleAuthentication.isAvailableAsync(); } catch { return false; }
}

/** Renvoie false si la personne a fermé la fenêtre d'Apple */
export async function connexionApple(): Promise<boolean> {
  const brut = Crypto.randomUUID();
  const hache = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, brut);
  let cred: AppleAuthentication.AppleAuthenticationCredential;
  try {
    cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hache,
    });
  } catch (e) {
    if ((e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return false;
    throw new Error('connexion_apple');
  }
  if (!cred.identityToken) throw new Error('connexion_apple');
  const { error } = await sb().auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: brut });
  if (error) throw new Error(`connexion_apple ${error.message}`);
  return true;
}

/** Renvoie false si la personne a fermé la page de Google */
export async function connexionGoogle(): Promise<boolean> {
  const retour = Linking.createURL('messenger-connexion');
  const { data, error } = await sb().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: retour, skipBrowserRedirect: true } });
  if (error || !data?.url) throw new Error(`connexion_google ${error?.message ?? ''}`);
  const r = await WebBrowser.openAuthSessionAsync(data.url, retour);
  if (r.type !== 'success') return false;
  const morceau = r.url.includes('#') ? r.url.split('#')[1] : (r.url.split('?')[1] ?? '');
  const p = new URLSearchParams(morceau);
  if (p.get('error')) throw new Error(`connexion_google ${p.get('error_description') ?? p.get('error')}`);
  const code = p.get('code');
  if (code) {
    const { error: e } = await sb().auth.exchangeCodeForSession(code);
    if (e) throw new Error(`connexion_google ${e.message}`);
    return true;
  }
  const at = p.get('access_token');
  const rt = p.get('refresh_token');
  if (!at || !rt) throw new Error('connexion_google');
  const { error: e2 } = await sb().auth.setSession({ access_token: at, refresh_token: rt });
  if (e2) throw new Error(`connexion_google ${e2.message}`);
  return true;
}

export async function verifierCode(mail: string, code: string): Promise<void> {
  const { error } = await sb().auth.verifyOtp({ email: mail.trim().toLowerCase(), token: code.trim(), type: 'email' });
  if (error) throw error;
  void track('msn_connexion');
}

/**
 * 8 décembre 2026 : un seul compte pour le Chat, Amis et la sauvegarde en ligne. Se déconnecter ici fait la même
 * déconnexion complète que le bouton des Réglages et de l'onglet Amis (lib/v2/social/deconnexion.ts) : notifications
 * oubliées par le serveur, temps réel coupé, session fermée, caches du compte vidés. Les données du suivi restent.
 */
export async function deconnexion(): Promise<void> {
  try {
    const { seDeconnecterDuCompte } = await import('@/lib/v2/social/deconnexion');
    const r = await seDeconnecterDuCompte();
    if (r.ok) return;
  } catch {
    // on finit par l'ancienne déconnexion, juste en dessous
  }
  await oublierAppareil();
  await Chiffre.fermer().catch(() => undefined);
  await sb().auth.signOut({ scope: 'local' });
}

export async function monId(): Promise<string | null> {
  const { data } = await sb().auth.getSession();
  return data.session?.user.id ?? null;
}

export async function supprimerMonCompte(): Promise<void> {
  const compte = await monId();
  const { error } = await sb().rpc('supprimer_mon_compte');
  if (error) throw error;
  // 17 novembre 2026 : les messages et les clés de ce téléphone partent avec le compte
  if (compte) await Chiffre.toutEffacer(compte).catch(() => undefined);
  await import('./medias').then((x) => x.effacerMediasOuverts()).catch(() => undefined);
  void track('msn_compte_supprime');
  await sb().auth.signOut();
}

export async function exporterMesDonnees(): Promise<unknown> {
  const { data, error } = await sb().rpc('exporter_mes_donnees');
  if (error) throw error;
  return data;
}

/* ------------------------------------------------------------------ profil */

/** 15 novembre 2026 (audit sécurité) : le code ami n'est plus lisible dans profiles, on liste les colonnes une par une */
/** 17 novembre 2026 : la durée choisie, appliquée aussi aux messages chiffrés rangés sur le téléphone */
let dureeLocale: Profil['duree_messages'];

const COLONNES_PROFIL = 'id, pseudo, message_perso, ecoute, image_perso, statut, qui_peut_ajouter, qui_peut_wizzer, qui_peut_voir, duree_messages, vu_le, scene';

/** Mon code ami, lu par une fonction du serveur (personne d'autre ne peut le lire) */
async function avecMonCode(p: Profil): Promise<Profil> {
  const { data } = await sb().rpc('mon_code_ami');
  return { ...p, code_ami: typeof data === 'string' ? data : '' };
}

export async function monProfil(): Promise<Profil | null> {
  const id = await monId();
  if (!id) return null;
  // 14 novembre 2026 : sans réseau, on lève l'erreur au lieu de répondre « pas de profil »,
  // sinon un compte existant tombait sur l'écran de création
  const { data, error } = await sb().from('profiles').select(COLONNES_PROFIL).eq('id', id).maybeSingle();
  if (error) throw error;
  if (data) dureeLocale = (data as unknown as Profil).duree_messages;
  return data ? avecMonCode(data as unknown as Profil) : null;
}

export async function creerProfil(pseudo: string, image: string): Promise<Profil> {
  const id = await monId();
  if (!id) throw new Error('non_connecte');
  const { data, error } = await sb()
    .from('profiles')
    .insert({ id, pseudo: pseudo.trim(), image_perso: image, cgu_acceptees_le: new Date().toISOString(), age_confirme: true })
    .select(COLONNES_PROFIL)
    .single();
  if (error) throw error;
  void track('msn_profil_cree');
  return avecMonCode(data as unknown as Profil);
}

export async function majProfil(champs: Partial<Pick<Profil, 'pseudo' | 'message_perso' | 'ecoute' | 'image_perso' | 'statut' | 'qui_peut_ajouter' | 'qui_peut_wizzer' | 'qui_peut_voir' | 'duree_messages' | 'scene'>>): Promise<void> {
  const id = await monId();
  if (!id) return;
  const { error } = await sb().from('profiles').update({ ...champs, vu_le: new Date().toISOString() }).eq('id', id);
  if (!error && champs.duree_messages) dureeLocale = champs.duree_messages;
  if (error) throw error;
}

/** 14 novembre 2026 : « J'écoute » rempli tout seul, sans toucher à l'heure de dernière visite */
export async function majEcoute(ecoute: string): Promise<void> {
  const id = await monId();
  if (!id) return;
  const { error } = await sb().from('profiles').update({ ecoute: ecoute.slice(0, 80) }).eq('id', id);
  if (error) throw error;
}

/** 14 novembre 2026 : l'heure où je quitte l'app, pour que mes contacts me voient « Absent » un moment */
/** « Me prévenir quand il se connecte ». 15 novembre 2026 : activé par défaut pour tous les contacts, on peut le couper */
export async function alerteConnexion(ami: string): Promise<boolean> {
  const id = await monId();
  if (!id) return false;
  const { data } = await sb().from('alertes_connexion').select('actif').eq('qui', id).eq('ami', ami).maybeSingle();
  return data ? (data as { actif: boolean }).actif !== false : true;
}

export async function changerAlerteConnexion(ami: string, actif: boolean): Promise<void> {
  const id = await monId();
  if (!id) throw new Error('non_connecte');
  const r = await sb().from('alertes_connexion').upsert({ qui: id, ami, actif }, { onConflict: 'qui,ami' });
  if (r.error) throw r.error;
}

/** J'ouvre YOROI : ceux qui l'ont demandé reçoivent une notification (le serveur respecte « hors ligne ») */
export async function annoncerConnexion(): Promise<void> {
  await sb().rpc('annoncer_connexion');
}

export async function noterVu(): Promise<void> {
  const id = await monId();
  if (!id) return;
  await sb().from('profiles').update({ vu_le: new Date().toISOString() }).eq('id', id);
}

export async function majStatut(s: StatutId): Promise<void> {
  await majProfil({ statut: s });
}

export async function profils(ids: string[]): Promise<Profil[]> {
  if (ids.length === 0) return [];
  const { data } = await sb().from('profiles').select(COLONNES_PROFIL).in('id', ids);
  // 8 décembre 2026 (sécurité) : dans un groupe, un membre qui n'est pas mon contact ne me montre
  // que son pseudo et son image (fonction profils_resumes du serveur). Ni statut, ni dernière visite,
  // ni message perso, ni musique.
  const complets = ((data as unknown as Profil[]) ?? []).slice();
  const vus = new Set(complets.map((p) => p.id));
  const manquants = ids.filter((x) => !vus.has(x));
  if (manquants.length) {
    const { data: resumes } = await sb().rpc('profils_resumes', { ids: manquants });
    for (const r of (resumes as { id: string; pseudo: string; image_perso: string; qui_peut_ajouter: Profil['qui_peut_ajouter'] }[] | null) ?? []) {
      complets.push({
        id: r.id, pseudo: r.pseudo, image_perso: r.image_perso, qui_peut_ajouter: r.qui_peut_ajouter,
        message_perso: '', ecoute: '', statut: 'hors_ligne', qui_peut_wizzer: 'personne', vu_le: '', scene: null,
      });
    }
  }
  // 16 novembre 2026 : le nom et le message du robot s'affichent dans la langue de chacun
  // et ceux de l'équipe YOROI aussi
  const equipe = await compteEquipe();
  const l = complets.map((p) => (p.id === ID_ROBOT
    ? { ...p, pseudo: tOutsideReact('Le BG des robots'), message_perso: tOutsideReact('Le plus beau des robots. Écris-moi, je réponds à tout !') }
    : equipe && p.id === equipe
      ? { ...p, pseudo: tOutsideReact('Équipe YOROI'), message_perso: tOutsideReact('Une question, une idée, un bug ? Écris-nous, on te répond.') }
      : p));
  // 16 novembre 2026 : ceux qui ont choisi d'apparaître hors ligne pour moi le restent partout
  const caches = await quiMeMasque();
  return caches.size ? l.map((p) => (caches.has(p.id) ? { ...p, statut: 'hors_ligne' as StatutId, vu_le: '' } : p)) : l;
}

/* ------------------------------------------------------------------ apparaître hors ligne pour certains (16 novembre 2026) */

let masqueCache: { ids: Set<string>; le: number } | null = null;

/** Les contacts qui ont choisi d'apparaître hors ligne pour moi (gardé une minute) */
export async function quiMeMasque(): Promise<Set<string>> {
  if (masqueCache && Date.now() - masqueCache.le < 60 * 1000) return masqueCache.ids;
  try {
    const { data, error } = await sb().rpc('masque_pour_moi');
    if (error) throw error;
    const ids = new Set(((data as unknown as string[]) ?? []).map(String));
    masqueCache = { ids, le: Date.now() };
    return ids;
  } catch {
    return masqueCache?.ids ?? new Set();
  }
}

/** Ceux pour qui j'apparais hors ligne */
export async function mesMasques(): Promise<string[]> {
  const { data } = await sb().from('presence_masquee').select('pour');
  return ((data as { pour: string }[] | null) ?? []).map((x) => x.pour);
}

export async function masquerPour(personne: string, masquer: boolean): Promise<void> {
  if (masquer) {
    const { error } = await sb().from('presence_masquee').insert({ pour: personne });
    if (error && error.code !== '23505') throw error;
  } else {
    const { error } = await sb().from('presence_masquee').delete().eq('pour', personne);
    if (error) throw error;
  }
}

/* ------------------------------------------------------------------ contacts */

export async function mesContacts(): Promise<{ contact: string; categorie: string }[]> {
  const { data } = await sb().from('contacts').select('contact, categorie');
  return (data as { contact: string; categorie: string }[]) ?? [];
}

/** Envoie une demande par code ami. Rend le pseudo de la personne (15 novembre 2026 : pour la fenêtre de confirmation) */
export async function demanderParCode(code: string, mot = ''): Promise<string | null> {
  const { data, error } = await sb().rpc('demander_par_code', { code, mot });
  if (error) throw error;
  void track('msn_demande_envoyee');
  if (typeof data !== 'string') return null;
  const { data: d } = await sb().from('demandes').select('pour').eq('id', data).maybeSingle();
  const pour = (d as { pour?: string } | null)?.pour;
  if (!pour) return null;
  const [p] = await profils([pour]);
  return p?.pseudo ?? null;
}

export async function mesDemandes(): Promise<Demande[]> {
  const { data } = await sb().from('demandes').select('*').eq('etat', 'en_attente').order('cree_le', { ascending: false });
  return (data as Demande[]) ?? [];
}

// 19 novembre 2026 : un double appui sur « Accepter » envoyait deux fois la demande.
// La deuxième revenait en erreur (« demande_inconnue ») puisque la première l'avait déjà acceptée.
const acceptationsEnCours = new Set<string>();

export async function accepterDemande(id: string): Promise<void> {
  if (acceptationsEnCours.has(id)) return;
  acceptationsEnCours.add(id);
  try {
    const { error } = await sb().rpc('accepter_demande', { demande: id });
    if (error) {
      if (error.message === 'demande_inconnue') return; // déjà acceptée : rien à faire
      throw error;
    }
    void track('msn_demande_acceptee');
  } finally {
    acceptationsEnCours.delete(id);
  }
}

export async function refuserDemande(id: string): Promise<void> {
  await sb().from('demandes').update({ etat: 'refusee' }).eq('id', id);
  void track('msn_demande_refusee');
}

export async function bloquer(personne: string): Promise<void> {
  const id = await monId();
  if (!id) return;
  await sb().from('blocages').upsert({ bloqueur: id, bloque: personne });
  await sb().from('contacts').delete().eq('contact', personne);
  void track('msn_bloque');
}

export async function debloquer(personne: string): Promise<void> {
  await sb().from('blocages').delete().eq('bloque', personne);
}

/* ------------------------------------------------------------------ conversations */

export async function ouvrirDirect(autre: string): Promise<string> {
  const { data, error } = await sb().rpc('ouvrir_direct', { autre });
  if (error) throw error;
  return data as string;
}

export async function creerGroupe(titre: string, genre: 'promo' | 'service' | 'autre'): Promise<string> {
  const { data, error } = await sb().rpc('creer_groupe', { titre: titre.trim(), genre });
  if (error) throw error;
  void track('msn_groupe_cree', { item: genre });
  return data as string;
}

export async function rejoindreGroupe(code: string): Promise<string> {
  const { data, error } = await sb().rpc('rejoindre_groupe', { code });
  if (error) throw error;
  void track('msn_groupe_rejoint');
  return data as string;
}

export async function quitterConversation(conv: string): Promise<void> {
  const id = await monId();
  if (!id) return;
  // 8 décembre 2026 (groupes, étape 4) : la conversation d'un groupe se quitte en quittant le groupe (groupe_quitter)
  const lien = (await conversationsDeGroupes()).find((l) => l.conversation_id === conv);
  if (lien) {
    const { error } = await sb().rpc('groupe_quitter', { p_groupe: lien.groupe_id });
    if (error) throw error;
    return;
  }
  await sb().from('membres').delete().eq('conversation_id', conv).eq('membre', id);
}

/**
 * 8 décembre 2026 (groupes, étape 4) : mes conversations liées à un groupe de YOROI ou d'INRO, avec l'app d'origine
 * (petit logo dans la liste). Vide tant que la migration 20261208170000_groupes_etape4.sql n'est pas passée.
 */
export async function conversationsDeGroupes(): Promise<{ conversation_id: string; groupe_id: string; app: 'yoroi' | 'inro' }[]> {
  try {
    const { data, error } = await sb().rpc('mes_conversations_groupes');
    if (error) return [];
    return ((data as { conversation_id: string; groupe_id: string; app: string }[] | null) ?? [])
      .filter((l) => l.app === 'yoroi' || l.app === 'inro') as { conversation_id: string; groupe_id: string; app: 'yoroi' | 'inro' }[];
  } catch {
    return [];
  }
}

/** 8 décembre 2026 (groupes, étape 4) : les non lus d'une seule conversation (badge du bouton Discussion d'un groupe) */
export async function nonLusConversation(conv: string): Promise<number> {
  const id = await monId();
  if (!id) return 0;
  const moi = (await mesLignesMembres(id)).find((m) => m.conversation_id === conv);
  if (!moi) return 0;
  const { count } = await sb()
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('conversation_id', conv)
    .neq('auteur', id)
    .gt('cree_le', moi.lu_jusqua ?? new Date(0).toISOString());
  let n = count ?? 0;
  try {
    if (await Chiffre.convChiffree(conv)) {
      await Chiffre.recevoir(conv, dureeLocale);
      n += (await Chiffre.resume(conv, moi.lu_jusqua ?? new Date(0).toISOString(), dureeLocale)).nonLus;
    }
  } catch { /* on garde ce que le serveur a donné */ }
  return n;
}

/* 8 décembre 2026 (sécurité) : les autres membres ne montrent plus jusqu'où ils ont lu ni leurs réglages */
const COLONNES_MEMBRE_AUTRES = 'conversation_id, membre, role, arrive_le';

/** Mes propres lignes de membres, en entier : par la fonction du serveur, sinon par l'ancienne lecture */
export async function mesLignesMembres(id: string): Promise<Membre[]> {
  const r = await sb().rpc('mes_lignes_membres');
  if (!r.error) return (r.data as Membre[] | null) ?? [];
  const { data } = await sb().from('membres').select('*').eq('membre', id);
  return (data as Membre[] | null) ?? [];
}

/** Toutes mes conversations, avec le dernier message et le nombre de non lus */
export async function mesConversations(): Promise<ConvListe[]> {
  const id = await monId();
  if (!id) return [];
  // 8 décembre 2026 (sécurité) : mes lignes de membres en entier (lu, sourdine, épinglée, archivée),
  // et pour les autres seulement conversation, membre et rôle. Jusqu'où ils ont lu passe par lectures().
  const mesLignes = await mesLignesMembres(id);
  const ids = mesLignes.map((m) => m.conversation_id);
  if (ids.length === 0) return [];
  const [{ data: convs }, { data: membres }] = await Promise.all([
    sb().from('conversations').select('*').in('id', ids),
    sb().from('membres').select(COLONNES_MEMBRE_AUTRES).in('conversation_id', ids),
  ]);
  const tousMembres = ((membres as unknown as Membre[]) ?? []).map((m) => (m.membre === id
    ? mesLignes.find((x) => x.conversation_id === m.conversation_id) ?? m
    : m));
  const autres = Array.from(new Set(tousMembres.filter((m) => m.membre !== id).map((m) => m.membre)));
  const [lesProfils, liensGroupes] = await Promise.all([profils(autres), conversationsDeGroupes()]);
  const res: ConvListe[] = [];
  for (const c of (convs as ConvListe[]) ?? []) {
    const ms = tousMembres.filter((m) => m.conversation_id === c.id);
    const moi = ms.find((m) => m.membre === id);
    const { data: der } = await sb().from('messages').select('*').eq('conversation_id', c.id).order('cree_le', { ascending: false }).limit(1);
    const { count } = await sb()
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('conversation_id', c.id)
      .neq('auteur', id)
      .gt('cree_le', moi?.lu_jusqua ?? new Date(0).toISOString());
    const autre = c.type === 'direct' ? lesProfils.find((p) => ms.some((m) => m.membre === p.id)) : undefined;
    let dernier = (der as Message[])?.[0];
    let nonLus = count ?? 0;
    // 17 novembre 2026 : les messages chiffrés ne sont lisibles que sur le téléphone
    // 18 novembre 2026 : une panne du chiffrement ne doit jamais vider la liste des conversations
    try {
      if (await Chiffre.convChiffree(c.id)) {
        await Chiffre.recevoir(c.id, dureeLocale);
        const r = await Chiffre.resume(c.id, moi?.lu_jusqua ?? new Date(0).toISOString(), dureeLocale);
        if (r.dernier && (!dernier || r.dernier.cree_le > dernier.cree_le)) dernier = r.dernier;
        nonLus += r.nonLus;
      }
    } catch { /* on garde ce que le serveur a donné */ }
    // 8 décembre 2026 (groupes, étape 4) : la conversation d'un groupe porte son app d'origine et son groupe
    const lien = liensGroupes.find((l) => l.conversation_id === c.id);
    res.push({ ...c, membres: ms, autre, dernier, nonLus, moi, groupeApp: lien?.app ?? null, groupeId: lien?.groupe_id ?? null });
  }
  // 18 novembre 2026 : les conversations épinglées d'abord
  return res.sort((a, b) => Number(!!b.moi?.epinglee) - Number(!!a.moi?.epinglee) || (b.dernier?.cree_le ?? '').localeCompare(a.dernier?.cree_le ?? ''));
}

/* 18 novembre 2026 (Houari) : sourdine, épingler en haut, archiver, comme WhatsApp et Telegram */
export const SOURDINE_TOUJOURS = '9999-12-31T00:00:00.000Z';
export function enSourdine(c?: { moi?: Membre }): boolean {
  const j = c?.moi?.sourdine_jusqua;
  return !!j && (j === 'infinity' || Date.parse(j) > Date.now());
}
export async function reglerConversation(conv: string, r: { sourdine_jusqua?: string | null; epinglee?: boolean; archivee?: boolean }): Promise<void> {
  const id = await monId();
  if (!id) return;
  const { error } = await sb().from('membres').update(r).eq('conversation_id', conv).eq('membre', id);
  if (error) throw error;
}

/* 17 novembre 2026 (Houari) : accusés de lecture, au choix, réciproques comme sur WhatsApp */
export async function monAccuseLecture(): Promise<boolean> {
  const { data, error } = await sb().rpc('mon_accuse_lecture');
  if (error) return true;
  return data !== false;
}

export async function reglerAccuseLecture(actif: boolean): Promise<void> {
  const { error } = await sb().rpc('regler_accuse_lecture', { actif });
  if (error) throw error;
}

/** Jusqu'où les autres ont lu : vide si l'un des deux a coupé les accusés */
export async function lectures(conv: string): Promise<{ membre: string; lu_jusqua: string }[]> {
  const { data, error } = await sb().rpc('lectures', { conv });
  if (error) return [];
  return (data as { membre: string; lu_jusqua: string }[]) ?? [];
}

export async function marquerLu(conv: string): Promise<void> {
  const id = await monId();
  if (!id) return;
  await sb().from('membres').update({ lu_jusqua: new Date().toISOString() }).eq('conversation_id', conv).eq('membre', id);
}

/* ------------------------------------------------------------------ messages */

export async function messages(conv: string, avant?: string): Promise<Message[]> {
  let q = sb().from('messages').select('*').eq('conversation_id', conv).order('cree_le', { ascending: false }).limit(60);
  if (avant) q = q.lt('cree_le', avant);
  const { data } = await q;
  // 16 novembre 2026 : le message d'accueil de l'équipe YOROI, dans la langue de chacun
  const clairs = ((data as Message[]) ?? []).reverse().map((x) => (x.corps === ACCUEIL_EQUIPE ? { ...x, corps: tOutsideReact(ACCUEIL_EQUIPE) } : x));
  // 17 novembre 2026 : les messages chiffrés, rangés sur ce téléphone, mêlés aux messages du système
  if (avant || !(await Chiffre.convChiffree(conv))) return clairs;
  // 18 novembre 2026 : si la base chiffrée ne s'ouvre pas, on montre au moins les autres messages
  const chiffres = (await Chiffre.lire(conv, dureeLocale).catch(() => [] as Message[])).filter((x) => (x.type as string) !== 'reaction');
  return [...clairs, ...chiffres].sort((a, b) => a.cree_le.localeCompare(b.cree_le));
}

/**
 * 17 novembre 2026 (Houari) : exporter une conversation en texte, comme sur WhatsApp.
 * Le fichier est fabriqué sur le téléphone et sort EN CLAIR : l'écran prévient avant.
 * Rend le chemin du fichier, à partager avec les apps du téléphone.
 */
export async function exporterConversation(conv: string, titre: string): Promise<string> {
  const FS = await import('expo-file-system/legacy');
  // Toute la conversation gardée sur le téléphone, pas seulement les derniers messages affichés
  const ms = (await Chiffre.convChiffree(conv))
    ? [...(await messages(conv)).filter((x) => !x.chiffre), ...(await Chiffre.lireLocal(conv, dureeLocale, 100000)).filter((x) => (x.type as string) !== 'reaction')]
        .sort((a, b) => a.cree_le.localeCompare(b.cree_le))
    : await messages(conv);
  const ids = Array.from(new Set(ms.map((x) => x.auteur).filter(Boolean) as string[]));
  const noms = new Map((await profils(ids)).map((p) => [p.id, p.pseudo]));
  const moi = await monId();
  const ligne = (x: Message) => {
    const d = new Date(x.cree_le);
    const quand = `${d.toLocaleDateString('fr-FR')} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    const qui = x.auteur ? (x.auteur === moi ? tOutsideReact('Moi') : noms.get(x.auteur) ?? '?') : 'YOROI';
    const quoi = x.type === 'texte' || x.type === 'systeme' ? x.corps
      : x.type === 'wizz' ? 'Wizz !'
      : x.type === 'photo' ? `[${tOutsideReact('Photo')}]`
      : x.type === 'vocal' ? `[${tOutsideReact('Message vocal')}]`
      : x.type === 'fichier' ? `[${tOutsideReact('Fichier')} : ${String(x.donnees.nom ?? '')}]`
      : x.corps ? `[${x.corps}]` : `[${x.type}]`;
    return `${quand} · ${qui} : ${quoi}`;
  };
  const texte = [`Yoroi Chat · ${titre}`, '', ...ms.filter((x) => !['reponse_dispo', 'jeu'].includes(x.type)).map(ligne)].join('\n');
  const nom = `INRO_Chat_${titre.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 40) || 'conversation'}.txt`;
  const chemin = `${FS.cacheDirectory ?? ''}${nom}`;
  await FS.writeAsStringAsync(chemin, texte, { encoding: FS.EncodingType.UTF8 });
  void track('msn_export_conversation');
  return chemin;
}

/** 17 novembre 2026 : les réactions, en clair pour les anciens messages, chiffrées pour les nouveaux */
export async function reactions(conv: string, ids: string[]): Promise<{ message_id: string; membre: string; emoji: string }[]> {
  const res: { message_id: string; membre: string; emoji: string }[] = [];
  if (ids.length) {
    const { data } = await sb().from('reactions').select('*').in('message_id', ids);
    res.push(...((data as typeof res) ?? []));
  }
  if (await Chiffre.convChiffree(conv)) {
    const dernieres = new Map<string, { message_id: string; membre: string; emoji: string }>();
    for (const x of await Chiffre.lireLocal(conv, dureeLocale)) {
      if ((x.type as string) !== 'reaction' || !x.auteur || typeof x.donnees.pour !== 'string') continue;
      dernieres.set(`${x.donnees.pour}|${x.auteur}`, { message_id: x.donnees.pour, membre: x.auteur, emoji: x.corps });
    }
    res.push(...[...dernieres.values()].filter((r) => r.emoji));
  }
  return res;
}

/* 18 novembre 2026 (Houari) : sondages. Un vote est une réaction « vote:N », une seule par personne */
export const VOTE = 'vote:';
export async function voter(message: string, choix: number): Promise<void> {
  const id = await monId();
  if (!id) return;
  if (await Chiffre.estChiffre(message)) { await reagir(message, `${VOTE}${choix}`); return; }
  await sb().from('reactions').delete().eq('message_id', message).eq('membre', id).like('emoji', `${VOTE}%`);
  const { error } = await sb().from('reactions').insert({ message_id: message, membre: id, emoji: `${VOTE}${choix}` });
  if (error) throw error;
}

/* 18 novembre 2026 (Houari) : aperçu d'un lien, préparé par celui qui l'envoie (comme WhatsApp).
   Seulement le titre et le site : pas d'image chargée chez l'autre, qui ne révèle donc rien au site. */
export async function apercuLien(texte: string): Promise<{ url: string; titre: string; site: string } | null> {
  const url = /https?:\/\/[^\s<>"']+/i.exec(texte)?.[0];
  if (!url) return null;
  try {
    const site = new URL(url).hostname.replace(/^www\./, '');
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3500);
    // Relecture : les 3,5 secondes couvrent aussi la lecture de la page, pas seulement la réponse
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'text/html' } });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('html')) { clearTimeout(t); return { url, titre: '', site }; }
    const html = (await r.text().finally(() => clearTimeout(t))).slice(0, 200000);
    const meta = (p: string) => new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']+)["']`, 'i').exec(html)?.[1]
      ?? new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${p}["']`, 'i').exec(html)?.[1];
    const brut = meta('og:title') ?? /<title[^>]*>([^<]{1,200})<\/title>/i.exec(html)?.[1] ?? '';
    const titre = brut.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim().slice(0, 140);
    return { url, titre, site };
  } catch {
    try { return { url, titre: '', site: new URL(url).hostname.replace(/^www\./, '') }; } catch { return null; }
  }
}

/* 18 novembre 2026 (Houari) : chercher dans toutes ses conversations (texte des messages) */
export async function chercherMessages(q: string): Promise<Message[]> {
  const t = q.trim();
  if (t.length < 2) return [];
  const res: Message[] = [];
  const motif = `%${t.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const { data } = await sb().from('messages').select('*').in('type', ['texte', 'fiche', 'alerte_materiel']).ilike('corps', motif).order('cree_le', { ascending: false }).limit(40);
  res.push(...((data as Message[]) ?? []));
  try { res.push(...(await Chiffre.chercher(t, dureeLocale))); } catch { /* le reste suffit */ }
  return res.sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 60);
}

/** Le message d'accueil envoyé par le serveur (fonction ecrire_a_equipe), à traduire ici */
const ACCUEIL_EQUIPE = aTraduire('Salut ! Ici l\'équipe YOROI. Pose ta question, propose une idée ou signale un bug : on te répond dès que possible. Jamais de nom ni de détail sur un patient ici.');

export async function envoyer(conv: string, type: TypeMessage, corps: string, donnees: Record<string, unknown> = {}, repondA?: string): Promise<Message> {
  const id = await monId();
  if (!id) throw new Error('non_connecte');
  // 17 novembre 2026 : chiffré de bout en bout dès que l'interrupteur est sur « oui »
  if (await Chiffre.convChiffree(conv)) {
    const r = await Chiffre.envoyer(conv, type, corps, donnees, repondA, dureeLocale);
    void track('msn_message_envoye', { item: String(type) });
    return r.message;
  }
  const { data, error } = await sb()
    .from('messages')
    .insert({ conversation_id: conv, auteur: id, type, corps, donnees, repond_a: repondA ?? null })
    .select('*')
    .single();
  if (error) throw error;
  void track('msn_message_envoye', { item: String(type) });
  return data as Message;
}

export async function epingler(message: string, oui: boolean): Promise<void> {
  if (await Chiffre.estChiffre(message)) { await Chiffre.epingler(message, oui); return; }
  const { error } = await sb().from('messages').update({ epingle: oui }).eq('id', message);
  if (error) throw error;
}

export async function supprimerMessage(message: string): Promise<void> {
  if (await Chiffre.estChiffre(message)) { await Chiffre.supprimer(message); return; }
  await sb().from('messages').delete().eq('id', message);
}

/** 18 novembre 2026 (Houari) : corriger un de ses messages texte, pendant 15 minutes */
export const DELAI_MODIF_MS = 15 * 60 * 1000;
export function modifiable(m: Message, moi: string): boolean {
  if (m.auteur !== moi || m.type !== 'texte' || m.enAttenteEnvoi) return false;
  // Seulement un vrai texte (avec ou sans police perso), pas un cadeau, un jeu ou un planning
  if (Object.keys(m.donnees ?? {}).some((k) => !['police', 'couleur', 'gras', 'mentions'].includes(k))) return false;
  return Date.now() - Date.parse(m.cree_le) < DELAI_MODIF_MS;
}
export async function modifierMessage(message: string, corps: string): Promise<void> {
  const t = corps.trim();
  if (!t) throw new Error('texte_invalide');
  if (await Chiffre.estChiffre(message)) { await Chiffre.modifier(message, t); return; }
  const { error } = await sb().rpc('modifier_message', { p_id: message, p_corps: t });
  if (error) throw error;
}

export async function reagir(message: string, emoji: string): Promise<void> {
  const id = await monId();
  if (!id) return;
  // 17 novembre 2026 : réaction à un message chiffré, envoyée chiffrée elle aussi
  if (await Chiffre.estChiffre(message)) {
    const conv = await Chiffre.conversationDe(message);
    if (conv) await Chiffre.envoyer(conv, 'reaction' as TypeMessage, emoji, { pour: message }, undefined, dureeLocale);
    return;
  }
  await sb().from('reactions').upsert({ message_id: message, membre: id, emoji });
  void track('msn_reaction');
}

/* ------------------------------------------------------------------ signalements */

export type Motif = 'patient' | 'harcelement' | 'choquant' | 'spam' | 'autre';

export async function signaler(cible: { message?: Message; personne?: string }, motif: Motif, details = ''): Promise<void> {
  const id = await monId();
  if (!id) return;
  // 17 novembre 2026 : message chiffré. Le serveur ne l'a pas : on envoie le message et les 5 précédents,
  // avec leurs signatures, pour que l'équipe puisse prouver qu'ils n'ont pas été inventés.
  const chiffre = cible.message?.id ? await Chiffre.estChiffre(cible.message.id) : false;
  const preuve = chiffre && cible.message ? await Chiffre.preuveSignalement(cible.message.id) : null;
  const { error } = await sb().from('signalements').insert({
    par: id,
    message_id: chiffre ? null : cible.message?.id ?? null,
    personne: cible.personne ?? cible.message?.auteur ?? null,
    motif,
    details: details.slice(0, 500),
    copie: preuve ? JSON.stringify({ lisible: preuve.lisible, preuve: preuve.preuve }) : cible.message?.corps ?? null,
  });
  if (error) throw error;
  void track('msn_signalement', { item: motif });
}

/** 18 novembre 2026 (Houari) : l'équipe YOROI et le robot, pour le bouton « Pour essayer » */
export type CompteOfficiel = { id: string; genre: 'equipe' | 'robot'; pseudo: string; image_perso: string | null; message_perso: string | null };
export async function comptesOfficiels(): Promise<CompteOfficiel[]> {
  const { data, error } = await sb().rpc('comptes_officiels');
  if (!error && Array.isArray(data)) {
    return (data as CompteOfficiel[]).map((c) => (c.genre === 'robot'
      ? { ...c, pseudo: tOutsideReact('Le BG des robots'), message_perso: tOutsideReact('Le plus beau des robots. Écris-moi, je réponds à tout !') }
      : { ...c, pseudo: tOutsideReact('Équipe YOROI'), message_perso: tOutsideReact('Une question, une idée, un bug ? Écris-nous, on te répond.') }));
  }
  // Fonction pas encore installée sur le serveur : on montre quand même les deux, avec une image par défaut
  const equipe = await compteEquipe();
  const l: CompteOfficiel[] = [{ id: ID_ROBOT, genre: 'robot', pseudo: tOutsideReact('Le BG des robots'), image_perso: null, message_perso: tOutsideReact('Le plus beau des robots. Écris-moi, je réponds à tout !') }];
  if (equipe) l.unshift({ id: equipe, genre: 'equipe', pseudo: tOutsideReact('Équipe YOROI'), image_perso: null, message_perso: tOutsideReact('Une question, une idée, un bug ? Écris-nous, on te répond.') });
  return l;
}

/** Ajoute l'équipe ou le robot en un appui. L'équipe ouvre aussitôt la conversation ; le robot accepte tout seul. */
export async function ajouterOfficiel(c: CompteOfficiel): Promise<string | null> {
  if (c.genre === 'equipe') return ecrireAEquipe();
  await demanderParCode('ROBOT1');
  return null;
}

/** Le texte de l'erreur renvoyée par la base, pour un message clair à l'écran */
export function raisonErreur(e: unknown): string {
  const brut = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e);
  if (brut.includes('photo_illisible')) return 'Cette photo n’a pas pu être lue. Si elle est dans iCloud, ouvre-la d’abord dans Photos, puis réessaie.';
  if (brut.includes('sqlcipher_absent') || brut.includes('base_illisible')) return 'Le chiffrement n’est pas disponible sur cet appareil. Mets à jour YOROI.';
  if (brut.includes('photo_trop_lourde')) return 'Cette photo est trop lourde. Recadre-la un peu plus serré, ou choisis-en une autre.';
  if (brut.includes('fichier_trop_gros')) return 'Ce fichier est trop gros : 10 Mo au plus.';
  if (brut.includes('mime')) return 'Ce type de fichier n’est pas accepté (photos, sons et PDF seulement).';
  const m = String((e as { message?: string })?.message ?? e);
  if (m.includes('connexion_apple') || m.includes('connexion_google')) {
    const qui = m.includes('connexion_apple') ? 'Apple' : 'Google';
    if (m.toLowerCase().includes('not enabled') || m.toLowerCase().includes('provider')) return `La connexion avec ${qui} n’est pas encore ouverte. Utilise ton adresse mail pour l’instant.`;
    return `La connexion avec ${qui} n’a pas marché. Réessaie, ou utilise ton adresse mail.`;
  }
  if (m.includes('appel_plein')) return 'L’appel est complet : 6 personnes au plus.';
  if (m.includes('appel_fini')) return 'Cet appel est terminé.';
  if (m.includes('trop_d_appels')) return 'Trop d’appels lancés en une minute. Attends un peu.';
  if (m.includes('trop_tard')) return 'Trop tard : un message se corrige seulement pendant 15 minutes.';
  if (m.includes('pas_modifiable')) return 'Ce message ne peut pas être corrigé.';
  if (m.includes('trop_de_messages')) return 'Doucement : trop de messages en une minute.';
  if (m.includes('trop_de_wizz')) return 'Trois wizz par minute au maximum.';
  if (m.includes('wizz_refuse')) return "Wizz refusé : cette personne est au déchoc ou n'accepte pas les wizz.";
  if (m.includes('bloque')) return 'Impossible : l’un de vous a bloqué l’autre.';
  if (m.includes('equipe_absente')) return `L’équipe YOROI n’est pas encore joignable ici. Écris-nous à ${APP_CONFIG.supportEmail}.`;
  if (m.includes('pseudo_reserve')) return 'Ce pseudo est réservé à l’équipe YOROI. Choisis-en un autre.';
  if (m.includes('deja_membre')) return 'Cette personne est déjà dans le groupe.';
  if (m.includes('invitation_inconnue')) return 'Cette invitation n’existe plus.';
  if (m.includes('code_inconnu')) return 'Ce code ne correspond à personne.';
  if (m.includes('refuse')) return "Cette personne n'accepte pas de nouvelles demandes.";
  if (m.includes('pas_contact')) return "Ajoute d'abord cette personne à tes contacts.";
  if (m.includes('nommer_admin')) return 'Tu es le seul admin de ce groupe : nomme d’abord un autre admin depuis la page du groupe.';
  if (m.includes('groupe_lie')) return 'Ce groupe s’ouvre depuis sa page de groupe, avec son code de groupe.';
  if (m.toLowerCase().includes('token') || m.toLowerCase().includes('otp')) return 'Code incorrect ou expiré.';
  if (m.toLowerCase().includes('network')) return 'Pas de réseau. Réessaie dans un instant.';
  return 'Ça n’a pas marché. Réessaie dans un instant.';
}

/* ------------------------------------------------------------------ écrans v9 */

/** Aperçu d'un groupe avant de le rejoindre : nom, nombre de membres, créateur */
export async function apercuGroupe(code: string): Promise<{ titre: string; membres: number; createur: string | null } | null> {
  const { data, error } = await sb().rpc('apercu_groupe', { code });
  if (error) throw error;
  const l = (data as { titre: string; membres: number; createur: string | null }[]) ?? [];
  return l[0] ?? null;
}

/** Quoi de neuf : les 7 derniers jours */
export async function nouvelles(): Promise<Nouvelle[]> {
  const { data } = await sb().from('nouvelles').select('*').order('cree_le', { ascending: false }).limit(60);
  return (data as Nouvelle[]) ?? [];
}

/** Mes contacts bloqués, avec leur profil */
export async function mesBlocages(): Promise<Profil[]> {
  const { data } = await sb().from('blocages').select('bloque');
  const ids = ((data as { bloque: string }[]) ?? []).map((x) => x.bloque);
  return profils(ids);
}

/** 15 novembre 2026 : « Partager le fond actuel », ton contact voit le même fond (vide : on arrête de partager) */
export async function partagerFond(conv: string, fond: string | null): Promise<void> {
  const { error } = await sb().rpc('partager_fond', { conv, nouveau: fond ?? '' });
  if (error) throw error;
}

/* ------------------------------------------------------------------ invitations dans un groupe (16 novembre 2026) */

export async function inviterAuGroupe(conv: string, personne: string): Promise<void> {
  const { error } = await sb().rpc('inviter_au_groupe', { conv, personne });
  if (error) throw error;
  void track('msn_invitation_groupe');
}

export async function mesInvitationsGroupe(): Promise<InvitationGroupe[]> {
  const { data, error } = await sb().rpc('mes_invitations_groupe');
  if (error) return [];
  return (data as InvitationGroupe[]) ?? [];
}

/** Rend l'identifiant de la conversation si on rejoint, null si on refuse */
export async function repondreInvitationGroupe(invitation: string, accepter: boolean): Promise<string | null> {
  const { data, error } = await sb().rpc('repondre_invitation_groupe', { invitation, accepter });
  if (error) throw error;
  return typeof data === 'string' ? data : null;
}

/* ------------------------------------------------------------------ écrire à l'équipe YOROI (16 novembre 2026) */

let equipeCache: { id: string | null; le: number } | null = null;

/** L'identifiant du compte de l'équipe YOROI, ou null s'il n'est pas encore désigné (gardé 10 minutes) */
export async function compteEquipe(): Promise<string | null> {
  if (equipeCache && Date.now() - equipeCache.le < 10 * 60 * 1000) return equipeCache.id;
  try {
    const { data } = await sb().from('reglages_messenger').select('valeur').eq('cle', 'compte_equipe').maybeSingle();
    const v = (data as { valeur?: string } | null)?.valeur;
    equipeCache = { id: typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null, le: Date.now() };
  } catch {
    equipeCache = { id: equipeCache?.id ?? null, le: Date.now() };
  }
  return equipeCache.id;
}

/** Ouvre (ou crée) la conversation avec l'équipe YOROI et rend son identifiant */
export async function ecrireAEquipe(): Promise<string> {
  const { data, error } = await sb().rpc('ecrire_a_equipe');
  if (error) throw error;
  void track('msn_ecrire_equipe');
  return data as string;
}

/** 16 novembre 2026 : qui se cache derrière un code ami (pseudo et image), avant d'envoyer la demande */
export async function apercuCodeAmi(code: string): Promise<{ pseudo: string; image_perso: string } | null> {
  const { data, error } = await sb().rpc('apercu_code_ami', { code });
  if (error) throw error;
  const l = data as { pseudo: string; image_perso: string }[] | null;
  return l && l[0] ? l[0] : null;
}

