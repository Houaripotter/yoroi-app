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
 *
 * 14 décembre 2026 (Houari : « on se perd », « je peux même pas mettre le pseudo que je veux », « je veux partager
 * ça me dit non ») : l'écran simplifié, de haut en bas :
 *  - Séance ou Mois, puis la carte choisie en grand ;
 *  - juste dessous, « Choisis ta carte » : une seule rangée de vignettes, la carte choisie entourée (plus de titres
 *    en double ni de « 7 sur 16 ») ;
 *  - un petit bouton Personnaliser : une feuille avec le fond, Cacher mes charges et Nom sur tes cartes (prénom,
 *    @pseudo, le nom que tu écris, ou rien) ;
 *  - en bas, toujours visibles : Publier (la feuille « Où publier ? » : amis YOROI, tout YOROI, INRO) et Story,
 *    puis en plus petit Enregistrer, Partager ailleurs, Copier le texte.
 * Publier part d'ici, sans autre écran : la carte affichée, en entier, avec le résumé de la séance.
 */
import React, { createRef, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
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
import { planDesCartes } from '@/lib/v2/partage/toutesCartes';
import type { SectionPartage } from '@/lib/v2/partage/toutesCartes';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon, RoundButton } from '@/components/yoroi/v2/espace/ui';
import type { IconName } from '@/components/yoroi/v2/espace/ui';
import { selectionAsync } from '@/lib/v2/vibrations';
import { CarteClassiqueVue, cartesDisponibles, NOMS_CARTES, ORDRE_FONDS } from '@/components/yoroi/v2/partage/CartesClassiques';
import type { FondClassique } from '@/components/yoroi/v2/partage/CartesClassiques';
import { CarteMoisVue, cartesMoisDisponibles, NOMS_CARTES_MOIS } from '@/components/yoroi/v2/partage/CartesMois';
import { chargerSeanceClassique, dureeTexte, milliers } from '@/lib/v2/partage/seanceClassique';
import type { SeanceClassique } from '@/lib/v2/partage/seanceClassique';
import { bilanDuMois, moisAvant } from '@/lib/v2/partage/moisClassique';
import type { MoisClassique } from '@/lib/v2/partage/moisClassique';
import { pickCardPhoto } from '@/lib/v2/partage/capture';
import { partagerTexte } from '@/lib/v2/partage/texte';
import { useCardIdentity } from '@/lib/v2/partage/identity';
import { FeuillePersonnaliser, FeuillePublier } from '@/components/yoroi/v2/partage/FeuillesPartage';
import { resumeJoint } from '@/lib/v2/partage/ouPublier';
import { resumeDeSeance } from '@/lib/v2/social/fil';
import { avecRecords } from '@/lib/v2/social/enTeteSeance';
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
  const [feuille, setFeuille] = useState<'publier' | 'perso' | null>(null);
  // 15 décembre 2026 : Personnaliser ouvert depuis « Nom sur tes cartes » : le champ du nom s'ouvre tout de suite
  const [ecrireNom, setEcrireNom] = useState(false);
  const posVignettes = useRef<Record<number, number>>({});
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
  // 11 décembre 2026 (Houari) : le nom en bas des cartes suit « Nom sur tes cartes » (réglé dans Personnaliser)
  const pseudo = ident.nomCarte;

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
  // la vignette de la carte affichée reste en vue quand tu fais défiler la grande carte
  useEffect(() => {
    const x = posVignettes.current[page];
    if (typeof x === 'number') vignettes.current?.scrollTo({ x: Math.max(0, x - 40), animated: true });
  }, [page]);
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
  // 14 décembre 2026 : la carte qui se dessine encore n'est plus un « non » : trois essais, puis un message clair
  const dessiner = async (): Promise<string | null> => {
    for (let essai = 0; essai < 3; essai += 1) {
      if (!actuelle) return null;
      try {
        const uri = await capturerHD(refActuelle(), actuelle.format);
        if (uri) return uri;
      } catch (e) {
        logger.warn('[partage] capture', e);
      }
      await new Promise((r) => setTimeout(r, 350));
    }
    return null;
  };
  const capturer = async (): Promise<string | null> => {
    const uri = await dessiner();
    if (!uri) montrerToast(traduire('La carte n’a pas pu se dessiner. Réessaie.'), 'erreur');
    return uri;
  };
  const occuper = async (quoi: string, f: () => Promise<unknown>) => {
    if (occupe || !actuelle) return;
    setOccupe(quoi);
    try {
      await f();
    } catch (e) {
      logger.error('[partage] action', e);
      montrerToast(traduire('Ça n’a pas marché. Réessaie.'), 'erreur');
    } finally {
      setOccupe(null);
    }
  };

  // 14 décembre 2026 : Publier ouvre « Où publier ? » ici même. Le résumé de la séance part avec les cartes de la
  // séance et des records (sans les charges si elles sont cachées), jamais avec celles de la semaine ou du mois.
  const resumeSeance = useMemo(() => {
    const t = (tous ?? []).find((x) => Number(x.id) === idSeance);
    if (!t) return null;
    const r = resumeDeSeance(t as Parameters<typeof resumeDeSeance>[0]);
    return s?.records.length ? avecRecords(r, s.records) : r;
  }, [tous, idSeance, s]);
  const resume = onglet === 'seance' && actuelle && actuelle.section !== 'autour' ? resumeJoint(resumeSeance, cacher) : null;
  const publier = () => {
    if (!actuelle) return;
    void selectionAsync();
    setFeuille('publier');
  };
  const story = () =>
    occuper('story', async () => {
      const uri = await capturer();
      if (uri) router.push({ pathname: '/story', params: { image: uri } } as never);
    });
  const moment: Moment = actuelle?.data?.moment ?? 'seance';
  const enregistrer = () => occuper('enregistrer', async () => actuelle && (await enregistrerCarte(refActuelle(), actuelle.format)));
  const partager = () => occuper('partager', async () => actuelle && (await partagerCarte(refActuelle(), actuelle.format, moment, undefined, actuelle.data?.exploit?.type)));

  const Pastille = ({ actif, label, onPress }: { actif: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: actif }} accessibilityLabel={label} style={{ minHeight: 40, paddingHorizontal: 18, borderRadius: 20, justifyContent: 'center', backgroundColor: actif ? c.ink : c.surface, borderWidth: actif ? 0 : 1, borderColor: c.border }}>
      <Ink size={14} weight="extraBold" color={actif ? c.background : c.ink}>{label}</Ink>
    </Pressable>
  );

  // les deux actions principales, grandes et en couleur douce : Publier et Story
  const Grande = ({ id, icone, label, onPress, t, flex }: { id: string; icone: IconName; label: string; onPress: () => void; t: { fond: string; texte: string }; flex: number }) => (
    <Pressable
      testID={`partage-${id}`}
      onPress={onPress}
      disabled={!!occupe}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ flex, minHeight: 58, borderRadius: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, backgroundColor: t.fond, opacity: pressed || (occupe && occupe !== id) ? 0.6 : 1 })}
    >
      <Icon name={icone} size={22} color={t.texte} />
      <Ink size={16.5} weight="black" color={t.texte} numberOfLines={1}>{occupe === id ? traduire('Un instant') : label}</Ink>
    </Pressable>
  );

  // les petites actions, en dessous : une icône et un mot
  const Petite = ({ id, icone, label, onPress }: { id: string; icone: IconName; label: string; onPress: () => void }) => (
    <Pressable
      testID={`partage-${id}`}
      onPress={onPress}
      disabled={!!occupe}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ flex: 1, minHeight: 48, borderRadius: 14, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, opacity: pressed || (occupe && occupe !== id) ? 0.55 : 1 })}
    >
      <Icon name={icone} size={17} color={c.ink} />
      <Ink size={13} weight="extraBold" color={c.ink} numberOfLines={1}>{occupe === id ? traduire('Un instant') : label}</Ink>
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

  const H_VIGNETTE = 84;
  // la galerie ne s'ouvre pas par dessus une feuille : la feuille se ferme d'abord, puis la galerie s'ouvre
  const photoDepuisFeuille = () => {
    setFeuille(null);
    setTimeout(() => void choisirFond('photo'), 450);
  };
  const lienStyle = actuelle?.data ? `${lienEditeur(actuelle.data)}${actuelle.data.moment === 'seance' ? '&atelier=1' : ''}` : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 8 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 }}>
        <RoundButton icon="back" label={traduire('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/mes-cartes' as never))} />
        <Ink size={17} weight="black">{traduire('Partager')}</Ink>
        <RoundButton icon="grid" label={traduire('Toutes mes cartes')} onPress={() => router.push('/mes-cartes' as never)} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, marginTop: 6 }}>
          <Pastille actif={onglet === 'seance'} label={traduire('Séance')} onPress={() => changerOnglet('seance')} />
          <Pastille actif={onglet === 'mois'} label={traduire('Mois')} onPress={() => changerOnglet('mois')} />
        </View>

        {onglet === 'seance' && dSeance ? (
          <View style={{ paddingHorizontal: 20, marginTop: 12, gap: 2 }}>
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

            {/* 14 décembre 2026 : un seul titre, une seule rangée, la carte affichée entourée */}
            <Ink size={12} weight="black" color={c.textSecondary} style={{ letterSpacing: 1.2, paddingHorizontal: 20, marginTop: 16 }}>{traduire('Choisis ta carte').toUpperCase()}</Ink>
            <ScrollView ref={vignettes} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20, paddingTop: 10 }}>
              {elements.map((e, i) => (
                <Pressable
                  key={e.cle}
                  onPress={() => aller(i)}
                  onLayout={(ev) => {
                    posVignettes.current[i] = ev.nativeEvent.layout.x;
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={e.nom}
                  accessibilityState={{ selected: i === page }}
                  style={{ alignItems: 'center', gap: 5, width: e.format === 'story' ? 64 : 92 }}
                >
                  <View pointerEvents="none" style={{ borderRadius: 15, borderWidth: 3, borderColor: i === page ? c.accent : 'transparent', padding: 1.5 }}>
                    <View style={{ borderRadius: 11, overflow: 'hidden', opacity: i === page ? 1 : 0.85 }}>{e.dessin(H_VIGNETTE - 8)}</View>
                  </View>
                  <Ink size={11} weight={i === page ? 'black' : 'bold'} color={i === page ? c.ink : c.textSecondary} numberOfLines={1}>{e.nom}</Ink>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              testID="partage-personnaliser"
              onPress={() => {
                void selectionAsync();
                setEcrireNom(false);
                setFeuille('perso');
              }}
              accessibilityRole="button"
              accessibilityLabel={traduire('Personnaliser')}
              style={({ pressed }) => ({ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.75 : 1 })}
            >
              <Icon name="wand" size={18} color={c.ink} />
              <Ink size={14.5} weight="extraBold">{traduire('Personnaliser')}</Ink>
            </Pressable>

            {/* 15 décembre 2026 (Houari : « je veux pouvoir écrire le nom ou le surnom que je veux, directement là ») :
                le nom des cartes se voit et se change d'ici, sans chercher dans Personnaliser */}
            <Pressable
              testID="partage-nom-cartes"
              onPress={() => {
                void selectionAsync();
                setEcrireNom(true);
                setFeuille('perso');
              }}
              accessibilityRole="button"
              accessibilityLabel={`${traduire('Nom sur tes cartes')} : ${ident.nomCarte || traduire('aucun')}`}
              accessibilityHint={traduire('Touche pour modifier le nom')}
              style={({ pressed }) => ({ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, minHeight: 44, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}
            >
              <Ink size={13} weight="bold" color={c.textSecondary} numberOfLines={1} style={{ maxWidth: width - 100 }}>
                {`${traduire('Nom sur tes cartes')} : `}
                <Ink size={13} weight="extraBold" color={c.ink}>{ident.nomCarte || traduire('aucun')}</Ink>
              </Ink>
              <Icon name="pencil" size={14} color={c.textSecondary} />
            </Pressable>
          </>
        ) : (
          <View style={{ padding: 24 }}>
            <Ink size={15} color={c.textSecondary}>{vide}</Ink>
          </View>
        )}
      </ScrollView>

      {/* 14 décembre 2026 : les actions collées en bas, toujours visibles. Publier et Story en grand, le reste en petit */}
      {elements.length ? (
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 6, gap: 4, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.background }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Grande id="publier" icone="upload" label={traduire('Publier')} onPress={publier} t={tPublier} flex={1.5} />
            <Grande id="story" icone="image" label={traduire('Story')} onPress={story} t={tStory} flex={1} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Petite id="enregistrer" icone="download" label={traduire('Enregistrer')} onPress={enregistrer} />
            <Petite id="partager" icone="share" label={traduire('Partager ailleurs')} onPress={partager} />
            <Petite id="texte" icone="text" label={traduire('Copier le texte')} onPress={texte} />
          </View>
        </View>
      ) : null}

      <FeuillePersonnaliser
        visible={feuille === 'perso'}
        onClose={() => setFeuille(null)}
        fond={fond}
        onFond={(f) => (f === 'photo' ? photoDepuisFeuille() : void choisirFond(f))}
        onChangerPhoto={photoDepuisFeuille}
        cacher={cacher}
        onCacher={changerCacher}
        ident={ident}
        ecrireNom={ecrireNom}
        onStyle={
          lienStyle
            ? () => {
                setFeuille(null);
                router.push(lienStyle as never);
              }
            : null
        }
      />
      <FeuillePublier visible={feuille === 'publier'} onClose={() => setFeuille(null)} dessinerImage={dessiner} resume={resume} onPartagerAilleurs={partager} />
    </View>
  );
}
