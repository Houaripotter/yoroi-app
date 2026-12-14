/**
 * lib/messenger/MessengerContext.tsx : l'état de la messagerie pendant qu'on y est
 *
 * Monté à la racine de l'app (app/_layout.tsx), pour les petites fenêtres et le
 * wizz partout. Si la messagerie n'est pas configurée ou qu'on n'est pas
 * connecté, rien n'est chargé et le reste de YOROI marche hors ligne comme avant.
 * Pendant le mode ACR : ni son, ni vibration, ni petite fenêtre (16 novembre 2026).
 *
 * - la session et mon profil ;
 * - mes conversations, mes contacts, mes demandes, rafraîchis en direct ;
 * - la présence : qui a la messagerie ouverte en ce moment (« X vient de se connecter ») ;
 * - les sons et les petites fenêtres empilées.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, DeviceEventEmitter, Platform, Vibration } from 'react-native';
import { alerteActive, chargerReglagesAlertes } from './reglagesAlertes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { messagerieConfiguree, sb } from './client';
import * as api from './api';
import { envoyerLocauxDus } from './programmes';
import * as Chiffre from './chiffrement/messagerie';
import * as Appels from './appels/appel';
import { jouer, sonDe } from './sons';
import { enregistrerAppareil, useOuvertureNotifMessages } from './push';
import { accesMusique, lireEcouteAuto, suivreMusique, surChangementReglage } from './ecouteAuto';
import type { ConvListe, Demande, InvitationGroupe, Message, Presence, Profil, StatutId } from './types';
import { usePanic } from '@/context/PanicContext';
import { tOutsideReact as tr } from '@/utils/i18n';
import { aTraduire } from '@/lib/i18n/marqueur';

export type Toast = { id: string; titre: string; texte: string; image?: string; conv?: string; wizz?: boolean };

/** 14 novembre 2026 : la conversation affichée à l'écran, pour ne pas annoncer ses propres messages */
let convAffichee: string | null = null;
export function noterConvAffichee(id: string | null) { convAffichee = id; }

/** Occupé ou au déchoc : pas de son. Au déchoc : pas de petite fenêtre non plus (15 novembre 2026) */
/** 14 novembre 2026 : prévenir ceux qui l'ont demandé que j'ouvre YOROI, au plus toutes les 10 minutes de mon côté */
let derniereAnnonce = 0;
function annoncer(visible: boolean) {
  if (!visible || Date.now() - derniereAnnonce < 10 * 60 * 1000) return;
  derniereAnnonce = Date.now();
  void api.annoncerConnexion().catch(() => undefined);
}
const enSilence = (statut?: string) => statut === 'occupe' || statut === 'au_dechoc';

/** Le début d'un message, lisible dans une petite fenêtre (codes d'émoticônes retirés) */
function apercu(m: Message): string {
  switch (m.type) {
    case 'wizz': return tr('t’a envoyé un wizz !');
    case 'photo': return tr('a envoyé une photo');
    case 'fichier': return tr('a envoyé un fichier');
    case 'vocal': return tr('a envoyé un message vocal');
    case 'dessin': return tr('a envoyé un dessin');
    case 'jeu': return tr('joue avec toi');
    // 16 novembre 2026 : une fiche de YOROI (médicament, dilution...) ou un planning
    case 'fiche': {
      const titre = (m.donnees as { partage?: { titre?: unknown } } | null)?.partage?.titre;
      return typeof titre === 'string' ? `${tr('t’envoie une fiche :')} ${titre.slice(0, 50)}` : `${tr('t’envoie :')} ${(m.corps || '').slice(0, 50)}`;
    }
    default: {
      const t = (m.corps || '').replace(/:[a-z0-9_]+:/gi, '').replace(/\s+/g, ' ').trim();
      return t ? `${tr('dit :')} ${t.length > 40 ? `${t.slice(0, 40)}…` : t}` : tr('a envoyé un message');
    }
  }
}

/** Combien de temps quelqu'un parti en arrière-plan reste « Absent » avant de passer « Hors ligne » */
export const ABSENT_APRES_DEPART_MS = 10 * 60 * 1000;
/** Nombre maximum de contacts dont on suit la présence en direct (limite de Supabase : 100 canaux) */
const MAX_CANAUX_PRESENCE = 90;
/** La dernière annonce « vient de se connecter », par contact */
const dernieresConnexions: Record<string, number> = {};
/** La dernière annonce « vient de se déconnecter », par contact */
const dernieresDeconnexions: Record<string, number> = {};
/** Au bout de combien de temps sans rien toucher on passe « Absent » tout seul */
export const INACTIF_AVANT_ABSENT_MS = 5 * 60 * 1000;

type MetaPresence = { mobile?: boolean; depuis?: number; statut?: StatutId; absent?: boolean };

