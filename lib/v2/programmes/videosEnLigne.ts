/**
 * Les vidéos d'exercices hébergées en ligne (1er décembre 2026). Cloudflare R2, accès public en lecture seule,
 * aucune clé dans l'app. Une vidéo regardée une fois est gardée sur le téléphone : ensuite elle marche hors ligne.
 * Tant que URL_VIDEOS est vide, seules les vidéos rangées dans l'app s'affichent.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { logger } from '@/lib/security/logger';

/** L'adresse publique du stockage, sans « / » final (à remplir une fois le stockage Cloudflare créé) */
export const URL_VIDEOS = 'https://pub-ebf67afead5c473caa8df391c134fad5.r2.dev';

const nomFichier = (id: string) => `gv_${id}.mp4`;
const dossier = () => new Directory(Paths.document, 'videos_exercices');
const enCours = new Set<string>();

/** L'adresse en ligne de la vidéo, ou null si l'hébergement n'est pas encore branché */
export function urlVideo(id: string): string | null {
  return URL_VIDEOS ? `${URL_VIDEOS}/${nomFichier(id)}` : null;
}

/** La copie gardée sur le téléphone, ou null */
export function videoGardee(id: string): string | null {
  try {
    const f = new File(dossier(), nomFichier(id));
    return f.exists ? f.uri : null;
  } catch {
    return null;
  }
}

/** Garde la vidéo sur le téléphone pour la prochaine fois, en arrière plan, sans bloquer la lecture */
export function garderVideo(id: string): void {
  const url = urlVideo(id);
  if (!url || enCours.has(id) || videoGardee(id)) return;
  enCours.add(id);
  void (async () => {
    try {
      const d = dossier();
      if (!d.exists) d.create({ intermediates: true, idempotent: true });
      await File.downloadFileAsync(url, new File(d, nomFichier(id)), { idempotent: true });
    } catch (e) {
      logger.warn('Vidéo exercice non gardée', e);
    } finally {
      enCours.delete(id);
    }
  })();
}
