/**
 * La carte « pas de réseau » commune aux écrans en ligne (6 décembre 2026, règle 7 de la vidéo « app premium » :
 * soigner les pires moments). Avant, Amis et le Fil affichaient « Le fil est vide » quand c'était le réseau qui
 * manquait. Ici : le sticker hors ligne, une phrase qui rassure (tes séances restent sur ton téléphone) et Réessayer.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { Carte, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { traduire } from '@/lib/i18n/tr';
import { JeuKabu } from '@/components/yoroi/v2/social/JeuKabu';

export function CarteHorsLigne({ texte, onReessayer }: { texte?: string; onReessayer?: () => Promise<void> | void }) {
  const [enCours, setEnCours] = useState(false);
  return (
    <Carte>
      <TeteCarte
        sticker="kabu_dort"
        teinte="bleu"
        titre={traduire('Pas de réseau pour l’instant')}
        texte={texte ?? traduire('Tes séances sont bien enregistrées sur ton téléphone. Le fil revient dès que le réseau revient.')}
      />
      {onReessayer ? (
        <View style={{ marginTop: 4 }}>
          <BoutonPrincipal
            label={traduire('Réessayer')}
            loading={enCours}
            onPress={async () => {
              setEnCours(true);
              try {
                await onReessayer();
              } finally {
                setEnCours(false);
              }
            }}
          />
        </View>
      ) : null}
      <View style={{ marginTop: 12 }}>
        <JeuKabu />
      </View>
    </Carte>
  );
}
