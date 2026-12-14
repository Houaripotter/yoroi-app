/**
 * 6 décembre 2026 (Houari : « il faut un onglet adapté », maquettes 9A à 9E) : l'onglet Amis.
 * 6 décembre 2026, soir (Houari : « celui d'INRO est bien meilleur ») : refait sur le modèle de l'onglet Équipe d'INRO.
 * En-tête avec sticker, quatre parties en pilule (Fil, Classement, Messages, Mes amis), bannières en dégradé.
 * Fil : tes amis en ronds façon stories (anneau s'ils se sont entraînés cette semaine), puis les publications.
 * En haut le défi de la semaine (compte à rebours, podium ou duel, « Plus qu'1 séance », la piste de tout le monde),
 * puis le fil, le classement complet et le public. La première fois, une page simple avec un seul bouton.
 * 8 décembre 2026 (Houari : « le fil, le classement, le profil, ce n'est pas pareil qu'INRO ») : reprise de
 * l'organisation d'INRO. En haut à droite ta photo avec sa roue (Mon profil et réglages), la cloche, et le « + »
 * sur le fil. Fil : les ronds se terminent par « Ajouter », les demandes d'ami en bandeau, toucher une photo
 * l'ouvre en grand (Lui écrire), toucher le nombre de j'aime montre qui a aimé. Classement : bannière, palier de
 * la semaine, la course, puis « Comment ça marche » replié.
 * 8 décembre 2026 (Houari : « une story comme dans Insta », comme INRO) : les stories. Le « + » de ta photo crée
 * une story (écran app/story.tsx), toucher un rond avec un anneau de couleur ouvre ses stories en plein écran.
 * 14 décembre 2026 (Houari a validé) : un seul bouton « Publier » (le « + » de l'en-tête, et la barre « Partage ta
 * séance ou un moment ») qui demande « Story ou Publication ? ». Le petit « + » sur ta photo part ; l'appui long
 * sur ta photo ajoute toujours une story, en plus. « Ma séance » ouvre l'écran Partager de ta dernière séance.
 * Données chargées au montage, rechargées sur événement (règle du projet : pas de useFocusEffect pour charger).
 */
import { ApercuMessages } from '@/components/yoroi/v2/amis/ApercuMessages';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter, Image, Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// 6 décembre 2026 (règle 4 de la vidéo « app premium ») : une seule famille d'icônes, Lucide
import { Bell, Check, ChevronRight, CircleCheck, Crown, Globe, ImagePlus, ListOrdered, MessageCircle, Plus, ScanQrCode, Settings, UserPlus, X, type LucideIcon } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { INK_TAB_BAR_SPACE } from '@/components/yoroi/v2/InkTabBar';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { Avatar, Carte, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { CartePublication } from '@/components/yoroi/v2/fil/CartePublication';
import { ANNEAUX, CarteDefi, CompteARebours } from '@/components/yoroi/v2/amis/Defi';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { useBadgeMessenger } from '@/lib/messenger/useBadgeMessenger';
import type { EntreeClassement } from '@/lib/v2/social/classement';
import { useDefi } from '@/components/yoroi/v2/amis/useDefi';
import { usePeriodeCourse } from '@/lib/v2/social/reglagesCourse';
import { useDefilementBarre } from '@/lib/v2/nav/barreDefilement';
import { useTirerPourActualiser } from '@/lib/v2/actualiser/useTirerPourActualiser';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { FIL_CHANGED_EVENT, lireFilSource, suivre } from '@/lib/v2/social/fil';
import { appliquerJaime, estEvenementJaime, fusionnerFil, geste, marquerSuivi } from '@/lib/v2/social/filOptimiste';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { elementsFil } from '@/lib/v2/social/aJour';
import { BoutonAnciennes, CarteAJour } from '@/components/yoroi/v2/fil/CarteAJour';
import { useReactions } from '@/components/yoroi/v2/fil/useReactions';
import type { SourceFil } from '@/lib/v2/social/fil';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { CarteHorsLigne } from '@/components/yoroi/v2/social/CarteHorsLigne';
import type { Publication } from '@/lib/v2/social/fil';
import { LigneProfil, ListeProfils, PetitBouton } from '@/components/yoroi/v2/amis/LigneProfil';
import { lireDemandes, repondreAmi } from '@/lib/v2/social/amis';
import type { DemandeAmi } from '@/lib/v2/social/amis';
import { useNotifsAmis } from '@/lib/v2/social/useNotifsAmis';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { ApercuProfil } from '@/components/yoroi/v2/amis/ApercuProfil';
import type { ProfilVu } from '@/components/yoroi/v2/amis/ApercuProfil';
import { FeuilleQuiAime } from '@/components/yoroi/v2/amis/FeuilleQuiAime';
import { CartePalier, CommentCaMarche } from '@/components/yoroi/v2/amis/PalierSemaine';
import { ANNEAU_STORY, useStories } from '@/components/yoroi/v2/stories/useStories';
import { LecteurStories } from '@/components/yoroi/v2/stories/LecteurStories';
import { indiceGroupe, ordonnerRonds, premiereNonVue } from '@/lib/v2/social/storiesCalcul';
import type { GroupeStories, Rond, Story } from '@/lib/v2/social/storiesCalcul';
import { estEvenementStories } from '@/lib/v2/social/stories';
import { FeuilleOptions } from '@/components/yoroi/v2/fil/FeuilleOptions';
import type { CibleOptions } from '@/components/yoroi/v2/fil/FeuilleOptions';
import { SqueletteFil } from '@/components/yoroi/v2/fil/Squelettes';
import { PartieGroupes } from '@/components/yoroi/v2/groupes/PartieGroupes';
import type { EndroitNouveau } from '@/lib/v2/nouveautes/badgesNouveau';
import { BadgeNouveauLie, utiliserBadge } from '@/components/yoroi/v2/BadgeNouveau';
import { PastillesGroupes } from '@/components/yoroi/v2/groupes/PastillesGroupes';
import { Apparition, StickerActualise } from '@/components/yoroi/v2/fil/Actualisation';
import { FeuilleStoryOuPublication } from '@/components/yoroi/v2/amis/FeuilleStoryOuPublication';
import { ROUTE_MA_SEANCE, ROUTE_PUBLIER, routeDuChoix } from '@/lib/v2/social/choixPublier';
import type { ChoixPublier } from '@/lib/v2/social/choixPublier';

function BoutonRond({ icone, label, onPress, pastille = 0, nouveau }: { icone: LucideIcon; label: string; onPress: () => void; pastille?: number; nouveau?: EndroitNouveau }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const Icone = icone;
  return (
    <Pressable
      onPress={() => { tapLeger(); if (nouveau) utiliserBadge(nouveau); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: pressed ? c.fillSoft : c.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, shadowColor: '#1B2A44', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 })}
    >
      <Icone size={20} color={c.ink} strokeWidth={2.2} />
      {nouveau ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -11, alignItems: 'center' }}><BadgeNouveauLie endroit={nouveau} petit /></View> : null}
      {pastille > 0 ? (
        <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: '#E5484D', borderWidth: 2, borderColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={10.5} weight="black" color="#FFFFFF">{pastille > 99 ? '99+' : String(pastille)}</Ink>
        </View>
      ) : null}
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
    traduire('Tes amis ne voient que tes séances, leurs jours et leurs heures.'),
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

