/**
 * Montre « Quoi de neuf dans YOROI 3.0.2 » une seule fois, au lancement, sur les onglets (1er novembre 2026).
 * Monte dans app/(tabs)/_layout.tsx : les onglets n'apparaissent qu'apres l'ecran de chargement et apres
 * l'onboarding (app/index.tsx). Un nouvel utilisateur est marque « vu » a la fin de son onboarding
 * (markWhatsNewSeen) : il ne la voit jamais. Pendant une seance en direct, la visite guidee ou la demo : on attend.
 * Decision : lib/v2/nouveautes/quoiDeNeuf.ts (testee).
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { usePathname } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QuoiDeNeuf } from './QuoiDeNeuf';
import { useVisiteEnCours } from '@/components/yoroi/v2/tour/VisiteGuidee';
import { APP_VERSION } from '@/components/yoroi/v2/espace/reglages/version';
import { loadDraft } from '@/lib/v2/seance/model';
import { decisionQuoiDeNeuf, doitDeposerNotifNouveautes, EDITION_NOUVEAUTES, estOnglet, lireVersionVue, marquerQuoiDeNeufVu, NOUVEAUTES_NOTIF_KEY, nouveautesPour, seulementEditionPour, TEXTES_QUOI_DE_NEUF } from '@/lib/v2/nouveautes/quoiDeNeuf';
import { saveNotification } from '@/lib/notificationHistoryService';
import { traduire } from '@/lib/i18n/tr';

const ports = { getItem: (k: string) => AsyncStorage.getItem(k), setItem: (k: string, v: string) => AsyncStorage.setItem(k, v) };
/** Le temps de laisser l'accueil s'installer apres l'ecran de chargement */
const DELAI_MS = 1600;

/** 18 decembre 2026 : depose une fois par edition « Les nouveautes du … » dans la cloche, pour la revoir plus tard */
async function deposerNotifNouveautes(): Promise<void> {
  let deja: string | null | undefined;
  try {
    deja = await AsyncStorage.getItem(NOUVEAUTES_NOTIF_KEY);
  } catch {
    deja = undefined;
  }
  if (!doitDeposerNotifNouveautes(deja)) return;
  const titres = nouveautesPour(Platform.OS, true).map((n) => traduire(n.titre));
  if (!titres.length) return;
  await saveNotification(traduire(TEXTES_QUOI_DE_NEUF.titreEdition), titres.join(', '), 'nouveautes', { type: 'nouveautes', edition: EDITION_NOUVEAUTES });
  await AsyncStorage.setItem(NOUVEAUTES_NOTIF_KEY, EDITION_NOUVEAUTES).catch(() => undefined);
}

export function QuoiDeNeufGate() {
  const pathname = usePathname();
  const visite = useVisiteEnCours();
  const [visible, setVisible] = useState(false);
  const [seulementEdition, setSeulementEdition] = useState(false);
  const fini = useRef(false);

  useEffect(() => {
    if (fini.current || visible) return;
    let alive = true;
    const decider = async () => {
      void deposerNotifNouveautes().catch(() => undefined);
      const versionVue = await lireVersionVue(ports);
      setSeulementEdition(seulementEditionPour(versionVue));
      let seance = false;
      try {
        seance = !!(await loadDraft());
      } catch {
        seance = false;
      }
      let demo = false;
      try {
        demo = await (await import('@/lib/demoDataService')).isDemoDataActive();
      } catch {
        demo = false;
      }
      return decisionQuoiDeNeuf({ versionApp: APP_VERSION, versionVue, surOnglet: estOnglet(pathname), seanceEnCours: seance, visiteEnCours: visite, demo });
    };
    const t = setTimeout(async () => {
      if (!alive || AppState.currentState !== 'active') return;
      const d = await decider();
      if (!alive) return;
      if (d === 'rien') fini.current = true;
      else if (d === 'montrer') setVisible(true);
      // 'attendre' : on reessaie au prochain changement d'onglet ou a la fin de la visite
    }, DELAI_MS);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [pathname, visite, visible]);

  const fermer = () => {
    fini.current = true;
    setVisible(false);
    marquerQuoiDeNeufVu(ports).catch(() => {});
  };

  return <QuoiDeNeuf visible={visible} onClose={fermer} seulementEdition={seulementEdition} />;
}

export default QuoiDeNeufGate;
