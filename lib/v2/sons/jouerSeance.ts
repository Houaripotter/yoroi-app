/**
 * Les sons de la séance de musculation, selon tes réglages (lib/v2/sons/reglagesSeance.ts).
 * Tout passe par lib/soundManager.ts : si « Sons de l'app » est coupé dans Réglages, rien ne joue.
 */
import { playCelebrationSound, playSound } from '@/lib/soundManager';
import { fichierFinRepos, sonApresSerie, sonsSeance, volumeJoue, type SonFinRepos, type Volume } from '@/lib/v2/sons/reglagesSeance';

/** volume habituel de chaque son, avant le réglage du volume */
const BASE_FIN_REPOS = 0.8;
const BASE_SERIE = 0.5;
const BASE_RECORD = 0.6;

/** Fin du repos, app ouverte : ton son et ton volume de minuteur */
export async function jouerFinRepos(): Promise<void> {
  const r = sonsSeance();
  const v = volumeJoue(r.volumeMinuteur, BASE_FIN_REPOS);
  if (v === null) return;
  await playSound(fichierFinRepos(r.finRepos), v);
}

/** Une série cochée : un petit bip, seulement si tu l'as activé */
export async function jouerSerieCochee(): Promise<void> {
  const v = volumeJoue(sonsSeance().volumeSerie, BASE_SERIE);
  if (v === null) return;
  await playSound('beep', v);
}

/** Un record vient de tomber pendant la séance : le son de succès, si « Prévenir d'un record en direct » est activé */
export async function jouerRecordDirect(): Promise<void> {
  const r = sonsSeance();
  if (!r.recordDirect) return;
  const v = volumeJoue(r.volumeRecord, BASE_RECORD);
  if (v === null) return;
  await playCelebrationSound('ring', v);
}

/** Après une série cochée : le son du record ou celui de la série, selon tes réglages */
export async function jouerApresSerie(record: boolean): Promise<void> {
  const quoi = sonApresSerie(sonsSeance(), record);
  if (quoi === 'record') await jouerRecordDirect();
  else if (quoi === 'serie') await jouerSerieCochee();
}

/** Écouter un son depuis les réglages, au volume choisi */
export async function ecouterFinRepos(s: SonFinRepos, volume: Volume = 'normal'): Promise<void> {
  const v = volumeJoue(volume, BASE_FIN_REPOS);
  if (v !== null) await playSound(fichierFinRepos(s), v);
}

export async function ecouterSerie(volume: Volume): Promise<void> {
  const v = volumeJoue(volume, BASE_SERIE);
  if (v !== null) await playSound('beep', v);
}

export async function ecouterRecord(volume: Volume): Promise<void> {
  const v = volumeJoue(volume, BASE_RECORD);
  if (v !== null) await playSound('ring', v);
}

/**
 * 7 décembre 2026 : les bips du chronomètre d'une série tenue et de l'Horloge (décompte, durée atteinte), au volume
 * du minuteur de tes réglages ; coupé, rien ne sonne. L'interrupteur général des sons reste au dessus.
 */
const BASE_BIP_CHRONO = 0.6;
export async function jouerBipChrono(): Promise<void> {
  const v = volumeJoue(sonsSeance().volumeMinuteur, BASE_BIP_CHRONO);
  if (v === null) return;
  await playSound('beep', v);
}
