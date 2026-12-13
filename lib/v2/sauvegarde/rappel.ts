/**
 * Rappels de sauvegarde (13 octobre 2026).
 * Il n'y a pas de compte YOROI : tout reste sur le telephone. Une copie n'est vraiment a l'abri
 * que hors du telephone (Fichiers, iCloud Drive, Google Drive...). Les sauvegardes automatiques
 * du telephone ne comptent donc pas ici : seule compte la derniere copie envoyee hors du telephone.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { illustrer } from '@/components/yoroi/v2/messages/illustrer';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';

const MANUAL_KEY = '@yoroi_last_manual_export';
const CLOUD_KEY = '@yoroi_last_cloud_sync_success';
// 7 novembre 2026 : la copie automatique du coffre iCloud compte aussi (elle est hors du telephone)
const ICLOUD_KEY = '@yoroi_last_icloud_success';
const TIP_SEEN_KEY = '@yoroi_conseil_sauvegarde_vu';
// 13 décembre 2026 : la sauvegarde envoyée dans ton compte est hors du téléphone aussi. Sans elle, avec le compte,
// « Dans ton cloud » restait figé sur la dernière copie iCloud (même clé que lib/v2/sauvegarde/enLigne.ts)
const ENLIGNE_KEY = 'yoroi.sauvegardeEnLigne.etat';

/** La date de la dernière sauvegarde en ligne réussie, lue dans l'état local de la sauvegarde en ligne */
export function derniereEnLigne(brut: string | null): string | null {
  try {
    const v = brut ? JSON.parse(brut) : null;
    return v && typeof v.derniere === 'string' ? v.derniere : null;
  } catch {
    return null;
  }
}

const toTime = (iso: string | null) => {
  const t = iso ? new Date(iso).getTime() : 0;
  return Number.isFinite(t) ? t : 0;
};

/** Date de la derniere copie envoyee hors du telephone (partage vers le cloud, dossier cloud relie, coffre iCloud), ou null */
export async function getLastOffPhoneBackupDate(): Promise<Date | null> {
  try {
    const [m, c, i, e] = await Promise.all([AsyncStorage.getItem(MANUAL_KEY), AsyncStorage.getItem(CLOUD_KEY), AsyncStorage.getItem(ICLOUD_KEY), AsyncStorage.getItem(ENLIGNE_KEY)]);
    const best = Math.max(toTime(m), toTime(c), toTime(i), toTime(derniereEnLigne(e)));
    return best ? new Date(best) : null;
  } catch {
    return null;
  }
}

/** Ouvre la feuille de partage avec une sauvegarde complete (a ranger dans le cloud) */
export async function sauvegarderMaintenant(): Promise<boolean> {
  try {
    const { exportDataToJSON } = await import('@/lib/exportService');
    return await exportDataToJSON();
  } catch (e) {
    logger.warn('[Sauvegarde] export impossible', e);
    return false;
  }
}

/**
 * Conseil doux, une seule fois (apres la visite guidee) : pas de compte, tout est sur le telephone,
 * une copie dans ton cloud de temps en temps. Aucune obligation.
 */
export async function proposerSauvegardeDouce(): Promise<void> {
  try {
    if ((await AsyncStorage.getItem(TIP_SEEN_KEY)) === '1') return;
    await AsyncStorage.setItem(TIP_SEEN_KEY, '1');
    const cloud = Platform.OS === 'android' ? 'Google Drive' : 'iCloud Drive';
    const { lireProtection, etatProtection, rappelsMasques } = await import('./copieAuto');
    const etat = etatProtection(await lireProtection());
    // 7 novembre 2026 : la copie automatique marche (ou part toute seule dans iCloud) : pas de conseil
    if (rappelsMasques(etat)) return;
    const illustration = await illustrer('sauvegarde');
    const auto = etat === 'a_activer';
    const { etapesSelecteur } = await import('@/components/yoroi/v2/sauvegarde/lancerCopieAuto');
    appAlert(
      traduire('Tes données, chez toi'),
      auto
        ? traduire("YOROI n’a ni compte ni serveur : tout ce que tu notes reste sur ce téléphone. Active la copie automatique : une copie part chaque jour dans {0}, même si tu changes de téléphone.\n\n{1}", cloud, etapesSelecteur())
        : traduire("YOROI n’a ni compte ni serveur : tout ce que tu notes reste sur ce téléphone. Une copie dans {0} le protège, même si tu changes de téléphone. Pour la remettre un jour : « J’ai déjà une sauvegarde », au premier écran.", cloud),
      [
        { text: traduire('Plus tard'), style: 'cancel' },
        {
          // 18 octobre 2026 : la copie automatique d'abord (dossier choisi une fois), sinon la copie a la main
          text: auto ? traduire('Activer la copie automatique') : traduire('Faire ma copie'),
          isPreferred: true,
          onPress: () => {
            if (!auto) return void sauvegarderMaintenant();
            void import('@/components/yoroi/v2/sauvegarde/lancerCopieAuto').then((m) => m.choisirDossierEtCopier());
          },
        },
      ],
      illustration ? { illustration } : undefined,
    );
  } catch {
    // jamais bloquant
  }
}
