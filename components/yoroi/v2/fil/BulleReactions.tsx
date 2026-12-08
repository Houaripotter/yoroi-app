/**
 * 8 décembre 2026 (passe premium) : la bulle des réactions, ouverte par un appui long sur le j'aime.
 * J'aime, Respect, Record, Courage, avec les stickers de l'app. Cibles de 52 px, libellé sous chaque sticker.
 * S'ouvre en petit rebond (en fondu seulement si « Réduire les animations »).
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Heart } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { traduire } from '@/lib/i18n/tr';
import { STICKER_REACTION, TYPES_REACTION } from '@/lib/v2/social/reactionsCalcul';
import type { TypeReaction } from '@/lib/v2/social/reactionsCalcul';

export function libelleReaction(t: TypeReaction | 'jaime'): string {
  switch (t) {
    case 'respect':
      return traduire('Respect');
    case 'record':
      return traduire('Record');
    case 'courage':
      return traduire('Courage');
    default:
      return traduire('J’aime');
  }
}

/** Le sticker d'une réaction, à la taille voulue (le cœur pour le simple j'aime) */
export function IconeReaction({ type, taille }: { type: TypeReaction | 'jaime'; taille: number }) {
  if (type === 'jaime') return <Heart size={taille} color="#E5484D" fill="#E5484D" strokeWidth={2.2} />;
  return (
    <StickerSinon nom={STICKER_REACTION[type]} taille={taille}>
      <Ink size={taille * 0.6} weight="black">{libelleReaction(type).slice(0, 1)}</Ink>
    </StickerSinon>
  );
}

export function BulleReactions({ actuelle, onChoisir, onFermer }: { actuelle: TypeReaction | 'jaime' | null; onChoisir: (t: TypeReaction | 'jaime') => void; onFermer: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const reduit = useMouvementReduit();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduit === false) Animated.spring(v, { toValue: 1, friction: 6, tension: 140, useNativeDriver: true }).start();
    else Animated.timing(v, { toValue: 1, duration: 120, useNativeDriver: true }).start();
  }, [reduit, v]);
  const choix: (TypeReaction | 'jaime')[] = ['jaime', ...TYPES_REACTION];
  return (
    <>
      {/* toucher ailleurs sur la carte ferme la bulle */}
      <Pressable onPress={onFermer} accessibilityRole="button" accessibilityLabel={traduire('Fermer les réactions')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9 }} />
      <Animated.View
        accessibilityViewIsModal
        style={{
          position: 'absolute',
          left: 8,
          bottom: 58,
          zIndex: 10,
          flexDirection: 'row',
          gap: 4,
          padding: 6,
          borderRadius: 999,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.divider,
          shadowColor: '#1B2A44',
          shadowOpacity: 0.16,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
          opacity: v,
          transform: [{ scale: reduit === false ? v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) : 1 }],
        }}
      >
        {choix.map((t) => {
          const on = actuelle === t;
          return (
            <Pressable
              key={t}
              onPress={() => onChoisir(t)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={libelleReaction(t)}
              style={({ pressed }) => ({ width: 60, minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: on ? c.fillSoft : pressed ? c.fillSubtle : 'transparent', transform: [{ scale: pressed ? 1.12 : 1 }] })}
            >
              <IconeReaction type={t} taille={30} />
              <Ink size={10.5} weight="extraBold" color={c.textSecondary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {libelleReaction(t)}
              </Ink>
            </Pressable>
          );
        })}
      </Animated.View>
    </>
  );
}
