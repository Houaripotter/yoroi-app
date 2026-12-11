/**
 * Partager (1er décembre 2026, refait le 7 décembre 2026 d'après la maquette « Partager ta séance, comme Hevy
 * en mieux », validée par Houari : « Oui vas-y, c'est ok pour moi »).
 * Deux onglets : Séance (les cartes d'une séance) et Mois (le bilan du mois, fait pour être posé sur une photo).
 * Les cartes défilent une par une, une rangée de vignettes permet de sauter à une carte. En dessous : six fonds
 * (dont Ta photo), Cacher mes charges, puis Fil YOROI, Partager, Enregistrer, Copier le texte.
 * Paramètres : id (la séance, sinon la dernière), onglet=mois (ouvre le bilan du mois).
 *
 * 8 décembre 2026, soir (Houari : « quand je finis une séance ou que je touche Partager, je veux voir toutes les
 * cartes possibles pour cette séance, au même endroit, rien de caché ») : c'est le seul endroit de partage d'une
 * séance. La fin de séance, le Partager de l'onglet Séances, le détail d'une séance, Mes cartes et l'Accueil y mènent
 * (app/carte.tsx renvoie ici toute carte de séance). Trois parties, dans un seul carrousel :
 *  - Ta séance : les cartes classiques (liste avec la meilleure série, muscles, équivalent en objets...) et les cartes
 *    du moteur de Mes cartes pour cette séance (muscles travaillés, sport avec distance et cardio, parcours GPS) ;
 *  - Tes records : seulement ceux battus pendant cette séance (partie absente sans record) ;
 *  - Autour de ta séance : compteurs, objectifs, paliers de cette séance, puis ta semaine et ton mois.
 * Les dessins sont ceux de Mes cartes (CarteApercu) et des cartes classiques, rien n'est redessiné.
 * Actions comme Instagram : Publier et Story côte à côte, puis Enregistrer et Partager.
 */
import React, { createRef, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter, FlatList, Pressable, ScrollView, Switch, View, useWindowDimensions } from 'react-native';
import type { View as VueRN } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CarteApercu } from '@/components/yoroi/v2/cartes/CarteRendu';
import { useCarte } from '@/components/yoroi/v2/cartes/useCarte';
import { lienEditeur, nomCourt } from '@/components/yoroi/v2/cartes/FeuilleCarte';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { avecProfil, chargerExploit, chargerExploitsSeance, chargerSeance, chargerSemaine } from '@/lib/v2/cartes/charger';
import { chargerPeriode } from '@/lib/v2/cartes/bibliotheque';
import { famillesPour } from '@/lib/v2/cartes/moteur/familles';
import { chiffresParDefaut } from '@/lib/v2/cartes/chiffres';
import { directionEffective } from '@/lib/v2/cartes/directions';
import { lundiIso } from '@/lib/v2/cartes/exploits';
import { capturerHD, enregistrerCarte, partagerCarte } from '@/lib/v2/cartes/export';
import type { CarteData, FamilleMoteur, FormatId, Moment, OptionsCarte } from '@/lib/v2/cartes/types';
import { ORDRE_SECTIONS, planDesCartes } from '@/lib/v2/partage/toutesCartes';
import type { SectionPartage } from '@/lib/v2/partage/toutesCartes';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon, RoundButton } from '@/components/yoroi/v2/espace/ui';
import type { IconName } from '@/components/yoroi/v2/espace/ui';
import { CarteClassiqueVue, cartesDisponibles, NOMS_CARTES, NOMS_FONDS, ORDRE_FONDS } from '@/components/yoroi/v2/partage/CartesClassiques';
import type { FondClassique } from '@/components/yoroi/v2/partage/CartesClassiques';
import { CarteMoisVue, cartesMoisDisponibles, NOMS_CARTES_MOIS } from '@/components/yoroi/v2/partage/CartesMois';
import { chargerSeanceClassique, dureeTexte, milliers } from '@/lib/v2/partage/seanceClassique';
import type { SeanceClassique } from '@/lib/v2/partage/seanceClassique';
import { bilanDuMois, moisAvant } from '@/lib/v2/partage/moisClassique';
import type { MoisClassique } from '@/lib/v2/partage/moisClassique';
import { pickCardPhoto } from '@/lib/v2/partage/capture';
import { partagerTexte } from '@/lib/v2/partage/texte';
import { useCardIdentity } from '@/lib/v2/partage/identity';
import { ecrireChoixNomCarte } from '@/lib/v2/partage/nomCarte';
import type { ChoixNomCarte } from '@/lib/v2/partage/nomCarte';
import { getTrainings } from '@/lib/database';
import type { Training } from '@/lib/database';
import { dedupeTrainings } from '@/lib/v2/seances/dedupe';
import { todayLocalIso } from '@/lib/v2/trainingWeek';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';

