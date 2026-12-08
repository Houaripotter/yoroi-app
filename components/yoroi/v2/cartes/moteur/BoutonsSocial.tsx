/**
 * 8 décembre 2026 (Houari : « je ne peux pas la partager dans le fil d'actualité ») : deux actions YOROI au-dessus des
 * boutons Instagram, Enregistrer et Partager de « Ta carte » :
 *  - « Publier dans le fil » : la carte, en Publication 4:5, part dans l'écran Publier avec le résumé de la séance ;
 *  - « Mettre en story YOROI » : la carte, au format Story, part dans l'écran de story YOROI, en photo.
 * Le format change le temps de la capture, puis revient comme tu l'avais choisi. Sans compte Amis, un petit texte
 * mène à l'onglet Amis. La carte capturée passe à l'écran suivant par un paramètre de route (image).
 * 8 décembre 2026, soir (Houari : « Crée ton compte Amis » alors qu'il a un compte) : les deux actions sont toujours
 * là, côte à côte comme sur Instagram, « Publier » et « Story » (plus le mot fil). Le petit texte disparaît : il
 * s'affichait aussi quand le profil n'avait pas pu être lu (réseau lent, session qui se renouvelle), et l'état ne se
 * relisait jamais. Publier et Story disent eux-mêmes ce qui manque, avec Réessayer quand le réseau manque.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/espace/ui';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { capturerHD } from '@/lib/v2/cartes/export';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import type { FormatId } from '@/lib/v2/cartes/types';
import type { useCarte } from '../useCarte';

type Cible = 'fil' | 'story';
const FORMAT_DE: Record<Cible, FormatId> = { fil: 'post', story: 'story' };

type Props = {
  k: ReturnType<typeof useCarte>;
  /** « garde » du studio (phrase de prudence Avant apres) puis « sansExemple » (jamais l'exemple dans une capture) */
  lancerCapture: (f: () => unknown) => void;
  /** la carte est celle d'une séance : le résumé de la séance est joint à la publication */
  seance: boolean;
};

export function BoutonsSocial({ k, lancerCapture, seance }: Props) {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const tFil = useTeinte('creme');
  const tStory = useTeinte('lilas');
  const [occupe, setOccupe] = useState<Cible | null>(null);
  const [attente, setAttente] = useState<Cible | null>(null);
  const formatAvant = useRef<FormatId | null>(null);
  const formatActuel = k.options.format;

  const envoyer = (cible: Cible) => {
    lancerCapture(async () => {
      let uri: string | null = null;
      try {
        uri = await capturerHD(k.ref, FORMAT_DE[cible]);
        if (!uri) {
          montrerToast(traduire('La carte n’est pas encore prête, réessaie dans une seconde.'), 'erreur');
          return;
        }
        if (cible === 'fil') router.push({ pathname: '/publier', params: { image: uri, ...(seance ? { joindre: '1' } : {}) } } as never);
        else router.push({ pathname: '/story', params: { image: uri } } as never);
      } catch (e) {
        logger.error('[cartes] carte vers le fil', e);
        montrerToast(traduire('Impossible de partager la carte.'), 'erreur');
      } finally {
        // le format revient comme tu l'avais choisi
        if (formatAvant.current && formatAvant.current !== FORMAT_DE[cible]) k.setStyle({ format: formatAvant.current });
        formatAvant.current = null;
        setOccupe(null);
      }
    });
  };

  // le format demandé est dessiné : on laisse un instant à la carte pour se redessiner, puis on la capture
  useEffect(() => {
    if (!attente || formatActuel !== FORMAT_DE[attente]) return;
    const cible = attente;
    const t = setTimeout(() => {
      setAttente(null);
      envoyer(cible);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attente, formatActuel]);

  const demarrer = (cible: Cible) => {
    if (occupe || k.busy) return;
    setOccupe(cible);
    if (formatActuel === FORMAT_DE[cible]) {
      envoyer(cible);
      return;
    }
    formatAvant.current = formatActuel;
    k.setStyle({ format: FORMAT_DE[cible] });
    setAttente(cible);
  };

  const bouton = (cible: Cible, t: { fond: string; texte: string }, libelle: string, icone: 'upload' | 'image', id: string) => (
    <Pressable
      testID={id}
      onPress={() => demarrer(cible)}
      disabled={!!occupe || !!k.busy}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({ flex: 1, minHeight: 54, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: t.fond, opacity: pressed || occupe || k.busy ? 0.7 : 1 })}
    >
      <Icon name={icone} size={22} color={t.texte} />
      <Ink size={14} weight="extraBold" color={t.texte} numberOfLines={2} style={{ flexShrink: 1, textAlign: 'center' }}>{occupe === cible ? traduire('Un instant') : libelle}</Ink>
    </Pressable>
  );

  return (
    <View testID="carte-social" style={{ flexDirection: 'row', gap: 10 }}>
      {bouton('fil', tFil, traduire('Publier'), 'upload', 'carte-publier-fil')}
      {bouton('story', tStory, traduire('Story'), 'image', 'carte-story-yoroi')}
    </View>
  );
}
