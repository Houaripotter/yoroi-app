/**
 * Le bilan du mois en cinq cartes carrées (7 décembre 2026, maquette « Ton mois, sur ta photo »).
 * Faites pour être posées sur une photo : en Transparent ou Ta photo, le texte est blanc avec une ombre.
 * Les mêmes six fonds que les cartes d'une séance (paletteDe dans CartesClassiques.tsx).
 * Données : lib/v2/partage/moisClassique.ts.
 */
import React from 'react';
import { Image, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { fontFamilies } from '@/components/yoroi/fonts';
import { traduire } from '@/lib/i18n/tr';
import { dureeTexte, milliers } from '@/lib/v2/partage/seanceClassique';
import { ecartTexte } from '@/lib/v2/partage/moisClassique';
import type { MoisClassique } from '@/lib/v2/partage/moisClassique';
import { paletteDe } from './CartesClassiques';
import type { FondClassique } from './CartesClassiques';

const BLEU = '#3B8BF6';
const OR = '#F5C518';
const VERT = '#3DDC84';
const ROUGE_DOUX = '#FF8A80';
const LOGO = require('@/assets/logo d\'app/yoroi-logo-detoure.png');

export const CARTES_MOIS = ['calendrier', 'chiffres', 'annee', 'muscles', 'records'] as const;
export type CarteMois = (typeof CARTES_MOIS)[number];

export const NOMS_CARTES_MOIS: Record<CarteMois, string> = {
  calendrier: traduire('Calendrier'),
  chiffres: traduire('Chiffres'),
  annee: traduire('Mon année'),
  muscles: traduire('Muscles'),
  records: traduire('Records'),
};

/** Les cartes du mois qui ont de quoi s'afficher */
export function cartesMoisDisponibles(m: MoisClassique, cacher = false): CarteMois[] {
  return CARTES_MOIS.filter((k) => {
    if (k === 'muscles') return m.groupes.length > 0;
    if (k === 'records') return m.listeRecords.length > 0;
    if (k === 'annee') return !cacher && m.annee12.some((x) => x.volumeKg > 0);
    return true;
  });
}

type P = { m: MoisClassique; carte: CarteMois; taille: number; pseudo: string; fond: FondClassique; photo?: string | null; cacher?: boolean };

export function CarteMoisVue({ m, carte, taille, pseudo, fond, photo, cacher }: P) {
  const k = taille / 360;
  const pal = paletteDe(fond);
  const ombre: TextStyle = pal.ombre ? { textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 } : {};
  const T = (px: number, poids: keyof typeof fontFamilies = 'bold', couleur = pal.encre, extra?: TextStyle): TextStyle => ({ fontFamily: fontFamilies[poids], fontSize: px * k, color: couleur, ...ombre, ...extra });
  const hausse = fond === 'clair' ? '#12924A' : VERT;
  const titreMois = m.nom.charAt(0).toUpperCase() + m.nom.slice(1);

  const Surtitre = ({ t }: { t: string }) => <Text style={T(12, 'black', pal.douce, { letterSpacing: 1.6 * k })}>{t.toUpperCase()}</Text>;
  const Pied = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * k }}>
        <Image source={LOGO} style={{ width: 22 * k, height: 22 * k }} resizeMode="contain" />
        <Text style={T(19, 'black', pal.encre, { letterSpacing: 1.5 * k })}>YOROI</Text>
      </View>
      {/* 11 décembre 2026 : le nom choisi dans « Nom sur tes cartes », déjà prêt (@pseudo, prénom, ou rien) */}
      {pseudo ? <Text numberOfLines={1} style={T(15, 'medium', undefined, { flexShrink: 1, marginLeft: 10 * k, textAlign: 'right' })}>{pseudo}</Text> : null}
    </View>
  );

  let corps: React.ReactNode = null;
  if (carte === 'calendrier') {
    const n = m.jours.filter(Boolean).length;
    const cases: (number | null)[] = [...Array.from({ length: m.decalage }, () => null), ...m.jours.map((_, i) => i + 1)];
    const cote = 34 * k;
    corps = (
      <View style={{ flex: 1, gap: 10 * k }}>
        <Surtitre t={`${m.nom} ${m.annee}`} />
        <Text style={T(26, 'black')}>{n > 1 ? traduire('{0} jours d’entraînement', String(n)) : traduire('1 jour d’entraînement')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 * k, width: 7 * cote + 6 * 6 * k, alignSelf: 'center' }}>
          {cases.map((j, i) => {
            const fait = j != null && m.jours[j - 1];
            return (
              <View key={i} style={{ width: cote, height: cote, borderRadius: cote / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: fait ? (fond === 'clair' ? BLEU : '#FFFFFF') : 'transparent', borderWidth: j == null || fait ? 0 : 1.5, borderColor: pal.trait }}>
                {j != null ? <Text style={T(12, fait ? 'black' : 'bold', fait ? (fond === 'clair' ? '#FFFFFF' : '#0E1430') : pal.douce, fait ? { textShadowRadius: 0 } : undefined)}>{j}</Text> : null}
              </View>
            );
          })}
        </View>
      </View>
    );
  } else if (carte === 'chiffres') {
    const Ligne = ({ l, v, e }: { l: string; v: string; e: ReturnType<typeof ecartTexte> }) => (
      <View style={{ width: '50%', paddingVertical: 8 * k }}>
        <Text style={T(13, 'medium', pal.douce)}>{l}</Text>
        <Text style={T(30, 'black')}>{v}</Text>
        {e ? <Text style={T(14, 'extraBold', e.hausse ? hausse : ROUGE_DOUX)}>{e.texte}</Text> : <Text style={T(14, 'medium', pal.douce)}> </Text>}
      </View>
    );
    corps = (
      <View style={{ flex: 1, gap: 4 * k }}>
        <Surtitre t={traduire('{0} · face au mois d’avant', titreMois)} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 * k }}>
          <Ligne l={traduire('Séances')} v={String(m.seances.valeur)} e={ecartTexte(m.seances)} />
          {cacher ? <Ligne l={traduire('Jours actifs')} v={String(m.jours.filter(Boolean).length)} e={null} /> : <Ligne l={traduire('Volume')} v={`${milliers(m.volumeKg.valeur)} kg`} e={ecartTexte(m.volumeKg, true)} />}
          <Ligne l={traduire('Durée')} v={dureeTexte(m.dureeMin.valeur)} e={ecartTexte(m.dureeMin, true)} />
          <Ligne l={traduire('Records')} v={String(m.records.valeur)} e={ecartTexte(m.records)} />
        </View>
      </View>
    );
  } else if (carte === 'annee') {
    const max = Math.max(1, ...m.annee12.map((x) => x.volumeKg));
    const meilleur = m.annee12[11].volumeKg >= max && max > 1;
    corps = (
      <View style={{ flex: 1, gap: 10 * k }}>
        <Surtitre t={traduire('Mes 12 derniers mois')} />
        <Text style={T(24, 'black')}>{traduire('Volume par mois')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 * k, height: 130 * k }}>
          {m.annee12.map((x, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 * k, justifyContent: 'flex-end', height: '100%' }}>
              <View style={{ width: '100%', height: Math.max(3 * k, (x.volumeKg / max) * 108 * k), borderRadius: 4 * k, backgroundColor: i === 11 ? BLEU : pal.trait }} />
              <Text style={T(10, 'bold', pal.douce)}>{x.lettre}</Text>
            </View>
          ))}
        </View>
        {meilleur ? <Text style={T(14, 'extraBold', OR)}>{traduire('{0} : ton meilleur mois', titreMois)}</Text> : null}
      </View>
    );
  } else if (carte === 'muscles') {
    const vus = m.groupes.slice(0, 6);
    const max = Math.max(1, ...vus.map((g) => g.series));
    const total = m.groupes.reduce((n, g) => n + g.series, 0);
    corps = (
      <View style={{ flex: 1, gap: 9 * k }}>
        <Surtitre t={traduire('Ce que j’ai travaillé en {0}', m.nom)} />
        <Text style={T(24, 'black')}>{traduire('{0} séries', String(total))}</Text>
        {vus.map((g) => (
          <View key={g.nom} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * k }}>
            <Text numberOfLines={1} style={T(13, 'extraBold', pal.encre, { width: 92 * k })}>{traduire(g.nom)}</Text>
            <View style={{ flex: 1, height: 12 * k, borderRadius: 6 * k, backgroundColor: pal.trait, overflow: 'hidden' }}>
              <View style={{ width: `${(g.series / max) * 100}%`, height: '100%', borderRadius: 6 * k, backgroundColor: BLEU }} />
            </View>
            <Text style={T(13, 'extraBold', pal.encre, { width: 28 * k, textAlign: 'right' })}>{g.series}</Text>
          </View>
        ))}
      </View>
    );
  } else {
    const vus = m.listeRecords.slice(0, 4);
    const reste = m.listeRecords.length - vus.length;
    corps = (
      <View style={{ flex: 1, gap: 10 * k }}>
        <Surtitre t={traduire('Mes records de {0}', m.nom)} />
        {vus.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 * k }}>
            <View style={{ width: 34 * k, height: 34 * k, borderRadius: 17 * k, backgroundColor: OR, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={T(11, 'black', '#1A1300', { textShadowRadius: 0 })}>PR</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={T(15, 'extraBold')}>{r.exercice}</Text>
              <Text style={T(13, 'medium', pal.douce)}>{cacher ? traduire('Nouvelle charge la plus lourde') : `${r.valeur} ${r.unite}`}</Text>
            </View>
          </View>
        ))}
        {reste > 0 ? <Text style={T(14, 'extraBold', pal.douce)}>{traduire('+ {0} autres', String(reste))}</Text> : null}
      </View>
    );
  }

  return (
    <View style={{ width: taille, height: taille, borderRadius: 34 * k, backgroundColor: pal.fond, padding: 26 * k, overflow: 'hidden', borderWidth: pal.bordure ? 1 : 0, borderColor: fond === 'clair' ? 'rgba(14,20,48,0.08)' : 'rgba(255,255,255,0.08)' }}>
      {pal.degrade ? <LinearGradient colors={pal.degrade} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : null}
      {fond === 'photo' && photo ? (
        <>
          <Image source={{ uri: photo }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
          <LinearGradient colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.55)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        </>
      ) : null}
      {corps}
      <Pied />
    </View>
  );
}
