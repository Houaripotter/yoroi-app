/**
 * Classements publics (étape 2, 5 décembre 2026) : les sports ouverts et les catégories de poids.
 * Tranches de 10 kg, les mêmes pour tous les sports (pas de noms de fédérations).
 * Le poids n'est jamais envoyé : l'app propose la tranche à partir du poids local, la personne choisit.
 */
import { traduire } from '@/lib/i18n/tr';

/** Les sports du classement public (identifiants de lib/sports.ts), dans l'ordre d'affichage */
export const SPORTS_PUBLICS = ['musculation', 'jjb', 'boxe', 'mma', 'running'] as const;
export type SportPublic = (typeof SPORTS_PUBLICS)[number];

export function nomSportPublic(s: string): string {
  switch (s) {
    case 'musculation':
      return traduire('Musculation');
    case 'jjb':
      return traduire('JJB');
    case 'boxe':
      return traduire('Boxe');
    case 'mma':
      return traduire('MMA');
    case 'running':
      return traduire('Course');
    default:
      return s;
  }
}

export const CATEGORIES = ['m60', '60_70', '70_80', '80_90', '90_100', 'p100'] as const;
export type Categorie = (typeof CATEGORIES)[number];

export function nomCategorie(c: string): string {
  switch (c) {
    case 'm60':
      return traduire('Moins de 60 kg');
    case '60_70':
      return traduire('60 à 70 kg');
    case '70_80':
      return traduire('70 à 80 kg');
    case '80_90':
      return traduire('80 à 90 kg');
    case '90_100':
      return traduire('90 à 100 kg');
    case 'p100':
      return traduire('Plus de 100 kg');
    case 'toutes':
      return traduire('Toutes');
    default:
      return c;
  }
}

/** La tranche qui correspond à un poids en kg (60 kg pile va dans 60 à 70) */
export function categorieDuPoids(kg: number | null | undefined): Categorie | null {
  if (kg == null || !Number.isFinite(kg) || kg < 25 || kg > 350) return null;
  if (kg < 60) return 'm60';
  if (kg < 70) return '60_70';
  if (kg < 80) return '70_80';
  if (kg < 90) return '80_90';
  if (kg < 100) return '90_100';
  return 'p100';
}

/** Vrai si la catégorie est encore verrouillée à cette date */
export function verrouillee(jusquA: string | null | undefined, maintenant: Date = new Date()): boolean {
  if (!jusquA) return false;
  const t = Date.parse(jusquA);
  return Number.isFinite(t) && t > maintenant.getTime();
}
