/**
 * Classements entre amis : le code ami. Le tien à partager (valable 7 jours), et celui d'un ami à saisir.
 * Pas d'import du carnet de contacts.
 */
import React, { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Petites, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { jourMois, traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, creerCodeAmi, lireMonCode, messageErreur, texteDemande, utiliserCodeAmi } from '@/lib/v2/social/compte';
import { lienAmi } from '@/lib/v2/social/qrAmi';
import { BoutonTexte, Carte, Champ, Message } from './kit';
import { QrCode } from './QrCode';

/** « ABCD EFGH » : plus facile à lire et à dicter */
function enDeuxBlocs(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code;
}

export function CodeAmi() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const router = useRouter();
  const [voirQr, setVoirQr] = useState(false);
  const [monCode, setMonCode] = useState<{ code: string; expire: string } | null>(null);
  const [charge, setCharge] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [info, setInfo] = useState<{ texte: string; erreur: boolean } | null>(null);

  useEffect(() => {
    let vivant = true;
    lireMonCode()
      .then((m) => vivant && setMonCode(m))
      .catch((e) => logger.warn('[classements] code ami illisible', e))
      .finally(() => vivant && setCharge(true));
    return () => {
      vivant = false;
    };
  }, []);

  const nouveau = async () => {
    setOccupe(true);
    setInfo(null);
    try {
      setMonCode(await creerCodeAmi());
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(false);
    }
  };

  const partager = async () => {
    if (!monCode) return;
    try {
      await Share.share({ message: traduire('Ajoute moi en ami sur YOROI avec mon code : {0}', enDeuxBlocs(monCode.code)) + '\n' + lienAmi(monCode.code) });
    } catch (e) {
      logger.warn('[classements] partage du code', e);
    }
  };

  const ajouter = async () => {
    const code = saisie.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (code.length !== 8) {
      setInfo({ texte: messageErreur('code_inconnu'), erreur: true });
      return;
    }
    setOccupe(true);
    setInfo(null);
    try {
      const r = await utiliserCodeAmi(code);
      if (r.ok) {
        setSaisie('');
        setInfo({ texte: texteDemande(r.ami.pseudo, r.statut), erreur: false });
        return true;
      } else {
        setInfo({ texte: messageErreur(r.erreur), erreur: true });
      }
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(false);
    }
  };

  return (
    <Carte style={{ gap: 16 }}>
      <View style={{ alignItems: 'center' }}>
        <Petites texte={traduire('Ton code ami')} teinte="creme" />
      </View>
      {monCode ? (
        <View style={{ alignItems: 'center', gap: 6 }}>
          <View style={{ backgroundColor: creme.fond, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 22 }}>
            <Ink size={30} weight="black" color={creme.texte} style={{ letterSpacing: 3, textAlign: 'center' }} selectable accessibilityLabel={traduire('Ton code ami : {0}', monCode.code.split('').join(' '))}>
              {enDeuxBlocs(monCode.code)}
            </Ink>
          </View>
          <Ink size={12.5} weight="medium" color={c.textMuted} style={{ textAlign: 'center' }}>
            {traduire('Valable jusqu’au {0}', jourMois(new Date(monCode.expire)))}
          </Ink>
          {voirQr ? (
            <View style={{ alignItems: 'center', gap: 6, paddingVertical: 6 }}>
              <QrCode texte={lienAmi(monCode.code)} taille={210} accessibilityLabel={traduire('QR code de ton code ami')} />
              <Ink size={12.5} weight="medium" color={c.textMuted} style={{ textAlign: 'center' }}>
                {traduire('Ton ami le scanne avec son appareil photo ou depuis YOROI.')}
              </Ink>
            </View>
          ) : null}
          <BoutonPrincipal label={traduire('Partager mon code')} onPress={partager} style={{ alignSelf: 'stretch' }} />
          <BoutonTexte label={voirQr ? traduire('Cacher le QR code') : traduire('Montrer mon QR code')} onPress={() => setVoirQr((v) => !v)} />
          <BoutonTexte label={traduire('Nouveau code')} onPress={nouveau} disabled={occupe} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
            {traduire('Donne ton code à un ami : il l’entre dans son app, tu acceptes sa demande, et vous voilà dans le même classement.')}
          </Ink>
          <BoutonPrincipal label={traduire('Créer mon code')} onPress={nouveau} loading={occupe} disabled={!charge || occupe} />
        </View>
      )}

      <View style={{ height: 1, backgroundColor: c.divider, marginVertical: 2 }} />

      <View style={{ alignItems: 'center' }}>
        <Petites texte={traduire('Le code d’un ami')} teinte="bleu" />
      </View>
      <Champ
        value={saisie}
        onChangeText={(v) => setSaisie(v.toUpperCase().slice(0, 9))}
        placeholder="ABCD EFGH"
        autoCapitalize="characters"
        maxLength={9}
        accessibilityLabel={traduire('Le code d’un ami')}
        style={{ letterSpacing: 3 }}
      />
      <Message texte={info?.texte ?? null} erreur={info?.erreur} />
      <BoutonPrincipal label={traduire('Ajouter cet ami')} confirmer={traduire('Demande envoyée')} onPress={ajouter} loading={occupe} disabled={occupe || saisie.replace(/[^A-Za-z0-9]/g, '').length !== 8} />
      <BoutonTexte label={traduire('Scanner le QR code d’un ami')} onPress={() => router.push('/scanner-ami')} />
    </Carte>
  );
}
