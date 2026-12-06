/**
 * lib/messenger/appels/appel.ts : les appels audio à deux d'Yoroi Chat (18 novembre 2026)
 *
 * Gratuit : le son va directement d'un téléphone à l'autre (WebRTC), chiffré DTLS-SRTP.
 * Quand deux réseaux ne peuvent pas se parler, il passe par le relais Cloudflare (gratuit jusqu'à
 * 1 000 Go par mois), qui le transporte sans pouvoir l'écouter.
 * Supabase sert seulement à sonner (table appels) et à échanger les adresses (canal privé appel:<id>).
 * Avec le chiffrement de bout en bout en service, l'offre et la réponse sont signées avec la clé
 * du téléphone : elles contiennent l'empreinte du chiffrement du son, donc personne, pas même
 * YOROI, ne peut se glisser au milieu de l'appel.
 */
import { Platform } from 'react-native';
import type { MediaStream, RTCIceCandidate as TIce, RTCPeerConnection as TPc } from 'react-native-webrtc';

// Chargés seulement au moment d'un appel : la version web de YOROI et un build sans ces modules ne plantent pas
/* eslint-disable @typescript-eslint/no-require-imports */
const W = () => require('react-native-webrtc') as typeof import('react-native-webrtc');
const InCall = () => (require('react-native-incall-manager') as { default: typeof import('react-native-incall-manager').default }).default;
const InCallManager = {
  start: (o?: Parameters<ReturnType<typeof InCall>['start']>[0]) => { try { InCall().start(o); } catch { /* rien */ } },
  stop: () => { try { InCall().stop(); } catch { /* rien */ } },
  startRingtone: (...a: Parameters<ReturnType<typeof InCall>['startRingtone']>) => { try { InCall().startRingtone(...a); } catch { /* rien */ } },
  stopRingtone: () => { try { InCall().stopRingtone(); } catch { /* rien */ } },
  stopRingback: () => { try { InCall().stopRingback(); } catch { /* rien */ } },
  setForceSpeakerphoneOn: (v: boolean) => { try { InCall().setForceSpeakerphoneOn(v); } catch { /* rien */ } },
};
import type { RealtimeChannel } from '@supabase/supabase-js';
import { sb } from '../client';
import * as Chiffre from '../chiffrement/messagerie';
import { addBreadcrumb, captureException } from '@/utils/sentry';
import { track } from '@/lib/messenger/suivi';
import { InroAppels, type InfosAppelNatif } from '@/modules/inro-appels';

/**
 * L'écran d'appel de l'iPhone (CallKit). Quand il est là, c'est lui qui sonne, qui ouvre le son
 * et qui montre l'appel sur l'écran verrouillé. Sinon (Android, Chine, ancien build) : sonnerie de l'app.
 */
function N() {
  try { return Platform.OS === 'ios' && InroAppels?.disponible() ? InroAppels : null; } catch { return null; }
}
const natif = <T,>(f: (n: NonNullable<ReturnType<typeof N>>) => Promise<T> | T) => {
  const n = N();
  if (!n) return;
  try { void Promise.resolve(f(n)).catch(() => undefined); } catch { /* rien */ }
};

async function nomDe(id: string): Promise<string> {
  try {
    const { data } = await sb().from('profiles').select('pseudo').eq('id', id).maybeSingle();
    return (data as { pseudo?: string } | null)?.pseudo || 'Yoroi Chat';
  } catch { return 'Yoroi Chat'; }
}

/** Fait sonner l'iPhone de l'autre (ou l'arrête) : notification VoIP envoyée par le serveur */
function sonnerChezLautre(appel: string, fin = false) {
  void sb().functions.invoke('sonner-appel', { body: { appel, fin } }).catch(() => undefined);
}

/** 20 novembre 2026 (Houari) : tranche de duree d'un appel, jamais la duree exacte */
function trancheAppel(debut?: number): string {
  if (!debut) return 'pas_connecte';
  const min = (Date.now() - debut) / 60000;
  return min < 1 ? 'moins_1min' : min < 5 ? '1_5min' : min < 15 ? '5_15min' : min < 60 ? '15_60min' : 'plus_60min';
}

export type EtatAppel = 'sonne_sortant' | 'sonne_entrant' | 'connexion' | 'en_cours' | 'fini';
export type Appel = {
  id: string;
  conv: string;
  autre: string;
  sortant: boolean;
  etat: EtatAppel;
  /** Pourquoi c'est fini : refusé, manqué, raccroché, échec, non vérifié */
  raison?: 'refuse' | 'manque' | 'raccroche' | 'echec' | 'non_verifie' | 'occupe';
  debut?: number;
  muet: boolean;
  hautParleur: boolean;
  /** Chiffrement de bout en bout vérifié (offre signée par l'appareil épinglé) */
  verifie: boolean;
  /** 18 novembre 2026 : appel vidéo, caméra allumée, caméra avant, images à afficher */
  video: boolean;
  camera: boolean;
  avant: boolean;
  moiUrl?: string;
  autreUrl?: string;
};

