/**
 * Cartes du bilan (6 décembre 2026), Houari : « la carte de partage n'est pas terrible, j'aurais voulu qu'elle
 * ressemble à l'écran Ta semaine, avec mes records, et avoir plusieurs cartes à faire défiler pour choisir ».
 *
 * Cinq modèles, tous remplis avec les vrais chiffres de l'écran Ta semaine (ou Ton mois) : rien n'est estimé,
 * un chiffre absent ou à 0 fait disparaître son bloc.
 *  - bilan : le même bloc sombre que l'écran, avec tes records en dessous ;
 *  - records : tes records en or (seulement s'il y en a) ;
 *  - barres : tes jours en barres (ta semaine) ou tes semaines (ton mois) ;
 *  - clair : papier clair, tes chiffres en tuiles ;
 *  - couleur : dégradé vif, le grand chiffre au centre.
 * La carte est dessinée à 360 points de large (1080 pixels à l'export) : Story 360 x 640, Publication 4:5 360 x 450.
 */
import React from 'react';
import { Image, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ink } from '@/components/yoroi/v2/Ink';
import type { InkProps } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seances/Icon';
import type { IconName } from '@/components/yoroi/v2/seances/Icon';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { aTraduire } from '@/lib/i18n/marqueur';

export const LARGEUR_CARTE = 360;
export type FormatBilan = 'story' | 'post';
export const HAUTEUR_CARTE: Record<FormatBilan, number> = { story: 640, post: 450 };

export type ModeleBilan = 'bilan' | 'records' | 'barres' | 'clair' | 'couleur';

export const MODELES_BILAN: { id: ModeleBilan; nom: string }[] = [
  { id: 'bilan', nom: aTraduire('Ton bilan') },
  { id: 'records', nom: aTraduire('Tes records') },
  { id: 'barres', nom: aTraduire('Tes jours') },
  { id: 'clair', nom: 'Clair' },
  { id: 'couleur', nom: 'Couleur' },
];

export type DonneesCarteBilan = {
  type: 'semaine' | 'mois';
  /** « du 30 novembre au 6 décembre », « Décembre 2026 » */
  periode: string;
  seances: number;
  /** « −1 par rapport à la semaine d’avant », ou vide */
  ecart: string;
  /** ligne de l'objectif, ou null sans objectif */
  objectif: { texte: string; tenu: boolean } | null;
  /** « 6 h 53 », vide si 0 */
  temps: string;
  jours: number;
  /** « 39,9 t », vide si 0 */
  kilos: string;
  /** « soulevées », « soulevés » */
  motKilos: string;
  /** semaines d'affilée à l'objectif */
  serie: number;
  sports: { nom: string; n: number }[];
  records: { nom: string; valeur: string; unite?: string; avant?: string }[];
  /** barres : 7 jours (semaine) ou les semaines du mois ; valeur en minutes (semaine) ou en séances (mois) */
  barres: { label: string; valeur: number; texte: string }[];
};

/** Les modèles proposés pour ces chiffres (Tes records seulement s'il y en a) */
export function modelesPour(d: DonneesCarteBilan): ModeleBilan[] {
  return MODELES_BILAN.map((m) => m.id).filter((m) => m !== 'records' || d.records.length > 0);
}

const LOGO = require('@/assets/logo d\'app/yoroi-logo2.png');
const BADGE_APPLE = { image: require('@/assets/images/appstore.png'), ratio: 705 / 222 };
const BADGE_GOOGLE = { image: require('@/assets/images/android.png'), ratio: 705 / 209 };

const OR = '#E2B65C';
const OR_CLAIR = '#F3D58E';

/** Texte de carte : jamais agrandi par le réglage de taille du téléphone (la carte a une taille fixe) */
function T(p: InkProps) {
  return <Ink allowFontScaling={false} {...p} />;
}

// ============================================
// LES PETITS MORCEAUX
// ============================================

