/**
 * lib/messenger/chiffrement/messagerie.ts : le chiffrement de bout en bout, branché sur Yoroi Chat
 *
 * 17 novembre 2026 (Houari) : phase 1, pour la prochaine mise à jour.
 * 1. Tout dépend de l'interrupteur « chiffrement » sur le serveur (reglages_messenger).
 *    Tant qu'il est sur « non », rien ne change : la messagerie marche comme aujourd'hui.
 * 2. Une seule opération à la fois (file d'attente) : deux réceptions en même temps
 *    ne peuvent pas abîmer l'état des clés.
 * 3. Le robot de test ne sait pas déchiffrer : sa conversation reste comme avant.
 * 4. Pas de chiffrement sur la version web : la base chiffrée et le coffre n'y existent pas.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sb } from '../client';
import type { Message, TypeMessage } from '../types';
import * as K from './noyau';
import { coffreTelephone, hasardTelephone } from './coffreTelephone';
import { effacerBase, ouvrirBase } from './base';
import { serveurSupabase } from './serveurSupabase';
import { creerService, type Depot, type MessageLocal, type Service } from './service';
import { fermerSauvegarde, ouvrirSauvegarde } from './sauvegarde';

const ID_ROBOT = '00000000-0000-4000-8000-00000000b075';
/** 17 novembre 2026 (Houari) : garder ses messages chiffrés sur le téléphone sans limite, comme WhatsApp */
let garderToujours = false;
const cleGarder = (compte: string) => `inro_chat_garder_toujours_${compte}`;
export async function lireGarderToujours(): Promise<boolean> {
  const c = await compteActuel();
  garderToujours = !!c && (await AsyncStorage.getItem(cleGarder(c)).catch(() => null)) === '1';
  return garderToujours;
}
export async function reglerGarderToujours(oui: boolean): Promise<void> {
  const c = await compteActuel();
  if (!c) return;
  garderToujours = oui;
  if (oui) await AsyncStorage.setItem(cleGarder(c), '1'); else await AsyncStorage.removeItem(cleGarder(c));
}
// 22 novembre 2026 (Houari) : « toujours » par défaut, les messages restent jusqu'à ce qu'on les efface
const DUREES: Record<string, number> = { '24h': 24, '72h': 72, '7j': 168, toujours: 24 * 365 * 100 };
/** Types qui ne préviennent personne (ni son, ni notification) */
const SANS_NOTIF = new Set(['systeme', 'reponse_dispo', 'controle', 'reaction']);

let actifCache: boolean | null = null;
/** 18 novembre 2026 : l'app de cet appareil ne contient pas la base chiffrée (pour le dire à l'écran) */
let appareilIncapable = false;
export const chiffrementImpossibleIci = () => appareilIncapable;
/** Mode essai : seulement entre les comptes listés (Houari et le compte de l'équipe) */
let testeurs: Set<string> | null = null;
type Ouvert = { compte: string; service: Service; depot: Depot; fermer: () => Promise<void> };
let ouvert: Ouvert | null = null;
let ouverture: Promise<Ouvert> | null = null;
let file: Promise<unknown> = Promise.resolve();

/** Prévenus à chaque nouveau message ouvert, quel que soit l'écran qui l'a relevé (toasts, sons, wizz) */
const abonnes = new Set<(ms: Message[]) => void>();
export function surNouveaux(f: (ms: Message[]) => void): () => void {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}
function prevenir(ms: Message[]): Message[] {
  const visibles = ms.filter((x) => (x.type as string) !== 'reaction');
  if (visibles.length) abonnes.forEach((f) => { try { f(visibles); } catch { /* un abonné ne bloque pas les autres */ } });
  return ms;
}

/** Conversations à deux où le serveur a ajouté ou remplacé quelqu'un : bloquées, et l'écran le dit */
const fantomes = new Set<string>();
export const alerteFantome = (conv: string) => fantomes.has(conv);

/** Une opération à la fois */
function enFile<T>(f: () => Promise<T>): Promise<T> {
  const r = file.then(f, f);
  file = r.catch(() => undefined);
  return r;
}

/** Le chiffrement est il en service ? (lu sur le serveur une fois par lancement) */
let decisionEnCours: Promise<boolean> | null = null;

