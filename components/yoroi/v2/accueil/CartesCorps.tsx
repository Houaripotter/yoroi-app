/**
 * Cartes « corps » de l'Accueil (5 décembre 2026, Houari : « tout ce qu'il faut rajouter, hyper intuitif »).
 * Ces fonctions existaient déjà dans YOROI mais restaient cachées. Ici, une seule carte à la fois, au bon moment :
 *
 * 1. « Ta balance peut remplir ton poids » : tu notes ton poids à la main (au moins 2 pesées en 60 jours) et
 *    aucune pesée ne vient d'une balance par Apple Santé ou Health Connect. Presque toutes les apps de balance
 *    écrivent dans Santé, et YOROI lit Santé : il suffit de relier. « Plus tard » la masque pour de bon.
 * 2. « C'est le jour de tes mesures » : tu as déjà pris des mensurations ou une photo, et la dernière date
 *    d'au moins 4 semaines. « Plus tard » la repousse de 2 semaines.
 * 3. « Mesure ton corps, pas seulement ton poids » : tu t'entraînes depuis un moment (3 séances ou plus) mais
 *    tu n'as jamais pris de mesures ni de photo. Une seule fois, « Plus tard » la masque pour de bon.
 *
 * Jamais en démo. Rien d'inventé : tout vient de tes pesées, mesures et photos.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPhotos, getTrainingsCount, getWeights } from '@/lib/database';
import { loadMeasures } from '@/lib/v2/progres/measures';
import { demoActive } from '@/lib/v2/demo/garde';
import { DATA_CHANGED_EVENT } from '@/lib/v2/useWeightData';
import { localISO } from '@/lib/v2/accueil/hydration';
import { logger } from '@/lib/security/logger';
import { CarteInvitation, TRAITS } from './CarteInvitation';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';

const CLE_BALANCE = 'yoroi_carte_balance_masquee';
const CLE_RAPPEL = 'yoroi_carte_rappel_corps_jusqua';
const CLE_DECOUVERTE = 'yoroi_carte_decouverte_corps_masquee';

/** Sources écrites par YOROI lui-même : tout le reste vient d'une balance ou d'une app, par Santé */
const SOURCES_YOROI = new Set(['manual', 'csv', 'import', 'onboarding', 'demo', 'yoroi', 'unknown', '']);

const JOURS_RAPPEL = 28;
const JOURS_REPOS = 14;

export type CarteCorps =
  | { type: 'balance' }
  | { type: 'rappel'; jours: number; mesures: boolean; photos: boolean }
  | { type: 'decouverte' };

/** Logique pure (testée) : quelle carte montrer, ou aucune */
export function choisirCarteCorps(e: {
  aujourdhui: string;
  pesees: { date: string; source?: string | null }[];
  derniereMesure: string | null;
  dernierePhoto: string | null;
  seancesManuelles: number;
  balanceMasquee: boolean;
  rappelJusqua: string | null;
  decouverteMasquee: boolean;
}): CarteCorps | null {
  const ecart = (d: string) => Math.round((Date.parse(e.aujourdhui) - Date.parse(String(d).slice(0, 10))) / 86400000);
  const recentes = e.pesees.filter((p) => ecart(p.date) >= 0 && ecart(p.date) <= 60);
  const viaBalance = recentes.some((p) => !SOURCES_YOROI.has(String(p.source ?? '').toLowerCase()));
  if (!e.balanceMasquee && recentes.length >= 2 && !viaBalance) return { type: 'balance' };

  const dates = [e.derniereMesure, e.dernierePhoto].filter((d): d is string => !!d);
  if (dates.length) {
    const derniere = dates.sort().reverse()[0];
    const jours = ecart(derniere);
    const enRepos = !!e.rappelJusqua && e.rappelJusqua > e.aujourdhui;
    if (jours >= JOURS_RAPPEL && !enRepos) return { type: 'rappel', jours, mesures: !!e.derniereMesure, photos: !!e.dernierePhoto };
    return null;
  }
  if (!e.decouverteMasquee && e.seancesManuelles >= 3) return { type: 'decouverte' };
  return null;
}

const plusTot = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);

