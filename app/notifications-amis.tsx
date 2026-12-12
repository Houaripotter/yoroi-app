/**
 * 7 décembre 2026 (Houari : « des notifications pour un j'aime, un commentaire, une demande d'ajout, tout ») :
 * la liste des notifications de la partie Amis. Une demande d'ami en attente garde ses boutons Accepter et Refuser.
 * Toucher une ligne ouvre la publication (j'aime, commentaire) ou les abonnés. En bas : ce que tu reçois sur le téléphone.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { Carte, Message, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { LigneProfil, ListeProfils, PetitBouton } from '@/components/yoroi/v2/amis/LigneProfil';
import { Petites } from '@/components/yoroi/v2/seances/kitA';
import { CarteHorsLigne } from '@/components/yoroi/v2/social/CarteHorsLigne';
import { jourMois, traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { repondreAmi } from '@/lib/v2/social/amis';
import { NOTIFS_AMIS_CHANGED_EVENT, TYPES_NOTIF, lireNotifications, lireTypesCoupes, marquerLues, reglerType, texteNotif } from '@/lib/v2/social/notifications';
import type { NotifAmi, TypeNotif } from '@/lib/v2/social/notifications';
import { paramsPublication } from '@/lib/v2/social/cibleCommentaire';

/** « à l'instant », « il y a 5 min », « il y a 3 h », puis la date */
function quand(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return traduire('à l’instant');
  if (min < 60) return traduire('il y a {0} min', min);
  const h = Math.floor(min / 60);
  if (h < 24) return traduire('il y a {0} h', h);
  return jourMois(new Date(iso));
}

export default function NotificationsAmisScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [liste, setListe] = useState<NotifAmi[] | null>(null);
  const [horsLigne, setHorsLigne] = useState(false);
  const [coupes, setCoupes] = useState<TypeNotif[]>([]);
  const [occupe, setOccupe] = useState<number | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const charger = useCallback(async () => {
    try {
      const l = await lireNotifications();
      setListe(l);
      setHorsLigne(false);
      // vues : elles passent en lues (le point disparaît à la prochaine visite)
      if (l.some((n) => !n.lu)) setTimeout(() => void marquerLues().catch(() => undefined), 1200);
    } catch (e) {
      logger.warn('[notifications-amis] lecture', e);
      setHorsLigne(true);
      setListe((x) => x ?? []);
    }
  }, []);

  useEffect(() => {
    void charger();
    lireTypesCoupes().then(setCoupes).catch(() => undefined);
    const sub = DeviceEventEmitter.addListener(NOTIFS_AMIS_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const repondre = async (n: NotifAmi, accepter: boolean) => {
    if (!n.acteur) return;
    setOccupe(n.id);
    setInfo(null);
    try {
      await repondreAmi(n.acteur, accepter);
      if (accepter) void notificationAsync(NotificationFeedbackType.Success);
      setListe((l) => (l ?? []).map((x) => (x.id === n.id ? { ...x, enAttente: false } : x)).filter((x) => accepter || x.id !== n.id));
      if (accepter) setInfo(traduire('{0} est maintenant dans tes amis.', n.pseudo));
    } catch (e) {
      setInfo(messageErreur(codeErreur(e)));
    } finally {
      setOccupe(null);
    }
  };

  const ouvrir = (n: NotifAmi) => {
    // 12 décembre 2026 (Hevy 3.5.0) : un commentaire ouvre sa publication, défile jusqu'à lui et le surligne
    if (n.type === 'commentaire' && n.post) {
      const cible = paramsPublication({ post: n.post, commentaire: n.commentaire, acteur: n.acteur });
      if (cible) router.push({ pathname: '/publication/[id]', params: { ...cible, ...(n.extrait ? { extrait: n.extrait.slice(0, 80) } : {}) } });
    } else if (n.type === 'jaime' && n.post) router.push({ pathname: '/publication/[id]', params: { id: n.post } });
    else if (n.type === 'abonne' || n.type === 'demande_abonnement') router.push('/abonnes' as never);
    else if (n.type === 'ami_accepte') router.push('/(tabs)/amis' as never);
  };

  const basculer = async (type: TypeNotif, actif: boolean) => {
    tapLeger();
    setCoupes((x) => (actif ? x.filter((t) => t !== type) : [...x, type]));
    try {
      setCoupes(await reglerType(type, actif));
    } catch (e) {
      logger.warn('[notifications-amis] réglage', e);
      lireTypesCoupes().then(setCoupes).catch(() => undefined);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <EnTete titre={traduire('Notifications')} sousTitre={traduire('Amis, j’aime, commentaires')} repli="/(tabs)/amis" zoneSure="insets" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: insets.bottom + 32, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <Message texte={info} />
        {liste === null ? null : horsLigne && !liste.length ? (
          <CarteHorsLigne onReessayer={charger} />
        ) : !liste.length ? (
          <Carte>
            <TeteCarte sticker="rappels" teinte="bleu" titre={traduire('Rien de neuf pour l’instant')} texte={traduire('Les demandes d’amis, les j’aime et les commentaires arriveront ici.')} />
          </Carte>
        ) : (
          <ListeProfils>
            {liste.map((n, i) => (
              <LigneProfil
                key={n.id}
                premier={i === 0}
                avatar={n.avatar}
                pseudo={texteNotif(n)}
                sous={quand(n.date)}
                nonLu={!n.lu}
                onPress={n.type === 'demande_ami' ? undefined : () => ouvrir(n)}
                droite={
                  n.type === 'demande_ami' && n.enAttente ? (
                    <>
                      <PetitBouton label="" icone={X} genre="neutre" occupe={occupe === n.id} onPress={() => void repondre(n, false)} accessibilityLabel={traduire('Refuser la demande de {0}', n.pseudo)} />
                      <PetitBouton label={traduire('Accepter')} icone={Check} occupe={occupe === n.id} onPress={() => void repondre(n, true)} />
                    </>
                  ) : n.type === 'demande_ami' ? (
                    <PetitBouton label={traduire('Ami')} icone={Check} genre="doux" />
                  ) : undefined
                }
              />
            ))}
          </ListeProfils>
        )}

        <Petites texte={traduire('Sur ton téléphone')} teinte="creme" style={{ marginTop: 8 }} />
        <ListeProfilsReglages>
          {TYPES_NOTIF.map((t, i) => {
            const actif = !coupes.includes(t.type);
            return (
              <View key={t.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderColor: c.divider }}>
                <Ink size={15} weight="bold" style={{ flex: 1 }}>{traduire(t.titre)}</Ink>
                <Switch value={actif} onValueChange={(v) => void basculer(t.type, v)} accessibilityLabel={traduire(t.titre)} trackColor={{ true: c.accent, false: c.fillSoft }} />
              </View>
            );
          })}
        </ListeProfilsReglages>
        <Ink size={12.5} weight="medium" color={c.textMuted} style={{ textAlign: 'center', paddingHorizontal: 12, lineHeight: 18 }}>
          {traduire('Les messages ont leurs propres réglages dans Messages.')}
        </Ink>
      </ScrollView>
    </View>
  );
}

function ListeProfilsReglages({ children }: { children: React.ReactNode }) {
  return <ListeProfils>{children}</ListeProfils>;
}