let courant: Appel | null = null;
let pc: TPc | null = null;
let canal: RealtimeChannel | null = null;
let micro: MediaStream | null = null;
let suiviLigne: RealtimeChannel | null = null;
let candidatsEnAttente: TIce[] = [];
let minuteur: ReturnType<typeof setTimeout> | null = null;
let mesure: ReturnType<typeof setInterval> | null = null;
const abonnes = new Set<(a: Appel | null) => void>();

function publier(maj?: Partial<Appel>) {
  if (courant && maj) courant = { ...courant, ...maj };
  const copie = courant ? { ...courant } : null;
  abonnes.forEach((f) => { try { f(copie); } catch { /* rien */ } });
}
export function surAppel(f: (a: Appel | null) => void): () => void {
  abonnes.add(f);
  f(courant ? { ...courant } : null);
  return () => { abonnes.delete(f); };
}
export const appelEnCours = () => (courant ? { ...courant } : null);

async function moi(): Promise<string | null> {
  const { data } = await sb().auth.getSession();
  return data.session?.user.id ?? null;
}

/** Les serveurs pour se trouver (STUN) et le relais (TURN), donnés par la fonction du serveur */
async function serveursIce(): Promise<RTCConfiguration['iceServers']> {
  try {
    const { data, error } = await sb().functions.invoke('identifiants-appel', { body: {} });
    if (!error && (data as { iceServers?: unknown })?.iceServers) return (data as { iceServers: RTCConfiguration['iceServers'] }).iceServers;
  } catch { /* on prend les serveurs gratuits par défaut */ }
  return [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
}

type RTCConfiguration = { iceServers?: { urls: string | string[]; username?: string; credential?: string }[] };

async function envoyer(event: string, payload: Record<string, unknown>) {
  if (canal) await canal.send({ type: 'broadcast', event, payload }).catch(() => undefined);
}

async function ouvrirCanal(id: string, sortant: boolean): Promise<void> {
  const ch = sb().channel(`appel:${id}`, { config: { private: true, broadcast: { self: false } } });
  ch.on('broadcast', { event: 'pret' }, () => { if (sortant) void faireOffre(); })
    .on('broadcast', { event: 'offre' }, ({ payload }) => { if (!sortant) void recevoirOffre(payload as SignalSdp); })
    .on('broadcast', { event: 'reponse' }, ({ payload }) => { if (sortant) void recevoirReponse(payload as SignalSdp); })
    .on('broadcast', { event: 'ice' }, ({ payload }) => { void ajouterCandidat(payload as { c: ConstructorParameters<typeof TIce>[0] }); })
    .on('broadcast', { event: 'fin' }, () => { void terminer('raccroche', false); });
  await new Promise<void>((resolve) => {
    let fait = false;
    ch.subscribe((s) => { if (!fait && (s === 'SUBSCRIBED' || s === 'CHANNEL_ERROR' || s === 'TIMED_OUT')) { fait = true; resolve(); } });
    setTimeout(() => { if (!fait) { fait = true; resolve(); } }, 8000);
  });
  canal = ch;
}

async function preparerConnexion(video = false): Promise<void> {
  const iceServers = await serveursIce();
  const { RTCPeerConnection, mediaDevices } = W();
  // 21 novembre 2026 (Houari) : son et image sur un seul passage réseau (max-bundle, rtcp-mux),
  // sans forcer le relais : le chemin direct reste prioritaire, le relais seulement en secours
  pc = new RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle', rtcpMuxPolicy: 'require' } as never);
  // 20 novembre 2026 (Houari : « ça fait bas de gamme ») : image en 720p à 30 images par seconde,
  // et le son nettoyé par le téléphone (écho, bruit de fond, volume)
  micro = await mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: video ? { facingMode: 'user', width: 1280, height: 720, frameRate: 30 } : false,
  } as never) as MediaStream;
  micro.getTracks().forEach((t) => pc?.addTrack(t, micro as MediaStream));
  if (video) publier({ moiUrl: micro.toURL() });
  // Les types de react-native-webrtc ne montrent pas addEventListener (hérité d'EventTarget) : on le décrit ici
  const ecoute = pc as unknown as { addEventListener: (t: string, f: (e: { candidate?: { toJSON?: () => unknown } | null; streams?: MediaStream[] }) => void) => void };
  // 18 novembre 2026 : l'image de l'autre, quand elle arrive
  ecoute.addEventListener('track', (e) => {
    const flux = e.streams?.[0];
    if (flux && courant?.video) publier({ autreUrl: flux.toURL() });
  });
  ecoute.addEventListener('icecandidate', (e) => {
    if (e.candidate) void envoyer('ice', { c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate });
  });
  ecoute.addEventListener('connectionstatechange', () => {
    const st = pc?.connectionState;
    // 21 novembre 2026 (Houari) : réglages redonnés à chaque connexion, y compris après une coupure
    // du réseau, puis encore une fois 3 s plus tard au cas où le téléphone ne les aurait pas pris
    if (st === 'connected') {
      void reglerQualite();
      setTimeout(() => { if (pc?.connectionState === 'connected') void reglerQualite(); }, 3000);
      remettreHautParleur();
    }
    if (st === 'connected' && courant && courant.etat !== 'en_cours') {
      InCallManager.stopRingback();
      const id = courant.id;
      natif((n) => n.connecte(id));
      publier({ etat: 'en_cours', debut: Date.now() });
      demarrerMesure();
    }
    if (st === 'failed') void terminer('echec', true);
  });
}

