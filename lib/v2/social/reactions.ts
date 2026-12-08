/**
 * 8 décembre 2026 (passe premium) : les réactions sportives côté serveur (voir reactionsCalcul.ts).
 * Fonctions du serveur commun : yoroi_reactions(p_posts uuid[]) et yoroi_reagir(p_post uuid, p_type text).
 * Tant qu'elles n'existent pas sur le serveur, tout se replie sur le simple j'aime : lireReactions renvoie null,
 * l'appui long ne propose rien. Rien n'est réessayé pendant la session une fois l'absence constatée.
 */
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { codeErreur } from './compte';
import { obtenirClient } from './supabase';
import { FIL_CHANGED_EVENT } from './fil';
import type { EvenementJaime } from './filOptimiste';
import { fonctionAbsente, regrouperReactions } from './reactionsCalcul';
import type { EtatReactions, TypeReaction } from './reactionsCalcul';

/** null : pas encore su ; false : le serveur n'a pas les réactions (repli sur le j'aime) */
let disponibles: boolean | null = null;

export function reactionsDisponibles(): boolean | null {
  return disponibles;
}

class ErreurReaction extends Error {}

/** Les réactions de ces publications (50 au plus), ou null si le serveur ne les a pas (ou pas de réseau) */
export async function lireReactions(ids: string[]): Promise<Record<string, EtatReactions> | null> {
  if (disponibles === false || !ids.length) return null;
  try {
    const c = await obtenirClient();
    if (!c) return null;
    const morceau = ids.slice(0, 50);
    const { data, error } = await c.rpc('yoroi_reactions', { p_posts: morceau });
    if (error) {
      if (fonctionAbsente(error)) {
        disponibles = false;
        logger.info('[réactions] pas encore sur le serveur, repli sur le j’aime');
      } else logger.warn('[réactions] lecture', error.message);
      return null;
    }
    disponibles = true;
    return regrouperReactions(morceau, (data as { post_id: string; type: string; total: number; mine: boolean }[] | null) ?? []);
  } catch (e) {
    logger.warn('[réactions] lecture', e);
    return null;
  }
}

/** Réagir (le serveur ajoute aussi le j'aime), ou retirer sa réaction (null) en gardant le j'aime */
export async function reagir(id: string, type: TypeReaction | null): Promise<void> {
  const c = await obtenirClient();
  if (!c) throw new ErreurReaction('indisponible');
  const { error } = await c.rpc('yoroi_reagir', { p_post: id, p_type: type });
  if (error) {
    if (fonctionAbsente(error)) disponibles = false;
    throw new ErreurReaction(fonctionAbsente(error) ? 'indisponible' : codeErreur(error));
  }
  if (type) {
    // les autres fils ouverts corrigent seulement le cœur de cette carte
    const ev: EvenementJaime = { genre: 'jaime', id, aime: true };
    DeviceEventEmitter.emit(FIL_CHANGED_EVENT, ev);
  }
}
