/**
 * 7 décembre 2026 (Houari) : partager sa séance dans INRO, directement depuis la fin de séance.
 * La fiche arrive dans le fil INRO (carte Sport, étiquette YOROI) et rapporte 20 points dans la ligue
 * INRO, une fois par jour. Ne s'affiche que si la personne a un profil INRO (même compte).
 * Rien n'est publié dans le fil YOROI par ce bouton : pour ça, il y a « Publier dans le fil » juste au-dessus.
 */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { traduire } from '@/lib/i18n/tr';
import { getTrainings } from '@/lib/database';
import { logger } from '@/lib/security/logger';
import { partagerDansInro, resumeDeSeance } from '@/lib/v2/social/fil';
import { lireProfilInro } from '@/lib/v2/social/photoProfil';

const LOGO_INRO = require('@/assets/stickers/inro.webp');

export function PartagerInro() {
  const { theme } = useYoroiTheme();
  const creme = useTeinte('creme');
  const [aInro, setAInro] = useState(false);
  const [etat, setEtat] = useState<'repos' | 'envoi' | 'fait' | 'erreur'>('repos');
  const [points, setPoints] = useState(0);

  useEffect(() => {
    let vivant = true;
    void lireProfilInro().then((p) => vivant && setAInro(!!p));
    return () => { vivant = false; };
  }, []);

  if (!aInro) return null;

  const partager = async () => {
    if (etat === 'envoi' || etat === 'fait') return;
    impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    setEtat('envoi');
    try {
      const t = await getTrainings(7, 1);
      const resume = t?.[0] ? resumeDeSeance(t[0] as Parameters<typeof resumeDeSeance>[0]) : null;
      const r = await partagerDansInro({ resume });
      if (r === null) { setEtat('erreur'); notificationAsync(NotificationFeedbackType.Error).catch(() => {}); return; }
      setPoints(r);
      setEtat('fait');
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      logger.warn('[fin] partage INRO', e);
      setEtat('erreur');
    }
  };

  const titre = etat === 'fait'
    ? traduire('Partagée dans INRO')
    : etat === 'erreur' ? traduire('Le partage n’a pas marché') : traduire('Partager dans INRO');
  const sous = etat === 'fait'
    ? (points > 0 ? traduire('+{0} points dans ton classement INRO', points) : traduire('Tes points du jour sont déjà comptés'))
    : etat === 'erreur' ? traduire('Vérifie ta connexion et réessaie.') : traduire('Tes amis INRO la voient, et tu gagnes 20 points dans ton classement.');

  return (
    <Pressable
      onPress={() => { void partager(); }}
      disabled={etat === 'envoi' || etat === 'fait'}
      accessibilityRole="button"
      accessibilityLabel={`${titre}. ${sous}`}
      accessibilityState={{ busy: etat === 'envoi', disabled: etat === 'fait' }}
      style={({ pressed }) => ({ marginHorizontal: 22, marginTop: 10, minHeight: 64, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: creme.fond, opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Image source={LOGO_INRO} style={{ width: 36, height: 36 }} resizeMode="contain" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Ink size={16} weight="black" color={creme.texte}>{titre}</Ink>
        <Ink size={12.5} weight="bold" color={theme.colors.textSecondary}>{sous}</Ink>
      </View>
      {etat === 'envoi' ? <ActivityIndicator color={creme.texte} /> : etat === 'fait' ? <Check size={22} color={theme.colors.success} strokeWidth={2.8} /> : <ChevronRight size={22} color={creme.texte} strokeWidth={2.4} />}
    </Pressable>
  );
}
