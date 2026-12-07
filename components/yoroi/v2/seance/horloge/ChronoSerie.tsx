/**
 * Chronomètre d'une série tenue (7 décembre 2026, Houari, d'après Hevy) : gainage, chaise, suspension...
 * « Lancer » : 3, 2, 1 avec un bip à chaque seconde, puis le chrono compte. Un bip quand la durée visée est
 * atteinte, s'il y en a une. « Arrêter » écrit la durée dans la série (la colonne des secondes).
 * Les sons suivent tes réglages (lib/v2/sons/jouerSeance.ts, volume du minuteur) et l'interrupteur général des sons.
 * La logique est dans lib/v2/seance/horloge.ts.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { useNow } from '@/lib/v2/seance/useNow';
import { cibleAtteinte, dureeNotee, fmtHorloge, phaseChronoSerie } from '@/lib/v2/seance/horloge';
import { jouerBipChrono } from '@/lib/v2/sons/jouerSeance';
import { impactAsync, ImpactFeedbackStyle, selectionAsync } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';

export function ChronoSerie({ cible, onFini }: { cible: number | null; onFini: (sec: number) => void }) {
  const c = useYoroiTheme().theme.colors;
  const [depart, setDepart] = useState<number | null>(null);
  const maintenant = useNow(200, depart !== null);
  const p = depart === null ? null : phaseChronoSerie(depart, maintenant);
  const ecoule = p?.phase === 'tenue' ? p.ecoule : 0;

  // un bip à chaque seconde du décompte, un au départ, un quand la durée visée est atteinte
  const dernier = useRef<string>('');
  const avant = useRef(0);
  const cle = p === null ? '' : p.phase === 'decompte' ? `d${p.reste}` : 'go';
  useEffect(() => {
    if (!cle || cle === dernier.current) return;
    dernier.current = cle;
    void jouerBipChrono();
    impactAsync(cle === 'go' ? ImpactFeedbackStyle.Heavy : ImpactFeedbackStyle.Light).catch(() => {});
  }, [cle]);
  useEffect(() => {
    if (p?.phase !== 'tenue') return;
    if (cibleAtteinte(avant.current, ecoule, cible)) {
      void jouerBipChrono();
      impactAsync(ImpactFeedbackStyle.Heavy).catch(() => {});
    }
    avant.current = ecoule;
  }, [ecoule, p?.phase, cible]);

  const lancer = () => {
    selectionAsync().catch(() => {});
    dernier.current = '';
    avant.current = 0;
    setDepart(Date.now());
  };
  const arreter = () => {
    if (depart === null) return;
    const q = phaseChronoSerie(depart, Date.now());
    setDepart(null);
    // arrêté pendant le décompte : rien n'est écrit
    if (q.phase === 'tenue' && q.ecoule > 0) onFini(dureeNotee(q.ecoule));
  };

  const enMarche = depart !== null;
  const atteinte = cible !== null && ecoule >= cible;
  const grand = p === null ? (cible ? fmtHorloge(cible) : '0:00') : p.phase === 'decompte' ? String(p.reste) : fmtHorloge(ecoule);
  const sous = p === null
    ? cible ? traduire('Objectif {0}', fmtHorloge(cible)) : traduire('Chronomètre')
    : p.phase === 'decompte' ? traduire('Prépare toi') : atteinte ? traduire('Objectif atteint, continue si tu peux') : cible ? traduire('Objectif {0}', fmtHorloge(cible)) : traduire('Tiens bon');

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8, paddingHorizontal: 2 }}>
      <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
        <Ink size={22} weight="black" color={atteinte ? c.successText : c.ink} style={{ fontVariant: ['tabular-nums'] }}>{grand}</Ink>
        <Ink size={11.5} weight="extraBold" color={c.textSecondary} numberOfLines={1}>{sous}</Ink>
      </View>
      <Pressable
        onPress={enMarche ? arreter : lancer}
        accessibilityRole="button"
        accessibilityLabel={enMarche ? traduire('Arrêter le chronomètre et noter la durée') : traduire('Lancer le chronomètre de la série')}
        style={({ pressed }) => ({ minHeight: 46, minWidth: 120, paddingHorizontal: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: enMarche ? (pressed ? c.border : c.ink) : pressed ? c.primaryPressed : c.primary })}
      >
        <Icon name={enMarche ? 'pause' : 'play'} size={16} color={enMarche ? c.surface : c.onPrimary} strokeWidth={2.8} sticker={false} />
        <Ink size={14} weight="black" color={enMarche ? c.surface : c.onPrimary}>{enMarche ? traduire('Arrêter') : traduire('Lancer')}</Ink>
      </Pressable>
    </View>
  );
}