const CLE_FOND = 'yoroi.partage.fond';
const CLE_CACHER = 'yoroi.partage.cacher';

type Onglet = 'seance' | 'mois';
/**
 * Une carte du carrousel. format : carre (cartes classiques et du mois) ou story (cartes de Mes cartes, 9:16).
 * data : la carte du moteur (absente pour une carte classique). dessin : la carte à la hauteur demandée.
 */
type Element = { cle: string; nom: string; section: SectionPartage; format: FormatId; data?: CarteData; dessin: (hauteur: number, ref?: React.RefObject<VueRN | null>) => React.ReactNode };

/** Les records : cartes d'exploit de ces types */
const TYPES_RECORD = ['record_charge', 'record_distance', 'record_allure', 'record_rounds'];
/** Charges cachées : ces cartes montrent des kilos soulevés, elles sont retirées */
const TYPES_CHARGE = ['record_charge', 'cumul_tonnage'];

const NOMS_SECTIONS: Record<SectionPartage, string> = {
  seance: traduire('Ta séance'),
  records: traduire('Tes records'),
  autour: traduire('Autour de ta séance'),
};

/** Le nom court d'une carte du moteur pour cette séance, selon sa famille */
function nomFamille(f: FamilleMoteur, d: CarteData): string {
  if (f === 'muscles') return traduire('Muscles travaillés');
  if (f === 'parcours') return traduire('Ton parcours');
  if (f === 'muscu') return traduire('Ta séance');
  return d.titre;
}

/** Ce qui entoure ta séance : compteurs, objectifs et paliers de la séance, son bilan, sa semaine, son mois */
async function chargerAutour(id: number, d: CarteData): Promise<{ records: CarteData[]; autour: CarteData[] }> {
  const exploits = await chargerExploitsSeance(id).catch(() => [] as CarteData[]);
  const records = exploits.filter((c) => TYPES_RECORD.includes(c.exploit?.type ?? ''));
  const autres = exploits.filter((c) => !TYPES_RECORD.includes(c.exploit?.type ?? ''));
  const jour = d.dateIso ?? '';
  const [bilan, semaine, mois] = await Promise.all([
    chargerExploit('bilan', `seance:${id}`, '').catch(() => null),
    /^\d{4}-\d{2}-\d{2}$/.test(jour) ? chargerSemaine(lundiIso(jour)).catch(() => null) : Promise.resolve(null),
    /^\d{4}-\d{2}/.test(jour) ? chargerPeriode('mois', jour.slice(0, 7)).catch(() => null) : Promise.resolve(null),
  ]);
  const vus = new Set<string>();
  const autour = [...autres, bilan, semaine, mois].filter((c): c is CarteData => {
    if (!c || vus.has(c.cle) || !famillesPour(c).length) return false;
    vus.add(c.cle);
    return true;
  });
  return { records: await Promise.all(records.map(async (c) => (await avecProfil(c)) ?? c)), autour: await Promise.all(autour.map(async (c) => (await avecProfil(c)) ?? c)) };
}

