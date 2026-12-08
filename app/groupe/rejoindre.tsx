/**
 * Groupes, étape 3 (8 décembre 2026) : rejoindre un groupe.
 * Le code se tape ici, arrive par un lien (yoroi://groupe/CODE, ouvert par app/groupe/[id].tsx) ou par le scanner.
 * D'abord un aperçu (photo, nom, description, nombre de membres, JAMAIS la liste des membres), puis Rejoindre.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScanQrCode } from 'lucide-react-native';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Champ, Message, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { PhotoGroupe } from '@/components/yoroi/v2/groupes/PhotoGroupe';
import { CarteChatRequis, CarteGroupesBientot } from '@/components/yoroi/v2/groupes/PartieGroupes';
import { messageGroupe, nomGenre, texteMembres } from '@/components/yoroi/v2/groupes/textesGroupes';
import { traduire } from '@/lib/i18n/tr';
import { apercuGroupe, mesGroupes, motErreur, rejoindreGroupe } from '@/lib/v2/social/groupes';
import type { ApercuGroupe } from '@/lib/v2/social/groupes';
import { codeGroupeDepuisTexte } from '@/lib/v2/social/groupesLogique';

type Acces = 'chargement' | 'ok' | 'chat_requis' | 'indisponible';

export default function RejoindreGroupeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const params = useLocalSearchParams<{ code?: string }>();
  const codeRecu = codeGroupeDepuisTexte(typeof params.code === 'string' ? params.code : '', 'yoroi');
  const [acces, setAcces] = useState<Acces>('chargement');
  const [saisie, setSaisie] = useState(codeRecu ?? '');
  const [apercu, setApercu] = useState<{ code: string; groupe: ApercuGroupe } | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const voir = async (texte: string) => {
    const code = codeGroupeDepuisTexte(texte, 'yoroi');
    if (!code) {
      setErreur(messageGroupe('code_inconnu'));
      return;
    }
    setOccupe(true);
    setErreur(null);
    try {
      setApercu({ code, groupe: await apercuGroupe(code) });
    } catch (e) {
      const mot = motErreur(e);
      if (mot === 'chat_requis' || mot === 'indisponible') setAcces(mot);
      else setErreur(messageGroupe(mot));
    } finally {
      setOccupe(false);
    }
  };

  // le compte Chat est obligatoire ; un code reçu par lien ou par QR montre tout de suite l'aperçu
  useEffect(() => {
    let vivant = true;
    mesGroupes()
      .then(() => {
        if (!vivant) return;
        setAcces('ok');
        if (codeRecu) void voir(codeRecu);
      })
      .catch((e) => {
        if (!vivant) return;
        const mot = motErreur(e);
        setAcces(mot === 'chat_requis' ? 'chat_requis' : mot === 'indisponible' ? 'indisponible' : 'ok');
        if (mot !== 'chat_requis' && mot !== 'indisponible' && codeRecu) void voir(codeRecu);
      });
    return () => {
      vivant = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rejoindre = async () => {
    if (!apercu || occupe) return;
    setOccupe(true);
    setErreur(null);
    try {
      const id = await rejoindreGroupe(apercu.code);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
      router.replace({ pathname: '/groupe/[id]', params: { id } } as never);
    } catch (e) {
      const mot = motErreur(e);
      if (mot === 'chat_requis') setAcces('chat_requis');
      else setErreur(messageGroupe(mot));
    } finally {
      setOccupe(false);
    }
  };

  let contenu: React.ReactNode = null;
  if (acces === 'chat_requis') contenu = <CarteChatRequis />;
  else if (acces === 'indisponible') contenu = <CarteGroupesBientot />;
  else if (acces === 'ok' && apercu) {
    const g = apercu.groupe;
    contenu = (
      <Carte style={{ alignItems: 'center' }}>
        <PhotoGroupe chemin={g.photo_path} taille={96} />
        <Ink size={22} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">{g.nom}</Ink>
        <Ink size={14} weight="bold" color={c.textSecondary}>{`${nomGenre(g.genre)} · ${texteMembres(g.membres)}`}</Ink>
        {g.description ? (
          <Ink size={14.5} weight="medium" style={{ textAlign: 'center', lineHeight: 21 }}>{g.description}</Ink>
        ) : null}
        <Ink size={12.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Les membres du groupe verront ton pseudo et ton avatar. Jamais ton poids ni tes données santé.')}</Ink>
        <Message texte={erreur} erreur />
        <View style={{ alignSelf: 'stretch', gap: 6 }}>
          {g.deja_membre ? (
            <BoutonPrincipal label={traduire('Ouvrir le groupe')} onPress={() => router.replace({ pathname: '/groupe/[id]', params: { id: g.id } } as never)} />
          ) : (
            <BoutonPrincipal label={traduire('Rejoindre')} loading={occupe} disabled={occupe} onPress={() => void rejoindre()} />
          )}
          <BoutonTexte label={traduire('Un autre code')} onPress={() => { setApercu(null); setSaisie(''); setErreur(null); }} />
        </View>
      </Carte>
    );
  } else if (acces === 'ok') {
    contenu = (
      <Carte>
        <Ink size={15} weight="black" style={{ textAlign: 'center' }}>{traduire('Le code du groupe')}</Ink>
        <Champ
          value={saisie}
          onChangeText={setSaisie}
          placeholder="ABCD 2345"
          autoCapitalize="characters"
          maxLength={11}
          autoFocus={!codeRecu}
          returnKeyType="go"
          onSubmitEditing={() => void voir(saisie)}
          accessibilityLabel={traduire('Le code du groupe')}
          style={{ letterSpacing: 3, fontSize: 22 }}
        />
        <Ink size={12.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('8 caractères, donnés par un membre du groupe.')}</Ink>
        <Message texte={erreur} erreur />
        <BoutonPrincipal label={traduire('Voir le groupe')} loading={occupe} disabled={occupe || !codeGroupeDepuisTexte(saisie, 'yoroi')} onPress={() => void voir(saisie)} />
        <Pressable onPress={() => { tapLeger(); router.push('/groupe/scanner' as never); }} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 48, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: pressed ? c.fillSoft : c.fillSubtle })}>
          <ScanQrCode size={20} color={c.ink} strokeWidth={2.2} />
          <Ink size={15} weight="extraBold">{traduire('Scanner son QR code')}</Ink>
        </Pressable>
      </Carte>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <EnTete titre={traduire('Rejoindre un groupe')} onRetour={() => router.back()} repli="/(tabs)/amis" zoneSure="insets" style={{ marginHorizontal: -16 }} />
        {contenu}
      </ScrollView>
    </View>
  );
}
