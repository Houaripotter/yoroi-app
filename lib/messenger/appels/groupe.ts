/**
 * lib/messenger/appels/groupe.ts : les appels de groupe d'Yoroi Chat (18 novembre 2026, Houari)
 *
 * Gratuit, jusqu'à 6 personnes. Chaque téléphone parle directement aux autres (un lien WebRTC
 * par personne, chiffré DTLS-SRTP), au besoin par le relais Cloudflare qui ne peut pas écouter.
 * Supabase sert seulement à savoir qui est là (appels_groupe_presents) et à échanger les adresses
 * sur le canal privé « appelg:<id> ». Avec le chiffrement de bout en bout, chaque offre est signée
 * par le téléphone de son auteur : personne ne peut se faire passer pour un membre.
 *
 * Qui appelle qui : celui qui est déjà dans l'appel fait l'offre à celui qui arrive.
 */
import { Platform } from 'react-native';
import type { MediaStream, RTCIceCandidate as TIce, RTCPeerConnection as TPc } from 'react-native-webrtc';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { sb } from '../client';
import * as Chiffre from '../chiffrement/messagerie';
import { InroAppels } from '@/modules/inro-appels';
import { captureException } from '@/utils/sentry';
import { track } from '@/lib/messenger/suivi';

/* eslint-disable @typescript-eslint/no-require-imports */
const W = () => require('react-native-webrtc') as typeof import('react-native-webrtc');
const InCall = () => { try { return (require('react-native-incall-manager') as { default: typeof import('react-native-incall-manager').default }).default; } catch { return null; } };
const N = () => { try { return Platform.OS === 'ios' && InroAppels?.disponible() ? InroAppels : null; } catch { return null; } };

export type AppelGroupe = {
  id: string;
  conv: string;
  titre: string;
  etat: 'connexion' | 'en_cours' | 'fini';
  /** Les autres personnes dans l'appel, et si leur son arrive */
  presents: { id: string; connecte: boolean }[];
  muet: boolean;
  hautParleur: boolean;
  debut: number;
  raison?: 'plein' | 'echec' | 'fini';
};

let courant: AppelGroupe | null = null;
let moiId = '';
let canal: RealtimeChannel | null = null;
let micro: MediaStream | null = null;
const liens = new Map<string, TPc>();
const enAttente = new Map<string, TIce[]>();
let serveurs: unknown[] = [];
let abosNatifs: { remove(): void }[] = [];
const abonnes = new Set<(a: AppelGroupe | null) => void>();

function publier(maj?: Partial<AppelGroupe>) {
  if (courant && maj) courant = { ...courant, ...maj };
  const c = courant ? { ...courant, presents: [...courant.presents] } : null;
  abonnes.forEach((f) => { try { f(c); } catch { /* rien */ } });
}
export function surAppelGroupe(f: (a: AppelGroupe | null) => void): () => void {
  abonnes.add(f);
  f(courant ? { ...courant } : null);
  return () => { abonnes.delete(f); };
}
export const appelGroupeEnCours = () => (courant ? { ...courant } : null);

function present(id: string, connecte?: boolean) {
  if (!courant || id === moiId) return;
  const l = courant.presents.filter((p) => p.id !== id);
  const avant = courant.presents.find((p) => p.id === id);
  l.push({ id, connecte: connecte ?? avant?.connecte ?? false });
  publier({ presents: l });
}
function absent(id: string) {
  if (!courant) return;
  publier({ presents: courant.presents.filter((p) => p.id !== id) });
}

async function envoyer(event: string, payload: Record<string, unknown>) {
  if (canal) await canal.send({ type: 'broadcast', event, payload: { ...payload, de: moiId } }).catch(() => undefined);
}

const aSigner = (type: string, pour: string, sdp: string) => `${courant?.id}|groupe|${type}|${pour}|${sdp}`;

function lienVers(autre: string): TPc {
  const deja = liens.get(autre);
  if (deja) return deja;
  const { RTCPeerConnection } = W();
  const pc = new RTCPeerConnection({ iceServers: serveurs } as never);
  micro?.getTracks().forEach((t) => pc.addTrack(t, micro as MediaStream));
  const ecoute = pc as unknown as { addEventListener: (t: string, f: (e: { candidate?: { toJSON?: () => unknown } | null }) => void) => void };
  ecoute.addEventListener('icecandidate', (e) => {
    if (e.candidate) void envoyer('ice', { pour: autre, c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate });
  });
  ecoute.addEventListener('connectionstatechange', () => {
    const st = pc.connectionState;
    if (st === 'connected') { present(autre, true); if (courant?.etat === 'connexion') publier({ etat: 'en_cours', debut: Date.now() }); }
    if (st === 'failed' || st === 'closed') { fermerLien(autre); absent(autre); }
  });
  liens.set(autre, pc);
  return pc;
}

function fermerLien(autre: string) {
  const pc = liens.get(autre);
  liens.delete(autre);
  enAttente.delete(autre);
  try { pc?.close(); } catch { /* rien */ }
}

