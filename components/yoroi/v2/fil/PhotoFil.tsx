/**
 * 8 décembre 2026 (passe « premium ») : la photo d'une publication.
 *  - la place est réservée avant le chargement (proportions mémorisées par photo : revenir sur le fil ne fait rien sauter) ;
 *  - un bloc gris qui respire tant que la photo n'est pas là, puis la photo apparaît en fondu (sans fondu si
 *    « Réduire les animations ») ;
 *  - le cache d'image suit le chemin de la photo et non le lien signé, qui change toutes les heures :
 *    une photo déjà vue s'affiche tout de suite, même hors ligne.
 * 8 décembre 2026, soir (Houari : la carte Record 9:16 coupée en bas, on perdait les chiffres et la barre YOROI) :
 * la photo est montrée en entier (contain), jamais recadrée. Le cadre prend ses vraies proportions, de 0,5 (une carte
 * en Story, 9:16, tient entière) à 1,6 ; au delà, des bandes sur les côtés plutôt qu'un bout de carte en moins.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useYoroiTheme } from '@/components/yoroi';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { lienPhoto } from '@/lib/v2/social/fil';
import { borneRatioEntier } from '@/lib/v2/social/filCache';
import { BlocGris } from './Squelettes';

/** Proportions déjà connues, par chemin de photo (gardées pendant toute la vie de l'app) */
const RATIOS = new Map<string, number>();

export function PhotoFil({ chemin, label, rayon = 18 }: { chemin: string; label: string; rayon?: number }) {
  const { theme } = useYoroiTheme();
  const reduit = useMouvementReduit();
  const [url, setUrl] = useState<string | null>(null);
  const [ratio, setRatio] = useState(RATIOS.get(chemin) ?? 4 / 5);
  const [chargee, setChargee] = useState(false);

  useEffect(() => {
    let vivant = true;
    void lienPhoto(chemin).then((u) => vivant && setUrl(u));
    return () => {
      vivant = false;
    };
  }, [chemin]);

  return (
    <View style={{ borderRadius: rayon, overflow: 'hidden', backgroundColor: theme.colors.fillSoft, aspectRatio: ratio }}>
      {!chargee ? <BlocGris rayon={0} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : null}
      {url ? (
        <Image
          source={{ uri: url, cacheKey: `post_${chemin}` }}
          style={{ flex: 1 }}
          contentFit="contain"
          cachePolicy="memory-disk"
          recyclingKey={chemin}
          accessibilityLabel={label}
          transition={reduit === false ? 220 : 0}
          onLoad={(e) => {
            const r = borneRatioEntier(e.source?.width ?? 0, e.source?.height ?? 0);
            if (r) {
              RATIOS.set(chemin, r);
              if (Math.abs(r - ratio) > 0.01) setRatio(r);
            }
            setChargee(true);
          }}
        />
      ) : null}
    </View>
  );
}
