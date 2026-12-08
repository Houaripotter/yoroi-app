/**
 * Studio, rubrique Apercus : l'onboarding ecran par ecran, les deux paywalls en apercu (aucun achat
 * possible, variantes forcees en memoire : lib/v2/creator/paywallVariant), la presentation 3.0 depuis
 * l'etape choisie, la bienvenue Premium et la demande de notification de l'essai, l'ecran de chargement,
 * les fenetres vues une seule fois a rearmer, la vue gratuite et le Premium createur.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Button, Card, Row, ToggleRow } from '@/components/yoroi/v2/espace/ui';
import { usePremium } from '@/context/PremiumContext';
import { ONCE_WINDOWS, resetAllOnceWindows } from '@/lib/v2/creator/onceWindows';
import { PAYWALL_VARIANTS, setPaywallVariant, type PaywallVariant } from '@/lib/v2/creator/paywallVariant';
import { FREE_LIMITS } from '@/lib/v2/premium/limits';
import { VISITE_TITRES } from '@/components/yoroi/v2/tour/VisiteGuidee';
import { ONBOARDING_SCREEN_LABELS } from './PreviewBar';
import { ecranAPosition } from '@/lib/v2/onboarding/ordreEcrans';
import { ONBOARDING_NEUF_ACTIF } from '@/lib/v2/onboarding/interrupteur';
import { NOMS_ETAPES, ORDRE as ORDRE_NEUF } from '@/components/yoroi/v2/onboarding-neuf/parcours';
import { Chip, ChipWrap, KV, Note, SmallAction, StudioSection, SubTitle, useStudio } from './parts';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { traduire } from '@/lib/i18n/tr';
import { EssaiAnimations } from './EssaiAnimations';

type Router = ReturnType<typeof useRouter>;

/** Page 0 a 16 de l'onboarding, en apercu (rien n'est enregistre) */
export function openOnboardingPreview(router: Router, page: number) {
  setPaywallVariant('reel');
  router.push({ pathname: '/onboarding', params: { preview: 'true', page: String(page) } } as never);
}

/** 21 novembre 2026 : le nouvel onboarding (interrupteur allume), ouvert a l'ecran choisi, en apercu */
export function openOnboardingNeufPreview(router: Router, etape: string) {
  setPaywallVariant('reel');
  router.push({ pathname: '/onboarding', params: { preview: 'true', etape } } as never);
}

/** Paywall de l'app en apercu, avec la variante choisie */
export function openPaywallPreview(router: Router, variant: PaywallVariant = 'reel') {
  setPaywallVariant(variant);
  router.push('/paywall?preview=1' as never);
}

/** Visite guidee sur les vrais ecrans, depuis l'etape choisie, sans rien marquer comme vu */
export function openPresentation(router: Router, step = 0) {
  router.push(`/onboarding-tour?preview=1&step=${step}` as never);
}

// 3 novembre 2026 : les puces suivent l'ordre reel du parcours ; l'ecran ouvert est son numero interne (lib/v2/onboarding/ordreEcrans.ts)
const PAYWALL_PAGE = ecranAPosition(ONBOARDING_SCREEN_LABELS.length - 1);

