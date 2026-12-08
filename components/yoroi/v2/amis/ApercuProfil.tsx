/**
 * 8 décembre 2026 (Houari : reprendre INRO, components/social/ProfilApercu.tsx) : toucher la photo d'un ami pour la
 * voir en grand. Sa photo, son pseudo, ses séances de la semaine (déjà visibles dans le classement), et un bouton
 * pour lui écrire dans Yoroi Chat. Rien de plus n'est montré : ni poids, ni données santé.
 * 8 décembre 2026 (comme INRO) : « Plus d'options » en haut à gauche, pour signaler, ne plus suivre ou bloquer.
 */
import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ellipsis, MessageCircle, X } from 'lucide-react-native';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Avatar, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { ouvrirConversation } from '@/lib/v2/social/profilSocial';
import { FeuilleOptions } from '@/components/yoroi/v2/fil/FeuilleOptions';
import type { CibleOptions, Retrait } from '@/components/yoroi/v2/fil/FeuilleOptions';

export interface ProfilVu {
  id: string;
  pseudo: string;
  avatar: string;
  moi?: boolean;
  /** séances de la période, si on les connaît (classement entre amis) */
  seances?: number | null;
  /** je suis cette personne (abonnement) : « Ne plus suivre » dans les options */
  suivi?: boolean;
}

export function ApercuProfil({ profil, onFermer, onRetire }: { profil: ProfilVu | null; onFermer: () => void; onRetire?: (quoi: Retrait, c: CibleOptions) => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [ouverture, setOuverture] = useState(false);
  const [options, setOptions] = useState<CibleOptions | null>(null);
  if (!profil) return null;
  const cote = Math.round(Math.min(width - 80, height * 0.42, 360));

  const ecrire = async () => {
    if (ouverture) return;
    tapLeger();
    setOuverture(true);
    const conv = await ouvrirConversation(profil.id);
    setOuverture(false);
    onFermer();
    // sans messagerie prête (pas encore connecté à Yoroi Chat), on ouvre la messagerie
    router.push((conv ? `/messenger/conversation/${conv}` : '/messenger') as never);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onFermer} statusBarTranslucent>
      <Pressable onPress={onFermer} accessibilityRole="button" accessibilityLabel={traduire('Fermer')} style={{ flex: 1, backgroundColor: 'rgba(14,16,26,0.9)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Pressable onPress={onFermer} hitSlop={12} accessibilityRole="button" accessibilityLabel={traduire('Fermer')} style={{ position: 'absolute', right: 18, top: insets.top + 10, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <X size={30} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
        {!profil.moi ? (
          <Pressable
            onPress={() => {
              tapLeger();
              setOptions({ genre: 'profil', id: profil.id, auteurId: profil.id, pseudo: profil.pseudo, suivi: !!profil.suivi });
            }}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={traduire('Plus d’options')}
            accessibilityHint={traduire('Signaler ou bloquer {0}', profil.pseudo)}
            style={{ position: 'absolute', left: 18, top: insets.top + 10, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ellipsis size={30} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        ) : null}
        <Pressable onPress={() => undefined} style={{ alignItems: 'center' }}>
          <View style={{ padding: 4, borderRadius: cote, backgroundColor: '#FFFFFF' }}>
            <Avatar cle={profil.avatar} taille={cote} />
          </View>
          <Ink size={26} weight="black" color="#FFFFFF" numberOfLines={1} style={{ marginTop: 18, maxWidth: 320, textAlign: 'center' }}>
            {profil.moi ? traduire('Toi') : profil.pseudo}
          </Ink>
          {typeof profil.seances === 'number' ? (
            <Ink size={15} weight="bold" color="rgba(255,255,255,0.85)" style={{ marginTop: 6, textAlign: 'center' }}>
              {profil.seances > 0
                ? traduirePluriel(profil.seances, profil.seances > 1, '{0} séance cette semaine', '{0} séances cette semaine', profil.seances)
                : traduire('Pas encore de séance cette semaine')}
            </Ink>
          ) : null}
          {!profil.moi ? (
            <Pressable
              onPress={() => void ecrire()}
              accessibilityRole="button"
              accessibilityLabel={traduire('Lui écrire')}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 22, minWidth: 170, minHeight: 50, paddingHorizontal: 22, borderRadius: 999, backgroundColor: '#FFFFFF', opacity: pressed ? 0.85 : 1 })}
            >
              {ouverture ? (
                <ActivityIndicator color="#1D2033" />
              ) : (
                <>
                  <MessageCircle size={20} color="#1D2033" strokeWidth={2.4} />
                  <Ink size={16} weight="black" color="#1D2033">{traduire('Lui écrire')}</Ink>
                </>
              )}
            </Pressable>
          ) : null}
        </Pressable>
      </Pressable>
      {options ? (
        <FeuilleOptions
          cible={options}
          onFermer={() => setOptions(null)}
          onRetire={(quoi, c) => {
            // bloqué : l'aperçu se ferme aussi, ses publications sortent du fil
            if (quoi === 'bloque') onFermer();
            onRetire?.(quoi, c);
          }}
        />
      ) : null}
    </Modal>
  );
}
