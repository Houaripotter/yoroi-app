/**
 * 8 decembre 2026 (Houari) : l'onboarding de base garde ses ecrans, seul son paywall devient le nouveau.
 * Les trois temps du nouveau paywall (promesse avec ton plan, rappel de l'essai, offre) et l'offre de rattrapage,
 * enchaines ici pour l'ecran Premium de app/onboarding.tsx. Meme logique que components/yoroi/v2/onboarding-neuf/index.tsx :
 * achats et restauration par PaywallOffre et Rattrapage, inchanges.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { safeOpenURL } from '@/lib/security/validators';
import { scheduleTrialReminder } from '@/lib/v2/onboarding/trial';
import { paywallEvent } from '@/lib/v2/premium/events';
import { RATTRAPAGE_IOS_CODE_CREE, optionRattrapage, rattrapageDejaVu } from '@/lib/v2/premium/rattrapage';
import { Welcome } from '@/components/yoroi/v2/premium/Paywall';
import { useFormules, usePremiumSur } from './formules';
import { creerMesure } from './mesure';
import { rattrapageVisible } from './parcours';
import { Promesse, Rappel } from './Paywall3';
import { PaywallOffre, type ResultatAchat } from './PaywallOffre';
import { Rattrapage } from './Rattrapage';
import { planDuPaywall, type EntreePlan } from './planCalcul';
import { PALETTE, PaletteProvider } from './theme';

const APPLE_EULA_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
type Temps = 'promesse' | 'rappel' | 'offre' | 'rattrapage';

export function PaywallEnchaine({ apercu, genre, plan, onFinish, onOpenPrivacy, onRetour }: {
  apercu: boolean;
  genre: 'h' | 'f';
  plan: EntreePlan;
  onFinish: (how: 'free' | 'premium') => void;
  onOpenPrivacy: () => void;
  /** la fleche du premier temps : l'ecran precedent de l'onboarding */
  onRetour: () => void;
}) {
  const premium = usePremiumSur();
  const formules = useFormules(apercu);
  const m = useMemo(() => creerMesure(), []);
  const [temps, setTemps] = useState<Temps>('promesse');
  const [rattrapageVu, setRattrapageVu] = useState<boolean | null>(null);
  const [bienvenue, setBienvenue] = useState<{ essaiFin: Date | null } | null>(null);
  const offreVue = useRef(false);
  useEffect(() => {
    let vivant = true;
    void rattrapageDejaVu().then((v) => vivant && setRattrapageVu(v));
    return () => {
      vivant = false;
    };
  }, []);
  const rattrapagePossible = rattrapageVisible({
    dejaVue: rattrapageVu,
    storePret: !!premium?.isStoreReady,
    plateforme: Platform.OS,
    optionAndroid: !!optionRattrapage(formules.annuel?.pkg.raw ?? null),
    codeIos: RATTRAPAGE_IOS_CODE_CREE,
    apercu,
  });
  const vuePlan = useMemo(() => planDuPaywall(plan), [plan]);
  const conditions = () => void safeOpenURL(APPLE_EULA_URL);
  const fermerPourDeBon = () => {
    paywallEvent('continuer_gratuit', { source: 'onboarding', apercu });
    onFinish('free');
  };
  const apresAchat = (r: ResultatAchat) => setBienvenue({ essaiFin: r.essaiFin });
  const finBienvenue = async () => {
    const fin = bienvenue?.essaiFin ?? null;
    if (!apercu && fin && fin.getTime() - 2 * 86400000 > Date.now() + 3600000) await scheduleTrialReminder(fin).catch(() => undefined);
    setBienvenue(null);
    onFinish('premium');
  };

  return (
    <PaletteProvider value={PALETTE}>
      <View style={{ flex: 1, backgroundColor: PALETTE.bg }}>
        {temps === 'promesse' ? (
          <Promesse formules={formules} onNext={() => setTemps(formules.annuel?.essai ? 'rappel' : 'offre')} onBack={onRetour} onReessayer={() => void premium?.reloadOffers()} reprise={null} plan={vuePlan} />
        ) : temps === 'rappel' ? (
          <Rappel essaiJours={formules.annuel?.essai?.days ?? 7} onNext={() => setTemps('offre')} onBack={() => setTemps('promesse')} />
        ) : (
          <View style={{ flex: 1 }}>
            <PaywallOffre
              formules={formules}
              apercu={apercu}
              onAchat={apresAchat}
              onFermer={() => {
                if (offreVue.current || !rattrapagePossible) fermerPourDeBon();
                else setTemps('rattrapage');
              }}
              onAnnule={() => {
                if (rattrapagePossible && !offreVue.current) setTemps('rattrapage');
              }}
              onConditions={conditions}
              onConfidentialite={onOpenPrivacy}
              onReessayer={() => void premium?.reloadOffers()}
              reprise={null}
            />
            {temps === 'rattrapage' ? (
              <Rattrapage
                formules={formules}
                apercu={apercu}
                mesure={m}
                onAchat={() => apresAchat({ essaiFin: null })}
                onFermer={() => {
                  offreVue.current = true;
                  fermerPourDeBon();
                }}
                onConditions={conditions}
              />
            ) : null}
          </View>
        )}
        {bienvenue ? <Welcome genre={genre} restored={false} trialEnd={bienvenue.essaiFin} reminder={!!bienvenue.essaiFin} onDone={() => void finBienvenue()} /> : null}
      </View>
    </PaletteProvider>
  );
}
