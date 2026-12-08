/**
 * Réglages, Séances (7 décembre 2026, Houari, d'après les réglages de Hevy) : tous les réglages de la séance de
 * musculation au même endroit, en dehors d'une séance. Les mêmes que dans la feuille « Réglages de la séance »
 * (app/seance/muscu.tsx), avec le même stockage :
 *  - Minuteur de repos (lib/v2/seances/minuteurRepos.ts) et Sonnerie de fin de repos (SonnerieFinRepos) ;
 *  - Repos par défaut, conseillé par YOROI ou durée fixe (lib/v2/seances/reposDefaut.ts) ;
 *  - Valeurs des séances précédentes, le préremplissage des séries (lib/v2/seances/preremplissage.ts) ;
 *  - Garder l'écran allumé (lib/v2/seance/ecranAllume.ts) ;
 *  - Coach vocal (lib/v2/coachVocal/reglages.ts) ;
 *  - Sons (lib/v2/sons/reglagesSeance.ts) et Ma barre et mes disques (lib/v2/seance/maBarre.ts) ;
 *  - 8 décembre 2026 : Temps pour changer les poids entre deux exercices (lib/v2/sons/reglagesSeance.ts,
 *    lib/v2/seance/changementPoids.ts), le même réglage que la case « Toujours ajouter » du repos.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BadgeNouveauLie, utiliserBadge } from '@/components/yoroi/v2/BadgeNouveau';
import { Interrupteur } from '@/components/yoroi/Interrupteur';
import { Card, EspaceScreen } from '@/components/yoroi/v2/espace/ui';
import { StickerOuIcone } from '@/components/yoroi/v2/profil/Rubriques';
import { Groupe } from '@/components/yoroi/v2/reglages/kit';
import { SonnerieFinRepos } from '@/components/yoroi/v2/seance/SonnerieFinRepos';
import { MaBarreDisques, Puce, Puces, ReglagesSons, Titre } from '@/components/yoroi/v2/seance/reglages/ReglagesSeanceSons';
import { useChangementPoids } from '@/lib/v2/sons/reglagesSeance';
import { SECONDES_CHANGEMENT, secondesProposees } from '@/lib/v2/seance/changementPoids';
import { ReposParDefaut } from '@/components/yoroi/v2/seance/reglages/ReposParDefaut';
import { Preremplissage } from '@/components/yoroi/v2/seance/reglages/Preremplissage';
import { detailNiveauCoach, libelleNiveauCoach } from '@/components/yoroi/v2/seance/CoachVocal';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { niveauSuivant, useNiveauCoach } from '@/lib/v2/coachVocal/reglages';
import { chargerMinuteurRepos, enregistrerMinuteurRepos } from '@/lib/v2/seances/minuteurRepos';
import { chargerEcranAllume, enregistrerEcranAllume } from '@/lib/v2/seance/ecranAllume';
import { selectionAsync } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';

function LigneInterrupteur({ titre, sous, on, changer, sticker, icone }: { titre: string; sous?: string; on: boolean; changer: (v: boolean) => void; sticker: 'sablier' | 'soleil'; icone: 'clock' | 'spark' }) {
  const c = useYoroiTheme().theme.colors;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}>
      <StickerOuIcone sticker={sticker} icon={icone} size={30} />
      <View style={{ flex: 1, gap: 2 }}>
        <Ink size={15} weight="bold">{titre}</Ink>
        {sous ? <Ink size={12.5} color={c.textMuted}>{sous}</Ink> : null}
      </View>
      <Interrupteur value={on} onValueChange={changer} accessibilityLabel={titre} />
    </View>
  );
}

/** Temps pour changer les poids entre deux exercices : 0 (on te demande), 15, 30, 45 ou 60 s, et « Toujours ajouter » */
function ChangementPoidsReglage() {
  const c = useYoroiTheme().theme.colors;
  const [r, changer] = useChangementPoids();
  const s = secondesProposees(r.secondes);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ alignItems: 'flex-start' }}><BadgeNouveauLie endroit="temps_poids" /></View>
      <Titre
        texte={traduire('Temps pour changer les poids entre deux exercices')}
        aide={r.secondes === 0
          ? traduire('À 0 s, on te demande : le repos propose +30 s pour décharger et charger les poids.')
          : traduire('Le repos te propose +{0} s pour décharger et charger les poids.', s)}
      />
      <Puces>
        {SECONDES_CHANGEMENT.map((v) => (
          <Puce key={v} libelle={traduire('{0} s', v)} on={r.secondes === v} faire={() => { utiliserBadge('temps_poids'); changer({ secondes: v }); }} />
        ))}
      </Puces>
      <LigneInterrupteur
        titre={traduire('Toujours ajouter')}
        sous={traduire('Les {0} s s’ajoutent toutes seules au repos quand tu changes d’exercice', s)}
        on={r.toujours}
        changer={(v) => { utiliserBadge('temps_poids'); changer({ toujours: v }); }}
        sticker="sablier"
        icone="clock"
      />
      <Ink size={12.5} color={c.textMuted}>{traduire('Pas proposé avant un exercice au poids du corps ou en cardio.')}</Ink>
    </View>
  );
}