type SignalSdp = { sdp: string; type: 'offer' | 'answer'; sig?: string | null };

/**
 * 20 novembre 2026 : laisser passer plus de débit. Sans réglage, l'image restait très compressée.
 * Jusqu'à 2,5 Mbit/s pour la vidéo ; si le réseau faiblit, l'image baisse en finesse mais reste fluide.
 *
 * 21 novembre 2026 (Houari : « gros pavés ») : sur iPhone, react-native-webrtc 124 range la
 * préférence 'balanced' comme un texte là où WebRTC attend un nombre, qui vaut alors 0, c'est à
 * dire « ne jamais adapter » : l'image gardait sa taille quel que soit le réseau et se remplissait
 * de pavés au moindre creux. Sur iPhone on laisse donc WebRTC choisir (il baisse la finesse et garde
 * la fluidité) ; sur Android la préférence passe bien. On ne touche plus à un envoi sans encodage
 * (avant, un encodage vide partait « inactif » et pouvait couper l'image), et un refus est noté.
 */
type Envoi = {
  track: { kind: string } | null;
  getParameters: () => { encodings?: { maxBitrate?: number | null; maxFramerate?: number | null }[]; degradationPreference?: string | null };
  setParameters: (p: unknown) => Promise<void>;
};
const VIDEO_MAX = 2_500_000;
const SON_MAX = 64_000;

async function reglerQualite(): Promise<void> {
  let envois: Envoi[] = [];
  try { envois = (pc as unknown as { getSenders?: () => Envoi[] })?.getSenders?.() ?? []; } catch { return; }
  for (const e of envois) {
    const genre = e.track?.kind;
    if (!genre) continue;
    try {
      const p = e.getParameters();
      const enc = p?.encodings?.[0];
      if (!enc) continue;
      const video = genre === 'video';
      enc.maxBitrate = video ? VIDEO_MAX : SON_MAX;
      if (video) {
        enc.maxFramerate = 30;
        p.degradationPreference = Platform.OS === 'android' ? 'balanced' : null;
      }
      await e.setParameters(p);
      if (e.getParameters()?.encodings?.[0]?.maxBitrate !== enc.maxBitrate) addBreadcrumb(`appel_reglage_${genre}_ignore`, 'appel');
    } catch {
      addBreadcrumb(`appel_reglage_${genre}_refuse`, 'appel');
    }
  }
}

/**
 * 21 novembre 2026 (Houari : « le son est mauvais ») : en vidéo, le son doit sortir par le
 * haut-parleur. Demandé trop tôt (avant que l'iPhone ouvre le son de l'appel), le réglage était
 * effacé quand WebRTC prenait la main sur le son, et l'autre se retrouvait dans l'écouteur, tout
 * bas, comme pour un appel collé à l'oreille. On le redonne une fois la connexion établie.
 */
function remettreHautParleur() {
  if (!courant?.hautParleur || !N()) return;
  natif((n) => n.hautParleur(true));
  setTimeout(() => { if (courant?.hautParleur && courant.etat === 'en_cours') natif((n) => n.hautParleur(true)); }, 1200);
}

/* ------------------------------------------------------------------ mesure de la qualité */

/**
 * 21 novembre 2026 (Houari) : toutes les 10 s, ce que l'appel donne vraiment, en valeurs
 * techniques arrondies seulement (finesse et images par seconde reçues et envoyées, débit,
 * perte, temps aller retour, chemin direct ou relais, format vidéo). Rien de la conversation,
 * rien sur les personnes. Envoyé à chaque mesure la première minute, puis une fois par minute.
 */
