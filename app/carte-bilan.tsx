/**
 * Partager ta semaine ou ton mois (6 décembre 2026), Houari : « plusieurs cartes à faire défiler pour choisir celle
 * que je veux, avec mes records et tout ce que je vois sur l'écran Ta semaine ».
 * Ouvert par « Partager ma semaine » (et « Partager mon mois ») de app/bilan-periode.tsx.
 * Paramètres : type=semaine|mois, debut=AAAA-MM-JJ (premier jour de la période).
 *
 * En haut, les modèles défilent (components/yoroi/v2/cartes/bilan/CartesBilan.tsx), la carte du milieu est celle
 * partagée ; le choix revient la fois suivante. Format Story ou Publication 4:5. « Plus de styles » ouvre l'atelier
 * habituel (app/carte.tsx), avec la carte en barres et ta photo.
 * La carte exportée est dessinée à sa vraie taille, derrière l'écran : l'export est net (1080 pixels de large).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon, RoundButton } from '@/components/yoroi/v2/espace/ui';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { CarteBilan, HAUTEUR_CARTE, LARGEUR_CARTE, MODELES_BILAN, modelesPour } from '@/components/yoroi/v2/cartes/bilan/CartesBilan';
import type { DonneesCarteBilan, FormatBilan, ModeleBilan } from '@/components/yoroi/v2/cartes/bilan/CartesBilan';
import { getSportName } from '@/lib/sports';
import { bilanPeriode, periodeDe } from '@/lib/v2/bilan/periode';
import type { BilanPeriode, Periode, TypePeriode } from '@/lib/v2/bilan/periode';
import { chargerDonneesPeriode } from '@/lib/v2/bilan/chargerPeriode';
import type { DonneesPeriode } from '@/lib/v2/bilan/chargerPeriode';
import { fmtMinutes, fmtNum } from '@/lib/v2/seance/format';
import { accordSouleve, durationOf, formatTonnage, todayLocalIso } from '@/lib/v2/trainingWeek';
import { enregistrerCarte, partagerCarte, partagerStory } from '@/lib/v2/cartes/export';
import { lightHaptic } from '@/lib/haptics';
import { logger } from '@/lib/security/logger';
import { LOCALE, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { aTraduire } from '@/lib/i18n/marqueur';

const CLE_MODELE = 'yoroi.carteBilan.modele';
const CLE_FORMAT = 'yoroi.carteBilan.format';

const dateDe = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
const p2 = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

function libellePeriode(p: Periode): string {
  try {
    if (p.type === 'mois') {
      const s = dateDe(p.debut).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
      return s.charAt(0).toUpperCase() + s.slice(1);
    }
    const a = dateDe(p.debut);
    const b = dateDe(p.fin);
    const jm = (d: Date) => d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
    return a.getMonth() === b.getMonth() ? traduire('du {0} au {1}', a.getDate(), jm(b)) : traduire('du {0} au {1}', jm(a), jm(b));
  } catch {
    return `${p.debut} / ${p.fin}`;
  }
}

/** Les barres : les 7 jours de la semaine (minutes), ou les semaines du mois (séances) */
function barresDe(p: Periode, trainings: DonneesPeriode['trainings']): DonneesCarteBilan['barres'] {
  const jourDe = (t: { date: string }) => String(t.date).slice(0, 10);
  if (p.type === 'semaine') {
    return Array.from({ length: 7 }, (_, i) => {
      const d = dateDe(p.debut);
      d.setDate(d.getDate() + i);
      const jour = iso(d);
      const min = trainings.filter((t) => jourDe(t) === jour).reduce((n, t) => n + durationOf(t), 0);
      let label = '';
      try {
        label = d.toLocaleDateString(LOCALE, { weekday: 'narrow' }).toUpperCase();
      } catch {
        label = String(i + 1);
      }
      return { label, valeur: min, texte: min > 0 ? fmtMinutes(min).replace(' h ', 'h') : '' };
    });
  }
  const out: DonneesCarteBilan['barres'] = [];
  const d = dateDe(p.debut);
  let n = 1;
  while (iso(d) <= p.fin) {
    const debut = iso(d);
    const f = new Date(d);
    f.setDate(f.getDate() + 6);
    const fin = iso(f) > p.fin ? p.fin : iso(f);
    const nb = trainings.filter((t) => jourDe(t) >= debut && jourDe(t) <= fin).length;
    out.push({ label: traduire('S{0}', n), valeur: nb, texte: nb > 0 ? String(nb) : '' });
    d.setDate(d.getDate() + 7);
    n += 1;
  }
  return out;
}