function Bande({ sombre = true }: { sombre?: boolean }) {
  const h = 22;
  return (
    <View style={{ height: 54, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', backgroundColor: sombre ? '#12142A' : '#FFFFFF', borderTopWidth: sombre ? 0 : 1, borderColor: '#E7E2D6' }}>
      <Image source={LOGO} style={{ width: 26, height: 26, borderRadius: 6 }} />
      <T size={12} weight="black" color={sombre ? '#FFFFFF' : '#1D2033'} style={{ marginLeft: 8, letterSpacing: 2.2, flex: 1 }}>YOROI</T>
      <Image source={BADGE_APPLE.image} resizeMode="contain" style={{ width: h * BADGE_APPLE.ratio, height: h }} />
      <Image source={BADGE_GOOGLE.image} resizeMode="contain" style={{ width: h * BADGE_GOOGLE.ratio, height: h, marginLeft: 6 }} />
    </View>
  );
}

function Pastille({ texte, fond, couleur, icone }: { texte: string; fond: string; couleur: string; icone?: IconName }) {
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, height: 24, paddingHorizontal: 10, borderRadius: 12, backgroundColor: fond }}>
      {icone ? <Icon name={icone} size={13} color={couleur} sticker={false} /> : null}
      <T size={10.5} weight="black" color={couleur} style={{ letterSpacing: 1 }}>{texte}</T>
    </View>
  );
}

function Puce({ icone, texte, fond, couleur }: { icone: IconName; texte: string; fond: string; couleur: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: fond }}>
      <Icon name={icone} size={15} color={couleur} />
      <T size={12} weight="extraBold" color={couleur}>{texte}</T>
    </View>
  );
}

const motPeriode = (d: DonneesCarteBilan) => (d.type === 'semaine' ? traduire('MA SEMAINE') : traduire('MON MOIS'));
const motSeances = (n: number) => traduirePluriel(n, n > 1, 'séance', 'séances');
const motRecords = (n: number) => traduirePluriel(n, n > 1, '{0} record battu', '{0} records battus', n);
const texteSports = (d: DonneesCarteBilan) => d.sports.map((s) => `${s.nom} ${s.n}`).join(', ');
const valeurRecord = (r: DonneesCarteBilan['records'][number]) => `${r.valeur}${r.unite ? ` ${r.unite}` : ''}`;

/** Les puces de l'écran Ta semaine : temps, jours actifs, kilos, série */
function puces(d: DonneesCarteBilan): { icone: IconName; texte: string }[] {
  const out: { icone: IconName; texte: string }[] = [];
  if (d.temps) out.push({ icone: 'clock', texte: d.temps });
  if (d.jours > 0) out.push({ icone: 'calendar', texte: traduirePluriel(d.jours, d.jours > 1, aTraduire('{0} jour actif'), aTraduire('{0} jours actifs'), d.jours) });
  if (d.kilos) out.push({ icone: 'dumbbell', texte: `${d.kilos} ${d.motKilos}` });
  if (d.serie > 1) out.push({ icone: 'flame', texte: traduire('{0} semaines d’affilée', d.serie) });
  return out;
}

