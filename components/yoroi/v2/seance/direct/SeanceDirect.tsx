/**
 * 7 décembre 2026 (maquette validée par Houari : « Voilà magnifique ») : les morceaux de la séance en direct.
 * CarteCoachDirect : le coach en crème, l'objectif du jour, ta forme (faible, normal, en forme) et sa phrase.
 * ListeSeries : tes séries de travail, la charge et les répétitions conseillées, modifiables, « +2,5 kg » quand
 * la charge monte, le record en or, les disques de chaque côté pour la barre.
 * SuiteSeance : la suite de ta séance en vignettes ; un toucher ouvre l'aperçu, l'exercice en cours ne change pas.
 * MonteeEchauffement : tes séries de montée en charge, cochées une à une, dans l'étape d'échauffement.
 * ChoixRessenti : facile, correct, dur, après une série, pendant le repos.
 * La logique est dans lib/v2/seance/direct.ts.
 */
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Reanimated, { FadeIn } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { ton } from '@/components/yoroi/v2/seance/pastel';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { selectionAsync } from '@/lib/v2/vibrations';
import { fmtNum } from '@/lib/v2/seance/format';
import { saisieDepuisKg } from '@/lib/v2/unitePoids';
import { disquesParCote } from '@/lib/v2/seance/disques';
import { barreOlympique } from '@/lib/v2/programmes/materiel';
import { ecartAvecPrecedente, type Forme, type Ressenti } from '@/lib/v2/seance/direct';
import type { LiveSet } from '@/lib/v2/seance/model';
import { traduire } from '@/lib/i18n/tr';

const OR = { fond: '#FFF1C9', encre: '#8A6200', vif: '#D9A21B' };
const VERT = '#1C6B45';
const tic = () => { selectionAsync().catch(() => {}); };

type Unite = 'kg' | 'lb';
const charge = (kg: number, unite: Unite) => (unite === 'lb' ? traduire('{0} lb', fmtNum(Math.round(saisieDepuisKg(kg, unite)))) : traduire('{0} kg', fmtNum(kg)));

function Puce({ label, actif, onPress }: { label: string; actif: boolean; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={() => { tic(); onPress(); }}
      accessibilityRole="button"
      accessibilityState={{ selected: actif }}
      style={({ pressed }) => ({ flex: 1, minHeight: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, backgroundColor: actif ? c.ink : pressed ? c.fillSoft : c.surface })}
    >
      <Ink size={13} weight="extraBold" color={actif ? c.surface : c.ink} numberOfLines={1}>{label}</Ink>
    </Pressable>
  );
}

