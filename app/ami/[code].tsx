/**
 * Classements (5 décembre 2026) : le lien yoroi://ami/CODE, ouvert en scannant le QR code d'un ami
 * avec l'appareil photo du téléphone. Si les classements sont prêts, l'ami est ajouté tout de suite.
 * Sinon, on explique quoi faire, sans rien envoyer.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Carte, Message, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { codeErreur, lireMonProfil, messageErreur, utiliserCodeAmi } from '@/lib/v2/social/compte';
import { codeDepuisTexte } from '@/lib/v2/social/qrAmi';
import { idConnecte, lireInterrupteur, serveurConfigure } from '@/lib/v2/social/supabase';

type Etat = { etape: 'attente' } | { etape: 'fini'; texte: string; erreur: boolean } | { etape: 'pas_pret' };

export default function AmiParLienScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = codeDepuisTexte(typeof params.code === 'string' ? params.code : '');
  const [etat, setEtat] = useState<Etat>({ etape: 'attente' });

  useEffect(() => {
    let vivant = true;
    (async () => {
      if (!code) {
        if (vivant) setEtat({ etape: 'fini', texte: messageErreur('code_inconnu'), erreur: true });
        return;
      }
      const pret = serveurConfigure() && (await lireInterrupteur()) && !!(await idConnecte()) && !!(await lireMonProfil().catch(() => null));
      if (!pret) {
        if (vivant) setEtat({ etape: 'pas_pret' });
        return;
      }
      try {
        const r = await utiliserCodeAmi(code);
        if (!vivant) return;
        setEtat(r.ok ? { etape: 'fini', texte: traduire('{0} est maintenant dans tes amis.', r.ami.pseudo), erreur: false } : { etape: 'fini', texte: messageErreur(r.erreur), erreur: true });
      } catch (e) {
        if (vivant) setEtat({ etape: 'fini', texte: messageErreur(codeErreur(e)), erreur: true });
      }
    })();
    return () => {
      vivant = false;
    };
  }, [code]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 16, paddingBottom: insets.bottom + 16, gap: 16 }}>
      <EnTete titre={traduire('Ajouter un ami')} onRetour={() => router.replace('/classements')} repli="/classements" zoneSure="insets" style={{ marginHorizontal: -16 }} />
      <Carte>
        {etat.etape === 'attente' ? (
          <TeteCarte sticker="groupe" teinte="bleu" titre={traduire('Ajout en cours')} />
        ) : etat.etape === 'pas_pret' ? (
          <>
            <TeteCarte
              sticker="groupe"
              teinte="bleu"
              titre={traduire('Active d’abord les classements')}
              texte={traduire('Ouvre Classements, connecte toi et choisis ton pseudo. Ensuite, scanne à nouveau le QR code de ton ami.')}
            />
            <BoutonPrincipal label={traduire('Ouvrir les classements')} onPress={() => router.replace('/classements')} />
          </>
        ) : (
          <>
            <TeteCarte sticker={etat.erreur ? 'nuage_alerte' : 'groupe'} teinte={etat.erreur ? 'peche' : 'menthe'} titre={etat.erreur ? traduire('Ça n’a pas marché') : traduire('C’est fait')} />
            <Message texte={etat.texte} erreur={etat.erreur} />
            <BoutonPrincipal label={traduire('Voir le classement')} onPress={() => router.replace('/classements')} />
          </>
        )}
      </Carte>
    </View>
  );
}