export async function chiffrementActif(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (actifCache !== null) return actifCache;
  // 18 novembre 2026 : une seule décision à la fois. Avant, au démarrage, plusieurs écrans demandaient
  // en même temps et certains recevaient « oui » avant la fin de la vérification de l'appareil.
  if (!decisionEnCours) decisionEnCours = decider().finally(() => { decisionEnCours = null; });
  return decisionEnCours;
}

async function decider(): Promise<boolean> {
  const moiAvant = await compteActuel();
  // Relecture du 17 novembre 2026 : une fois le chiffrement vu sur ce téléphone pour ce compte,
  // on ne repasse JAMAIS en clair (serveur injoignable, erreur, ou serveur qui tricherait).
  const dejaVu = moiAvant ? (await AsyncStorage.getItem(`inro_chat_e2e_${moiAvant}`).catch(() => null)) === '1' : false;
  let actif = false;
  let reponse = true;
  try {
    const { data, error } = await sb().from('reglages_messenger').select('cle, valeur').in('cle', ['chiffrement', 'chiffrement_testeurs']);
    if (error) throw error;
    const l = (data as { cle: string; valeur: string }[] | null) ?? [];
    const mode = l.find((x) => x.cle === 'chiffrement')?.valeur;
    if (mode === 'oui') { actif = true; testeurs = null; }
    else if (mode === 'test') {
      testeurs = new Set((l.find((x) => x.cle === 'chiffrement_testeurs')?.valeur ?? '').split(',').map((x) => x.trim()).filter(Boolean));
      actif = !!moiAvant && testeurs.has(moiAvant);
    }
  } catch { reponse = false; }
  actif = actif || dejaVu;
  if (actif) {
    // 18 novembre 2026 : un appareil dont l'app ne contient pas la base chiffrée (build sans SQLCipher)
    // ne peut pas chiffrer. Plutôt que de bloquer toute la messagerie, il reste comme avant, en clair.
    try { await enFile(async () => { await pret(); }); }
    catch (e) {
      if ((e as Error).message === 'sqlcipher_absent' || (e as Error).message === 'base_illisible') {
        appareilIncapable = true;
        actifCache = false;
        return false;
      }
    }
    if (moiAvant) await AsyncStorage.setItem(`inro_chat_e2e_${moiAvant}`, '1').catch(() => undefined);
  }
  // Pas de réponse du serveur : on ne garde pas la décision en mémoire, on redemandera
  if (reponse || actif) actifCache = actif;
  return actif;
}

/** Le réglage du serveur tel quel, lisible aussi sur le web (pour y fermer la messagerie le jour du passage) */
export async function modeServeur(): Promise<'oui' | 'test' | 'non'> {
  try {
    const { data } = await sb().from('reglages_messenger').select('valeur').eq('cle', 'chiffrement').maybeSingle();
    const v = (data as { valeur?: string } | null)?.valeur;
    return v === 'oui' || v === 'test' ? v : 'non';
  } catch { return 'non'; }
}

/** Sur le web : faut il fermer la messagerie ? (chiffrement en service pour tous, ou essai dont je fais partie) */
export async function webDoitFermer(): Promise<boolean> {
  try {
    const { data, error } = await sb().from('reglages_messenger').select('cle, valeur').in('cle', ['chiffrement', 'chiffrement_testeurs']);
    if (error) return false;
    const l = (data as { cle: string; valeur: string }[] | null) ?? [];
    const mode = l.find((x) => x.cle === 'chiffrement')?.valeur;
    if (mode === 'oui') return true;
    if (mode !== 'test') return false;
    const moi = await compteActuel();
    return !!moi && (l.find((x) => x.cle === 'chiffrement_testeurs')?.valeur ?? '').split(',').map((x) => x.trim()).includes(moi);
  } catch { return false; }
}

/** Réponse immédiate, sans attendre le serveur (pour choisir les écouteurs en direct) */
export const chiffrementActifConnu = () => actifCache === true;

async function compteActuel(): Promise<string | null> {
  const { data } = await sb().auth.getSession();
  return data.session?.user.id ?? null;
}

