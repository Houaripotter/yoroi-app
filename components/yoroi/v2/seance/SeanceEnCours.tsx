/**
 * « Séance en cours », au dessus de la barre d'onglets (24 octobre 2026) : tu as réduit ta séance ou tu es
 * passé sur l'accueil, elle reste visible partout, avec le chrono, l'exercice et la série. Un toucher la reprend.
 * Houari : « il faut qu'on voie qu'une séance est en cours ». Lit le brouillon (lib/v2/seance/model.ts).
 */
import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { AppState, Pressable, View, Animated as AnimatedRN, PanResponder, useWindowDimensions } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { blancA } from '@/components/yoroi/livePalette';
import { loadDraft } from '@/lib/v2/seance/model';
import type { SeanceDraft } from '@/lib/v2/seance/model';
import { draftRoute, draftTitle } from '@/lib/v2/seance/resume';
import { fmtClock, isoDay, longDay } from '@/lib/v2/seance/format';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { traduire } from '@/lib/i18n/tr';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { chargerBrouillonSprints, etatMaintenant, type BrouillonSprints } from '@/lib/v2/intervalles/brouillon';
import { chargerBrouillonChrono, type BrouillonChrono } from '@/lib/v2/carnet/brouillonChrono';
import { MODES } from '@/lib/v2/carnet/chrono';
import { chargerAnciens, retirerAncien } from '@/lib/v2/seance/model';
import { enregistrerAncien, travailFait } from '@/lib/v2/seance/ancien';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';

/** Ce qu'on montre sous le titre : l'exercice et la série en cours (musculation), sinon rien */
export function ligneEnCours(d: SeanceDraft): string {
  if (d.kind !== 'muscu') return '';
  const cur = d.exercises.find((e) => e.id === d.currentId) ?? d.exercises[0];
  if (!cur) return traduire('Choisis ton premier exercice');
  const i = cur.sets.findIndex((s) => !s.done);
  const nom = sansTiret(traduire(nomFr(cur.name)));
  return i >= 0 ? traduire('{0}, série {1} sur {2}', nom, i + 1, cur.sets.length) : traduire('{0}, bouclé', nom);
}

/** la place du bandeau choisie en le faisant glisser (0 = au dessus de la barre d'onglets) */
let positionBandeau = 0;

