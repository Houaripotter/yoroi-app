/**
 * Signaler (5 décembre 2026) : une feuille aérée pour signaler un profil, une ligne de classement public,
 * une publication ou un commentaire. Une raison au choix, un mot facultatif, Envoyer.
 * Le signalement n'est lu que par l'équipe YOROI. La personne signalée n'est pas prévenue.
 * Proposé aussi : bloquer la personne dans la foulée.
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { CarreSticker, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { traduire } from '@/lib/i18n/tr';
import { bloquer, codeErreur, messageErreur, signaler } from '@/lib/v2/social/compte';
import type { CibleSignalement, RaisonSignalement } from '@/lib/v2/social/compte';
import { BoutonTexte, Champ, Message, tapLeger } from './kit';

const RAISONS: { cle: RaisonSignalement; label: () => string }[] = [
  { cle: 'triche', label: () => traduire('Triche dans les chiffres') },
  { cle: 'insulte', label: () => traduire('Insulte ou harcèlement') },
  { cle: 'contenu_choquant', label: () => traduire('Contenu choquant') },
  { cle: 'spam', label: () => traduire('Pub ou spam') },
  { cle: 'usurpation', label: () => traduire('Se fait passer pour quelqu’un') },
  { cle: 'mineur', label: () => traduire('Semble avoir moins de 15 ans') },
  { cle: 'autre', label: () => traduire('Autre chose') },
];

export type SignalementOuvert = { cible: CibleSignalement; auteurId: string; pseudo: string } | null;

export function FeuilleSignaler({ ouvert, onClose, onBloque }: { ouvert: SignalementOuvert; onClose: () => void; onBloque?: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const peche = useTeinte('peche');
  const [raison, setRaison] = useState<RaisonSignalement | null>(null);
  const [details, setDetails] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [envoye, setEnvoye] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    if (ouvert) {
      setRaison(null);
      setDetails('');
      setEnvoye(false);
      setErreur(null);
    }
  }, [ouvert]);

  const envoyer = async () => {
    if (!ouvert || !raison) return;
    setOccupe(true);
    setErreur(null);
    try {
      await signaler(ouvert.cible, raison, details);
      setEnvoye(true);
      return true;
    } catch (e) {
      setErreur(messageErreur(codeErreur(e)));
    } finally {
      setOccupe(false);
    }
  };

  const bloquerAussi = () => {
    if (!ouvert) return;
    appAlert(traduire('Bloquer {0} ?', ouvert.pseudo), traduire('Vous ne verrez plus rien l’un de l’autre. Il n’est pas prévenu.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      {
        text: traduire('Bloquer'),
        style: 'destructive',
        onPress: () =>
          void bloquer(ouvert.auteurId)
            .then(() => {
              onBloque?.();
              onClose();
            })
            .catch((e) => appAlert(traduire('Action impossible'), messageErreur(codeErreur(e)))),
      },
    ]);
  };

  return (
    <Sheet visible={!!ouvert} onClose={onClose}>
      {ouvert ? (
        <View style={{ gap: 16, paddingBottom: 6 }}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <CarreSticker nom={envoye ? 'nuage_ok' : 'alerte'} teinte="peche" taille={60} />
            <Ink size={20} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">
              {envoye ? traduire('Merci, c’est envoyé') : traduire('Signaler {0}', ouvert.pseudo)}
            </Ink>
            <Ink size={13.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 19 }}>
              {envoye
                ? traduire('L’équipe YOROI le lit. {0} n’est pas prévenu.', ouvert.pseudo)
                : traduire('Seule l’équipe YOROI lit les signalements. {0} n’est pas prévenu.', ouvert.pseudo)}
            </Ink>
          </View>

          {envoye ? (
            <View style={{ gap: 6 }}>
              <BoutonPrincipal label={traduire('Fermer')} onPress={onClose} />
              <BoutonTexte label={traduire('Bloquer {0} aussi', ouvert.pseudo)} danger onPress={bloquerAussi} />
            </View>
          ) : (
            <>
              <View style={{ gap: 8 }} accessibilityRole="radiogroup">
                {RAISONS.map((r) => {
                  const choisi = raison === r.cle;
                  return (
                    <Pressable
                      key={r.cle}
                      onPress={() => {
                        tapLeger();
                        setRaison(r.cle);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: choisi }}
                      style={({ pressed }) => ({
                        minHeight: 48,
                        borderRadius: 16,
                        paddingHorizontal: 16,
                        justifyContent: 'center',
                        backgroundColor: choisi ? peche.fond : pressed ? c.fillSoft : theme.isDark ? 'rgba(255,255,255,0.05)' : c.background,
                        borderWidth: 2,
                        borderColor: choisi ? peche.texte : 'transparent',
                      })}
                    >
                      <Ink size={15} weight={choisi ? 'black' : 'bold'} color={choisi ? peche.texte : c.ink}>
                        {r.label()}
                      </Ink>
                    </Pressable>
                  );
                })}
              </View>
              <Champ
                value={details}
                onChangeText={(t) => setDetails(t.slice(0, 500))}
                placeholder={traduire('Un mot de plus (facultatif)')}
                multiline
                maxLength={500}
                style={{ fontSize: 15, fontWeight: '600', textAlign: 'left', paddingVertical: 12, minHeight: 72 }}
                accessibilityLabel={traduire('Un mot de plus (facultatif)')}
              />
              <Message texte={erreur} erreur />
              <BoutonPrincipal label={traduire('Envoyer le signalement')} confirmer={traduire('Signalement envoyé')} onPress={envoyer} loading={occupe} disabled={!raison || occupe} />
              <BoutonTexte label={traduire('Annuler')} onPress={onClose} />
            </>
          )}
        </View>
      ) : null}
    </Sheet>
  );
}
