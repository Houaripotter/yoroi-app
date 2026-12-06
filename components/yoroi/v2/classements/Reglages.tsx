/**
 * Classements entre amis : les réglages.
 *  - « Partager ma variation de poids » : consentement exprès, à part (donnée de santé, CNIL), éteint par défaut ;
 *  - « Afficher mes kilos à mes amis » : éteint par défaut, seulement avec le premier ;
 *  - modifier son profil, éteindre les classements, « Supprimer mon compte » (tout effacé côté serveur, après confirmation).
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Interrupteur } from '@/components/yoroi/Interrupteur';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Petites } from '@/components/yoroi/v2/seances/kitA';
import { traduire } from '@/lib/i18n/tr';
import { codeErreur, consentirPoids, messageErreur, partagerKilos, supprimerMonCompte, terminerLocalement } from '@/lib/v2/social/compte';
import type { MonProfil } from '@/lib/v2/social/compte';
import { BoutonTexte, Carte, Message } from './kit';

/** Une ligne avec son interrupteur : toute la ligne porte le toucher */
function LigneInterrupteur({ titre, texte, on, actif = true, onChange }: { titre: string; texte: string; on: boolean; actif?: boolean; onChange: (v: boolean) => void }) {
  const { theme } = useYoroiTheme();
  return (
    <Pressable
      onPress={() => actif && onChange(!on)}
      disabled={!actif}
      accessibilityRole="switch"
      accessibilityState={{ checked: on, disabled: !actif }}
      accessibilityLabel={titre}
      accessibilityHint={texte}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, opacity: actif ? 1 : 0.45 }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Ink size={15.5} weight="extraBold">
          {titre}
        </Ink>
        <Ink size={13} weight="medium" color={theme.colors.textSecondary} style={{ lineHeight: 18 }}>
          {texte}
        </Ink>
      </View>
      <Interrupteur value={on} disabled={!actif} onValueChange={onChange} accessibilityElementsHidden importantForAccessibility="no" />
    </Pressable>
  );
}

export function Reglages({ moi, onModifierProfil, onFini }: { moi: MonProfil; onModifierProfil: () => void; onFini: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [poids, setPoids] = useState(!!moi.share_weight_pct);
  const [kilos, setKilos] = useState(!!moi.share_weight_pct && !!moi.share_weight);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const changerPoids = async (v: boolean) => {
    const avant = { poids, kilos };
    setPoids(v);
    if (!v) setKilos(false);
    setErreur(null);
    try {
      await consentirPoids(v, v && kilos);
    } catch (e) {
      setPoids(avant.poids);
      setKilos(avant.kilos);
      setErreur(messageErreur(codeErreur(e)));
    }
  };

  const demanderPoids = (v: boolean) => {
    if (!v) {
      void changerPoids(false);
      return;
    }
    appAlert(
      traduire('Partager ta variation de poids ?'),
      traduire('C’est une donnée de santé. Seule la variation de la semaine en % part, visible par tes amis. Ton poids lui même ne part jamais. Tu peux retirer ton accord quand tu veux : tout chiffre de poids est alors effacé du serveur.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        { text: traduire('J’accepte'), onPress: () => void changerPoids(true) },
      ],
    );
  };

  const changerKilos = async (v: boolean) => {
    setKilos(v);
    setErreur(null);
    try {
      await partagerKilos(v);
    } catch (e) {
      setKilos(!v);
      setErreur(messageErreur(codeErreur(e)));
    }
  };

  const supprimer = () =>
    appAlert(
      traduire('Supprimer ton compte ?'),
      traduire('Ton pseudo, tes amis, tes codes et toutes tes semaines envoyées seront effacés du serveur. C’est définitif. Ton carnet sur le téléphone ne bouge pas.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        {
          text: traduire('Tout supprimer'),
          style: 'destructive',
          onPress: async () => {
            setOccupe(true);
            try {
              await supprimerMonCompte();
              onFini();
            } catch (e) {
              setErreur(messageErreur(codeErreur(e)));
            } finally {
              setOccupe(false);
            }
          },
        },
      ],
    );

  const eteindre = () =>
    appAlert(traduire('Éteindre les classements ?'), traduire('Plus rien ne partira de ton téléphone. Tu veux aussi effacer ton compte du serveur ?'), [
      { text: traduire('Annuler'), style: 'cancel' },
      {
        text: traduire('Garder mon compte'),
        onPress: async () => {
          await terminerLocalement();
          onFini();
        },
      },
      { text: traduire('Tout supprimer'), style: 'destructive', onPress: supprimer },
    ]);

  return (
    <Carte style={{ gap: 14 }}>
      <View style={{ alignItems: 'center' }}>
        <Petites texte={traduire('Réglages des classements')} teinte="bleu" />
      </View>

      <LigneInterrupteur
        titre={traduire('Partager ma variation de poids')}
        texte={traduire('En %, pour le classement du poids. Donnée de santé : elle ne part qu’avec ton accord.')}
        on={poids}
        onChange={demanderPoids}
      />
      <LigneInterrupteur
        titre={traduire('Afficher mes kilos à mes amis')}
        texte={traduire('La variation en kilos, à côté du %. Le classement reste en %. Ton poids lui même ne part jamais.')}
        on={kilos}
        actif={poids}
        onChange={(v) => void changerKilos(v)}
      />

      <View style={{ height: 1, backgroundColor: c.divider }} />

      <BoutonTexte label={traduire('Modifier mon pseudo ou mon avatar')} onPress={onModifierProfil} />
      <BoutonTexte label={traduire('Éteindre les classements')} onPress={eteindre} disabled={occupe} />
      <BoutonTexte label={traduire('Supprimer mon compte')} danger onPress={supprimer} disabled={occupe} />
      <Message texte={erreur} erreur />
    </Carte>
  );
}
