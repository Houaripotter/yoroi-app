/**
 * 6 décembre 2026 : le classement de la semaine entre amis, pour l'onglet Amis et l'Accueil.
 * Chargé au montage, rechargé quand un classement change ou qu'une séance est ajoutée (au plus une fois par minute
 * dans ce cas : la montre et Santé envoient souvent l'événement).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, DeviceEventEmitter } from 'react-native';
import { logger } from '@/lib/security/logger';
import { lireAmis, lireClassement, lireMonProfil } from '@/lib/v2/social/compte';
import type { MonProfil } from '@/lib/v2/social/compte';
import type { EntreeClassement } from '@/lib/v2/social/classement';
import { envoyerALOuverture } from '@/lib/v2/social/envoi';
import { dateLocale, lundiDe } from '@/lib/v2/social/resumeSemaine';
import { CLASSEMENTS_CHANGED_EVENT, idConnecte, reprendreCompteExistant, serveurConfigure } from '@/lib/v2/social/supabase';

export type EtatDefi =
  | { etape: 'chargement' }
  | { etape: 'pas_pret' }
  // 6 décembre 2026 : sans réseau, on ne te renvoie plus à la découverte comme si tu n'avais pas de compte
  | { etape: 'hors_ligne' }
  | { etape: 'sans_ami'; moi: MonProfil }
  | { etape: 'pret'; moi: MonProfil; entrees: EntreeClassement[] };

export function useDefi(): { etat: EtatDefi; recharger: () => Promise<void> } {
  const [etat, setEtat] = useState<EtatDefi>({ etape: 'chargement' });
  const vivant = useRef(true);
  const dernier = useRef(0);

  const charger = useCallback(async (force = false) => {
    if (!force && Date.now() - dernier.current < 60000) return;
    dernier.current = Date.now();
    const poser = (e: EtatDefi) => {
      if (vivant.current) setEtat(e);
    };
    try {
      if (!serveurConfigure() || !(await reprendreCompteExistant()) || !(await idConnecte())) return poser({ etape: 'pas_pret' });
      const moi = await lireMonProfil();
      if (!moi) return poser({ etape: 'pas_pret' });
      await envoyerALOuverture().catch((e) => logger.warn('[amis] envoi de la semaine', e));
      const amis = await lireAmis();
      if (!amis.length) return poser({ etape: 'sans_ami', moi });
      const entrees = await lireClassement(lundiDe(dateLocale(new Date())), 'semaine', 'seances', moi, amis);
      poser({ etape: 'pret', moi, entrees });
    } catch (e) {
      logger.warn('[amis] classement de la semaine', e);
      if (vivant.current) setEtat((x) => (x.etape === 'chargement' || x.etape === 'pas_pret' ? { etape: 'hors_ligne' } : x));
    }
  }, []);

  useEffect(() => {
    vivant.current = true;
    void charger(true);
    const a = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, () => void charger(true));
    const b = DeviceEventEmitter.addListener('YOROI_DATA_CHANGED', () => void charger());
    // 6 décembre 2026 : retour dans l'app (un ami t'a ajouté depuis son téléphone) : relu, au plus une fois par minute
    const r = AppState.addEventListener('change', (e) => { if (e === 'active') void charger(); });
    return () => {
      vivant.current = false;
      a.remove();
      b.remove();
      r.remove();
    };
  }, [charger]);

  return { etat, recharger: () => charger(true) };
}
