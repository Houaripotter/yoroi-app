/**
 * 6 décembre 2026 (maquette 18D, Houari : « les machins à cocher, ça donne envie de cocher ») :
 * « Tes quêtes du jour » en haut du Dojo. Trois cases qui se cochent toutes seules :
 *   1. garder ta série (un geste aujourd'hui : séance, pesée ou verre d'eau),
 *   2. ouvrir ton coffre (il s'ouvre ici, en plein écran, comme avant),
 *   3. faire ta séance (celle de ton programme si tu en suis un).
 * Puis la quête de la semaine (ton objectif de séances et son XP). Rien n'est inventé : chaque case lit
 * l'état réel (lib/v2/armure.ts pour la série et le coffre, la base pour la séance du jour).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { carteBlanche } from '@/components/yoroi/v2/seance/pastel';
import type { ArmureState } from '@/lib/v2/armure';
import { getTrainings } from '@/lib/database';
import { localISO } from '@/lib/v2/accueil/hydration';
import { routeDuJour } from '@/lib/v2/programmes/lancer';
import { semaineDuProgramme } from '@/lib/v2/programmes/suivi';
import { useProgrammeAccueil } from '@/components/yoroi/v2/accueil/useProgrammeAccueil';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { logger } from '@/lib/security/logger';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { Flamme } from './Aujourdhui';
import { OuvertureCoffre, imageCoffre, type ResultatCoffre } from './OuvertureCoffre';
import { Bar, tap } from './parts';
import { aTraduire } from '@/lib/i18n/marqueur';

const NB = ' ';

type Props = {
  serie: NonNullable<ArmureState['serie']>;
  coffre: NonNullable<ArmureState['coffre']>;
  onOuvrir: () => Promise<ResultatCoffre | null>;
  onVerre: () => Promise<void>;
  onCadeau?: (id: string) => void;
  onFerme?: () => void;
  suite?: string;
  semaine: { faites: number; objectif: number; xp: number };
};

type Quete = { cle: string; icone: React.ReactNode; titre: string; sous: string; fait: boolean; bouton?: string; onPress?: () => void };

function Case({ fait }: { fait: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <View style={{ width: 30, height: 30, borderRadius: 10, borderWidth: 2.5, borderColor: c.accent, backgroundColor: fait ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {fait ? <Ink size={16} weight="black" color="#FFFFFF">✓</Ink> : null}
    </View>
  );
}

export function QuetesDuJour({ serie, coffre, onOuvrir, onVerre, onCadeau, onFerme, suite, semaine }: Props) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const programme = useProgrammeAccueil();
  const jour = localISO();

  // la séance du jour : relue au montage et quand une donnée change ailleurs (règle 3b du guide)
  const [seanceFaite, setSeanceFaite] = useState(false);
  useEffect(() => {
    let vivant = true;
    const lire = () =>
      getTrainings(2)
        .then((t) => vivant && setSeanceFaite(t.some((x) => (x.date ?? '').slice(0, 10) === jour)))
        .catch((e) => logger.warn('[quetes] séance du jour', e));
    lire();
    const sub = DeviceEventEmitter.addListener('YOROI_DATA_CHANGED', lire);
    return () => {
      vivant = false;
      sub.remove();
    };
  }, [jour]);

  const [occupe, setOccupe] = useState(false);
  const [ouverture, setOuverture] = useState(false);

  const v = programme.prochaine;
  const d = programme.d;
  const seanceProgramme = v && d && v.jp.date === jour ? v : null;

  const quetes: Quete[] = useMemo(() => {
    const gesteFait = coffre.etat !== 'verrouille';
    const q: Quete[] = [
      {
        cle: 'serie',
        icone: <Flamme size={26} vive={serie.jours > 0} />,
        titre: traduire('Garde ta série'),
        sous: gesteFait
          ? traduirePluriel(serie.jours, serie.jours > 1, aTraduire('{0} jour d’affilée, bien joué'), aTraduire('{0} jours d’affilée, bien joué'), serie.jours)
          : serie.jours > 0 && serie.jours >= serie.record
            ? traduire('{0} jours, ton record est en jeu', serie.jours)
            : traduire('Une séance, une pesée ou un verre d’eau'),
        fait: gesteFait,
        bouton: traduire('Un verre d’eau'),
        onPress: async () => {
          if (occupe) return;
          setOccupe(true);
          await onVerre().catch(() => undefined);
          setOccupe(false);
        },
      },
      {
        cle: 'coffre',
        icone: <Image source={imageCoffre(coffre.grand, coffre.etat === 'ouvert')} style={{ width: 30, height: 30 }} resizeMode="contain" />,
        titre: coffre.grand ? traduire('Ouvre ton grand coffre') : traduire('Ouvre ton coffre'),
        sous: coffre.etat === 'ouvert' ? traduire('+{0}{1}XP gagnés', coffre.xp, NB) : coffre.etat === 'pret' ? traduire('Il est prêt, ouvre le') : traduire('Il s’ouvre après ton premier geste'),
        fait: coffre.etat === 'ouvert',
        bouton: coffre.etat === 'pret' ? traduire('Ouvrir') : undefined,
        onPress: coffre.etat === 'pret' ? () => setOuverture(true) : undefined,
      },
      {
        cle: 'seance',
        icone: <Ink size={22}>🏋️</Ink>,
        titre: seanceProgramme ? traduire('Ta séance : {0}', sansTiret(seanceProgramme.nom)) : traduire('Fais une séance'),
        sous: seanceFaite ? traduire('Faite, bravo') : seanceProgramme ? traduire('Prévue aujourd’hui') : traduire('Muscu, cardio ou combat, tout compte'),
        fait: seanceFaite,
        bouton: traduire('Go'),
        onPress: () => {
          if (seanceProgramme && d) {
            const r = routeDuJour(d.p, seanceProgramme.jp.jour!, semaineDuProgramme(d.actif, new Date(`${seanceProgramme.jp.date}T12:00:00`)));
            router.push({ pathname: r.pathname as never, params: r.params });
          } else router.push('/(tabs)/seances' as never);
        },
      },
    ];
    return q;
  }, [coffre, serie, seanceFaite, seanceProgramme, d, occupe]); // eslint-disable-line react-hooks/exhaustive-deps

  const faites = quetes.filter((q) => q.fait).length;
  const toutFait = faites === quetes.length;
  const semaineOk = semaine.faites >= semaine.objectif;

  const ouvrirVraiment = async () => onOuvrir().catch(() => null);

  return (
    <View style={{ gap: 10 }}>
      <View style={{ ...carteBlanche(c.surface, c.border), paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Ink size={17} weight="black" style={{ flex: 1 }} accessibilityRole="header">{traduire('Tes quêtes du jour')}</Ink>
          <Ink size={14} weight="black" color={c.accent}>{traduire('{0} sur {1}', faites, quetes.length)}</Ink>
        </View>
        <View style={{ marginTop: 8, marginBottom: 2 }}>
          <Bar progress={faites / quetes.length} color={c.accent} track={c.fillSoft} height={7} />
        </View>
        {quetes.map((q) => (
          <Pressable
            key={q.cle}
            disabled={q.fait || !q.onPress}
            onPress={() => {
              tap();
              void q.onPress?.();
            }}
            accessibilityRole="button"
            accessibilityState={{ checked: q.fait, disabled: q.fait || !q.onPress }}
            accessibilityLabel={`${q.titre}, ${q.sous}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.divider, opacity: pressed ? 0.6 : 1 })}
          >
            <Case fait={q.fait} />
            <View style={{ width: 30, alignItems: 'center' }}>{q.icone}</View>
            <View style={{ flex: 1, gap: 1 }}>
              <Ink size={15} weight="black" numberOfLines={1} color={q.fait ? c.textMuted : c.ink} style={q.fait ? { textDecorationLine: 'line-through' } : undefined}>{q.titre}</Ink>
              <Ink size={12.5} color={c.textSecondary} numberOfLines={2}>{q.sous}</Ink>
            </View>
            {!q.fait && q.bouton && q.onPress ? (
              <View style={{ borderRadius: 14, backgroundColor: c.accent, paddingHorizontal: 13, paddingVertical: 8 }}>
                <Ink size={13} weight="black" color="#FFFFFF">{q.bouton}</Ink>
              </View>
            ) : null}
          </Pressable>
        ))}
        {toutFait ? (
          <Ink size={13} weight="extraBold" color={c.goldDeep} style={{ paddingTop: 2, paddingBottom: 8 }}>{traduire('Les 3 sont faites. Reviens demain, ta série continue.')}</Ink>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.goldTint, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12 }} accessible accessibilityLabel={traduire('Quête de la semaine : {0} séances, {1} faites', semaine.objectif, semaine.faites)}>
        <Ink size={24}>📅</Ink>
        <View style={{ flex: 1 }}>
          <Ink size={11} weight="black" color={c.goldDeep} style={{ letterSpacing: 1 }}>{traduire('QUÊTE DE LA SEMAINE')}</Ink>
          <Ink size={14.5} weight="black">
            {semaineOk ? traduire('Semaine réussie, +{0}{1}XP', semaine.xp, NB) : traduirePluriel(semaine.objectif, semaine.objectif > 1, '{0} séance, +{1}{2}XP', '{0} séances, +{1}{2}XP', semaine.objectif, semaine.xp, NB)}
          </Ink>
        </View>
        <Ink size={20} weight="black" color={semaineOk ? c.goldDeep : c.accent}>{`${Math.min(semaine.faites, semaine.objectif)}/${semaine.objectif}`}</Ink>
      </View>

      <OuvertureCoffre visible={ouverture} grand={coffre.grand} serie={serie.jours} ouvrir={ouvrirVraiment} suite={suite} onCadeau={onCadeau} onClose={() => { setOuverture(false); onFerme?.(); }} />
    </View>
  );
}
