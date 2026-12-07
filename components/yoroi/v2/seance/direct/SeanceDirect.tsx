/**
 * 7 décembre 2026 (maquette validée par Houari : « Voilà magnifique ») : les morceaux de la séance en direct.
 * CarteCoachDirect : le coach en crème, l'objectif du jour, ta forme (faible, normal, en forme) et sa phrase.
 * ListeSeries : tes séries de travail en tableau (série, précédent, charge, répétitions, coche), modifiables
 * directement, la coche qui se retire, le record en or, les disques de chaque côté pour la barre.
 * SuiteSeance : la suite de ta séance en vignettes ; un toucher ouvre l'aperçu, l'exercice en cours ne change pas.
 * MonteeEchauffement : tes séries de montée en charge, cochées une à une, dans l'étape d'échauffement.
 * ChoixRessenti : facile, correct, dur, après une série, pendant le repos.
 * La logique est dans lib/v2/seance/direct.ts.
 */
import React from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { fontFamilies } from '@/components/yoroi/fonts';
import Reanimated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { ton } from '@/components/yoroi/v2/seance/pastel';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { VignetteExo } from '@/components/yoroi/v2/programmes/VignetteExo';
import { selectionAsync } from '@/lib/v2/vibrations';
import { fmtNum } from '@/lib/v2/seance/format';
import { kgDepuisSaisie, saisieDepuisKg } from '@/lib/v2/unitePoids';
import { disquesParCote, type MonMateriel } from '@/lib/v2/seance/disques';
import { useMaBarre } from '@/lib/v2/seance/maBarre';
import { barreOlympique } from '@/lib/v2/programmes/materiel';
import type { Forme, Ressenti } from '@/lib/v2/seance/direct';
import type { LiveSet } from '@/lib/v2/seance/model';
import { traduire } from '@/lib/i18n/tr';
import { dureeCibleSerie } from '@/lib/v2/seance/horloge';
import { ChronoSerie } from '@/components/yoroi/v2/seance/horloge/ChronoSerie';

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

/** les disques de chaque côté, pour une barre olympique */
export function texteDisques(nom: string, kg: number, unite: Unite, materiel?: MonMateriel): string | null {
  if (!barreOlympique(nom) || !(kg > 0)) return null;
  const total = Math.round(saisieDepuisKg(kg, unite) * 100) / 100;
  // 7 décembre 2026 : ta barre et tes disques s'ils sont réglés (lib/v2/seance/maBarre.ts)
  const d = materiel ? disquesParCote(total, unite, materiel.barre, materiel.disques) : disquesParCote(total, unite);
  if (!d || (!d.cote.length && !(d.reste > 0))) return null;
  // 7 décembre 2026 (relecture) : comme AideBarre, ce qui manque quand tes disques ne tombent pas juste
  const u = unite === 'lb' ? 'lb' : 'kg';
  const manque = Math.round((d.reste / 2) * 100) / 100;
  if (!d.cote.length) return traduire('Il manque {0} {1} de chaque côté', fmtNum(manque), u);
  const base = traduire('De chaque côté : {0}', d.cote.map((x) => fmtNum(x)).join(' + '));
  return manque > 0 ? `${base}, ${traduire('il manque {0} {1} de chaque côté', fmtNum(manque), u)}` : base;
}

/**
 * Tes séries de travail, en tableau comme Hevy (7 décembre 2026, Houari : « j'ai validé sans faire exprès, je ne
 * peux pas revenir en arrière ; Hevy le fait bien, je préfère voir comme ça »).
 * Une ligne par série : le numéro, ce que tu as fait la dernière fois, la charge et les répétitions qu'on tape
 * directement, et la coche. Toucher une coche verte la retire : la série redevient à faire et se corrige.
 * Les séries d'échauffement n'y sont jamais (elles ont leur étape).
 */
function CaseNombre({ valeur, onValeur, label, actif, fait }: { valeur: number; onValeur: (v: number) => void; label: string; actif: boolean; fait: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const texte = fmtNum(valeur);
  return (
    <TextInput
      key={texte}
      defaultValue={texte}
      keyboardType="decimal-pad"
      selectTextOnFocus
      returnKeyType="done"
      accessibilityLabel={label}
      onEndEditing={(e) => {
        const v = Number(String(e.nativeEvent.text).replace(',', '.'));
        if (Number.isFinite(v) && v >= 0 && v !== valeur) onValeur(v);
      }}
      style={{ flex: 1, minHeight: 40, borderRadius: 12, textAlign: 'center', fontFamily: fontFamilies.black, fontSize: 16, color: fait ? c.ink : c.ink, backgroundColor: fait ? 'transparent' : actif ? c.surface : c.fillSoft, borderWidth: actif && !fait ? 1.5 : 0, borderColor: c.accent, paddingVertical: 0 }}
    />
  );
}

/**
 * 7 décembre 2026 (Houari : « c'est compliqué à noter, il faut leur faciliter avec plus et moins ») : sous la série
 * en cours, deux gros réglages − / + (charge et répétitions). Le clavier reste possible en touchant la case.
 */
function Reglage({ libelle, valeur, onMoins, onPlus, nomA11y }: { libelle: string; valeur: string; onMoins: () => void; onPlus: () => void; nomA11y: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const bouton = (icone: 'minus' | 'plus', faire: () => void, a11y: string) => (
    <Pressable
      onPress={() => { selectionAsync().catch(() => {}); faire(); }}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={6}
      style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.accent : c.surface, transform: [{ scale: pressed ? 0.92 : 1 }] })}
    >
      {({ pressed }) => <Icon name={icone} size={20} color={pressed ? '#FFFFFF' : c.accentText} strokeWidth={3} />}
    </Pressable>
  );
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {bouton('minus', onMoins, traduire('Moins : {0}', nomA11y))}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Ink size={17} weight="black" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{valeur}</Ink>
        <Ink size={10.5} weight="extraBold" color={c.textSecondary}>{libelle}</Ink>
      </View>
      {bouton('plus', onPlus, traduire('Plus : {0}', nomA11y))}
    </View>
  );
}

