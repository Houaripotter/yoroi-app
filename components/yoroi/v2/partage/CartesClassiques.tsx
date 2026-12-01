/**
 * Les cartes de partage classiques d'une séance de musculation (1er décembre 2026). Fond bleu nuit, chiffres
 * blancs, accents bleus, logo YOROI et pseudo en bas : la forme que les sportifs connaissent déjà.
 * Neuf cartes : muscles, liste courte, chiffres, radar, liste complète, semaine, équivalent, record, grille.
 * Chaque carte est une vue carrée capturée telle quelle (lib/v2/partage/capture.ts).
 */
import React from 'react';
import { Image, Text, View } from 'react-native';
import type { ImageSourcePropType, TextStyle } from 'react-native';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { fontFamilies } from '@/components/yoroi/fonts';
import { traduire } from '@/lib/i18n/tr';
import { equivalentPoids, phraseEquivalent } from '@/lib/v2/seance/equivalentPoids';
import type { ObjetPoids } from '@/lib/v2/seance/equivalentPoids';
import { dureeTexte, GROUPES_RADAR, milliers } from '@/lib/v2/partage/seanceClassique';
import type { SeanceClassique } from '@/lib/v2/partage/seanceClassique';
import type { ZoneId } from '@/lib/v2/programmes/zones';

export type FondClassique = 'nuit' | 'noir' | 'transparent';
const FONDS: Record<FondClassique, string> = { nuit: '#020A1C', noir: '#000000', transparent: 'transparent' };
const BLEU = '#3B8BF6';
const OR = '#F5C518';
const GRIS = 'rgba(255,255,255,0.62)';
const LOGO = require('@/assets/logo d\'app/yoroi-logo-detoure.png');

const CORPS: Record<'face' | 'dos', ImageSourcePropType> = {
  face: require('@/assets/avatars/app/muscles/face.webp'),
  dos: require('@/assets/avatars/app/muscles/dos.webp'),
};
const CALQUES: Record<'face' | 'dos', Partial<Record<ZoneId, ImageSourcePropType>>> = {
  face: {
    trapezes: require('@/assets/avatars/app/muscles/calques/face_trapezes.webp'),
    epaules: require('@/assets/avatars/app/muscles/calques/face_epaules.webp'),
    pectoraux: require('@/assets/avatars/app/muscles/calques/face_pectoraux.webp'),
    bras: require('@/assets/avatars/app/muscles/calques/face_bras.webp'),
    avantbras: require('@/assets/avatars/app/muscles/calques/face_avantbras.webp'),
    abdos: require('@/assets/avatars/app/muscles/calques/face_abdos.webp'),
    quadriceps: require('@/assets/avatars/app/muscles/calques/face_quadriceps.webp'),
    mollets: require('@/assets/avatars/app/muscles/calques/face_mollets.webp'),
  },
  dos: {
    trapezes: require('@/assets/avatars/app/muscles/calques/dos_trapezes.webp'),
    dos: require('@/assets/avatars/app/muscles/calques/dos_dos.webp'),
    epaules: require('@/assets/avatars/app/muscles/calques/dos_epaules.webp'),
    bras: require('@/assets/avatars/app/muscles/calques/dos_bras.webp'),
    avantbras: require('@/assets/avatars/app/muscles/calques/dos_avantbras.webp'),
    fessiers: require('@/assets/avatars/app/muscles/calques/dos_fessiers.webp'),
    quadriceps: require('@/assets/avatars/app/muscles/calques/dos_quadriceps.webp'),
    ischios: require('@/assets/avatars/app/muscles/calques/dos_ischios.webp'),
    mollets: require('@/assets/avatars/app/muscles/calques/dos_mollets.webp'),
  },
};

const EMOJI: Record<ObjetPoids, string> = { gorille: '🦍', moto: '🏍️', cheval: '🐎', voiture: '🚗', rhinoceros: '🦏', elephant: '🐘', bus: '🚌', avion: '✈️' };

