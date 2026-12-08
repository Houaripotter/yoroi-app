/**
 * Coach vocal : joue la phrase dans les écouteurs, avec expo-audio (la même bibliothèque que la visite guidée,
 * components/yoroi/v2/tour/VisiteGuidee.tsx).
 *
 * Ta musique (Spotify, Musique) baisse le temps de la phrase puis remonte :
 *  - avant la phrase, le mode audio passe en duckOthers (iOS : catégorie playback avec duckOthers ;
 *    Android : focus audio GAIN_TRANSIENT_MAY_DUCK) ;
 *  - à la fin, expo-audio rend la main lui même (iOS : session désactivée avec notifyOthersOnDeactivation ;
 *    Android : focus audio rendu), et le mode revient à mixWithOthers, celui des autres sons de l'app
 *    (lib/sounds.ts) : un bip de chrono ne baisse jamais ta musique.
 * Une phrase à la fois : si une phrase est déjà en cours, la nouvelle est ignorée. direSuite enchaîne plusieurs
 * phrases (la voix de Houari après une série) ; coupée en route, la suite est oubliée.
 * Voix en français et en anglais (7 décembre 2026 : voix anglaise Melissa, VoiceStudio) : les écrans donnent
 * l'id français (cv_fr_..., hv_fr_...), idLangue le change en _en_ quand l'app est en anglais.
 * 8 décembre 2026 : espagnol, italien, allemand et japonais prévus (LANGUES_COACH), même règle d'id. Dans une autre langue, ou
 * sans fichier pour la phrase, le coach se tait.
 * Tout est protégé : une erreur audio ne casse jamais la séance.
 * 17 novembre 2026 (Houari : « les séances me coupent la musique ») : quand la phrase était coupée par le garde fou
 * des 9 s ou par taire() sans finir d'elle même, le lecteur était libéré sans pause : la session iOS restait active
 * en duckOthers et ta musique restait basse. Le lecteur passe maintenant en pause avant d'être libéré, ce qui
 * désactive la session (notifyOthersOnDeactivation) et rend le focus audio Android : ta musique remonte.
 * Les deux modes donnent tous leurs champs (lib/v2/sons/sessionAudio.ts).
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { LANG } from '@/lib/i18n/tr';
import { fichierPhrase } from './sons';
import { MODE_SON_COURT, MODE_SON_LONG } from '@/lib/v2/sons/sessionAudio';

const MODE_PAROLE = MODE_SON_COURT;
const MODE_NORMAL = MODE_SON_LONG;
/** au delà, la phrase est coupée et la musique remonte quoi qu'il arrive */
const DUREE_MAX_MS = 9000;

let enCours: AudioPlayer | null = null;
/** 7 décembre 2026 : les phrases qui suivent celle en cours (direSuite), dites seulement si elle va au bout */
let suite: string[] = [];
/** le petit silence entre deux phrases enchaînées */
const PAUSE_ENTRE_MS = 350;
let garde: ReturnType<typeof setTimeout> | null = null;
/** relecture du 7 décembre : la pause avant la phrase suivante, annulée par taire() et par une nouvelle phrase */
let enchainement: ReturnType<typeof setTimeout> | null = null;
function annulerEnchainement(): void {
  if (enchainement) {
    clearTimeout(enchainement);
    enchainement = null;
  }
}

/**
 * Les langues où le coach peut avoir une voix (8 décembre 2026, Houari : voix VoiceStudio en espagnol, italien,
 * allemand, japonais). Une phrase n'est dite que si son fichier existe dans la langue de l'app (peutDire) :
 * tant qu'une langue n'a pas ses fichiers, le coach s'y tait, comme avant.
 */
export const LANGUES_COACH = ['fr', 'en', 'es', 'it', 'de', 'ja'] as const;
function langueParlee(): boolean {
  return (LANGUES_COACH as readonly string[]).includes(LANG);
}

/** L'id de la phrase dans la langue de l'app : cv_fr_x devient cv_en_x en anglais, cv_es_x en espagnol, etc. */
export function idLangue(id: string): string {
  return LANG === 'fr' ? id : id.replace('_fr_', `_${LANG}_`);
}

/** La voix existe pour cette phrase, dans la langue de l'app */
export function peutDire(id: string): boolean {
  return langueParlee() && fichierPhrase(idLangue(id)) !== null;
}

export function parle(): boolean {
  return enCours !== null;
}

function finir(p: AudioPlayer | null): void {
  suite = [];
  if (garde) {
    clearTimeout(garde);
    garde = null;
  }
  if (p && enCours === p) enCours = null;
  try {
    // la pause rend la session audio : sans elle, ta musique pouvait rester basse
    p?.pause();
  } catch {
    // deja arrete
  }
  try {
    p?.remove();
  } catch {
    // deja libere
  }
  setAudioModeAsync(MODE_NORMAL).catch(() => undefined);
}

/** Dit la phrase. Sans fichier (ou hors français et anglais) : rien, en silence */
export async function dire(id: string | null | undefined): Promise<void> {
  if (!id || enCours) return;
  if (!langueParlee()) return;
  const fichier = fichierPhrase(idLangue(id));
  // pas de voix du téléphone en secours : expo-speech n'est pas installé dans l'app
  if (fichier === null) return;
  let p: AudioPlayer | null = null;
  try {
    await setAudioModeAsync(MODE_PAROLE).catch(() => undefined);
    p = createAudioPlayer(fichier);
    enCours = p;
    const lecteur = p;
    lecteur.addListener('playbackStatusUpdate', (st) => {
      if (!st.didJustFinish) return;
      const reste = suite;
      finir(lecteur);
      if (reste.length) {
        annulerEnchainement();
        enchainement = setTimeout(() => { enchainement = null; void direSuite(reste); }, PAUSE_ENTRE_MS);
      }
    });
    garde = setTimeout(() => finir(lecteur), DUREE_MAX_MS);
    lecteur.volume = 1;
    lecteur.play();
  } catch {
    finir(p);
  }
}

/** Dit plusieurs phrases à la suite. Si une phrase est déjà en cours, rien. Une phrase sans fichier est sautée */
export async function direSuite(ids: readonly string[]): Promise<void> {
  annulerEnchainement();
  if (enCours || !langueParlee()) return;
  const dispo = ids.map(idLangue).filter((id) => fichierPhrase(id) !== null);
  if (!dispo.length) return;
  await dire(dispo[0]);
  // dire() a lancé la phrase : la suite attend qu'elle finisse d'elle même (coupée, la suite est oubliée)
  if (enCours) suite = dispo.slice(1);
}

/** Coupe la phrase en cours (séance fermée, coach coupé) */
export function taire(): void {
  suite = [];
  annulerEnchainement();
  if (!enCours) return;
  const p = enCours;
  try {
    p.pause();
  } catch {
    // rien
  }
  finir(p);
}