/** Ouvre le coffre et la base du compte connecté, et publie les clés si besoin */
async function pret(): Promise<Ouvert | null> {
  const compte = await compteActuel();
  if (!compte) return null;
  if (ouvert?.compte === compte) return ouvert;
  if (ouverture) return ouverture;
  ouverture = (async () => {
    if (ouvert) { await ouvert.fermer().catch(() => undefined); ouvert = null; }
    const coffre = coffreTelephone(compte);
    let b = await ouvrirBase(compte, coffre);
    // Relecture du 17 novembre 2026 : base neuve mais identité déjà dans le coffre = app réinstallée
    // (sur iPhone, le trousseau survit à la désinstallation). On repart de zéro avec une nouvelle identité :
    // les contacts verront « la clé a changé » et renverront leurs clés à ce nouveau téléphone.
    if (b.neuve && (await coffre.aIdentite())) {
      await b.fermer().catch(() => undefined);
      await effacerBase(compte);
      await coffre.toutEffacer();
      b = await ouvrirBase(compte, coffre);
    }
    const { depot, fermer } = b;
    const service = creerService({ compte, serveur: serveurSupabase(compte), depot, coffre, hasard: hasardTelephone });
    await service.preparer();
    await lireGarderToujours();
    const o: Ouvert = { compte, service, depot, fermer };
    ouvert = o;
    return o;
  })().finally(() => { ouverture = null; });
  return ouverture;
}

export async function demarrer(): Promise<void> {
  if (!(await chiffrementActif())) return;
  await enFile(async () => { await pret(); }).catch(() => undefined);
}

/** Le robot ne déchiffre pas : sa conversation reste en clair */
const avecRobot = new Map<string, boolean>();
export async function convChiffree(conv: string): Promise<boolean> {
  if (!(await chiffrementActif())) return false;
  // Une conversation déjà chiffrée le reste, même si un robot ou un compte hors essai y entre ensuite
  const memo = `inro_chat_conv_e2e_${conv}`;
  if ((await AsyncStorage.getItem(memo).catch(() => null)) === '1') return true;
  if (!avecRobot.has(conv)) {
    const { data, error } = await sb().from('membres').select('membre').eq('conversation_id', conv);
    if (error) return true; // hors ligne : on ne repasse jamais en clair par défaut
    const membres = ((data as { membre: string }[] | null) ?? []).map((m) => m.membre);
    // En mode essai, seulement si tout le monde dans la conversation est testeur
    const horsEssai = testeurs ? membres.some((m) => !testeurs!.has(m)) : false;
    avecRobot.set(conv, membres.includes(ID_ROBOT) || horsEssai);
  }
  const oui = !avecRobot.get(conv);
  if (oui) await AsyncStorage.setItem(memo, '1').catch(() => undefined);
  return oui;
}

function versMessage(m: MessageLocal, duree: string | undefined): Message {
  const c = m.contenu as { type?: TypeMessage; corps?: string; donnees?: Record<string, unknown>; repond_a?: string | null };
  const heures = garderToujours ? 24 * 365 * 100 : DUREES[duree ?? 'toujours'] ?? DUREES.toujours;
  return {
    id: m.id,
    conversation_id: m.conversation,
    auteur: m.auteur || null,
    type: (c.type ?? 'texte') as TypeMessage,
    corps: m.modif ? m.modif.corps : typeof c.corps === 'string' ? c.corps : '',
    donnees: c.donnees && typeof c.donnees === 'object' ? c.donnees : {},
    repond_a: c.repond_a ?? null,
    epingle: !!m.epingle,
    risque_patient: false,
    cree_le: m.creeLe,
    expire_le: new Date(Date.parse(m.creeLe) + heures * 3600 * 1000).toISOString(),
    chiffre: true,
    enAttenteEnvoi: m.etat === 'a_envoyer',
    modifie_le: m.modif?.le ?? null,
  };
}

/**
 * 8 décembre 2026 (sécurité) : est-ce que cette personne est admin de la conversation ?
 * Le rôle se lit sur le serveur, dans la table membres (un membre ne peut pas changer son rôle),
 * jamais dans le message reçu. En cas de doute (hors ligne, erreur), la réponse est non.
 */