export function Apercus() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const { show } = useStudio();
  const { simulateFreeUser, setSimulateFreeUser, isPremium, hasActiveSubscription } = usePremium();
  const [variant, setVariant] = useState<PaywallVariant>('reel');
  const [done, setDone] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const rearm = async (id: string) => {
    const w = ONCE_WINDOWS.find((x) => x.id === id);
    if (!w) return;
    try {
      await w.reset();
      setDone((prev) => new Set(prev).add(id));
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    } catch {
      appAlert(traduire('Oups'), traduire('Cette fenêtre n’a pas pu être réarmée.'));
    }
  };

  const rearmAll = async () => {
    setBusy(true);
    await resetAllOnceWindows();
    setDone(new Set(ONCE_WINDOWS.map((w) => w.id)));
    setBusy(false);
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  };

  const v = PAYWALL_VARIANTS.find((x) => x.id === variant) ?? PAYWALL_VARIANTS[0];
  const fmt = (n: number) => (Number.isFinite(n) ? String(n) : traduire('sans limite'));

  return (
    <StudioSection
      id="apercus"
      icon="eye"
      title={traduire("Aperçus")}
      sub={traduire("Onboarding, paywalls, présentation, chargement, fenêtres une fois")}
      keywords={traduire("onboarding paywall abonnement premium nouveautes visite guidee tour presentation bienvenue notification essai chargement splash fenetre rearmer gratuit limites")}
    >
      {/* 8 decembre 2026 (Houari) : le nouveau paywall, ton plan et le rattrapage, en premier dans le Studio */}
      <Card style={{ padding: 14, gap: 10 }}>
        <Ink size={15} weight="extraBold">{traduire("Nouveau paywall et rattrapage")}</Ink>
        <ChipWrap>
          <Chip label={traduire("Paywall 1 · ton plan")} onPress={() => openOnboardingNeufPreview(router, 'paywall1')} />
          <Chip label={traduire("Paywall 2 · rappel")} onPress={() => openOnboardingNeufPreview(router, 'paywall2')} />
          <Chip label={traduire("Paywall 3 · offre")} onPress={() => openOnboardingNeufPreview(router, 'paywall')} />
          <Chip label={traduire("Offre de rattrapage")} onPress={() => openOnboardingNeufPreview(router, 'rattrapage')} />
          <Chip label={traduire("Paywall de l’app")} onPress={() => { setPaywallVariant('reel'); router.push('/paywall?preview=1&neuf=1' as never); }} />
        </ChipWrap>
        <Note>{traduire("Ce que verront les nouveaux utilisateurs quand le nouvel onboarding sera allumé. Aucun achat possible.")}</Note>
      </Card>

      <Card style={{ padding: 14, gap: 10 }}>
        <Ink size={15} weight="extraBold">{traduire("Onboarding, écran par écran")}</Ink>
        <ChipWrap>
          {ONBOARDING_NEUF_ACTIF
            ? ORDRE_NEUF.map((e, i) => (
                <Chip key={e} label={`${i + 1}. ${NOMS_ETAPES[e]}`} accessibilityLabel={traduire("Ouvrir l’écran {0}, {1}", i + 1, NOMS_ETAPES[e])} onPress={() => openOnboardingNeufPreview(router, e)} />
              ))
            : ONBOARDING_SCREEN_LABELS.map((label, i) => (
                <Chip key={label} label={`${i + 1}. ${label}`} accessibilityLabel={traduire("Ouvrir l’écran {0}, {1}", i + 1, label)} onPress={() => openOnboardingPreview(router, ecranAPosition(i))} />
              ))}
        </ChipWrap>
        <Note>{traduire("Une barre en bas te fait passer d’un écran à l’autre, la croix ferme. Aucune réponse, pesée ou achat n’est enregistré.")}</Note>
      </Card>

      <EssaiAnimations />

      {/* 23 novembre 2026 : les pages du parcours facon INRO restent visibles en apercu, meme avec l'onboarding de base */}
      {/* 8 decembre 2026 (Houari) : le parcours facon INRO retire du Studio, l'onboarding de base reste */}

      <Card style={{ padding: 14, gap: 10 }}>
        <Ink size={15} weight="extraBold">{traduire("Paywall, en aperçu sans achat")}</Ink>
        <ChipWrap>
          {PAYWALL_VARIANTS.map((x) => (
            <Chip key={x.id} label={traduire(x.label)} on={variant === x.id} onPress={() => setVariant(x.id)} />
          ))}
        </ChipWrap>
        <Ink size={13} color={c.textSecondary}>{traduire(v.sub)}</Ink>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button tone="accent" small label={traduire("De l’app")} onPress={() => openPaywallPreview(router, variant)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              tone="ghost"
              small
              label={traduire("De l’onboarding")}
              onPress={() => {
                setPaywallVariant(variant);
                if (ONBOARDING_NEUF_ACTIF) router.push({ pathname: '/onboarding', params: { preview: 'true', etape: 'paywall1' } } as never);
                else router.push({ pathname: '/onboarding', params: { preview: 'true', page: String(PAYWALL_PAGE) } } as never);
              }}
            />
          </View>
        </View>
        <Note>{traduire("La variante vit en mémoire et ne s’applique qu’en aperçu : achat et restauration sont bloqués, le store n’est jamais appelé pour acheter. Sans offres du store (Expo Go, web), des prix d’exemple s’affichent avec un bandeau.")}</Note>
      </Card>

      <Card>
        <Row first icon="crown" label={traduire("Bienvenue Premium")} sub={traduire("L’écran après l’achat, avec la fin de l’essai")} onPress={() => openPaywallPreview(router, 'bienvenue')} />
        <Row icon="bell" label={traduire("Notification de l’essai")} sub={traduire("« C’est parti » montre la demande du téléphone, sans rien programmer")} onPress={() => openPaywallPreview(router, 'bienvenue')} />
        <Row icon="restore" label={traduire("Premium restauré")} sub={traduire("L’écran après une restauration d’achat")} onPress={() => openPaywallPreview(router, 'restaure')} />
      </Card>

      <Card style={{ padding: 14, gap: 10 }}>
        <Ink size={15} weight="extraBold">{traduire("Visite guidée")}</Ink>
        <Ink size={13} color={c.textSecondary}>{traduire("Elle remplace les nouveautés de la 3.0 : les vrais écrans, le doigt et la voix. Choisis l’étape de départ.")}</Ink>
        <ChipWrap>
          {VISITE_TITRES.map((t, i) => (
            <Chip key={t} label={`${i + 1}. ${t}`} accessibilityLabel={traduire("Ouvrir la visite à l’étape {0}, {1}", i + 1, t)} onPress={() => openPresentation(router, i)} />
          ))}
        </ChipWrap>
        <Note>{traduire("Rien n’est marqué comme vu : la vraie fenêtre reste armée si elle l’était.")}</Note>
      </Card>

      <Card>
        <Row first icon="spark" label={traduire("Écran de chargement")} sub={traduire("EcranChargement en plein écran, touche pour rejouer")} onPress={() => show({ kind: 'chargement' })} />
        <Row icon="grid" label={traduire("Petits indicateurs et états")} sub={traduire("ChargementPetit, ChargementBloc, états vides, erreur simulée")} onPress={() => router.push('/studio/etats' as never)} />
      </Card>

      <SubTitle>{traduire("Fenêtres vues une seule fois")}</SubTitle>
      <Card>
        {ONCE_WINDOWS.map((w, i) => (
          <Row
            key={w.id}
            first={i === 0}
            label={traduire(w.label)}
            sub={done.has(w.id) ? traduire('Réarmée, elle se remontrera') : w.sub}
            chevron={false}
            right={<SmallAction label={done.has(w.id) ? 'Fait' : traduire('Réarmer')} onPress={() => void rearm(w.id)} />}
          />
        ))}
      </Card>
      <View style={{ gap: 6 }}>
        <Button tone="ghost" icon="restore" label={traduire("Tout réarmer")} onPress={() => void rearmAll()} loading={busy} />
        <Note>{traduire("Aucune XP n’est touchée. L’accueil et le Dojo remontrent leurs fenêtres à la prochaine visite.")}</Note>
      </View>

      <SubTitle>{traduire("Gratuit et Premium")}</SubTitle>
      <Card>
        <ToggleRow
          first
          icon="eye"
          label={traduire("Vue gratuite")}
          sub={simulateFreeUser ? traduire('Tu vois les cadenas Premium comme un nouveau venu') : traduire('Voir l’app sans Premium, le temps du test')}
          value={simulateFreeUser}
          onChange={(on) => setSimulateFreeUser(on)}
        />
        <KV label={traduire("Courbes en gratuit")} value={traduire("{0} jours", FREE_LIMITS.chartDays)} />
        <KV label={traduire("Compétitions à venir")} value={fmt(FREE_LIMITS.upcomingCompetitions)} />
        <KV label={traduire("Photos de progression")} value={fmt(FREE_LIMITS.progressPhotos)} />
        <KV label={traduire("Records du carnet")} value={fmt(FREE_LIMITS.carnetBenchmarks)} />
        <KV label={traduire("Techniques du carnet")} value={fmt(FREE_LIMITS.carnetSkills)} />
      </Card>
      <Card>
        <KV
          first
          label={traduire("Premium créateur offert")}
          value={simulateFreeUser ? traduire('Masqué par la vue gratuite') : isPremium ? (hasActiveSubscription ? traduire('Abonnement réel actif') : traduire('Actif, sans achat')) : 'Inactif'}
        />
      </Card>
      <Note>{traduire("Le mode créateur ouvre Premium sans aucun achat, tant que ton jeton est valide. Les limites viennent de lib/v2/premium/limits.ts, la seule source de l’app.")}</Note>
    </StudioSection>
  );
}

export default Apercus;