type Rapport = Record<string, unknown>;
let avant: { t: number; recu: number; envoye: number; son: number; recus: number; perdus: number } | null = null;
let tours = 0;

const nb = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const arrondi = (v: number | undefined, pas: number) => (v === undefined ? undefined : String(Math.round(v / pas) * pas));
const propre = (v: unknown) => (typeof v === 'string' ? v.replace(/[^A-Za-z0-9_ ().-]/g, '').slice(0, 30) || undefined : undefined);
const genreDe = (r: Rapport) => (r.kind ?? r.mediaType) as string | undefined;

async function mesurer(): Promise<void> {
  if (!pc || !courant || courant.etat !== 'en_cours') return;
  const a = courant;
  const brut = await (pc as unknown as { getStats: () => Promise<Map<string, Rapport>> }).getStats();
  const tous = [...brut.values()];
  const parId = new Map(tous.map((r) => [String(r.id), r]));
  const trouve = (type: string, genre?: string) => tous.find((r) => r.type === type && (!genre || genreDe(r) === genre));
  const vRecue = trouve('inbound-rtp', 'video');
  const vEnvoyee = trouve('outbound-rtp', 'video');
  const sRecu = trouve('inbound-rtp', 'audio');
  const transport = trouve('transport');
  const paire = (transport?.selectedCandidatePairId ? parId.get(String(transport.selectedCandidatePairId)) : undefined)
    ?? tous.find((r) => r.type === 'candidate-pair' && r.state === 'succeeded' && r.nominated);
  const local = paire?.localCandidateId ? parId.get(String(paire.localCandidateId)) : undefined;
  const distant = paire?.remoteCandidateId ? parId.get(String(paire.remoteCandidateId)) : undefined;
  const codec = vRecue?.codecId ? parId.get(String(vRecue.codecId)) : undefined;

  const t = Date.now();
  const maintenant = {
    t,
    recu: nb(vRecue?.bytesReceived) ?? 0,
    envoye: nb(vEnvoyee?.bytesSent) ?? 0,
    son: nb(sRecu?.bytesReceived) ?? 0,
    recus: (nb(vRecue?.packetsReceived) ?? 0) + (nb(sRecu?.packetsReceived) ?? 0),
    perdus: (nb(vRecue?.packetsLost) ?? 0) + (nb(sRecu?.packetsLost) ?? 0),
  };
  const prec = avant;
  avant = maintenant;
  tours += 1;
  if (!prec || (tours > 6 && tours % 6 !== 0)) return;
  const dt = (t - prec.t) / 1000;
  if (dt <= 0) return;
  const kbps = (n: number, p: number) => (n >= p ? ((n - p) * 8) / dt / 1000 : undefined);
  const paquets = maintenant.recus - prec.recus + (maintenant.perdus - prec.perdus);
  const perte = paquets > 0 ? (Math.max(0, maintenant.perdus - prec.perdus) / paquets) * 100 : undefined;
  const cote = (r?: Rapport) => {
    const w = nb(r?.frameWidth); const h = nb(r?.frameHeight);
    return w && h ? `${Math.round(Math.min(w, h) / 10) * 10}p` : undefined;
  };
  const chemin = local
    ? [propre(local.candidateType), propre(local.protocol), propre(local.relayProtocol)].filter(Boolean).join('_')
    : undefined;

  void track('msn_appel', {
    source: 'qualite',
    item: a.video ? 'video' : 'audio',
    duree: trancheAppel(a.debut),
    chemin,
    chemin_autre: propre(distant?.candidateType),
    rtt_ms: arrondi(nb(paire?.currentRoundTripTime) !== undefined ? nb(paire?.currentRoundTripTime)! * 1000 : undefined, 10),
    debit_dispo_kbps: arrondi(nb(paire?.availableOutgoingBitrate) !== undefined ? nb(paire?.availableOutgoingBitrate)! / 1000 : undefined, 100),
    perte_pct: perte === undefined ? undefined : perte < 1 ? String(Math.round(perte * 10) / 10) : String(Math.round(perte)),
    son_kbps: arrondi(kbps(maintenant.son, prec.son), 5),
    ...(a.video ? {
      recu: cote(vRecue),
      recu_ips: arrondi(nb(vRecue?.framesPerSecond), 5),
      recu_kbps: arrondi(kbps(maintenant.recu, prec.recu), 100),
      envoye: cote(vEnvoyee),
      envoye_ips: arrondi(nb(vEnvoyee?.framesPerSecond), 5),
      envoye_kbps: arrondi(kbps(maintenant.envoye, prec.envoye), 100),
      limite: propre(vEnvoyee?.qualityLimitationReason),
      codec: propre(typeof codec?.mimeType === 'string' ? codec.mimeType.replace(/^video\//i, '') : undefined),
      decodeur: propre(vRecue?.decoderImplementation),
      encodeur: propre(vEnvoyee?.encoderImplementation),
    } : {}),
  });
}

function demarrerMesure() {
  arreterMesure();
  mesure = setInterval(() => { void mesurer().catch(() => undefined); }, 10000);
}
function arreterMesure() {
  if (mesure) { clearInterval(mesure); mesure = null; }
  avant = null;
  tours = 0;
}

/**
 * 21 novembre 2026 (Houari : « la qualité vidéo est horrible ») : l'image partait en gros pavés
 * les premières secondes, le temps que le débit monte tout seul depuis 300 kbit/s.
 * Ici, la vidéo démarre directement à 1,5 Mbit/s, ne descend jamais sous 500 kbit/s si le
 * réseau tient, peut monter à 2,5 Mbit/s, et le H.264 (fait par la puce du téléphone, plus net
 * et moins gourmand) passe en premier.
 */
function videoHd(sdp: string): string {
  const lignes = sdp.split('\r\n');
  let dansVideo = false;
  const h264: string[] = [];
  const videoPt: string[] = [];
  for (const l of lignes) {
    if (l.startsWith('m=')) dansVideo = l.startsWith('m=video');
    if (!dansVideo) continue;
    const r = /^a=rtpmap:(\d+) (H264|VP8|VP9)\/90000/i.exec(l);
    if (r) { videoPt.push(r[1]!); if (r[2]!.toUpperCase() === 'H264') h264.push(r[1]!); }
  }
  if (!videoPt.length) return sdp;
  // 21 novembre 2026 (Houari) : plancher à 300 kbit/s au lieu de 500. Un plancher trop haut force
  // l'envoi au dessus de ce que passe un réseau faible (4G, site isolé) : paquets perdus, pavés, gel.
  const debit = 'x-google-start-bitrate=1500;x-google-min-bitrate=300;x-google-max-bitrate=2500';
  const sortie: string[] = [];
  dansVideo = false;
  for (const l of lignes) {
    if (l.startsWith('m=')) {
      dansVideo = l.startsWith('m=video');
      if (dansVideo && h264.length) {
        // le H.264 en tête de la liste des formats
        const parts = l.split(' ');
        const tete = parts.slice(0, 3);
        const pts = parts.slice(3);
        sortie.push([...tete, ...h264.filter((x) => pts.includes(x)), ...pts.filter((x) => !h264.includes(x))].join(' '));
        continue;
      }
    }
    if (dansVideo && l.startsWith('c=')) { sortie.push(l, 'b=AS:2500'); continue; }
    if (dansVideo && l.startsWith('b=AS:')) continue;
    const f = dansVideo ? /^a=fmtp:(\d+) (.*)$/.exec(l) : null;
    if (f && videoPt.includes(f[1]!) && !f[2]!.includes('x-google-start-bitrate')) { sortie.push(`${l};${debit}`); continue; }
    sortie.push(l);
  }
  return sortie.join('\r\n');
}

const hd = (sdp: string) => videoHd(sonHd(sdp));

/** Le son en meilleure qualité (Opus à 64 kbit/s, avec correction des paquets perdus) */
function sonHd(sdp: string): string {
  const m = /a=rtpmap:(\d+) opus\/48000[^\r\n]*/i.exec(sdp);
  if (!m) return sdp;
  const pt = m[1];
  const ligne = new RegExp(`a=fmtp:${pt} ([^\r\n]*)`);
  const f = ligne.exec(sdp);
  // 21 novembre 2026 : 64 kbit/s, sans coupure du son dans les silences (DTX), en mono net
  const ajout = ['useinbandfec=1', 'maxaveragebitrate=64000', 'usedtx=0', 'stereo=0'];
  if (!f) return sdp.replace(m[0], `${m[0]}\r\na=fmtp:${pt} ${ajout.join(';')}`);
  const reste = ajout.filter((x) => !f[1].includes(x.split('=')[0]));
  return reste.length ? sdp.replace(f[0], `${f[0]};${reste.join(';')}`) : sdp;
}

async function signe(id: string, type: string, sdp: string): Promise<string | null> {
  return Chiffre.signerAppel(`${id}|${type}|${sdp}`);
}

/** Vérifie la signature de l'autre. Faux si le chiffrement est en service mais la signature ne colle pas. */
async function verifierSignal(type: string, s: SignalSdp): Promise<boolean> {
  if (!courant) return false;
  const v = await Chiffre.verifierAppel(courant.autre, `${courant.id}|${type}|${s.sdp}`, s.sig);
  if (v === false) { await terminer('non_verifie', true); return false; }
  publier({ verifie: v === true });
  return true;
}

async function faireOffre() {
  if (!pc || !courant) return;
  publier({ etat: 'connexion' });
  const brute = await pc.createOffer({});
  const offre = new (W().RTCSessionDescription)({ type: 'offer', sdp: hd(String(brute.sdp)) });
  await pc.setLocalDescription(offre);
  const sdp = String(offre.sdp);
  await envoyer('offre', { sdp, type: 'offer', sig: await signe(courant.id, 'offer', sdp) });
}

async function recevoirOffre(s: SignalSdp) {
  if (!pc || !courant || !(await verifierSignal('offer', s))) return;
  await pc.setRemoteDescription(new (W().RTCSessionDescription)({ type: 'offer', sdp: s.sdp }));
  await viderCandidats();
  const brute = await pc.createAnswer();
  const rep = new (W().RTCSessionDescription)({ type: 'answer', sdp: hd(String(brute.sdp)) });
  await pc.setLocalDescription(rep);
  const sdp = String(rep.sdp);
  await envoyer('reponse', { sdp, type: 'answer', sig: await signe(courant.id, 'answer', sdp) });
}

async function recevoirReponse(s: SignalSdp) {
  if (!pc || !courant || !(await verifierSignal('answer', s))) return;
  await pc.setRemoteDescription(new (W().RTCSessionDescription)({ type: 'answer', sdp: s.sdp }));
  await viderCandidats();
}

async function ajouterCandidat(p: { c: ConstructorParameters<typeof TIce>[0] }) {
  if (!pc || !p?.c) return;
  const c = new (W().RTCIceCandidate)(p.c);
  if (!pc.remoteDescription) { candidatsEnAttente.push(c); return; }
  await pc.addIceCandidate(c).catch(() => undefined);
}
async function viderCandidats() {
  const l = candidatsEnAttente; candidatsEnAttente = [];
  for (const c of l) await pc?.addIceCandidate(c).catch(() => undefined);
}

/** Suit la ligne de l'appel sur le serveur (refusé, manqué, raccroché de l'autre côté) */
function suivreLigne(id: string) {
  suiviLigne = sb().channel(`appel_ligne_${id}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'appels', filter: `id=eq.${id}` }, (p) => {
      const e = (p.new as { etat?: string }).etat;
      if (e === 'refuse') void terminer('refuse', false);
      else if (e === 'manque') void terminer('manque', false);
      else if (e === 'fini' || e === 'annule') void terminer('raccroche', false);
    })
    .subscribe();
}

/* ------------------------------------------------------------------ ce que font les boutons */

/** Appeler un contact dans une conversation à deux */
export async function appeler(conv: string, autre: string, video = false): Promise<void> {
  if (courant && courant.etat !== 'fini') throw new Error('deja_en_appel');
  const id0 = await moi();
  if (!id0) throw new Error('non_connecte');
  const { data, error } = await sb().from('appels').insert({ conversation_id: conv, appelant: id0, appele: autre, video }).select('id').single();
  if (error) throw error;
  const id = (data as { id: string }).id;
  courant = { id, conv, autre, sortant: true, etat: 'sonne_sortant', muet: false, hautParleur: video, verifie: false, video, camera: video, avant: true };
  publier();
  // 20 novembre 2026 (Houari) : mesure des appels Yoroi Chat, sans rien du contenu
  void track('msn_appel', { source: 'lance', item: video ? 'video' : 'audio' });
  sonnerChezLautre(id);
  try {
    if (N()) {
      const nom = await nomDe(autre);
      natif((n) => n.sortant(id, conv, autre, nom, video));
      if (video) natif((n) => n.hautParleur(true));
    } else {
      InCallManager.start({ media: video ? 'video' : 'audio', ringback: '_DTMF_' });
    }
    await preparerConnexion(video);
    await ouvrirCanal(id, true);
    suivreLigne(id);
    // Personne ne décroche au bout d'une minute : le serveur le marquera manqué, on raccroche ici aussi
    minuteur = setTimeout(() => { if (courant?.id === id && courant.etat === 'sonne_sortant') void terminer('manque', true); }, 60000);
  } catch (e) {
    captureException(e);
    await terminer('echec', true);
    throw e;
  }
}

/** Un appel arrive (vu par le direct, par une notification ou par l'écran d'appel de l'iPhone) */
const ouvertures = new Map<string, Promise<void>>();
export function appelEntrant(id: string, conv: string, autre: string, dejaAffiche = false): Promise<void> {
  const enCours = ouvertures.get(id);
  if (enCours) return enCours;
  const p = ouvrirEntrant(id, conv, autre, dejaAffiche).finally(() => { ouvertures.delete(id); });
  ouvertures.set(id, p);
  return p;
}

async function ouvrirEntrant(id: string, conv: string, autre: string, dejaAffiche: boolean): Promise<void> {
  if (courant && courant.etat !== 'fini') {
    // Déjà en ligne : l'autre entend « occupé »
    if (courant.id !== id) await sb().from('appels').update({ etat: 'refuse', fini_le: new Date().toISOString() }).eq('id', id);
    return;
  }
  const { data } = await sb().from('appels').select('etat, video').eq('id', id).maybeSingle();
  const video = !!(data as { video?: boolean } | null)?.video;
  if ((data as { etat?: string } | null)?.etat !== 'sonne') {
    // L'autre a déjà raccroché : l'iPhone arrête de sonner
    natif((n) => n.finir(id, 'raccroche'));
    return;
  }
  courant = { id, conv, autre, sortant: false, etat: 'sonne_entrant', muet: false, hautParleur: video, verifie: false, video, camera: video, avant: true };
  publier();
  suivreLigne(id);
  if (N()) {
    if (!dejaAffiche) {
      const nom = await nomDe(autre);
      natif((n) => n.entrant(id, conv, autre, nom, video));
    }
  } else {
    InCallManager.startRingtone('_DEFAULT_', [0, 600, 400, 600], 'playback', 60);
  }
}

export async function decrocher(): Promise<void> {
  if (!courant || courant.etat !== 'sonne_entrant') return;
  try { InCallManager.stopRingtone(); } catch { /* rien */ }
  publier({ etat: 'connexion' });
  const idNatif = courant.id;
  const video = courant.video;
  void track('msn_appel', { source: 'decroche', item: video ? 'video' : 'audio' });
  try {
    if (N()) { natif((n) => n.decrocher(idNatif)); if (video) natif((n) => n.hautParleur(true)); }
    else InCallManager.start({ media: video ? 'video' : 'audio' });
    await preparerConnexion(video);
    await ouvrirCanal(courant.id, false);
    await sb().from('appels').update({ etat: 'accepte', decroche_le: new Date().toISOString() }).eq('id', courant.id);
    await envoyer('pret', {});
  } catch (e) {
    captureException(e);
    await terminer('echec', true);
  }
}

export async function refuser(): Promise<void> {
  if (!courant) return;
  await sb().from('appels').update({ etat: 'refuse', fini_le: new Date().toISOString() }).eq('id', courant.id);
  await terminer('refuse', false);
}

export async function raccrocher(): Promise<void> {
  await terminer('raccroche', true);
}

export function basculerMuet(): void {
  if (!courant || !micro) return;
  const muet = !courant.muet;
  micro.getAudioTracks().forEach((t) => { t.enabled = !muet; });
  publier({ muet });
}

/** 18 novembre 2026 : couper ou rallumer sa caméra pendant un appel vidéo */
export function basculerCamera(): void {
  if (!courant?.video || !micro) return;
  const camera = !courant.camera;
  micro.getVideoTracks().forEach((t) => { t.enabled = camera; });
  publier({ camera });
}

/** Caméra avant ou arrière */
export function retournerCamera(): void {
  if (!courant?.video || !micro) return;
  micro.getVideoTracks().forEach((t) => { try { (t as unknown as { _switchCamera: () => void })._switchCamera(); } catch { /* rien */ } });
  publier({ avant: !courant.avant });
}

export function basculerHautParleur(): void {
  if (!courant) return;
  const hp = !courant.hautParleur;
  if (N()) natif((n) => n.hautParleur(hp));
  else { try { InCallManager.setForceSpeakerphoneOn(hp); } catch { /* rien */ } }
  publier({ hautParleur: hp });
}

/** Tout fermer proprement. `prevenir` : dire à l'autre et au serveur que c'est fini. */
async function terminer(raison: NonNullable<Appel['raison']>, prevenir: boolean): Promise<void> {
  if (!courant || courant.etat === 'fini') return;
  const a = courant;
  if (minuteur) { clearTimeout(minuteur); minuteur = null; }
  arreterMesure();
  void track('msn_appel', { source: `fin_${raison}`, item: a.video ? 'video' : 'audio', duree: trancheAppel(a.etat === 'en_cours' ? a.debut : undefined) });
  if (prevenir) {
    await envoyer('fin', {});
    const etat = a.etat === 'en_cours' || a.etat === 'connexion' ? 'fini' : a.sortant ? 'annule' : 'refuse';
    await sb().from('appels').update({ etat, fini_le: new Date().toISOString() }).eq('id', a.id);
    // Raccroché avant qu'il décroche : son iPhone arrête de sonner
    if (a.sortant && a.etat === 'sonne_sortant') sonnerChezLautre(a.id, true);
  }
  if (N()) natif((n) => n.finir(a.id, raison));
  else { try { InCallManager.stopRingtone(); InCallManager.stopRingback(); InCallManager.stop(); } catch { /* rien */ } }
  micro?.getTracks().forEach((t) => t.stop());
  micro = null;
  try { pc?.close(); } catch { /* rien */ }
  pc = null;
  candidatsEnAttente = [];
  if (canal) { void sb().removeChannel(canal); canal = null; }
  if (suiviLigne) { void sb().removeChannel(suiviLigne); suiviLigne = null; }
  publier({ etat: 'fini', raison, moiUrl: undefined, autreUrl: undefined });
  // L'écran montre « Appel terminé » un instant, puis tout s'efface
  setTimeout(() => { if (courant?.id === a.id) { courant = null; publier(); } }, 1800);
}

export const appelsPossibles = Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * Écoute les appels qui m'arrivent pendant que l'app est ouverte. Canal à part :
 * s'il ne marche pas (table pas encore installée), les messages n'en souffrent pas.
 */
export function ecouterAppelsEntrants(moiId: string): () => void {
  if (!appelsPossibles) return () => undefined;
  const ch = sb().channel(`appels_pour_${moiId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'appels', filter: `appele=eq.${moiId}` }, (p) => {
      const l = p.new as { id: string; conversation_id: string; appelant: string; etat: string };
      if (l.etat === 'sonne') void appelEntrant(l.id, l.conversation_id, l.appelant);
    })
    .subscribe();
  const arreterNatif = ecouterEcranAppel();
  return () => { void sb().removeChannel(ch); arreterNatif(); };
}

/* ------------------------------------------------------------------ l'écran d'appel de l'iPhone */

/** Ce que la personne fait sur l'écran d'appel de l'iPhone (décrocher, raccrocher, couper le micro) */
async function surEvenementNatif(nom: string, e: InfosAppelNatif): Promise<void> {
  const id = e.appel;
  if (!id) return;
  if (nom === 'entrant') {
    if (e.conv && e.autre) await appelEntrant(id, e.conv, e.autre, true);
  } else if (nom === 'repondre') {
    if (courant?.id !== id && e.conv && e.autre) await appelEntrant(id, e.conv, e.autre, true);
    if (courant?.id === id) await decrocher();
    else natif((n) => n.finir(id, 'raccroche'));
  } else if (nom === 'raccrocher') {
    if (courant?.id !== id) return;
    if (courant.etat === 'sonne_entrant') await refuser();
    else await raccrocher();
  } else if (nom === 'muet') {
    if (courant?.id === id && courant.muet !== !!e.muet) basculerMuet();
  } else if (nom === 'fin') {
    if (courant?.id === id) await terminer(courant.etat === 'sonne_entrant' ? 'manque' : 'raccroche', false);
  }
}

function ecouterEcranAppel(): () => void {
  const n = N();
  if (!n) return () => undefined;
  const env = __DEV__ ? 'sandbox' : 'production';
  const enregistrer = (j?: string | null) => {
    if (j) void sb().rpc('enregistrer_jeton_voip', { p_jeton: j, p_env: env, p_bundle: 'com.houari.yoroi' }).then(() => undefined, () => undefined);
  };
  // Les actions arrivent une par une, dans l'ordre (décrocher attend que l'appel soit ouvert)
  let file: Promise<void> = Promise.resolve();
  const suivant = (nom: string, e: InfosAppelNatif) => {
    file = file.then(() => surEvenementNatif(nom, e)).catch((err) => { captureException(err); });
  };
  const abos = (['entrant', 'repondre', 'raccrocher', 'muet', 'fin'] as const).map((nom) => n.addListener(nom, (e) => suivant(nom, e)));
  abos.push(n.addListener('jeton', (e) => enregistrer(e.jeton)));
  try { enregistrer(n.jeton()); } catch { /* rien */ }
  // Ce qui s'est passé avant que l'app soit prête (appel décroché depuis l'écran verrouillé)
  try {
    for (const e of n.prendreEnAttente()) {
      if (e.evenement === 'jeton') enregistrer(e.jeton);
      else if (e.evenement) suivant(e.evenement, e);
    }
  } catch { /* rien */ }
  return () => { abos.forEach((a) => a.remove()); };
}

/** Toucher la notification « Appel de X » : l'appel s'ouvre s'il sonne encore */
export async function ouvrirDepuisNotification(id: string): Promise<void> {
  const { data } = await sb().from('appels').select('id, conversation_id, appelant, etat').eq('id', id).maybeSingle();
  const l = data as { id: string; conversation_id: string; appelant: string; etat: string } | null;
  if (l?.etat === 'sonne') await appelEntrant(l.id, l.conversation_id, l.appelant);
}