/** Une liste de records limitée à « max », avec « et N autres » */
function ListeRecords({ d, max, couleur, point, valeurCouleur, taille = 13 }: { d: DonneesCarteBilan; max: number; couleur: string; point: string; valeurCouleur: string; taille?: number }) {
  const vus = d.records.slice(0, max);
  const reste = d.records.length - vus.length;
  return (
    <View style={{ gap: 6 }}>
      {vus.map((r, i) => (
        <View key={`${r.nom}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: point }} />
          <T size={taille} weight="bold" color={couleur} numberOfLines={1} style={{ flex: 1 }}>{r.nom}</T>
          <T size={taille} weight="black" color={valeurCouleur}>{valeurRecord(r)}</T>
        </View>
      ))}
      {reste > 0 ? <T size={11.5} weight="bold" color={couleur} style={{ opacity: 0.7, marginLeft: 15 }}>{traduirePluriel(reste, reste > 1, 'et {0} autre', 'et {0} autres', reste)}</T> : null}
    </View>
  );
}

// ============================================
// 1. TON BILAN : comme l'écran Ta semaine
// ============================================

function ModeleBilanSombre({ d, format }: { d: DonneesCarteBilan; format: FormatBilan }) {
  const story = format === 'story';
  const pc = puces(d);
  return (
    <LinearGradient colors={['#353A55', '#23263A', '#15172A']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={{ flex: 1 }}>
      <View style={{ flex: 1, padding: 22, paddingTop: story ? 34 : 22, gap: story ? 14 : 10 }}>
        <View style={{ gap: 6 }}>
          <Pastille texte={motPeriode(d)} fond="rgba(255,255,255,0.12)" couleur="#FFFFFF" icone="calendar" />
          <T size={13} weight="bold" color="rgba(255,255,255,0.75)">{d.periode}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <T size={story ? 96 : 72} weight="black" color="#FFFFFF" tight style={{ lineHeight: story ? 96 : 72, fontVariant: ['tabular-nums'] }}>{String(d.seances)}</T>
          <View style={{ flex: 1, paddingBottom: story ? 12 : 8 }}>
            <T size={22} weight="black" color="#FFFFFF">{motSeances(d.seances)}</T>
            {d.ecart ? <T size={12} weight="medium" color="rgba(255,255,255,0.7)">{d.ecart}</T> : null}
          </View>
        </View>
        {d.objectif ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: d.objectif.tenu ? '#5FB98A' : 'rgba(255,255,255,0.18)' }}>
              <Icon name={d.objectif.tenu ? 'check' : 'target'} size={13} color="#FFFFFF" sticker={false} />
            </View>
            <T size={14} weight="extraBold" color="#FFFFFF" style={{ flex: 1 }}>{d.objectif.texte}</T>
          </View>
        ) : null}
        {pc.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {pc.map((p) => <Puce key={p.icone} icone={p.icone} texte={p.texte} fond="rgba(255,255,255,0.12)" couleur="#FFFFFF" />)}
          </View>
        ) : null}
        {story && d.sports.length > 1 ? <T size={12} weight="medium" color="rgba(255,255,255,0.8)" numberOfLines={2}>{texteSports(d)}</T> : null}
        <View style={{ flex: 1 }} />
        {d.records.length ? (
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 14, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="trophy" size={20} color="#B8862F" />
              <T size={15} weight="black" color="#1D2033">{motRecords(d.records.length)}</T>
            </View>
            <ListeRecords d={d} max={story ? 5 : 1} couleur="#1D2033" point="#C9A040" valeurCouleur="#1D2033" />
          </View>
        ) : null}
      </View>
      <Bande />
    </LinearGradient>
  );
}

// ============================================
// 2. TES RECORDS : en or
// ============================================

function ModeleRecords({ d, format }: { d: DonneesCarteBilan; format: FormatBilan }) {
  const story = format === 'story';
  const max = story ? 5 : 3;
  const vus = d.records.slice(0, max);
  const reste = d.records.length - vus.length;
  return (
    <LinearGradient colors={['#3A2D16', '#17120A', '#0B0906']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1 }}>
      <View style={{ flex: 1, padding: 22, paddingTop: story ? 34 : 22, gap: story ? 16 : 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pastille texte={motPeriode(d)} fond="rgba(226,182,92,0.16)" couleur={OR_CLAIR} icone="trophy" />
          <T size={11.5} weight="bold" color="rgba(243,213,142,0.75)">{d.periode}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: story ? 70 : 56, height: story ? 70 : 56, borderRadius: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(226,182,92,0.15)', borderWidth: 1.5, borderColor: 'rgba(226,182,92,0.5)' }}>
            <Icon name="trophy" size={story ? 40 : 32} color={OR} />
          </View>
          <View style={{ flex: 1 }}>
            <T size={story ? 58 : 46} weight="black" color={OR} tight style={{ lineHeight: story ? 60 : 48 }}>{String(d.records.length)}</T>
            <T size={16} weight="extraBold" color="#FFFFFF">{traduirePluriel(d.records.length, d.records.length > 1, 'record battu', 'records battus')}</T>
          </View>
        </View>
        <View style={{ gap: story ? 8 : 6 }}>
          {vus.map((r, i) => (
            <View key={`${r.nom}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: story ? 9 : 7, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(226,182,92,0.22)' }}>
              <View style={{ flex: 1 }}>
                <T size={13} weight="extraBold" color="#FFFFFF" numberOfLines={1}>{r.nom}</T>
                {r.avant ? <T size={10.5} weight="medium" color="rgba(255,255,255,0.55)">{traduire('avant {0}', r.avant)}</T> : null}
              </View>
              <T size={story ? 20 : 17} weight="black" color={OR}>{r.valeur}</T>
              {r.unite ? <T size={11} weight="extraBold" color={OR_CLAIR}>{r.unite}</T> : null}
            </View>
          ))}
          {reste > 0 ? <T size={12} weight="bold" color="rgba(243,213,142,0.8)" style={{ textAlign: 'center' }}>{traduirePluriel(reste, reste > 1, 'et {0} autre', 'et {0} autres', reste)}</T> : null}
        </View>
        <View style={{ flex: 1 }} />
        <T size={12} weight="bold" color="rgba(255,255,255,0.65)" style={{ textAlign: 'center' }}>
          {[`${d.seances} ${motSeances(d.seances)}`, d.temps, d.kilos ? `${d.kilos} ${d.motKilos}` : ''].filter(Boolean).join('  ·  ')}
        </T>
      </View>
      <Bande />
    </LinearGradient>
  );
}

// ============================================
// 3. TES JOURS : les barres
// ============================================

function Barres({ d, hauteur }: { d: DonneesCarteBilan; hauteur: number }) {
  const max = Math.max(1, ...d.barres.map((b) => b.valeur));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: hauteur }}>
      {d.barres.map((b, i) => {
        const h = b.valeur > 0 ? Math.max(10, ((hauteur - 44) * b.valeur) / max) : 0;
        return (
          <View key={`${b.label}-${i}`} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <T size={9.5} weight="extraBold" color={b.valeur > 0 ? '#1D2033' : '#9AA0B5'} numberOfLines={1}>{b.valeur > 0 ? b.texte : traduire('repos')}</T>
            {b.valeur > 0 ? (
              <View style={{ width: '78%', height: h, borderRadius: 8, backgroundColor: '#2F7BF0' }} />
            ) : (
              <View style={{ width: '78%', height: 26, borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9CEDD' }} />
            )}
            <T size={11} weight="black" color={b.valeur > 0 ? '#1D2033' : '#9AA0B5'}>{b.label}</T>
          </View>
        );
      })}
    </View>
  );
}