export const CARTES_CLASSIQUES = ['muscles', 'liste', 'chiffres', 'radar', 'complete', 'semaine', 'equivalent', 'record', 'grille'] as const;
export type CarteClassique = (typeof CARTES_CLASSIQUES)[number];

/** Les cartes qui ont de quoi s'afficher pour cette séance */
export function cartesDisponibles(s: SeanceClassique): CarteClassique[] {
  return CARTES_CLASSIQUES.filter((k) => {
    if (k === 'muscles' || k === 'radar') return s.zones.length > 0;
    if (k === 'liste' || k === 'complete') return s.exercices.length > 0;
    if (k === 'equivalent') return equivalentPoids(s.volumeKg) != null;
    if (k === 'record') return s.records.length > 0;
    return true;
  });
}

type P = { s: SeanceClassique; carte: CarteClassique; taille: number; pseudo: string; fond: FondClassique };

export function CarteClassiqueVue({ s, carte, taille, pseudo, fond }: P) {
  const k = taille / 360;
  const T = (px: number, poids: keyof typeof fontFamilies = 'bold', couleur = '#fff', extra?: TextStyle): TextStyle => ({ fontFamily: fontFamilies[poids], fontSize: px * k, color: couleur, ...extra });
  const nbRecords = s.records.length;

  const Pied = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * k }}>
        <Image source={LOGO} style={{ width: 22 * k, height: 22 * k }} resizeMode="contain" />
        <Text style={T(19, 'black', '#fff', { letterSpacing: 1.5 * k })}>YOROI</Text>
      </View>
      {pseudo ? <Text style={T(15, 'medium')}>@{pseudo}</Text> : null}
    </View>
  );
  const Medaille = ({ t = 18 }: { t?: number }) => (
    <View style={{ width: t * k, height: t * k, borderRadius: t * k, backgroundColor: OR, marginLeft: 4 * k }} />
  );
  const Stat = ({ v, l, record, grand, centre }: { v: string; l: string; record?: boolean; grand?: boolean; centre?: boolean }) => (
    <View style={{ alignItems: centre ? 'center' : 'flex-start' }}>
      {!grand ? <Text style={T(12, 'medium', '#fff')}>{l}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={T(grand ? 30 : 17, 'extraBold')}>{v}</Text>
        {record ? <Medaille t={grand ? 22 : 15} /> : null}
      </View>
      {grand ? <Text style={T(13, 'medium', GRIS)}>{l}</Text> : null}
    </View>
  );
  const Trois = () => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
      <Stat v={dureeTexte(s.dureeMin)} l={traduire('Durée')} centre />
      <Stat v={`${milliers(s.volumeKg)} kg`} l={traduire('Volume')} centre />
      <Stat v={String(nbRecords)} l={traduire('Records')} record centre />
    </View>
  );
  const Corps = ({ h }: { h: number }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 * k }}>
      {(['face', 'dos'] as const).map((v) => (
        <View key={v} style={{ width: h * k * 0.4545, height: h * k }}>
          <Image source={CORPS[v]} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="contain" />
          {s.zones.map((z) => {
            const src = CALQUES[v][z];
            return src ? <Image key={z} source={src} style={{ position: 'absolute', width: '100%', height: '100%', tintColor: BLEU }} resizeMode="contain" /> : null;
          })}
        </View>
      ))}
    </View>
  );
  const Liste = ({ max, t = 14 }: { max: number; t?: number }) => {
    const vus = s.exercices.slice(0, max);
    const reste = s.exercices.length - vus.length;
    return (
      <View style={{ gap: 5 * k }}>
        {vus.map((e, i) => (
          <Text key={i} numberOfLines={1} style={T(t, 'medium')}>
            <Text style={T(t, 'extraBold', BLEU)}>{e.series}x  </Text>
            {e.nom}
          </Text>
        ))}
        {reste > 0 ? <Text style={T(t, 'medium')}>{traduire('…et {0} autres exercices', String(reste))}</Text> : null}
      </View>
    );
  };

  let corps: React.ReactNode = null;
  if (carte === 'muscles') {
    corps = (
      <View style={{ flex: 1, gap: 12 * k }}>
        <Text numberOfLines={1} style={T(22, 'extraBold', '#fff', { textAlign: 'center' })}>{s.titre}</Text>
        <Corps h={150} />
        <Trois />
      </View>
    );
  } else if (carte === 'liste') {
    corps = (
      <View style={{ flex: 1, gap: 14 * k }}>
        <Text numberOfLines={1} style={T(24, 'extraBold')}>{s.titre}</Text>
        <View style={{ flexDirection: 'row', gap: 26 * k }}>
          <Stat v={dureeTexte(s.dureeMin)} l={traduire('Durée')} />
          <Stat v={`${milliers(s.volumeKg)} kg`} l={traduire('Volume')} />
          <Stat v={String(nbRecords)} l={traduire('Records')} record />
        </View>
        <Liste max={5} />
      </View>
    );
  } else if (carte === 'chiffres') {
    corps = (
      <View style={{ flex: 1, justifyContent: 'center', gap: 16 * k }}>
        <Stat v={dureeTexte(s.dureeMin)} l={traduire('Durée')} grand centre />
        <Stat v={`${milliers(s.volumeKg)} kg`} l={traduire('Volume')} grand centre />
        <Stat v={String(nbRecords)} l={traduire('Records')} record grand centre />
      </View>
    );
  } else if (carte === 'radar') {
    const R = 92;
    const max = Math.max(1, ...GROUPES_RADAR.map((g) => s.radar[g]));
    const pt = (i: number, r: number) => {
      const a = (-90 + i * 60) * (Math.PI / 180);
      return [130 + r * Math.cos(a), 115 + r * Math.sin(a)];
    };
    const noms: Record<string, string> = { Pectoraux: traduire('Torse'), Dos: traduire('Dos'), 'Épaules': traduire('Épaules'), Bras: traduire('Bras'), Jambes: traduire('Jambes'), Abdos: traduire('Tronc') };
    corps = (
      <View style={{ flex: 1, gap: 6 * k }}>
        <Trois />
        <Svg width={260 * k} height={230 * k} viewBox="0 0 260 230" style={{ alignSelf: 'center' }}>
          {GROUPES_RADAR.map((g, i) => {
            const [x, y] = pt(i, R);
            const [lx, ly] = pt(i, R + 16);
            return (
              <React.Fragment key={g}>
                <Line x1={130} y1={115} x2={x} y2={y} stroke="rgba(255,255,255,0.18)" strokeWidth={1} />
                <SvgText x={lx} y={ly + 4} fill={GRIS} fontSize={11} fontFamily={fontFamilies.medium} textAnchor="middle">{noms[g]}</SvgText>
              </React.Fragment>
            );
          })}
          <Polygon points={GROUPES_RADAR.map((g, i) => pt(i, (R * s.radar[g]) / max).join(',')).join(' ')} fill="rgba(59,139,246,0.28)" stroke={BLEU} strokeWidth={2.5} strokeLinejoin="round" />
          <Circle cx={130} cy={115} r={3} fill={BLEU} />
        </Svg>
      </View>
    );
  } else if (carte === 'complete') {
    corps = (
      <View style={{ flex: 1, flexDirection: 'row', gap: 10 * k }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 10 * k }}>
          <Text numberOfLines={1} style={T(21, 'extraBold')}>{s.titre}</Text>
          <Liste max={8} t={13} />
        </View>
        <View style={{ justifyContent: 'center', gap: 8 * k }}>
          {(['face', 'dos'] as const).map((v) => (
            <View key={v} style={{ width: 52 * k, height: 115 * k }}>
              <Image source={CORPS[v]} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="contain" />
              {s.zones.map((z) => {
                const src = CALQUES[v][z];
                return src ? <Image key={z} source={src} style={{ position: 'absolute', width: '100%', height: '100%', tintColor: BLEU }} resizeMode="contain" /> : null;
              })}
            </View>
          ))}
        </View>
      </View>
    );
  } else if (carte === 'semaine') {
    const n = s.jours.filter((j) => j.fait).length;
    corps = (
      <View style={{ flex: 1, gap: 12 * k }}>
        <Corps h={130} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 10 * k }}>
          {s.jours.map((j, i) => <Text key={i} style={T(14, 'bold', '#fff', { width: 30 * k, textAlign: 'center' })}>{j.lettre}</Text>)}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'rgba(59,139,246,0.14)', borderRadius: 30 * k, paddingVertical: 7 * k, paddingHorizontal: 10 * k }}>
          {s.jours.map((j, i) => (
            <View key={i} style={{ width: 30 * k, height: 30 * k, borderRadius: 15 * k, backgroundColor: j.fait ? BLEU : 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', transform: [{ scale: j.fait ? 1 : 0.45 }] }}>
              {j.fait ? <Text style={T(15, 'black')}>✓</Text> : null}
            </View>
          ))}
        </View>
        <Text style={T(15, 'medium')}>{n > 1 ? traduire('Tu t’es entraîné {0} fois ces 7 derniers jours', String(n)) : traduire('Tu t’es entraîné 1 fois ces 7 derniers jours')}</Text>
      </View>
    );
  } else if (carte === 'equivalent') {
    const e = equivalentPoids(s.volumeKg);
    corps = (
      <View style={{ flex: 1, alignItems: 'center', gap: 4 * k }}>
        <Text style={T(17, 'bold')}>{traduire('Tu as soulevé un total de')}</Text>
        <Text style={T(46, 'black')}>{milliers(s.volumeKg)} kg</Text>
        {e ? <Text style={T(14, 'medium', '#fff', { textAlign: 'center' })}>{phraseEquivalent(e)}</Text> : null}
        {e ? <Text style={{ fontSize: 110 * k, marginTop: 6 * k }}>{EMOJI[e.objet]}</Text> : null}
      </View>
    );
  } else if (carte === 'record') {
    const r = s.records[0];
    corps = r ? (
      <View style={{ flex: 1, justifyContent: 'center', gap: 6 * k }}>
        <View style={{ width: 56 * k, height: 56 * k, borderRadius: 28 * k, backgroundColor: OR, alignItems: 'center', justifyContent: 'center', marginBottom: 6 * k }}>
          <Text style={T(17, 'black', '#1A1300')}>PR</Text>
        </View>
        <Text style={T(46, 'black')}>{r.valeur} {r.unite}</Text>
        <Text numberOfLines={2} style={T(20, 'extraBold')}>{r.exercice}</Text>
        <Text style={T(14, 'medium', GRIS)}>{traduire('Charge la plus lourde')}</Text>
      </View>
    ) : null;
  } else {
    const Case = ({ v, l, record }: { v: string; l: string; record?: boolean }) => (
      <View style={{ width: '50%', paddingVertical: 10 * k }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={T(30, 'extraBold')}>{v}</Text>
          {record ? <Medaille t={22} /> : null}
        </View>
        <Text style={T(14, 'medium', GRIS)}>{l}</Text>
      </View>
    );
    corps = (
      <View style={{ flex: 1, justifyContent: 'center', gap: 8 * k }}>
        <Text numberOfLines={1} style={T(24, 'extraBold')}>{s.titre}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Case v={dureeTexte(s.dureeMin)} l={traduire('Durée')} />
          <Case v={`${milliers(s.volumeKg)} kg`} l={traduire('Volume')} />
          <Case v={String(s.exercices.length)} l={traduire('Exercices')} />
          <Case v={String(nbRecords)} l={traduire('Records')} record />
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: taille, height: taille, borderRadius: 34 * k, backgroundColor: FONDS[fond], padding: 26 * k, overflow: 'hidden', borderWidth: fond === 'transparent' ? 0 : 1, borderColor: 'rgba(255,255,255,0.08)' }}>
      {corps}
      <Pied />
    </View>
  );
}