/** Les chiffres de la carte, lus dans le même bilan que l'écran Ta semaine */
function donneesCarte(b: BilanPeriode, trainings: DonneesPeriode['trainings'], unite: 'kg' | 'lb'): DonneesCarteBilan {
  const s = b.seances;
  const type = b.periode.type;
  const mot = type === 'semaine' ? traduire('la semaine d’avant') : traduire('le mois d’avant');
  const ecartN = s.nombre - s.nombreAvant;
  const ecart = s.nombreAvant === 0 && s.nombre === 0 ? '' : ecartN === 0 ? traduire('autant que {0}', mot) : traduire('{0} par rapport à {1}', ecartN > 0 ? `+${ecartN}` : `−${-ecartN}`, mot);
  let objectif: DonneesCarteBilan['objectif'] = null;
  const o = b.objectif;
  if (o) {
    if (type === 'semaine') {
      objectif = o.tenu === true
        ? { tenu: true, texte: traduirePluriel(o.parSemaine, o.parSemaine > 1, aTraduire('Objectif de {0} séance tenu'), aTraduire('Objectif de {0} séances tenu'), o.parSemaine) }
        : { tenu: false, texte: traduirePluriel(o.parSemaine, o.parSemaine > 1, aTraduire('Objectif : {0} séance par semaine'), aTraduire('Objectif : {0} séances par semaine'), o.parSemaine) };
    } else if (o.semaines > 0) {
      objectif = { tenu: o.semainesTenues === o.semaines, texte: traduire('Objectif tenu {0} semaines sur {1}', o.semainesTenues, o.semaines) };
    }
  }
  const dans = trainings.filter((t) => {
    const j = String(t.date).slice(0, 10);
    return j >= b.periode.debut && j <= b.periode.fin;
  });
  return {
    type,
    periode: libellePeriode(b.periode),
    seances: s.nombre,
    ecart,
    objectif,
    temps: s.minutes > 0 ? fmtMinutes(s.minutes) : '',
    jours: s.jours,
    kilos: s.tonnage > 0 ? formatTonnage(s.tonnage, unite) : '',
    motKilos: s.tonnage > 0 ? accordSouleve(s.tonnage, unite) : '',
    serie: b.serie,
    sports: s.sports.map((x) => ({ nom: getSportName(x.sport), n: x.nombre })),
    records: b.records.map((r) => ({ nom: r.nom, valeur: r.valeur, ...(r.unite ? { unite: r.unite } : {}), ...(r.avant ? { avant: r.avant } : {}) })),
    barres: barresDe(b.periode, dans),
  };
}

