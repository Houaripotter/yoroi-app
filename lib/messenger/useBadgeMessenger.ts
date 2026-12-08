/**
 * lib/messenger/useBadgeMessenger.ts : la petite lumière de la messagerie sur l'accueil
 *
 * Compte les messages pas encore lus et les demandes d'ajout reçues, pour
 * allumer le bouton Yoroi Chat de l'accueil. Sans compte, rien ne part
 * sur le réseau : on lit seulement la session gardée dans le téléphone.
 * Hors ligne ou en cas d'erreur, la lumière reste éteinte, sans message.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { messagerieConfiguree, sb } from './client';
import { useMessengerSiDispo } from './MessengerContext';

export type BadgeMessenger = { connecte: boolean; nonLus: number; demandes: number };

const VIDE: BadgeMessenger = { connecte: false, nonLus: 0, demandes: 0 };

async function compter(): Promise<BadgeMessenger> {
  if (!messagerieConfiguree) return VIDE;
  const { data } = await sb().auth.getSession();
  const id = data.session?.user.id;
  if (!id) return VIDE;

  const [{ data: mien }, { count: demandes }] = await Promise.all([
    // 8 décembre 2026 (sécurité) : mes lignes de membres par une fonction du serveur, l'ancienne lecture en secours
    sb().rpc('mes_lignes_membres').then((r) => (r.error ? sb().from('membres').select('conversation_id, lu_jusqua').eq('membre', id) : r)),
    sb().from('demandes').select('id', { count: 'exact', head: true }).eq('pour', id).eq('etat', 'en_attente'),
  ]);
  const lignes = (mien as { conversation_id: string; lu_jusqua: string }[]) ?? [];
  const comptes = await Promise.all(
    lignes.map((m) =>
      sb()
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', m.conversation_id)
        .neq('auteur', id)
        .gt('cree_le', m.lu_jusqua)
        .then(({ count }) => count ?? 0),
    ),
  );
  return { connecte: true, nonLus: comptes.reduce((a, b) => a + b, 0), demandes: demandes ?? 0 };
}

/** Rafraîchi à chaque retour sur l'écran, au retour dans l'app, et toutes les 30 s tant qu'on y est */
export function useBadgeMessenger(): BadgeMessenger {
  const [badge, setBadge] = useState<BadgeMessenger>(VIDE);
  const actif = useRef(false);

  const maj = useCallback(() => {
    if (!messagerieConfiguree) return;
    compter().then((b) => { if (actif.current) setBadge(b); }).catch(() => undefined);
  }, []);

  useFocusEffect(
    useCallback(() => {
      actif.current = true;
      maj();
      const t = setInterval(maj, 30000);
      return () => { actif.current = false; clearInterval(t); };
    }, [maj]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (e) => { if (e === 'active' && actif.current) maj(); });
    return () => sub.remove();
  }, [maj]);

  // 15 novembre 2026 (Houari) : en direct, comme sur MSN. La messagerie est montée à la racine
  // et reçoit les messages en temps réel : on prend ses chiffres dès qu'on est connecté.
  const m = useMessengerSiDispo();
  if (m?.connecte && m.moi) {
    const nonLus = m.convs.reduce((a, c) => a + (c.nonLus ?? 0), 0) + (m.nonLusSimules ?? 0);
    const demandes = m.demandes.filter((d) => d.pour === m.moi?.id && d.etat === 'en_attente').length;
    return { connecte: true, nonLus, demandes };
  }
  if (m?.nonLusSimules) return { ...badge, nonLus: badge.nonLus + m.nonLusSimules };
  return badge;
}
