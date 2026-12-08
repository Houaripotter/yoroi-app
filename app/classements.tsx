/**
 * Classements entre amis, étape 1 (5 décembre 2026, plan validé par Houari : /coach/plan_supabase.md).
 *
 * Tout est facultatif. Interrupteur éteint par défaut : l'app reste 100 % locale.
 *  1. Éteint : la présentation, ce qui part du téléphone et ce qui n'en part jamais, l'âge minimum, « Activer ».
 *  2. Allumé : la connexion Apple (iPhone) ou Google (Android).
 *  3. Le pseudo et l'avatar (stickers de l'app).
 *  4. Le classement de la semaine et du mois entre amis, le code ami, les amis (retirer, bloquer),
 *     l'interrupteur des kilos, éteindre, supprimer mon compte.
 * À l'ouverture, la semaine part par submit_week (lib/v2/social/envoi.ts). Pas de Realtime : on tire pour recharger.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DeviceEventEmitter, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { LargeurPage } from '@/components/yoroi/v2/PageLarge';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Amis } from '@/components/yoroi/v2/classements/Amis';
import { ChoixProfil } from '@/components/yoroi/v2/classements/ChoixProfil';
import { CodeAmi } from '@/components/yoroi/v2/classements/CodeAmi';
import { Avatar, BoutonTexte, Carte, Message, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { ClassementPublic } from '@/components/yoroi/v2/classements/ClassementPublic';
import { Presentation } from '@/components/yoroi/v2/classements/Presentation';
import { Reglages } from '@/components/yoroi/v2/classements/Reglages';
import { Tableau } from '@/components/yoroi/v2/classements/Tableau';
import { getProfile } from '@/lib/database';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { usePageLarge } from '@/lib/v2/nav/useGrandEcran';
import { codeErreur, lireAmis, lireBloques, lireMonProfil, messageErreur, terminerLocalement } from '@/lib/v2/social/compte';
import type { Ami, MonProfil } from '@/lib/v2/social/compte';
import { connexionDisponible, seConnecter } from '@/lib/v2/social/connexion';
import type { Fournisseur } from '@/lib/v2/social/connexion';
import { envoyerALOuverture } from '@/lib/v2/social/envoi';
import { dateLocale, lundiDe } from '@/lib/v2/social/resumeSemaine';
import { CLASSEMENTS_CHANGED_EVENT, ecrireInterrupteur, idConnecte, lireInterrupteur, serveurConfigure } from '@/lib/v2/social/supabase';

type Etape = 'chargement' | 'presentation' | 'non_configure' | 'connexion' | 'profil' | 'pret' | 'erreur';

type ProfilLocal = { birth_date?: string | null; age?: number | null } | null;

export default function ClassementsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const page = usePageLarge(false);

  const [etape, setEtape] = useState<Etape>('chargement');
  const [profilLocal, setProfilLocal] = useState<ProfilLocal>(null);
  const [moi, setMoi] = useState<MonProfil | null>(null);
  const [amis, setAmis] = useState<Ami[]>([]);
  const [bloques, setBloques] = useState<Ami[]>([]);
  const [fournisseur, setFournisseur] = useState<Fournisseur | null>(null);
  const [modifier, setModifier] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [tire, setTire] = useState(false);
  const [rafraichir, setRafraichir] = useState(0);
  const vivant = useRef(true);
  const lundi = lundiDe(dateLocale(new Date()));

  const chargerAmis = useCallback(async () => {
    const [a, b] = await Promise.all([lireAmis(), lireBloques()]);
    if (!vivant.current) return;
    setAmis(a);
    setBloques(b);
    setRafraichir((n) => n + 1);
  }, []);

  const charger = useCallback(async () => {
    try {
      const local = await getProfile().catch(() => null);
      if (vivant.current) setProfilLocal(local ? { birth_date: local.birth_date ?? null, age: local.age ?? null } : null);
      if (!(await lireInterrupteur())) {
        if (vivant.current) setEtape('presentation');
        return;
      }
      if (!serveurConfigure()) {
        if (vivant.current) setEtape('non_configure');
        return;
      }
      if (!(await idConnecte())) {
        const f = await connexionDisponible();
        if (vivant.current) {
          setFournisseur(f);
          setEtape('connexion');
        }
        return;
      }
      const p = await lireMonProfil();
      if (!vivant.current) return;
      setMoi(p);
      if (!p) {
        setEtape('profil');
        return;
      }
      setEtape('pret');
      setErreur(null);
      // la semaine part à l'ouverture de l'écran (au plus une fois par heure), puis on lit le classement
      await envoyerALOuverture().catch((e) => logger.warn('[classements] envoi à l’ouverture', e));
      await chargerAmis();
    } catch (e) {
      logger.warn('[classements] chargement', e);
      if (!vivant.current) return;
      setErreur(messageErreur(codeErreur(e)));
      setEtape((x) => (x === 'chargement' ? 'erreur' : x));
    }
  }, [chargerAmis]);

  // chargement une seule fois au montage, puis seulement quand quelque chose change (règle du projet)
  useEffect(() => {
    vivant.current = true;
    void charger();
    const sub = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, () => {
      void chargerAmis().catch(() => {});
    });
    return () => {
      vivant.current = false;
      sub.remove();
    };
  }, [charger, chargerAmis]);

  const activer = async () => {
    await ecrireInterrupteur(true);
    setEtape('chargement');
    await charger();
  };

  const connexion = async () => {
    setOccupe(true);
    setErreur(null);
    const r = await seConnecter();
    setOccupe(false);
    if (r.ok) {
      setEtape('chargement');
      await charger();
    } else if (r.raison !== 'annule') {
      setErreur(r.raison === 'indisponible' ? traduire('La connexion n’est pas disponible sur ce téléphone.') : traduire('La connexion a échoué. Réessaie.'));
    }
  };

  const eteindre = async () => {
    await terminerLocalement();
    setMoi(null);
    setEtape('presentation');
  };

  const tirer = async () => {
    setTire(true);
    try {
      await chargerAmis();
    } catch (e) {
      setErreur(messageErreur(codeErreur(e)));
    } finally {
      setTire(false);
    }
  };

  let contenu: React.ReactNode = null;
  if (etape === 'chargement') {
    contenu = (
      <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', paddingVertical: 40 }}>
        {traduire('Chargement')}
      </Ink>
    );
  } else if (etape === 'presentation') {
    contenu = <Presentation profilLocal={profilLocal} onActiver={() => void activer()} />;
  } else if (etape === 'non_configure') {
    contenu = (
      <Carte>
        <TeteCarte sticker="hors_ligne" teinte="creme" titre={traduire('Bientôt disponible')} texte={traduire('Les classements entre amis ne sont pas encore ouverts dans cette version de l’app.')} />
        <BoutonTexte label={traduire('Éteindre les classements')} onPress={() => void eteindre()} />
      </Carte>
    );
  } else if (etape === 'connexion') {
    contenu = (
      <Carte>
        <TeteCarte
          sticker="cle"
          teinte="bleu"
          titre={traduire('Connecte toi')}
          texte={traduire('Pas de mot de passe, pas d’adresse mail à taper. On ne demande ni ton nom ni ton adresse mail.')}
        />
        {fournisseur ? (
          <BoutonPrincipal label={fournisseur === 'apple' ? traduire('Continuer avec Apple') : traduire('Continuer avec Google')} onPress={() => void connexion()} loading={occupe} disabled={occupe} />
        ) : (
          <Message texte={traduire('La connexion Apple ou Google arrive avec la prochaine version de l’app.')} />
        )}
        <Message texte={erreur} erreur />
        <BoutonTexte label={traduire('Éteindre les classements')} onPress={() => void eteindre()} />
      </Carte>
    );
  } else if (etape === 'profil' || (etape === 'pret' && modifier)) {
    contenu = (
      <ChoixProfil
        actuel={moi}
        onFini={(p) => {
          setMoi(p);
          setModifier(false);
          if (etape === 'profil') {
            setEtape('chargement');
            void charger();
          }
        }}
        onAnnuler={moi ? () => setModifier(false) : () => void eteindre()}
        onPhoto={(p) => setMoi((m) => (m ? { ...m, ...p } : p))}
      />
    );
  } else if (etape === 'pret' && moi) {
    contenu = (
      <View style={{ gap: 16 }}>
        <Carte style={{ alignItems: 'center', gap: 8 }}>
          <Avatar cle={moi.avatar_key} taille={72} />
          <Ink size={20} weight="black" style={{ textAlign: 'center' }}>
            {moi.pseudo}
          </Ink>
          {/* 6 décembre 2026 : ta photo de profil, que seuls tes amis voient */}
          <BoutonTexte label={traduire('Ma photo et mon pseudo')} onPress={() => setModifier(true)} />
        </Carte>
        <Message texte={erreur} erreur />
        <Tableau moi={moi} amis={amis} lundi={lundi} rafraichir={rafraichir} />
        {/* 5 décembre 2026 : étape 3, le fil social, avec le même compte */}
        <Carte>
          <TeteCarte sticker="partager" teinte="menthe" titre={traduire('Le fil')} texte={traduire('Publie tes séances, aime et commente celles de tes potes. Compte privé par défaut.')} />
          <BoutonPrincipal label={traduire('Ouvrir le fil')} onPress={() => router.push('/fil')} />
          <BoutonTexte label={traduire('Abonnés et demandes')} onPress={() => router.push('/abonnes')} />
        </Carte>
        {/* 5 décembre 2026 : étape 2, les classements publics par sport et catégorie de poids */}
        <ClassementPublic moi={moi} onChange={(p) => setMoi((m) => (m ? { ...m, ...p } : m))} />
        <CodeAmi />
        <Amis amis={amis} bloques={bloques} />
        <Reglages
          moi={moi}
          onModifierProfil={() => setModifier(true)}
          onFini={() => {
            setMoi(null);
            setEtape('presentation');
          }}
          // 8 décembre 2026 : après « Se déconnecter », l'écran de connexion habituel (les classements restent allumés)
          onDeconnecte={() => {
            setMoi(null);
            setEtape('chargement');
            void charger();
          }}
        />
      </View>
    );
  } else {
    contenu = (
      <Carte>
        <TeteCarte sticker="nuage_alerte" teinte="peche" titre={traduire('Classements indisponibles')} texte={erreur ?? messageErreur('reseau')} />
        <BoutonPrincipal
          label={traduire('Réessayer')}
          onPress={() => {
            setEtape('chargement');
            void charger();
          }}
        />
      </Carte>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <LargeurPage actif={page.grand} largeur={page.largeur}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: page.grand ? page.marge : 16, paddingBottom: insets.bottom + 40, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={etape === 'pret' ? <RefreshControl refreshing={tire} onRefresh={() => void tirer()} /> : undefined}
        >
          <EnTete titre={traduire('Classements')} sousTitre={traduire('Entre amis et en public, facultatif')} onRetour={() => router.back()} repli="/(tabs)/dojo" zoneSure="insets" style={{ marginHorizontal: -16 }} />
          {contenu}
        </ScrollView>
      </LargeurPage>
    </View>
  );
}
