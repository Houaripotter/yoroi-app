/**
 * Classements entre amis : la présentation, tant que l'interrupteur est éteint.
 * Elle dit clairement ce qui part du téléphone et ce qui n'en part jamais (tableau du plan du 5 décembre 2026),
 * vérifie l'âge minimum, puis propose « Activer ».
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { CarreSticker, Petites, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import type { TeinteA } from '@/components/yoroi/v2/seances/kitA';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { traduire } from '@/lib/i18n/tr';
import { AGE_MINIMUM, ageConnu, assezAge } from '@/lib/v2/social/age';
import { Carte, Champ, Message, TeteCarte } from './kit';

const PART: string[] = [
  traduire('Un pseudo'),
  traduire('Un avatar choisi dans ceux de l’app'),
  traduire('Par semaine et par sport : nombre de séances, minutes'),
  traduire('Rounds faits, victoires, défaites, nuls'),
  traduire('Variation de poids en %, seulement si tu l’acceptes à part'),
  traduire('Jours entraînés dans la semaine'),
  traduire('L’origine du chiffre : saisi ou venu d’un appareil'),
];

const NE_PART_JAMAIS: string[] = [
  traduire('Nom, adresse mail, téléphone'),
  traduire('Photo de profil réelle'),
  traduire('Le détail des séances, exercices, charges'),
  traduire('Les notes, le plan de jeu, les noms des partenaires'),
  traduire('Le poids en kilos, sauf si tu l’actives pour tes amis'),
  traduire('Composition corporelle, mensurations, photos du corps'),
  traduire('Fréquence cardiaque, sommeil, calories, données Apple Santé brutes'),
  traduire('Blessures, infirmerie, position GPS'),
];

function Liste({ titre, lignes, teinte, sticker }: { titre: string; lignes: string[]; teinte: TeinteA; sticker: NomSticker }) {
  const t = useTeinte(teinte);
  const { theme } = useYoroiTheme();
  return (
    <Carte style={{ gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <CarreSticker nom={sticker} teinte={teinte} taille={52} />
        <Petites texte={titre} teinte={teinte} />
      </View>
      <View style={{ gap: 10 }}>
        {lignes.map((l) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.texte, marginTop: 7 }} />
            <Ink size={14.5} weight="medium" color={theme.colors.ink} style={{ flex: 1, lineHeight: 21 }}>
              {l}
            </Ink>
          </View>
        ))}
      </View>
    </Carte>
  );
}

export function Presentation({
  profilLocal,
  onActiver,
}: {
  profilLocal: { birth_date?: string | null; age?: number | null } | null;
  onActiver: () => void;
}) {
  const { theme } = useYoroiTheme();
  const [annee, setAnnee] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const ageDuProfil = ageConnu(profilLocal, null, new Date());
  const demanderAnnee = ageDuProfil === null;

  const activer = () => {
    const age = ageConnu(profilLocal, demanderAnnee ? annee : null, new Date());
    if (age === null) {
      setErreur(traduire('Indique ton année de naissance.'));
      return;
    }
    if (!assezAge(age)) {
      setErreur(traduire('Les classements sont ouverts à partir de {0} ans.', AGE_MINIMUM));
      return;
    }
    setErreur(null);
    onActiver();
  };

  return (
    <View style={{ gap: 16 }}>
      <Carte>
        <TeteCarte
          sticker="trophee"
          teinte="creme"
          titre={traduire('Classements entre amis')}
          texte={traduire('Compare ta semaine et ton mois avec tes potes : séances, minutes, régularité, rounds, victoires, poids en %.')}
        />
        <Ink size={14} weight="bold" color={theme.colors.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
          {traduire('Cette partie n’est pas hors ligne. Voici exactement ce qui part de ton téléphone.')}
        </Ink>
      </Carte>

      <Liste titre={traduire('Ce qui part, si tu actives')} lignes={PART} teinte="menthe" sticker="partager" />
      <Liste titre={traduire('Ce qui ne part jamais')} lignes={NE_PART_JAMAIS} teinte="peche" sticker="cadenas" />

      <Carte>
        <Ink size={14} weight="medium" color={theme.colors.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
          {traduire('Ton carnet reste sur ton téléphone. Tu peux tout éteindre et tout supprimer du serveur en un geste.')}
        </Ink>
        {demanderAnnee ? (
          <View style={{ gap: 8 }}>
            <Ink size={14.5} weight="extraBold" style={{ textAlign: 'center' }}>
              {traduire('Ton année de naissance')}
            </Ink>
            <Champ
              value={annee}
              onChangeText={(v) => setAnnee(v.replace(/[^0-9]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              placeholder={traduire('par exemple 1995')}
              accessibilityLabel={traduire('Ton année de naissance')}
            />
            <Ink size={12.5} weight="medium" color={theme.colors.textMuted} style={{ textAlign: 'center' }}>
              {traduire('Elle reste sur ton téléphone. Les classements sont ouverts à partir de {0} ans.', AGE_MINIMUM)}
            </Ink>
          </View>
        ) : null}
        <Message texte={erreur} erreur />
        <BoutonPrincipal label={traduire('Activer')} onPress={activer} />
      </Carte>
    </View>
  );
}