/** La dernière fois qu'on a touché la messagerie ou écrit, pour le passage automatique en Absent */
let derniereActivite = Date.now();
const surActivite = new Set<() => void>();
export function noterActivite() {
  const avant = derniereActivite;
  derniereActivite = Date.now();
  // de retour après une absence : on prévient tout de suite, sans attendre la prochaine vérification
  if (derniereActivite - avant >= INACTIF_AVANT_ABSENT_MS) surActivite.forEach((f) => f());
}
function ecouterActivite(f: () => void) { surActivite.add(f); return () => { surActivite.delete(f); }; }

type Etat = {
  configuree: boolean;
  pret: boolean;
  connecte: boolean;
  moi: Profil | null;
  convs: ConvListe[];
  contacts: (Profil & { categorie: string })[];
  demandes: (Demande & { profil?: Profil })[];
  /** 16 novembre 2026 : invitations à rejoindre un groupe, avec le profil de celui qui invite */
  invitationsGroupe: (InvitationGroupe & { profil?: Profil })[];
  presence: Record<string, Presence>;
  /** 15 novembre 2026 : contacts hors ligne qui reçoivent quand même les notifications (« Sur mobile ») */
  joignables: string[];
  toasts: Toast[];
  /** le dernier wizz reçu (la conversation ouverte tremble) */
  wizz: { conv: string; le: number } | null;
  rafraichir: () => Promise<void>;
  setMoi: (p: Profil | null) => void;
  fermerToast: (id: string) => void;
  /** une petite fenêtre en bas à droite, avec le son de connexion */
  annoncer: (t: Omit<Toast, 'id'>) => void;
  /** 14 novembre 2026 : pour tester, le robot se déconnecte puis se reconnecte (petite fenêtre et son) */
  simulerConnexion: () => void;
  /** 14 novembre 2026 : mode test, des connexions et des messages inventés toutes les 5 secondes */
  simulation: boolean;
  basculerSimulation: () => void;
  /** 15 novembre 2026 : messages inventés par le mode test, comptés comme non lus jusqu'à l'ouverture de la messagerie */
  nonLusSimules: number;
  /** 15 novembre 2026 : bouton de test (version de développement seulement) */
  tester: (quoi: 'connexion' | 'plusieurs' | 'beaucoup' | 'message' | 'messages' | 'melange' | 'wizz' | 'effacer') => void;
};

const Ctx = createContext<Etat | null>(null);

/** 15 novembre 2026 : pour l'accueil et la barre d'onglets, sans erreur si la messagerie n'est pas montée */
export function useMessengerSiDispo(): Etat | null {
  return useContext(Ctx);
}

/** 20 novembre 2026 (Houari) : mode créateur, un écran voit une messagerie arrangée (par exemple celle d'un nouveau compte) */
export function ApercuMessenger({ valeur, children }: { valeur: Etat; children: React.ReactNode }) {
  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}

export function useMessenger(): Etat {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMessenger hors de MessengerProvider');
  return v;
}