/** le coach en direct : l'objectif du jour, ta forme, et la phrase du moment */
export function CarteCoachDirect({ objectif, message, forme, onForme, record, alerte }: { objectif: string | null; message: string | null; forme: Forme; onForme?: (f: Forme) => void; record?: boolean; alerte?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const t = ton('creme');
  return (
    <View style={{ borderRadius: 24, backgroundColor: record ? OR.fond : t.fond, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <StickerSinon nom="coach" taille={34} />
        <View style={{ flex: 1 }}>
          <Ink size={11.5} weight="black" color={record ? OR.encre : t.encre} style={{ letterSpacing: 0.8 }}>{traduire('TON COACH EN DIRECT')}</Ink>
          {objectif ? <TexteColore texte={objectif} taille={14} couleur={c.ink} lignes={3} /> : null}
        </View>
      </View>
      {message ? (
        <Reanimated.View key={message} entering={FadeIn.duration(320)} accessibilityLiveRegion="polite" style={{ borderRadius: 16, borderTopLeftRadius: 4, backgroundColor: alerte ? ton('peche').fond : c.surface, paddingVertical: 10, paddingHorizontal: 12 }}>
          <TexteColore texte={message} taille={14.5} couleur={c.ink} style={{ lineHeight: 20 }} />
        </Reanimated.View>
      ) : null}
      {onForme ? (
        <View style={{ gap: 6 }}>
          <Ink size={12} weight="extraBold" color={c.textSecondary}>{traduire('Comment tu te sens aujourd’hui ?')}</Ink>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Puce label={traduire('Faible')} actif={forme === 'faible'} onPress={() => onForme('faible')} />
            <Puce label={traduire('Normal')} actif={forme === 'normal'} onPress={() => onForme('normal')} />
            <Puce label={traduire('En forme')} actif={forme === 'forme'} onPress={() => onForme('forme')} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Rond({ icone, label, onPress }: { icone: 'minus' | 'plus'; label: string; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable onPress={() => { tic(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.border : c.fillSoft })}>
      <Icon name={icone} size={13} strokeWidth={2.8} />
    </Pressable>
  );
}

/** les disques de chaque côté, pour une barre olympique */
export function texteDisques(nom: string, kg: number, unite: Unite): string | null {
  if (!barreOlympique(nom) || !(kg > 0)) return null;
  const total = Math.round(saisieDepuisKg(kg, unite) * 100) / 100;
  const d = disquesParCote(total, unite);
  if (!d || !d.cote.length) return null;
  return traduire('De chaque côté : {0}', d.cote.map((x) => fmtNum(x)).join(' + '));
}

/**
 * Tes séries de travail : faites (cochées, le record en or), en cours (surlignée, réglée au-dessus),
 * à venir (charge et répétitions modifiables). Les séries d'échauffement n'y sont jamais.
 */
export function ListeSeries({ nom, sets, activeIndex, unite, pas, onModifier, onAjouter }: {
  nom: string;
  sets: readonly LiveSet[];
  activeIndex: number;
  unite: Unite;
  /** le pas de charge en kilos */
  pas: number;
  onModifier: (setId: string, patch: Partial<LiveSet>) => void;
  onAjouter: () => void;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const travail = sets.map((s, i) => ({ s, i })).filter((x) => x.s.type !== 'warmup');
  return (
    <View style={{ borderRadius: 22, backgroundColor: c.surface, paddingVertical: 6, paddingHorizontal: 8 }}>
      <Ink size={11.5} weight="black" color={c.textSecondary} style={{ letterSpacing: 0.8, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 4 }}>{traduire('TES SÉRIES, CONSEILLÉES PAR LE COACH')}</Ink>
      {travail.map(({ s, i }, k) => {
        const enCours = i === activeIndex;
        const avenir = !s.done && !enCours;
        const ecart = ecartAvecPrecedente(sets, i);
        const enPlaques = typeof s.plaques === 'number';
        const disques = enCours ? texteDisques(nom, s.weight, unite) : null;
        const fond = s.record && s.done ? OR.fond : enCours ? c.accentTint : 'transparent';
        return (
          <View key={s.id} style={{ borderRadius: 14, backgroundColor: fond, paddingHorizontal: 8, paddingVertical: 6, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? (s.record ? OR.vif : theme.isDark ? '#8FE0B4' : VERT) : enCours ? c.accent : c.fillSoft }}>
                {s.done ? <Icon name="check" size={12} color="#FFFFFF" strokeWidth={3} /> : <Ink size={11} weight="black" color={enCours ? '#FFFFFF' : c.textSecondary}>{String(k + 1)}</Ink>}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Ink size={14} weight={enCours ? 'black' : 'extraBold'} color={s.done && !s.record ? c.textMuted : c.ink} numberOfLines={1}>
                  {enPlaques ? traduire('{0} plaques × {1}', s.plaques ?? 0, s.reps) : s.weight > 0 ? traduire('{0} × {1}', charge(s.weight, unite), s.reps) : traduire('{0} répétitions', s.reps)}
                </Ink>
                {s.done && s.record ? <Ink size={11.5} weight="black" color={OR.encre}>{traduire('Record battu')}</Ink> : null}
                {enCours ? <Ink size={11.5} weight="extraBold" color={c.accent}>{traduire('En cours, réglée au-dessus')}</Ink> : null}
              </View>
              {ecart > 0 && !s.done ? (
                <View style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, backgroundColor: ton('menthe').fond }}>
                  <Ink size={11.5} weight="black" color={ton('menthe').encre}>{traduire('+{0}', charge(ecart, unite))}</Ink>
                </View>
              ) : null}
              {avenir && !enPlaques && s.weight > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Rond icone="minus" label={traduire('Moins de charge')} onPress={() => onModifier(s.id, { weight: Math.max(0, Math.round((s.weight - pas) * 1000) / 1000) })} />
                  <Rond icone="plus" label={traduire('Plus de charge')} onPress={() => onModifier(s.id, { weight: Math.round((s.weight + pas) * 1000) / 1000 })} />
                </View>
              ) : null}
            </View>
            {avenir ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 32 }}>
                <Ink size={12} weight="bold" color={c.textSecondary} style={{ flex: 1 }}>{traduire('Répétitions')}</Ink>
                <Rond icone="minus" label={traduire('Moins de répétitions')} onPress={() => onModifier(s.id, { reps: Math.max(1, s.reps - 1) })} />
                <Ink size={13} weight="black" style={{ minWidth: 22, textAlign: 'center' }}>{String(s.reps)}</Ink>
                <Rond icone="plus" label={traduire('Plus de répétitions')} onPress={() => onModifier(s.id, { reps: Math.min(200, s.reps + 1) })} />
              </View>
            ) : null}
            {disques ? <Ink size={12} weight="bold" color={c.textSecondary} style={{ paddingLeft: 32 }}>{disques}</Ink> : null}
          </View>
        );
      })}
      <Pressable onPress={onAjouter} accessibilityRole="button" accessibilityLabel={traduire('Ajouter une série')} hitSlop={4} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, marginTop: 2, borderRadius: 12, backgroundColor: pressed ? c.fillSoft : 'transparent' })}>
        <Icon name="plus" size={15} color={c.accentText} strokeWidth={2.6} />
        <Ink size={13.5} weight="extraBold" color={c.accentText}>{traduire('Ajouter une série')}</Ink>
      </Pressable>
    </View>
  );
}