export function ListeSeries({ nom, sets, activeIndex, unite, pas, onModifier, onAjouter, onCocher, onDecocher, enDuree }: {
  nom: string;
  /**
   * 7 décembre 2026 (Hevy) : la série se note en secondes (gainage, chaise...). La colonne des répétitions devient
   * celle des secondes, et la série en cours a son chronomètre (ChronoSerie). `cible` : l'objectif du programme.
   */
  enDuree?: { cible?: { secondes?: boolean; repsMin?: number } | null } | null;
  sets: readonly LiveSet[];
  activeIndex: number;
  unite: Unite;
  /** le pas de charge en kilos (gardé pour les appels existants) */
  pas?: number;
  onModifier: (setId: string, patch: Partial<LiveSet>) => void;
  onAjouter: () => void;
  /** valider la série à cet index */
  onCocher: (index: number) => void;
  /** retirer la validation d'une série faite par erreur */
  onDecocher: (setId: string) => void;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const travail = sets.map((s, i) => ({ s, i })).filter((x) => x.s.type !== 'warmup');
  const lb = unite === 'lb';
  const materiel = useMaBarre(unite);
  const vertFond = theme.isDark ? 'rgba(143,224,180,0.14)' : '#E6F4EC';
  const vertCoche = theme.isDark ? '#3FAF74' : '#2E9E5B';
  // un cran de charge : 2,5 kg, ou 5 lb
  const cran = pas && pas > 0 ? pas : lb ? kgDepuisSaisie(5, unite) : 2.5;
  /**
   * Changer la série en cours change aussi les séries suivantes pas faites qui avaient la même valeur :
   * tu montes à 62,5 kg sur la série 1, les séries 2 et 3 suivent. Une série déjà réglée autrement ne bouge pas.
   */
  const regler = (depuis: number, cle: 'weight' | 'reps' | 'plaques', avant: number, apres: number) => {
    for (const { s, i } of travail) {
      if (i < depuis || s.done) continue;
      const v = cle === 'plaques' ? s.plaques : s[cle];
      if (i === depuis || v === avant) onModifier(s.id, { [cle]: apres } as Partial<LiveSet>);
    }
  };
  const enTete = (t: string, flex: number, centre = true) => (
    <Ink size={10.5} weight="black" color={c.textSecondary} style={{ flex, letterSpacing: 0.8, textAlign: centre ? 'center' : 'left' }}>{t}</Ink>
  );
  return (
    <View style={{ borderRadius: 22, backgroundColor: c.surface, paddingVertical: 8, paddingHorizontal: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, paddingBottom: 6 }}>
        {enTete(traduire('SÉRIE'), 0.55)}
        {enTete(traduire('PRÉCÉDENT'), 1.5)}
        {enTete(lb ? 'LB' : 'KG', 1)}
        {enTete(enDuree ? traduire('SEC') : traduire('RÉPS'), 1)}
        <View style={{ width: 40, alignItems: 'center' }}><Icon name="check" size={13} color={c.textSecondary} strokeWidth={2.6} /></View>
      </View>
      {travail.map(({ s, i }, k) => {
        const enCours = i === activeIndex;
        const enPlaques = typeof s.plaques === 'number';
        const disques = enCours ? texteDisques(nom, s.weight, unite, materiel) : null;
        const fond = s.done ? (s.record ? OR.fond : vertFond) : enCours ? c.accentTint : 'transparent';
        const precedent = typeof s.prevWeight === 'number' && typeof s.prevReps === 'number'
          ? (s.prevWeight > 0 ? traduire('{0} × {1}', charge(s.prevWeight, unite), s.prevReps) : enDuree ? traduire('{0} s', s.prevReps) : traduire('{0} rép.', s.prevReps))
          : '—';
        return (
          <View key={s.id} style={{ borderRadius: 14, backgroundColor: fond, paddingHorizontal: 4, paddingVertical: 5, marginBottom: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ flex: 0.55, alignItems: 'center' }}>
                <View style={{ width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: enCours ? c.accent : c.fillSoft }}>
                  <Ink size={12} weight="black" color={enCours ? '#FFFFFF' : c.textSecondary}>{String(k + 1)}</Ink>
                </View>
              </View>
              <Ink size={12.5} weight="bold" color={c.textSecondary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flex: 1.5, textAlign: 'center' }}>{precedent}</Ink>
              {enPlaques ? (
                <Ink size={15} weight="black" style={{ flex: 1, textAlign: 'center' }}>{traduire('{0} plq', s.plaques ?? 0)}</Ink>
              ) : (
                <CaseNombre valeur={lb ? Math.round(saisieDepuisKg(s.weight, unite) * 10) / 10 : s.weight} label={traduire('Charge de la série {0}', k + 1)} actif={enCours} fait={s.done} onValeur={(v) => onModifier(s.id, { weight: lb ? kgDepuisSaisie(v, unite) : v })} />
              )}
              <CaseNombre valeur={s.reps} label={enDuree ? traduire('Secondes de la série {0}', k + 1) : traduire('Répétitions de la série {0}', k + 1)} actif={enCours} fait={s.done} onValeur={(v) => onModifier(s.id, { reps: Math.max(0, Math.min(enDuree ? 3600 : 200, Math.round(v))) })} />
              <Pressable
                onPress={() => { selectionAsync().catch(() => {}); if (s.done) onDecocher(s.id); else onCocher(i); }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: s.done }}
                accessibilityLabel={s.done ? traduire('Retirer la validation de la série {0}', k + 1) : traduire('Valider la série {0}', k + 1)}
                hitSlop={4}
                style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? (s.record ? OR.vif : vertCoche) : pressed ? c.border : c.fillSoft, transform: [{ scale: pressed ? 0.94 : 1 }] })}
              >
                {/* 7 décembre 2026 (Houari : « l'animation quand je valide ») : la coche arrive en rebondissant */}
                {s.done ? (
                  <Reanimated.View key="fait" entering={ZoomIn.springify().damping(9).stiffness(220)}>
                    <Icon name="check" size={20} color="#FFFFFF" strokeWidth={3.2} />
                  </Reanimated.View>
                ) : (
                  <Icon name="check" size={18} color={c.textMuted} strokeWidth={3} />
                )}
              </Pressable>
            </View>
            {enCours && !s.done ? (
              <Reanimated.View entering={FadeIn.duration(180)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8, paddingBottom: 2, paddingHorizontal: 2 }}>
                {enPlaques ? (
                  <Reglage
                    libelle={traduire('plaques')}
                    nomA11y={traduire('plaques')}
                    valeur={String(s.plaques ?? 0)}
                    onMoins={() => regler(i, 'plaques', s.plaques ?? 0, Math.max(0, (s.plaques ?? 0) - 1))}
                    onPlus={() => regler(i, 'plaques', s.plaques ?? 0, (s.plaques ?? 0) + 1)}
                  />
                ) : (
                  <Reglage
                    libelle={lb ? 'lb' : 'kg'}
                    nomA11y={traduire('charge')}
                    valeur={fmtNum(lb ? Math.round(saisieDepuisKg(s.weight, unite) * 10) / 10 : s.weight)}
                    onMoins={() => regler(i, 'weight', s.weight, Math.max(0, Math.round((s.weight - cran) * 1000) / 1000))}
                    onPlus={() => regler(i, 'weight', s.weight, Math.round((s.weight + cran) * 1000) / 1000)}
                  />
                )}
                <Reglage
                  libelle={enDuree ? traduire('s') : traduire('rép.')}
                  nomA11y={enDuree ? traduire('secondes') : traduire('répétitions')}
                  valeur={String(s.reps)}
                  onMoins={() => regler(i, 'reps', s.reps, Math.max(0, s.reps - (enDuree ? 5 : 1)))}
                  onPlus={() => regler(i, 'reps', s.reps, Math.min(enDuree ? 3600 : 200, s.reps + (enDuree ? 5 : 1)))}
                />
              </Reanimated.View>
            ) : null}
            {/* 7 décembre 2026 (Hevy) : série tenue, le chronomètre remplit la durée (horloge/ChronoSerie.tsx) */}
            {enDuree && enCours && !s.done ? (
              <ChronoSerie cible={dureeCibleSerie({ cible: enDuree.cible, prevu: s.reps })} onFini={(sec) => regler(i, 'reps', s.reps, sec)} />
            ) : null}
            {s.done && s.record ? <Ink size={11.5} weight="black" color={OR.encre} style={{ paddingLeft: 8, paddingTop: 3 }}>{traduire('🏆 Record battu')}</Ink> : null}
            {disques ? <Ink size={12} weight="bold" color={c.textSecondary} style={{ paddingLeft: 8, paddingTop: 3 }}>{disques}</Ink> : null}
          </View>
        );
      })}
      <Pressable onPress={onAjouter} accessibilityRole="button" accessibilityLabel={traduire('Ajouter une série')} hitSlop={4} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 42, marginTop: 4, borderRadius: 12, backgroundColor: pressed ? c.border : c.fillSoft })}>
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
