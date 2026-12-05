/**
 * Fil social (étape 3, 5 décembre 2026) : abonnés, demandes et comptes suivis.
 *  - Compte privé (par défaut) ou public ;
 *  - Suivre quelqu'un avec son pseudo EXACT (pas d'annuaire) ;
 *  - Accepter ou refuser les demandes ; retirer un abonné ; ne plus suivre.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { Petites } from '@/components/yoroi/v2/seances/kitA';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Avatar, BoutonTexte, Carte, Champ, Message } from '@/components/yoroi/v2/classements/kit';
import { PasPret, usePretSocial } from '@/components/yoroi/v2/fil/commun';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { compteDefinirPrive, FIL_CHANGED_EVENT, lireSuivis, nePlusSuivre, repondreDemande, suivre, trouverPseudo } from '@/lib/v2/social/fil';
import type { ProfilTrouve, Suivi } from '@/lib/v2/social/fil';

function Ligne({ s, children }: { s: { pseudo: string; avatar_key: string }; children: React.ReactNode }) {
  const { theme } = useYoroiTheme();
  return (
    <View style={{ gap: 4, borderRadius: 18, padding: 10, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.04)' : theme.colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar cle={s.avatar_key} taille={42} />
        <Ink size={15.5} weight="extraBold" numberOfLines={1} style={{ flex: 1 }}>
          {s.pseudo}
        </Ink>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap' }}>{children}</View>
    </View>
  );
}

export default function AbonnesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const social = usePretSocial();
  const [prive, setPrive] = useState(true);
  const [suivis, setSuivis] = useState<Suivi[]>([]);
  const [pseudo, setPseudo] = useState('');
  const [trouve, setTrouve] = useState<ProfilTrouve | null | undefined>(undefined);
  const [info, setInfo] = useState<{ texte: string; erreur: boolean } | null>(null);
  const [occupe, setOccupe] = useState(false);

  const charger = useCallback(async () => {
    try {
      setSuivis(await lireSuivis());
    } catch (e) {
      logger.warn('[fil] abonnés', e);
    }
  }, []);

  useEffect(() => {
    if (social.etape !== 'pret') return;
    setPrive(social.moi.private_account !== false);
    void charger();
    const sub = DeviceEventEmitter.addListener(FIL_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [social, charger]);

  const action = async (f: () => Promise<unknown>, ok?: string) => {
    setInfo(null);
    try {
      await f();
      if (ok) setInfo({ texte: ok, erreur: false });
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    }
  };

  const chercher = async () => {
    setOccupe(true);
    setInfo(null);
    try {
      setTrouve(await trouverPseudo(pseudo));
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(false);
    }
  };

  const demandes = suivis.filter((s) => s.direction === 'abonne' && s.status === 'pending');
  const abonnes = suivis.filter((s) => s.direction === 'abonne' && s.status === 'accepted');
  const abonnements = suivis.filter((s) => s.direction === 'abonnement');

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <EnTete titre={traduire('Abonnés')} sousTitre={traduire('Qui voit tes publications')} onRetour={() => router.back()} repli="/fil" zoneSure="insets" style={{ marginHorizontal: -16 }} />
        {social.etape === 'pas_pret' ? <PasPret /> : null}
        {social.etape === 'pret' ? (
          <>
            <Carte style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Ink size={16} weight="black">
                    {traduire('Compte privé')}
                  </Ink>
                  <Ink size={13} weight="medium" color={c.textSecondary} style={{ lineHeight: 18 }}>
                    {prive
                      ? traduire('Seuls tes amis et les abonnés que tu acceptes voient tes publications.')
                      : traduire('Tous les membres YOROI voient tes publications.')}
                  </Ink>
                </View>
                <Switch
                  value={prive}
                  accessibilityLabel={traduire('Compte privé')}
                  onValueChange={(v) => {
                    setPrive(v);
                    compteDefinirPrive(v).catch((e) => {
                      setPrive(!v);
                      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
                    });
                  }}
                />
              </View>
            </Carte>

            <Carte>
              <View style={{ alignItems: 'center' }}>
                <Petites texte={traduire('Suivre quelqu’un')} teinte="bleu" />
              </View>
              <Champ value={pseudo} onChangeText={(t) => { setPseudo(t.slice(0, 20)); setTrouve(undefined); }} placeholder={traduire('Son pseudo exact')} autoCapitalize="none" maxLength={20} accessibilityLabel={traduire('Son pseudo exact')} />
              <BoutonPrincipal label={traduire('Chercher')} onPress={() => void chercher()} loading={occupe} disabled={occupe || pseudo.trim().length < 3} />
              {trouve === null ? <Message texte={traduire('Personne avec ce pseudo.')} /> : null}
              {trouve ? (
                <Ligne s={trouve}>
                  {trouve.follow_status ? (
                    <BoutonTexte label={trouve.follow_status === 'pending' ? traduire('Demande envoyée') : traduire('Tu le suis')} disabled onPress={() => {}} />
                  ) : (
                    <BoutonTexte
                      label={trouve.private_account ? traduire('Demander à suivre') : traduire('Suivre')}
                      onPress={() =>
                        void action(async () => {
                          const s = await suivre(trouve.user_id);
                          setTrouve({ ...trouve, follow_status: s });
                        })
                      }
                    />
                  )}
                </Ligne>
              ) : null}
            </Carte>

            <Message texte={info?.texte ?? null} erreur={info?.erreur} />

            {demandes.length ? (
              <Carte style={{ gap: 10 }}>
                <View style={{ alignItems: 'center' }}>
                  <Petites texte={traduire('Demandes')} teinte="peche" />
                </View>
                {demandes.map((s) => (
                  <Ligne key={`d${s.user_id}`} s={s}>
                    <BoutonTexte label={traduire('Accepter')} onPress={() => void action(() => repondreDemande(s.user_id, true))} />
                    <BoutonTexte label={traduire('Refuser')} danger onPress={() => void action(() => repondreDemande(s.user_id, false))} />
                  </Ligne>
                ))}
              </Carte>
            ) : null}

            <Carte style={{ gap: 10 }}>
              <View style={{ alignItems: 'center' }}>
                <Petites texte={traduire('Tes abonnés')} teinte="menthe" />
              </View>
              {abonnes.length === 0 ? (
                <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>
                  {traduire('Pas encore d’abonné.')}
                </Ink>
              ) : (
                abonnes.map((s) => (
                  <Ligne key={`a${s.user_id}`} s={s}>
                    <BoutonTexte label={traduire('Retirer')} danger onPress={() => void action(() => repondreDemande(s.user_id, false))} />
                  </Ligne>
                ))
              )}
            </Carte>

            <Carte style={{ gap: 10 }}>
              <View style={{ alignItems: 'center' }}>
                <Petites texte={traduire('Tu suis')} teinte="lilas" />
              </View>
              {abonnements.length === 0 ? (
                <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>
                  {traduire('Tu ne suis encore personne.')}
                </Ink>
              ) : (
                abonnements.map((s) => (
                  <Ligne key={`s${s.user_id}`} s={s}>
                    {s.status === 'pending' ? (
                      <BoutonTexte label={traduire('Annuler la demande')} onPress={() => void action(() => nePlusSuivre(s.user_id))} />
                    ) : (
                      <BoutonTexte label={traduire('Ne plus suivre')} danger onPress={() => void action(() => nePlusSuivre(s.user_id))} />
                    )}
                  </Ligne>
                ))
              )}
            </Carte>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
