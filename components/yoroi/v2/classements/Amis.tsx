/**
 * Classements entre amis : la liste des amis, avec Retirer et Bloquer, puis les personnes bloquées (Débloquer).
 * Bloquer retire l'amitié dans les deux sens : l'autre ne voit plus rien de toi, et son code ne marche plus pour toi.
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Petites } from '@/components/yoroi/v2/seances/kitA';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { bloquer, codeErreur, debloquer, messageErreur, retirerAmi } from '@/lib/v2/social/compte';
import type { Ami } from '@/lib/v2/social/compte';
import { Avatar, BoutonTexte, Carte } from './kit';
import { FeuilleSignaler } from './FeuilleSignaler';
import type { SignalementOuvert } from './FeuilleSignaler';

function erreur(e: unknown) {
  appAlert(traduire('Action impossible'), messageErreur(codeErreur(e)));
}

function LigneAmi({ a, children }: { a: Ami; children: React.ReactNode }) {
  const { theme } = useYoroiTheme();
  return (
    <View style={{ gap: 4, borderRadius: 18, padding: 10, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.04)' : theme.colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar cle={a.avatar_key} taille={42} />
        <Ink size={15.5} weight="extraBold" numberOfLines={1} style={{ flex: 1 }}>
          {a.pseudo}
        </Ink>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap' }}>{children}</View>
    </View>
  );
}

export function Amis({ amis, bloques }: { amis: Ami[]; bloques: Ami[] }) {
  const { theme } = useYoroiTheme();
  // 5 décembre 2026 : Signaler un ami (pseudo, triche...)
  const [signalement, setSignalement] = useState<SignalementOuvert>(null);

  const retirer = (a: Ami) =>
    appAlert(traduire('Retirer {0} ?', a.pseudo), traduire('Vous ne serez plus dans le même classement. Un nouveau code vous réunira.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Retirer'), style: 'destructive', onPress: () => void retirerAmi(a.id).catch(erreur) },
    ]);

  const bloquerAmi = (a: Ami) =>
    appAlert(traduire('Bloquer {0} ?', a.pseudo), traduire('Il ne verra plus rien de toi, et ses codes ne marcheront plus pour toi. Il n’est pas prévenu.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Bloquer'), style: 'destructive', onPress: () => void bloquer(a.id).catch(erreur) },
    ]);

  return (
    <Carte style={{ gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Petites texte={traduire('Tes amis')} teinte="menthe" />
        <Ink size={13} weight="bold" color={theme.colors.textSecondary}>
          {traduirePluriel(amis.length, amis.length > 1, '{0} ami', '{0} amis', amis.length)}
        </Ink>
      </View>
      {amis.length === 0 ? (
        <Ink size={14} weight="medium" color={theme.colors.textSecondary} style={{ textAlign: 'center' }}>
          {traduire('Pas encore d’ami. Partage ton code ou entre le sien.')}
        </Ink>
      ) : (
        amis.map((a) => (
          <LigneAmi key={a.id} a={a}>
            <BoutonTexte label={traduire('Retirer')} onPress={() => retirer(a)} accessibilityLabel={traduire('Retirer {0}', a.pseudo)} />
            <BoutonTexte
              label={traduire('Signaler')}
              onPress={() => setSignalement({ cible: { type: 'profile', id: a.id }, auteurId: a.id, pseudo: a.pseudo })}
              accessibilityLabel={traduire('Signaler {0}', a.pseudo)}
            />
            <BoutonTexte label={traduire('Bloquer')} danger onPress={() => bloquerAmi(a)} accessibilityLabel={traduire('Bloquer {0}', a.pseudo)} />
          </LigneAmi>
        ))
      )}

      {bloques.length > 0 ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <View style={{ alignItems: 'center' }}>
            <Petites texte={traduire('Personnes bloquées')} teinte="peche" />
          </View>
          {bloques.map((a) => (
            <LigneAmi key={a.id} a={a}>
              <BoutonTexte label={traduire('Débloquer')} onPress={() => void debloquer(a.id).catch(erreur)} accessibilityLabel={traduire('Débloquer {0}', a.pseudo)} />
            </LigneAmi>
          ))}
        </View>
      ) : null}
      <FeuilleSignaler ouvert={signalement} onClose={() => setSignalement(null)} />
    </Carte>
  );
}
