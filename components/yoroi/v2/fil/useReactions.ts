/**
 * 8 décembre 2026 (passe premium) : les réactions sportives des publications affichées, lues en un seul appel.
 * null tant que le serveur ne les a pas (repli sur le simple j'aime). version : à changer pour relire
 * (après « tirer pour actualiser »). Les j'aime ne relancent pas de lecture (mêmes publications).
 */
import { useEffect, useRef, useState } from 'react';
import { lireReactions } from '@/lib/v2/social/reactions';
import type { EtatReactions } from '@/lib/v2/social/reactionsCalcul';

export function useReactions(pubs: { id: string }[] | null, version = 0): Record<string, EtatReactions> | null {
  const [etat, setEtat] = useState<Record<string, EtatReactions> | null>(null);
  const connus = useRef<Set<string>>(new Set());
  const versionLue = useRef(-1);
  const cle = pubs ? pubs.map((p) => p.id).join(',') : '';
  useEffect(() => {
    if (!cle) return;
    let vivant = true;
    // nouvelle lecture du fil : tout relire ; sinon (suite du fil) seulement les publications pas encore connues
    const tout = versionLue.current !== version;
    versionLue.current = version;
    const ids = cle.split(',').filter((id) => tout || !connus.current.has(id));
    if (!ids.length) return;
    void lireReactions(ids).then((r) => {
      if (r) for (const id of Object.keys(r)) connus.current.add(id);
      if (vivant && r) setEtat((avant) => ({ ...(avant ?? {}), ...r }));
    });
    return () => {
      vivant = false;
    };
  }, [cle, version]);
  return etat;
}