type Onglet = 'fil' | 'classement' | 'messages' | 'groupes' | 'amis';

/** Le grand sticker de l'en-tête, comme dans INRO */
function GrandSticker({ nom, taille }: { nom: NomSticker; taille: number }) {
  const illus = useIllustrations();
  return <Image source={illus.img(nom)} style={{ width: taille, height: taille }} resizeMode="contain" accessibilityIgnoresInvertColors />;
}

/** Les parties de l'onglet, en pilule : Fil, Classement, Messages, Groupes (8 décembre 2026, plan des groupes, étape 3), Amis */
function Segments({ onglet, onChange, pointMessages, pointAmis }: { onglet: Onglet; onChange: (o: Onglet) => void; pointMessages: boolean; pointAmis: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const bleu = useTeinte('bleu');
  const items: { id: Onglet; label: string }[] = [
    { id: 'fil', label: traduire('Fil') },
    { id: 'classement', label: traduire('Classement') },
    { id: 'messages', label: traduire('Messages') },
    { id: 'groupes', label: traduire('Groupes') },
    { id: 'amis', label: traduire('Mes amis') },
  ];
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderRadius: 999, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, padding: 4 }}>
      {items.map((it) => {
        const on = onglet === it.id;
        return (
          <Pressable
            key={it.id}
            onPress={() => { tapLeger(); onChange(it.id); }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            // 8 décembre 2026 (accessibilité) : le point rouge est dit au lecteur d'écran
            accessibilityLabel={it.id === 'messages' && pointMessages ? traduire('{0}, nouveaux messages', it.label) : it.id === 'amis' && pointAmis ? traduire('{0}, demandes d’ami à valider', it.label) : it.label}
            style={{ flex: 1, minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5, paddingHorizontal: 2, backgroundColor: on ? bleu.fond : 'transparent' }}
          >
            <Ink size={13.5} weight={on ? 'black' : 'extraBold'} color={on ? bleu.texte : c.textSecondary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {it.label}
            </Ink>
            {(it.id === 'messages' && pointMessages) || (it.id === 'amis' && pointAmis) ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#E5484D' }} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Une grande bannière en dégradé avec son sticker, comme « Ma garde » et « Ligue » d'INRO */
function Banniere({ couleurs, sur, titre, sous, sticker, enBas, onPress }: { couleurs: [string, string, ...string[]]; sur: string; titre: string; sous?: string; sticker: NomSticker; enBas?: React.ReactNode; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress ? () => { tapLeger(); onPress(); } : undefined} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <LinearGradient colors={couleurs} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, paddingVertical: 18, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Ink size={11.5} weight="black" color="rgba(255,255,255,0.88)" style={{ letterSpacing: 1.4 }}>{sur.toLocaleUpperCase()}</Ink>
          <Ink size={24} weight="black" color="#FFFFFF" tight>{titre}</Ink>
          {sous ? <Ink size={13.5} weight="bold" color="rgba(255,255,255,0.92)">{sous}</Ink> : null}
          {enBas ? <View style={{ marginTop: 6, alignSelf: 'flex-start' }}>{enBas}</View> : null}
        </View>
        <GrandSticker nom={sticker} taille={84} />
      </LinearGradient>
    </Pressable>
  );
}

/** Une ligne cliquable : sticker, titre, sous-titre, chevron */
function Ligne({ icone, titre, sous, onPress }: { icone: LucideIcon; titre: string; sous: string; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const Icone = icone;
  return (
    <Pressable onPress={() => { tapLeger(); onPress(); }} accessibilityRole="button" accessibilityLabel={titre} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : c.surface })}>
      <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fillSubtle }}>
        <Icone size={20} color={c.ink} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1 }}>
        <Ink size={15} weight="black">{titre}</Ink>
        <Ink size={12.5} weight="medium" color={c.textSecondary}>{sous}</Ink>
      </View>
      <ChevronRight size={20} color={c.textSecondary} strokeWidth={2.2} />
    </Pressable>
  );
}