async function estAdmin(conv: string, qui: string): Promise<boolean> {
  if (!conv || !qui) return false;
  try {
    const { data, error } = await sb().from('membres').select('role').eq('conversation_id', conv).eq('membre', qui).maybeSingle();
    if (error || !data) return false;
    return (data as { role?: string }).role === 'admin';
  } catch { return false; }
}

/** Le pseudo d'un membre : profil complet si je peux le voir, sinon pseudo seul (membre d'un groupe) */
async function pseudoDe(qui: string): Promise<string> {
  const { data } = await sb().from('profiles').select('pseudo').eq('id', qui).maybeSingle();
  const pseudo = (data as { pseudo?: string } | null)?.pseudo;
  if (pseudo) return pseudo;
  const { data: r } = await sb().rpc('profils_resumes', { ids: [qui] });
  return ((r as { pseudo?: string }[] | null) ?? [])[0]?.pseudo ?? '?';
}

/** Applique les messages de contrôle reçus (suppression pour tout le monde). Exportée pour les tests. */
export async function appliquerControles(depot: Depot, recus: MessageLocal[]): Promise<MessageLocal[]> {
  const visibles: MessageLocal[] = [];
  for (const m of recus) {
    const c = m.contenu as { type?: string; action?: string; cible?: string; corps?: unknown };
    if (c.type !== 'controle') { visibles.push(m); continue; }
    if (c.action === 'supprimer' && c.cible) {
      const cible = await depot.message(c.cible);
      // L'auteur d'un message peut le supprimer chez les autres.
      // 8 décembre 2026 : un admin de la conversation aussi (rôle vérifié sur le serveur, pas dans le message).
      // Dans les deux cas, l'ordre doit venir de la même conversation que le message visé.
      if (cible && cible.conversation === m.conversation
        && (cible.auteur === m.auteur || await estAdmin(m.conversation, m.auteur))) await depot.supprimer(c.cible);
    }
    // 18 novembre 2026 : correction d'un message texte, par son auteur seulement, dans les 15 minutes
    if (c.action === 'modifier' && c.cible && typeof c.corps === 'string' && c.corps.trim() && c.corps.length <= 2000) {
      const cible = await depot.message(c.cible);
      const t = (cible?.contenu as { type?: string } | undefined)?.type ?? 'texte';
      const age = cible ? Date.parse(m.creeLe) - Date.parse(cible.creeLe) : Infinity;
      if (cible && cible.auteur === m.auteur && t === 'texte' && age <= 16 * 60 * 1000) await depot.modifier?.(c.cible, c.corps, m.creeLe);
    }
    await depot.supprimer(m.id);
  }
  return visibles;
}

/** Récupère et range les nouveaux messages d'une conversation. Rend ceux qui viennent d'arriver. */
export async function recevoir(conv: string, duree?: string): Promise<Message[]> {
  return enFile(async () => {
    const o = await pret();
    if (!o) return [];
    try {
      await o.service.renvoyer();
      const r = await o.service.recevoir(conv);
      fantomes.delete(conv);
      return prevenir((await appliquerControles(o.depot, r.recus)).map((m) => versMessage(m, duree)));
    } catch (e) {
      if ((e as Error).message === 'membre_fantome') fantomes.add(conv);
      return [];
    }
  });
}

/** Les clés reçues : on les range, et les messages qui les attendaient s'ouvrent */
export async function recevoirCles(duree?: string): Promise<Message[]> {
  return enFile(async () => {
    const o = await pret();
    if (!o) return [];
    try {
      await o.service.recevoirEnveloppes();
      return prevenir((await appliquerControles(o.depot, await o.service.reprendreAttente())).map((m) => versMessage(m, duree)));
    } catch { return []; }
  });
}

/** Les messages rangés sur ce téléphone, du plus ancien au plus récent (après avoir relevé les nouveaux) */
export async function lire(conv: string, duree?: string): Promise<Message[]> {
  await recevoir(conv, duree);
  return lireLocal(conv, duree);
}

