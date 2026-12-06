/**
 * 6 décembre 2026 (Houari : « il faut un onglet adapté », maquettes 9A à 9E) : l'onglet Amis.
 * En haut le défi de la semaine (compte à rebours, podium ou duel, « Plus qu'1 séance », la piste de tout le monde),
 * puis le fil, le classement complet et le public. La première fois, une page simple avec un seul bouton.
 * Données chargées au montage, rechargées sur événement (règle du projet : pas de useFocusEffect pour charger).
 */
import { CarteMessenger } from '@/components/messenger/CarteMessenger';
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// 6 décembre 2026 (règle 4 de la vidéo « app premium ») : une seule famille d'icônes, Lucide
import { CircleCheck, Crown, ScanQrCode, UserPlus, type LucideIcon } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { INK_TAB_BAR_SPACE } from '@/components/yoroi/v2/InkTabBar';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { Avatar, Carte, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { FeuilleSignaler } from '@/components/yoroi/v2/classements/FeuilleSignaler';
import type { SignalementOuvert } from '@/components/yoroi/v2/classements/FeuilleSignaler';
import { CartePublication } from '@/components/yoroi/v2/fil/CartePublication';
import { ANNEAUX, CarteDefi } from '@/components/yoroi/v2/amis/Defi';
import { useDefi } from '@/components/yoroi/v2/amis/useDefi';
import { useDefilementBarre } from '@/lib/v2/nav/barreDefilement';
import { useTirerPourActualiser } from '@/lib/v2/actualiser/useTirerPourActualiser';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { FIL_CHANGED_EVENT, lireFil } from '@/lib/v2/social/fil';
import { codeErreur } from '@/lib/v2/social/compte';
import { CarteHorsLigne } from '@/components/yoroi/v2/social/CarteHorsLigne';
import type { Publication } from '@/lib/v2/social/fil';

function BoutonRond({ icone, label, onPress }: { icone: LucideIcon; label: string; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const Icone = icone;
  return (
    <Pressable
      onPress={() => { tapLeger(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: pressed ? c.fillSoft : c.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, shadowColor: '#1B2A44', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 })}
    >
      <Icone size={20} color={c.ink} strokeWidth={2.2} />
    </Pressable>
  );
}

function Puce({ label, actif, onPress }: { label: string; actif?: boolean; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={() => { tapLeger(); onPress(); }}
      accessibilityRole="button"
      style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: actif ? (theme.isDark ? '#2A3150' : '#1D2033') : pressed ? c.fillSoft : c.surface })}
    >
      <Ink size={13.5} weight={actif ? 'extraBold' : 'bold'} color={actif ? '#FFFFFF' : c.ink}>
        {label}
      </Ink>
    </Pressable>
  );
}