export function MessengerProvider({ children }: { children: React.ReactNode }) {
  const [pret, setPret] = useState(!messagerieConfiguree);
  const [connecte, setConnecte] = useState(false);
  const [moi, setMoi] = useState<Profil | null>(null);
  const [convs, setConvs] = useState<ConvListe[]>([]);
  const convsRef = useRef<ConvListe[]>([]);
  convsRef.current = convs;
  const [contacts, setContacts] = useState<(Profil & { categorie: string })[]>([]);
  const [demandes, setDemandes] = useState<(Demande & { profil?: Profil })[]>([]);
  const [invitationsGroupe, setInvitationsGroupe] = useState<(InvitationGroupe & { profil?: Profil })[]>([]);
  const [presence, setPresence] = useState<Record<string, Presence>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [joignables, setJoignables] = useState<string[]>([]);
  const [wizz, setWizz] = useState<Etat['wizz']>(null);
  const contactsRef = useRef<Record<string, Profil>>({});
  const moiRef = useRef<Profil | null>(null);
  moiRef.current = moi;
  // 16 novembre 2026 : en plein ACR, la messagerie se tait (ni son, ni vibration)
  const { isPanicOpen, isPanicActive } = usePanic();
  const acrRef = useRef(false);
  acrRef.current = isPanicOpen || isPanicActive;

  useEffect(() => { void chargerReglagesAlertes(); }, []);
  const toast = useCallback((t: Omit<Toast, 'id'>) => {
    // 15 novembre 2026 (Houari) : réglage « Petites fenêtres » dans le profil
    if (!alerteActive('fenetres')) return;
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((l) => [...l.slice(-3), { ...t, id }]);
    // 15 novembre 2026 (Houari) : elles restent 6 secondes, la croix les ferme avant
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 6000);
  }, []);

  const faireRafraichir = useCallback(async () => {
    if (!messagerieConfiguree) return;
    try {
      const id = await api.monId();
      setConnecte(!!id);
      if (!id) { setMoi(null); return; }
      const p = await api.monProfil();
      EQUIPE_ID = await api.compteEquipe().catch(() => EQUIPE_ID);
      // 17 novembre 2026 : savoir si le chiffrement est en service AVANT de brancher le direct
      await Chiffre.chiffrementActif();
      setMoi(p);
      if (!p) return;
      // Ouvre le coffre et la base chiffrée, publie les clés (seulement si le chiffrement est en service)
      await Chiffre.demarrer();
      void import('./medias').then((x) => x.purgerMediasOuverts()).catch(() => undefined);
      const [c, cs, ds, ig] = await Promise.all([api.mesConversations(), api.mesContacts(), api.mesDemandes(), api.mesInvitationsGroupe()]);
      const lesProfils = await api.profils(Array.from(new Set([...cs.map((x) => x.contact), ...ds.map((d) => (d.de === id ? d.pour : d.de)), ...ig.map((x) => x.de)])));
      const parId: Record<string, Profil> = {};
      lesProfils.forEach((x) => { parId[x.id] = x; });
      contactsRef.current = parId;
      setConvs(c);
      setContacts(cs.filter((x) => parId[x.contact]).map((x) => ({ ...parId[x.contact], categorie: x.categorie })));
      setDemandes(ds.map((d) => ({ ...d, profil: parId[d.de === id ? d.pour : d.de] })));
      setInvitationsGroupe(ig.map((x) => ({ ...x, profil: parId[x.de] })));
      // 15 novembre 2026 : qui recevra mes messages par notification même app fermée
      const ids = cs.map((x) => x.contact);
      if (ids.length) {
        const { data: j } = await sb().rpc('joignables', { ids });
        setJoignables(Array.isArray(j) ? (j as unknown[]).map((x) => String(typeof x === 'object' && x ? Object.values(x as object)[0] : x)) : []);
      } else setJoignables([]);
    } catch {
      // pas de réseau : on garde ce qu'on a
    } finally {
      setPret(true);
    }
  }, []);

  // 20 novembre 2026 (Sentry, téléphone de Germain) : la liste se rechargeait plusieurs fois par seconde,
  // chaque événement du direct relançait tout. Désormais un seul rechargement à la fois ; les demandes
  // arrivées pendant ce temps sont regroupées en un seul tour de plus, un quart de seconde après.
  const enCours = useRef<Promise<void> | null>(null);
  const encore = useRef(false);
  const rafraichir = useCallback(async () => {
    if (enCours.current) { encore.current = true; return enCours.current; }
    const tour = (async () => {
      do {
        encore.current = false;
        await faireRafraichir();
        if (encore.current) await new Promise((r) => setTimeout(r, 250));
      } while (encore.current);
    })();
    enCours.current = tour;
    try { await tour; } finally { enCours.current = null; }
  }, [faireRafraichir]);

  // 14 novembre 2026 : notifications des messages, app fermée comprise
  useOuvertureNotifMessages();
  useEffect(() => {
    if (messagerieConfiguree && moi?.id) void enregistrerAppareil(moi.id);
  }, [moi?.id]);

  // 7 décembre 2026 : les notifications de la partie Amis (demandes, j'aime, commentaires), au démarrage
  // et dès que le profil Amis change (pseudo créé, connexion)
  useEffect(() => {
    const lancer = () => void import('@/lib/v2/social/notifications').then((x) => x.enregistrerTelephoneAmis()).catch(() => undefined);
    const minuteur = setTimeout(lancer, 4000);
    const sub = DeviceEventEmitter.addListener('YOROI_CLASSEMENTS_CHANGED', lancer);
    return () => { clearTimeout(minuteur); sub.remove(); };
  }, []);

  // 18 novembre 2026 : les appels qui arrivent pendant que l'app est ouverte
  useEffect(() => {
    if (!messagerieConfiguree || !moi?.id) return;
    return Appels.ecouterAppelsEntrants(moi.id);
  }, [moi?.id]);

  // 18 novembre 2026 : messages chiffrés programmés, envoyés depuis ce téléphone à l'heure choisie
  useEffect(() => {
    if (!messagerieConfiguree || !moi?.id) return;
    const tour = () => { void envoyerLocauxDus((conv, corps, donnees) => api.envoyer(conv, 'texte', corps, donnees)).catch(() => undefined); };
    tour();
    const h = setInterval(tour, 30000);
    const sub = AppState.addEventListener('change', (e) => { if (e === 'active') tour(); });
    return () => { clearInterval(h); sub.remove(); };
  }, [moi?.id]);

  // Session : au démarrage et à chaque connexion ou déconnexion
  useEffect(() => {
    if (!messagerieConfiguree) return;
    void rafraichir();
    const { data } = sb().auth.onAuthStateChange(() => { void rafraichir(); });
    return () => data.subscription.unsubscribe();
  }, [rafraichir]);

  // Temps réel : nouveaux messages, demandes, arrivées dans un groupe
  useEffect(() => {
    if (!messagerieConfiguree || !moi) return;
    const traiter = (m: Message) => {
      if (m.auteur === moiRef.current?.id) { void rafraichir(); return; }
      // 18 novembre 2026 : conversation en sourdine, rien ne sonne ni ne s'affiche, sauf si on me mentionne
      const mentions = Array.isArray(m.donnees?.mentions) ? (m.donnees.mentions as string[]) : [];
      const muette = api.enSourdine(convsRef.current.find((c) => c.id === m.conversation_id)) && !mentions.includes(moiRef.current?.id ?? '');
      if (muette) { void rafraichir(); return; }
      const silence = enSilence(moiRef.current?.statut) || acrRef.current;
      // 15 novembre 2026 (Houari) : un wizz secoue toujours (fenêtre qui tremble, téléphone qui vibre), même en Occupé (sans le son).
      // Seul « Au déchoc » le coupe. Hors de la conversation, c'est la petite fenêtre qui tremble ; un appui ouvre la conversation, qui tremble à son tour.
      if (m.type === 'wizz') {
        if (moiRef.current?.statut !== 'au_dechoc') {
          setWizz({ conv: m.conversation_id, le: Date.now() });
          // la conversation ouverte fait sa propre vibration en tremblant : pas de doublon
          if (Platform.OS !== 'web' && alerteActive('vibration') && !acrRef.current && convAffichee !== m.conversation_id) Vibration.vibrate([0, 500, 100, 500, 100, 500, 100, 500]);
          if (!silence) void jouer('wizz');
        }
      }
      else if (m.type === 'alerte_materiel') void jouer('alerte');
      // 16 novembre 2026 : chaque contact peut avoir son propre son
      else if (m.type !== 'systeme' && m.type !== 'reponse_dispo' && !silence) void (m.auteur ? sonDe(m.auteur) : Promise.resolve('message' as const)).then((s) => jouer(s));
      // 14 novembre 2026 : « X dit : ... » en bas à droite quand la conversation n'est pas à l'écran
      // 15 novembre 2026 (Houari) : en « Occupé », la petite fenêtre s'affiche quand même, sans son. Seul « Au déchoc » coupe tout.
      if (moiRef.current?.statut !== 'au_dechoc' && m.type !== 'systeme' && m.type !== 'reponse_dispo' && convAffichee !== m.conversation_id) {
        const auteur = m.auteur ? contactsRef.current[m.auteur] : undefined;
        toast({ titre: auteur?.pseudo ?? tr('Nouveau message'), texte: apercu(m), image: auteur?.image_perso, conv: m.conversation_id, wizz: m.type === 'wizz' });
      }
      void rafraichir();
    };
    let base = sb()
      .channel('inro_messenger_moi')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => traiter(p.new as Message));
    // 17 novembre 2026 : messages chiffrés. Le serveur ne donne qu'un paquet fermé : on le range,
    // on l'ouvre sur le téléphone, puis toasts, sons et wizz comme pour les autres.
    if (Chiffre.chiffrementActifConnu()) {
      base = base
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages_fermes' }, (p) => {
          const l = p.new as { conversation_id?: string; auteur?: string };
          if (!l.conversation_id) return;
          if (l.auteur === moiRef.current?.id) { void rafraichir(); return; }
          // Les messages ouverts passent par surNouveaux ci dessous, quel que soit l'écran qui les relève
          void Chiffre.recevoir(l.conversation_id, moiRef.current?.duree_messages).then((ms) => { if (!ms.length) void rafraichir(); });
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'cles_envoi' }, () => {
          void Chiffre.recevoirCles(moiRef.current?.duree_messages);
        });
    }
    const finAbonnement = Chiffre.surNouveaux((ms) => ms.forEach(traiter));
    const ch: RealtimeChannel = base
      .on('postgres_changes', { event: '*', schema: 'public', table: 'demandes' }, (p) => {
        // le son seulement pour une nouvelle demande qui m'est adressée
        const d = p.new as { pour?: string; etat?: string } | null;
        if (p.eventType === 'INSERT' && d?.pour === moiRef.current?.id && !enSilence(moiRef.current?.statut) && !acrRef.current) void jouer('invitation');
        void rafraichir();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'membres' }, () => { void rafraichir(); })
      // 16 novembre 2026 : « Veux-tu rejoindre mon groupe ? »
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'invitations_groupe' }, (p) => {
        const d = p.new as { pour?: string; de?: string } | null;
        if (d?.pour === moiRef.current?.id) {
          if (!enSilence(moiRef.current?.statut) && !acrRef.current) void jouer('invitation');
          const qui = d?.de ? contactsRef.current[d.de] : undefined;
          if (moiRef.current?.statut !== 'au_dechoc') toast({ titre: qui?.pseudo ?? tr('Invitation'), texte: tr('t’invite dans un groupe'), image: qui?.image_perso });
        }
        void rafraichir();
      })
      .subscribe();
    return () => { finAbonnement(); void sb().removeChannel(ch); };
  }, [moi?.id, rafraichir]);

  // Présence : je suis là tant que la messagerie est ouverte et l'app au premier plan.
  // 14 novembre 2026 : quand l'app passe en arrière-plan, on reste quelques minutes « Absent »
  // au lieu de disparaître d'un coup, comme à l'époque. Le canal ne dépend plus du statut :
  // changer de statut met à jour la présence sans faire croire aux autres à une nouvelle connexion.
  const canalPresence = useRef<RealtimeChannel | null>(null);
  const abonne = useRef(false);
  /** vrai quand c'est l'app qui m'a passé « Absent » (et pas moi) : elle me remet « En ligne » à mon retour */
  const autoAbsent = useRef(false);
  // 14 novembre 2026 : retenu dans le téléphone, sinon après un redémarrage de l'app on restait « Absent » pour toujours
  const CLE_AUTO_ABSENT = 'inro_messenger_auto_absent';
  const marquerAutoAbsent = (v: boolean) => {
    autoAbsent.current = v;
    void (v ? AsyncStorage.setItem(CLE_AUTO_ABSENT, '1') : AsyncStorage.removeItem(CLE_AUTO_ABSENT)).catch(() => undefined);
  };
  const visible = () => moiRef.current?.statut !== 'hors_ligne' && moiRef.current?.qui_peut_voir !== 'personne';
  const suivre = useCallback((absent: boolean) => {
    const ch = canalPresence.current;
    if (!ch || !abonne.current) return;
    if (!visible()) { void ch.untrack(); return; }
    void ch.track({ mobile: true, depuis: Date.now(), statut: moiRef.current?.statut ?? 'en_ligne', absent });
  }, []);

  // 15 novembre 2026 (sécurité) : avant, un seul canal commun à tous les comptes, où n'importe qui voyait qui est en ligne.
  // Maintenant, chacun annonce sa présence dans SON canal privé « presence:<son id> », et n'écoute que ceux de ses contacts.
  // Le serveur (règles sur realtime.messages, migration 20261115233000) n'ouvre un canal qu'à son propriétaire
  // et à ses contacts réciproques, jamais entre personnes bloquées.
  const idsContacts = useMemo(() => contacts.map((c) => c.id).sort().join(','), [contacts]);

  // Mon canal : j'y annonce ma présence (il ne dépend que de moi, pour ne pas faire croire à une reconnexion)
  useEffect(() => {
    if (!messagerieConfiguree || !moi) return;
    // 16 novembre 2026 : « enabled: true » est indispensable. Sans écouteur de présence sur ce canal,
    // le client ne demandait pas la présence au serveur : track() ne partait jamais et personne ne nous voyait en ligne.
    const ch = sb().channel(`presence:${moi.id}`, { config: { private: true, presence: { key: moi.id, enabled: true } } });
    canalPresence.current = ch;
    ch.subscribe((s) => {
      if (s === 'SUBSCRIBED') { abonne.current = true; suivre(false); annoncer(visible()); }
    });
    const sub = AppState.addEventListener('change', (e) => {
      if (e === 'active') { noterActivite(); suivre(false); annoncer(visible()); }
      else if (visible()) {
        // en arrière-plan : « Absent » pour les autres, et l'heure gardée pour ceux qui ouvriront la messagerie plus tard
        suivre(true);
        void api.noterVu().catch(() => undefined);
      } else void ch.untrack();
    });
    return () => { sub.remove(); abonne.current = false; canalPresence.current = null; void sb().removeChannel(ch); };
  }, [moi?.id, suivre]);

  // Les canaux de mes contacts : je n'écoute qu'eux
  useEffect(() => {
    if (!messagerieConfiguree || !moi?.id) return;
    // 16 novembre 2026 : Supabase accepte au plus 100 canaux par téléphone, on en garde pour le reste
    const ecoutes = (idsContacts ? idsContacts.split(',').filter((x) => x && x !== moi.id) : []).slice(0, MAX_CANAUX_PRESENCE);
    let vivant = true;
    const minuteurs: ReturnType<typeof setTimeout>[] = [];
    /** ceux qui viennent de partir en étant « Absent » : on les garde Absent un moment */
    const partis: Record<string, number> = {};
    const canaux: RealtimeChannel[] = [];
    const lire = () => {
      if (!vivant) return;
      const p: Record<string, Presence> = {};
      const maintenant = Date.now();
      Object.entries(partis).forEach(([id, le]) => {
        if (maintenant - le < ABSENT_APRES_DEPART_MS) p[id] = { id, mobile: true, depuis: le, statut: 'absent', absent: true, parti: le };
        else delete partis[id];
      });
      canaux.forEach((c) => {
        const etat = c.presenceState() as Record<string, MetaPresence[]>;
        Object.entries(etat).forEach(([id, l]) => {
          const x = l[l.length - 1];
          delete partis[id];
          p[id] = { id, mobile: x?.mobile ?? true, depuis: x?.depuis ?? maintenant, statut: x?.statut, absent: !!x?.absent };
        });
      });
      setPresence(p);
    };
    ecoutes.forEach((cid) => {
      const c = sb().channel(`presence:${cid}`, { config: { private: true } });
      // 14 novembre 2026 : les personnes déjà en ligne à l'ouverture ne déclenchent pas de rafale
      let synchro = false;
      c.on('presence', { event: 'sync' }, () => { lire(); synchro = true; })
        .on('presence', { event: 'join' }, ({ key, currentPresences }) => {
          // une mise à jour de statut arrive aussi comme un « join » : seule une vraie arrivée est annoncée
          const dejaLa = (currentPresences?.length ?? 0) > 0;
          const qui = contactsRef.current[key];
          // 16 novembre 2026 : une micro coupure réseau ne relance pas l'annonce, au plus une fois toutes les 10 minutes par contact
          const deja = dernieresConnexions[key] ?? 0;
          // 30 novembre 2026 (Houari) : sur le compte Équipe YOROI, pas d'annonce d'arrivée ni de départ,
          // seulement les messages : tout le monde a l'équipe en contact, ce ne sont pas ses amis
          if (synchro && !dejaLa && qui && key !== moiRef.current?.id && !estEquipe(key) && !estEquipe(moiRef.current?.id) && qui.statut !== 'hors_ligne' && !enSilence(moiRef.current?.statut) && !acrRef.current && Date.now() - deja > 10 * 60 * 1000) {
            dernieresConnexions[key] = Date.now();
            toast({ titre: qui.pseudo, texte: tr('vient de se connecter'), image: qui.image_perso });
            void jouer('connexion');
          }
        })
        .on('presence', { event: 'leave' }, ({ leftPresences, currentPresences, key }) => {
          // parti en arrière-plan (absent) : reste Absent un moment ; parti « hors ligne » exprès : disparaît tout de suite
          const dernier = (leftPresences as unknown as MetaPresence[] | undefined)?.slice(-1)[0];
          if ((currentPresences?.length ?? 0) === 0 && dernier?.absent) {
            partis[key] = Date.now();
            minuteurs.push(setTimeout(lire, ABSENT_APRES_DEPART_MS + 1000));
          }
          // 16 novembre 2026 (Houari) : passer « Hors ligne » ou se déconnecter prévient aussi les contacts.
          // Partir en arrière plan (absent) ne compte pas : on reste « Absent » un moment.
          else if ((currentPresences?.length ?? 0) === 0 && synchro && dernier && !dernier.absent) {
            const qui = contactsRef.current[key];
            const deja = dernieresDeconnexions[key] ?? 0;
            if (qui && key !== moiRef.current?.id && !estEquipe(key) && !estEquipe(moiRef.current?.id) && moiRef.current?.statut !== 'au_dechoc' && !acrRef.current && Date.now() - deja > 10 * 60 * 1000) {
              dernieresDeconnexions[key] = Date.now();
              toast({ titre: qui.pseudo, texte: tr('vient de se déconnecter'), image: qui.image_perso });
            }
          }
          lire();
        })
        .subscribe();
      canaux.push(c);
    });
    if (ecoutes.length === 0) setPresence({});
    return () => { vivant = false; minuteurs.forEach(clearTimeout); canaux.forEach((c) => { void sb().removeChannel(c); }); };
  }, [moi?.id, idsContacts, toast]);

  // Un changement de statut ou de « Qui peut me voir » met à jour la présence sur place
  useEffect(() => { suivre(false); }, [moi?.statut, moi?.qui_peut_voir, suivre]);

  // 14 novembre 2026 : « Absent » tout seul après quelques minutes sans rien toucher, si j'étais En ligne
  useEffect(() => {
    if (!messagerieConfiguree || !moi?.id) return;
    void AsyncStorage.getItem(CLE_AUTO_ABSENT).then((v) => { if (v === '1') { autoAbsent.current = true; verifier(); } }).catch(() => undefined);
    const verifier = () => {
      const p = moiRef.current;
      if (!p) return;
      const inactif = Date.now() - derniereActivite >= INACTIF_AVANT_ABSENT_MS;
      if (inactif && p.statut === 'en_ligne') {
        marquerAutoAbsent(true);
        setMoi({ ...p, statut: 'absent' });
        void api.majStatut('absent').catch(() => undefined);
      } else if (!inactif && autoAbsent.current && p.statut === 'absent') {
        marquerAutoAbsent(false);
        setMoi({ ...p, statut: 'en_ligne' });
        void api.majStatut('en_ligne').catch(() => undefined);
      } else if (p.statut !== 'absent' && autoAbsent.current) marquerAutoAbsent(false);
    };
    const t = setInterval(verifier, 20000);
    const desabonner = ecouterActivite(verifier);
    return () => { clearInterval(t); desabonner(); };
  }, [moi?.id]);

  // 17 novembre 2026 (Houari) : le robot ne « se connecte » plus tout seul à l'ouverture.
  // Il est toujours en ligne ; le bouton de test (mode créateur) rejoue l'arrivée quand on veut la voir.

  // 14 novembre 2026 (Houari) : mode test pour voir les petites fenêtres en naviguant.
  // Toutes les 5 secondes : une connexion, parfois plusieurs d'un coup, ou un message reçu.
  // Rien n'est écrit en base : ce sont seulement les petites fenêtres et les sons.
  const [simulation, setSimulation] = useState(false);
  const [nonLusSimules, setNonLusSimules] = useState(0);
  // on ouvre la messagerie : les messages inventés sont « lus »
  const chemin = usePathname();
  useEffect(() => { if (chemin.startsWith('/messenger')) setNonLusSimules(0); }, [chemin]);
  useEffect(() => { if (!simulation) setNonLusSimules(0); }, [simulation]);
  useEffect(() => {
    if (!simulation) return;
    const NOMS = [aTraduire('Léa, IDE réa'), 'Karim, ambulancier', aTraduire('Sophie, AS nuit'), 'Dr Martin', 'Julie, IBODE', aTraduire('Yanis, ESI 2e année'), aTraduire('Nadia, cadre de santé'), 'Tom, SMUR'];
    const MOTS = ['Tu prends ma garde samedi ?', 'Pause café dans 5 min', 'Le chariot d’urgence est vérifié', 'T’as vu le planning de décembre ?', 'Je suis au déchoc, je te rappelle', 'Merci pour hier soir !', 'On mange ensemble ?'];
    const hasard = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
    const robotConv = convs.find((c) => c.autre?.id === ROBOT_ID)?.id;
    let k = 0;
    const t = setInterval(() => {
      k += 1;
      const tirage = Math.random();
      if (tirage < 0.4) {
        const qui = hasard(NOMS);
        toast({ titre: qui, texte: hasard(MOTS), conv: robotConv });
        setNonLusSimules((n) => n + 1);
        void jouer('message');
      } else if (tirage < 0.7) {
        const n = 2 + Math.floor(Math.random() * 2);
        const pris = [...NOMS].sort(() => Math.random() - 0.5).slice(0, n);
        pris.forEach((qui, i) => setTimeout(() => toast({ titre: qui, texte: tr('vient de se connecter') }), i * 350));
        void jouer('connexion');
      } else {
        toast({ titre: k % 2 ? hasard(NOMS) : (contactsRef.current[ROBOT_ID]?.pseudo ?? tr('Le BG des robots')), texte: tr('vient de se connecter'), image: k % 2 ? undefined : contactsRef.current[ROBOT_ID]?.image_perso });
        void jouer('connexion');
      }
    }, 5000);
    return () => clearInterval(t);
  }, [simulation, convs, toast]);

  // 14 novembre 2026 : « J'écoute » rempli tout seul, seulement si la personne l'a activé
  useEffect(() => {
    if (!messagerieConfiguree || !moi?.id) return;
    let arret: (() => void) | null = null;
    const appliquer = (on: boolean) => {
      arret?.();
      arret = null;
      if (!on || accesMusique() !== 'ok') return;
      arret = suivreMusique((t) => setMoi((p) => (p ? { ...p, ecoute: t } : p)), moiRef.current?.ecoute ?? '');
    };
    let vivant = true;
    void lireEcouteAuto().then((on) => { if (vivant) appliquer(on); });
    const desabonner = surChangementReglage(appliquer);
    return () => { vivant = false; desabonner(); arret?.(); };
  }, [moi?.id]);

  const valeur = useMemo<Etat>(() => ({
    configuree: messagerieConfiguree,
    pret,
    connecte,
    moi,
    convs,
    contacts,
    demandes,
    invitationsGroupe,
    presence,
    joignables,
    toasts,
    wizz,
    rafraichir,
    setMoi,
    fermerToast: (id) => setToasts((l) => l.filter((x) => x.id !== id)),
    annoncer: (t) => { toast(t); void jouer('connexion'); },
    simulation,
    basculerSimulation: () => setSimulation((v) => !v),
    nonLusSimules,
    tester: (quoi) => {
      const NOMS = [aTraduire('Léa, IDE réa'), 'Karim, ambulancier', aTraduire('Sophie, AS nuit'), 'Dr Martin', 'Julie, IBODE', aTraduire('Yanis, ESI 2e année')];
      const MOTS = ['Tu prends ma garde samedi ?', 'Pause café dans 5 min', 'T’as vu le planning de décembre ?', 'Merci pour hier soir !'];
      const h = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
      if (quoi === 'effacer') { setNonLusSimules(0); setToasts([]); return; }
      const robotConv = convs.find((c) => c.autre?.id === ROBOT_ID)?.id;
      const unMessage = () => { toast({ titre: h(NOMS), texte: `dit : ${h(MOTS)}`, conv: robotConv }); setNonLusSimules((n) => n + 1); void jouer('message'); };
      if (quoi === 'message') { unMessage(); return; }
      // 15 novembre 2026 : tester le wizz reçu (toute l'app tremble, le téléphone vibre)
      if (quoi === 'wizz') {
        setWizz({ conv: robotConv ?? 'test', le: Date.now() });
        if (Platform.OS !== 'web' && alerteActive('vibration')) Vibration.vibrate([0, 500, 100, 500, 100, 500, 100, 500]);
        void jouer('wizz');
        toast({ titre: h(NOMS), texte: 't’a envoyé un wizz !', conv: robotConv, wizz: true });
        return;
      }
      // 15 novembre 2026 : plusieurs messages d'affilée, puis un mélange connexions et messages
      if (quoi === 'messages') { [0, 1, 2].forEach((i) => setTimeout(unMessage, i * 700)); return; }
      if (quoi === 'melange') {
        [0, 1, 2, 3].forEach((i) => setTimeout(() => {
          if (i % 2) unMessage();
          else { toast({ titre: h(NOMS), texte: tr('vient de se connecter') }); void jouer('connexion'); }
        }, i * 700));
        return;
      }
      const n = quoi === 'beaucoup' ? 4 : quoi === 'plusieurs' ? 3 : 1;
      [...NOMS].sort(() => Math.random() - 0.5).slice(0, n).forEach((qui, i) => setTimeout(() => toast({ titre: qui, texte: tr('vient de se connecter') }), i * 350));
      void jouer('connexion');
    },
    simulerConnexion: () => {
      robotLa = false;
      setPresence((x) => ({ ...x }));
      setTimeout(() => {
        robotLa = true;
        setPresence((x) => ({ ...x }));
        const r = contactsRef.current[ROBOT_ID];
        toast({ titre: r?.pseudo ?? tr('Le BG des robots'), texte: tr('vient de se connecter'), image: r?.image_perso });
        void jouer('connexion');
      }, 2500);
    },
  }), [pret, connecte, moi, convs, contacts, demandes, invitationsGroupe, presence, joignables, toasts, wizz, rafraichir, toast, simulation, nonLusSimules]);

  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}

