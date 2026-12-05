/**
 * L'assistant du coach (5 décembre 2026, Houari : « un assistant pertinent, présent, qui motive, et qui fait gagner
 * du temps »). Deux calculs purs, testés dans __tests__/unit/assistantCoach.test.ts :
 *
 *  1. le brief du jour, en tête de la carte « Ta séance du jour » de l'Accueil (3 lignes au plus) :
 *     la séance et sa durée, l'objectif principal (conseilProchaineSeance, coachPartout.ts), où tu en es dans ta semaine ;
 *  2. la phrase du moment, tirée de tes vrais chiffres, jamais générique, au plus une, par priorité :
 *     un record récent, une série de semaines tenues, un retour après une absence, un palier de poids proche,
 *     une progression de la charge totale soulevée.
 *
 * Ce sont des constats sur tes données, pas des promesses. Aucun chiffre n'est tiré d'une étude : les seuils
 * (10 jours pour un record « récent », 4 jours d'absence, palier de 5 kg à moins d'1 kg, +10 % de charge totale)
 * sont des règles de coach, choisies pour que la phrase reste rare et juste.
 *
 * Textes : traduire(), marquage **mot** pour les mots en couleur (components/yoroi/v2/ui/TexteColore.tsx), aucun tiret.
 * Aucune lecture de base ni de stockage ici.
 */
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { fmtNum } from '@/lib/v2/seance/format';
import { KG_PAR_LB, type UnitePoids } from '@/lib/v2/unitePoids';
import { semainesTenues } from '@/lib/v2/accueil/enPlus';
import { formatDuration } from '@/lib/v2/trainingWeek';
import type { Training } from '@/lib/database';
import { texteCharge, type ConseilExo } from './coachPartout';
import { joursEntre, lundiDe, seriesTravail, type SeanceLue } from './analyseHistorique';

// ─────────────────────────────────────────────────────────────────────────────
// 1. Le brief du jour
// ─────────────────────────────────────────────────────────────────────────────

export type EntreeBrief = {
  /** nom affiché de la séance (« Push ») */
  nom: string;
  /** durée estimée, en minutes (0 : inconnue) */
  minutes: number;
  /** le conseil principal du coach pour cette séance (conseilProchaineSeance), null si l'historique est trop court */
  conseil: ConseilExo | null;
  /** le nom affiché d'un exercice */
  nomExo: (nom: string) => string;
  unite: UnitePoids;
  /** séances du programme qui restent cette semaine, celle du jour comprise */
  restantes: number;
};

/** « 55 min », « 1 h 10 » (même écriture que la carte, formatDuration) */
export function texteMinutes(m: number): string {
  return formatDuration(Math.max(0, Math.round(m)));
}

/** Ligne 2 : l'objectif principal, dit à partir du conseil du coach */
export function phraseObjectif(c: ConseilExo, nomExo: string, unite: UnitePoids): string {
  const ck = texteCharge(c.charge, unite);
  switch (c.type) {
    case 'monte':
      return traduire('Objectif : **{0}** sur **{1}**.', ck, nomExo);
    case 'reps':
      return traduirePluriel(c.reps ?? c.derniere.reps, (c.reps ?? c.derniere.reps) > 1, 'Objectif : **{0} répétition** à **{1}** sur **{2}**.', 'Objectif : **{0} répétitions** à **{1}** sur **{2}**.', c.reps ?? c.derniere.reps, ck, nomExo);
    case 'pdc':
      return traduirePluriel(c.reps ?? c.derniere.reps + 1, (c.reps ?? c.derniere.reps + 1) > 1, 'Objectif : **{0} répétition** sur **{1}**.', 'Objectif : **{0} répétitions** sur **{1}**.', c.reps ?? c.derniere.reps + 1, nomExo);
    case 'allege':
      return traduire('Sur **{0}**, on allège à **{1}** pour repartir propre.', nomExo, ck);
    case 'doucement':
    default:
      return c.charge > 0 ? traduire('Sur **{0}**, reste à **{1}** sans forcer.', nomExo, ck) : traduire('Sur **{0}**, garde tes répétitions sans forcer.', nomExo);
  }
}

/** Ligne 3 : où tu en es dans ta semaine */
export function phraseSemaine(restantes: number): string | null {
  if (!(restantes > 0)) return null;
  return traduirePluriel(restantes, restantes > 1, 'Tu es à **{0} séance** de boucler ta semaine.', 'Tu es à **{0} séances** de boucler ta semaine.', restantes);
}

