/**
 * 8 décembre 2026 (passe premium, « contenu vrai ») : l'en-tête d'une publication de séance.
 * Grande carte orange de la séance (comme INRO) : le sport, le titre, trois grands chiffres bien lisibles,
 * et le badge « Record » quand la séance en a battu. Pas de texte brut en liste.
 * Le lecteur d'écran lit tout en une phrase.
 */
import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ink } from '@/components/yoroi/v2/Ink';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { getSportName } from '@/lib/sports';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { enTeteSeance } from '@/lib/v2/social/enTeteSeance';
import type { ResumePublication } from '@/lib/v2/social/fil';

const DEGRADE_SEANCE: [string, string] = ['#B4532A', '#F28C1B'];

function nomSport(id: string): string {
  try {
    return getSportName(id);
  } catch {
    return id;
  }
}

export function EnTeteSeancePub({ resume }: { resume: ResumePublication }) {
  const e = enTeteSeance(resume, nomSport);
  return (
    <LinearGradient
      colors={DEGRADE_SEANCE}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 20, padding: 18, gap: 12, overflow: 'hidden' }}
    >
      <View accessible accessibilityLabel={e.phrase} style={{ gap: 12 }}>
        <View style={{ paddingRight: 78, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Ink size={10.5} weight="black" color="rgba(255,255,255,0.92)" style={{ letterSpacing: 1 }}>
              {e.sport ? `${traduire('SÉANCE YOROI')} · ${e.sport.toLocaleUpperCase()}` : traduire('SÉANCE YOROI')}
            </Ink>
            {e.records ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, minHeight: 22, borderRadius: 999, backgroundColor: '#FFFFFF' }}>
                <StickerSinon nom="records" taille={16} />
                <Ink size={11} weight="black" color="#B4532A">
                  {e.records > 1 ? traduire('{0} records', e.records) : traduire('Record')}
                </Ink>
              </View>
            ) : null}
          </View>
          <Ink size={24} weight="black" tight color="#FFFFFF" numberOfLines={2}>
            {e.titre}
          </Ink>
          {e.record ? (
            <Ink size={13} weight="extraBold" color="rgba(255,255,255,0.95)" numberOfLines={1}>
              {e.record}
            </Ink>
          ) : null}
        </View>
        {e.chiffres.length ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {e.chiffres.map((c) => (
              <View key={c.libelle} style={{ flex: 1, minWidth: 0, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,0.18)' }}>
                <Ink size={19} weight="black" color="#FFFFFF" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                  {c.valeur}
                </Ink>
                <Ink size={11.5} weight="bold" color="rgba(255,255,255,0.9)" numberOfLines={1}>
                  {c.libelle}
                </Ink>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', right: 6, top: 6 }}>
        <StickerSinon nom={e.records ? 'trophee' : 'force_eclair'} taille={78} />
      </View>
    </LinearGradient>
  );
}

/** Pour la grille du profil : « 2 records » ou rien */
export function texteRecords(n: number | undefined): string | null {
  const v = Math.max(0, Math.round(Number(n ?? 0)) || 0);
  return v ? traduirePluriel(v, v > 1, '{0} record', '{0} records', v) : null;
}
