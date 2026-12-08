/**
 * Fil social (étape 3, 5 décembre 2026) : tes publications, celles de tes amis et des gens que tu suis.
 * Compte privé par défaut. Pas de Realtime : on tire pour recharger, et l'écran se met à jour quand
 * une publication, un j'aime ou un commentaire change (événement YOROI_FIL_CHANGED).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DeviceEventEmitter, FlatList, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Message, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { FeuilleSignaler } from '@/components/yoroi/v2/classements/FeuilleSignaler';
import type { SignalementOuvert } from '@/components/yoroi/v2/classements/FeuilleSignaler';
import { CartePublication } from '@/components/yoroi/v2/fil/CartePublication';
import { SocialPasPret, usePretSocial } from '@/components/yoroi/v2/fil/commun';
import { traduire } from '@/lib/i18n/tr';
import { CarteHorsLigne } from '@/components/yoroi/v2/social/CarteHorsLigne';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { logger } from '@/lib/security/logger';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { FIL_CHANGED_EVENT, lireFil } from '@/lib/v2/social/fil';
import { SqueletteFil } from '@/components/yoroi/v2/fil/Squelettes';
import { StickerActualise } from '@/components/yoroi/v2/fil/Actualisation';
import { TEINTE_ACTUALISER } from '@/lib/v2/actualiser/useTirerPourActualiser';
import type { Publication } from '@/lib/v2/social/fil';

export default function FilScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const social = usePretSocial();
  const [pubs, setPubs] = useState<Publication[] | null>(null);
  const [fin, setFin] = useState(false);
  const [tire, setTire] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // 6 décembre 2026 : une erreur de lecture n'est pas un fil vide (pas de réseau le plus souvent)
  const [horsLigne, setHorsLigne] = useState(false);
  const [signalement, setSignalement] = useState<SignalementOuvert>(null);
  const enCours = useRef(false);
  const nbPubs = useRef(0);
  nbPubs.current = pubs?.length ?? 0;

  const charger = useCallback(async () => {
    try {
      const r = await lireFil(null);
      setPubs(r);
      setFin(r.length < 20);
      setErreur(null);
      setHorsLigne(false);
    } catch (e) {
      logger.warn('[fil] lecture', e);
      const code = codeErreur(e);
      setHorsLigne(code !== 'non_connecte');
      // le fil déjà affiché reste, mais on dit qu'il n'est pas à jour
      if (code !== 'non_connecte' && nbPubs.current > 0) montrerToast(traduire('Pas de réseau : le fil n’est pas à jour'), 'erreur');
      setErreur(code === 'non_connecte' ? messageErreur(code) : null);
      setPubs((p) => p ?? []);
    }
  }, []);

  useEffect(() => {
    if (social.etape !== 'pret') return;
    void charger();
    const sub = DeviceEventEmitter.addListener(FIL_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [social.etape, charger]);

  const suite = async () => {
    if (fin || enCours.current || !pubs?.length) return;
    enCours.current = true;
    try {
      const r = await lireFil(pubs[pubs.length - 1].created_at);
      setPubs((p) => [...(p ?? []), ...r.filter((x) => !(p ?? []).some((y) => y.id === x.id))]);
      if (r.length < 20) setFin(true);
    } catch (e) {
      logger.warn('[fil] suite', e);
      montrerToast(traduire('Pas de réseau : la suite du fil arrivera plus tard'), 'erreur');
    } finally {
      enCours.current = false;
    }
  };

  const tirer = async () => {
    setTire(true);
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    await charger();
    setTire(false);
  };

  const entete = (
    <View style={{ gap: 16, marginBottom: 16 }}>
      <EnTete titre={traduire('Le fil')} sousTitre={traduire('Tes amis et les gens que tu suis')} onRetour={() => router.back()} repli="/classements" zoneSure="insets" style={{ marginHorizontal: -16 }} />
      {social.etape === 'pret' ? (
        <View style={{ gap: 8 }}>
          <BoutonPrincipal label={traduire('Publier')} onPress={() => router.push('/publier')} />
          <BoutonTexte label={traduire('Abonnés et demandes')} onPress={() => router.push('/abonnes')} />
          <Message texte={erreur} erreur />
        </View>
      ) : null}
      <StickerActualise actif={tire} />
    </View>
  );

  if (social.etape !== 'pret') {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingHorizontal: 16 }}>
        {entete}
        <SocialPasPret etat={social} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FlatList
        data={pubs ?? []}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40, maxWidth: 640, width: '100%', alignSelf: 'center' }}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListHeaderComponent={entete}
        renderItem={({ item }) => (
          <CartePublication
            p={item}
            onOuvrir={() => router.push({ pathname: '/publication/[id]', params: { id: item.id } })}
            onSignaler={(p) => setSignalement({ cible: { type: 'post', id: p.id }, auteurId: p.author, pseudo: p.pseudo })}
            onRetiree={(id, auteur) => setPubs((l) => (l ?? []).filter((x) => x.id !== id && (!auteur || x.author !== auteur)))}
          />
        )}
        ListEmptyComponent={
          pubs && horsLigne ? (
            <CarteHorsLigne onReessayer={charger} />
          ) : pubs ? (
            <Carte>
              <TeteCarte
                sticker="partager"
                teinte="menthe"
                titre={traduire('Ton fil est vide')}
                texte={traduire('Publie ta première séance, ou suis tes potes avec leur pseudo.')}
              />
            </Carte>
          ) : (
            // 8 décembre 2026 (passe premium) : la forme des publications pendant le chargement
            <SqueletteFil />
          )
        }
        onEndReached={() => void suite()}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={tire} onRefresh={() => void tirer()} tintColor={TEINTE_ACTUALISER} colors={[TEINTE_ACTUALISER]} />}
      />
      <FeuilleSignaler ouvert={signalement} onClose={() => setSignalement(null)} onBloque={() => void charger()} />
    </View>
  );
}