/** Le robot de test (code ami ROBOT1) : il ne se connecte jamais mais répond toujours */
export const ROBOT_ID = '00000000-0000-4000-8000-00000000b075';
/** 14 novembre 2026 : le robot est hors ligne à l'ouverture, puis « se connecte » (voir MessengerProvider) */
// 17 novembre 2026 (Houari) : le robot est toujours là, sans annonce. Seul le bouton de test (mode créateur)
// le fait partir puis « se connecter » avec la petite fenêtre et le son.
let robotLa = true;
// 17 novembre 2026 (Houari) : le compte Équipe YOROI apparaît toujours en ligne, et personne ne voit
// quand il se connecte ou se déconnecte.
let EQUIPE_ID: string | null = null;
const estEquipe = (id: string | undefined | null) => !!id && id === EQUIPE_ID;

/**
 * En ligne pour les autres : messagerie ouverte et statut qui n'est pas « hors ligne ».
 * 14 novembre 2026 : compte aussi comme là, en « Absent », quelqu'un parti en arrière-plan depuis peu.
 * Jamais quelqu'un qui a choisi « Apparaître hors ligne » ou « Qui peut me voir : Personne ».
 */
export function enLigne(p: Profil | undefined, presence: Record<string, Presence>): boolean {
  if (p?.id === ROBOT_ID) return robotLa;
  if (estEquipe(p?.id)) return true;
  if (!p || p.statut === 'hors_ligne') return false;
  if (presence[p.id]) return true;
  return absentRecemment(p);
}

/** Parti depuis peu d'après la dernière heure vue en base (pour ceux qu'on n'a pas vus partir en direct) */
function absentRecemment(p: Profil): boolean {
  if (p.qui_peut_voir === 'personne' || p.statut === 'hors_ligne' || !p.vu_le) return false;
  const ecart = Date.now() - new Date(p.vu_le).getTime();
  return ecart >= 0 && ecart < ABSENT_APRES_DEPART_MS;
}

/** Le statut à afficher pour quelqu'un : celui de sa présence en direct, « Absent » s'il est parti depuis peu */
export function statutDe(p: Profil | undefined, presence: Record<string, Presence>): StatutId {
  if (!p) return 'hors_ligne';
  if (estEquipe(p.id)) return 'en_ligne';
  if (!enLigne(p, presence)) return 'hors_ligne';
  const x = presence[p.id];
  if (!x) return p.id === ROBOT_ID ? p.statut : 'absent';
  if (x.absent) return 'absent';
  return x.statut ?? p.statut;
}
