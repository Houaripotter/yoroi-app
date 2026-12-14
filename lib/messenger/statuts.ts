/**
 * lib/messenger/statuts.ts : les statuts et les petites décorations du pseudo
 */
import type { StatutId } from './types';
import { tOutsideReact } from '@/utils/i18n';
import { aTraduire } from '@/lib/i18n/marqueur';

export type StatutInfo = { id: StatutId; label: string; /** clé de traduction, avec son contexte */ cle: string; couleur: string; /** visible des autres comme en ligne */ present: boolean };

export const STATUTS: StatutInfo[] = [
  { id: 'en_ligne', label: 'En ligne', cle: 'Statut messagerie : En ligne', couleur: '#22C55E', present: true },
  { id: 'occupe', label: aTraduire('Occupé'), cle: 'Statut messagerie : Occupé', couleur: '#EF4444', present: true },
  { id: 'de_retour', label: aTraduire('De retour dans une minute'), cle: 'Statut messagerie : De retour dans une minute', couleur: '#F59E0B', present: true },
  { id: 'absent', label: 'Absent', cle: 'Statut messagerie : Absent', couleur: '#F59E0B', present: true },
  { id: 'au_telephone', label: aTraduire('Au téléphone'), cle: 'Statut messagerie : Au téléphone', couleur: '#EF4444', present: true },
  { id: 'parti_manger', label: 'Parti manger', cle: 'Statut messagerie : Parti manger', couleur: '#F59E0B', present: true },
  { id: 'en_garde', label: 'En garde', cle: 'Statut messagerie : En garde', couleur: '#228792', present: true },
  { id: 'au_dechoc', label: aTraduire('Au déchoc'), cle: 'Statut messagerie : Au déchoc', couleur: '#DC2626', present: true },
  { id: 'pause_cafe', label: aTraduire('En pause café'), cle: 'Statut messagerie : En pause café', couleur: '#B45309', present: true },
  { id: 'hors_ligne', label: aTraduire('Apparaître hors ligne'), cle: 'Statut messagerie : Apparaître hors ligne', couleur: '#9CA3AF', present: false },
];

export function statut(id: StatutId | undefined): StatutInfo {
  return STATUTS.find((s) => s.id === id) ?? STATUTS[0];
}

/**
 * Le statut dans la langue de l'app (16 novembre 2026). La clé (cle) a un contexte,
 * « Statut messagerie : Absent », pour ne pas prendre la traduction médicale
 * d'« Absent ». Sans traduction, le libellé français.
 */
export function libelleStatut(id: StatutId | undefined): string {
  const s = statut(id);
  const v = tOutsideReact(s.cle);
  return v === s.cle ? s.label : v;
}

/** Les décorations proposées pour le pseudo, comme à l'époque */
export const DECORS = ['★', '♥', '♫', '☆', '✿', '☀', '♪', '✧', '❀', '☾'];

/**
 * Les images perso proposées (stickers de YOROI).
 * 14 novembre 2026 : plus les animaux déjà dessinés (ourson, abeille, renne) en attendant le canard.
 * Les images dessinées exprès pour la messagerie s'ajoutent dans components/messenger/imagesPerso.ts.
 */
export const IMAGES_PERSO = [
  'stethoscope', 'ourson', 'abeille', 'renne', 'coeur', 'seringue', 'ambulance', 'helicoptere',
  'cerveau', 'livre_ouvert', 'trophee', 'soleil', 'lune', 'etoile', 'tirelire',
] as const;
