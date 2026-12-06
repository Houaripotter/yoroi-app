/**
 * lib/messenger/versionMin.ts : la version minimale de l'app pour la messagerie
 *
 * 16 novembre 2026. Le serveur garde une ligne « version_min » dans la table
 * reglages_messenger. Si l'app installée est plus ancienne, la messagerie
 * affiche « Mets à jour YOROI » au lieu de planter sur des messages qu'elle ne
 * saurait pas lire (passage au chiffrement de bout en bout, par exemple).
 * Sans réseau ou sans réglage, on laisse passer : on ne bloque jamais par erreur.
 */
import { useEffect, useState } from 'react';
import Constants from 'expo-constants';
import { sb } from '@/lib/messenger/client';

/** Compare deux versions « 1.0.18 » : vrai si a est plus ancienne que b */
export function plusAncienne(a: string, b: string): boolean {
  const pa = a.split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x !== y) return x < y;
  }
  return false;
}

export function useMiseAJourObligatoire(actif: boolean): boolean {
  const [obligatoire, setObligatoire] = useState(false);
  useEffect(() => {
    if (!actif) return;
    let vivant = true;
    const installee = Constants.expoConfig?.version ?? '';
    if (!installee) return;
    sb()
      .from('reglages_messenger')
      .select('valeur')
      .eq('cle', 'version_min')
      .maybeSingle()
      .then(({ data }) => {
        const min = typeof data?.valeur === 'string' ? data.valeur : '';
        if (vivant && min) setObligatoire(plusAncienne(installee, min));
      }, () => {});
    return () => { vivant = false; };
  }, [actif]);
  return obligatoire;
}
