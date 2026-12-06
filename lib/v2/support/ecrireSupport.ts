/**
 * Écrire au support en un appui (6 décembre 2026, règle 7 de la vidéo « app premium » : au pire moment, un message
 * qui dit quoi vérifier et un bouton pour joindre quelqu'un). Ouvre l'app mail avec le sujet, la version de YOROI,
 * le téléphone et, si on le donne, ce qui s'est passé. Sans app mail : renvoie false, l'écran affiche l'adresse.
 */
import { Platform } from 'react-native';
import { APP_VERSION } from '@/components/yoroi/v2/espace/reglages/version';
import APP_CONFIG from '@/lib/appConfig';
import { safeOpenURL } from '@/lib/security/validators';
import { traduire } from '@/lib/i18n/tr';

export const ADRESSE_SUPPORT: string = APP_CONFIG.supportEmail;

/** Le corps du mail : une ligne vide pour écrire, puis les infos utiles à l'équipe. Pur, testable. */
export function corpsMailSupport(o: { details?: string | null; version: string; plateforme: string }): string {
  const lignes = ['', '', '', traduire('Infos pour l’équipe :'), `YOROI ${o.version}, ${o.plateforme}`];
  const d = (o.details ?? '').replace(/\s+/g, ' ').trim().slice(0, 400);
  if (d) lignes.push(d);
  return lignes.join('\n');
}

export async function ecrireAuSupport(sujet: string, details?: string | null): Promise<boolean> {
  const plateforme = Platform.OS === 'ios' ? 'iPhone' : traduire('Android');
  const corps = corpsMailSupport({ details, version: APP_VERSION, plateforme });
  return safeOpenURL(`mailto:${ADRESSE_SUPPORT}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`);
}
