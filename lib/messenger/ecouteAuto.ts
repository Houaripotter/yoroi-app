/**
 * lib/messenger/ecouteAuto.ts : « Afficher ce que j'écoute automatiquement » (14 novembre 2026)
 *
 * Désactivé par défaut, gardé dans le téléphone. Une fois activé :
 *  · iPhone : le morceau en cours dans l'appli Musique d'Apple ;
 *  · Android : le morceau en cours de n'importe quelle appli de musique.
 * Le champ « ecoute » du profil se remplit tout seul et se vide quand la
 * musique s'arrête. Au plus une écriture toutes les 30 secondes vers le
 * serveur, sauf quand le morceau change.
 */
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Yoroi Chat : le module natif « j'écoute » de YOROI n'est pas dans YOROI, l'écoute partagée est coupée.
type AccesMusique = 'ok' | 'refuse' | 'a_demander';
type Morceau = { titre: string; artiste: string; enLecture: boolean };
const InroMusique = null as null | { acces(): AccesMusique; demanderAcces(): Promise<AccesMusique>; ouvrirReglages(): boolean; [k: string]: any };
export type { AccesMusique, Morceau };
import * as api from './api';

const CLE = 'inro_messenger_ecoute_auto';
const ECART_MS = 30 * 1000;

/** Le téléphone sait lire la musique en cours (pas sur le web ni dans un build sans le module) */
export const ecouteAutoPossible = Platform.OS !== 'web' && !!InroMusique;

let actif = false;
let charge = false;
const abonnes = new Set<(v: boolean) => void>();

export async function lireEcouteAuto(): Promise<boolean> {
  if (!charge) {
    charge = true;
    try { actif = (await AsyncStorage.getItem(CLE)) === '1'; } catch { actif = false; }
  }
  return actif && ecouteAutoPossible;
}

export async function reglerEcouteAuto(v: boolean): Promise<void> {
  actif = v;
  charge = true;
  abonnes.forEach((f) => f(v));
  try { await AsyncStorage.setItem(CLE, v ? '1' : '0'); } catch {}
}

export function surChangementReglage(f: (v: boolean) => void): () => void {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}

export function accesMusique(): AccesMusique {
  try { return InroMusique?.acces() ?? 'refuse'; } catch { return 'refuse'; }
}

export async function demanderAccesMusique(): Promise<AccesMusique> {
  try { return (await InroMusique?.demanderAcces()) ?? 'refuse'; } catch { return 'refuse'; }
}

export function ouvrirReglagesMusique(): boolean {
  try { return InroMusique?.ouvrirReglages() ?? false; } catch { return false; }
}

/** « Artiste : Titre », 80 caractères au plus ; vide si rien ne joue */
export function texteDe(m: Morceau | null | undefined): string {
  if (!m || !m.enLecture || !m.titre) return '';
  const t = m.artiste ? `${m.artiste} : ${m.titre}` : m.titre;
  return t.replace(/\s+/g, ' ').trim().slice(0, 80);
}

/**
 * Suit la musique et écrit dans le profil. onEcrit reçoit chaque texte envoyé
 * (pour mettre à jour l'écran sans attendre le serveur). Renvoie de quoi arrêter.
 */
export function suivreMusique(onEcrit: (texte: string) => void, actuel: string): () => void {
  const mod = InroMusique;
  if (!mod) return () => undefined;
  let envoye = actuel;
  let dernierEnvoi = 0;
  let attente: ReturnType<typeof setTimeout> | null = null;
  let voulu = actuel;
  let fini = false;

  const ecrire = (t: string) => {
    if (fini || t === envoye) return;
    envoye = t;
    dernierEnvoi = Date.now();
    onEcrit(t);
    void api.majEcoute(t).catch(() => { envoye = ''; });
  };

  const proposer = (t: string) => {
    voulu = t;
    if (t === envoye) return;
    if (attente) { clearTimeout(attente); attente = null; }
    // un nouveau morceau part tout de suite ; une pause, une reprise ou un arrêt attend 30 secondes
    const nouveauMorceau = t !== '' && t !== envoye;
    const reste = dernierEnvoi + ECART_MS - Date.now();
    if (nouveauMorceau || reste <= 0) { ecrire(t); return; }
    attente = setTimeout(() => { attente = null; ecrire(voulu); }, reste);
  };

  const relire = () => {
    try { proposer(texteDe(mod.morceauEnCours())); } catch {}
  };

  try { mod.demarrer(); } catch {}
  const sub = mod.addListener('morceau', (m: unknown) => proposer(texteDe(m as Morceau)));
  // iPhone : rien n'arrive quand YOROI est fermé, on relit en revenant dans l'app
  const app = AppState.addEventListener('change', (e) => { if (e === 'active') { try { mod.demarrer(); } catch {} relire(); } });
  relire();

  return () => {
    fini = true;
    if (attente) clearTimeout(attente);
    sub.remove();
    app.remove();
    try { mod.arreter(); } catch {}
  };
}
