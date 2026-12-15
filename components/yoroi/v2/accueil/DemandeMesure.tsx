/**
 * La demande d'accord pour la mesure d'audience (8 decembre 2026, RGPD, accord de Houari).
 *
 * Tant que la personne n'a pas repondu, rien ne part (utils/telemetry.ts). La question est posee une seule fois, a
 * l'accueil, apres l'onboarding et apres la visite guidee (jamais au premier lancement, jamais pendant la visite).
 * Les personnes deja installees la voient aussi une fois ; un ancien interrupteur coupe vaut deja un refus.
 * « Refuser » et « Accepter » ont exactement le meme poids : meme taille, meme fond, meme texte.
 * Le choix se change a tout moment dans Reglages, Confidentialite (components/yoroi/v2/reglages/MesureConfidentialite.tsx).
 * Montee sur l'accueil (app/(tabs)/index.tsx).
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { tap } from '@/components/yoroi/v2/accueil/kit';
import { useVisiteEnCours } from '@/components/yoroi/v2/tour/VisiteGuidee';
import { isVisiteDone } from '@/components/yoroi/v2/tour/keys';
import { lireAccordMesure, setConsentement } from '@/utils/telemetry';
import { traduire } from '@/lib/i18n/tr';

// une fois la question fermee (reponse ou retour Android), elle ne revient pas pendant cette session
let fermeeCetteSession = false;

export function DemandeMesure() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const visite = useVisiteEnCours();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visite || fermeeCetteSession) {
      setVisible(false);
      return;
    }
    let vivant = true;
    // laisse l'accueil s'afficher, et la visite guidee demarrer d'elle meme si elle doit le faire
    const t = setTimeout(() => {
      void Promise.all([lireAccordMesure(), isVisiteDone()])
        .then(([accord, visiteFaite]) => {
          if (vivant && !fermeeCetteSession && accord === 'en_attente' && visiteFaite) setVisible(true);
        })
        .catch(() => undefined);
    }, 2500);
    return () => {
      vivant = false;
      clearTimeout(t);
    };
  }, [visite]);

  const repondre = (oui: boolean) => {
    tap();
    fermeeCetteSession = true;
    setVisible(false);
    void setConsentement(oui);
  };

  const fermer = () => {
    // retour Android sans reponse : rien ne part, la question reviendra au prochain lancement
    fermeeCetteSession = true;
    setVisible(false);
  };

  if (!visible) return null;

  const bouton = (libelle: string, oui: boolean) => (
    <Pressable
      onPress={() => repondre(oui)}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 52,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.fillSoft,
        borderWidth: 1,
        borderColor: c.border,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Ink size={16} weight="extraBold" color={c.ink}>{libelle}</Ink>
    </Pressable>
  );

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={fermer}>
      <View style={{ flex: 1, backgroundColor: 'rgba(29,32,41,0.38)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 420, borderRadius: 24, backgroundColor: c.surface, padding: 22, gap: 12 }}>
          <Ink size={20} weight="extraBold" tight>{traduire('Tu m’aides à améliorer YOROI ?')}</Ink>
          <Ink size={15} color={c.textSecondary}>
            {traduire('Avec ton accord, l’app envoie des statistiques d’usage anonymes, par exemple « une séance a été enregistrée ».')}
          </Ink>
          <Ink size={15} color={c.textSecondary}>
            {traduire('Jamais ton poids, tes mensurations, tes données de santé ni tes photos. Seule exception à ce que tu écris : le nom d’un exercice que tu crées ou que tu cherches sans le trouver, pour compléter la bibliothèque.')}
          </Ink>
          <Ink size={13} color={c.textMuted}>
            {traduire('Tu peux changer d’avis à tout moment dans Réglages, Confidentialité.')}
          </Ink>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            {bouton(traduire('Refuser'), false)}
            {bouton(traduire('Accepter'), true)}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default DemandeMesure;