async function viderCandidats(autre: string) {
  const pc = liens.get(autre);
  const l = enAttente.get(autre) ?? [];
  enAttente.delete(autre);
  for (const c of l) await pc?.addIceCandidate(c).catch(() => undefined);
}

type Signal = { de: string; pour?: string; sdp?: string; sig?: string | null; c?: ConstructorParameters<typeof TIce>[0] };

/** Faux si la signature ne colle pas avec la clé du membre (chiffrement en service) */
async function verifier(type: string, s: Signal): Promise<boolean> {
  const v = await Chiffre.verifierAppel(s.de, aSigner(type, moiId, String(s.sdp)), s.sig);
  if (v === false) { fermerLien(s.de); absent(s.de); return false; }
  return true;
}

async function surBonjour(s: Signal) {
  if (!courant || !s.de || s.de === moiId) return;
  present(s.de);
  if (liens.has(s.de)) return;
  // Relecture du 18 novembre 2026 : un seul des deux fait l'offre (le plus petit identifiant),
  // sinon deux personnes qui arrivent en même temps se croisent et ne s'entendent jamais
  if (moiId > s.de) { await envoyer('salut', { pour: s.de }); return; }
  await faireOffre(s.de);
}

async function faireOffre(autre: string) {
  const s = { de: autre };
  const pc = lienVers(s.de);
  const offre = await pc.createOffer({});
  await pc.setLocalDescription(offre);
  const sdp = String(offre.sdp);
  await envoyer('offre', { pour: s.de, sdp, sig: await Chiffre.signerAppel(aSigner('offer', s.de, sdp)) });
}

async function surOffre(s: Signal) {
  if (!courant || s.pour !== moiId || !s.sdp || !(await verifier('offer', s))) return;
  present(s.de);
  const pc = lienVers(s.de);
  await pc.setRemoteDescription(new (W().RTCSessionDescription)({ type: 'offer', sdp: s.sdp }));
  await viderCandidats(s.de);
  const rep = await pc.createAnswer();
  await pc.setLocalDescription(rep);
  const sdp = String(rep.sdp);
  await envoyer('reponse', { pour: s.de, sdp, sig: await Chiffre.signerAppel(aSigner('answer', s.de, sdp)) });
}

async function surReponse(s: Signal) {
  if (!courant || s.pour !== moiId || !s.sdp || !(await verifier('answer', s))) return;
  const pc = liens.get(s.de);
  if (!pc) return;
  await pc.setRemoteDescription(new (W().RTCSessionDescription)({ type: 'answer', sdp: s.sdp }));
  await viderCandidats(s.de);
}

async function surIce(s: Signal) {
  if (!courant || s.pour !== moiId || !s.c) return;
  const c = new (W().RTCIceCandidate)(s.c);
  const pc = liens.get(s.de);
  if (!pc || !pc.remoteDescription) { enAttente.set(s.de, [...(enAttente.get(s.de) ?? []), c]); return; }
  await pc.addIceCandidate(c).catch(() => undefined);
}

