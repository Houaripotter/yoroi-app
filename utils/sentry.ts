/** Adaptateur Yoroi Chat : YOROI n'envoie pas d'erreurs à Sentry, elles vont au logger. */
import logger from '@/lib/security/logger';

export function captureException(e: unknown, _contexte?: unknown): void {
  logger.error('[Yoroi Chat]', e);
}
export function addBreadcrumb(_b: unknown, _categorie?: string): void {
  // rien : pas de Sentry dans YOROI
}
