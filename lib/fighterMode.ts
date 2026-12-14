import { getSportName } from '@/lib/sports';
import { IBJJF_MEN, ibjjfAdvised, ibjjfCategories } from '@/lib/v2/competition/ibjjf';
import { traduire } from '@/lib/i18n/tr';
import { aTraduire } from '@/lib/i18n/marqueur';
// ============================================
// YOROI - MODE COMPÉTITEUR / FIGHTER
// ============================================

export type UserMode = 'loisir' | 'competiteur';
export type Sport =
  | 'jjb'
  | 'mma'
  | 'boxe'
  | 'muay_thai'
  | 'judo'
  | 'karate'
  | 'taekwondo'
  | 'krav_maga'
  | 'tennis'
  | 'padel'
  | 'badminton'
  | 'squash'
  | 'ping_pong'
  | 'football'
  | 'basket'
  | 'handball'
  | 'rugby'
  | 'volleyball'
  | 'trail'
  | 'running'
  | 'cyclisme'
  | 'natation'
  | 'triathlon'
  | 'marche_nordique'
  | 'randonnee'
  | 'escalade'
  | 'crossfit'
  | 'hyrox'
  | 'musculation'
  | 'yoga'
  | 'pilates'
  | 'hiit'
  | 'calisthenics'
  | 'surf'
  | 'ski'
  | 'snowboard'
  | 'skate'
  | 'golf'
  | 'equitation'
  | 'danse'
  | 'autre';
export type CombatResultat = 'victoire' | 'defaite' | 'nul';
export type CombatMethode = 'soumission' | 'ko' | 'tko' | 'points' | 'decision' | 'dq';
export type CompetitionStatut = 'a_venir' | 'terminee' | 'annulee';

// ============================================
// CATÉGORIES DE POIDS PAR SPORT
// ============================================

export interface WeightCategory {
  id: string;
  name: string;
  maxWeight: number; // en kg
  minWeight?: number;
  /** Categorie ouverte (Absoluto) : jamais conseillee d'apres le poids */
  open?: boolean;
}

// JJB (Gi) - IBJJF : la liste commune de l'app (noms portugais), voir lib/v2/competition/ibjjf.ts
export const JJB_WEIGHT_CATEGORIES: WeightCategory[] = IBJJF_MEN;

// MMA (UFC)
export const MMA_WEIGHT_CATEGORIES: WeightCategory[] = [
  { id: 'paille', name: 'Paille', maxWeight: 52.5 },
  { id: 'mouche', name: 'Mouche', maxWeight: 56.7 },
  { id: 'coq', name: 'Coq', maxWeight: 61.2 },
  { id: 'plume', name: 'Plume', maxWeight: 65.8 },
  { id: 'leger', name: aTraduire('Léger'), maxWeight: 70.3 },
  { id: 'welter', name: 'Welter', maxWeight: 77.1 },
  { id: 'moyen', name: 'Moyen', maxWeight: 83.9 },
  { id: 'mi_lourd', name: aTraduire('Mi lourd'), maxWeight: 93 },
  { id: 'lourd', name: 'Lourd', maxWeight: 120.2 },
];

// BOXE
export const BOXE_WEIGHT_CATEGORIES: WeightCategory[] = [
  { id: 'mini_mouche', name: 'Mini mouche', maxWeight: 47.6 },
  { id: 'mouche', name: 'Mouche', maxWeight: 50.8 },
  { id: 'super_mouche', name: 'Super mouche', maxWeight: 52.2 },
  { id: 'coq', name: 'Coq', maxWeight: 53.5 },
  { id: 'super_coq', name: 'Super coq', maxWeight: 55.3 },
  { id: 'plume', name: 'Plume', maxWeight: 57.2 },
  { id: 'super_plume', name: 'Super plume', maxWeight: 59 },
  { id: 'leger', name: aTraduire('Léger'), maxWeight: 61.2 },
  { id: 'super_leger', name: aTraduire('Super léger'), maxWeight: 63.5 },
  { id: 'welter', name: 'Welter', maxWeight: 66.7 },
  { id: 'super_welter', name: 'Super welter', maxWeight: 69.9 },
  { id: 'moyen', name: 'Moyen', maxWeight: 72.6 },
  { id: 'super_moyen', name: 'Super moyen', maxWeight: 76.2 },
  { id: 'mi_lourd', name: aTraduire('Mi lourd'), maxWeight: 79.4 },
  { id: 'lourd_leger', name: aTraduire('Lourd léger'), maxWeight: 90.7 },
  { id: 'lourd', name: 'Lourd', maxWeight: 999, minWeight: 90.7 },
];

