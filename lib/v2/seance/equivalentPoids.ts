/**
 * Poids soulevé en image (30 novembre 2026) : à la fin d'une séance de force, le tonnage
 * se dit aussi en objets connus, « autant que 3 chevaux ». Masses arrondies, ordres de grandeur
 * courants (un cheval de selle fait environ 500 kg, un bus urbain vide environ 12 tonnes...).
 * On prend le plus gros objet dont on dépasse au moins une fois la masse, pour garder un petit chiffre.
 * Données pures, aucun import React Native.
 */
import { traduirePluriel } from '@/lib/i18n/tr';

export type ObjetPoids = 'gorille' | 'moto' | 'cheval' | 'voiture' | 'rhinoceros' | 'elephant' | 'bus' | 'avion';

/** Masse approximative en kilos, du plus léger au plus lourd */
export const OBJETS_POIDS: { id: ObjetPoids; kg: number }[] = [
  { id: 'gorille', kg: 160 },
  { id: 'moto', kg: 200 },
  { id: 'cheval', kg: 500 },
  { id: 'voiture', kg: 1000 },
  { id: 'rhinoceros', kg: 2300 },
  { id: 'elephant', kg: 5000 },
  { id: 'bus', kg: 12000 },
  { id: 'avion', kg: 42000 },
];

export type Equivalent = { objet: ObjetPoids; nombre: number };

/** L'objet et combien de fois, ou null sous la masse du plus léger */
export function equivalentPoids(tonnageKg: number): Equivalent | null {
  if (!Number.isFinite(tonnageKg) || tonnageKg < OBJETS_POIDS[0].kg) return null;
  let choix = OBJETS_POIDS[0];
  for (const o of OBJETS_POIDS) if (tonnageKg >= o.kg) choix = o;
  return { objet: choix.id, nombre: Math.floor(tonnageKg / choix.kg) };
}

/** La phrase, chaque forme écrite en toutes lettres pour la traduction */
export function phraseEquivalent(e: Equivalent): string {
  const n = e.nombre;
  const p = n > 1;
  switch (e.objet) {
    case 'gorille': return traduirePluriel(n, p, 'Autant qu’un gorille soulevé aujourd’hui.', 'Autant que {0} gorilles soulevés aujourd’hui.', n);
    case 'moto': return traduirePluriel(n, p, 'Autant qu’une moto soulevée aujourd’hui.', 'Autant que {0} motos soulevées aujourd’hui.', n);
    case 'cheval': return traduirePluriel(n, p, 'Autant qu’un cheval soulevé aujourd’hui.', 'Autant que {0} chevaux soulevés aujourd’hui.', n);
    case 'voiture': return traduirePluriel(n, p, 'Autant qu’une petite voiture soulevée aujourd’hui.', 'Autant que {0} petites voitures soulevées aujourd’hui.', n);
    case 'rhinoceros': return traduirePluriel(n, p, 'Autant qu’un rhinocéros soulevé aujourd’hui.', 'Autant que {0} rhinocéros soulevés aujourd’hui.', n);
    case 'elephant': return traduirePluriel(n, p, 'Autant qu’un éléphant soulevé aujourd’hui.', 'Autant que {0} éléphants soulevés aujourd’hui.', n);
    case 'bus': return traduirePluriel(n, p, 'Autant qu’un bus soulevé aujourd’hui.', 'Autant que {0} bus soulevés aujourd’hui.', n);
    case 'avion': return traduirePluriel(n, p, 'Autant qu’un avion de ligne soulevé aujourd’hui.', 'Autant que {0} avions de ligne soulevés aujourd’hui.', n);
  }
}
