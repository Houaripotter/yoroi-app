/**
 * Fil social (étape 3, 5 décembre 2026) : ce que partagent les écrans du fil.
 *  - usePretSocial : vrai quand les classements sont allumés, la personne connectée et son pseudo choisi ;
 *  - PasPret : la carte qui renvoie vers Classements sinon ;
 *  - ilYA : « il y a 5 min », « hier », « 3 déc. ».
 */
import React, { useEffect, useRef, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useRouter } from 'expo-router';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Carte, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { jourMois, traduire } from '@/lib/i18n/tr';
import { lireMonProfil } from '@/lib/v2/social/compte';
import type { MonProfil } from '@/lib/v2/social/compte';
import { CLASSEMENTS_CHANGED_EVENT, idConnecte, reprendreCompteExistant, serveurConfigure } from '@/lib/v2/social/supabase';
import { CarteHorsLigne } from '@/components/yoroi/v2/social/CarteHorsLigne';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { accepterRegles, reglesAcceptees } from '@/lib/v2/social/fil';

// 6 décembre 2026 (audit « casse ton app ») : sans réseau, « hors_ligne » au lieu de « Active d'abord les classements »
export type EtatSocial = { etape: 'chargement' } | { etape: 'pas_pret' } | { etape: 'hors_ligne'; reessayer: () => void } | { etape: 'pret'; moi: MonProfil };

export function usePretSocial(): EtatSocial {
  const [etat, setEtat] = useState<EtatSocial>({ etape: 'chargement' });
  const [essai, setEssai] = useState(0);
  const etapeVue = useRef<EtatSocial['etape']>('chargement');
  etapeVue.current = etat.etape;
  useEffect(() => {
    let vivant = true;
    (async () => {
      try {
        if (!serveurConfigure() || !(await reprendreCompteExistant()) || !(await idConnecte())) {
          if (vivant) setEtat({ etape: 'pas_pret' });
          return;
        }
        const moi = await lireMonProfil();
        if (vivant) setEtat(moi ? { etape: 'pret', moi } : { etape: 'pas_pret' });
      } catch {
        if (vivant) setEtat({ etape: 'hors_ligne', reessayer: () => setEssai((n) => n + 1) });
      }
    })();
    // 8 décembre 2026 : « Se déconnecter » : l'écran repasse tout de suite à « non connecté » (lecture locale, sans réseau)
    // 14 décembre 2026 : et dans l'autre sens, une fois connecté (ou le pseudo choisi), l'écran se débloque tout seul
    const sub = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, () => {
      void idConnecte().then((id) => {
        if (!vivant) return;
        if (!id) setEtat({ etape: 'pas_pret' });
        else if (etapeVue.current === 'pas_pret') setEssai((n) => n + 1);
      }).catch(() => undefined);
    });
    return () => {
      vivant = false;
      sub.remove();
    };
  }, [essai]);
  return etat;
}

/**
 * La bonne carte quand le fil n'est pas prêt : se connecter, ou attendre le réseau.
 * 14 décembre 2026 (Houari : « je veux partager ça me dit non ») : pour publier, la carte dit « Connecte toi pour
 * publier » et « Me connecter », et la connexion s'ouvre par dessus : on revient ensuite là où on était.
 */
export function SocialPasPret({ etat, pourPublier }: { etat: EtatSocial; pourPublier?: boolean }) {
  if (etat.etape === 'pas_pret') return <PasPret pourPublier={pourPublier} />;
  if (etat.etape === 'hors_ligne') return <CarteHorsLigne onReessayer={etat.reessayer} />;
  return null;
}

export function PasPret({ pourPublier }: { pourPublier?: boolean } = {}) {
  const router = useRouter();
  return (
    <Carte>
      <TeteCarte
        sticker="groupe"
        teinte="bleu"
        titre={pourPublier ? traduire('Connecte toi pour publier') : traduire('Active d’abord les classements')}
        texte={traduire('Le fil utilise le même compte : connexion Apple ou Google, et ton pseudo. Rien n’est partagé sans ton accord.')}
      />
      <BoutonPrincipal
        label={pourPublier ? traduire('Me connecter') : traduire('Ouvrir les classements')}
        onPress={() => (pourPublier ? router.push('/classements') : router.replace('/classements'))}
      />
    </Carte>
  );
}

/** « à l'instant », « il y a 5 min », « il y a 3 h », « hier », sinon la date */
export function ilYA(iso: string, maintenant: Date = new Date()): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((maintenant.getTime() - t) / 1000));
  if (s < 60) return traduire('à l’instant');
  if (s < 3600) return traduire('il y a {0} min', Math.floor(s / 60));
  if (s < 86400) return traduire('il y a {0} h', Math.floor(s / 3600));
  if (s < 2 * 86400) return traduire('hier');
  const d = new Date(t);
  return jourMois(d, d.getFullYear() !== maintenant.getFullYear());
}

/**
 * Règles de la communauté (App Store 1.2) : à accepter une seule fois, avant la première publication ou le
 * premier commentaire. Renvoie vrai si c'est accepté (déjà, ou maintenant).
 */
export async function demanderRegles(): Promise<boolean> {
  if (await reglesAcceptees()) return true;
  return new Promise<boolean>((resoudre) => {
    appAlert(
      traduire('Les règles de la communauté'),
      traduire('Pas de nudité ni de contenu sexuel. Pas de violence choquante. Pas de haine, de harcèlement ni de moquerie. Pas de spam.\n\nChaque photo et chaque texte sont vérifiés avant d’être publiés. Un contenu signalé par trois personnes est masqué, puis revu sous 24 heures. Un compte qui ne respecte pas ces règles est retiré.\n\nTolérance zéro.'),
      [
        { text: traduire('Annuler'), style: 'cancel', onPress: () => resoudre(false) },
        { text: traduire('J’accepte'), onPress: () => { void accepterRegles().finally(() => resoudre(true)); } },
      ],
    );
  });
}
