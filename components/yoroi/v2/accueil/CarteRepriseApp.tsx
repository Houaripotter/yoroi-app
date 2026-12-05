/**
 * Carte « Tu viens d'une autre app ? » de l'Accueil (4 décembre 2026).
 * Houari, après le retour de Lyesse : « il faut que ce soit vraiment facile », la reprise depuis Hevy, Strong ou
 * FitNotes était cachée derrière le petit bouton Importer de l'onglet Séances. Ici, en haut de l'Accueil, pour les
 * nouveaux : tant qu'il y a moins de 3 séances notées à la main (pas celles venues de Santé), et jamais en démo.
 * Un toucher ouvre la reprise (app/reprise-hevy.tsx). « Plus tard » la masque pour de bon. Une fois les séances
 * reprises, le compte dépasse 3 et la carte s'en va toute seule.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTrainingsCount } from '@/lib/database';
import { logger } from '@/lib/security/logger';
import { CarteMessage } from '@/components/yoroi/v2/messages/CarteMessage';
import { IllusCopieFaite } from '@/components/yoroi/v2/messages/Illustrations';
import { demoActive } from '@/lib/v2/demo/garde';
import { DATA_CHANGED_EVENT } from '@/lib/v2/useWeightData';
import { tap } from './kit';
import { CarteInvitation, TRAITS } from './CarteInvitation';
import { traduire } from '@/lib/i18n/tr';

const CLE_MASQUEE = 'yoroi_carte_reprise_app_masquee';
const SEANCES_MAX = 3;

export function useCarteRepriseApp() {
  const [etat, setEtat] = useState<{ seances: number; demo: boolean; masquee: boolean } | null>(null);

  const relire = useCallback(async () => {
    const [seances, demo, masquee] = await Promise.all([
      getTrainingsCount().then((c) => c.manual).catch(() => 0),
      demoActive().catch(() => true),
      AsyncStorage.getItem(CLE_MASQUEE).then((v) => v === 'true').catch(() => false),
    ]);
    setEtat({ seances, demo, masquee });
  }, []);

  useEffect(() => {
    void relire();
    const sub = DeviceEventEmitter.addListener(DATA_CHANGED_EVENT, () => void relire());
    return () => sub.remove();
  }, [relire]);

  const masquer = useCallback(async () => {
    setEtat((e) => (e ? { ...e, masquee: true } : e));
    try {
      await AsyncStorage.setItem(CLE_MASQUEE, 'true');
    } catch (e) {
      logger.warn('[Accueil] carte reprise : drapeau non enregistre', e);
    }
  }, []);

  const visible = !!etat && !etat.demo && !etat.masquee && etat.seances < SEANCES_MAX;
  return { visible, masquer };
}

type Controle = ReturnType<typeof useCarteRepriseApp>;

export function CarteRepriseApp({ controle, fine }: { controle: Controle; fine?: boolean }) {
  const router = useRouter();
  const ouvrir = () => {
    tap();
    router.push('/reprise-hevy' as never);
  };
  // grand écran : la bande fine d'avant ; iPhone : la carte d'invitation centrée (4 décembre 2026)
  if (fine) {
    return (
      <CarteMessage
        illustration={<IllusCopieFaite size={40} disque />}
        fine
        titre={traduire('Tu viens de Hevy ou Strong ?')}
        texte={traduire('Ramène tes séances, tes exercices et ta routine en 2 minutes. Rien à refaire.')}
        principal={{ label: traduire('Ramener mes séances'), onPress: ouvrir }}
        liens={[{ label: traduire('Plus tard'), onPress: () => void controle.masquer() }]}
      />
    );
  }
  return (
    <CarteInvitation
      icone={TRAITS.echange}
      sticker="carnet"
      titre={traduire('Tu viens d’une autre app ?')}
      texte={traduire('On reprend tout pour toi. Tu continues là où tu t’étais arrêté.')}
      cases={[
        { icone: TRAITS.halteres, sticker: 'musculation', libelle: traduire('Tes séances') },
        { icone: TRAITS.coupe, sticker: 'trophee', libelle: traduire('Tes records') },
        { icone: TRAITS.calendrier, sticker: 'calendrier', libelle: traduire('Ta routine') },
      ]}
      info={{ texte: traduire('Hevy, Strong, FitNotes ou un autre fichier. 2 minutes, ton fichier reste sur ton téléphone.') }}
      bouton={{ libelle: traduire('Ramener mes séances'), onPress: ouvrir }}
      plusTard={() => void controle.masquer()}
    />
  );
}

export default CarteRepriseApp;