function ModeleBarres({ d, format }: { d: DonneesCarteBilan; format: FormatBilan }) {
  const story = format === 'story';
  const tuiles = [
    d.temps ? { v: d.temps, l: traduire('Temps total') } : null,
    d.kilos ? { v: d.kilos, l: traduire('Kilos soulevés') } : null,
    d.jours > 0 ? { v: String(d.jours), l: traduirePluriel(d.jours, d.jours > 1, 'Jour actif', 'Jours actifs') } : null,
  ].filter((x): x is { v: string; l: string } => !!x);
  return (
    <LinearGradient colors={['#18B4E0', '#2F7BF0', '#7348F2', '#D9468E', '#F27A2A']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ flex: 1 }}>
      <View style={{ flex: 1, padding: 20, paddingTop: story ? 30 : 18, gap: story ? 14 : 10 }}>
        <Pastille texte={motPeriode(d)} fond="rgba(255,255,255,0.22)" couleur="#FFFFFF" icone="calendar" />
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 10 }}>
          <Barres d={d} hauteur={story ? 210 : 120} />
        </View>
        <View>
          <T size={11} weight="black" color="rgba(255,255,255,0.85)" style={{ letterSpacing: 1 }}>{d.periode.toUpperCase()}</T>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <T size={story ? 80 : 58} weight="black" color="#FFFFFF" tight style={{ lineHeight: story ? 82 : 60 }}>{String(d.seances)}</T>
            <T size={24} weight="black" color="#FFFFFF" style={{ paddingBottom: story ? 10 : 6 }}>{motSeances(d.seances)}</T>
          </View>
        </View>
        {tuiles.length ? (
          <View style={{ flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden' }}>
            {tuiles.map((t, i) => (
              <View key={t.l} style={{ flex: 1, paddingVertical: 9, paddingHorizontal: 8, borderLeftWidth: i ? 1 : 0, borderColor: '#ECEEF5' }}>
                <T size={18} weight="black" color="#1D2033" numberOfLines={1}>{t.v}</T>
                <T size={10} weight="bold" color="#4A5068" numberOfLines={1}>{t.l}</T>
              </View>
            ))}
          </View>
        ) : null}
        {story && d.records.length ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9 }}>
            <Icon name="trophy" size={20} color={OR} />
            <View style={{ flex: 1 }}>
              <T size={13} weight="black" color="#FFFFFF">{motRecords(d.records.length)}</T>
              <T size={11.5} weight="bold" color="rgba(255,255,255,0.85)" numberOfLines={1}>{`${d.records[0].nom}, ${valeurRecord(d.records[0])}`}</T>
            </View>
          </View>
        ) : null}
      </View>
      <Bande />
    </LinearGradient>
  );
}

