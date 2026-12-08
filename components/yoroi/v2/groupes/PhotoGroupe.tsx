/**
 * Groupes, étape 3 (8 décembre 2026) : la photo d'un groupe, ou son sticker quand il n'en a pas.
 * La photo vient de l'espace privé groupe_photos (adresse signée d'une heure).
 */
import React, { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { CarreSticker } from '@/components/yoroi/v2/seances/kitA';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { urlPhotoGroupe } from '@/lib/v2/social/groupes';

export function PhotoGroupe({ chemin, uriLocale, taille = 52 }: { chemin?: string | null; uriLocale?: string | null; taille?: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivant = true;
    if (!chemin) {
      setUrl(null);
      return;
    }
    void urlPhotoGroupe(chemin).then((u) => vivant && setUrl(u));
    return () => {
      vivant = false;
    };
  }, [chemin]);
  const source = uriLocale ?? url;
  if (source) {
    return <Image source={{ uri: source }} style={{ width: taille, height: taille, borderRadius: Math.round(taille * 0.3) }} accessibilityIgnoresInvertColors />;
  }
  return <CarreSticker nom={'groupe' as NomSticker} teinte="bleu" taille={taille} rayon={Math.round(taille * 0.3)} />;
}