// MUAY THAI
export const MUAY_THAI_WEIGHT_CATEGORIES: WeightCategory[] = [
  { id: 'mini_mouche', name: 'Mini mouche', maxWeight: 47.6 },
  { id: 'mouche', name: 'Mouche', maxWeight: 51 },
  { id: 'coq', name: 'Coq', maxWeight: 53.5 },
  { id: 'plume', name: 'Plume', maxWeight: 57 },
  { id: 'leger', name: aTraduire('Léger'), maxWeight: 60 },
  { id: 'super_leger', name: aTraduire('Super léger'), maxWeight: 63.5 },
  { id: 'welter', name: 'Welter', maxWeight: 67 },
  { id: 'super_welter', name: 'Super welter', maxWeight: 71 },
  { id: 'moyen', name: 'Moyen', maxWeight: 75 },
  { id: 'super_moyen', name: 'Super moyen', maxWeight: 79 },
  { id: 'mi_lourd', name: aTraduire('Mi lourd'), maxWeight: 86 },
  { id: 'lourd', name: 'Lourd', maxWeight: 95 },
  { id: 'super_lourd', name: aTraduire('Super lourd'), maxWeight: 999, minWeight: 95 },
];

// JUDO (IJF)
export const JUDO_WEIGHT_CATEGORIES: WeightCategory[] = [
  { id: 'extra_leger', name: '-60 kg', maxWeight: 60 },
  { id: 'mi_leger', name: '-66 kg', maxWeight: 66 },
  { id: 'leger', name: '-73 kg', maxWeight: 73 },
  { id: 'mi_moyen', name: '-81 kg', maxWeight: 81 },
  { id: 'moyen', name: '-90 kg', maxWeight: 90 },
  { id: 'mi_lourd', name: '-100 kg', maxWeight: 100 },
  { id: 'lourd', name: '+100 kg', maxWeight: 999, minWeight: 100 },
];

// TAEKWONDO (World Taekwondo - WT)
export const TAEKWONDO_WEIGHT_CATEGORIES: WeightCategory[] = [
  { id: 'finweight', name: '-54 kg', maxWeight: 54 },
  { id: 'flyweight', name: '-58 kg', maxWeight: 58 },
  { id: 'bantamweight', name: '-63 kg', maxWeight: 63 },
  { id: 'featherweight', name: '-68 kg', maxWeight: 68 },
  { id: 'lightweight', name: '-74 kg', maxWeight: 74 },
  { id: 'welterweight', name: '-80 kg', maxWeight: 80 },
  { id: 'middleweight', name: '-87 kg', maxWeight: 87 },
  { id: 'heavyweight', name: '+87 kg', maxWeight: 999, minWeight: 87 },
];

// KARATE (WKF Kumite)
export const KARATE_WEIGHT_CATEGORIES: WeightCategory[] = [
  { id: 'leger', name: '-60 kg', maxWeight: 60 },
  { id: 'mi_leger', name: '-67 kg', maxWeight: 67 },
  { id: 'moyen', name: '-75 kg', maxWeight: 75 },
  { id: 'mi_lourd', name: '-84 kg', maxWeight: 84 },
  { id: 'lourd', name: '+84 kg', maxWeight: 999, minWeight: 84 },
];

/** Categories de poids du sport. Pour le JJB, le genre choisit la liste IBJJF hommes ou femmes */
export function getWeightCategories(sport: Sport, gender?: string | null): WeightCategory[] {
  switch (sport) {
    case 'jjb':
      return ibjjfCategories(gender);
    case 'mma':
      return MMA_WEIGHT_CATEGORIES;
    case 'boxe':
      return BOXE_WEIGHT_CATEGORIES;
    case 'muay_thai':
      return MUAY_THAI_WEIGHT_CATEGORIES;
    case 'judo':
      return JUDO_WEIGHT_CATEGORIES;
    case 'taekwondo':
      return TAEKWONDO_WEIGHT_CATEGORIES;
    case 'karate':
      return KARATE_WEIGHT_CATEGORIES;
    default:
      return [];
  }
}

export function findWeightCategory(sport: Sport, weight: number, gender?: string | null): WeightCategory | null {
  if (sport === 'jjb') return ibjjfAdvised(gender, weight) ?? null;
  const categories = getWeightCategories(sport).filter(cat => !cat.open);
  return categories.find(cat => {
    if (cat.minWeight) {
      return weight >= cat.minWeight;
    }
    return weight <= cat.maxWeight;
  }) || null;
}

// ============================================
// INTERFACES
// ============================================

export interface Competition {
  id: number;
  nom: string;
  date: string; // ISO date
  lieu?: string;
  sport: Sport;
  type_evenement?: string; // "Combat", "Match", "Course", "Compétition", etc.
  categorie_poids?: string;
  poids_max?: number;
  statut: CompetitionStatut;
  created_at?: string;
}

export interface Combat {
  id: number;
  competition_id?: number;
  date: string; // ISO date
  resultat: CombatResultat;
  methode?: CombatMethode;
  technique?: string;
  round?: number;
  temps?: string; // "3:42"
  adversaire_nom?: string;
  adversaire_club?: string;
  poids_pesee?: number;
  poids_jour_j?: number;
  notes?: string;
  created_at?: string;
}