/**
 * Tes amis en ronds, comme des stories : toi d'abord, puis chacun avec son nombre de séances.
 * 8 décembre 2026 (Houari : « une story comme dans Insta », comme INRO) : le rond porte maintenant les stories.
 * Anneau de couleur : une story pas encore vue ; anneau gris : tout est vu ; sans story, un simple contour.
 * Toi : toucher ta photo montre ta story (ou en crée une), l'appui long en ajoute une. 14 décembre 2026 : plus de
 * petit « + » sur ta photo, le bouton « Publier » de l'en-tête propose Story ou Publication.
 * Les personnes suivies qui ne sont pas dans la course ont leur rond quand elles ont une story.
 */
function RondsAmis({ ronds, nbMiennes, onToi, onAjouterStory, onRond, onAjouter }: { ronds: Rond[]; nbMiennes: number; onToi: () => void; onAjouterStory: () => void; onRond: (r: Rond) => void; onAjouter: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 2, paddingVertical: 4 }} style={{ marginHorizontal: -2 }}>
      {ronds.map((e) => {
        const couleur = e.moi ? nbMiennes > 0 : e.story === 'non_vue';
        const label = e.moi
          ? nbMiennes > 0 ? traduire('Voir ma story') : traduire('Ajouter une story')
          : e.story === 'non_vue'
            ? traduire('{0}, nouvelle story', e.pseudo)
            : e.story === 'vue'
              ? traduire('{0}, story déjà vue', e.pseudo)
              : e.seances === null ? e.pseudo : traduirePluriel(e.seances, e.seances > 1, '{0}, {1} séance cette semaine', '{0}, {1} séances cette semaine', e.pseudo, e.seances);
        return (
          <View key={e.id} style={{ width: 72, alignItems: 'center', gap: 5 }}>
            <Pressable
              onPress={() => { tapLeger(); if (e.moi) { utiliserBadge('story_plus'); onToi(); } else onRond(e); }}
              onLongPress={e.moi ? () => { tapLeger(); utiliserBadge('story_plus'); onAjouterStory(); } : undefined}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityHint={e.moi && nbMiennes > 0 ? traduire('Appui long pour ajouter une story') : undefined}
            >
              {couleur ? (
                <LinearGradient colors={ANNEAU_STORY} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 3, borderRadius: 40 }}>
                  <View style={{ padding: 2, borderRadius: 36, backgroundColor: c.background }}>
                    <Avatar cle={e.avatar} taille={58} />
                  </View>
                </LinearGradient>
              ) : (
                <View style={{ padding: 3, borderRadius: 40, borderWidth: 2, borderColor: e.story === 'vue' ? c.textMuted : c.divider }}>
                  <Avatar cle={e.avatar} taille={58} />
                </View>
              )}
            </Pressable>
            {!e.moi && e.seances ? (
              <View pointerEvents="none" style={{ position: 'absolute', right: -4, top: 44, minWidth: 24, height: 24, paddingHorizontal: 5, borderRadius: 12, backgroundColor: '#1D2033', borderWidth: 2, borderColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
                <Ink size={11} weight="black" color="#FFFFFF">{String(e.seances)}</Ink>
              </View>
            ) : null}
            {e.moi ? <BadgeNouveauLie endroit="story_plus" petit style={{ position: 'absolute', right: -8, top: 22 }} /> : null}
            <Ink size={12} weight="bold" numberOfLines={1} style={{ maxWidth: 72 }}>
              {e.moi ? (nbMiennes > 1 ? traduire('{0} stories', nbMiennes) : nbMiennes === 1 ? traduire('Ta story') : traduire('Toi')) : e.pseudo}
            </Ink>
          </View>
        );
      })}
      {/* 8 décembre 2026 (comme INRO) : ajouter un ami en un toucher, au bout des ronds */}
      <Pressable onPress={() => { tapLeger(); onAjouter(); }} accessibilityRole="button" accessibilityLabel={traduire('Ajouter des amis')} style={{ width: 72, alignItems: 'center', gap: 5 }}>
        <View style={{ width: 68, height: 68, borderRadius: 34, borderWidth: 2, borderStyle: 'dashed', borderColor: c.accent, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
          <UserPlus size={26} color={c.accentText} strokeWidth={2.4} />
        </View>
        <Ink size={12} weight="bold" numberOfLines={1} style={{ maxWidth: 72 }}>{traduire('Ajouter')}</Ink>
      </Pressable>
    </ScrollView>
  );
}

