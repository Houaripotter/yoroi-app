/**
 * Classements entre amis : le choix du pseudo et de l'avatar (un sticker de l'app, ou depuis le 6 décembre 2026 ta
 * photo, que seuls tes amis voient : lib/v2/social/photoProfil.ts).
 * 6 décembre 2026, soir (compte commun INRO + YOROI) : ton pseudo d'INRO est proposé d'office, et « Ma photo INRO »
 * reprend ta photo d'INRO. Le pseudo reste le même dans les deux apps (déclencheurs du serveur commun).
 */
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { launchImageLibraryAsync, requestMediaLibraryPermissionsAsync, UIImagePickerPreferredAssetRepresentationMode } from 'expo-image-picker';
import { clePhotoInro, envoyerPhotoProfil, estClePhoto, estClePhotoInro, lireProfilInro, preparerPhotoProfil, retirerPhotoProfil } from '@/lib/v2/social/photoProfil';
import { idConnecte } from '@/lib/v2/social/supabase';
import { logger } from '@/lib/security/logger';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { traduire } from '@/lib/i18n/tr';
import { AVATARS, PSEUDO_VALIDE, avatarConnu, codeErreur, enregistrerProfil, messageErreur } from '@/lib/v2/social/compte';
import type { AvatarCle, MonProfil } from '@/lib/v2/social/compte';
import { Avatar, BoutonTexte, Carte, Champ, Message, TeteCarte, tapLeger } from './kit';

