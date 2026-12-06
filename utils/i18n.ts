/**
 * Adaptateur Yoroi Chat : les fonctions de traduction d'INRO Chat, branchées sur traduire() de YOROI.
 */
import { traduire } from '@/lib/i18n/tr';

export function tOutsideReact(french: string): string {
  return traduire(french);
}
export function tg(modele: string, ...valeurs: (string | number)[]): string {
  return valeurs.reduce<string>((a, x, i) => a.split(`{${i}}`).join(String(x)), traduire(modele));
}
export function tA11y(v: unknown): string | undefined {
  if (v === undefined || v === null || v === false || v === '') return undefined;
  return traduire(String(v));
}
