/**
 * Le menu du bouton + (6 décembre 2026, maquette 10A choisie par Houari) : une feuille « Qu'est-ce que tu fais ? »
 * qui sort au dessus de la barre d'onglets, au lieu de l'éventail de bulles.
 *  1. ta séance du jour (celle de ton programme), en bleu nuit, avec « Go » ; sans programme : la séance libre ;
 *  2. six grosses tuiles : Pesée, Combat, Cardio, Chrono, Photo, Mesures ;
 *  3. en bas : « Séance déjà faite » et « Tout » (la page Ajouter, comme avant).
 * 6 décembre 2026 : « Peu de temps ? » sous la séance du jour : 20, 30, 45 ou 60 min. Avec un programme, ta prochaine
 * séance raccourcie par le coach ; sans programme, une séance des zones pas encore travaillées cette semaine.
 */
import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { useProgrammeAccueil } from '@/components/yoroi/v2/accueil/useProgrammeAccueil';
import { routeDuJour } from '@/lib/v2/programmes/lancer';
import { semaineDuProgramme } from '@/lib/v2/programmes/suivi';
import { localISO } from '@/lib/v2/accueil/hydration';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { traduire } from '@/lib/i18n/tr';
import type { IdRaccourci } from '@/lib/v2/nav/raccourcisPlus';
import { getTrainings } from '@/lib/database';
import { musclesSemaine } from '@/lib/v2/seances/weekSummary';
import { DUREES_PLUS, zonesExpress } from '@/lib/v2/coach/expressSemaine';
import { titreZones } from '@/lib/v2/programmes/zones';
import { logger } from '@/lib/security/logger';

const NUIT = '#1D2033';
const OR = '#F2C94C';

type Route = { pathname: string; params?: Record<string, string> };
type Tuile = { cle: string; sticker: NomSticker; nom: string; sous: string; fond: string; onPress: () => void };