// ============================================
// 4. CLAIR : papier, tuiles
// ============================================

function ModeleClair({ d, format }: { d: DonneesCarteBilan; format: FormatBilan }) {
  const story = format === 'story';
  const encre = '#1D2033';
  const doux = '#5B6077';
  const tuiles = [
    { ic: 'calendar' as IconName, v: String(d.seances), l: motSeances(d.seances) },
    d.temps ? { ic: 'clock' as IconName, v: d.temps, l: traduire('au total') } : null,
    d.kilos ? { ic: 'dumbbell' as IconName, v: d.kilos, l: d.motKilos } : null,
    d.jours > 0 ? { ic: 'star' as IconName, v: String(d.jours), l: traduirePluriel(d.jours, d.jours > 1, 'jour actif', 'jours actifs') } : null,
  ].filter((x): x is { ic: IconName; v: string; l: string } => !!x);
  return (
    <View style={{ flex: 1, backgroundColor: '#F6F3EC' }}>
      <View style={{ flex: 1, padding: 22, paddingTop: story ? 34 : 20, gap: story ? 16 : 10 }}>
        <View>
          <T size={11} weight="black" color="#23358F" style={{ letterSpacing: 1.5 }}>{motPeriode(d)}</T>
          <T size={story ? 26 : 22} weight="black" color={encre} tight>{d.periode}</T>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {tuiles.map((t) => (
            <View key={t.l} style={{ width: (LARGEUR_CARTE - 44 - 8) / 2, backgroundColor: '#FFFFFF', borderRadius: 18, padding: story ? 14 : 10, gap: 2, borderWidth: 1, borderColor: '#E7E2D6' }}>
              <Icon name={t.ic} size={story ? 22 : 18} color="#23358F" />
              <T size={story ? 26 : 20} weight="black" color={encre} numberOfLines={1}>{t.v}</T>
              <T size={11.5} weight="bold" color={doux} numberOfLines={1}>{t.l}</T>
            </View>
          ))}
        </View>
        {d.objectif || d.serie > 1 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {d.objectif ? <Icon name={d.objectif.tenu ? 'check' : 'target'} size={16} color={d.objectif.tenu ? '#2E9E6A' : doux} sticker={false} /> : <Icon name="flame" size={16} color="#E8481A" />}
            <T size={12.5} weight="extraBold" color={encre} style={{ flex: 1 }} numberOfLines={1}>
              {[d.objectif?.texte, d.serie > 1 ? traduire('{0} semaines d’affilée', d.serie) : ''].filter(Boolean).join('  ·  ')}
            </T>
          </View>
        ) : null}
        {d.sports.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {d.sports.slice(0, 4).map((s) => (
              <View key={s.nom} style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: 'center', backgroundColor: '#E6EAFB' }}>
                <T size={11.5} weight="extraBold" color="#23358F">{`${s.nom} ${s.n}`}</T>
              </View>
            ))}
          </View>
        ) : null}
        {d.records.length ? (
          <View style={{ gap: 8, borderTopWidth: 1, borderColor: '#E7E2D6', paddingTop: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="trophy" size={18} color="#B8862F" />
              <T size={14} weight="black" color={encre}>{motRecords(d.records.length)}</T>
            </View>
            <ListeRecords d={d} max={story ? 4 : 1} couleur={encre} point="#C9A040" valeurCouleur="#23358F" />
          </View>
        ) : null}
      </View>
      <Bande sombre={false} />
    </View>
  );
}