export function useCarteCorps() {
  const [carte, setCarte] = useState<CarteCorps | null>(null);

  const relire = useCallback(async () => {
    try {
      if (await demoActive().catch(() => true)) return setCarte(null);
      const [pesees, mesures, photos, seances, balance, rappel, decouverte] = await Promise.all([
        getWeights(60).catch(() => []),
        loadMeasures().catch(() => []),
        getPhotos().catch(() => []),
        getTrainingsCount().then((c) => c.manual).catch(() => 0),
        AsyncStorage.getItem(CLE_BALANCE).catch(() => null),
        AsyncStorage.getItem(CLE_RAPPEL).catch(() => null),
        AsyncStorage.getItem(CLE_DECOUVERTE).catch(() => null),
      ]);
      const derniereMesure = mesures.reduce<string | null>((a, m) => plusTot(a, String(m.date).slice(0, 10)), null);
      const dernierePhoto = (photos ?? []).reduce<string | null>((a, p) => plusTot(a, String(p.date).slice(0, 10)), null);
      setCarte(
        choisirCarteCorps({
          aujourdhui: localISO(),
          pesees: (pesees ?? []).map((p) => ({ date: String(p.date), source: (p as { source?: string }).source ?? null })),
          derniereMesure,
          dernierePhoto,
          seancesManuelles: seances,
          balanceMasquee: balance === 'true',
          rappelJusqua: rappel,
          decouverteMasquee: decouverte === 'true',
        }),
      );
    } catch (e) {
      logger.warn('[Accueil] cartes corps : lecture impossible', e);
      setCarte(null);
    }
  }, []);

  useEffect(() => {
    void relire();
    const sub = DeviceEventEmitter.addListener(DATA_CHANGED_EVENT, () => void relire());
    return () => sub.remove();
  }, [relire]);

  const plusTard = useCallback(async () => {
    const c = carte;
    setCarte(null);
    try {
      if (c?.type === 'balance') await AsyncStorage.setItem(CLE_BALANCE, 'true');
      else if (c?.type === 'decouverte') await AsyncStorage.setItem(CLE_DECOUVERTE, 'true');
      else if (c?.type === 'rappel') {
        const d = new Date();
        d.setDate(d.getDate() + JOURS_REPOS);
        await AsyncStorage.setItem(CLE_RAPPEL, localISO(d));
      }
    } catch (e) {
      logger.warn('[Accueil] cartes corps : drapeau non enregistre', e);
    }
  }, [carte]);

  return { carte, plusTard };
}

type Controle = ReturnType<typeof useCarteCorps>;

export function CarteCorpsAccueil({ controle }: { controle: Controle }) {
  const router = useRouter();
  const c = controle.carte;
  if (!c) return null;
  const sante = Platform.OS === 'android' ? 'Health Connect' : 'Apple Santé';

  if (c.type === 'balance') {
    return (
      <CarteInvitation
        icone={TRAITS.boucle}
        sticker="balance"
        titre={traduire('Ta balance peut remplir ton poids')}
        texte={traduire('Tu notes ton poids à la main. Si ta balance a une app, elle envoie ta pesée à {0} et YOROI la reçoit toute seule.', sante)}
        cases={[
          { icone: TRAITS.boucle, sticker: 'balance', libelle: traduire('Tu montes sur ta balance') },
          { icone: TRAITS.boucle, sticker: 'sante_appareils', libelle: traduire('Son app l’envoie à {0}', sante) },
          { icone: TRAITS.boucle, sticker: 'poids', libelle: traduire('Ton poids arrive ici') },
        ]}
        info={{ texte: traduire('Dans l’app de ta balance, active le partage avec {0}.', sante) }}
        bouton={{ libelle: traduire('Relier ma balance'), onPress: () => router.push('/health-connect' as never) }}
        bouton2={{ libelle: traduire('Pas d’app ? Prends-la en photo'), onPress: () => router.push('/balance-photo' as never) }}
        plusTard={() => void controle.plusTard()}
      />
    );
  }

  if (c.type === 'rappel') {
    const semaines = Math.floor(c.jours / 7);
    return (
      <CarteInvitation
        icone={TRAITS.calendrier}
        sticker="metre_ruban"
        titre={traduire('C’est le jour de tes mesures')}
        texte={traduirePluriel(semaines, semaines > 1, 'Ton dernier bilan date de {0} semaine. Deux minutes suffisent pour voir ce qui a changé.', 'Ton dernier bilan date de {0} semaines. Deux minutes suffisent pour voir ce qui a changé.', semaines)}
        cases={[
          { icone: TRAITS.calendrier, sticker: 'metre_ruban', libelle: traduire('Tes tours') },
          { icone: TRAITS.calendrier, sticker: 'appareil_photo', libelle: traduire('Une photo') },
          { icone: TRAITS.calendrier, sticker: 'bilan', libelle: traduire('Avant et après') },
        ]}
        bouton={{ libelle: traduire('Prendre mes mesures'), onPress: () => router.push('/measurements' as never) }}
        bouton2={{ libelle: traduire('Prendre une photo'), onPress: () => router.push('/photos' as never) }}
        plusTard={() => void controle.plusTard()}
      />
    );
  }

  return (
    <CarteInvitation
      icone={TRAITS.calendrier}
      sticker="corps"
      titre={traduire('Mesure ton corps, pas seulement ton poids')}
      texte={traduire('Quand tu prends du muscle, la balance bouge peu. Ton tour de taille et tes photos, eux, montrent le vrai changement.')}
      cases={[
        { icone: TRAITS.calendrier, sticker: 'metre_ruban', libelle: traduire('Tes tours') },
        { icone: TRAITS.calendrier, sticker: 'appareil_photo', libelle: traduire('Une photo') },
        { icone: TRAITS.calendrier, sticker: 'rappels', libelle: traduire('Une fois par mois') },
      ]}
      bouton={{ libelle: traduire('Prendre mes mesures'), onPress: () => router.push('/measurements' as never) }}
      bouton2={{ libelle: traduire('Prendre une photo'), onPress: () => router.push('/photos' as never) }}
      plusTard={() => void controle.plusTard()}
    />
  );
}

export default CarteCorpsAccueil;
