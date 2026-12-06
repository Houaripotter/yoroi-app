/**
 * Fil social (étape 3, 5 décembre 2026) : une publication et ses commentaires.
 * Chaque commentaire : Signaler (appui long), ou Supprimer (le tien, ou un commentaire sous ta publication).
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Avatar, Champ, Message } from '@/components/yoroi/v2/classements/kit';
import { FeuilleSignaler } from '@/components/yoroi/v2/classements/FeuilleSignaler';
import type { SignalementOuvert } from '@/components/yoroi/v2/classements/FeuilleSignaler';
import { CartePublication } from '@/components/yoroi/v2/fil/CartePublication';
import { ilYA, SocialPasPret, usePretSocial, demanderRegles } from '@/components/yoroi/v2/fil/commun';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { commenter, FIL_CHANGED_EVENT, LONGUEUR_COMMENTAIRE, lireCommentaires, lirePublication, supprimerCommentaire } from '@/lib/v2/social/fil';
import type { Commentaire, Publication } from '@/lib/v2/social/fil';

export default function PublicationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const social = usePretSocial();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pub, setPub] = useState<Publication | null | undefined>(undefined);
  const [coms, setComs] = useState<Commentaire[]>([]);
  const [texte, setTexte] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [signalement, setSignalement] = useState<SignalementOuvert>(null);

  const charger = useCallback(async () => {
    if (!id) return;
    try {
      const [p, cs] = await Promise.all([lirePublication(String(id)), lireCommentaires(String(id))]);
      setPub(p);
      setComs(cs);
    } catch (e) {
      logger.warn('[fil] publication', e);
      setErreur(messageErreur(codeErreur(e)));
      setPub((x) => (x === undefined ? null : x));
    }
  }, [id]);

  useEffect(() => {
    if (social.etape !== 'pret') return;
    void charger();
    const sub = DeviceEventEmitter.addListener(FIL_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [social.etape, charger]);

  const envoyer = async () => {
    if (!id || !texte.trim()) return;
    if (!(await demanderRegles())) return false;
    setOccupe(true);
    setErreur(null);
    try {
      await commenter(String(id), texte);
      setTexte('');
      return true;
    } catch (e) {
      setErreur(messageErreur(codeErreur(e)));
    } finally {
      setOccupe(false);
    }
  };

  const supprimer = (cm: Commentaire) =>
    appAlert(traduire('Supprimer ce commentaire ?'), undefined, [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Supprimer'), style: 'destructive', onPress: () => void supprimerCommentaire(cm.id).catch((e) => appAlert(traduire('Action impossible'), messageErreur(codeErreur(e)))) },
    ]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <EnTete titre={traduire('Publication')} onRetour={() => router.back()} repli="/fil" zoneSure="insets" style={{ marginHorizontal: -16 }} />
        <SocialPasPret etat={social} />
        {pub ? (
          <CartePublication
            p={pub}
            onSignaler={(p) => setSignalement({ cible: { type: 'post', id: p.id }, auteurId: p.author, pseudo: p.pseudo })}
            onRetiree={() => router.back()}
          />
        ) : pub === null ? (
          <Message texte={erreur ?? traduire('Cette publication n’est plus disponible.')} />
        ) : null}

        {pub ? (
          <View style={{ gap: 10 }}>
            {coms.map((cm) => (
              <Pressable
                key={cm.id}
                onLongPress={() => {
                  if (cm.can_delete) supprimer(cm);
                  else setSignalement({ cible: { type: 'comment', id: cm.id }, auteurId: cm.author, pseudo: cm.pseudo });
                }}
                accessibilityHint={cm.can_delete ? traduire('Appui long pour supprimer') : traduire('Appui long pour signaler')}
                style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 18, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.04)' : c.background }}
              >
                <Avatar cle={cm.avatar_key} taille={36} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Ink size={13.5} weight="black">
                    {cm.pseudo}
                    <Ink size={12} weight="medium" color={c.textMuted}>{`  ${ilYA(cm.created_at)}`}</Ink>
                  </Ink>
                  <Ink size={15} weight="medium" style={{ lineHeight: 21 }}>
                    {cm.body}
                  </Ink>
                </View>
              </Pressable>
            ))}
            <Champ
              value={texte}
              onChangeText={(t) => setTexte(t.slice(0, LONGUEUR_COMMENTAIRE))}
              placeholder={traduire('Ton commentaire')}
              multiline
              maxLength={LONGUEUR_COMMENTAIRE}
              autoCorrect
              style={{ fontSize: 15, fontWeight: '600', textAlign: 'left', paddingVertical: 12, minHeight: 56 }}
              accessibilityLabel={traduire('Ton commentaire')}
            />
            <Message texte={erreur} erreur />
            <BoutonPrincipal label={traduire('Commenter')} confirmer={traduire('Commentaire envoyé')} onPress={envoyer} loading={occupe} disabled={occupe || !texte.trim()} />
          </View>
        ) : null}
      </ScrollView>
      <FeuilleSignaler ouvert={signalement} onClose={() => setSignalement(null)} onBloque={() => void charger()} />
    </KeyboardAvoidingView>
  );
}