// ============================================
// 5. COULEUR : le grand chiffre au centre
// ============================================

function ModeleCouleur({ d, format }: { d: DonneesCarteBilan; format: FormatBilan }) {
  const story = format === 'story';
  const pc = puces(d);
  const top = d.records[0];
  return (
    <LinearGradient colors={['#3D9BFF', '#6E3DF5', '#D9468E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <View style={{ flex: 1, padding: 22, paddingTop: story ? 34 : 20, alignItems: 'center', gap: story ? 12 : 8 }}>
        <Pastille texte={motPeriode(d)} fond="rgba(255,255,255,0.2)" couleur="#FFFFFF" icone="calendar" />
        <T size={13} weight="bold" color="rgba(255,255,255,0.9)">{d.periode}</T>
        <View style={{ flex: story ? 0.6 : 0.2 }} />
        <T size={story ? 150 : 96} weight="black" color="#FFFFFF" tight style={{ lineHeight: story ? 150 : 98, textAlign: 'center' }}>{String(d.seances)}</T>
        <T size={story ? 30 : 24} weight="black" color="#FFFFFF" style={{ marginTop: -4 }}>{motSeances(d.seances)}</T>
        {d.objectif?.tenu ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#FFFFFF' }}>
            <Icon name="check" size={14} color="#2E9E6A" sticker={false} />
            <T size={12} weight="black" color="#1D2033">{traduire('Objectif tenu')}</T>
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        {pc.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            {pc.map((p) => <Puce key={p.icone} icone={p.icone} texte={p.texte} fond="rgba(255,255,255,0.2)" couleur="#FFFFFF" />)}
          </View>
        ) : null}
        {d.sports.length > 1 ? <T size={12} weight="bold" color="rgba(255,255,255,0.9)" style={{ textAlign: 'center' }} numberOfLines={2}>{texteSports(d)}</T> : null}
        {story && top ? (
          <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(18,20,42,0.35)', borderRadius: 16, padding: 12 }}>
            <Icon name="trophy" size={24} color={OR} />
            <View style={{ flex: 1 }}>
              <T size={11} weight="black" color={OR_CLAIR} style={{ letterSpacing: 0.8 }}>{d.records.length > 1 ? traduire('{0} RECORDS, DONT', d.records.length) : traduire('NOUVEAU RECORD')}</T>
              <T size={14} weight="black" color="#FFFFFF" numberOfLines={1}>{`${top.nom}, ${valeurRecord(top)}`}</T>
            </View>
          </View>
        ) : null}
      </View>
      <Bande />
    </LinearGradient>
  );
}

// ============================================
// LA CARTE
// ============================================

export function CarteBilan({ modele, format, d, style }: { modele: ModeleBilan; format: FormatBilan; d: DonneesCarteBilan; style?: ViewStyle }) {
  const contenu =
    modele === 'records' ? <ModeleRecords d={d} format={format} />
      : modele === 'barres' ? <ModeleBarres d={d} format={format} />
        : modele === 'clair' ? <ModeleClair d={d} format={format} />
          : modele === 'couleur' ? <ModeleCouleur d={d} format={format} />
            : <ModeleBilanSombre d={d} format={format} />;
  return (
    <View collapsable={false} style={[{ width: LARGEUR_CARTE, height: HAUTEUR_CARTE[format], overflow: 'hidden', backgroundColor: '#12142A' }, style]}>
      {contenu}
    </View>
  );
}

export default CarteBilan;
