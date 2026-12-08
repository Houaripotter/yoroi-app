/**
 * 8 décembre 2026 (Houari : reprendre INRO, FeuilleQuiAime) : toucher le nombre de j'aime d'une publication montre
 * qui a aimé. Seuls toi et tes amis sont nommés (règle du serveur) ; les autres sont seulement comptés.
 */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { lireQuiAime } from '@/lib/v2/social/profilSocial';
import type { Aimeur } from '@/lib/v2/social/profilSocial';
import { LigneProfil, ListeProfils } from './LigneProfil';

export function FeuilleQuiAime({ publication, total, onFermer, onProfil }: { publication: string | null; total: number; onFermer: () => void; onProfil?: (a: Aimeur) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [liste, setListe] = useState<{ visibles: Aimeur[]; autres: number } | null>(null);

  useEffect(() => {
    if (!publication) return;
    let vivant = true;
    setListe(null);
    void lireQuiAime(publication, total).then((r) => vivant && setListe(r));
    return () => {
      vivant = false;
    };
  }, [publication, total]);

  return (
    <Sheet visible={!!publication} onClose={onFermer} title={traduire('J’aime')}>
      {liste === null ? (
        <View style={{ paddingVertical: 30, alignItems: 'center' }}>
          <ActivityIndicator color={c.textSecondary} />
        </View>
      ) : (
        <View style={{ gap: 12, paddingBottom: 6 }}>
          {liste.visibles.length ? (
            <ListeProfils>
              {liste.visibles.map((a, i) => (
                <LigneProfil key={a.id} premier={i === 0} avatar={a.avatar_key} pseudo={a.pseudo} onPress={onProfil ? () => { onFermer(); onProfil(a); } : undefined} />
              ))}
            </ListeProfils>
          ) : null}
          {liste.autres > 0 ? (
            <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>
              {liste.visibles.length
                ? traduirePluriel(liste.autres, liste.autres > 1, 'Et {0} autre personne', 'Et {0} autres personnes', liste.autres)
                : traduirePluriel(liste.autres, liste.autres > 1, '{0} personne a aimé', '{0} personnes ont aimé', liste.autres)}
            </Ink>
          ) : null}
          {!liste.visibles.length && !liste.autres ? (
            <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Personne pour l’instant')}</Ink>
          ) : null}
        </View>
      )}
    </Sheet>
  );
}
