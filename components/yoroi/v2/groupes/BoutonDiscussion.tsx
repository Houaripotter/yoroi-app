/**
 * Groupes, étape 4 (8 décembre 2026) : le bouton « Discussion » de la page d'un groupe.
 * Il ouvre la conversation du groupe dans le Chat (/messenger/conversation/[id]) et porte le nombre de messages non lus.
 * Le nombre est lu au montage, quand un groupe change, puis toutes les 30 secondes tant que la page est ouverte
 * (jamais au focus). Ouvrir la discussion le remet à zéro : on y lit les messages.
 * Sans conversation (serveur sans l'étape 4), le bouton ne s'affiche pas.
 */
import React, { useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { GROUPES_CHANGED_EVENT, nonLusDiscussion } from '@/lib/v2/social/groupes';
import { texteBadge } from '@/lib/v2/social/groupesLogique';


export function BoutonDiscussion({ conversation }: { conversation?: string | null }) {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [nonLus, setNonLus] = useState(0);

  useEffect(() => {
    if (!conversation) return;
    let vivant = true;
    const lire = () => void nonLusDiscussion(conversation).then((n) => vivant && setNonLus(n));
    lire();
    const sub = DeviceEventEmitter.addListener(GROUPES_CHANGED_EVENT, lire);
    const t = setInterval(lire, 30000);
    return () => {
      vivant = false;
      sub.remove();
      clearInterval(t);
    };
  }, [conversation]);

  if (!conversation) return null;
  const badge = texteBadge(nonLus);
  return (
    <Pressable
      onPress={() => {
        tapLeger();
        setNonLus(0);
        router.push({ pathname: '/messenger/conversation/[id]', params: { id: conversation } } as never);
      }}
      accessibilityRole="button"
      accessibilityLabel={badge ? traduirePluriel(nonLus, nonLus > 1, 'Discussion, {0} message non lu', 'Discussion, {0} messages non lus', badge) : traduire('Discussion')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 52, borderRadius: 18, backgroundColor: c.accent, opacity: pressed ? 0.88 : 1, paddingHorizontal: 16 })}
    >
      <MessageCircle size={20} color="#FFFFFF" strokeWidth={2.4} />
      <Ink size={15.5} weight="black" color="#FFFFFF">{traduire('Discussion')}</Ink>
      {badge ? (
        <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={12.5} weight="black" color={c.accentText}>{badge}</Ink>
        </View>
      ) : null}
    </Pressable>
  );
}