export function FeuillePlus({ bas, onLancer, onAller, onTout }: { bas: number; onLancer: (id: IdRaccourci) => void; onAller: (route: Route) => void; onTout: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const sombre = theme.isDark;
  const illus = useIllustrations();
  const programme = useProgrammeAccueil();
  const v = programme.prochaine;
  const d = programme.d;
  const aujourdhui = !!v && v.jp.date === localISO();

  // les zones déjà travaillées cette semaine, pour la séance express sans programme
  const [travaillees, setTravaillees] = useState<string[]>([]);
  useEffect(() => {
    let vivant = true;
    getTrainings(8)
      .then((t) => vivant && setTravaillees(musclesSemaine(t, localISO()).zones))
      .catch((e) => logger.warn('[plus] muscles de la semaine', e));
    return () => {
      vivant = false;
    };
  }, []);
  const [choisi, setChoisi] = useState<number | null>(null);
  const lancerExpress = (minutes: number) => {
    setChoisi(minutes);
    if (v && d) {
      const r = routeDuJour(d.p, v.jp.jour!, semaineDuProgramme(d.actif, new Date(`${v.jp.date}T12:00:00`)));
      // une séance de musculation se raccourcit ; un combat ou un cardio garde sa forme
      const params = r.pathname === '/seance/muscu' ? { ...(r.params as Record<string, string>), temps: String(minutes) } : (r.params as Record<string, string>);
      onAller({ pathname: r.pathname, params });
      return;
    }
    const zones = zonesExpress(travaillees, minutes);
    onAller({ pathname: '/seance/muscu', params: { sport: 'musculation', zones: zones.join(','), temps: String(minutes), label: traduire('Express {0} min : {1}', minutes, titreZones(zones, traduire)) } });
  };

  const lancerSeance = () => {
    if (v && d) {
      const r = routeDuJour(d.p, v.jp.jour!, semaineDuProgramme(d.actif, new Date(`${v.jp.date}T12:00:00`)));
      onAller({ pathname: r.pathname, params: r.params as Record<string, string> | undefined });
    } else onLancer('muscu');
  };

  const pastel = (clair: string) => (sombre ? 'rgba(255,255,255,0.06)' : clair);
  const tuiles: Tuile[] = [
    { cle: 'pesee', sticker: 'balance', nom: traduire('Pesée'), sous: traduire('ton poids'), fond: pastel('#E9F6EF'), onPress: () => onLancer('pesee') },
    { cle: 'combat', sticker: 'gants', nom: traduire('Combat'), sous: traduire('JJB, boxe, MMA'), fond: pastel('#FDEDEA'), onPress: () => onLancer('combat') },
    { cle: 'cardio', sticker: 'course', nom: traduire('Cardio'), sous: traduire('course, marche'), fond: pastel('#EAF0FE'), onPress: () => onAller({ pathname: '/seance/cardio' }) },
    { cle: 'chrono', sticker: 'chrono', nom: traduire('Chrono'), sous: traduire('rounds, repos'), fond: pastel('#F1ECFB'), onPress: () => onLancer('chrono') },
    { cle: 'photo', sticker: 'appareil_photo', nom: traduire('Photo'), sous: traduire('ta forme'), fond: pastel('#FFF1E6'), onPress: () => onAller({ pathname: '/photos' }) },
    { cle: 'mesures', sticker: 'metre_ruban', nom: traduire('Mesures'), sous: traduire('au ruban'), fond: pastel('#EEF6F9'), onPress: () => onAller({ pathname: '/measurements' }) },
  ];

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(150)}
      style={{ position: 'absolute', left: 10, right: 10, bottom: bas, maxHeight: 620, borderRadius: 30, backgroundColor: sombre ? c.surface : '#F6F7FC', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, elevation: 18 }}
    >
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }} showsVerticalScrollIndicator={false} bounces={false}>
        <Ink size={22} weight="black" tight accessibilityRole="header" style={{ paddingHorizontal: 4 }}>{traduire('Qu’est-ce que tu fais ?')}</Ink>

        <Pressable onPress={lancerSeance} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, backgroundColor: NUIT, padding: 14, opacity: pressed ? 0.9 : 1 })}>
          <Image source={illus.img('musculation')} style={{ width: 50, height: 50 }} resizeMode="contain" accessibilityIgnoresInvertColors />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Ink size={11} weight="black" color={OR} style={{ letterSpacing: 1 }}>
              {(v ? (aujourdhui ? traduire('Ta séance du jour') : traduire('Ta prochaine séance')) : traduire('Séance de muscu')).toLocaleUpperCase()}
            </Ink>
            <Ink size={16} weight="black" color="#FFFFFF" numberOfLines={1}>{v ? sansTiret(v.nom) : traduire('Séance libre')}</Ink>
            {v && !aujourdhui ? <Ink size={12} weight="bold" color="rgba(255,255,255,0.75)" numberOfLines={1}>{v.quand}</Ink> : null}
          </View>
          <View style={{ borderRadius: 999, backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 9 }}>
            <Ink size={14} weight="black" color={NUIT}>{traduire('Go')}</Ink>
          </View>
        </Pressable>

        {/* Peu de temps ? (maquette du + : 20, 30, 45, 60 min) */}
        <View style={{ borderRadius: 22, backgroundColor: sombre ? 'rgba(242,201,76,0.10)' : '#FFF6DC', padding: 14, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Image source={illus.img('liste')} style={{ width: 44, height: 44 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Ink size={17} weight="black">{traduire('Peu de temps ?')}</Ink>
              <Ink size={12.5} weight="extraBold" color={sombre ? OR : '#8A6514'} numberOfLines={2}>
                {v ? traduire('Le coach raccourcit ta prochaine séance') : traduire('Le coach te fait une séance express, selon ta semaine')}
              </Ink>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {DUREES_PLUS.map((m) => (
              <Pressable
                key={m}
                onPress={() => lancerExpress(m)}
                accessibilityRole="button"
                accessibilityLabel={traduire('Séance express de {0} minutes', m)}
                style={({ pressed }) => ({ flex: 1, minHeight: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 3, backgroundColor: choisi === m || pressed ? NUIT : c.surface })}
              >
                <Ink size={17} weight="black" color={choisi === m ? '#FFFFFF' : c.ink}>{String(m)}</Ink>
                <Ink size={12} weight="extraBold" color={choisi === m ? '#FFFFFF' : c.textSecondary}>{traduire('min')}</Ink>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {tuiles.map((t) => (
            <Pressable key={t.cle} onPress={t.onPress} accessibilityRole="button" accessibilityLabel={`${t.nom}, ${t.sous}`} style={({ pressed }) => ({ width: '31%', flexGrow: 1, borderRadius: 20, backgroundColor: t.fond, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 3, opacity: pressed ? 0.8 : 1 })}>
              <Image source={illus.img(t.sticker)} style={{ width: 44, height: 44 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Ink size={14} weight="black" numberOfLines={1}>{t.nom}</Ink>
              <Ink size={11} weight="bold" color={c.textSecondary} numberOfLines={1}>{t.sous}</Ink>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => onAller({ pathname: '/seance/deja-faite' })} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, backgroundColor: c.surface, paddingVertical: 10, paddingHorizontal: 10, opacity: pressed ? 0.8 : 1 })}>
            <Image source={illus.img('carnet')} style={{ width: 28, height: 28 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <Ink size={13} weight="extraBold" numberOfLines={1} style={{ flexShrink: 1 }}>{traduire('Séance déjà faite')}</Ink>
          </Pressable>
          <Pressable onPress={onTout} accessibilityRole="button" accessibilityLabel={traduire('Tout ce que tu peux enregistrer')} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, backgroundColor: c.surface, paddingVertical: 10, paddingHorizontal: 10, opacity: pressed ? 0.8 : 1 })}>
            <Image source={illus.img('etincelles')} style={{ width: 28, height: 28 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <Ink size={13} weight="extraBold" numberOfLines={1}>{traduire('Tout')}</Ink>
          </Pressable>
        </View>
      </ScrollView>
    </Animated.View>
  );
}
