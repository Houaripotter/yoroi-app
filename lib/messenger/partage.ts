/**
 * lib/messenger/partage.ts : envoyer une fiche de YOROI à un collègue dans la messagerie
 *
 * 16 novembre 2026 (Houari) : partager un médicament, une dilution, un protocole,
 * une pathologie, un mot du glossaire, un cours, un score ou un outil.
 * Le message ne contient que l'adresse de la fiche dans YOROI et son titre :
 * jamais de donnée patient. Celui qui reçoit ouvre la fiche dans SON YOROI,
 * avec ses propres droits (une fiche Premium reste Premium).
 */
import { router } from 'expo-router';
import type { StickerName } from '@/components/Sticker';
import { aTraduire } from '@/lib/i18n/marqueur';

export type GenrePartage =
  | 'medicament' | 'dilution' | 'protocole' | 'pathologie' | 'glossaire' | 'cours'
  | 'score' | 'outil' | 'bio' | 'machine' | 'verification' | 'kit' | 'astuce';

export type ElementPartage = { lien: string; titre: string; sous?: string; genre: GenrePartage };

/** Les seules adresses qu'une carte reçue peut ouvrir : des écrans de YOROI, rien d'autre */
const DEBUTS_AUTORISES = [
  '/medication/', '/protocols/', '/definition-detail/', '/vocabulaire/', '/course/', '/classe/',
  '/scores/', '/tools/', '/bio-detail/', '/machines-detail/', '/verifications-detail/', '/kits/', '/astuces/',
  // 16 novembre 2026 (Houari) : une fiche à partager, ouverte telle quelle dans YOROI
  '/screens/fiche-voir?',
  // 19 novembre 2026 (Houari) : les cartes du jour (dilution du matin, carte du soir, Versus)
  '/screens/cartes-du-jour?',
];

export function lienSur(lien: unknown): lien is string {
  if (typeof lien !== 'string' || lien.length > 200) return false;
  if (!/^\/[A-Za-z0-9\-_/]+(\?[A-Za-z0-9\-_=&.%]*)?$/.test(lien)) return false;
  if (lien.includes('..') || lien.includes('//')) return false;
  return DEBUTS_AUTORISES.some((d) => lien.startsWith(d));
}

/** 16 novembre 2026 (Houari) : des stickers plutôt que des icônes au trait */
export const STICKER_GENRE: Record<GenrePartage, StickerName> = {
  medicament: 'comprimes', dilution: 'seringue', protocole: 'document', pathologie: 'coeur',
  glossaire: 'carnet', cours: 'livre', score: 'calculatrice', outil: 'engrenage', bio: 'sang',
  machine: 'moniteur', verification: 'coche_valide', kit: 'sac_medical', astuce: 'idee',
};

export const ICONE_GENRE: Record<GenrePartage, string> = {
  medicament: 'medkit', dilution: 'flask', protocole: 'document-text', pathologie: 'pulse',
  glossaire: 'book', cours: 'school', score: 'calculator', outil: 'construct', bio: 'water',
  machine: 'hardware-chip', verification: 'checkbox', kit: 'briefcase', astuce: 'bulb',
};

export const NOM_GENRE: Record<GenrePartage, string> = {
  medicament: aTraduire('Fiche médicament'), dilution: aTraduire('Fiche de dilution'), protocole: 'Protocole', pathologie: 'Pathologie',
  glossaire: 'Glossaire', cours: 'Cours', score: 'Score', outil: 'Outil', bio: 'Biologie',
  machine: 'Alarme machine', verification: aTraduire('Vérification'), kit: 'Kit', astuce: 'Astuce terrain',
};

/** Lire un élément partagé dans les données d'un message, en refusant tout ce qui est douteux */
export function lirePartage(donnees: unknown): ElementPartage | null {
  const p = (donnees as { partage?: unknown } | null)?.partage as Partial<ElementPartage> | undefined;
  if (!p || !lienSur(p.lien) || typeof p.titre !== 'string' || !p.genre || !(p.genre in ICONE_GENRE)) return null;
  return { lien: p.lien, titre: p.titre.slice(0, 120), sous: typeof p.sous === 'string' ? p.sous.slice(0, 160) : undefined, genre: p.genre };
}

/** Ouvre l'écran « Envoyer à un collègue » */
export function envoyerAUnCollegue(e: ElementPartage): void {
  if (!lienSur(e.lien)) return;
  router.push({ pathname: '/messenger/partager', params: { lien: e.lien, titre: e.titre.slice(0, 120), sous: (e.sous ?? '').slice(0, 160), genre: e.genre } } as never);
}
