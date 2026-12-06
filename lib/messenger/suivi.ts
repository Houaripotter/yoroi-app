/**
 * Yoroi Chat : Yoroi Chat compte quelques évènements (connexion, message envoyé...). Dans YOROI, la messagerie
 * n'envoie aucun évènement de mesure : ses noms ne sont pas dans le registre de YOROI (utils/telemetry.ts).
 */
export function track(_nom: string, _params?: Record<string, unknown>): void {
  // rien
}
