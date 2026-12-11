/**
 * Poids soulevé en image (30 novembre 2026) : à la fin d'une séance de force, le tonnage
 * se dit aussi en objets connus, « autant que 3 chevaux ». Masses arrondies, ordres de grandeur
 * courants (un cheval de selle fait environ 500 kg, un bus urbain vide environ 12 tonnes...).
 * On prend le plus gros objet dont on dépasse au moins une fois la masse, pour garder un petit chiffre.
 *
 * 11 décembre 2026 (Houari : « des emoji sur une carte, c'est moche, pas digne d'une app premium ») : seuls les objets
 * qui ont une vraie illustration de l'app sont proposés (OBJETS_ILLUSTRES). Les autres restent au catalogue avec leur
 * phrase, prêts à être branchés : déposer l'image dans assets/stickers/, l'ajouter à ILLUSTRATION
 * (components/yoroi/v2/partage/CartesClassiques.tsx) et son id à OBJETS_ILLUSTRES.
 * Données pures, aucun import React Native.
 */
import { traduirePluriel } from '@/lib/i18n/tr';

export type ObjetPoids =
  | 'loup'
  | 'panda'
  | 'gorille'
  | 'moto'
  | 'cheval'
  | 'voiture'
  | 'hippopotame'
  | 'helicoptere'
  | 'rhinoceros'
  | 'ambulance'
  | 'elephant'
  | 'trex'
  | 'bus'
  | 'baleine'
  | 'avion';

/** Masse approximative en kilos, du plus léger au plus lourd (tout le catalogue, illustré ou pas) */
export const OBJETS_POIDS: { id: ObjetPoids; kg: number }[] = [
  { id: 'loup', kg: 50 },
  { id: 'panda', kg: 100 },
  { id: 'gorille', kg: 160 },
  { id: 'moto', kg: 200 },
  { id: 'cheval', kg: 500 },
  { id: 'voiture', kg: 1000 },
  { id: 'hippopotame', kg: 1500 },
  // un hélicoptère léger (type Écureuil) : environ 2 tonnes en vol
  { id: 'helicoptere', kg: 2000 },
  { id: 'rhinoceros', kg: 2300 },
  // une ambulance (fourgon) : environ 3,5 tonnes
  { id: 'ambulance', kg: 3500 },
  { id: 'elephant', kg: 5000 },
  { id: 'trex', kg: 8000 },
  { id: 'bus', kg: 12000 },
  { id: 'baleine', kg: 30000 },
  { id: 'avion', kg: 42000 },
];

/** Les objets qui ont une vraie illustration dans l'app : les seuls proposés sur les cartes et en fin de séance */
export const OBJETS_ILLUSTRES: ObjetPoids[] = [
  'loup', 'panda', 'gorille', 'moto', 'cheval', 'voiture', 'hippopotame', 'helicoptere',
  'rhinoceros', 'ambulance', 'elephant', 'trex', 'bus', 'baleine', 'avion',
];

export type Equivalent = { objet: ObjetPoids; nombre: number };

/**
 * L'objet et combien de fois, ou null sous la masse du plus léger proposé.
 * disponibles : les objets proposés (par défaut, ceux qui ont une illustration).
 */
export function equivalentPoids(tonnageKg: number, disponibles: readonly ObjetPoids[] = OBJETS_ILLUSTRES): Equivalent | null {
  const liste = OBJETS_POIDS.filter((o) => disponibles.includes(o.id));
  if (!liste.length || !Number.isFinite(tonnageKg) || tonnageKg < liste[0].kg) return null;
  let choix = liste[0];
  for (const o of liste) if (tonnageKg >= o.kg) choix = o;
  return { objet: choix.id, nombre: Math.floor(tonnageKg / choix.kg) };
}

/** La phrase, chaque forme écrite en toutes lettres pour la traduction */
export function phraseEquivalent(e: Equivalent): string {
  const n = e.nombre;
  const p = n > 1;
  switch (e.objet) {
    case 'loup': return traduirePluriel(n, p, 'Autant qu’un loup soulevé aujourd’hui.', 'Autant que {0} loups soulevés aujourd’hui.', n);
    case 'panda': return traduirePluriel(n, p, 'Autant qu’un panda soulevé aujourd’hui.', 'Autant que {0} pandas soulevés aujourd’hui.', n);
    case 'gorille': return traduirePluriel(n, p, 'Autant qu’un gorille soulevé aujourd’hui.', 'Autant que {0} gorilles soulevés aujourd’hui.', n);
    case 'moto': return traduirePluriel(n, p, 'Autant qu’une moto soulevée aujourd’hui.', 'Autant que {0} motos soulevées aujourd’hui.', n);
    case 'cheval': return traduirePluriel(n, p, 'Autant qu’un cheval soulevé aujourd’hui.', 'Autant que {0} chevaux soulevés aujourd’hui.', n);
    case 'voiture': return traduirePluriel(n, p, 'Autant qu’une petite voiture soulevée aujourd’hui.', 'Autant que {0} petites voitures soulevées aujourd’hui.', n);
    case 'hippopotame': return traduirePluriel(n, p, 'Autant qu’un hippopotame soulevé aujourd’hui.', 'Autant que {0} hippopotames soulevés aujourd’hui.', n);
    case 'helicoptere': return traduirePluriel(n, p, 'Autant qu’un hélicoptère soulevé aujourd’hui.', 'Autant que {0} hélicoptères soulevés aujourd’hui.', n);
    case 'rhinoceros': return traduirePluriel(n, p, 'Autant qu’un rhinocéros soulevé aujourd’hui.', 'Autant que {0} rhinocéros soulevés aujourd’hui.', n);
    case 'ambulance': return traduirePluriel(n, p, 'Autant qu’une ambulance soulevée aujourd’hui.', 'Autant que {0} ambulances soulevées aujourd’hui.', n);
    case 'elephant': return traduirePluriel(n, p, 'Autant qu’un éléphant soulevé aujourd’hui.', 'Autant que {0} éléphants soulevés aujourd’hui.', n);
    case 'trex': return traduirePluriel(n, p, 'Autant qu’un T. rex soulevé aujourd’hui.', 'Autant que {0} T. rex soulevés aujourd’hui.', n);
    case 'bus': return traduirePluriel(n, p, 'Autant qu’un bus soulevé aujourd’hui.', 'Autant que {0} bus soulevés aujourd’hui.', n);
    case 'baleine': return traduirePluriel(n, p, 'Autant qu’une baleine à bosse soulevée aujourd’hui.', 'Autant que {0} baleines à bosse soulevées aujourd’hui.', n);
    case 'avion': return traduirePluriel(n, p, 'Autant qu’un avion de ligne soulevé aujourd’hui.', 'Autant que {0} avions de ligne soulevés aujourd’hui.', n);
  }
}
