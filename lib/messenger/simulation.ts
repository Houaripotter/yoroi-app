/**
 * lib/messenger/simulation.ts : fausses connexions pour le Studio
 *
 * 14 novembre 2026 (Houari) : tester la petite fenêtre « vient de se connecter »
 * et son son, sur le simulateur, sans second téléphone. Rien ne part sur le
 * serveur : seule la fenêtre locale s'affiche.
 */
import { IMAGES_PERSO } from './statuts';

type Annonce = (t: { titre: string; texte: string; image?: string }) => void;

const PSEUDOS = ['Léa ✿', 'Thomas', 'Inès de garde', 'Karim SMUR', 'Julie ★', 'Nico réa', 'Sarah', 'Mehdi bloc'];
let minuteur: ReturnType<typeof setInterval> | null = null;

const auHasard = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];

/** Une fausse connexion, tout de suite */
export function simulerConnexion(annoncer: Annonce): void {
  annoncer({ titre: auHasard(PSEUDOS), texte: 'vient de se connecter', image: auHasard(IMAGES_PERSO) });
}

/** Une fausse connexion toutes les 8 secondes, partout dans l'app, jusqu'à l'arrêt */
export function simulerEnBoucle(annoncer: Annonce, on: boolean): void {
  if (minuteur) { clearInterval(minuteur); minuteur = null; }
  if (!on) return;
  simulerConnexion(annoncer);
  minuteur = setInterval(() => simulerConnexion(annoncer), 8000);
}

export const simulationActive = (): boolean => minuteur !== null;