export interface Hydratation {
  id: number;
  date: string; // ISO date
  heure: string; // HH:mm
  quantite_ml: number;
  type: 'eau' | 'cafe' | 'the' | 'sport_drink';
  created_at?: string;
}

export interface ObjectifPoids {
  id: number;
  competition_id?: number;
  poids_depart: number;
  poids_cible: number;
  date_pesee: string; // ISO date
  statut: 'en_cours' | 'atteint' | 'echoue';
  created_at?: string;
}

export interface UserProfile {
  mode: UserMode;
  sport?: Sport;
  categorie_poids?: string;
  poids_categorie_max?: number;
  ceinture?: string;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

export function calculateDaysUntil(targetDate: string): number {
  // Date "AAAA-MM-JJ" lue en heure locale (new Date() la lirait en UTC : décalage d'un jour)
  const target = /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? new Date(`${targetDate}T00:00:00`) : new Date(targetDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); // round : robuste au changement d'heure
  return diffDays;
}

export function calculateRecord(combats: Combat[]): { victoires: number; defaites: number; nuls: number } {
  return combats.reduce(
    (acc, combat) => {
      if (combat.resultat === 'victoire') acc.victoires++;
      else if (combat.resultat === 'defaite') acc.defaites++;
      else if (combat.resultat === 'nul') acc.nuls++;
      return acc;
    },
    { victoires: 0, defaites: 0, nuls: 0 }
  );
}

export function calculateWinRate(combats: Combat[]): number {
  if (combats.length === 0) return 0;
  const record = calculateRecord(combats);
  return Math.round((record.victoires / combats.length) * 100);
}

export function isWeightInCategory(weight: number, categoryMax: number, margin: number = 2): boolean {
  return weight <= categoryMax + margin;
}

export function calculateWeightToLose(currentWeight: number, targetWeight: number): number {
  return Math.max(0, currentWeight - targetWeight);
}

// ============================================
// SPORTS LABELS
// ============================================

export const SPORT_LABELS: Record<Sport, string> = {
  jjb: getSportName('jjb'),
  mma: 'MMA',
  boxe: 'Boxe',
  muay_thai: getSportName('muay_thai'),
  judo: 'Judo',
  karate: aTraduire('Karaté'),
  taekwondo: 'Taekwondo',
  krav_maga: getSportName('krav_maga'),
  tennis: 'Tennis',
  padel: 'Padel',
  badminton: 'Badminton',
  squash: 'Squash',
  ping_pong: 'Ping Pong',
  football: 'Football',
  basket: 'Basketball',
  handball: 'Handball',
  rugby: 'Rugby',
  volleyball: 'Volleyball',
  trail: 'Trail',
  running: traduire('Course à pied'),
  cyclisme: 'Cyclisme',
  natation: 'Natation',
  triathlon: 'Triathlon',
  marche_nordique: 'Marche nordique',
  randonnee: traduire('Randonnée'),
  escalade: 'Escalade',
  crossfit: 'CrossFit',
  hyrox: 'HYROX',
  musculation: 'Musculation',
  yoga: 'Yoga',
  pilates: 'Pilates',
  hiit: 'HIIT',
  calisthenics: getSportName('calisthenics'),
  surf: 'Surf',
  ski: 'Ski',
  snowboard: 'Snowboard',
  skate: 'Skate',
  golf: 'Golf',
  equitation: traduire('Équitation'),
  danse: 'Danse',
  autre: 'Autre',
};

export const SPORT_ICONS: Record<Sport, string> = {
  jjb: '',
  mma: '',
  boxe: '',
  muay_thai: '',
  judo: '',
  karate: '',
  taekwondo: '',
  krav_maga: '',
  tennis: '',
  padel: '',
  badminton: '',
  squash: '',
  ping_pong: '',
  football: '',
  basket: '',
  handball: '',
  rugby: '',
  volleyball: '',
  trail: '',
  running: '',
  cyclisme: '',
  natation: '',
  triathlon: '',
  marche_nordique: '',
  randonnee: '',
  escalade: '',
  crossfit: '',
  hyrox: '',
  musculation: '',
  yoga: '',
  pilates: '',
  hiit: '',
  calisthenics: '',
  surf: '',
  ski: '',
  snowboard: '',
  skate: '',
  golf: '',
  equitation: '',
  danse: '',
  autre: '',
};

// ============================================
// CEINTURES JJB
// ============================================

export const JJB_BELTS = [
  { id: 'blanche', name: traduire('Blanche'), color: '#FFFFFF' },
  { id: 'bleue', name: traduire('Bleue'), color: '#0066CC' },
  { id: 'violette', name: traduire('Violette'), color: '#6B46C1' },
  { id: 'marron', name: traduire('Marron'), color: '#8B4513' },
  { id: 'noire', name: traduire('Noire'), color: '#000000' },
];