export default function PartageSeance() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string; onglet?: string }>();
  const ident = useCardIdentity();
  const [onglet, setOnglet] = useState<Onglet>(params.onglet === 'mois' ? 'mois' : 'seance');
  const [idSeance, setIdSeance] = useState<number>(Number(params.id) || 0);
  const [s, setS] = useState<SeanceClassique | null>(null);
  // 8 décembre 2026 : la même séance pour les cartes de Mes cartes, puis ses records et ce qui l'entoure
  const [dSeance, setDSeance] = useState<CarteData | null>(null);
  const [records, setRecords] = useState<CarteData[]>([]);
  const [autour, setAutour] = useState<CarteData[]>([]);
  const [tous, setTous] = useState<Training[] | null>(null);
  const [mois, setMois] = useState<string>(todayLocalIso().slice(0, 7));
  const [page, setPage] = useState(0);
  const [fond, setFond] = useState<FondClassique>('nuit');
  const [photo, setPhoto] = useState<string | null>(null);
  const [cacher, setCacher] = useState(false);
  const [occupe, setOccupe] = useState<string | null>(null);
  const liste = useRef<FlatList<Element>>(null);
  const vignettes = useRef<ScrollView>(null);
  // le style mémorisé de Mes cartes (couleur, personnage) pour dessiner ses cartes à l'identique
  const k = useCarte(null);
  const tPublier = useTeinte('creme');
  const tStory = useTeinte('lilas');
  const tEnr = useTeinte('menthe');
  const tPart = useTeinte('bleu');
  const taille = Math.min(width - 40, 420);
  // la hauteur de la scène : une carte carrée à sa taille, une carte Story un peu plus haute
  const hauteurScene = Math.round(Math.min(taille * 1.3, 540));

  // les réglages de la dernière fois (le fond Ta photo revient à Nuit : la photo n'est pas gardée)
  useEffect(() => {
    AsyncStorage.multiGet([CLE_FOND, CLE_CACHER])
      .then(([[, f], [, h]]) => {
        if (f && f !== 'photo' && (ORDRE_FONDS as string[]).includes(f)) setFond(f as FondClassique);
        setCacher(h === '1');
      })
      .catch(() => undefined);
  }, []);

  // toutes les séances : la dernière quand aucune n'est donnée, et le bilan des mois
  useEffect(() => {
    getTrainings()
      .then((t) => {
        const l = dedupeTrainings(t ?? []);
        setTous(l);
        if (!idSeance) {
          const derniere = [...l].sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))[0];
          if (derniere?.id) setIdSeance(Number(derniere.id));
        }
        // le mois en cours s'il a déjà une séance, sinon le dernier mois actif
        const ce = todayLocalIso().slice(0, 7);
        if (!l.some((x) => String(x.date ?? '').startsWith(ce))) {
          const dernier = l.map((x) => String(x.date ?? '').slice(0, 7)).filter((x) => /^\d{4}-\d{2}$/.test(x)).sort().pop();
          if (dernier) setMois(dernier);
        }
      })
      .catch((e) => logger.warn('[partage] séances', e));
  }, []);

  useEffect(() => {
    if (!(idSeance > 0)) return;
    let vivant = true;
    void chargerSeanceClassique(idSeance).then((x) => vivant && setS(x)).catch((e) => logger.warn('[partage] séance', e));
    void (async () => {
      try {
        const d = await avecProfil(await chargerSeance(idSeance));
        if (!vivant) return;
        setDSeance(d);
        if (!d) return;
        const r = await chargerAutour(idSeance, d);
        if (!vivant) return;
        setRecords(r.records);
        setAutour(r.autour);
      } catch (e) {
        logger.warn('[partage] cartes de la séance', e);
      }
    })();
    return () => {
      vivant = false;
    };
  }, [idSeance]);

  const bilan: MoisClassique | null = useMemo(() => (tous ? bilanDuMois(tous, mois) : null), [tous, mois]);
  const moisActifs = useMemo(() => new Set((tous ?? []).map((x) => String(x.date ?? '').slice(0, 7))), [tous]);
  // 11 décembre 2026 (Houari) : le nom en bas des cartes suit « Nom sur tes cartes » : prénom, @pseudo ou rien
  const pseudo = ident.nomCarte;
  const prenom = (ident.name || '').trim();
  const choisirNom = (ch: ChoixNomCarte) => {
    if (ch === ident.choixNom) return;
    void ecrireChoixNomCarte(ch).then(() => DeviceEventEmitter.emit('YOROI_PROFILE_CHANGED'));
  };
  const choixNoms: { ch: ChoixNomCarte; label: string }[] = [
    ...(prenom ? [{ ch: 'prenom' as const, label: prenom }] : []),
    ...(ident.pseudo ? [{ ch: 'pseudo' as const, label: `@${ident.pseudo.replace(/^@+/, '')}` }] : []),
    { ch: 'rien', label: traduire('Rien') },
  ];

  // les options d'une carte de Mes cartes : son dessin (B), ou posée sur ta photo (A) quand le fond est Ta photo
  const surPhoto = fond === 'photo' && !!photo;
  const optionsMoteur = (d: CarteData, famille?: FamilleMoteur): OptionsCarte => ({
    ...k.options,
    modele: directionEffective(d, k.options.modele),
    format: 'story',
    fond: surPhoto ? 'photo' : 'couleur',
    sortie: 'story',
    chiffres: d.moment === 'exploit' ? [] : chiffresParDefaut(d, k.options.masque, 4),
    compo: surPhoto ? 'A' : 'B',
    familleMoteur: famille,
  });
  const visuelsMoteur = (d: CarteData) => ({ ...k.visuelsPour(d), ambiance: true, photo: surPhoto ? photo : null });

  const elements: Element[] = useMemo(() => {
    if (onglet === 'mois') {
      if (!bilan) return [];
      return cartesMoisDisponibles(bilan, cacher).map((cle) => ({
        cle,
        nom: NOMS_CARTES_MOIS[cle],
        section: 'autour' as SectionPartage,
        format: 'carre' as FormatId,
        dessin: (h: number) => <CarteMoisVue m={bilan} carte={cle} taille={h} pseudo={pseudo} fond={fond} photo={photo} cacher={cacher} />,
      }));
    }
    const parCle = new Map<string, Element>();
    // la carte Record classique seulement quand Mes cartes n'a pas déjà ce record de charge (pas deux fois le même)
    const recordCharge = records.some((d) => d.exploit?.type === 'record_charge');
    const classiques = s ? cartesDisponibles(s, cacher).filter((x) => !(x === 'record' && recordCharge)) : [];
    for (const cle of classiques) {
      parCle.set(`c:${cle}`, {
        cle: `c:${cle}`,
        nom: NOMS_CARTES[cle],
        section: cle === 'record' ? 'records' : 'seance',
        format: 'carre',
        dessin: (h: number) => <CarteClassiqueVue s={s!} carte={cle} taille={h} pseudo={pseudo} fond={fond} photo={photo} cacher={cacher} />,
      });
    }
    const moteur = (d: CarteData, cle: string, nom: string, section: SectionPartage, famille?: FamilleMoteur): Element => ({
      cle,
      nom,
      section,
      format: 'story',
      data: d,
      dessin: (h: number, ref?: React.RefObject<VueRN | null>) => <CarteApercu ref={ref} largeur={Math.round((h * 360) / 640)} data={d} options={optionsMoteur(d, famille)} visuels={visuelsMoteur(d)} damier={false} />,
    });
    // charges cachées : ni la carte de séance de musculation du moteur, ni les records et cumuls de kilos
    const familles = dSeance ? famillesPour(dSeance).filter((f) => !(cacher && f === 'muscu')) : [];
    for (const f of familles) parCle.set(`m:${f}`, moteur(dSeance!, `m:${f}`, nomFamille(f, dSeance!), 'seance', f));
    const garder = (d: CarteData) => !(cacher && TYPES_CHARGE.includes(d.exploit?.type ?? ''));
    const recs = records.filter(garder);
    for (const d of recs) parCle.set(`x:${d.cle}`, moteur(d, `x:${d.cle}`, nomCourt(d), 'records'));
    const aut = autour.filter(garder);
    for (const d of aut) parCle.set(`x:${d.cle}`, moteur(d, `x:${d.cle}`, d.moment === 'semaine' ? traduire('Ta semaine') : d.moment === 'mois' ? traduire('Ton mois') : nomCourt(d), 'autour'));
    const plan = planDesCartes({
      classiques,
      familles,
      avecExercices: (s?.exercices.length ?? 0) > 0,
      records: recs.map((d) => `x:${d.cle}`),
      autour: aut.map((d) => `x:${d.cle}`),
    });
    return plan.flatMap((p) => p.cles.map((cle) => parCle.get(cle)).filter((e): e is Element => !!e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onglet, s, dSeance, records, autour, bilan, cacher, fond, photo, pseudo, k.options, k.visuelsPour]);

  const refs = useRef<Record<string, React.RefObject<VueRN | null>>>({});
  const refDe = (cle: string) => (refs.current[cle] ??= createRef<VueRN | null>());
  const actuelle = elements[Math.min(page, Math.max(0, elements.length - 1))];
  const refActuelle = () => refDe(`${onglet}-${actuelle?.cle ?? ''}`);

  const aller = (i: number) => {
    setPage(i);
    liste.current?.scrollToIndex({ index: i, animated: true });
  };
  const changerOnglet = (o: Onglet) => {
    if (o === onglet) return;
    setOnglet(o);
    setPage(0);
  };

  const choisirFond = async (f: FondClassique) => {
    if (f === 'photo') {
      const p = await pickCardPhoto('gallery', { square: true });
      if (!p) return;
      setPhoto(p.uri);
    }
    setFond(f);
    AsyncStorage.setItem(CLE_FOND, f).catch(() => undefined);
  };
  const changerCacher = (v: boolean) => {
    setCacher(v);
    setPage(0);
    liste.current?.scrollToOffset({ offset: 0, animated: false });
    AsyncStorage.setItem(CLE_CACHER, v ? '1' : '0').catch(() => undefined);
  };

  const texte = () => {
    if (onglet === 'seance' && s) {
      const lignes = [s.titre, `${traduire('Durée')} : ${dureeTexte(s.dureeMin)}`, ...(cacher ? [] : [`${traduire('Volume')} : ${milliers(s.volumeKg)} kg`]), ...s.exercices.map((e) => `${e.series}x ${e.nom}`)];
      partagerTexte({ source: 'derniere_seance', message: lignes.join('\n'), titre: s.titre });
    } else if (bilan) {
      const lignes = [`${traduire('Mon mois de {0}', bilan.nom)} ${bilan.annee}`, `${traduire('Séances')} : ${bilan.seances.valeur}`, `${traduire('Durée')} : ${dureeTexte(bilan.dureeMin.valeur)}`, ...(cacher ? [] : [`${traduire('Volume')} : ${milliers(bilan.volumeKg.valeur)} kg`]), `${traduire('Records')} : ${bilan.records.valeur}`];
      partagerTexte({ source: 'derniere_seance', message: lignes.join('\n'), titre: traduire('Mon mois') });
    }
  };

  /** La carte affichée, capturée en haute définition (1080 de large) */
  const capturer = async (): Promise<string | null> => {
    if (!actuelle) return null;
    const uri = await capturerHD(refActuelle(), actuelle.format);
    if (!uri) montrerToast(traduire('La carte n’est pas encore prête, réessaie dans une seconde.'), 'erreur');
    return uri;
  };
  const occuper = async (quoi: string, f: () => Promise<unknown>) => {
    if (occupe || !actuelle) return;
    setOccupe(quoi);
    try {
      await f();
    } catch (e) {
      logger.error('[partage] action', e);
      montrerToast(traduire('Impossible de partager la carte.'), 'erreur');
    } finally {
      setOccupe(null);
    }
  };

  // Publier : une carte classique garde son chemin (Publier la redessine, avec ta photo derrière si tu veux) ;
  // une carte de Mes cartes part en image, avec le résumé de la séance pour les cartes de la séance
  const publier = () =>
    occuper('publier', async () => {
      if (!actuelle) return;
      if (onglet === 'seance' && !actuelle.data && actuelle.cle.startsWith('c:')) {
        const q = [`seance=1`, `id=${idSeance}`, `carte=${actuelle.cle.slice(2)}`, `fond=${fond}`, `cacher=${cacher ? 1 : 0}`];
        if (fond === 'photo' && photo) q.push(`photo=${encodeURIComponent(photo)}`);
        router.push(`/publier?${q.join('&')}` as never);
        return;
      }
      const uri = await capturer();
      if (uri) router.push({ pathname: '/publier', params: { image: uri, ...(onglet === 'seance' && actuelle.section === 'seance' ? { joindre: '1' } : {}) } } as never);
    });
  const story = () =>
    occuper('story', async () => {
      const uri = await capturer();
      if (uri) router.push({ pathname: '/story', params: { image: uri } } as never);
    });
  const moment: Moment = actuelle?.data?.moment ?? 'seance';
  const enregistrer = () => occuper('enregistrer', async () => actuelle && (await enregistrerCarte(refActuelle(), actuelle.format)));
  const partager = () => occuper('partager', async () => actuelle && (await partagerCarte(refActuelle(), actuelle.format, moment, undefined, actuelle.data?.exploit?.type)));

  const Pastille = ({ actif, label, onPress }: { actif: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: actif }} accessibilityLabel={label} style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: actif ? c.ink : c.surface, borderWidth: actif ? 0 : 1, borderColor: c.border }}>
      <Ink size={14} weight="extraBold" color={actif ? c.background : c.ink}>{label}</Ink>
    </Pressable>
  );

  // une action en couleur douce (comme le studio de Mes cartes) : grande (Publier, Story) ou petite (Enregistrer, Partager)
  const Action = ({ id, icone, label, onPress, t, grande }: { id: string; icone: IconName; label: string; onPress: () => void; t: { fond: string; texte: string }; grande?: boolean }) => (
    <Pressable
      testID={`partage-${id}`}
      onPress={onPress}
      disabled={!!occupe}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ flex: 1, minHeight: grande ? 58 : 52, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, backgroundColor: t.fond, opacity: pressed || (occupe && occupe !== id) ? 0.6 : 1 })}
    >
      <Icon name={icone} size={grande ? 22 : 20} color={t.texte} />
      <Ink size={grande ? 16 : 14.5} weight="extraBold" color={t.texte} numberOfLines={1}>{occupe === id ? traduire('Un instant') : label}</Ink>
    </Pressable>
  );

  const libelleMois = bilan ? `${bilan.nom.charAt(0).toUpperCase()}${bilan.nom.slice(1)} ${bilan.annee}` : '';
  const moisPrec = moisAvant(mois);
  const moisSuiv = moisAvant(mois, -1);
  const premierMois = useMemo(() => [...moisActifs].filter((x) => /^\d{4}-\d{2}$/.test(x)).sort()[0] ?? mois, [moisActifs, mois]);
  const ceMois = todayLocalIso().slice(0, 7);
  const vide = !tous ? traduire('Chargement…') : onglet === 'mois' ? traduire('Pas de séance ce mois-ci.') : s || dSeance ? traduire('Cette séance n’a pas encore de chiffres à montrer.') : idSeance ? traduire('Chargement…') : traduire('Pas encore de séance à partager.');
  const changerMois = (m: string) => {
    if (m < premierMois || m > ceMois) return;
    setMois(m);
    setPage(0);
  };

  // les vignettes rangées par partie : Ta séance, Tes records, Autour de ta séance
  const H_VIGNETTE = 84;
  const groupes = onglet === 'seance' ? ORDRE_SECTIONS.map((sec) => ({ sec, items: elements.map((e, i) => ({ e, i })).filter((x) => x.e.section === sec) })).filter((g) => g.items.length) : [{ sec: 'autour' as SectionPartage, items: elements.map((e, i) => ({ e, i })) }];
  const personnaliser = actuelle?.data ? `${lienEditeur(actuelle.data)}${actuelle.data.moment === 'seance' ? '&atelier=1' : ''}` : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 8 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 }}>
        <RoundButton icon="back" label={traduire('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/mes-cartes' as never))} />
        <Ink size={17} weight="black">{traduire('Partager')}</Ink>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 28 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginTop: 6 }}>
          <Pastille actif={onglet === 'seance'} label={traduire('Séance')} onPress={() => changerOnglet('seance')} />
          <Pastille actif={onglet === 'mois'} label={traduire('Mois')} onPress={() => changerOnglet('mois')} />
        </View>

        {onglet === 'seance' && dSeance ? (
          <View style={{ paddingHorizontal: 20, marginTop: 14, gap: 2 }}>
            <Ink size={22} weight="black" tight numberOfLines={1}>{dSeance.titre}</Ink>
            <Ink size={13.5} color={c.textSecondary} numberOfLines={1}>{dSeance.sousTitre}</Ink>
          </View>
        ) : null}

        {onglet === 'mois' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 }}>
            <View style={{ opacity: moisPrec < premierMois ? 0.3 : 1 }}>
              <RoundButton icon="back" label={traduire('Mois d’avant')} onPress={() => changerMois(moisPrec)} />
            </View>
            <Ink size={16} weight="extraBold" style={{ minWidth: 150, textAlign: 'center' }}>{libelleMois || mois}</Ink>
            <View style={{ opacity: moisSuiv > ceMois ? 0.3 : 1 }}>
              <Pressable onPress={() => changerMois(moisSuiv)} accessibilityRole="button" accessibilityLabel={traduire('Mois d’après')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="chevron" size={18} color={c.ink} />
              </Pressable>
            </View>
          </View>
        ) : null}

        {elements.length ? (
          <>
            <FlatList
              key={`${onglet}-${mois}-${cacher}-${elements.length}`}
              ref={liste}
              data={elements}
              keyExtractor={(e) => e.cle}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
              style={{ flexGrow: 0, marginTop: 14 }}
              renderItem={({ item }) => {
                const ref = refDe(`${onglet}-${item.cle}`);
                return (
                  <View style={{ width, height: onglet === 'seance' ? hauteurScene : taille, alignItems: 'center', justifyContent: 'center' }}>
                    {item.format === 'story' ? (
                      <View style={{ borderRadius: 22, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 5 }}>
                        {item.dessin(hauteurScene, ref)}
                      </View>
                    ) : (
                      <View ref={ref} collapsable={false} style={{ borderRadius: 34 }}>
                        {item.dessin(taille)}
                      </View>
                    )}
                  </View>
                );
              }}
            />

            {actuelle ? (
              <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 12 }}>
                {onglet === 'seance' ? <Ink size={12} weight="black" color={c.accentText} style={{ letterSpacing: 1 }}>{NOMS_SECTIONS[actuelle.section].toUpperCase()}</Ink> : null}
                <Ink size={12.5} weight="bold" color={c.textSecondary}>{traduire('{0} sur {1}', String(page + 1), String(elements.length))}</Ink>
              </View>
            ) : null}

            <ScrollView ref={vignettes} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18, paddingHorizontal: 20, paddingTop: 14 }}>
              {groupes.map((g) => (
                <View key={g.sec} style={{ gap: 8 }}>
                  {onglet === 'seance' ? <Ink size={11.5} weight="black" color={c.textSecondary} style={{ letterSpacing: 1 }}>{NOMS_SECTIONS[g.sec].toUpperCase()}</Ink> : null}
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {g.items.map(({ e, i }) => (
                      <Pressable key={e.cle} onPress={() => aller(i)} accessibilityRole="button" accessibilityLabel={e.nom} accessibilityState={{ selected: i === page }} style={{ alignItems: 'center', gap: 5, width: e.format === 'story' ? 60 : 88 }}>
                        <View pointerEvents="none" style={{ borderRadius: 14, borderWidth: 2.5, borderColor: i === page ? c.accent : 'transparent', padding: 1.5 }}>
                          <View style={{ borderRadius: 11, overflow: 'hidden' }}>{e.dessin(H_VIGNETTE - 8)}</View>
                        </View>
                        <Ink size={11} weight="bold" color={i === page ? c.ink : c.textSecondary} numberOfLines={1}>{e.nom}</Ink>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>

            {/* 8 décembre 2026, soir (Houari : « comme Instagram ») : Publier et Story côte à côte, puis Enregistrer et Partager */}
            <View style={{ paddingHorizontal: 16, marginTop: 22, gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Action id="publier" icone="upload" label={traduire('Publier')} onPress={publier} t={tPublier} grande />
                <Action id="story" icone="image" label={traduire('Story')} onPress={story} t={tStory} grande />
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Action id="enregistrer" icone="download" label={traduire('Enregistrer')} onPress={enregistrer} t={tEnr} />
                <Action id="partager" icone="share" label={traduire('Partager')} onPress={partager} t={tPart} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Pressable onPress={texte} accessibilityRole="button" accessibilityLabel={traduire('Copier le texte')} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
                  <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Copier le texte')}</Ink>
                </Pressable>
                {personnaliser ? (
                  <Pressable onPress={() => router.push(personnaliser as never)} accessibilityRole="button" accessibilityLabel={traduire('Personnaliser cette carte')} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
                    <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Personnaliser cette carte')}</Ink>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={{ paddingHorizontal: 20, marginTop: 10, gap: 10 }}>
              <Ink size={12} weight="black" color={c.textSecondary} style={{ letterSpacing: 1.2 }}>{traduire('LE FOND')}</Ink>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {ORDRE_FONDS.map((f) => <Pastille key={f} actif={fond === f} label={NOMS_FONDS[f]} onPress={() => void choisirFond(f)} />)}
              </View>
              {fond === 'photo' ? (
                <Pressable onPress={() => void choisirFond('photo')} accessibilityRole="button" accessibilityLabel={traduire('Changer de photo')} style={{ minHeight: 44, justifyContent: 'center' }}>
                  <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Changer de photo')}</Ink>
                </Pressable>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 16, minHeight: 56, marginTop: 4 }}>
                <View style={{ flex: 1 }}>
                  <Ink size={15} weight="extraBold">{traduire('Cacher mes charges')}</Ink>
                  <Ink size={12} color={c.textSecondary}>{traduire('Les kilos ne s’affichent plus sur la carte')}</Ink>
                </View>
                <Switch value={cacher} onValueChange={changerCacher} accessibilityLabel={traduire('Cacher mes charges')} />
              </View>
              {/* 11 décembre 2026 : le nom écrit sur les cartes, retenu pour les fois suivantes */}
              {choixNoms.length > 1 ? (
                <View style={{ gap: 10, marginTop: 8 }}>
                  <Ink size={12} weight="black" color={c.textSecondary} style={{ letterSpacing: 1.2 }}>{traduire('NOM SUR TES CARTES')}</Ink>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {choixNoms.map((x) => <Pastille key={x.ch} actif={ident.choixNom === x.ch} label={x.label} onPress={() => choisirNom(x.ch)} />)}
                  </View>
                </View>
              ) : null}
            </View>
            <Ink size={12.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', marginTop: 18 }}>{traduire('Tague @yoroi.app sur tes stories')}</Ink>

            <Pressable onPress={() => router.push('/mes-cartes' as never)} accessibilityRole="button" accessibilityLabel={traduire('Toutes mes cartes')} style={{ alignSelf: 'center', marginTop: 6, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
              <Ink size={15} weight="extraBold" color={c.accentText}>{traduire('Toutes mes cartes')}</Ink>
            </Pressable>
          </>
        ) : (
          <View style={{ padding: 24 }}>
            <Ink size={15} color={c.textSecondary}>{vide}</Ink>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