/** La première fois : un podium d'exemple, trois promesses, un seul bouton */
function PremiereFois({ onCommencer }: { onCommencer: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const marches: { cle: string; t: number; h: number; place: number }[] = [
    { cle: 'kabuto', t: 46, h: 30, place: 1 },
    { cle: 'koi', t: 56, h: 46, place: 0 },
    { cle: 'oni', t: 44, h: 20, place: 2 },
  ];
  const promesses = [
    traduire('Tes amis ne voient que tes séances et tes jours.'),
    traduire('Jamais ton poids ni tes données santé.'),
    traduire('Tu peux tout éteindre quand tu veux.'),
  ];
  return (
    <View style={{ borderRadius: 28, backgroundColor: c.surface, padding: 20, gap: 14, alignItems: 'center', shadowColor: '#1B2A44', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingTop: 10 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {marches.map((m) => (
          <View key={m.cle} style={{ width: 72, alignItems: 'center', gap: 4 }}>
            {m.place === 0 ? <Crown size={22} color={ANNEAUX[0]} fill={ANNEAUX[0]} strokeWidth={2} style={{ marginBottom: -4 }} /> : null}
            <View style={{ borderRadius: m.t, borderWidth: 3, borderColor: ANNEAUX[m.place], padding: 1, backgroundColor: '#FFFFFF' }}>
              <Avatar cle={m.cle} taille={m.t} />
            </View>
            <View style={{ alignSelf: 'stretch', height: m.h, borderTopLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: ANNEAUX[m.place] }} />
          </View>
        ))}
      </View>
      <Ink size={24} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">
        {traduire('Défie tes amis')}
      </Ink>
      <Ink size={14.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
        {traduire('Un classement chaque semaine entre potes, et un fil pour voir leurs séances. iPhone et Android ensemble.')}
      </Ink>
      <View style={{ alignSelf: 'stretch', borderRadius: 18, backgroundColor: creme.fond, padding: 14, gap: 8 }}>
        {promesses.map((p) => (
          <View key={p} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <CircleCheck size={18} color={creme.texte} strokeWidth={2.4} />
            <Ink size={13.5} weight="bold" color={creme.texte} style={{ flex: 1 }}>
              {p}
            </Ink>
          </View>
        ))}
      </View>
      <View style={{ alignSelf: 'stretch' }}>
        <BoutonPrincipal label={traduire('Commencer')} onPress={onCommencer} />
      </View>
      <Ink size={13} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>
        {traduire('Connexion avec Apple ou Google, sans mot de passe')}
      </Ink>
    </View>
  );
}

export default function AmisScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const { etat, recharger } = useDefi();
  const [pubs, setPubs] = useState<Publication[] | null>(null);
  // 6 décembre 2026 : sans réseau, on le dit, au lieu d'afficher un fil vide
  const [horsLigne, setHorsLigne] = useState(false);
  const [signalement, setSignalement] = useState<SignalementOuvert>(null);
  const defilement = useDefilementBarre();
  const pret = etat.etape === 'pret' || etat.etape === 'sans_ami';

  const chargerFil = useCallback(async () => {
    try {
      const r = await lireFil(null);
      setPubs(r.slice(0, 3));
      setHorsLigne(false);
    } catch (e) {
      logger.warn('[amis] fil', e);
      setHorsLigne(codeErreur(e) !== 'non_connecte');
      setPubs((p) => p ?? []);
    }
  }, []);

  useEffect(() => {
    if (!pret) return;
    void chargerFil();
    const sub = DeviceEventEmitter.addListener(FIL_CHANGED_EVENT, () => void chargerFil());
    return () => sub.remove();
  }, [pret, chargerFil]);

  const { refreshControl } = useTirerPourActualiser({ relire: async () => { await recharger(); if (pret) await chargerFil(); } });

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        onScroll={defilement}
        scrollEventThrottle={16}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: insets.bottom + INK_TAB_BAR_SPACE, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ink size={28} weight="black" tight style={{ flex: 1, letterSpacing: -0.5 }} accessibilityRole="header">
            {traduire('Amis')}
          </Ink>
          {pret ? (
            <>
              <BoutonRond icone={UserPlus} label={traduire('Ajouter un ami')} onPress={() => router.push('/classements')} />
              <BoutonRond icone={ScanQrCode} label={traduire('Scanner le QR code d’un ami')} onPress={() => router.push('/scanner-ami' as never)} />
            </>
          ) : null}
        </View>

        {/* 6 decembre 2026 : Yoroi Chat, la messagerie chiffree (le meme service qu'INRO Chat) */}
        <CarteMessenger />

        {etat.etape === 'chargement' ? null : etat.etape === 'hors_ligne' ? (
          <CarteHorsLigne onReessayer={recharger} />
        ) : !pret ? (
          <PremiereFois onCommencer={() => router.push('/classements')} />
        ) : (
          <>
            {etat.etape === 'pret' && etat.entrees.length >= 2 ? (
              <CarteDefi entrees={etat.entrees} onOuvrir={() => router.push('/classements')} />
            ) : (
              <Carte>
                <TeteCarte sticker="groupe" teinte="creme" titre={traduire('Ajoute ton premier ami')} texte={traduire('Donne-lui ton code ou ton QR code. Dès qu’il est là, la course de la semaine commence.')} />
                <BoutonPrincipal label={traduire('Ajouter un ami')} onPress={() => router.push('/classements')} />
              </Carte>
            )}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Puce label={traduire('Le fil')} actif onPress={() => router.push('/fil')} />
              <Puce label={traduire('Classement')} onPress={() => router.push('/classements')} />
              <Puce label={traduire('Public')} onPress={() => router.push('/classements')} />
            </View>

            {pubs && pubs.length ? (
              pubs.map((p) => (
                <CartePublication
                  key={p.id}
                  p={p}
                  onOuvrir={() => router.push({ pathname: '/publication/[id]', params: { id: p.id } })}
                  onSignaler={(x) => setSignalement({ cible: { type: 'post', id: x.id }, auteurId: x.author, pseudo: x.pseudo })}
                  onRetiree={(id, auteur) => setPubs((l) => (l ?? []).filter((x) => x.id !== id && (!auteur || x.author !== auteur)))}
                />
              ))
            ) : pubs && horsLigne ? (
              <CarteHorsLigne onReessayer={chargerFil} />
            ) : pubs ? (
              <Carte>
                <TeteCarte sticker="partager" teinte="bleu" titre={traduire('Le fil est encore vide')} texte={traduire('Publie ta prochaine séance : tes amis la verront ici.')} />
              </Carte>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <BoutonPrincipal label={traduire('Publier')} onPress={() => router.push('/publier')} />
              </View>
            </View>
            {pubs && pubs.length >= 3 ? (
              <Pressable onPress={() => router.push('/fil')} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Ink size={14} weight="extraBold" color={c.accentText}>
                  {traduire('Voir tout le fil')}
                </Ink>
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>
      <FeuilleSignaler ouvert={signalement} onClose={() => setSignalement(null)} onBloque={() => void chargerFil()} />
    </View>
  );
}
