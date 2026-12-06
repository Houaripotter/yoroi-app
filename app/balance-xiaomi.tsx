/**
 * Ma balance Xiaomi (6 décembre 2026, Houari : « avec Apple Santé c'est compliqué »).
 * YOROI écoute la balance en Bluetooth, sans appairage et sans l'app Mi Fitness : tu montes dessus, le poids
 * s'affiche en direct, et dès qu'il est stable tu l'enregistres d'un toucher.
 * Balances lues : Mi Body Composition Scale 2 et Mi Smart Scale 2 (lib/v2/balance/xiaomi.ts).
 * Rien n'est envoyé ailleurs. L'écoute s'arrête en quittant l'écran.
 */
import React, { useEffect, useRef, useState } from 'react';
import { DeviceEventEmitter, Linking, PermissionsAndroid, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { DetailScreen } from '@/components/yoroi/v2/ornements/screens';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { EtatVide } from '@/components/yoroi/v2/ui/EtatVide';
import { balanceDisponible, ecouterBalance, type EtatBluetooth } from '@/modules/yoroi-balance';
import { decoderPeseeXiaomi, peseeFinale, type PeseeBalance } from '@/lib/v2/balance/xiaomi';
import { saveWeighIn } from '@/lib/v2/pesee/save';
import { getWeights } from '@/lib/database';
import { todayIso } from '@/lib/v2/progres/format';
import { DATA_CHANGED_EVENT } from '@/lib/v2/useWeightData';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';
import logger from '@/lib/security/logger';

async function autoriserAndroid(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const v = Number(Platform.Version);
    const demandes = v >= 31 ? ['android.permission.BLUETOOTH_SCAN'] : ['android.permission.ACCESS_FINE_LOCATION'];
    const r = await PermissionsAndroid.requestMultiple(demandes as never);
    return Object.values(r).every((x) => x === PermissionsAndroid.RESULTS.GRANTED);
  } catch {
    return false;
  }
}

export default function BalanceXiaomi() {
  const router = useRouter();
  const c = useYoroiTheme().theme.colors;
  const [etat, setEtat] = useState<EtatBluetooth | 'attente'>('attente');
  const [pesee, setPesee] = useState<PeseeBalance | null>(null);
  const [finale, setFinale] = useState<PeseeBalance | null>(null);
  const [reussi, setReussi] = useState(false);
  const enCours = useRef(false);

  useEffect(() => {
    let arreter: () => void = () => undefined;
    let vivant = true;
    void autoriserAndroid().then((ok) => {
      if (!vivant) return;
      if (!ok) {
        setEtat('refuse');
        return;
      }
      arreter = ecouterBalance(
        (m) => {
          const p = decoderPeseeXiaomi(m.service, m.donnees);
          if (!p) return;
          setPesee(p);
          // la pesée stable reste affichée, même quand tu descends de la balance
          if (peseeFinale(p)) setFinale((avant) => (avant && Math.abs(avant.kg - p.kg) < 0.05 && (avant.impedance ?? 0) >= (p.impedance ?? 0) ? avant : p));
        },
        (e) => setEtat(e),
      );
    });
    return () => {
      vivant = false;
      arreter();
    };
  }, []);

  const enregistrer = async () => {
    if (!finale || enCours.current) return false;
    enCours.current = true;
    try {
      const r = await saveWeighIn({ date: todayIso(), weight: finale.kg, compo: {} }, (await getWeights()) ?? []);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
      DeviceEventEmitter.emit(DATA_CHANGED_EVENT);
      setReussi(true);
      montrerToast(traduire('Pesée enregistrée : {0} kg', String(finale.kg).replace('.', ',')));
      setTimeout(() => router.back(), 600);
      void r;
      return true;
    } catch (e) {
      logger.error('[balance] pesée non enregistrée', e);
      montrerToast(traduire('La pesée n’a pas pu être enregistrée. Réessaie.'), 'erreur');
      enCours.current = false;
      return false;
    }
  };

  const affiche = finale ?? pesee;
  const sansModule = !balanceDisponible();

  return (
    <DetailScreen
      title={traduire('Ma balance Xiaomi')}
      subtitle={traduire('Sans Apple Santé, sans Mi Fitness')}
      footer={finale ? <BoutonPrincipal label={traduire('Enregistrer {0} kg', String(finale.kg).replace('.', ','))} onPress={enregistrer} reussi={reussi} /> : undefined}
    >
      {sansModule ? (
        <EtatVide sticker="kabu_pardon" titre={traduire('Il faut la nouvelle version de YOROI')} texte={traduire('La lecture de la balance arrive avec la prochaine mise à jour de l’app.')} />
      ) : etat === 'eteint' ? (
        <EtatVide sticker="kabu_dort" titre={traduire('Le Bluetooth est coupé')} texte={traduire('Allume le Bluetooth du téléphone, puis reviens ici.')} />
      ) : etat === 'refuse' ? (
        <EtatVide
          sticker="kabu_pardon"
          titre={traduire('YOROI n’a pas accès au Bluetooth')}
          texte={traduire('Autorise le Bluetooth pour YOROI dans les réglages du téléphone. Il sert seulement à lire ta balance.')}
          action={{ libelle: traduire('Ouvrir les réglages'), onPress: () => void Linking.openSettings() }}
        />
      ) : (
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 24 }}>
          {affiche ? (
            <>
              <Ink size={72} weight="black" tight color={finale ? c.ink : c.textSecondary}>
                {String(affiche.kg).replace('.', ',')}
              </Ink>
              <Ink size={18} weight="extraBold" color={c.textSecondary}>kg</Ink>
              <Ink size={14} weight="bold" color={finale ? c.success ?? c.ink : c.textSecondary} style={{ textAlign: 'center' }}>
                {finale ? traduire('Pesée stable. Tu peux descendre et l’enregistrer.') : traduire('Reste immobile, la balance pèse…')}
              </Ink>
              {finale?.impedance ? (
                <Ink size={12} color={c.textMuted} style={{ textAlign: 'center' }}>
                  {traduire('Impédance mesurée pieds nus : {0} ohms', finale.impedance)}
                </Ink>
              ) : null}
            </>
          ) : (
            <EtatVide
              sticker="kabu_attend"
              titre={traduire('Monte sur ta balance')}
              texte={traduire('Pieds nus si tu peux. YOROI la capte toute seule en Bluetooth, le téléphone à côté de toi.')}
            />
          )}
        </View>
      )}
    </DetailScreen>
  );
}