export function SeanceEnCours() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<SeanceDraft | null>(null);
  // 28 octobre 2026 : des sprints guidés gardés (app fermée en pleine séance) se reprennent aussi d'ici
  const [sprints, setSprints] = useState<BrouillonSprints | null>(null);
  // 28 octobre 2026 : un chrono gardé (app/timer.tsx) et les séances non terminées de plus de 2 jours (lib/v2/seance/ancien.ts)
  const [chrono, setChrono] = useState<BrouillonChrono | null>(null);
  const [anciens, setAnciens] = useState<SeanceDraft[]>([]);
  const [now, setNow] = useState(Date.now());
  // 1er décembre 2026, Houari : « il faut que je puisse la bouger » ; on la fait glisser vers le haut ou le bas,
  // elle garde sa place d'un écran à l'autre (le temps que l'app reste ouverte)
  const { height: hauteurEcran } = useWindowDimensions();
  const decalage = useRef(new AnimatedRN.Value(positionBandeau)).current;
  const glisser = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => decalage.setValue(Math.min(0, Math.max(-hauteurEcran * 0.65, positionBandeau + g.dy))),
    onPanResponderRelease: (_, g) => { positionBandeau = Math.min(0, Math.max(-hauteurEcran * 0.65, positionBandeau + g.dy)); },
    onPanResponderTerminate: (_, g) => { positionBandeau = Math.min(0, Math.max(-hauteurEcran * 0.65, positionBandeau + g.dy)); },
  }), [decalage, hauteurEcran]);

  const lire = useCallback(() => {
    chargerBrouillonChrono()
      .then(setChrono)
      .catch(() => setChrono(null));
    chargerAnciens()
      .then(setAnciens)
      .catch(() => setAnciens([]));
    loadDraft()
      .then((d) => setDraft(d && !d.form ? d : null))
      .catch(() => setDraft(null));
    chargerBrouillonSprints()
      .then(setSprints)
      .catch(() => setSprints(null));
  }, []);

  // a chaque changement d'onglet et au retour dans l'app
  useEffect(() => {
    lire();
  }, [lire, pathname]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') lire();
    });
    return () => sub.remove();
  }, [lire]);
  // le chrono avance chaque seconde, seulement quand la barre est visible
  useEffect(() => {
    if (!draft && !sprints && !chrono) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [draft, sprints, chrono]);

  const pouls = useSharedValue(1);
  // le point pulse seulement quand la barre est visible
  const ancien = anciens[0] ?? null;
  const visible = !!draft || !!sprints || !!chrono || !!ancien;
  useEffect(() => {
    if (!visible) return;
    pouls.value = withRepeat(withTiming(0.35, { duration: 900 }), -1, true);
    return () => cancelAnimation(pouls);
  }, [pouls, visible]);
  const point = useAnimatedStyle(() => ({ opacity: pouls.value }));

  if (!visible) return null;
  const finRepos = draft && draft.kind === 'muscu' ? draft.restEndsAt : null;
  const repos = finRepos && finRepos > now ? Math.ceil((finRepos - now) / 1000) : 0;
  const nomChrono = chrono ? traduire(MODES.find((m) => m.id === chrono.mode)?.label ?? 'Chrono') : '';
  // une seance non terminee : « Enregistrer ce qui est fait » ou « Effacer », jamais effacee sans toi
  const vieille = !draft && !sprints && !chrono && ancien ? ancien : null;
  const titre = draft ? traduire(draftTitle(draft)) : sprints ? traduire('Sprints guidés') : chrono ? nomChrono : traduire(draftTitle(vieille!));
  const debut = draft ? draft.startedAt : sprints ? sprints.debutMs : chrono ? (chrono.debutMs ?? chrono.majMs) : vieille!.startedAt;
  const sprintsFinis = !draft && !!sprints && (sprints.arretee || etatMaintenant(sprints, now).fini);
  const sous = draft
    ? (repos > 0 ? traduire('Repos, {0}', fmtClock(repos)) : ligneEnCours(draft))
    : sprints ? (sprintsFinis ? traduire('À enregistrer') : '')
    : chrono ? (chrono.versSaisie ? traduire('À enregistrer') : nomChrono)
    : `${titre}, ${longDay(isoDay(new Date(vieille!.startedAt)))}`;
  const proposerAncien = (d: SeanceDraft) => {
    const effacer = () =>
      appAlert(traduire('Effacer cette séance ?'), traduire('Ce qui est fait ne sera pas enregistré.'), [
        { text: traduire('Garder'), style: 'cancel' },
        { text: traduire('Effacer'), style: 'destructive', onPress: async () => { await retirerAncien(d).catch(() => undefined); lire(); } },
      ]);
    const n = travailFait(d);
    appAlert(
      traduire('Séance non terminée'),
      n.series ? traduire('{0}, {1} séries faites. Tu enregistres ce qui est fait ?', traduire(draftTitle(d)), n.series)
        : n.rounds ? traduire('{0}, {1} rounds notés. Tu enregistres ce qui est fait ?', traduire(draftTitle(d)), n.rounds)
        : traduire('{0}. Tu enregistres ce qui est fait ?', traduire(draftTitle(d))),
      [
        { text: traduire('Effacer'), style: 'destructive', onPress: effacer },
        { text: traduire('Plus tard'), style: 'cancel' },
        {
          text: traduire('Enregistrer ce qui est fait'),
          style: 'primary',
          onPress: async () => {
            try {
              const id = await enregistrerAncien(d);
              lire();
              if (id) router.push({ pathname: '/seance/fin' as any, params: { id: String(id) } });
            } catch {
              appAlert(traduire('Oups'), traduire('La séance n’a pas pu être enregistrée. Elle reste gardée, réessaie.'));
            }
          },
        },
      ],
    );
  };
  const ouvrir = () => {
    if (vieille) {
      proposerAncien(vieille);
      return;
    }
    router.push({ pathname: (draft ? draftRoute(draft) : sprints ? '/seance/sprints' : '/timer') as any, params: { resume: '1' } });
  };

  // 6 décembre 2026 (Houari : « rends la plus belle ») : bleu nuit, le chrono dans une pastille, le repos en or
  // quand il tourne, une barre de progression des séries, et « Reprendre » en bouton blanc.
  const NUIT = '#1D2033';
  const OR = '#F2C94C';
  const series = draft && draft.kind === 'muscu' ? draft.exercises.reduce((acc, e) => ({ faites: acc.faites + e.sets.filter((x) => x.done).length, total: acc.total + e.sets.length }), { faites: 0, total: 0 }) : null;
  const part = series && series.total > 0 ? Math.min(1, series.faites / series.total) : null;
  return (
    <AnimatedRN.View pointerEvents="box-none" {...glisser.panHandlers} style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom - 8, 0) + 14 + 64 + 10, transform: [{ translateY: decalage }] }}>
      <Pressable
        onPress={ouvrir}
        accessibilityRole="button"
        accessibilityLabel={traduire('Séance en cours : {0}, {1}. Toucher pour reprendre', titre, fmtClock(Math.floor((now - debut) / 1000)))}
        style={({ pressed }) => ({
          marginHorizontal: 16,
          borderRadius: 24,
          paddingHorizontal: 14,
          paddingTop: 12,
          paddingBottom: part !== null ? 12 : 12,
          gap: 10,
          backgroundColor: NUIT,
          opacity: pressed ? 0.92 : 1,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 10,
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={[{ width: 12, height: 12, borderRadius: 6, backgroundColor: repos > 0 ? OR : '#6EE7A8' }, point]} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ink size={11} weight="black" color="rgba(255,255,255,0.65)" style={{ letterSpacing: 1 }}>{vieille ? traduire('SÉANCE NON TERMINÉE') : repos > 0 ? traduire('REPOS') : traduire('SÉANCE EN COURS')}</Ink>
              {vieille ? null : (
                <View style={{ borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: repos > 0 ? 'rgba(242,201,76,0.18)' : 'rgba(255,255,255,0.12)' }}>
                  <Ink size={13} weight="black" color={repos > 0 ? OR : '#FFFFFF'} style={{ fontVariant: ['tabular-nums'] }}>{repos > 0 ? fmtClock(repos) : fmtClock(Math.floor((now - debut) / 1000))}</Ink>
                </View>
              )}
            </View>
            <Ink size={15.5} weight="black" color="#FFFFFF" numberOfLines={1}>{(repos > 0 && draft ? ligneEnCours(draft) : sous) || titre}</Ink>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 999, backgroundColor: '#FFFFFF', paddingLeft: 12, paddingRight: 8, minHeight: 36 }}>
            <Ink size={13} weight="black" color={NUIT}>{vieille ? traduire('Voir') : traduire('Reprendre')}</Ink>
            <Icon name="chevron" size={15} color={NUIT} />
          </View>
        </View>
        {part !== null && series ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
              <View style={{ width: `${Math.round(part * 100)}%`, height: 6, borderRadius: 3, backgroundColor: '#6EE7A8' }} />
            </View>
            <Ink size={11.5} weight="extraBold" color="rgba(255,255,255,0.7)" style={{ fontVariant: ['tabular-nums'] }}>{traduire('{0} sur {1} séries', series.faites, series.total)}</Ink>
          </View>
        ) : null}
      </Pressable>
    </AnimatedRN.View>
  );
}
