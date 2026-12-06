/** 6 décembre 2026 : « aujourd'hui », « hier », « avant-hier », « il y a 5 jours », pour les petites cases de Progrès */
import { traduire, traduirePluriel } from '@/lib/i18n/tr';

export function quandRelatif(dateISO: string, today: string): string {
  const a = Date.parse(`${dateISO.slice(0, 10)}T12:00:00`);
  const b = Date.parse(`${today.slice(0, 10)}T12:00:00`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return '';
  const j = Math.round((b - a) / 86400000);
  if (j <= 0) return traduire('aujourd’hui');
  if (j === 1) return traduire('hier');
  if (j === 2) return traduire('avant-hier');
  return traduirePluriel(j, j > 1, 'il y a {0} jour', 'il y a {0} jours', j);
}
