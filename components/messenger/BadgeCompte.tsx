/**
 * components/messenger/BadgeCompte.tsx : le badge des comptes spéciaux (16 novembre 2026)
 *
 * « Officiel » pour le compte de l'équipe YOROI, « Robot » pour le robot de test.
 * Le badge dépend de l'identifiant du compte, décidé sur le serveur : changer
 * son pseudo ne permet pas de l'obtenir, et les pseudos qui imitent l'équipe sont refusés.
 */
import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@/components/IoniconsRTL';
import { Sticker } from '@/components/Sticker';
import { AppText } from '@/components/AppText';
import { ROBOT_ID } from '@/lib/messenger/MessengerContext';
import { useCompteEquipe } from '@/lib/messenger/equipe';

export function BadgeCompte({ id, petit }: { id?: string | null; petit?: boolean }) {
  const equipe = useCompteEquipe();
  if (!id) return null;
  const officiel = !!equipe && id === equipe;
  const robot = id === ROBOT_ID;
  if (!officiel && !robot) return null;
  const taille = petit ? 11.5 : 12.5;
  // 16 novembre 2026 (Houari) : un badge à part pour l'équipe YOROI, avec le logo de YOROI et un dégradé
  if (officiel) {
    return (
      <LinearGradient
        colors={['#2F6FD6', '#4B5D75']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 6, paddingLeft: 2, paddingRight: 7, paddingVertical: 2, borderRadius: 999, borderWidth: 1, borderColor: '#F5C451' }}
        accessibilityLabel="Compte officiel de l’équipe YOROI"
      >
        <View style={{ width: taille + 8, height: taille + 8, borderRadius: 999, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <Sticker nom="inro" taille={taille + 5} />
        </View>
        <AppText style={{ fontSize: taille, fontWeight: '900', color: '#FFFFFF' }}>Équipe YOROI</AppText>
        <Ionicons name="checkmark-circle" size={taille + 2} color="#F5C451" />
      </LinearGradient>
    );
  }
  const couleur = '#6B7280';
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 6, paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 999, backgroundColor: officiel ? '#E3EEFC' : '#EEF0F3', borderWidth: 1, borderColor: officiel ? '#9FC2F5' : '#D1D5DB' }}
      accessibilityLabel={officiel ? 'Compte officiel de l’équipe YOROI' : 'Robot de test'}
    >
      <Ionicons name={officiel ? 'checkmark-circle' : 'hardware-chip'} size={taille + 1} color={couleur} />
      <AppText style={{ fontSize: taille, fontWeight: '800', color: couleur }}>{officiel ? 'Officiel' : 'Robot'}</AppText>
    </View>
  );
}
