/**
 * Classements entre amis : les réglages.
 *  - « Partager ma variation de poids » : consentement exprès, à part (donnée de santé, CNIL), éteint par défaut ;
 *  - « Afficher mes kilos à mes amis » : éteint par défaut, seulement avec le premier ;
 *  - « Mon véhicule de course » (7 décembre 2026) : le véhicule qui roule pour toi sur la piste de la semaine ;
 *  - la course (7 décembre 2026, soir) : la période (aujourd'hui ou cette semaine) et le nombre de coureurs sur la piste ;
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
import { vehiculeParDefaut } from '@/lib/v2/social/course';
import { FeuilleVehicule } from '@/components/yoroi/v2/amis/FeuilleVehicule';
import { nomVehicule, VehiculeSeul } from '@/components/yoroi/v2/amis/Vehicules';
import { useMonVehicule } from '@/components/yoroi/v2/amis/useVehicules';
import { ChoixMaxi, ChoixPeriode } from '@/components/yoroi/v2/amis/Defi';
import { useMaxiPiste, usePeriodeCourse } from '@/lib/v2/social/reglagesCourse';
import { BoutonTexte, Carte, Message, tapLeger } from './kit';
import { LigneSeDeconnecter } from '@/components/yoroi/v2/reglages/LigneSeDeconnecter';

/** La ligne « Mon véhicule de course » : le dessin, son nom, et toute la ligne ouvre la feuille de choix */
function LigneVehicule({ moi }: { moi: MonProfil }) {
  const { theme } = useYoroiTheme();
  const { vehicule, choisir } = useMonVehicule();
  const [ouvert, setOuvert] = useState(false);
  const v = vehicule ?? vehiculeParDefaut(moi.id);
  return (
    <>
      <Pressable
        onPress={() => {
          tapLeger();
          setOuvert(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={traduire('Mon véhicule de course : {0}', nomVehicule(v))}
        accessibilityHint={traduire('Change le véhicule qui roule pour toi sur la piste de la semaine.')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Ink size={15.5} weight="extraBold">
            {traduire('Mon véhicule de course')}
          </Ink>
          <Ink size={13} weight="medium" color={theme.colors.textSecondary} style={{ lineHeight: 18 }}>
            {nomVehicule(v)}
          </Ink>
        </View>
        <VehiculeSeul v={v} largeur={52} />
      </Pressable>
      <FeuilleVehicule visible={ouvert} onClose={() => setOuvert(false)} vehicule={v} avatar={moi.avatar_key} onChoisir={choisir} />
    </>
  );
}

/** La course entre amis : la période et le nombre de coureurs sur la piste (les mêmes choix que sur la carte) */
function LignesCourse() {
  const { theme } = useYoroiTheme();
  const { periode, choisir } = usePeriodeCourse();
  const { maxi, choisir: choisirMaxi } = useMaxiPiste();
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 6 }}>
        <Ink size={15.5} weight="extraBold">
          {traduire('Période de la course')}
        </Ink>
        <View style={{ alignSelf: 'flex-start' }}>
          <ChoixPeriode periode={periode} onChange={choisir} />
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Ink size={15.5} weight="extraBold">
          {traduire('Coureurs sur la piste')}
        </Ink>
        <Ink size={13} weight="medium" color={theme.colors.textSecondary} style={{ lineHeight: 18 }}>
          {traduire('Toi toujours, puis les mieux classés. Le classement complet garde tout le monde.')}
        </Ink>
        <ChoixMaxi maxi={maxi} onChange={choisirMaxi} deplie />
      </View>
    </View>
  );
}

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

export function Reglages({ moi, onModifierProfil, onFini, onDeconnecte }: { moi: MonProfil; onModifierProfil: () => void; onFini: () => void; onDeconnecte?: () => void }) {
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

      <LigneVehicule moi={moi} />
      <LignesCourse />

      <View style={{ height: 1, backgroundColor: c.divider }} />

      <BoutonTexte label={traduire('Modifier mon pseudo ou mon avatar')} onPress={onModifierProfil} />
      {/* 8 décembre 2026 : se déconnecter sans rien éteindre ni supprimer ; la reconnexion retrouve tout */}
      <View style={{ marginHorizontal: -14 }}>
        <LigneSeDeconnecter bordure={false} apres={onDeconnecte ?? onFini} />
      </View>
      <BoutonTexte label={traduire('Éteindre les classements')} onPress={eteindre} disabled={occupe} />
      <BoutonTexte label={traduire('Supprimer mon compte')} danger onPress={supprimer} disabled={occupe} />
      <Message texte={erreur} erreur />
    </Carte>
  );
}