/** Pareil, sans demander au serveur */
export async function lireLocal(conv: string, duree?: string, limite = 300): Promise<Message[]> {
  return enFile(async () => {
    const o = await pret();
    if (!o) return [];
    const heures = DUREES[duree ?? 'toujours'] ?? DUREES.toujours;
    if (!garderToujours && duree !== 'toujours' && duree) await o.depot.purger(new Date(Date.now() - heures * 3600 * 1000).toISOString());
    return (await o.depot.messages(conv, limite)).filter((m) => m.contenu.type !== 'controle').map((m) => versMessage(m, duree));
  });
}

export async function envoyer(conv: string, type: TypeMessage, corps: string, donnees: Record<string, unknown>, repondA: string | undefined, duree?: string): Promise<{ message: Message; alertes: string[] }> {
  return enFile(async () => {
    const o = await pret();
    if (!o) throw new Error('non_connecte');
    // Un diaporama ne prévient qu'une fois, sur sa première photo (comme avant)
    const album = (donnees.album as { n?: number } | undefined)?.n ?? 0;
    const aNotifier = !SANS_NOTIF.has(type) && !(type === 'photo' && album > 0);
    const r = await o.service.envoyer(conv, { type, corps, donnees, repond_a: repondA ?? null }, aNotifier);
    // Écrit par ce téléphone, pas par le serveur : un membre ajouté en douce se voit
    for (const qui of r.nouveaux) {
      const pseudo = await pseudoDe(qui);
      await o.depot.enregistrerEnvoi(conv, (await o.depot.chaineEnvoi(conv))!, {
        id: `local-${r.message.id}-${qui}`, conversation: conv, auteur: '', appareil: '', versionCle: 0, compteur: 0,
        creeLe: new Date(Date.parse(r.message.creeLe) - 1).toISOString(),
        contenu: { type: 'systeme', corps: `Tes messages sont maintenant aussi chiffrés pour ${pseudo}.` }, signatureInterieure: '', etat: 'recu',
      });
    }
    return { message: versMessage(r.message, duree), alertes: r.alertes };
  });
}

/** Supprimer un message : chez moi tout de suite, chez les autres si c'est le mien ou si je suis admin (8 décembre 2026) */
export async function supprimer(id: string): Promise<void> {
  await enFile(async () => {
    const o = await pret();
    if (!o) return;
    const m = await o.depot.message(id);
    if (!m) return;
    // Un message local (« Tes messages sont maintenant aussi chiffrés... ») n'a pas d'auteur : seulement chez moi
    const pourTous = m.auteur === o.compte || (!!m.auteur && !id.startsWith('local-') && await estAdmin(m.conversation, o.compte));
    if (pourTous) {
      await o.service.envoyer(m.conversation, { type: 'controle', action: 'supprimer', cible: id }, false).catch(() => undefined);
      await sb().from('messages_fermes').delete().eq('id', id);
    }
    await o.depot.supprimer(id);
  });
}

/** 18 novembre 2026 : chercher un texte dans tous les messages rangés sur ce téléphone */
export async function chercher(q: string, duree?: string): Promise<Message[]> {
  if (!(await chiffrementActif())) return [];
  const t = q.toLowerCase();
  return enFile(async () => {
    const o = await pret();
    if (!o) return [];
    return (await o.depot.tout())
      .filter((m) => ['texte', 'fiche', 'alerte_materiel'].includes(String(m.contenu.type ?? 'texte')))
      .map((m) => versMessage(m, duree))
      .filter((m) => m.corps.toLowerCase().includes(t))
      .slice(-60);
  });
}

/** 18 novembre 2026 : corriger un de mes messages texte (15 minutes), chez moi et chez les autres */
export async function modifier(id: string, corps: string): Promise<void> {
  await enFile(async () => {
    const o = await pret();
    if (!o) return;
    const m = await o.depot.message(id);
    if (!m || m.auteur !== o.compte) throw new Error('interdit');
    if (((m.contenu as { type?: string }).type ?? 'texte') !== 'texte') throw new Error('pas_modifiable');
    if (Date.now() - Date.parse(m.creeLe) > 15 * 60 * 1000) throw new Error('trop_tard');
    await o.service.envoyer(m.conversation, { type: 'controle', action: 'modifier', cible: id, corps }, false);
    await o.depot.modifier?.(id, corps, new Date().toISOString());
  });
}

