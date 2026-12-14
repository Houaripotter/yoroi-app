/**
 * app/messenger/cgu.tsx : les règles d'Yoroi Chat
 *
 * À accepter à la création du compte (exigé par Apple, règle 1.2, et par
 * Google pour les contenus créés par les utilisateurs).
 */
import React, { useEffect, useState } from 'react';
import { chiffrementActif } from '@/lib/messenger/chiffrement/messagerie';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Carte, Ecran, Entete, M } from '@/components/messenger/ui';
import { vivants, R, P } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';
import { aTraduire } from '@/lib/i18n/marqueur';

const REGLES: { titre: string; texte: string }[] = [
  { titre: aTraduire('Pour qui'), texte: aTraduire("Yoroi Chat est réservée aux personnes de 18 ans et plus. Elle sert aux promos d'étudiants et aux équipes de service pour s'organiser : disponibilités, cours, stages, matériel, fiches YOROI.") },
  { titre: aTraduire('Jamais de patient'), texte: aTraduire("Il est interdit d'écrire ou d'envoyer quoi que ce soit qui permette de reconnaître un patient : nom, prénom, date de naissance, numéro de chambre ou de box associé à une personne, photo d'un patient, d'un dossier ou d'un écran de soins. YOROI te prévient avant l'envoi quand un message y ressemble, mais c'est à toi d'y veiller.") },
  { titre: 'Respect', texte: aTraduire('Pas de harcèlement, d’insultes, de menaces, de contenus choquants, haineux ou sexuels, pas de publicité ni de spam.') },
  { titre: aTraduire('Durée des messages'), texte: aTraduire('Les messages sont gardés jusqu’à ce que tu les effaces. Tu peux aussi choisir qu’ils s’effacent après 24 heures, 72 heures ou 7 jours dans Confidentialité.') },
  { titre: aTraduire('Signaler et bloquer'), texte: aTraduire('Tu peux signaler un message ou une personne et bloquer quelqu’un à tout moment. Les signalements sont lus par l’équipe YOROI, qui peut masquer un message, avertir, suspendre ou bannir un compte.') },
  { titre: aTraduire('Tes messages restent privés'), texte: aTraduire("YOROI s'engage à ne jamais lire tes conversations. Seuls les messages que quelqu'un signale sont lus, pour traiter le signalement. Le chiffrement de bout en bout, qui rendra toute lecture impossible même pour YOROI, arrive dans une prochaine mise à jour.") },
  // 17 novembre 2026 : remplace la règle au dessus le jour où le chiffrement est en service (voir Cgu ci dessous)
  { titre: aTraduire('Tes données'), texte: aTraduire("Ton compte, ton profil et tes messages sont hébergés dans l'Union européenne. Tu peux exporter tes données et supprimer ton compte depuis ton profil : tout est alors effacé. Le reste de YOROI continue de fonctionner sans compte, dans ton téléphone.") },
  { titre: 'Contact', texte: aTraduire('Pour toute question ou un signalement urgent : inroapp@hotmail.com') },
];

/** 17 novembre 2026 : les règles une fois le chiffrement de bout en bout en service */
const REGLE_CHIFFREE = { titre: aTraduire('Tes messages restent privés'), texte: aTraduire("Tes messages, photos, fichiers et vocaux sont chiffrés de bout en bout : ils sont fermés sur ton téléphone avant de partir, et seuls les téléphones de la conversation peuvent les ouvrir. YOROI ne détient pas les clés et ne peut pas les lire. Ils sont gardés sur ton téléphone, pas sur nos serveurs. Si tu signales un message, ce message et les 5 précédents de la conversation sont envoyés à l'équipe YOROI avec une preuve qu'ils n'ont pas été modifiés, et seulement eux.") };
const REGLE_DUREE_CHIFFREE = { titre: aTraduire('Durée des messages'), texte: aTraduire("Les messages restent sur ton téléphone jusqu'à ce que tu les effaces. Tu peux aussi choisir qu'ils s'effacent après 24 heures, 72 heures ou 7 jours dans Confidentialité.") };

export default function Cgu() {
  const [chiffre, setChiffre] = useState(false);
  useEffect(() => { void chiffrementActif().then(setChiffre).catch(() => undefined); }, []);
  const regles = chiffre
    ? REGLES.map((r) => (r.titre === REGLE_CHIFFREE.titre ? REGLE_CHIFFREE : r.titre === REGLE_DUREE_CHIFFREE.titre ? REGLE_DUREE_CHIFFREE : r))
    : REGLES;
  return (
    <Ecran>
      <Entete titre="Règles de la messagerie" />
      <ScrollView contentContainerStyle={{ ...COLONNE_LECTURE, padding: 16, gap: 12, paddingBottom: 48 }}>
        {regles.map((r) => (
          <Carte key={r.titre} style={{ gap: 6 }}>
            <AppText style={s.titre}>{r.titre}</AppText>
            <AppText style={s.texte}>{r.texte}</AppText>
          </Carte>
        ))}
        <View style={{ height: 8 }} />
      </ScrollView>
    </Ecran>
  );
}

const s = vivants(() => ({
  titre: { ...P(), fontSize: 17.5, fontWeight: '900', color: M.encre },
  texte: { ...P(), fontSize: 16, color: M.encre2, lineHeight: 23 },
}));
