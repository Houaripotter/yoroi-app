/**
 * Repos par défaut (7 décembre 2026, Houari, d'après les réglages de Hevy) : « Conseillé par YOROI » ou une durée
 * fixe de 15 s à 5 min. Le même bloc sert dans la feuille « Réglages de la séance » (app/seance/muscu.tsx) et dans
 * Réglages, Séances (app/settings/seance.tsx). Stockage unique : lib/v2/seances/reposDefaut.ts.
 */
import React from 'react';
import { Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { Puce, Puces, Titre } from '@/components/yoroi/v2/seance/reglages/ReglagesSeanceSons';
import { traduire } from '@/lib/i18n/tr';
import { selectionAsync } from '@/lib/v2/vibrations';
import { libelleDureeRepos } from '@/lib/v2/seances/reposConseille';
import { dureeFixe, pasReposDefaut, REPOS_DEFAUT_MAX, REPOS_DEFAUT_MIN, REPOS_DEFAUT_PROPOSE, useReposDefaut, type ReposDefaut } from '@/lib/v2/seances/reposDefaut';

/** Le résumé à droite de la ligne « Repos par défaut » */
export function resumeReposDefaut(r: ReposDefaut | null): string {
  const f = r === null ? null : dureeFixe(r);
  return f === null ? traduire('Conseillé par YOROI') : libelleDureeRepos(f);
}

function BoutonPas({ libelle, icone, actif, faire }: { libelle: string; icone: 'minus' | 'plus'; actif: boolean; faire: () => void }) {
  const c = useYoroiTheme().theme.colors;
  return (
    <Pressable
      onPress={() => { if (!actif) return; selectionAsync().catch(() => {}); faire(); }}
      disabled={!actif}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={{ disabled: !actif }}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: pressed ? c.border : c.fillSoft, alignItems: 'center', justifyContent: 'center', opacity: actif ? 1 : 0.4 })}
    >
      <Icon name={icone} size={16} strokeWidth={2.8} sticker={false} />
    </Pressable>
  );
}

export function ReposParDefaut() {
  const c = useYoroiTheme().theme.colors;
  const [r, changer] = useReposDefaut();
  const fixe = r === null ? null : dureeFixe(r);

  return (
    <View style={{ gap: 10 }}>
      <Titre
        texte={traduire('Repos par défaut')}
        aide={traduire('Une durée fixe remplace le repos conseillé. Le repos que tu règles à la main sur un exercice, et celui de ton programme, restent prioritaires.')}
      />
      <Puces>
        <Puce libelle={traduire('Conseillé par YOROI')} on={fixe === null} faire={() => changer('conseille')} />
        <Puce libelle={traduire('Durée fixe')} on={fixe !== null} faire={() => changer(fixe ?? REPOS_DEFAUT_PROPOSE)} />
      </Puces>
      {fixe !== null ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
          <Ink size={15} weight="bold" style={{ flex: 1 }}>{traduire('Durée du repos')}</Ink>
          <BoutonPas libelle={traduire('Moins 15 secondes de repos')} icone="minus" actif={fixe > REPOS_DEFAUT_MIN} faire={() => changer(pasReposDefaut(fixe, -15))} />
          <Ink size={17} weight="black" style={{ minWidth: 72, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{libelleDureeRepos(fixe)}</Ink>
          <BoutonPas libelle={traduire('Plus 15 secondes de repos')} icone="plus" actif={fixe < REPOS_DEFAUT_MAX} faire={() => changer(pasReposDefaut(fixe, 15))} />
        </View>
      ) : (
        <Ink size={12.5} color={c.textMuted}>{traduire('YOROI choisit le repos de chaque exercice selon ton objectif et le mouvement.')}</Ink>
      )}
    </View>
  );
}
