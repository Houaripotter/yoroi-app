/**
 * Journal et Sentry pour une sauvegarde qui n'a pas abouti (13 décembre 2026).
 * Ce qui part : le lieu (bouton des Réglages...), la cause classée et le résumé technique de l'erreur
 * (code et message, chemins masqués). Jamais de données de l'utilisateur.
 * Sentry ne reçoit rien si les rapports de plantage sont coupés ou en développement (utils/telemetryTransport.ts).
 */
import { logger } from '@/lib/security/logger';
import { moduleNatifPresent } from '@/utils/telemetryTransport';
import type { CauseEchec } from './causeEchec';

export function signalerEchecSauvegarde(lieu: string, cause: CauseEchec, detail: string | null): void {
  logger.error(`[Sauvegarde] ${lieu} : ${cause}${detail ? ` (${detail})` : ''}`);
  try {
    if (!moduleNatifPresent('RNSentry')) return;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const S = require('@sentry/react-native') as { captureMessage?: (m: string, c?: unknown) => void };
    // le message porte la cause (un problème Sentry par cause) ; le détail passe en étiquette, beforeSend retire « extra »
    S.captureMessage?.(`Sauvegarde : ${cause}`, {
      level: cause === 'espace' || cause === 'non_connecte' ? 'warning' : 'error',
      tags: { sauvegarde_lieu: lieu, sauvegarde_cause: cause, sauvegarde_detail: (detail ?? '').slice(0, 190) },
    });
  } catch {
    // Sentry absent : sans gravité
  }
}