export default function ReglagesSeance() {
  const c = useYoroiTheme().theme.colors;
  const unite = useUnitePoids();
  const [minuteur, setMinuteur] = useState(true);
  const [ecran, setEcran] = useState(false);
  const [coach, setCoach] = useNiveauCoach();

  useEffect(() => {
    chargerMinuteurRepos().then(setMinuteur, () => {});
    chargerEcranAllume().then(setEcran, () => {});
  }, []);

  return (
    <EspaceScreen title={traduire('Séances')} subtitle={traduire('Minuteur, sons, écran et ta barre : ce que tu règles ici vaut aussi pendant la séance.')} gap={14}>
      <Groupe title={traduire('Minuteur de repos')} />
      <Card>
        <View style={{ gap: 12, paddingVertical: 6 }}>
          <LigneInterrupteur
            titre={traduire('Minuteur de repos')}
            sous={traduire('Un repos se lance après chaque série')}
            on={minuteur}
            changer={(v) => { setMinuteur(v); void enregistrerMinuteurRepos(v); }}
            sticker="sablier"
            icone="clock"
          />
          {minuteur ? <SonnerieFinRepos /> : null}
          {minuteur ? <ReposParDefaut /> : null}
          {minuteur ? <ChangementPoidsReglage /> : null}
        </View>
      </Card>

      <Groupe title={traduire('Séries')} />
      <Card>
        <View style={{ paddingVertical: 8 }}>
          <Preremplissage />
        </View>
      </Card>

      <Groupe title={traduire('Pendant la séance')} />
      <Card>
        <View style={{ gap: 6, paddingVertical: 6 }}>
          <LigneInterrupteur
            titre={traduire('Garder l’écran allumé')}
            sous={traduire('L’écran ne se verrouille pas tant que la séance est ouverte')}
            on={ecran}
            changer={(v) => { setEcran(v); void enregistrerEcranAllume(v); }}
            sticker="soleil"
            icone="spark"
          />
          <Pressable
            onPress={() => { selectionAsync().catch(() => {}); setCoach(niveauSuivant(coach)); }}
            accessibilityRole="button"
            accessibilityLabel={traduire('Coach vocal, {0}', libelleNiveauCoach(coach))}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, opacity: pressed ? 0.6 : 1 })}
          >
            <StickerOuIcone sticker="coach" icon="dumbbell" size={30} />
            <View style={{ flex: 1, gap: 2 }}>
              <Ink size={15} weight="bold">{traduire('Coach vocal')}</Ink>
              <Ink size={12.5} color={c.textMuted}>{detailNiveauCoach(coach)}</Ink>
            </View>
            <Ink size={14} weight="extraBold" color={coach !== 'off' ? c.successText : c.textSecondary}>{libelleNiveauCoach(coach)}</Ink>
          </Pressable>
        </View>
      </Card>

      <Groupe title={traduire('Sons')} />
      <Card>
        <View style={{ paddingVertical: 8 }}>
          <ReglagesSons />
        </View>
      </Card>

      <Groupe title={traduire('Ma barre et mes disques')} />
      <Card>
        <View style={{ paddingVertical: 8 }}>
          <MaBarreDisques unite={unite} />
        </View>
      </Card>
    </EspaceScreen>
  );
}
