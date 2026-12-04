/**
 * Le haut de l'onglet Séances, en deux modes (5 décembre 2026, maquettes « Séances, habitué » et « Séances, nouveau »
 * validées par Houari : « le plus simple, donner envie, intuitif à mort », « je préfère les stickers aux icônes »).
 *
 * Habitué : sous la séance du jour, deux gros carrés « Séance libre » et « Refaire la dernière », puis
 * « Trouver une idée » (Programmes, Exercices).
 * Nouveau (moins de 3 séances et aucun programme suivi) : « Ta première séance », où tu t'entraînes (salle, maison,
 * haltères) en trois lignes avec leur sticker, « Séance libre, sans programme », puis « Trouver une idée ».
 * Tout est centré, mêmes tailles, mêmes marges. Rien d'inventé : chaque toucher ouvre un écran qui existe déjà.
 */
import React, { useEffect, useState } from 'react';
import { DeviceEventEmitter, Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { OMBRE_CARTE } from '@/components/yoroi/v2/seance/pastel';
import { tap } from '@/components/yoroi/v2/seances/ui';
import type { Training } from '@/lib/database';
import { familyOf, firstSport, relativeDay, sessionTitle } from '@/lib/v2/seances/sessionData';
import { seanceRoute } from '@/lib/v2/seance/sportVisuals';
import { chargerMateriel, chargerProgrammeActif, enregistrerMateriel, materielDuLieu, PROGRAMME_CHANGED_EVENT } from '@/lib/v2/programmes/suivi';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { todayISO } from '@/lib/v2/weightStats';
import { traduire } from '@/lib/i18n/tr';

export const BLEU_ACTION = '#2B3A8F';
const SEANCES_NOUVEAU = 3;

/** Nouveau : moins de 3 séances notées et aucun programme suivi */
export function useModeSeances(trainings: Training[], loaded: boolean): 'nouveau' | 'habitue' | null {
  const [programme, setProgramme] = useState<boolean | null>(null);
  useEffect(() => {
    let vivant = true;
    const lire = () =>
      chargerProgrammeActif()
        .then((a) => vivant && setProgramme(!!a))
        .catch(() => vivant && setProgramme(false));
    void lire();
    const sub = DeviceEventEmitter.addListener(PROGRAMME_CHANGED_EVENT, () => void lire());
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  if (!loaded || programme === null) return null;
  return trainings.length < SEANCES_NOUVEAU && !programme ? 'nouveau' : 'habitue';
}

function useCouleurs() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return { c, fond: c.surface, doux: c.textSecondary, sombre: !!theme.isDark };
}

/** Un carré, comme la maquette : le sticker en haut à gauche, le titre et une ligne courte en bas. Même hauteur pour tous. */
function Carre({ sticker, titre, sous, onPress, a11y }: { sticker: NomSticker; titre: string; sous?: string; onPress: () => void; a11y?: string }) {
  const illus = useIllustrations();
  const { fond, doux, c } = useCouleurs();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? [titre, sous].filter(Boolean).join(', ')}
      style={({ pressed }) => ({ flex: 1, minHeight: 132, borderRadius: 24, backgroundColor: pressed ? c.fillSubtle : fond, justifyContent: 'space-between', gap: 18, padding: 18, transform: [{ scale: pressed ? 0.98 : 1 }], ...OMBRE_CARTE })}
    >
      <Image source={illus.img(sticker)} style={{ width: 56, height: 56 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <View style={{ gap: 2 }}>
        <Ink size={18} weight="black" tight numberOfLines={2}>{titre}</Ink>
        {sous ? <Ink size={13} color={doux} numberOfLines={2} style={{ lineHeight: 17 }}>{sous}</Ink> : null}
      </View>
    </Pressable>
  );
}

function Titre({ texte, sous }: { texte: string; sous?: string }) {
  const { doux } = useCouleurs();
  return (
    <View style={{ gap: 2, marginTop: 6, paddingHorizontal: 4 }}>
      <Ink size={20} weight="black" tight accessibilityRole="header">{texte}</Ink>
      {sous ? <Ink size={13} color={doux}>{sous}</Ink> : null}
    </View>
  );
}

/** Habitué : « Séance libre » et « Refaire la dernière » (ou « Noter une séance » si la dernière n'a pas d'exercices) */
export function ActionsRapides({ last }: { last: Training | undefined }) {
  const router = useRouter();
  const refaisable = !!last?.id && (last.exercises ?? []).length > 0;
  const sport = last ? firstSport(last.sport) || 'musculation' : 'musculation';
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Carre sticker="etincelles" titre={traduire('Séance libre')} sous={traduire('Tu choisis au fur et à mesure')} onPress={() => router.push({ pathname: '/seance/muscu' as never, params: { sport: 'musculation' } } as never)} />
      {refaisable && last ? (
        <Carre
          sticker="refresh"
          titre={traduire('Refaire la dernière')}
          sous={sansTiret([traduire(sessionTitle(last)), relativeDay(last.date, todayISO())].filter(Boolean).join(', '))}
          onPress={() => router.push({ pathname: seanceRoute(sport) as never, params: { sport, repeatId: String(last.id) } } as never)}
        />
      ) : (
        <Carre sticker="noter" titre={traduire('Noter une séance')} sous={traduire('Déjà faite, en quelques touches')} onPress={() => router.push('/ajouter' as never)} />
      )}
    </View>
  );
}

/** « Trouver une idée » : les programmes prêts à suivre et tous les exercices en vidéo */
export function TrouverIdee() {
  const router = useRouter();
  return (
    <View style={{ gap: 10 }}>
      <Titre texte={traduire('Trouver une idée')} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Carre sticker="calendrier" titre={traduire('Programmes')} sous={traduire('Prêts à suivre, salle ou maison')} onPress={() => router.push('/programmes' as never)} />
        <Carre sticker="videos" titre={traduire('Exercices')} sous={traduire('Tous en vidéo')} onPress={() => router.push('/exercices' as never)} />
      </View>
    </View>
  );
}

/** Nouveau : « Ta première séance », où tu t'entraînes, en trois carrés */
export function PremiereSeance() {
  const router = useRouter();
  const illus = useIllustrations();
  const { fond, doux, c, sombre } = useCouleurs();
  const bleu = sombre ? c.accentText : BLEU_ACTION;
  const choisir = async (lieu: 'salle' | 'maison' | 'halteres') => {
    try {
      if ((await chargerMateriel()) === null) await enregistrerMateriel(materielDuLieu(lieu));
    } catch {
      /* le matériel se règle aussi dans Programmes, rien de bloquant */
    }
    router.push({ pathname: '/programmes' as never, params: { lieu } } as never);
  };
  const choix: { lieu: 'salle' | 'maison' | 'halteres'; sticker: NomSticker; titre: string; sous: string }[] = [
    { lieu: 'salle', sticker: 'musculation', titre: traduire('À la salle'), sous: traduire('Machines, barres, haltères') },
    { lieu: 'maison', sticker: 'tapis', titre: traduire('À la maison'), sous: traduire('Sans matériel') },
    { lieu: 'halteres', sticker: 'kettlebell', titre: traduire('Avec des haltères'), sous: traduire('Chez toi ou au parc') },
  ];
  return (
    <View style={{ borderRadius: 28, backgroundColor: fond, paddingTop: 22, paddingHorizontal: 16, paddingBottom: 10, gap: 14, alignItems: 'center', ...OMBRE_CARTE }}>
      <Ink size={11} weight="extraBold" color={bleu} style={{ letterSpacing: 1.4 }}>{traduire('TA PREMIÈRE SÉANCE').toLocaleUpperCase()}</Ink>
      <View style={{ gap: 6, alignItems: 'center' }}>
        <Ink size={24} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Où tu t’entraînes ?')}</Ink>
        <Ink size={14} color={doux} style={{ textAlign: 'center', lineHeight: 20 }}>{traduire('On te propose les programmes faits pour toi.')}</Ink>
      </View>
      <View style={{ gap: 10, alignSelf: 'stretch' }}>
        {choix.map((x) => (
          <Pressable
            key={x.lieu}
            onPress={() => {
              tap();
              void choisir(x.lieu);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${x.titre}, ${x.sous}`}
            style={({ pressed }) => ({ minHeight: 76, borderRadius: 20, backgroundColor: pressed ? c.fillSoft : c.fillSubtle, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, paddingHorizontal: 14 })}
          >
            <Image source={illus.img(x.sticker)} style={{ width: 56, height: 56 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <View style={{ flex: 1, gap: 2 }}>
              <Ink size={16} weight="black" tight numberOfLines={2}>{x.titre}</Ink>
              <Ink size={12} color={doux} numberOfLines={2}>{x.sous}</Ink>
            </View>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={doux} strokeWidth={2.4} strokeLinecap="round">
              <Path d="M9 6l6 6-6 6" />
            </Svg>
          </Pressable>
        ))}
      </View>
      <Pressable
        onPress={() => {
          tap();
          router.push({ pathname: '/seance/muscu' as never, params: { sport: 'musculation' } } as never);
        }}
        accessibilityRole="button"
        hitSlop={6}
        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}
      >
        <Ink size={14} weight="extraBold" color={bleu}>{traduire('Séance libre, sans programme')}</Ink>
      </Pressable>
    </View>
  );
}

/**
 * « Ton tatami » (5 décembre 2026, Houari : « mettre en avant sans faire trop chargé ») : pour qui fait du combat,
 * une seule carte avec quatre petits carrés vers des écrans qui existaient déjà mais restaient cachés : le temps sur
 * le tatami et la carte des positions (JJB, lutte, grappling), le classement de tes partenaires de sparring et le
 * suivi de match. Seulement si une séance de combat a eu lieu dans les 90 derniers jours.
 */
export function TonTatami({ trainings }: { trainings: Training[] }) {
  const router = useRouter();
  const illus = useIllustrations();
  const { fond, c } = useCouleurs();
  const limite = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
  const recentes = trainings.filter((t) => (t.date ?? '') >= limite);
  const sol = recentes.some((t) => familyOf(t.sport) === 'combat_sol');
  const pied = recentes.some((t) => familyOf(t.sport) === 'combat_pied');
  if (!sol && !pied) return null;
  const cases: { sticker: NomSticker; titre: string; route: string }[] = sol
    ? [
        { sticker: 'kimono', titre: traduire('Temps de tatami'), route: '/mat-time' },
        { sticker: 'jjb', titre: traduire('Tes positions'), route: '/bjj-positions' },
        { sticker: 'sparring', titre: traduire('Tes partenaires'), route: '/sparring-ranking' },
        { sticker: 'medaille_or', titre: traduire('Tes matchs'), route: '/match-tracker' },
      ]
    : [
        { sticker: 'chrono', titre: traduire('Chrono des rounds'), route: '/combat-timer' },
        { sticker: 'sparring', titre: traduire('Tes partenaires'), route: '/sparring-ranking' },
        { sticker: 'medaille_or', titre: traduire('Tes matchs'), route: '/match-tracker' },
      ];
  return (
    <View style={{ gap: 10 }}>
      <Titre texte={sol ? traduire('Ton tatami') : traduire('Ton combat')} />
      <View style={{ flexDirection: 'row', gap: 8, padding: 8, borderRadius: 24, backgroundColor: fond, ...OMBRE_CARTE }}>
        {cases.map((x) => (
          <Pressable
            key={x.route}
            onPress={() => {
              tap();
              router.push(x.route as never);
            }}
            accessibilityRole="button"
            accessibilityLabel={x.titre}
            style={({ pressed }) => ({ flex: 1, minHeight: 92, borderRadius: 18, backgroundColor: pressed ? c.fillSoft : c.fillSubtle, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: 10 })}
          >
            <Image source={illus.img(x.sticker)} style={{ width: 40, height: 40 }} resizeMode="contain" accessibilityIgnoresInvertColors />
            <Ink size={11.5} weight="extraBold" numberOfLines={2} style={{ textAlign: 'center', lineHeight: 14 }} color={c.ink}>{x.titre}</Ink>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
