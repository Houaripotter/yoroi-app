/**
 * 8 décembre 2026 : les stories de l'onglet Amis. Lues au montage, relues quand une story est publiée ou
 * supprimée (événement du fil avec la charge « stories »). Règle du projet : pas de useFocusEffect pour charger.
 * disponible : null tant qu'on ne sait pas, false si la migration des stories n'est pas encore passée.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { STORIES_EVENT, estEvenementStories, lireStories, storiesAbsentes } from '@/lib/v2/social/stories';
import { grouperStories, marquerVueLocale } from '@/lib/v2/social/storiesCalcul';
import type { GroupeStories, Story } from '@/lib/v2/social/storiesCalcul';

/** Les dégradés des stories texte, aux couleurs de YOROI */
export const FONDS_STORY: Record<string, [string, string, ...string[]]> = {
  yoroi: ['#2F6FE0', '#1E5BC6', '#163F96'],
};
export function fondStory(cle: string | null | undefined): [string, string, ...string[]] {
  return FONDS_STORY[cle ?? ''] ?? FONDS_STORY.yoroi;
}

/** L'anneau d'une story pas encore vue, comme sur Instagram */
export const ANNEAU_STORY: [string, string, ...string[]] = ['#F7B733', '#F2643A', '#D9468E'];

export function useStories(actif: boolean): {
  disponible: boolean | null;
  groupes: GroupeStories[];
  recharger: () => Promise<void>;
  vue: (s: Story) => void;
  retirer: (id: string) => void;
  retirerAuteur: (auteur: string) => void;
} {
  const [disponible, setDisponible] = useState<boolean | null>(null);
  const [stories, setStories] = useState<Story[]>([]);

  const recharger = useCallback(async () => {
    try {
      const r = await lireStories();
      setStories(r);
      setDisponible(true);
    } catch (e) {
      if (storiesAbsentes(e)) {
        setDisponible(false);
        setStories([]);
        return;
      }
      // sans réseau : on garde ce qu'on a, rien ne casse
      logger.warn('[stories] lecture', e);
      setDisponible((d) => d ?? true);
    }
  }, []);

  useEffect(() => {
    // 8 décembre 2026 : après « Se déconnecter », plus aucune story du compte en mémoire
    if (!actif) {
      setStories([]);
      return;
    }
    void recharger();
    const sub = DeviceEventEmitter.addListener(STORIES_EVENT, (ev?: unknown) => {
      if (estEvenementStories(ev)) void recharger();
    });
    return () => sub.remove();
  }, [actif, recharger]);

  // regroupées avec l'heure du moment : une story qui passe les 24 h disparaît au prochain rendu
  const groupes = useMemo(() => grouperStories(stories, Date.now()), [stories]);
  const vue = useCallback((s: Story) => {
    if (s.is_mine || s.seen_by_me) return;
    setStories((l) => marquerVueLocale(l, s.id));
  }, []);
  const retirer = useCallback((id: string) => setStories((l) => l.filter((x) => x.id !== id)), []);
  const retirerAuteur = useCallback((auteur: string) => setStories((l) => l.filter((x) => x.author !== auteur)), []);

  return { disponible, groupes, recharger, vue, retirer, retirerAuteur };
}
