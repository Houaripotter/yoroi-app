/**
 * 8 décembre 2026 (Houari : reprendre le profil d'INRO) : ce que lit la page « Mon profil » de l'espace Amis
 * et la feuille « Qui a aimé ». Tout passe par le serveur commun et ses règles (RLS) : on ne lit rien de plus
 * que ce que l'app voyait déjà. Les calculs sont dans profilSocialCalcul.ts.
 */
import { logger } from '@/lib/security/logger';
import { lireFil, lireSuivis } from './fil';
import type { Publication } from './fil';
import { lireAmis } from './compte';
import { idConnecte, obtenirClient } from './supabase';
import { chiffresSuivis, partagerQuiAime, publicationsDuProfil } from './profilSocialCalcul';

export interface ChiffresProfil {
  publications: number;
  abonnes: number;
  abonnements: number;
  amis: number;
}

/** Mes publications (jusqu'à 60, trois pages du fil de mon auteur) */
export async function lireMesPublications(): Promise<Publication[]> {
  const uid = await idConnecte();
  if (!uid) return [];
  const tout: Publication[] = [];
  let avant: string | null = null;
  for (let page = 0; page < 3; page += 1) {
    const r = await lireFil(avant, uid);
    tout.push(...r);
    if (r.length < 20) break;
    avant = r[r.length - 1].created_at;
  }
  return publicationsDuProfil(tout);
}

/** Les chiffres du profil. Une partie qui ne se lit pas reste à 0, sans bloquer le reste. */
export async function lireChiffresProfil(publications: number): Promise<ChiffresProfil> {
  const [suivis, amis] = await Promise.all([
    lireSuivis().catch((e) => {
      logger.warn('[profil social] abonnements', e);
      return [];
    }),
    lireAmis().catch((e) => {
      logger.warn('[profil social] amis', e);
      return [];
    }),
  ]);
  const c = chiffresSuivis(suivis);
  return { publications, abonnes: c.abonnes, abonnements: c.abonnements, amis: amis.length };
}

export interface Aimeur {
  id: string;
  pseudo: string;
  avatar_key: string;
}

/**
 * Qui a aimé une publication. La table des j'aime n'est lisible que pour les publications qu'on voit, et les
 * pseudos seulement pour soi et ses amis : les autres sont seulement comptés.
 */
export async function lireQuiAime(postId: string, total: number): Promise<{ visibles: Aimeur[]; autres: number }> {
  try {
    const c = await obtenirClient();
    if (!c) return { visibles: [], autres: Math.max(0, total) };
    const { data, error } = await c.from('post_likes').select('user_id').eq('post_id', postId).limit(200);
    if (error) throw error;
    const ids = [...new Set(((data ?? []) as { user_id: string }[]).map((l) => l.user_id))];
    let visibles: Aimeur[] = [];
    if (ids.length) {
      const { data: profils, error: e2 } = await c.from('yoroi_profils').select('id, pseudo, avatar_key').in('id', ids);
      if (e2) throw e2;
      visibles = ((profils ?? []) as Aimeur[]).sort((a, b) => a.pseudo.localeCompare(b.pseudo));
    }
    const vrai = Math.max(total, ids.length);
    return { visibles, autres: partagerQuiAime(vrai, visibles.length).autres };
  } catch (e) {
    logger.warn('[profil social] qui a aimé', e);
    return { visibles: [], autres: Math.max(0, total) };
  }
}

/**
 * Ouvrir une conversation avec quelqu'un dans Yoroi Chat (même compte, même serveur). Renvoie l'identifiant de la
 * conversation, ou null si la messagerie n'est pas prête (pas connecté) : l'écran ouvre alors la messagerie.
 */
export async function ouvrirConversation(id: string): Promise<string | null> {
  try {
    const api = await import('@/lib/messenger/api');
    return await api.ouvrirDirect(id);
  } catch (e) {
    logger.warn('[profil social] conversation', e);
    return null;
  }
}