/** Le brief du jour : 3 lignes au plus, avec **mots** à colorer */
export function briefDuJour(e: EntreeBrief): string[] {
  const lignes: string[] = [];
  lignes.push(e.minutes > 0 ? traduire('Aujourd’hui : **{0}**, environ **{1}**.', e.nom, texteMinutes(e.minutes)) : traduire('Aujourd’hui : **{0}**.', e.nom));
  if (e.conseil) lignes.push(phraseObjectif(e.conseil, e.nomExo(e.conseil.nom), e.unite));
  const s = phraseSemaine(e.restantes);
  if (s) lignes.push(s);
  return lignes.slice(0, 3);
}

/** Les séances qui restent cette semaine, celle du jour comprise (jours du programme, joursPrevus) */
export function seancesRestantes(jours: readonly { semaine: number; jour: unknown; statut: string }[]): number {
  return jours.filter((j) => j.semaine === 0 && !!j.jour && (j.statut === 'aujourdhui' || j.statut === 'avenir')).length;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. La phrase du moment
// ─────────────────────────────────────────────────────────────────────────────

export type TypeMotivation = 'record' | 'serie' | 'retour' | 'palier' | 'volume';

export type Motivation = {
  type: TypeMotivation;
  /** clé stable : la même phrase garde la même clé (pour ne pas la montrer deux jours de suite) */
  cle: string;
  texte: string;
  /** le record : l'exercice concerné (pour ne pas répéter le bilan de fin de séance) */
  exo?: string;
};

export type DerniereMotivation = { cle: string; jour: string } | null;

export type EntreeMotivation = {
  seances: readonly SeanceLue[];
  /** AAAA-MM-JJ */
  aujourdhui: string;
  /** ton objectif de séances par semaine (0 : pas choisi) */
  objectifSemaine: number;
  /** ton dernier poids et ton poids visé, en kilos ; null : pas d'objectif de poids */
  poids?: { actuel: number; objectif: number } | null;
  unite: UnitePoids;
  nomExo: (nom: string) => string;
  /** la dernière phrase montrée (clé et jour) */
  derniere?: DerniereMotivation;
  /** types à laisser de côté (fin de séance : pas de « retour ») */
  sansTypes?: readonly TypeMotivation[];
  /** exercices déjà cités ailleurs sur l'écran (fin de séance : les records du bilan) */
  sansExos?: readonly string[];
  /** clés à laisser de côté (fin de séance : la phrase déjà vue sur l'Accueil aujourd'hui) */
  sansCles?: readonly string[];
};

/** Règles de coach (pas d'étude) */
export const JOURS_RECORD_RECENT = 10;
export const JOURS_REFERENCE_MIN = 21;
export const JOURS_REFERENCE_MAX = 120;
export const SEMAINES_SERIE_MIN = 2;
export const JOURS_ABSENCE = 4;
export const PAS_PALIER_KG = 5;
export const PAS_PALIER_LB = 10;
export const PROCHE_PALIER_KG = 1;
export const HAUSSE_VOLUME_MIN = 0.1;

const MOIS = [traduire('janvier'), traduire('février'), traduire('mars'), traduire('avril'), traduire('mai'), traduire('juin'), traduire('juillet'), traduire('août'), traduire('septembre'), traduire('octobre'), traduire('novembre'), traduire('décembre')];

const jourDe = (t: { date?: string | null }) => String(t?.date ?? '').slice(0, 10);

function exosDe(t: SeanceLue): Parameters<typeof seriesTravail>[0][] {
  let l: unknown = t.exercises as unknown;
  if (typeof l === 'string') {
    try {
      l = JSON.parse(l);
    } catch {
      l = [];
    }
  }
  return Array.isArray(l) ? (l.filter((e) => !!e && typeof (e as { name?: unknown }).name === 'string') as Parameters<typeof seriesTravail>[0][]) : [];
}

/** La charge la plus lourde de tes séries de travail, par exercice et par jour (charges au poids du corps exclues) */
function chargesParExo(seances: readonly SeanceLue[], jusquA: string): Map<string, { date: string; kg: number }[]> {
  const m = new Map<string, Map<string, number>>();
  for (const t of seances) {
    const d = jourDe(t);
    if (!d || d > jusquA) continue;
    for (const e of exosDe(t)) {
      const kg = seriesTravail(e).reduce((x, s) => Math.max(x, s.kg), 0);
      if (!(kg > 0)) continue;
      const nom = String((e as { name: string }).name);
      const parJour = m.get(nom) ?? new Map<string, number>();
      parJour.set(d, Math.max(parJour.get(d) ?? 0, kg));
      m.set(nom, parJour);
    }
  }
  const out = new Map<string, { date: string; kg: number }[]>();
  for (const [nom, parJour] of m) out.set(nom, [...parJour].map(([date, kg]) => ({ date, kg })).sort((a, b) => (a.date < b.date ? -1 : 1)));
  return out;
}

/** Un record récent : la charge la plus lourde jamais soulevée sur l'exercice, comparée à il y a quelques semaines */
export function recordRecent(seances: readonly SeanceLue[], aujourdhui: string): { exo: string; kg: number; gain: number; depuis: string } | null {
  let meilleur: { exo: string; kg: number; gain: number; depuis: string; rel: number } | null = null;
  for (const [exo, l] of chargesParExo(seances, aujourdhui)) {
    if (l.length < 3) continue;
    const der = l[l.length - 1];
    if (joursEntre(der.date, aujourdhui) > JOURS_RECORD_RECENT) continue;
    const avant = l.slice(0, -1);
    if (!(der.kg > Math.max(...avant.map((x) => x.kg)))) continue;
    const ref = avant.find((x) => joursEntre(x.date, aujourdhui) <= JOURS_REFERENCE_MAX && joursEntre(x.date, der.date) >= JOURS_REFERENCE_MIN);
    if (!ref) continue;
    const gain = Math.round((der.kg - ref.kg) * 100) / 100;
    if (!(gain > 0)) continue;
    const rel = gain / ref.kg;
    if (!meilleur || rel > meilleur.rel || (rel === meilleur.rel && gain > meilleur.gain)) meilleur = { exo, kg: der.kg, gain, depuis: ref.date, rel };
  }
  return meilleur ? { exo: meilleur.exo, kg: meilleur.kg, gain: meilleur.gain, depuis: meilleur.depuis } : null;
}

/** « +8 kg » ou « +15 lb » (écart stocké en kilos) */
function texteGain(kg: number, unite: UnitePoids): string {
  return unite === 'lb' ? traduire('+{0} lb', fmtNum(Math.round((kg / KG_PAR_LB) * 10) / 10, 1)) : traduire('+{0} kg', fmtNum(kg, 2));
}

/** Les jours depuis ta dernière séance (toutes activités) ; null sans séance */
export function joursDepuisDerniere(seances: readonly SeanceLue[], aujourdhui: string): { jours: number; date: string } | null {
  let d = '';
  for (const t of seances) {
    const j = jourDe(t);
    if (j && j <= aujourdhui && j > d) d = j;
  }
  return d ? { jours: joursEntre(d, aujourdhui), date: d } : null;
}

/** Un palier de poids proche : ton objectif, ou un chiffre rond (5 kg, 10 lb) sur le chemin, à moins d'1 kg */
export function palierProche(poids: { actuel: number; objectif: number }, unite: UnitePoids): { palier: number; reste: number; objectif: boolean; baisse: boolean } | null {
  const f = unite === 'lb' ? 1 / KG_PAR_LB : 1;
  const a = poids.actuel * f;
  const o = poids.objectif * f;
  if (!(a > 0) || !(o > 0)) return null;
  const baisse = o < a;
  const proche = PROCHE_PALIER_KG * f;
  const ecartObjectif = Math.abs(a - o);
  if (ecartObjectif < 0.05) return null;
  if (ecartObjectif <= proche) return { palier: o, reste: ecartObjectif, objectif: true, baisse };
  const pas = unite === 'lb' ? PAS_PALIER_LB : PAS_PALIER_KG;
  const palier = baisse ? Math.ceil(a / pas - 1e-9) * pas - pas : Math.floor(a / pas + 1e-9) * pas + pas;
  // le palier se franchit en passant dessous (perte) ou dessus (prise)
  const reste = baisse ? a - palier : palier - a;
  if (baisse ? palier <= o : palier >= o) return null;
  if (!(reste > 0) || reste > proche) return null;
  return { palier, reste, objectif: false, baisse };
}

/** La charge totale soulevée (charge × répétitions des séries de travail) sur 4 semaines, comparée aux 4 d'avant */
export function hausseVolume(seances: readonly SeanceLue[], aujourdhui: string): number | null {
  let recent = 0;
  let avant = 0;
  let nRecent = 0;
  let nAvant = 0;
  for (const t of seances) {
    const d = jourDe(t);
    if (!d || d > aujourdhui) continue;
    const ecart = joursEntre(d, aujourdhui);
    if (ecart >= 56) continue;
    const tonnage = exosDe(t).reduce((s, e) => s + seriesTravail(e).reduce((x, y) => x + y.kg * y.reps, 0), 0);
    if (!(tonnage > 0)) continue;
    if (ecart < 28) {
      recent += tonnage;
      nRecent += 1;
    } else {
      avant += tonnage;
      nAvant += 1;
    }
  }
  if (nRecent < 3 || nAvant < 3 || !(avant > 0)) return null;
  const h = recent / avant - 1;
  return h >= HAUSSE_VOLUME_MIN ? h : null;
}

/** Toutes les phrases possibles aujourd'hui, de la plus prioritaire à la moins prioritaire */
export function motivationsPossibles(e: EntreeMotivation): Motivation[] {
  const out: Motivation[] = [];
  const auj = e.aujourdhui;

  const r = recordRecent(e.seances, auj);
  if (r) {
    const memeMois = r.depuis.slice(0, 7) === auj.slice(0, 7);
    const semaines = Math.max(1, Math.round(joursEntre(r.depuis, auj) / 7));
    const texte = memeMois
      ? traduire('**{0}** sur **{1}** en **{2} semaines**.', texteGain(r.gain, e.unite), e.nomExo(r.exo), semaines)
      : traduire('**{0}** sur **{1}** depuis {2}.', texteGain(r.gain, e.unite), e.nomExo(r.exo), MOIS[Number(r.depuis.slice(5, 7)) - 1] ?? '');
    out.push({ type: 'record', cle: `record:${r.exo}:${r.kg}`, texte, exo: r.exo });
  }

  const n = e.objectifSemaine > 0 ? semainesTenues(e.seances as unknown as Training[], e.objectifSemaine, auj) : null;
  if (n && n >= SEMAINES_SERIE_MIN) {
    out.push({ type: 'serie', cle: `serie:${n}`, texte: traduire('**{0} semaines** à ton objectif, sans en rater une.', n) });
  }

  const der = joursDepuisDerniere(e.seances, auj);
  if (der && der.jours >= JOURS_ABSENCE) {
    out.push({ type: 'retour', cle: `retour:${der.date}:${Math.floor(der.jours / 3)}`, texte: traduire('Ça fait **{0} jours** : une séance courte suffit pour reprendre.', der.jours) });
  }

  const p = e.poids ? palierProche(e.poids, e.unite) : null;
  if (p) {
    const ecrire = (x: number) => (e.unite === 'lb' ? traduire('{0} lb', fmtNum(Math.round(x * 10) / 10, 1)) : traduire('{0} kg', fmtNum(Math.round(x * 10) / 10, 1)));
    const reste = ecrire(p.reste);
    const palier = ecrire(p.palier);
    const texte = p.objectif
      ? traduire('Plus que **{0}** avant ton objectif de **{1}**.', reste, palier)
      : p.baisse
        ? traduire('Plus que **{0}** pour passer sous **{1}**.', reste, palier)
        : traduire('Plus que **{0}** pour passer au dessus de **{1}**.', reste, palier);
    out.push({ type: 'palier', cle: `palier:${p.objectif ? 'objectif' : p.palier}`, texte });
  }

  const v = hausseVolume(e.seances, auj);
  if (v !== null) {
    out.push({ type: 'volume', cle: `volume:${lundiDe(auj)}`, texte: traduire('**+{0} %** de charge totale soulevée sur 4 semaines, comparé aux 4 d’avant.', Math.round(v * 100)) });
  }

  return out.filter((m) => !(e.sansTypes ?? []).includes(m.type) && !(m.exo && (e.sansExos ?? []).includes(m.exo)) && !(e.sansCles ?? []).includes(m.cle));
}

/**
 * La phrase du moment, au plus une. Le même jour, la phrase déjà montrée reste (rien ne clignote d'un écran à
 * l'autre) ; un autre jour, la dernière montrée laisse sa place à la suivante. Rien quand il n'y a rien de neuf.
 */
export function choisirMotivation(e: EntreeMotivation): Motivation | null {
  const l = motivationsPossibles(e);
  if (!l.length) return null;
  const d = e.derniere;
  if (!d) return l[0];
  if (d.jour === e.aujourdhui) return l.find((m) => m.cle === d.cle) ?? l[0];
  return l.find((m) => m.cle !== d.cle) ?? null;
}

/** Le sticker de chaque phrase */
export const STICKER_MOTIVATION: Record<TypeMotivation, 'trophee' | 'flamme' | 'calendrier' | 'balance' | 'courbe_hausse'> = {
  record: 'trophee',
  serie: 'flamme',
  retour: 'calendrier',
  palier: 'balance',
  volume: 'courbe_hausse',
};
