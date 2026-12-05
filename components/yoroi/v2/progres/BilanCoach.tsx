/**
 * Progrès, section Force : le bilan complet du coach (5 décembre 2026, Houari : « une vraie plus value »).
 * Trois blocs dans une carte du kit : ce qui bloque (avec la consigne pour débloquer), les séries par muscle de la
 * semaine comparées au repère de 10 à 20 séries, et les équilibres (pousser et tirer, quadriceps et ischios).
 * Chaque conseil s'ouvre au toucher et montre sa source (lib/v2/programmes/sources.ts), ou dit que c'est une
 * règle de coach quand aucune étude ne la fonde. Calculs purs : lib/v2/coach/coachPartout.ts (bilanForce).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, Pressable, View } from 'react-native';
import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { CarreSticker, useCarteA, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import type { Training } from '@/lib/database';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { safeOpenURL } from '@/lib/security/validators';
import { adapterMusclesExercice, type SeanceLue } from '@/lib/v2/coach/analyseHistorique';
import { bilanForce, nomMuscle, objectifCoach, SOURCES_VOLUME, type BilanForce, type ConseilBilan, type VerdictVolume } from '@/lib/v2/coach/coachPartout';
import { lireProfilCoach } from '@/lib/v2/programmes/profilCoach';
import { programmeParId } from '@/lib/v2/programmes/catalogue';
import { chargerProgrammeActif } from '@/lib/v2/programmes/suivi';
import { nomCourtSource, sourceParId } from '@/lib/v2/programmes/sources';
import { chargerPasPile, pasDe, type PasPile } from '@/lib/v2/seances/pasPile';
import { musclesExercice } from '@/lib/v2/seances/musclesExercices';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { todayIso } from '@/lib/v2/progres/format';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { fmtNum } from '@/lib/v2/seance/format';

const tap = () => {
  impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
};

/** Ton objectif (profil et programme en cours) et tes pas de pile, lus au montage et quand ton profil change */
function useContexteCoach(): { objectifs: string[]; programme: string | null; pile: PasPile } {
  const [ctx, setCtx] = useState<{ objectifs: string[]; programme: string | null; pile: PasPile }>({ objectifs: [], programme: null, pile: {} });
  useEffect(() => {
    let vivant = true;
    const charger = () => {
      Promise.all([lireProfilCoach(), chargerProgrammeActif().catch(() => null), chargerPasPile()])
        .then(([p, actif, pile]) => {
          if (vivant) setCtx({ objectifs: p.objectifs, programme: actif ? programmeParId(actif.id)?.objectif ?? null : null, pile });
        })
        .catch((err) => logger.warn('Contexte du coach indisponible', err));
    };
    charger();
    const subs = ['YOROI_PROFILE_CHANGED', 'YOROI_DATA_CHANGED'].map((ev) => DeviceEventEmitter.addListener(ev, charger));
    return () => {
      vivant = false;
      subs.forEach((s) => s.remove());
    };
  }, []);
  return ctx;
}

/** Le bilan du coach sur tes séances (calcul gardé en mémoire tant que tes séances ne changent pas) */
export function useBilanCoach(trainings: readonly Training[]): BilanForce | null {
  const unite = useUnitePoids();
  const ctx = useContexteCoach();
  return useMemo(() => {
    if (!trainings.length) return null;
    try {
      return bilanForce(trainings as unknown as SeanceLue[], {
        objectif: objectifCoach({ objectifs: ctx.objectifs, programme: ctx.programme }),
        aujourdhui: todayIso(),
        musclesDe: adapterMusclesExercice((e) => musclesExercice(e)),
        unite,
        nomAffiche: (n) => traduire(nomFr(n)),
        pasPile: (n) => (unite === 'lb' ? null : pasDe(ctx.pile, n)),
      });
    } catch (err) {
      logger.warn('Bilan du coach impossible', err);
      return null;
    }
  }, [trainings, ctx, unite]);
}

/** Les sources d'un conseil, ou la mention « règle de coach » */
function Sources({ ids, regle }: { ids: readonly string[]; regle?: string | null }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const etudes = ids.map((id) => sourceParId(id)).filter((s): s is NonNullable<typeof s> => !!s);
  return (
    <View style={{ gap: 8, paddingTop: 8, marginTop: 4, borderTopWidth: 1, borderColor: c.divider }}>
      {etudes.map((s) => (
        <Pressable key={s.id} onPress={() => { tap(); void safeOpenURL(s.lien); }} accessibilityRole="link" accessibilityLabel={`${nomCourtSource(s)}. ${traduire(s.apport)}`} hitSlop={4} style={{ gap: 2 }}>
          <Ink size={12.5} weight="black" color={c.accentText}>{nomCourtSource(s)}</Ink>
          <Ink size={12.5} weight="bold" color={c.textSecondary} style={{ lineHeight: 18 }}>{traduire(s.apport)}</Ink>
        </Pressable>
      ))}
      {regle ? <Ink size={12} weight="bold" color={c.textMuted} style={{ lineHeight: 17 }}>{regle}</Ink> : null}
    </View>
  );
}

