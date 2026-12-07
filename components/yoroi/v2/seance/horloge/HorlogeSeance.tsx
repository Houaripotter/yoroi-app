/**
 * « Horloge » de la séance (7 décembre 2026, Houari, d'après Hevy) : une feuille avec un minuteur libre (moins ou
 * plus 15 s, ton son de fin de repos à la fin) et un chronomètre. Indépendante du minuteur de repos de la séance
 * (RestBar.tsx), qui continue comme avant. Les sons suivent tes réglages et l'interrupteur général des sons.
 * L'état reste tant que l'écran de la séance est ouvert, même feuille fermée. Logique : lib/v2/seance/horloge.ts.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { Sheet } from '@/components/yoroi/v2/seance/Sheet';
import { Puce, Puces } from '@/components/yoroi/v2/seance/reglages/ReglagesSeanceSons';
import { useNow } from '@/lib/v2/seance/useNow';
import {
  CHRONO_ZERO, chronoEcoule, chronoLancer, chronoPause, fmtHorloge, MINUTEUR_DEPART, MINUTEUR_PAS, minuteurAjuster, minuteurFini, minuteurLancer, minuteurPause,
  minuteurReste, minuteurTourne, type Chronometre, type Minuteur,
} from '@/lib/v2/seance/horloge';
import { jouerFinRepos } from '@/lib/v2/sons/jouerSeance';
import { notificationAsync, NotificationFeedbackType, selectionAsync } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';

export type EtatHorloge = { onglet: 'minuteur' | 'chrono'; minuteur: Minuteur; chrono: Chronometre };
export const HORLOGE_DEPART: EtatHorloge = { onglet: 'minuteur', minuteur: MINUTEUR_DEPART, chrono: CHRONO_ZERO };

function Rond({ icone, libelle, faire, taille = 52 }: { icone: 'minus' | 'plus'; libelle: string; faire: () => void; taille?: number }) {
  const c = useYoroiTheme().theme.colors;
  return (
    <Pressable
      onPress={() => { selectionAsync().catch(() => {}); faire(); }}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({ width: taille, height: taille, borderRadius: taille / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.border : c.fillSoft })}
    >
      <Icon name={icone} size={18} strokeWidth={2.8} sticker={false} />
      <Ink size={10} weight="black" color={c.textSecondary}>{traduire('15 s')}</Ink>
    </Pressable>
  );
}

function Bouton({ libelle, principal, faire }: { libelle: string; principal?: boolean; faire: () => void }) {
  const c = useYoroiTheme().theme.colors;
  return (
    <Pressable
      onPress={() => { selectionAsync().catch(() => {}); faire(); }}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: principal ? (pressed ? c.primaryPressed : c.primary) : pressed ? c.border : c.fillSoft })}
    >
      <Ink size={15} weight="black" color={principal ? c.onPrimary : c.ink}>{libelle}</Ink>
    </Pressable>
  );
}

/** Le minuteur libre sonne à la fin, même feuille fermée : ce petit composant reste monté avec l'écran */
export function useFinMinuteur(etat: EtatHorloge, setEtat: (f: (e: EtatHorloge) => EtatHorloge) => void): void {
  const tourne = etat.minuteur.finA !== null;
  const maintenant = useNow(500, tourne);
  const sonne = useRef(false);
  useEffect(() => {
    if (!tourne) { sonne.current = false; return; }
    if (sonne.current || minuteurReste(etat.minuteur, maintenant) > 0) return;
    sonne.current = true;
    void jouerFinRepos();
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    // 7 décembre 2026 (relecture) : retour sur la dernière durée réglée, pour que « Lancer » reparte dessus
    setEtat((e) => ({ ...e, minuteur: minuteurFini(e.minuteur) }));
  }, [maintenant, tourne]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function HorlogeSeance({ visible, onClose, etat, setEtat }: { visible: boolean; onClose: () => void; etat: EtatHorloge; setEtat: (f: (e: EtatHorloge) => EtatHorloge) => void }) {
  const c = useYoroiTheme().theme.colors;
  const actif = visible && (etat.minuteur.finA !== null || etat.chrono.departA !== null);
  const maintenant = useNow(250, actif);
  const [, forcer] = useState(0);
  const now = () => { forcer((x) => x + 1); return Date.now(); };

  const m = etat.minuteur;
  const ch = etat.chrono;
  const tourne = minuteurTourne(m, maintenant);
  const reste = minuteurReste(m, maintenant);
  const ecoule = chronoEcoule(ch, maintenant);

  return (
    <Sheet visible={visible} onClose={onClose} title={traduire('Horloge')}>
      <View style={{ gap: 14 }}>
        <Puces>
          <Puce libelle={traduire('Minuteur')} on={etat.onglet === 'minuteur'} faire={() => setEtat((e) => ({ ...e, onglet: 'minuteur' }))} />
          <Puce libelle={traduire('Chronomètre')} on={etat.onglet === 'chrono'} faire={() => setEtat((e) => ({ ...e, onglet: 'chrono' }))} />
        </Puces>

        {etat.onglet === 'minuteur' ? (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <Rond icone="minus" libelle={traduire('Moins 15 secondes')} faire={() => { const t = now(); setEtat((e) => ({ ...e, minuteur: minuteurAjuster(e.minuteur, -MINUTEUR_PAS, t) })); }} />
              <Ink size={52} weight="black" style={{ minWidth: 150, textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityLiveRegion="polite">{fmtHorloge(reste)}</Ink>
              <Rond icone="plus" libelle={traduire('Plus 15 secondes')} faire={() => { const t = now(); setEtat((e) => ({ ...e, minuteur: minuteurAjuster(e.minuteur, MINUTEUR_PAS, t) })); }} />
            </View>
            <Ink size={12.5} color={c.textMuted} style={{ textAlign: 'center' }}>{traduire('Ton son de fin de repos sonne à la fin. Le minuteur de repos de la séance continue à part.')}</Ink>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Bouton libelle={traduire('Remettre')} faire={() => setEtat((e) => ({ ...e, minuteur: MINUTEUR_DEPART }))} />
              <Bouton
                libelle={tourne ? traduire('Pause') : traduire('Lancer')}
                principal
                faire={() => { const t = now(); setEtat((e) => ({ ...e, minuteur: tourne ? minuteurPause(e.minuteur, t) : minuteurLancer(e.minuteur, t) })); }}
              />
            </View>
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            <Ink size={52} weight="black" style={{ textAlign: 'center', fontVariant: ['tabular-nums'] }} accessibilityLiveRegion="polite">{fmtHorloge(ecoule)}</Ink>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Bouton libelle={traduire('Remettre à zéro')} faire={() => setEtat((e) => ({ ...e, chrono: CHRONO_ZERO }))} />
              <Bouton
                libelle={ch.departA !== null ? traduire('Pause') : ecoule > 0 ? traduire('Reprendre') : traduire('Lancer')}
                principal
                faire={() => { const t = now(); setEtat((e) => ({ ...e, chrono: e.chrono.departA !== null ? chronoPause(e.chrono, t) : chronoLancer(e.chrono, t) })); }}
              />
            </View>
          </View>
        )}
      </View>
    </Sheet>
  );
}