/** Épingler : gardé sur ce téléphone, quelle que soit la durée choisie */
export async function epingler(id: string, oui: boolean): Promise<void> {
  await enFile(async () => { const o = await pret(); if (o) await o.depot.epingler(id, oui); });
}

export async function estChiffre(id: string): Promise<boolean> {
  if (!(await chiffrementActif())) return false;
  return enFile(async () => { const o = await pret(); return !!(o && (await o.depot.message(id))); });
}

/** La conversation d'un message rangé sur ce téléphone */
export async function conversationDe(id: string): Promise<string | null> {
  return enFile(async () => { const o = await pret(); return (o && (await o.depot.message(id))?.conversation) ?? null; });
}

/** Pour la liste des conversations : le dernier message et le nombre de non lus, lus sur ce téléphone */
export async function resume(conv: string, luJusqua: string, duree?: string): Promise<{ dernier?: Message; nonLus: number }> {
  return enFile(async () => {
    const o = await pret();
    if (!o) return { nonLus: 0 };
    const d = await o.depot.dernier(conv);
    return { dernier: d ? versMessage(d, duree) : undefined, nonLus: await o.depot.nonLus(conv, luJusqua, o.compte) };
  });
}

/** Les fiches reçues (accueil de YOROI) */
export async function fichesRecues(limite = 30): Promise<Message[]> {
  if (!(await chiffrementActif())) return [];
  return enFile(async () => {
    const o = await pret();
    if (!o) return [];
    return (await o.depot.parType('fiche', limite)).filter((m) => m.auteur !== o.compte).map((m) => versMessage(m, '7j'));
  });
}

/* ------------------------------------------------------------------ sauvegarde */

type ContenuSauvegarde = { compte: string; cree_le: string; messages: MessageLocal[] };
const cleDerniere = (compte: string) => `inro_chat_derniere_sauvegarde_${compte}`;

/**
 * 17 novembre 2026 (Houari) : sauvegarde chiffrée par mot de passe, à ranger où l'on veut.
 * Rend le chemin du fichier créé (dans le cache de l'app), à partager ensuite.
 */
export async function sauvegarder(motDePasse: string): Promise<{ chemin: string; nombre: number }> {
  const o = await enFile(async () => pret());
  if (!o) throw new Error('non_connecte');
  const messages = await enFile(() => o.depot.tout());
  const contenu: ContenuSauvegarde = { compte: o.compte, cree_le: new Date().toISOString(), messages: messages.map(({ paquet, ...m }) => m) };
  const fichier = fermerSauvegarde(contenu, motDePasse, hasardTelephone);
  const FS = await import('expo-file-system/legacy');
  const jour = new Date().toISOString().slice(0, 10);
  const chemin = `${FS.cacheDirectory ?? ''}INRO_Chat_sauvegarde_${jour}.inrochat`;
  await FS.writeAsStringAsync(chemin, JSON.stringify(fichier), { encoding: FS.EncodingType.UTF8 });
  await AsyncStorage.setItem(cleDerniere(o.compte), new Date().toISOString()).catch(() => undefined);
  return { chemin, nombre: messages.length };
}

export async function derniereSauvegarde(): Promise<string | null> {
  const c = await compteActuel();
  return c ? AsyncStorage.getItem(cleDerniere(c)).catch(() => null) : null;
}

/** Remet les messages d'une sauvegarde sur ce téléphone. Rend combien sont revenus. */
export async function restaurer(uri: string, motDePasse: string): Promise<number> {
  const FS = await import('expo-file-system/legacy');
  const texte = await FS.readAsStringAsync(uri, { encoding: FS.EncodingType.UTF8 });
  const c = ouvrirSauvegarde<ContenuSauvegarde>(texte, motDePasse);
  const o = await enFile(async () => pret());
  if (!o) throw new Error('non_connecte');
  // Les messages d'un compte reviennent dans ce même compte, jamais dans un autre
  if (c.compte !== o.compte) throw new Error('autre_compte');
  if (!Array.isArray(c.messages)) throw new Error('fichier_inconnu');
  return enFile(() => o.depot.importer(c.messages));
}