export function ChoixProfil({ actuel, onFini, onAnnuler, onPhoto }: { actuel: MonProfil | null; onFini: (p: MonProfil) => void; onAnnuler?: () => void; onPhoto?: (p: MonProfil) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [pseudo, setPseudo] = useState(actuel?.pseudo ?? '');
  const [avatar, setAvatar] = useState<AvatarCle | string>(estClePhoto(actuel?.avatar_key) ? (actuel!.avatar_key as string) : avatarConnu(actuel?.avatar_key));
  const [photoEnvoi, setPhotoEnvoi] = useState(false);
  const avecPhoto = estClePhoto(avatar);
  // compte commun : ton profil INRO, s'il existe (pseudo proposé d'office, photo à reprendre en un appui)
  const [inro, setInro] = useState<{ pseudo: string; photo: string | null; cle: string | null } | null>(null);
  useEffect(() => {
    let vivant = true;
    void Promise.all([lireProfilInro(), idConnecte()]).then(([p, uid]) => {
      if (!vivant || !p) return;
      const cle = p.photo && uid ? clePhotoInro(uid) : null;
      setInro({ ...p, cle });
      if (!actuel) {
        if (PSEUDO_VALIDE.test(p.pseudo.trim())) setPseudo((x) => x || p.pseudo.trim());
        if (cle) setAvatar((x) => (estClePhoto(x) ? x : cle));
      }
    });
    return () => {
      vivant = false;
    };
  }, [actuel]);
  const prendrePhotoInro = async () => {
    if (!inro?.cle) return;
    tapLeger();
    setErreur(null);
    setAvatar(inro.cle);
    if (actuel && PSEUDO_VALIDE.test((pseudo || actuel.pseudo).trim())) {
      try {
        const p = await enregistrerProfil((pseudo || actuel.pseudo).trim(), inro.cle, true);
        onPhoto?.(p);
      } catch (e) {
        setErreur(messageErreur(codeErreur(e)));
      }
    }
  };

  // la photo est envoyée tout de suite ; elle ne compte dans ton profil qu'à « Enregistrer »
  const choisirPhoto = async () => {
    tapLeger();
    setErreur(null);
    try {
      const perm = await requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setErreur(traduire('YOROI n’a pas accès à tes photos. Tu peux l’autoriser dans les Réglages du téléphone.'));
        return;
      }
      const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, selectionLimit: 1, allowsEditing: true, aspect: [1, 1], preferredAssetRepresentationMode: UIImagePickerPreferredAssetRepresentationMode.Compatible });
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      setPhotoEnvoi(true);
      const prete = await preparerPhotoProfil(a.uri, a.width || undefined);
      const cle = await envoyerPhotoProfil(prete);
      setAvatar(cle);
      // la photo compte tout de suite dans ton profil (plus besoin de toucher Enregistrer pour la voir)
      if (actuel && PSEUDO_VALIDE.test((pseudo || actuel.pseudo).trim())) {
        const p = await enregistrerProfil((pseudo || actuel.pseudo).trim(), cle, true);
        onPhoto?.(p);
      }
    } catch (e) {
      logger.warn('[profil] photo', e);
      setErreur(traduire('La photo n’a pas pu être envoyée. Vérifie ta connexion et réessaie.'));
    } finally {
      setPhotoEnvoi(false);
    }
  };
  const retirerPhoto = () => {
    tapLeger();
    const etaitInro = estClePhotoInro(avatar);
    setAvatar('kabuto');
    setErreur(null);
    // ta photo d'INRO reste dans INRO : seule ta photo YOROI est effacée du serveur
    if (etaitInro) return;
    retirerPhotoProfil().catch((e) => {
      logger.warn('[profil] retrait de la photo', e);
      setErreur(traduire('Ta photo n’a pas pu être retirée du serveur. Réessaie quand tu as du réseau.'));
    });
  };
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const valide = PSEUDO_VALIDE.test(pseudo.trim());

  const valider = async () => {
    if (!valide) {
      setErreur(messageErreur('pseudo_invalide'));
      return;
    }
    setEnvoi(true);
    setErreur(null);
    try {
      // l'âge a été vérifié avant l'activation (Presentation)
      const p = await enregistrerProfil(pseudo, avatar, true);
      onFini(p);
      return true;
    } catch (e) {
      setErreur(messageErreur(codeErreur(e)));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Carte style={{ gap: 18 }}>
      <TeteCarte sticker="profil" teinte="bleu" titre={traduire('Ton pseudo et ton avatar')} texte={traduire('C’est ce que tes amis verront de toi. Ta photo, seuls tes amis la voient ; les inconnus voient ton avatar.')} />

      <View style={{ alignItems: 'center', gap: 10 }}>
        <Avatar cle={avatar} taille={84} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={choisirPhoto} disabled={photoEnvoi} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.accentTint })}>
            <Ink size={13.5} weight="black" color={c.accent}>{photoEnvoi ? traduire('Envoi…') : avecPhoto ? traduire('Changer ma photo') : traduire('Mettre une photo')}</Ink>
          </Pressable>
          {inro?.cle && !estClePhotoInro(avatar) ? (
            <Pressable onPress={prendrePhotoInro} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.accentTint })}>
              <Ink size={13.5} weight="black" color={c.accent}>{traduire('Ma photo INRO')}</Ink>
            </Pressable>
          ) : null}
          {avecPhoto ? (
            <Pressable onPress={retirerPhoto} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.surface, borderWidth: 1, borderColor: c.divider })}>
              <Ink size={13.5} weight="extraBold" color={c.textSecondary}>{traduire('Retirer')}</Ink>
            </Pressable>
          ) : null}
        </View>
      </View>

      <Champ
        value={pseudo}
        onChangeText={(v) => setPseudo(v.replace(/\s/g, '').slice(0, 20))}
        placeholder={traduire('Ton pseudo')}
        autoCapitalize="none"
        maxLength={20}
        accessibilityLabel={traduire('Ton pseudo')}
      />
      <Ink size={12.5} weight="medium" color={c.textMuted} style={{ textAlign: 'center' }}>
        {traduire('3 à 20 caractères : lettres sans accent, chiffres, point ou tiret bas.')}
      </Ink>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
        {AVATARS.map((a) => {
          const choisi = !avecPhoto && a === avatar;
          return (
            <Pressable
              key={a}
              onPress={() => {
                tapLeger();
                setAvatar(a);
              }}
              accessibilityRole="button"
              accessibilityLabel={traduire('Avatar {0}', a.replace(/_/g, ' '))}
              accessibilityState={{ selected: choisi }}
              style={{ padding: 3, borderRadius: 30, borderWidth: 2.5, borderColor: choisi ? c.accent : 'transparent' }}
            >
              <Avatar cle={a} taille={48} />
            </Pressable>
          );
        })}
      </View>

      <Message texte={erreur} erreur />
      <BoutonPrincipal label={actuel ? traduire('Enregistrer') : traduire('Continuer')} confirmer={actuel ? traduire('C’est enregistré') : undefined} onPress={valider} loading={envoi} disabled={!valide || envoi} />
      {onAnnuler ? <BoutonTexte label={traduire('Annuler')} onPress={onAnnuler} /> : null}
    </Carte>
  );
}
