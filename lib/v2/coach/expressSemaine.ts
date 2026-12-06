/**
 * 6 décembre 2026 (une utilisatrice, puis Houari : « j'ai 30 min, le coach me fait une séance selon ma semaine ») :
 * sans programme, la séance express vise les zones que tu n'as pas encore travaillées cette semaine, les grosses
 * d'abord (pectoraux, dos, cuisses), puis les plus petites. Plus tu as de temps, plus il y a de zones.
 * Avec un programme, c'est ta prochaine séance qui est raccourcie (lib/v2/coach/tempsDispo.ts), rien ici.
 */
import type { ZoneId } from '@/lib/v2/programmes/zones';

export const DUREES_PLUS = [20, 30, 45, 60] as const;

/** les grosses zones d'abord : ce sont elles qui comptent le plus pour la force et la dépense */
const PRIORITE: ZoneId[] = ['dos', 'pectoraux', 'quadriceps', 'ischios', 'fessiers', 'epaules', 'abdos', 'bras', 'mollets'];

export function nombreDeZones(minutes: number): number {
  if (minutes <= 20) return 2;
  if (minutes <= 30) return 3;
  if (minutes <= 45) return 4;
  return 5;
}

/** les zones de la séance express : celles pas encore travaillées cette semaine, puis les autres si besoin */
export function zonesExpress(travaillees: readonly string[], minutes: number): ZoneId[] {
  const n = nombreDeZones(minutes);
  const deja = new Set(travaillees);
  const restantes = PRIORITE.filter((z) => !deja.has(z));
  const completes = PRIORITE.filter((z) => deja.has(z));
  return [...restantes, ...completes].slice(0, n);
}
