/**
 * components/yoroi/v2/amis/ApercuMessages.tsx : la partie Messages de l'onglet Amis.
 * 8 décembre 2026 (Houari : « les deux apps doivent être pareilles ») : la même liste que la partie Messages
 * d'INRO (components/social/ApercuMessages.tsx), au style YOROI, à la place de la grosse carte Yoroi Chat.
 *
 * Tes dernières conversations, comme les messages d'Instagram : photo, nom, nouveaux messages.
 * Un appui ouvre la conversation en plein écran dans Yoroi Chat. Le contenu des messages n'est jamais
 * affiché ici (ils sont chiffrés et restent dans la conversation).
 * Sans compte Chat : une carte d'invitation, et le bouton mène à l'écran d'entrée de Yoroi Chat, comme avant.
 */
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, MessageCircle, UserPlus, Users } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Carte, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { Avatar } from '@/components/messenger/ui';
import { useMessengerSiDispo } from '@/lib/messenger/MessengerContext';
import type { ConvListe } from '@/lib/messenger/types';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';

/** L'heure du dernier message aujourd'hui, sinon le jour et le mois */
function quand(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const deux = (n: number) => String(n).padStart(2, '0');
  if (d.toDateString() === new Date().toDateString()) return `${deux(d.getHours())}:${deux(d.getMinutes())}`;
  return `${deux(d.getDate())}/${deux(d.getMonth() + 1)}`;
}

function Ligne({ conv, premiere, onOuvrir }: { conv: ConvListe; premiere: boolean; onOuvrir: (id: string) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const nom = conv.type === 'direct' ? conv.autre?.pseudo ?? '·' : conv.titre ?? traduire('Groupe');
  const sous = conv.nonLus > 0
    ? traduirePluriel(conv.nonLus, conv.nonLus > 1, 'Nouveau message', '{0} nouveaux messages', conv.nonLus)
    : conv.dernier ? traduire('Dernier message à {0}', quand(conv.dernier.cree_le)) : traduire('Pas encore de message');
  return (
    <Pressable
      onPress={() => { tapLeger(); onOuvrir(conv.id); }}
      accessibilityRole="button"
      accessibilityLabel={`${nom}. ${sous}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 72, borderTopWidth: premiere ? 0 : 1, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : 'transparent' })}
    >
      {conv.type === 'direct' ? (
        <Avatar image={conv.autre?.image_perso} taille={52} statutId={conv.autre?.statut} />
      ) : (
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
          <Users size={24} color={c.accentText} strokeWidth={2.2} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Ink size={16} weight={conv.nonLus > 0 ? 'black' : 'extraBold'} numberOfLines={1}>{nom}</Ink>
        <Ink size={13.5} weight={conv.nonLus > 0 ? 'extraBold' : 'medium'} color={conv.nonLus > 0 ? c.accentText : c.textSecondary} numberOfLines={1}>{sous}</Ink>
      </View>
      {conv.nonLus > 0 ? (
        <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={12.5} weight="black" color="#FFFFFF">{conv.nonLus > 9 ? '9+' : String(conv.nonLus)}</Ink>
        </View>
      ) : (
        <Ink size={12.5} weight="bold" color={c.textSecondary}>{quand(conv.dernier?.cree_le)}</Ink>
      )}
    </Pressable>
  );
}

export function ApercuMessages() {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const m = useMessengerSiDispo();
  const convs = m?.convs;
  const liste = useMemo(() => [...(convs ?? [])]
    .filter((x) => !x.moi?.archivee)
    .sort((a, b) => (b.dernier?.cree_le ?? '').localeCompare(a.dernier?.cree_le ?? ''))
    .slice(0, 12), [convs]);

  const ouvrirChat = () => router.push('/messenger' as never);
  const ouvrirConv = (id: string) => router.push(`/messenger/conversation/${id}` as never);
  const bouton = (
    <BoutonPrincipal label={traduire('Ouvrir Yoroi Chat')} onPress={ouvrirChat} icone={(col) => <MessageCircle size={20} color={col} strokeWidth={2.4} />} />
  );

  // pas encore de compte Chat (ou messagerie absente) : l'invitation, le bouton mène à l'écran d'entrée
  if (!m || !m.configuree || !m.connecte || !m.moi) {
    return (
      <Carte>
        <TeteCarte sticker="enveloppe" teinte="bleu" titre={traduire('Parle à tes amis')} texte={traduire('Seul ou en groupe, avec des messages chiffrés. Ouvre Yoroi Chat pour commencer.')} />
        {bouton}
      </Carte>
    );
  }

  const moiId = m.moi.id;
  const demandes = m.demandes.filter((d) => d.pour === moiId && d.etat === 'en_attente').length;

  return (
    <View style={{ gap: 12 }}>
      {demandes > 0 ? (
        <Pressable
          onPress={() => { tapLeger(); ouvrirChat(); }}
          accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 14, borderRadius: 16, backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 })}
        >
          <UserPlus size={20} color="#FFFFFF" strokeWidth={2.4} />
          <Ink size={15} weight="extraBold" color="#FFFFFF" style={{ flex: 1 }}>
            {traduirePluriel(demandes, demandes > 1, 'Une demande d’ajout à valider', '{0} demandes d’ajout à valider', demandes)}
          </Ink>
          <ChevronRight size={18} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
      ) : null}
      <View style={{ borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, overflow: 'hidden' }}>
        {liste.length === 0 ? (
          <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', padding: 18, lineHeight: 20 }}>
            {traduire('Pas encore de conversation. Ajoute un ami pour lui écrire.')}
          </Ink>
        ) : liste.map((x, i) => <Ligne key={x.id} conv={x} premiere={i === 0} onOuvrir={ouvrirConv} />)}
      </View>
      {bouton}
    </View>
  );
}