/* ------------------------------------------------------------------ signalements */

/**
 * Plan, partie 6 : le message signalé et les 5 précédents de la conversation, avec leurs signatures
 * intérieures. L'équipe YOROI peut ainsi prouver qu'ils ont bien été écrits tels quels
 * (scripts/chiffrement/verifier-signalement.ts). Rien d'autre ne quitte le téléphone.
 */
export async function preuveSignalement(id: string): Promise<{ lisible: string; preuve: unknown } | null> {
  return enFile(async () => {
    const o = await pret();
    const cible = o ? await o.depot.message(id) : null;
    if (!o || !cible) return null;
    const tous = (await o.depot.messages(cible.conversation, 300)).filter((m) => m.contenu.type !== 'controle' && m.contenu.type !== 'reaction');
    const i = tous.findIndex((m) => m.id === id);
    const extrait = tous.slice(Math.max(0, i - 5), i + 1);
    const lisible = extrait.map((m) => `${m.creeLe.slice(0, 16).replace('T', ' ')} · ${String((m.contenu as { corps?: string }).corps ?? '')}`).join('\n');
    const preuve = {
      v: K.VERSION_PROTOCOLE,
      conversation: cible.conversation,
      messages: extrait.map((m) => ({
        enTete: { v: K.VERSION_PROTOCOLE, conversation: m.conversation, auteur: m.auteur, appareil: m.appareil, versionCle: m.versionCle, compteur: m.compteur, id: m.id },
        contenu: m.contenu,
        signature: m.signatureInterieure,
      })),
    };
    return { lisible, preuve };
  });
}

/* ------------------------------------------------------------------ appels */

/** Signe l'offre d'un appel. Rend null si le chiffrement n'est pas en service sur cet appareil. */
export async function signerAppel(texte: string): Promise<string | null> {
  if (!(await chiffrementActif())) return null;
  return enFile(async () => { const o = await pret(); return o ? o.service.signer(texte) : null; }).catch(() => null);
}

/** Vérifie l'offre ou la réponse de l'autre. null : pas de chiffrement des deux côtés, rien à vérifier. */
export async function verifierAppel(membre: string, texte: string, signature: string | null | undefined): Promise<boolean | null> {
  if (!(await chiffrementActif())) return null;
  if (!signature) return false;
  return enFile(async () => { const o = await pret(); return o ? o.service.verifier(membre, texte, signature) : false; }).catch(() => false);
}

/* ------------------------------------------------------------------ vérifier la sécurité */

export async function codeSecurite(membre: string): Promise<string | null> {
  return enFile(async () => { const o = await pret(); return o ? o.service.codeSecurite(membre) : null; });
}

export async function etatCle(membre: string): Promise<{ changee: boolean; verifie: boolean } | null> {
  if (!(await chiffrementActif())) return null;
  return enFile(async () => {
    const o = await pret();
    const v = o ? await o.depot.cleVue(membre) : null;
    return v ? { changee: v.changee, verifie: v.verifie } : null;
  });
}

export async function marquerVerifie(membre: string): Promise<void> {
  await enFile(async () => { const o = await pret(); if (o) await o.service.marquerVerifie(membre); });
}

/** Le code en groupes de 5 chiffres, plus facile à lire à voix haute */
export const codeLisible = (c: string) => (c.match(/.{1,5}/g) ?? []).join(' ');

/* ------------------------------------------------------------------ compte */

/** Supprimer le compte : base, clés et coffre de ce téléphone disparaissent */
export async function toutEffacer(compte: string): Promise<void> {
  await enFile(async () => {
    if (ouvert?.compte === compte) { await ouvert.fermer().catch(() => undefined); ouvert = null; }
    await effacerBase(compte);
    await coffreTelephone(compte).toutEffacer();
  });
}

/** Déconnexion : la base reste fermée sur le téléphone, rien n'est effacé */
export async function fermer(): Promise<void> {
  await enFile(async () => { if (ouvert) { await ouvert.fermer().catch(() => undefined); ouvert = null; } });
  // Un autre compte peut se connecter ensuite : on relira ses réglages à lui
  actifCache = null; testeurs = null; avecRobot.clear(); appareilIncapable = false;
}