export type ExoSuite = { id: string; nom: string; titre: string; muscle?: string; cardio?: boolean; detail?: string; fini?: boolean };

/** la suite de ta séance, en vignettes : un toucher ouvre l'aperçu, rien ne change dans ton exercice en cours */
export function SuiteSeance({ exos, onVoir, taille = 112, encre }: { exos: readonly ExoSuite[]; onVoir: (id: string) => void; taille?: number; /** couleur du texte sur un fond pastel (le repos) */ encre?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  if (!exos.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Ink size={11.5} weight="black" color={encre ?? c.textSecondary} style={{ letterSpacing: 0.8, paddingHorizontal: 4 }}>{traduire('LA SUITE DE TA SÉANCE · TOUCHE POUR VOIR')}</Ink>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 2 }}>
        {exos.map((e) => (
          <Pressable key={e.id} onPress={() => { tic(); onVoir(e.id); }} accessibilityRole="button" accessibilityLabel={traduire('Voir {0}', e.titre)} style={({ pressed }) => ({ width: taille, gap: 6, opacity: e.fini ? 0.5 : pressed ? 0.8 : 1 })}>
            <VignetteExo nom={e.nom} muscle={e.muscle} cardio={!!e.cardio} taille={taille} arrondi={18} />
            <Ink size={12.5} weight="extraBold" color={encre} numberOfLines={2}>{e.titre}</Ink>
            {e.detail ? <Ink size={11.5} weight="bold" color={encre ?? c.textSecondary} numberOfLines={1}>{e.detail}</Ink> : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/** tes séries de montée en charge du premier exercice, cochées une à une dans l'étape d'échauffement */
export function MonteeEchauffement({ nom, sets, unite, onCocher }: { nom: string; sets: readonly LiveSet[]; unite: Unite; onCocher: (id: string, fait: boolean) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const t = ton('peche');
  if (!sets.length) return null;
  return (
    <View style={{ gap: 6 }}>
      <Ink size={12} weight="black" color={t.encre} style={{ letterSpacing: 0.8 }}>{traduire('MONTÉE EN CHARGE, {0}', nom.toUpperCase())}</Ink>
      {sets.map((s) => (
        <Pressable key={s.id} onPress={() => { tic(); onCocher(s.id, !s.done); }} accessibilityRole="checkbox" accessibilityState={{ checked: s.done }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 10, borderRadius: 14, backgroundColor: pressed ? c.fillSoft : c.surface })}>
          <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: s.done ? 0 : 2, borderColor: c.border, backgroundColor: s.done ? VERT : 'transparent' }}>
            {s.done ? <Icon name="check" size={13} color="#FFFFFF" strokeWidth={3} /> : null}
          </View>
          <Ink size={14} weight="extraBold" color={s.done ? c.textMuted : c.ink} style={{ flex: 1 }}>{s.weight > 0 ? traduire('{0} × {1}', charge(s.weight, unite), s.reps) : traduire('{0} répétitions', s.reps)}</Ink>
        </Pressable>
      ))}
    </View>
  );
}

/** ton ressenti sur la série que tu viens de faire ; le coach ajuste la suivante */
export function ChoixRessenti({ choisi, onChoix }: { choisi?: Ressenti; onChoix: (r: Ressenti) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const b = (r: Ressenti, label: string) => (
    <Pressable
      key={r}
      onPress={() => { tic(); onChoix(r); }}
      accessibilityRole="button"
      accessibilityState={{ selected: choisi === r }}
      style={({ pressed }) => ({ flex: 1, minHeight: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: choisi === r ? '#1D2029' : pressed ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.92)' })}
    >
      <Ink size={13.5} weight="extraBold" color={choisi === r ? '#FFFFFF' : '#1D2029'}>{label}</Ink>
    </Pressable>
  );
  return (
    <View style={{ gap: 6 }}>
      <Ink size={12} weight="extraBold" color="#1D2029">{traduire('Ta série, c’était comment ?')}</Ink>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {b('facile', traduire('Facile'))}
        {b('correct', traduire('Correct'))}
        {b('dur', traduire('Dur'))}
      </View>
    </View>
  );
}