export default function CarteBilanEcran() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const unite = useUnitePoids();
  const params = useLocalSearchParams<{ type?: string; debut?: string }>();
  const type: TypePeriode = params.type === 'mois' ? 'mois' : 'semaine';
  const aujourdhui = todayLocalIso();
  const periode = useMemo(() => periodeDe(type, params.debut && /^\d{4}-\d{2}-\d{2}$/.test(params.debut) ? params.debut : aujourdhui, 0), [type, params.debut, aujourdhui]);

  const [donnees, setDonnees] = useState<DonneesPeriode | null>(null);
  const [modele, setModele] = useState<ModeleBilan>('bilan');
  const [format, setFormat] = useState<FormatBilan>('story');
  const [busy, setBusy] = useState<'story' | 'save' | 'share' | null>(null);
  const [saved, setSaved] = useState(false);
  const refCapture = useRef<View>(null);
  const refDefil = useRef<ScrollView>(null);
  const premierPlacement = useRef(false);

  useEffect(() => {
    chargerDonneesPeriode().then(setDonnees).catch(() => setDonnees({ trainings: [], pesees: [], mesures: [], parSemaine: 0 }));
    AsyncStorage.multiGet([CLE_MODELE, CLE_FORMAT])
      .then((r) => {
        const m = r[0][1] as ModeleBilan | null;
        if (m && MODELES_BILAN.some((x) => x.id === m)) setModele(m);
        if (r[1][1] === 'post' || r[1][1] === 'story') setFormat(r[1][1]);
      })
      .catch(() => {});
  }, []);

  const d = useMemo(() => {
    if (!donnees) return null;
    const b = bilanPeriode({ periode, aujourdhui, ...donnees });
    return donneesCarte(b, donnees.trainings, unite === 'lb' ? 'lb' : 'kg');
  }, [donnees, periode, aujourdhui, unite]);
  const modeles = useMemo(() => (d ? modelesPour(d) : []), [d]);
  const choisi: ModeleBilan = modeles.includes(modele) ? modele : modeles[0] ?? 'bilan';

  // l'apercu : la carte du milieu prend la place laissee par les boutons et les reglages
  const H = HAUTEUR_CARTE[format];
  const hDispo = Math.max(260, height - insets.top - 52 - 300 - insets.bottom);
  const largeurApercu = Math.min(width * 0.66, (hDispo * LARGEUR_CARTE) / H);
  const k = largeurApercu / LARGEUR_CARTE;
  const hApercu = H * k;
  const pas = largeurApercu + 14;
  const marge = (width - largeurApercu) / 2;

  // revient sur le modele choisi la derniere fois
  useEffect(() => {
    if (premierPlacement.current || !modeles.length) return;
    premierPlacement.current = true;
    const i = Math.max(0, modeles.indexOf(choisi));
    requestAnimationFrame(() => refDefil.current?.scrollTo({ x: i * pas, animated: false }));
  }, [modeles, choisi, pas]);

  const auLacher = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / pas);
    const m = modeles[Math.max(0, Math.min(modeles.length - 1, i))];
    if (m && m !== choisi) {
      lightHaptic();
      setModele(m);
      setSaved(false);
      AsyncStorage.setItem(CLE_MODELE, m).catch(() => {});
    }
  };
  const allerA = (i: number) => refDefil.current?.scrollTo({ x: i * pas, animated: true });
  const changerFormat = (f: FormatBilan) => {
    lightHaptic();
    setFormat(f);
    setSaved(false);
    AsyncStorage.setItem(CLE_FORMAT, f).catch(() => {});
  };

  const garde = async (sorte: 'story' | 'save' | 'share', action: () => Promise<boolean>) => {
    if (busy) return;
    setBusy(sorte);
    try {
      const ok = await action();
      if (ok && sorte === 'save') setSaved(true);
    } catch (e) {
      logger.warn('[carte bilan] partage', e);
    } finally {
      setBusy(null);
    }
  };
  const tEnr = useTeinte('menthe');
  const tPart = useTeinte('bleu');
  const tFormat = useTeinte('bleu');
  const moment = type === 'semaine' ? 'semaine' : 'mois';

  const rond = (n: React.ReactNode) => (
    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>{n}</View>
  );
  const ouvrirAtelier = () => router.push((type === 'semaine' ? `/carte?moment=semaine&debut=${periode.debut}` : `/carte?moment=mois&ref=${periode.debut.slice(0, 7)}`) as any);
  const nomChoisi = MODELES_BILAN.find((m) => m.id === choisi)?.nom ?? '';

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* la carte exportee, a sa vraie taille, cachee derriere l'ecran */}
      {d ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          <View ref={refCapture} collapsable={false}>
            <CarteBilan modele={choisi} format={format} d={d} />
          </View>
        </View>
      ) : null}

      <View style={{ flex: 1, backgroundColor: c.background }}>
        <View style={{ paddingTop: insets.top, height: insets.top + 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
          <RoundButton icon="back" label={traduire('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/bilan-periode' as any))} />
          <Ink size={17} weight="extraBold" accessibilityRole="header">{type === 'semaine' ? traduire('Partager ma semaine') : traduire('Partager mon mois')}</Ink>
          <View style={{ width: 44 }} />
        </View>

        {!d ? null : (
          <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
            {/* les modeles, a faire defiler */}
            <ScrollView
              ref={refDefil}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={pas}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: marge, gap: 14, paddingVertical: 10 }}
              onMomentumScrollEnd={auLacher}
              onScrollEndDrag={(e) => {
                if (!e.nativeEvent.velocity || Math.abs(e.nativeEvent.velocity.x) < 0.05) auLacher(e);
              }}
            >
              {modeles.map((m, i) => (
                <Pressable
                  key={m}
                  onPress={() => allerA(i)}
                  accessibilityRole="button"
                  accessibilityLabel={traduire(MODELES_BILAN.find((x) => x.id === m)?.nom ?? '')}
                  accessibilityState={{ selected: m === choisi }}
                  style={{ width: largeurApercu, height: hApercu, borderRadius: 18 * k + 4, overflow: 'hidden', opacity: m === choisi ? 1 : 0.55, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}
                >
                  <View pointerEvents="none" style={{ position: 'absolute', left: (largeurApercu - LARGEUR_CARTE) / 2, top: (hApercu - H) / 2, transform: [{ scale: k }] }}>
                    <CarteBilan modele={m} format={format} d={d} />
                  </View>
                </Pressable>
              ))}
            </ScrollView>

            {/* le nom du modele et les points */}
            <View style={{ alignItems: 'center', gap: 8, marginTop: 4 }}>
              <Ink size={15} weight="black">{traduire(nomChoisi)}</Ink>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {modeles.map((m, i) => (
                  <Pressable key={m} onPress={() => allerA(i)} hitSlop={8} accessibilityRole="button" accessibilityLabel={traduire(MODELES_BILAN.find((x) => x.id === m)?.nom ?? '')}>
                    <View style={{ width: m === choisi ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: m === choisi ? c.accent : c.divider }} />
                  </Pressable>
                ))}
              </View>
              <Ink size={12} color={c.textMuted}>{traduire('Fais glisser pour voir les autres cartes')}</Ink>
            </View>

            {/* le format */}
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 16 }}>
              {(['story', 'post'] as FormatBilan[]).map((f) => {
                const on = format === f;
                return (
                  <Pressable
                    key={f}
                    onPress={() => changerFormat(f)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={({ pressed }) => ({ flex: 1, minHeight: 48, borderRadius: 24, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: on || pressed ? tFormat.fond : c.surface, borderWidth: on ? 2 : 1.5, borderColor: on ? tFormat.texte : c.divider })}
                  >
                    {on ? <Icon name="check" size={18} color={tFormat.texte} /> : null}
                    <Ink size={15} weight="extraBold" color={on ? tFormat.texte : c.ink}>{f === 'story' ? traduire('Story') : traduire('Publication 4:5')}</Ink>
                  </Pressable>
                );
              })}
            </View>

            <Pressable onPress={ouvrirAtelier} accessibilityRole="button" style={({ pressed }) => ({ alignSelf: 'center', marginTop: 14, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Ink size={13.5} weight="bold" color={c.accent}>{traduire('Plus de styles, avec ta photo')}</Ink>
            </Pressable>
          </ScrollView>
        )}

        {d ? (
          <View style={{ paddingTop: 12, paddingBottom: insets.bottom + 14, paddingHorizontal: 16, backgroundColor: c.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, gap: 10 }}>
            <BoutonPrincipal
              onPress={() => garde('story', () => partagerStory(refCapture, format, moment))}
              haptique="none"
              disabled={!!busy}
              accessibilityLabel={traduire('Partager en story')}
              accessibilityHint={traduire('Ouvre le partage de ton téléphone : choisis Instagram, puis Story')}
              label={busy === 'story' ? traduire('Un instant') : traduire('Partager en story')}
              tailleTexte={16}
              lignes={1}
              hauteur={58}
              rayon={29}
              icone={(col) => rond(<Icon name="share" size={22} color={col} />)}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => garde('save', () => enregistrerCarte(refCapture, format))} disabled={!!busy} accessibilityRole="button" accessibilityLabel={traduire('Enregistrer dans la pellicule')} style={({ pressed }) => ({ flex: 1, height: 54, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: tEnr.fond, opacity: pressed ? 0.8 : 1 })}>
                <Icon name={saved ? 'check' : 'download'} size={24} color={tEnr.texte} />
                <Ink size={15} weight="extraBold" color={tEnr.texte}>{busy === 'save' ? traduire('Un instant') : saved ? traduire('Enregistrée') : traduire('Enregistrer')}</Ink>
              </Pressable>
              <Pressable onPress={() => garde('share', () => partagerCarte(refCapture, format, moment))} disabled={!!busy} accessibilityRole="button" accessibilityLabel={traduire('Partager la carte')} style={({ pressed }) => ({ flex: 1, height: 54, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: tPart.fond, opacity: pressed ? 0.8 : 1 })}>
                <Icon name="share" size={24} color={tPart.texte} />
                <Ink size={15} weight="extraBold" color={tPart.texte}>{busy === 'share' ? traduire('Un instant') : traduire('Partager')}</Ink>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}