function LigneConseil({ conseil }: { conseil: ConseilBilan }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [ouvert, setOuvert] = useState(false);
  const regle = conseil.regleDeCoach
    ? conseil.sources.length
      ? traduire('Le seuil de 3 séances sans progrès est une règle de coach, pas une étude. La consigne, elle, suit l’étude ci dessus.')
      : traduire('Deux séances en dessous : c’est une règle de coach, pas une étude.')
    : null;
  return (
    <Pressable onPress={() => { tap(); setOuvert((x) => !x); }} accessibilityRole="button" accessibilityHint={traduire('Touche pour voir la source')} style={({ pressed }) => ({ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, backgroundColor: pressed ? c.border : c.fillSoft, gap: 4 })}>
      <TexteColore texte={conseil.texte} taille={14} couleur={c.ink} style={{ lineHeight: 20 }} />
      {ouvert ? <Sources ids={conseil.sources} regle={regle} /> : <Ink size={11.5} weight="extraBold" color={c.textMuted}>{traduire('Touche pour voir la source')}</Ink>}
    </Pressable>
  );
}

function PastilleVerdict({ v }: { v: VerdictVolume }) {
  const t = useTeinte(v === 'bas' ? 'peche' : v === 'cible' ? 'menthe' : 'creme');
  const mot = v === 'bas' ? traduire('sous 10') : v === 'cible' ? traduire('dans le repère') : traduire('au dessus de 20');
  return (
    <View style={{ minHeight: 24, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: t.fond }}>
      <Ink size={11.5} weight="black" color={t.texte}>{mot}</Ink>
    </View>
  );
}

export function BilanCoach({ bilan, style }: { bilan: BilanForce | null; style?: object }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const [sourcesVolume, setSourcesVolume] = useState(false);
  const [sourcesEq, setSourcesEq] = useState(false);
  if (!bilan || !bilan.pret) return null;
  const muscles = bilan.muscles.filter((m) => m.semaine > 0 || m.moyenne > 0);
  return (
    <View style={[carte, { gap: 18, paddingVertical: 20, paddingHorizontal: 16 }, style]}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <CarreSticker nom="coach" teinte="bleu" taille={56} />
        <Ink size={19} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Le bilan de ton coach')}</Ink>
        <Ink size={13} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Touche un conseil pour voir d’où il vient.')}</Ink>
      </View>

      {bilan.stagnations.length ? (
        <View style={{ gap: 8 }}>
          <Ink size={11} weight="black" color={c.accentText} style={{ letterSpacing: 1.4 }}>{traduire('Ce qui bloque').toLocaleUpperCase()}</Ink>
          {bilan.stagnations.map((s, i) => <LigneConseil key={i} conseil={s} />)}
        </View>
      ) : (
        <TexteColore texte={traduire('Rien ne bloque : tous tes exercices **avancent**.')} taille={14} couleur={c.ink} style={{ textAlign: 'center' }} />
      )}

      {muscles.length ? (
        <View style={{ gap: 8 }}>
          <Pressable onPress={() => { tap(); setSourcesVolume((x) => !x); }} accessibilityRole="button" accessibilityHint={traduire('Touche pour voir la source')} style={{ gap: 2 }}>
            <Ink size={11} weight="black" color={c.accentText} style={{ letterSpacing: 1.4 }}>{traduire('Séries par muscle').toLocaleUpperCase()}</Ink>
            <TexteColore texte={traduire('Repère : **10 à 20** séries par muscle et par semaine. Le verdict se fait sur tes 4 dernières semaines.')} taille={12.5} />
          </Pressable>
          {sourcesVolume ? <Sources ids={SOURCES_VOLUME} regle={traduire('Une série pour un muscle secondaire compte pour moitié, comme dans Pelland 2026.')} /> : null}
          {muscles.map((m) => (
            <View key={m.muscle} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34 }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Ink size={14} weight="extraBold">{nomMuscle(m.muscle)}</Ink>
                <TexteColore texte={traduire('**{0}** cette semaine, **{1}** en moyenne', fmtNum(m.semaine, 1), fmtNum(m.moyenne, 1))} taille={12} />
              </View>
              <PastilleVerdict v={m.verdict} />
            </View>
          ))}
        </View>
      ) : null}

      {bilan.textesEquilibres.length ? (
        <Pressable onPress={() => { tap(); setSourcesEq((x) => !x); }} accessibilityRole="button" accessibilityHint={traduire('Touche pour voir la source')} style={{ gap: 8 }}>
          <Ink size={11} weight="black" color={c.accentText} style={{ letterSpacing: 1.4 }}>{traduire('Équilibres').toLocaleUpperCase()}</Ink>
          {bilan.textesEquilibres.map((t, i) => <TexteColore key={i} texte={t} taille={14} couleur={c.ink} />)}
          {sourcesEq ? (
            <Ink size={12} weight="bold" color={c.textMuted} style={{ lineHeight: 17 }}>{traduire('Aucune étude ne fixe de rapport idéal : ce sont des constats, à garder en tête. Séries directes des 4 dernières semaines.')}</Ink>
          ) : (
            <Ink size={11.5} weight="extraBold" color={c.textMuted}>{traduire('Touche pour voir la source')}</Ink>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}
