/**
 * La photo d'un exercice que tu crées (7 décembre 2026, retour d'un utilisateur : « je prends la machine en photo »).
 * La photo est réduite (800 px de large, JPEG) puis rangée dans les fichiers de l'app, dossier exos_perso. Seul son
 * nom de fichier est gardé avec l'exercice (lib/v2/seances/machinesPerso.ts). Rien n'est envoyé en ligne : sur un
 * autre appareil, l'exercice arrive sans sa photo et garde son image de muscle.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { normName } from '@/lib/v2/seance/history';
import { chargerMachinesPerso, EXOS_PERSO_CHANGES, machinesEnMemoire } from './machinesPerso';

const dossier = () => new Directory(Paths.document, 'exos_perso');

/** Le nom de fichier d'une photo pour cet exercice : lettres simples, unique */
export function nomPhotoExo(nom: string, maintenant = Date.now()): string {
  const base = String(nom ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'exercice';
  return `${base}_${maintenant}.jpg`;
}

/** Range la photo choisie ; renvoie son nom de fichier, ou null si rien n'a pu être gardé */
export async function garderPhotoExo(uri: string, nom: string): Promise<string | null> {
  try {
    const petite = await manipulateAsync(uri, [{ resize: { width: 800 } }], { compress: 0.8, format: SaveFormat.JPEG });
    const d = dossier();
    if (!d.exists) d.create({ intermediates: true, idempotent: true });
    const fichier = nomPhotoExo(nom);
    new File(petite.uri).copy(new File(d, fichier));
    return fichier;
  } catch (e) {
    logger.warn('Photo exercice non gardée', e);
    return null;
  }
}

/**
 * Efface une photo qui n'est plus utilisée (7 décembre 2026, relecture : une nouvelle photo du même exercice laissait
 * l'ancienne dans le dossier). Ne plante jamais : une photo absente ou un fichier verrouillé sont ignorés.
 */
export function supprimerPhotoExo(fichier: string | null | undefined): void {
  if (!fichier || !/^[a-z0-9_]{1,80}\.jpg$/i.test(fichier)) return;
  try {
    const f = new File(dossier(), fichier);
    if (f.exists) f.delete();
  } catch (e) {
    logger.warn('Ancienne photo exercice non effacée', e);
  }
}

/** L'adresse de la photo sur ce téléphone, ou null si elle n'y est pas (autre appareil, photo effacée) */
export function uriPhotoExo(fichier: string | null | undefined): string | null {
  if (!fichier) return null;
  try {
    const f = new File(dossier(), fichier);
    return f.exists ? f.uri : null;
  } catch {
    return null;
  }
}

let premiereLecture = false;

/** La photo d'un de tes exercices, d'après son nom (null s'il n'en a pas, ou si ce n'est pas un des tiens) */
export function photoDeExoPerso(nom: string): string | null {
  if (!premiereLecture) {
    premiereLecture = true;
    // tes exercices pas encore lus : on les lit une fois, puis les vignettes se redessinent
    if (!machinesEnMemoire().length) chargerMachinesPerso().then((l) => { if (l.length) DeviceEventEmitter.emit(EXOS_PERSO_CHANGES); }, () => {});
  }
  const cle = normName(nom);
  const m = machinesEnMemoire().find((x) => x.photo && normName(x.nom) === cle);
  return m ? uriPhotoExo(m.photo) : null;
}

/** Pour une vignette : la photo de ton exercice, relue quand tu en crées un nouveau */
export function usePhotoExoPerso(nom: string): string | null {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(EXOS_PERSO_CHANGES, () => setVersion((v) => v + 1));
    return () => sub.remove();
  }, []);
  return useMemo(() => photoDeExoPerso(nom), [nom, version]); // eslint-disable-line react-hooks/exhaustive-deps
}
