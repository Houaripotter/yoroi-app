/**
 * Fin du repos dans les écouteurs seulement (6 décembre 2026, Houari : « quand j'ai mes écouteurs, je veux que ça
 * sonne que dans mes écouteurs. Je veux pas que ma montre sonne, que tout le monde entende »).
 *
 * Écouteurs branchés au moment où le téléphone passe en arrière plan pendant un repos : au lieu de l'alarme du
 * système (qui sonne fort et se relaie sur la montre) ou de la notification (que l'iPhone verrouillé envoie à la
 * montre), l'app joue elle même un fichier : du silence, puis le wizz du minuteur, placé pour tomber pile à la
 * fin du repos (assets/sounds/repos_ecouteurs.m4a : 360 s de silence puis le wizz).
 * Le mode audio d'arrière plan de l'app (UIBackgroundModes audio) le garde en route téléphone verrouillé, et
 * mixWithOthers laisse ta musique jouer : seul le wizz s'entend, dans tes écouteurs.
 * Repos de plus de 6 minutes : rien ici, la voie habituelle reprend.
 */
import type { AudioPlayer } from 'expo-audio';
import { logger } from '@/lib/security/logger';

/** le wizz commence à 360 s dans le fichier */
export const DEBUT_WIZZ_S = 360;
export const ID_CLOCHE_ECOUTEURS = 'ecouteurs:repos';

let lecteur: AudioPlayer | null = null;

/** La position où démarrer le fichier pour que le wizz tombe à la fin, ou null si le repos est trop long ou fini */
export function positionDepart(finMs: number, maintenant: number): number | null {
  const restant = (finMs - maintenant) / 1000;
  if (!Number.isFinite(restant) || restant < 1 || restant > DEBUT_WIZZ_S - 1) return null;
  return DEBUT_WIZZ_S - restant;
}

export async function programmerClocheEcouteurs(finMs: number, maintenant = Date.now()): Promise<string | null> {
  const depart = positionDepart(finMs, maintenant);
  if (depart === null) return null;
  try {
    arreterClocheEcouteurs();
    // chargé ici seulement : les tests et les écrans qui n'en ont pas besoin ne tirent pas expo-audio
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createAudioPlayer, setAudioModeAsync } = require('expo-audio') as typeof import('expo-audio');
    await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, allowsRecording: false, shouldRouteThroughEarpiece: false, interruptionMode: 'mixWithOthers' });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const p = createAudioPlayer(require('@/assets/sounds/repos_ecouteurs.m4a'));
    lecteur = p;
    await p.seekTo(depart);
    p.play();
    const sub = p.addListener('playbackStatusUpdate', (st: { didJustFinish?: boolean }) => {
      if (st.didJustFinish) {
        sub.remove();
        if (lecteur === p) arreterClocheEcouteurs();
      }
    });
    return ID_CLOCHE_ECOUTEURS;
  } catch (e) {
    logger.warn('[repos] cloche dans les écouteurs', e);
    arreterClocheEcouteurs();
    return null;
  }
}

export function arreterClocheEcouteurs(): void {
  const p = lecteur;
  lecteur = null;
  if (!p) return;
  try {
    p.pause();
    p.remove();
  } catch {
    // déjà libéré
  }
}