export default function AmisScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const { etat, recharger } = useDefi();
  // 7 décembre 2026, soir : la bannière suit la période choisie sur la carte (aujourd'hui ou cette semaine)
  const { periode } = usePeriodeCourse();
  const { nonLus, demandes } = useBadgeMessenger();
  const [onglet, setOnglet] = useState<Onglet>('fil');
  const [pubs, setPubs] = useState<Publication[] | null>(null);
  // 7 décembre 2026 (Houari : « pareil qu'INRO ») : Découvrir, Abonnements, Amis
  const [source, setSource] = useState<SourceFil>('decouvrir');
  // 8 décembre 2026 (passe premium, respect du temps) : les publications plus anciennes restent repliées
  const [deplie, setDeplie] = useState(false);
  // 8 décembre 2026 : le serveur n'a plus rien après cette page. Gardé à part : masquer ou bloquer retire des cartes,
  // et une page amputée ne doit pas faire croire que tu es à jour
  const [finFil, setFinFil] = useState(false);
  // 8 décembre 2026 (passe premium) : réactions sportives relues à chaque lecture du fil (null : simple j'aime)
  const [versionFil, setVersionFil] = useState(0);
  const reactions = useReactions(pubs, versionFil);
  // 6 décembre 2026 : sans réseau, on le dit, au lieu d'afficher un fil vide
  const [horsLigne, setHorsLigne] = useState(false);
  // 8 décembre 2026 (comme INRO) : la photo d'un ami en grand, et qui a aimé une publication
  const [profilVu, setProfilVu] = useState<ProfilVu | null>(null);
  const [quiAime, setQuiAime] = useState<{ id: string; total: number } | null>(null);
  const defilement = useDefilementBarre();
  const pret = etat.etape === 'pret' || etat.etape === 'sans_ami';
  const entrees = etat.etape === 'pret' ? etat.entrees : [];
  const amis = entrees.filter((e) => !e.moi);
  const moiEntree = entrees.find((e) => e.moi) ?? null;
  const voirProfil = (e: EntreeClassement) => setProfilVu({ id: e.id, pseudo: e.pseudo, avatar: e.avatar, moi: e.moi, seances: e.seances });
  // 8 décembre 2026 (passe premium) : des fonctions stables pour les cartes du fil (elles ne se redessinent plus
  // à chaque changement de l'écran) ; la liste des amis est lue au moment du toucher
  const entreesRef = useRef(entrees);
  entreesRef.current = entrees;
  const voirAuteur = useCallback((p: Publication) => {
    const e = entreesRef.current.find((x) => x.id === p.author);
    setProfilVu({ id: p.author, pseudo: p.pseudo, avatar: p.avatar_key, moi: p.is_mine, seances: e ? e.seances : null, suivi: !!p.followed_by_me });
  }, []);
  // 7 décembre 2026 : demandes d'amis à valider et notifications (j'aime, commentaires, abonnés)
  const { nonLues: notifsNonLues, demandesRecues: nbDemandes } = useNotifsAmis(pret);
  const [demandesAmis, setDemandesAmis] = useState<DemandeAmi[]>([]);
  const [reponse, setReponse] = useState<string | null>(null);
  useEffect(() => {
    if (!pret) return;
    lireDemandes().then((d) => setDemandesAmis(d.filter((x) => x.sens === 'recue'))).catch(() => undefined);
  }, [pret, nbDemandes]);
  // 8 décembre 2026 (passe premium) : la demande quitte la liste tout de suite ; si le serveur refuse, elle revient
  // à sa place avec un message clair
  const repondre = async (d: DemandeAmi, accepter: boolean) => {
    if (reponse === d.id) return;
    setReponse(d.id);
    const place = Math.max(0, demandesAmis.findIndex((x) => x.id === d.id));
    if (accepter) void notificationAsync(NotificationFeedbackType.Success);
    const r = await geste({
      appliquer: () => setDemandesAmis((l) => l.filter((x) => x.id !== d.id)),
      serveur: () => repondreAmi(d.id, accepter),
      annuler: () => setDemandesAmis((l) => (l.some((x) => x.id === d.id) ? l : [...l.slice(0, place), d, ...l.slice(place)])),
    });
    setReponse(null);
    if (!r.ok) {
      logger.warn('[amis] réponse à une demande', r.erreur);
      montrerToast(accepter ? traduire('{0} n’a pas pu être accepté. {1}', d.pseudo, messageErreur(codeErreur(r.erreur))) : traduire('La demande n’a pas pu être refusée. {0}', messageErreur(codeErreur(r.erreur))), 'erreur');
    } else if (accepter) {
      montrerToast(traduire('{0} est ton ami', d.pseudo), 'ok');
    }
  };

  // 8 décembre 2026 : après « Se déconnecter », le fil, les demandes et les fenêtres ouvertes du compte sont oubliés
  useEffect(() => {
    if (etat.etape !== 'pas_pret') return;
    setPubs(null);
    setDemandesAmis([]);
    setProfilVu(null);
    setQuiAime(null);
  }, [etat.etape]);

  const chargerFil = useCallback(async () => {
    try {
      const r = await lireFilSource(source, null);
      // 8 décembre 2026 (passe premium) : les cartes inchangées gardent leur objet, rien ne clignote
      setPubs((avant) => fusionnerFil(avant, r.slice(0, 20)));
      setFinFil(r.length < 20);
      setVersionFil((v) => v + 1);
      setHorsLigne(false);
    } catch (e) {
      logger.warn('[amis] fil', e);
      setHorsLigne(codeErreur(e) !== 'non_connecte');
      setPubs((p) => p ?? []);
    }
  }, [source]);

  useEffect(() => {
    if (!pret) return;
    void chargerFil();
    const sub = DeviceEventEmitter.addListener(FIL_CHANGED_EVENT, (ev?: unknown) => {
      // un j'aime : on corrige seulement sa carte, sans tout relire
      if (estEvenementJaime(ev)) setPubs((l) => (l ? appliquerJaime(l, ev.id, ev.aime) : l));
      // une story publiée ou supprimée : seules les stories se relisent (useStories)
      else if (!estEvenementStories(ev)) void chargerFil();
    });
    return () => sub.remove();
  }, [pret, chargerFil]);

  // 8 décembre 2026 : les stories (comme INRO), lues au montage et quand une story change
  const stories = useStories(pret);
  const [lecture, setLecture] = useState<{ groupes: GroupeStories[]; depart: { groupe: number; index: number } } | null>(null);
  const [optionsStory, setOptionsStory] = useState<CibleOptions | null>(null);
  const ronds = useMemo(() => ordonnerRonds(entrees, stories.groupes), [entrees, stories.groupes]);
  const mesStories = stories.groupes.find((g) => g.mien) ?? null;

  const { refreshControl, enCours: actualisation } = useTirerPourActualiser({ relire: async () => { await recharger(); if (pret) await Promise.all([chargerFil(), stories.recharger()]); } });

  // 7 décembre 2026 : un seul écran simple pour ajouter (recherche, suggestions, lien, QR) ; sans pseudo, on le choisit d'abord
  const ajouterAmi = () => router.push(pret ? ('/ajouter-ami' as never) : '/classements');
  // 14 décembre 2026 : « Publier » demande d'abord Story ou Publication
  const [choixPublier, setChoixPublier] = useState(false);
  const publier = () => setChoixPublier(true);
  const aller = (choix: ChoixPublier) => {
    const { route, repli } = routeDuChoix(choix, stories.disponible);
    // Sans les stories sur le serveur, la publication normale
    if (repli) montrerToast(traduire('Les stories arrivent bientôt. En attendant, publie dans le fil.'));
    router.push(route as never);
  };
  const choisirPublier = (choix: ChoixPublier) => {
    setChoixPublier(false);
    // la feuille se ferme d'abord, puis l'écran s'ouvre (jamais deux fenêtres l'une sur l'autre)
    setTimeout(() => aller(choix), 250);
  };
  const nouvelleStory = () => aller('story');
  // la lecture part des groupes du moment, figés : une story vue ne change pas l'ordre pendant qu'on lit
  const ouvrirStories = (auteur: string) => {
    const groupes = stories.groupes;
    const g = indiceGroupe(groupes, auteur);
    if (g < 0) return false;
    setLecture({ groupes, depart: { groupe: g, index: premiereNonVue(groupes[g]) } });
    return true;
  };
  const toucherToi = () => {
    if (!mesStories || !ouvrirStories(mesStories.auteur)) nouvelleStory();
  };
  const toucherRond = (r: Rond) => {
    if (r.story !== 'aucune' && ouvrirStories(r.id)) return;
    const e = r.entree !== null ? entrees[r.entree] : null;
    if (e) voirProfil(e);
    else setProfilVu({ id: r.id, pseudo: r.pseudo, avatar: r.avatar, moi: r.moi, seances: null });
  };
  const optionsDeStory = (s: Story) => {
    setLecture(null);
    setOptionsStory({ genre: 'story', id: s.id, auteurId: s.author, pseudo: s.pseudo });
  };

  // pas encore de compte : la page de découverte (sauf Messages, qui a sa propre connexion)
  const decouverte =
    etat.etape === 'chargement' ? (onglet === 'fil' ? <SqueletteFil /> : null) : etat.etape === 'hors_ligne' ? <CarteHorsLigne onReessayer={recharger} /> : !pret ? <PremiereFois onCommencer={ajouterAmi} /> : null;

  const sansAmi = (
    <Carte>
      <TeteCarte sticker="groupe" teinte="creme" titre={traduire('Ajoute ton premier ami')} texte={traduire('Cherche son pseudo ou envoie lui ton lien. Dès qu’il accepte, la course de la semaine commence.')} />
      <BoutonPrincipal label={traduire('Ajouter un ami')} onPress={ajouterAmi} />
    </Carte>
  );

  // les demandes reçues, en haut du fil et de Mes amis : Accepter ou Refuser d'un toucher
  const blocDemandes = demandesAmis.length ? (
    <ListeProfils>
      {demandesAmis.map((d, i) => (
        <LigneProfil
          key={d.id}
          premier={i === 0}
          avatar={d.avatar}
          pseudo={d.pseudo}
          sous={traduire('Veut t’ajouter en ami')}
          droite={
            <>
              <PetitBouton label="" icone={X} genre="neutre" occupe={reponse === d.id} onPress={() => void repondre(d, false)} accessibilityLabel={traduire('Refuser la demande de {0}', d.pseudo)} />
              <PetitBouton label={traduire('Accepter')} icone={Check} occupe={reponse === d.id} onPress={() => void repondre(d, true)} accessibilityLabel={traduire('Accepter la demande de {0}', d.pseudo)} />
            </>
          }
        />
      ))}
    </ListeProfils>
  ) : null;

  // 8 décembre 2026 (comme INRO) : dans le fil, les demandes reçues en un bandeau qui ouvre Mes amis
  const bandeauDemandes = demandesAmis.length ? (
    <Pressable onPress={() => { tapLeger(); setOnglet('amis'); }} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, borderRadius: 16, backgroundColor: c.accent, opacity: pressed ? 0.88 : 1 })}>
      <UserPlus size={20} color="#FFFFFF" strokeWidth={2.4} />
      <Ink size={15} weight="extraBold" color="#FFFFFF" style={{ flex: 1 }} numberOfLines={1}>
        {traduirePluriel(demandesAmis.length, demandesAmis.length > 1, 'Une demande d’ami à valider', '{0} demandes d’ami à valider', demandesAmis.length)}
      </Ink>
      <ChevronRight size={20} color="#FFFFFF" strokeWidth={2.4} />
    </Pressable>
  ) : null;

  // les gestes des cartes, stables (CartePublication est mémorisée)
  const ouvrirPub = useCallback((p: Publication) => router.push({ pathname: '/publication/[id]', params: { id: p.id } }), [router]);
  const quiAimePub = useCallback((p: Publication) => setQuiAime({ id: p.id, total: p.likes }), []);
  const retirerPub = useCallback((id: string, auteur?: string) => setPubs((l) => (l ?? []).filter((x) => x.id !== id && (!auteur || x.author !== auteur))), []);
  // 8 décembre 2026 (passe premium) : « Suivre » disparaît tout de suite ; si le serveur refuse, il revient
  const suivrePub = useCallback((p: Publication) => {
    void geste({
      appliquer: () => setPubs((l) => (l ? marquerSuivi(l, p.author, true) : l)),
      serveur: () => suivre(p.author),
      annuler: () => setPubs((l) => (l ? marquerSuivi(l, p.author, false) : l)),
    }).then((r) => {
      if (r.ok) return;
      logger.warn('[amis] suivre', r.erreur);
      montrerToast(traduire('Impossible de suivre {0}. {1}', p.pseudo, messageErreur(codeErreur(r.erreur))), 'erreur');
    });
  }, []);

  // « Tu es à jour » : les publications des derniers jours, puis la carte, puis les plus anciennes sur demande
  const elements = useMemo(() => (pubs ? elementsFil(pubs, { maintenant: new Date(), fin: finFil, deplie }) : []), [pubs, finFil, deplie]);

  // ---- FIL ----
  const partieFil = (
    <>
      {entrees.length ? <RondsAmis ronds={ronds} nbMiennes={mesStories?.stories.length ?? 0} onToi={toucherToi} onAjouterStory={nouvelleStory} onRond={toucherRond} onAjouter={ajouterAmi} /> : null}
      {/* 8 décembre 2026 (groupes, étape 5) : tes groupes sous les stories, un point quand il y a du nouveau */}
      <PastillesGroupes />
      {bandeauDemandes}
      {/* 7 décembre 2026 : la barre pour partager, puis d'où vient le fil, comme INRO */}
      <Pressable onPress={() => { tapLeger(); publier(); }} accessibilityRole="button" accessibilityLabel={traduire('Partager un moment')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : c.surface })}>
        <Avatar cle={moiEntree?.avatar ?? 'kabuto'} taille={40} />
        <Ink size={15} weight="bold" color={c.textSecondary} style={{ flex: 1 }} numberOfLines={1}>{traduire('Partage ta séance ou un moment')}</Ink>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
          <ImagePlus size={19} color={c.accentText} strokeWidth={2.4} />
        </View>
      </Pressable>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.divider }}>
        {([['decouvrir', traduire('Découvrir')], ['abonnements', traduire('Abonnements')], ['amis', traduire('Amis')]] as const).map(([id, label]) => (
          <Pressable key={id} onPress={() => { tapLeger(); utiliserBadge('fil'); if (id === source) return; setPubs(null); setDeplie(false); setSource(id); }} accessibilityRole="tab" accessibilityState={{ selected: source === id }} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: source === id ? c.accent : 'transparent' }}>
            <View><Ink size={15} weight="black" color={source === id ? c.ink : c.textSecondary}>{label}</Ink>{id === 'decouvrir' ? <BadgeNouveauLie endroit="fil" petit style={{ position: 'absolute', top: -13, right: -30 }} /> : null}</View>
          </Pressable>
        ))}
      </View>
      {pubs && pubs.length ? (
        elements.map((el) =>
          el.type === 'pub' ? (
            <CartePublication
              key={el.cle}
              p={el.p}
              onOuvrir={ouvrirPub}
              onProfil={voirAuteur}
              onQuiAime={quiAimePub}
              onRetiree={retirerPub}
              onSuivre={suivrePub}
              reactions={reactions?.[el.p.id]}
            />
          ) : el.type === 'a_jour' ? (
            <CarteAJour key={el.cle} recentes={el.recentes} />
          ) : (
            <BoutonAnciennes key={el.cle} deplie={el.deplie} onPress={() => setDeplie(true)} />
          ),
        )
      ) : pubs && horsLigne ? (
        <CarteHorsLigne onReessayer={chargerFil} />
      ) : pubs ? (
        <Carte>
          <TeteCarte sticker="partager" teinte="bleu" titre={traduire('Le fil est encore vide')} texte={traduire('Publie ta prochaine séance : tes amis la verront ici.')} />
          {/* 8 décembre 2026 (comme INRO) : des idées de première publication, en pastilles */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {([[traduire('Ma séance'), ROUTE_MA_SEANCE], [traduire('Une photo'), ROUTE_PUBLIER]] as const).map(([label, href]) => (
              <Pressable key={label} onPress={() => { tapLeger(); router.push(href as never); }} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 42, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: c.divider, justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.background })}>
                <Ink size={14} weight="extraBold">{label}</Ink>
              </Pressable>
            ))}
          </View>
        </Carte>
      ) : (
        // 8 décembre 2026 (passe premium) : la forme des publications pendant le chargement, pas un écran vide
        <SqueletteFil />
      )}
      {pubs && pubs.length > 0 && !finFil && (deplie || !elements.some((e) => e.type === 'a_jour')) ? (
        <Pressable onPress={() => router.push('/fil')} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Voir tout le fil')}</Ink>
        </Pressable>
      ) : null}
    </>
  );

  // ---- CLASSEMENT ----
  const partieClassement = (
    <>
      <Banniere
        couleurs={['#C99A3E', '#D9B45F', '#E8C979']}
        sur={periode === 'jour' ? traduire('Course du jour') : traduire('Course de la semaine')}
        titre={traduire('Entre amis')}
        sous={amis.length ? traduirePluriel(amis.length + 1, amis.length + 1 > 1, '{0} participant, qui fera le plus de séances ?', '{0} participants, qui fera le plus de séances ?', amis.length + 1) : traduire('Ajoute un ami pour lancer la course')}
        sticker="trophee"
        enBas={<CompteARebours />}
        onPress={() => router.push('/classements')}
      />
      {/* 8 décembre 2026 (comme la ligue d'INRO) : ton palier de la période, avant la course */}
      {moiEntree ? <CartePalier seances={moiEntree.seances} jour={periode === 'jour'} /> : null}
      {entrees.length >= 2 ? <CarteDefi entrees={entrees} onOuvrir={() => router.push('/classements')} /> : sansAmi}
      <Ligne icone={ListOrdered} titre={traduire('Classement complet')} sous={traduire('Séances, minutes, jours, poids')} onPress={() => router.push('/classements')} />
      <Ligne icone={Globe} titre={traduire('Classement public')} sous={traduire('Tout YOROI, si tu le veux')} onPress={() => router.push('/classements')} />
      <CommentCaMarche />
    </>
  );

  // ---- MESSAGES ----
  // 8 décembre 2026 (Houari : « les deux apps pareilles ») : la liste des conversations, comme la partie Messages d'INRO
  const partieMessages = <ApercuMessages />;

  // ---- GROUPES ----
  // 8 décembre 2026 (plan des groupes, étape 3) : créer, rejoindre, tes groupes. Sans compte Chat, l'écran qui l'explique.
  const partieGroupes = <PartieGroupes />;

  // ---- MES AMIS ----
  const partieAmis = (
    <>
      <Banniere
        couleurs={['#2F6FE0', '#1E5BC6', '#163F96']}
        sur={traduire('Ton équipe')}
        titre={amis.length ? traduirePluriel(amis.length, amis.length > 1, '{0} ami', '{0} amis', amis.length) : traduire('Pas encore d’ami')}
        sous={traduire('Cherche un pseudo, envoie ton lien ou ton QR code')}
        sticker="groupe"
      />
      {blocDemandes}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <BoutonPrincipal label={traduire('Ajouter')} onPress={ajouterAmi} icone={(col) => <UserPlus size={20} color={col} strokeWidth={2.4} />} />
        </View>
        <Pressable onPress={() => { tapLeger(); router.push('/scanner-ami' as never); }} accessibilityRole="button" accessibilityLabel={traduire('Scanner le QR code d’un ami')} style={({ pressed }) => ({ width: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.surface, borderWidth: 1, borderColor: c.divider })}>
          <ScanQrCode size={24} color={c.ink} strokeWidth={2.2} />
        </Pressable>
      </View>
      {amis.length ? (
        <View style={{ borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, overflow: 'hidden' }}>
          {amis.map((a, i) => (
            <Pressable key={a.id} onPress={() => { tapLeger(); voirProfil(a); }} accessibilityRole="button" accessibilityLabel={`${a.pseudo}, ${a.seances > 0 ? traduirePluriel(a.seances, a.seances > 1, '{0} séance cette semaine', '{0} séances cette semaine', a.seances) : traduire('Pas encore de séance cette semaine')}, ${traduire('rang {0}', a.rang)}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : 'transparent' })}>
              <Avatar cle={a.avatar} taille={44} />
              <View style={{ flex: 1 }}>
                <Ink size={15} weight="black" numberOfLines={1}>{a.pseudo}</Ink>
                <Ink size={12.5} weight="medium" color={c.textSecondary}>
                  {a.seances > 0 ? traduirePluriel(a.seances, a.seances > 1, '{0} séance cette semaine', '{0} séances cette semaine', a.seances) : traduire('Pas encore de séance cette semaine')}
                </Ink>
              </View>
              <Ink size={13} weight="black" color={c.textSecondary}>{`#${a.rang}`}</Ink>
            </Pressable>
          ))}
        </View>
      ) : null}
    </>
  );

  const contenu =
    onglet === 'messages' ? partieMessages
      : decouverte ? decouverte
        : onglet === 'fil' ? partieFil
          : onglet === 'classement' ? partieClassement
            : onglet === 'groupes' ? partieGroupes
              : partieAmis;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        onScroll={defilement}
        scrollEventThrottle={16}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: insets.bottom + INK_TAB_BAR_SPACE, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' }}
      >
        {/* l'en-tete : sticker, titre, sous-titre et le bouton qui va avec la partie ouverte */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <GrandSticker nom="groupe" taille={56} />
          <View style={{ flex: 1 }}>
            <Ink size={30} weight="black" tight accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{traduire('Amis')}</Ink>
            <Ink size={14} weight="bold" color={c.textSecondary} numberOfLines={1}>{traduire('Tes amis, ta course, tes messages')}</Ink>
          </View>
          {/* 8 décembre 2026 (comme INRO) : le « + » sur le fil, la cloche, puis ta photo qui ouvre ton profil */}
          {pret && onglet === 'fil' ? (
            <Pressable onPress={() => { tapLeger(); publier(); }} accessibilityRole="button" accessibilityLabel={traduire('Publier')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
              <Plus size={26} color="#FFFFFF" strokeWidth={2.6} />
            </Pressable>
          ) : null}
          {/* 8 décembre 2026 (plan des groupes, étape 1) : la bulle ouvre Yoroi Chat d'un appui, avec les messages non lus */}
          <BoutonRond icone={MessageCircle} label={nonLus ? traduirePluriel(nonLus, nonLus > 1, 'Yoroi Chat, {0} message non lu', 'Yoroi Chat, {0} messages non lus', nonLus) : traduire('Ouvrir Yoroi Chat')} onPress={() => router.push('/messenger' as never)} pastille={nonLus} nouveau="bulle_chat" />
          {pret ? <BoutonRond icone={Bell} label={notifsNonLues ? traduirePluriel(notifsNonLues, notifsNonLues > 1, '{0} notification', '{0} notifications', notifsNonLues) : traduire('Notifications')} onPress={() => router.push('/notifications-amis' as never)} pastille={notifsNonLues} /> : null}
          {pret ? (
            <Pressable onPress={() => { tapLeger(); router.push('/profil-social' as never); }} accessibilityRole="button" accessibilityLabel={traduire('Mon profil et réglages')} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Avatar cle={moiEntree?.avatar ?? 'kabuto'} taille={44} />
              <View style={{ position: 'absolute', right: -1, bottom: -1, width: 20, height: 20, borderRadius: 10, backgroundColor: c.accent, borderWidth: 2, borderColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
                <Settings size={11} color="#FFFFFF" strokeWidth={2.6} />
              </View>
            </Pressable>
          ) : null}
        </View>

        <Segments onglet={onglet} onChange={setOnglet} pointMessages={nonLus + demandes > 0} pointAmis={demandesAmis.length > 0} />

        <StickerActualise actif={!!actualisation} />
        {/* 8 décembre 2026 (passe premium) : chaque partie arrive en fondu court, sans saut */}
        <Apparition cle={onglet}>{contenu}</Apparition>
      </ScrollView>
      {lecture ? (
        <LecteurStories
          groupes={lecture.groupes}
          depart={lecture.depart}
          onFermer={() => setLecture(null)}
          onVue={stories.vue}
          onSupprimee={stories.retirer}
          onAjouter={nouvelleStory}
          onOptions={optionsDeStory}
        />
      ) : null}
      <FeuilleStoryOuPublication visible={choixPublier} onFermer={() => setChoixPublier(false)} onChoix={choisirPublier} />
      <FeuilleOptions
        cible={optionsStory}
        onFermer={() => setOptionsStory(null)}
        onRetire={(quoi, x) => {
          if (quoi !== 'bloque') return;
          stories.retirerAuteur(x.auteurId);
          setPubs((l) => (l ? l.filter((y) => y.author !== x.auteurId) : l));
        }}
      />
      <ApercuProfil profil={profilVu} onFermer={() => setProfilVu(null)} onRetire={(quoi, x) => { if (quoi === 'bloque') setPubs((l) => (l ? l.filter((y) => y.author !== x.auteurId) : l)); }} />
      <FeuilleQuiAime publication={quiAime?.id ?? null} total={quiAime?.total ?? 0} onFermer={() => setQuiAime(null)} onProfil={(a) => { const e = entrees.find((x) => x.id === a.id); setProfilVu({ id: a.id, pseudo: a.pseudo, avatar: a.avatar_key, moi: e?.moi, seances: e ? e.seances : null }); }} />
    </View>
  );
}
