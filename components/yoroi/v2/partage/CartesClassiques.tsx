/**
 * Les cartes de partage classiques d'une séance de musculation (1er décembre 2026). Fond bleu nuit, chiffres
 * blancs, accents bleus, logo YOROI et pseudo en bas : la forme que les sportifs connaissent déjà.
 * Neuf cartes : muscles, liste courte, chiffres, radar, liste complète, semaine, équivalent, record, grille.
 * Chaque carte est une vue carrée capturée telle quelle (lib/v2/partage/capture.ts).
 */
import React from 'react';
import { Image, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { ImageSourcePropType, TextStyle } from 'react-native';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { fontFamilies } from '@/components/yoroi/fonts';
import { traduire } from '@/lib/i18n/tr';
import { equivalentPoids, phraseEquivalent } from '@/lib/v2/seance/equivalentPoids';
import type { ObjetPoids } from '@/lib/v2/seance/equivalentPoids';
import { dureeTexte, GROUPES_RADAR, milliers } from '@/lib/v2/partage/seanceClassique';
import { texteSerie } from '@/lib/v2/partage/toutesCartes';
import type { SeanceClassique } from '@/lib/v2/partage/seanceClassique';
import type { ZoneId } from '@/lib/v2/programmes/zones';

// 7 décembre 2026 (maquette « Partager ta séance, comme Hevy en mieux ») : six fonds. Clair écrit en encre
// foncée ; Ta photo pose la carte sur une photo choisie, avec un voile en bas pour que le texte se lise.
export type FondClassique = 'nuit' | 'noir' | 'clair' | 'couleur' | 'transparent' | 'photo';
export const ORDRE_FONDS: FondClassique[] = ['photo', 'transparent', 'clair', 'nuit', 'noir', 'couleur'];
export const NOMS_FONDS: Record<FondClassique, string> = {
  photo: traduire('Ta photo'),
  transparent: traduire('Transparent'),
  clair: traduire('Clair'),
  nuit: traduire('Nuit'),
  noir: traduire('Noir'),
  couleur: traduire('Couleur'),
};
export type Palette = { fond: string; degrade?: [string, string]; encre: string; douce: string; trait: string; bordure: boolean; ombre: boolean };
export function paletteDe(f: FondClassique): Palette {
  const blanc = { encre: '#FFFFFF', douce: 'rgba(255,255,255,0.62)', trait: 'rgba(255,255,255,0.18)' };
  if (f === 'clair') return { fond: '#FFFFFF', encre: '#0E1430', douce: 'rgba(14,20,48,0.6)', trait: 'rgba(14,20,48,0.14)', bordure: true, ombre: false };
  if (f === 'noir') return { fond: '#000000', ...blanc, bordure: true, ombre: false };
  if (f === 'couleur') return { fond: '#B4532A', degrade: ['#B4532A', '#F28C1B'], ...blanc, douce: 'rgba(255,255,255,0.82)', bordure: false, ombre: false };
  if (f === 'transparent') return { fond: 'transparent', ...blanc, douce: 'rgba(255,255,255,0.85)', bordure: false, ombre: true };
  if (f === 'photo') return { fond: '#20263F', ...blanc, douce: 'rgba(255,255,255,0.85)', bordure: false, ombre: true };
  return { fond: '#020A1C', ...blanc, bordure: true, ombre: false };
}
const BLEU = '#3B8BF6';
const OR = '#F5C518';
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

/**
 * Les illustrations de l'app pour l'équivalent en objets, mêmes autocollants que le reste de l'app.
 * 11 décembre 2026 (Houari : « plus aucun emoji sur une carte ») : seuls ces objets sont proposés
 * (OBJETS_ILLUSTRES, lib/v2/seance/equivalentPoids.ts). Pour en brancher un nouveau : son image ici et son id là-bas.
 */
export const ILLUSTRATION: Partial<Record<ObjetPoids, ImageSourcePropType>> = {
  loup: require('@/assets/stickers/loup.webp'),
  panda: require('@/assets/stickers/panda.webp'),
  gorille: require('@/assets/stickers/gorille.webp'),
  moto: require('@/assets/stickers/objet_moto.webp'),
  cheval: require('@/assets/stickers/objet_cheval.webp'),
  voiture: require('@/assets/stickers/objet_voiture.webp'),
  hippopotame: require('@/assets/stickers/hippopotame.webp'),
  helicoptere: require('@/assets/stickers/objet_helicoptere.webp'),
  rhinoceros: require('@/assets/stickers/rhinoceros.webp'),
  ambulance: require('@/assets/stickers/objet_ambulance.webp'),
  elephant: require('@/assets/stickers/elephant.webp'),
  trex: require('@/assets/stickers/trex.webp'),
  bus: require('@/assets/stickers/bus.webp'),
  baleine: require('@/assets/stickers/baleine.webp'),
  avion: require('@/assets/stickers/objet_avion.webp'),
};

export const CARTES_CLASSIQUES = ['muscles', 'liste', 'chiffres', 'radar', 'complete', 'semaine', 'equivalent', 'record', 'grille'] as const;
export type CarteClassique = (typeof CARTES_CLASSIQUES)[number];

/** Les cartes qui ont de quoi s'afficher pour cette séance (sans l'équivalent quand les charges sont cachées) */
export function cartesDisponibles(s: SeanceClassique, cacher = false): CarteClassique[] {
  return CARTES_CLASSIQUES.filter((k) => {
    if (cacher && k === 'equivalent') return false;
    if (k === 'muscles' || k === 'radar') return s.zones.length > 0;
    if (k === 'liste' || k === 'complete') return s.exercices.length > 0;
    if (k === 'equivalent') return equivalentPoids(s.volumeKg) != null;
    if (k === 'record') return s.records.length > 0;
    return true;
  });
}

/** Noms courts des cartes, pour la rangée de vignettes */
export const NOMS_CARTES: Record<CarteClassique, string> = {
  muscles: traduire('Muscles'),
  liste: traduire('Exercices'),
  chiffres: traduire('Chiffres'),
  radar: traduire('Radar'),
  complete: traduire('Complète'),
  semaine: traduire('Semaine'),
  equivalent: traduire('Équivalent'),
  record: traduire('Record'),
  grille: traduire('Grille'),
};

/**
 * fond : un des six fonds ; photo : l'image derrière la carte quand le fond est « Ta photo ».
 * cacher : « Cacher mes charges », le volume devient le nombre de séries et le record ne montre plus le poids.
 */
type P = { s: SeanceClassique; carte: CarteClassique; taille: number; pseudo: string; fond: FondClassique; photo?: string | null; cacher?: boolean };

export function CarteClassiqueVue({ s, carte, taille, pseudo, fond, photo, cacher }: P) {
  const k = taille / 360;
  const pal = paletteDe(fond);
  const ENCRE = pal.encre;
  const GRIS = pal.douce;
  const ombre: TextStyle = pal.ombre ? { textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 } : {};
  const T = (px: number, poids: keyof typeof fontFamilies = 'bold', couleur = ENCRE, extra?: TextStyle): TextStyle => ({ fontFamily: fontFamilies[poids], fontSize: px * k, color: couleur, ...ombre, ...extra });
  const nbRecords = s.records.length;
  const nbSeries = s.exercices.reduce((n, e) => n + e.series, 0);
  // le volume, ou les séries quand les charges sont cachées
  // 7 décembre 2026 (Houari, sur une séance de foot : « 0 kg, 0 records ») : sans charge, ni « 0 kg » ni « 0 record ».
  // Le volume devient tes jours d'entraînement sur 7 jours, et le record le nom du sport.
  const sansCharge = s.volumeKg <= 0;
  const joursActifs = s.jours.filter((j) => j.fait).length;
  const vol = cacher && !sansCharge ? { v: String(nbSeries), l: traduire('Séries') } : sansCharge ? { v: `${joursActifs}/7`, l: traduire('Jours actifs') } : { v: `${milliers(s.volumeKg)} kg`, l: traduire('Volume') };
  const rec = sansCharge && nbRecords === 0 ? { v: s.titre, l: traduire('Sport'), record: false } : { v: String(nbRecords), l: traduire('Records'), record: true };

  const Pied = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * k }}>
        <Image source={LOGO} style={{ width: 22 * k, height: 22 * k }} resizeMode="contain" />
        <Text style={T(19, 'black', ENCRE, { letterSpacing: 1.5 * k })}>YOROI</Text>
      </View>
      {/* 11 décembre 2026 : le nom choisi dans « Nom sur tes cartes », déjà prêt (@pseudo, prénom, ou rien) */}
      {pseudo ? <Text numberOfLines={1} style={T(15, 'medium', undefined, { flexShrink: 1, marginLeft: 10 * k, textAlign: 'right' })}>{pseudo}</Text> : null}
    </View>
  );
  const Medaille = ({ t = 18 }: { t?: number }) => (
    <View style={{ width: t * k, height: t * k, borderRadius: t * k, backgroundColor: OR, marginLeft: 4 * k }} />
  );
  const Stat = ({ v, l, record, grand, centre }: { v: string; l: string; record?: boolean; grand?: boolean; centre?: boolean }) => (
    <View style={{ alignItems: centre ? 'center' : 'flex-start' }}>
      {!grand ? <Text style={T(12, 'medium', ENCRE)}>{l}</Text> : null}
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
      <Stat v={vol.v} l={vol.l} centre />
      <Stat v={rec.v} l={rec.l} record={rec.record} centre />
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
        {/* 8 décembre 2026 (comme Hevy) : la meilleure série de chaque exercice à droite, un point or sur un record */}
        {vus.map((e, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * k }}>
            <Text numberOfLines={1} style={T(t, 'medium', ENCRE, { flex: 1 })}>
              <Text style={T(t, 'extraBold', BLEU)}>{e.series}x  </Text>
              {e.nom}
            </Text>
            {e.meilleure ? <Text style={T(t, 'extraBold')}>{texteSerie(e.meilleure, cacher)}</Text> : null}
            {e.record ? <View accessibilityLabel={traduire('Record')} style={{ width: 9 * k, height: 9 * k, borderRadius: 5 * k, backgroundColor: OR }} /> : null}
          </View>
        ))}
        {reste > 0 ? <Text style={T(t, 'medium', GRIS)}>{traduire('…et {0} autres exercices', String(reste))}</Text> : null}
      </View>
    );
  };

  let corps: React.ReactNode = null;
  if (carte === 'muscles') {
    corps = (
      <View style={{ flex: 1, gap: 12 * k }}>
        <Text numberOfLines={1} style={T(22, 'extraBold', ENCRE, { textAlign: 'center' })}>{s.titre}</Text>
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
          <Stat v={vol.v} l={vol.l} />
          <Stat v={rec.v} l={rec.l} record={rec.record} />
        </View>
        <Liste max={5} />
      </View>
    );
  } else if (carte === 'chiffres') {
    corps = (
      <View style={{ flex: 1, justifyContent: 'center', gap: 16 * k }}>
        <Stat v={dureeTexte(s.dureeMin)} l={traduire('Durée')} grand centre />
        <Stat v={vol.v} l={vol.l} grand centre />
        <Stat v={rec.v} l={rec.l} record={rec.record} grand centre />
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
                <Line x1={130} y1={115} x2={x} y2={y} stroke={pal.trait} strokeWidth={1} />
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
        {s.zones.length ? <Corps h={130} /> : <Text numberOfLines={1} style={T(26, 'extraBold')}>{s.titre}</Text>}
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 10 * k }}>
          {s.jours.map((j, i) => <Text key={i} style={T(14, 'bold', ENCRE, { width: 30 * k, textAlign: 'center' })}>{j.lettre}</Text>)}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'rgba(59,139,246,0.14)', borderRadius: 30 * k, paddingVertical: 7 * k, paddingHorizontal: 10 * k }}>
          {s.jours.map((j, i) => (
            <View key={i} style={{ width: 30 * k, height: 30 * k, borderRadius: 15 * k, backgroundColor: j.fait ? BLEU : pal.trait, alignItems: 'center', justifyContent: 'center', transform: [{ scale: j.fait ? 1 : 0.45 }] }}>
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
        {e ? <Text style={T(14, 'medium', ENCRE, { textAlign: 'center' })}>{phraseEquivalent(e)}</Text> : null}
        {e && ILLUSTRATION[e.objet] ? <Image source={ILLUSTRATION[e.objet]!} style={{ width: 130 * k, height: 130 * k, marginTop: 4 * k }} resizeMode="contain" /> : null}
      </View>
    );
  } else if (carte === 'record') {
    const r = s.records[0];
    corps = r ? (
      <View style={{ flex: 1, justifyContent: 'center', gap: 6 * k }}>
        <View style={{ width: 56 * k, height: 56 * k, borderRadius: 28 * k, backgroundColor: OR, alignItems: 'center', justifyContent: 'center', marginBottom: 6 * k }}>
          <Text style={T(17, 'black', '#1A1300')}>PR</Text>
        </View>
        {cacher ? <Text style={T(40, 'black')}>{traduire('Record')}</Text> : <Text style={T(46, 'black')}>{r.valeur} {r.unite}</Text>}
        <Text numberOfLines={2} style={T(20, 'extraBold')}>{r.exercice}</Text>
        <Text style={T(14, 'medium', GRIS)}>{cacher ? traduire('Nouvelle charge la plus lourde') : traduire('Charge la plus lourde')}</Text>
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
          <Case v={vol.v} l={vol.l} />
          {s.exercices.length ? <Case v={String(s.exercices.length)} l={traduire('Exercices')} /> : null}
          {rec.record ? <Case v={rec.v} l={rec.l} record /> : null}
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: taille, height: taille, borderRadius: 34 * k, backgroundColor: pal.fond, padding: 26 * k, overflow: 'hidden', borderWidth: pal.bordure ? 1 : 0, borderColor: fond === 'clair' ? 'rgba(14,20,48,0.08)' : 'rgba(255,255,255,0.08)' }}>
      {pal.degrade ? <LinearGradient colors={pal.degrade} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : null}
      {fond === 'photo' && photo ? (
        <>
          <Image source={{ uri: photo }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
          <LinearGradient colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.6)']} locations={[0, 0.4, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        </>
      ) : null}
      {corps}
      <Pied />
    </View>
  );
}
