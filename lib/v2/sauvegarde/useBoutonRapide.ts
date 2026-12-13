/**
 * Lit l'état réel de la sauvegarde pour le bouton rapide de Réglages (13 décembre 2026).
 * Lecture au montage, puis seulement quand quelque chose change (CLAUDE.md : pas de rechargement à chaque focus).
 */
import { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Platform } from 'react-native';
import { ETAT_BOUTON_PAR_DEFAUT, etatBoutonRapide } from './boutonRapide';
import type { EtatBoutonRapide } from './boutonRapide';
import { logger } from '@/lib/security/logger';

const EVENEMENTS = ['YOROI_PROFILE_CHANGED', 'YOROI_SAUVEGARDE_EN_LIGNE_CHANGED', 'yoroi:protection_donnees', 'YOROI_AUTO_BACKUP_DONE'];

export function useBoutonRapide(): { etat: EtatBoutonRapide; relire: () => void } {
  const [etat, setEtat] = useState<EtatBoutonRapide>(ETAT_BOUTON_PAR_DEFAUT);

  const relire = useCallback(() => {
    void (async () => {
      try {
        const { lireInterrupteurSauvegarde, idConnecteSauvegarde } = await import('@/lib/v2/social/supabase');
        const enLigneAllumee = await lireInterrupteurSauvegarde();
        const compteConnecte = enLigneAllumee ? !!(await idConnecteSauvegarde()) : false;
        const { lireProtection } = await import('./copieAuto');
        const p = await lireProtection();
        const dossierRelie = (Platform.OS === 'ios' && !!p.icloud) || p.connecte;
        let dossierPerdu = false;
        if (p.connecte) {
          const { derniereErreurCopieDossier } = await import('@/lib/cloudFolderService');
          const { classerErreur } = await import('./causeEchec');
          const e = derniereErreurCopieDossier();
          dossierPerdu = e != null && classerErreur(e) === 'dossier_perdu';
        }
        setEtat(etatBoutonRapide({ enLigneAllumee, compteConnecte, dossierRelie: dossierRelie && !dossierPerdu, dossierPerdu }));
      } catch (e) {
        logger.warn('[Reglages] état du bouton de sauvegarde', e);
        setEtat(ETAT_BOUTON_PAR_DEFAUT);
      }
    })();
  }, []);

  useEffect(() => {
    relire();
    const subs = EVENEMENTS.map((ev) => DeviceEventEmitter.addListener(ev, relire));
    return () => subs.forEach((s) => s.remove());
  }, [relire]);

  return { etat, relire };
}
