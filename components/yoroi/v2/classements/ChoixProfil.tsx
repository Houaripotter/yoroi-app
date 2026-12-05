/**
 * Classements entre amis : le choix du pseudo et de l'avatar (parmi les stickers de l'app, jamais une photo).
 */
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { traduire } from '@/lib/i18n/tr';
import { AVATARS, PSEUDO_VALIDE, avatarConnu, codeErreur, enregistrerProfil, messageErreur } from '@/lib/v2/social/compte';
import type { AvatarCle, MonProfil } from '@/lib/v2/social/compte';
import { Avatar, BoutonTexte, Carte, Champ, Message, TeteCarte, tapLeger } from './kit';

export function ChoixProfil({ actuel, onFini, onAnnuler }: { actuel: MonProfil | null; onFini: (p: MonProfil) => void; onAnnuler?: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [pseudo, setPseudo] = useState(actuel?.pseudo ?? '');
  const [avatar, setAvatar] = useState<AvatarCle>(avatarConnu(actuel?.avatar_key));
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
    } catch (e) {
      setErreur(messageErreur(codeErreur(e)));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Carte style={{ gap: 18 }}>
      <TeteCarte sticker="profil" teinte="bleu" titre={traduire('Ton pseudo et ton avatar')} texte={traduire('C’est tout ce que tes amis verront de toi. Pas de nom, pas de photo.')} />

      <View style={{ alignItems: 'center' }}>
        <Avatar cle={avatar} taille={84} />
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
          const choisi = a === avatar;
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
      <BoutonPrincipal label={actuel ? traduire('Enregistrer') : traduire('Continuer')} onPress={valider} loading={envoi} disabled={!valide || envoi} />
      {onAnnuler ? <BoutonTexte label={traduire('Annuler')} onPress={onAnnuler} /> : null}
    </Carte>
  );
}
