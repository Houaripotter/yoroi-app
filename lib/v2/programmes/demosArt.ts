/**
 * Animations d'exercices (genere par _propositions/exercices/demo.py registre, ne pas modifier a la main).
 * Deux images par exercice : _a position de depart, _b position d'arrivee. Cle : demoSlug(nom de la bibliotheque).
 */
import type { ImageSourcePropType } from 'react-native';

// 1er décembre 2026, Houari : « supprime toutes les animations que j'avais sur les exercices », avant de brancher
// les vidéos Gym visual achetées. Les images sont retirées de l'app (historique git, commit précédent).
export const DEMOS: Record<string, [ImageSourcePropType, ImageSourcePropType]> = {};
