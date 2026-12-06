/**
 * lib/messenger/equipe.ts : le compte officiel de l'équipe YOROI (16 novembre 2026)
 *
 * Le compte est désigné sur le serveur (reglages_messenger, cle « compte_equipe »).
 * Tant qu'il ne l'est pas, rien ne s'affiche. Sinon : un bouton « Écrire à l'équipe YOROI »
 * dans la messagerie, et un badge « officiel » à côté de son nom partout.
 */
import { useEffect, useState } from 'react';
import { compteEquipe } from './api';

let connu: string | null = null;

export function useCompteEquipe(): string | null {
  const [id, setId] = useState<string | null>(connu);
  useEffect(() => {
    let vivant = true;
    void compteEquipe().then((x) => { connu = x; if (vivant) setId(x); });
    return () => { vivant = false; };
  }, []);
  return id;
}