async function serveursIce(): Promise<unknown[]> {
  try {
    const { data, error } = await sb().functions.invoke('identifiants-appel', { body: {} });
    if (!error && (data as { iceServers?: unknown[] })?.iceServers) return (data as { iceServers: unknown[] }).iceServers;
  } catch { /* les serveurs gratuits par défaut */ }
  return [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
}

/** Lancer un appel de groupe dans une conversation de groupe */
export async function lancer(conv: string, titre: string): Promise<void> {
  if (courant) throw new Error('deja_en_appel');
  const { data: s } = await sb().auth.getSession();
  const moi = s.session?.user.id;
  if (!moi) throw new Error('non_connecte');
  const { data, error } = await sb().from('appels_groupe').insert({ conversation_id: conv, lance_par: moi }).select('id').single();
  if (error) {
    // Un appel est déjà en cours dans ce groupe : on le rejoint
    if (String(error.message).includes('appel_deja_en_cours')) {
      const enCours = await appelActif(conv);
      if (enCours) { await rejoindre(enCours, conv, titre); return; }
    }
    throw error;
  }
  await rejoindre((data as { id: string }).id, conv, titre);
}

/** L'appel de groupe en cours dans cette conversation, s'il y en a un */
export async function appelActif(conv: string): Promise<string | null> {
  const { data } = await sb().from('appels_groupe').select('id').eq('conversation_id', conv).is('fini_le', null).order('cree_le', { ascending: false }).limit(1);
  return (data as { id: string }[] | null)?.[0]?.id ?? null;
}

export async function rejoindre(id: string, conv: string, titre: string): Promise<void> {
  if (courant) { if (courant.id === id) return; throw new Error('deja_en_appel'); }
  const { data: s } = await sb().auth.getSession();
  moiId = s.session?.user.id ?? '';
  if (!moiId) throw new Error('non_connecte');
  courant = { id, conv, titre, etat: 'connexion', presents: [], muet: false, hautParleur: true, debut: Date.now() };
  publier();
  // 20 novembre 2026 (Houari) : mesure des appels de groupe, sans rien du contenu
  void track('msn_appel', { source: 'groupe_rejoint', item: 'groupe' });
  try {
    const { data, error } = await sb().rpc('rejoindre_appel_groupe', { p_appel: id });
    if (error) {
      if (String(error.message).includes('appel_plein')) { await terminer('plein', false); return; }
      throw error;
    }
    for (const r of (data as { present: string }[] | null) ?? []) present(r.present);
    serveurs = await serveursIce();
    // Le son : l'écran d'appel de l'iPhone l'ouvre (CallKit), sinon InCallManager
    const n = N();
    if (n) {
      // Relecture : jamais de nom vide pour l'écran d'appel de l'iPhone
      void n.sortant(id, conv, '', titre || 'Groupe Yoroi Chat', false).catch(() => undefined);
      void n.hautParleur(true).catch(() => undefined);
    }
    else { try { InCall()?.start({ media: 'audio' }); InCall()?.setForceSpeakerphoneOn(true); } catch { /* rien */ } }
    micro = await W().mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false } as never) as MediaStream;
    if (n) {
      abosNatifs = [
        n.addListener('raccrocher', (e) => { if (e.appel === id) void quitter(); }),
        n.addListener('muet', (e) => { if (e.appel === id && courant && courant.muet !== !!e.muet) basculerMuet(); }),
      ];
    }
    const ch = sb().channel(`appelg:${id}`, { config: { private: true, broadcast: { self: false } } });
    ch.on('broadcast', { event: 'bonjour' }, ({ payload }) => { void surBonjour(payload as Signal).catch(captureException); })
      .on('broadcast', { event: 'salut' }, ({ payload }) => {
        const p = payload as Signal;
        if (p.pour === moiId && p.de && moiId < p.de && !liens.has(p.de)) { present(p.de); void faireOffre(p.de).catch(captureException); }
      })
      .on('broadcast', { event: 'offre' }, ({ payload }) => { void surOffre(payload as Signal).catch(captureException); })
      .on('broadcast', { event: 'reponse' }, ({ payload }) => { void surReponse(payload as Signal).catch(captureException); })
      .on('broadcast', { event: 'ice' }, ({ payload }) => { void surIce(payload as Signal); })
      .on('broadcast', { event: 'au_revoir' }, ({ payload }) => { const de = (payload as Signal).de; fermerLien(de); absent(de); });
    await new Promise<void>((resolve) => {
      let fait = false;
      ch.subscribe((st) => { if (!fait && (st === 'SUBSCRIBED' || st === 'CHANNEL_ERROR' || st === 'TIMED_OUT')) { fait = true; resolve(); } });
      setTimeout(() => { if (!fait) { fait = true; resolve(); } }, 8000);
    });
    canal = ch;
    await envoyer('bonjour', {});
    // Seul pour l'instant : on attend les autres, l'écran le dit
    if (!courant?.presents.length) publier({ etat: 'en_cours', debut: Date.now() });
  } catch (e) {
    captureException(e);
    await terminer('echec', true);
    throw e;
  }
}

export async function quitter(): Promise<void> {
  await terminer('fini', true);
}

export function basculerMuet(): void {
  if (!courant || !micro) return;
  const muet = !courant.muet;
  micro.getAudioTracks().forEach((t) => { t.enabled = !muet; });
  publier({ muet });
}

export function basculerHautParleur(): void {
  if (!courant) return;
  const hp = !courant.hautParleur;
  const n = N();
  if (n) void n.hautParleur(hp).catch(() => undefined);
  else { try { InCall()?.setForceSpeakerphoneOn(hp); } catch { /* rien */ } }
  publier({ hautParleur: hp });
}

async function terminer(raison: NonNullable<AppelGroupe['raison']>, prevenir: boolean): Promise<void> {
  if (!courant) return;
  const a = courant;
  {
    const min = (Date.now() - a.debut) / 60000;
    const duree = min < 1 ? 'moins_1min' : min < 5 ? '1_5min' : min < 15 ? '5_15min' : min < 60 ? '15_60min' : 'plus_60min';
    void track('msn_appel', { source: `groupe_fin_${raison}`, item: 'groupe', duree });
  }
  if (prevenir) {
    await envoyer('au_revoir', {});
    await sb().rpc('quitter_appel_groupe', { p_appel: a.id }).then(() => undefined, () => undefined);
  }
  for (const id of [...liens.keys()]) fermerLien(id);
  micro?.getTracks().forEach((t) => t.stop());
  micro = null;
  abosNatifs.forEach((x) => x.remove());
  abosNatifs = [];
  const n = N();
  if (n) void n.finir(a.id, 'raccroche').catch(() => undefined);
  else { try { InCall()?.stop(); } catch { /* rien */ } }
  if (canal) { void sb().removeChannel(canal); canal = null; }
  publier({ etat: 'fini', raison, presents: [] });
  setTimeout(() => { if (courant?.id === a.id) { courant = null; publier(); } }, 1500);
}
