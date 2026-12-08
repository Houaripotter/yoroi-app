/**
 * 8 décembre 2026 (Houari : « on ne peut pas se déconnecter facilement du compte en ligne ») : « Se déconnecter ».
 *
 * Un seul compte pour Amis, la sauvegarde en ligne et Yoroi Chat (même serveur, même session). Se déconnecter :
 *  1. le serveur oublie ce téléphone (notifications Amis et Chat), tant que la session est encore ouverte ;
 *  2. plus aucun abonnement temps réel ;
 *  3. la session est fermée sur ce téléphone (même sans réseau : elle est alors retirée à la main) ;
 *  4. ce qui appartient au compte est oublié : file d'envoi des classements, fil vu des groupes, photos en cache,
 *     coffre du Chat fermé, médias du Chat ouverts ;
 *  5. les écrans repassent à « non connecté » (YOROI_CLASSEMENTS_CHANGED, YOROI_PROFILE_CHANGED, fil, notifications, groupes).
 *
 * Gardé : tout le suivi sur le téléphone (séances, pesées, photos, programmes), les sauvegardes, la clé de la
 * sauvegarde en ligne et les interrupteurs. L'interrupteur des classements reste allumé : sans session, l'app ne se
 * croit pas connectée (idConnecte() renvoie null), et l'onglet Amis montre la connexion habituelle. Se reconnecter
 * avec le même compte retrouve tout ; la sauvegarde en ligne automatique reprend d'elle même.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/lib/security/logger';
import { CLASSEMENTS_CHANGED_EVENT, clientDuCompte, deconnecterLocal } from './supabase';
import { CLES_LOCALES } from './compte';
import { oublierFournisseur } from './connexion';
import { oublierTelephoneAmis, NOTIFS_AMIS_CHANGED_EVENT } from './notifications';
import { viderCachePhotos } from './photoProfil';
import { FIL_CHANGED_EVENT, viderCacheFil } from './fil';
import { GROUPES_CHANGED_EVENT, viderCacheGroupes } from './groupes';
import { clesAOublier, deconnecter, estCleSessionSupabase } from './deconnexionCalcul';
import type { ResultatDeconnexion } from './deconnexionCalcul';

export type { ResultatDeconnexion } from './deconnexionCalcul';

/** Le module du Chat, seulement s'il est branché (sinon rien n'est chargé) */
function chat(): typeof import('@/lib/messenger/client') | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('@/lib/messenger/client') as typeof import('@/lib/messenger/client');
    return m.messagerieConfiguree ? m : null;
  } catch {
    return null;
  }
}

/** Sans réseau, signOut peut garder la session : on la retire du téléphone quand même */
async function retirerSessionLocale(c: SupabaseClient): Promise<void> {
  const auth = c.auth as unknown as { _removeSession?: () => Promise<void> };
  if (typeof auth._removeSession === 'function') await auth._removeSession().catch(() => undefined);
  const cles = await AsyncStorage.getAllKeys().catch(() => [] as readonly string[]);
  const aRetirer = cles.filter(estCleSessionSupabase);
  if (aRetirer.length) await AsyncStorage.multiRemove(aRetirer).catch(() => undefined);
}

let enCours: Promise<ResultatDeconnexion> | null = null;

/** Se déconnecter du compte en ligne sur ce téléphone. Deux appuis rapides ne lancent qu'une déconnexion. */
export function seDeconnecterDuCompte(): Promise<ResultatDeconnexion> {
  if (enCours) return enCours;
  enCours = lancer().finally(() => {
    enCours = null;
  });
  return enCours;
}

async function lancer(): Promise<ResultatDeconnexion> {
  const c = clientDuCompte();
  const messagerie = chat();
  const r = await deconnecter({
    desinscrire: [
      () => oublierTelephoneAmis(),
      async () => {
        if (!messagerie) return;
        const { oublierAppareil } = await import('@/lib/messenger/push');
        await oublierAppareil();
      },
    ],
    arreterTempsReel: async () => {
      if (c) await c.removeAllChannels();
    },
    fermerSession: async () => {
      if (c) {
        try {
          await c.auth.signOut({ scope: 'local' });
        } catch (e) {
          logger.warn('[compte] déconnexion', e);
        }
        const { data } = await c.auth.getSession().catch(() => ({ data: { session: null } }));
        if (data.session) await retirerSessionLocale(c);
      }
      await oublierFournisseur();
      // la session des classements (coffre du téléphone) et le client oublié ; émet YOROI_CLASSEMENTS_CHANGED
      await deconnecterLocal();
      if (c) {
        const { data } = await c.auth.getSession().catch(() => ({ data: { session: null } }));
        if (data.session) throw new Error('session_encore_ouverte');
      }
    },
    oublierLocal: async () => {
      viderCachePhotos();
      viderCacheFil();
      viderCacheGroupes();
      await AsyncStorage.multiRemove(clesAOublier(CLES_LOCALES)).catch((e) => logger.warn('[compte] nettoyage local', e));
      if (messagerie) {
        const chiffre = await import('@/lib/messenger/chiffrement/messagerie');
        await chiffre.fermer().catch(() => undefined);
        const medias = await import('@/lib/messenger/medias');
        await medias.effacerMediasOuverts().catch(() => undefined);
      }
    },
    prevenirEcrans: () => {
      for (const ev of [CLASSEMENTS_CHANGED_EVENT, 'YOROI_PROFILE_CHANGED', FIL_CHANGED_EVENT, NOTIFS_AMIS_CHANGED_EVENT, GROUPES_CHANGED_EVENT]) {
        DeviceEventEmitter.emit(ev);
      }
    },
  });
  if (r.echecs.length) logger.warn(`[compte] déconnexion : ${r.echecs.join(', ')}`);
  else logger.info('[compte] déconnecté');
  return r;
}
