/**
 * Réparer les programmes déjà enregistrés (5 décembre 2026, Houari : « sur ma séance Lower, le coach m'a mis des
 * exercices de dos ; il faut que les programmes existants soient corrigés tout seuls à la mise à jour »).
 *
 * Le 4 décembre, les remplaçants ont été corrigés (lib/v2/seances/changerExo.ts, equivalents, et les listes de
 * lib/v2/programmes/materiel.ts). Mais ce qui avait été enregistré avant reste : un « Changer » accepté pour toujours
 * (ProgrammeActif.remplacements), pour une date (changementsDates), un programme gardé comme le tien qui a recopié ces
 * changements (ProgrammePerso), une version B préparée avec les anciens équivalents (ProgrammePerso.variantesB).
 *
 * La règle, la même partout : un exercice du HAUT du corps dans une place du BAS (ou l'inverse) est hors zone.
 * La zone de la place vient, dans l'ordre :
 *  1. de l'exercice d'origine du programme à cette place (le jour du catalogue, la séance A pour une version B) ;
 *  2. sinon du nom de la séance (« Lower », « Jambes », « Legs », « Bas du corps » ; « Upper », « Haut du corps »,
 *     « Push »), seulement si les autres exercices de la séance sont bien dans cette zone.
 * La zone d'un exercice vient de ses muscles principaux (musclesExos.ts), sinon de son nom (soulevé de terre, squat),
 * sinon de son groupe dans la bibliothèque. Un exercice qui travaille haut ET bas (thruster), ou le tronc (abdos,
 * lombaires), ou inconnu, n'est jamais hors zone : on ne touche que ce qui est sûr.
 *
 * Réparer :
 *  - un remplacement : il est retiré, l'exercice d'origine du programme revient (le matériel et les douleurs
 *    l'adaptent ensuite comme d'habitude, perso.ts, jourPourToi) ;
 *  - un exercice recopié dans ton programme : l'exercice d'origine s'il est connu et faisable avec ton matériel,
 *    sinon le meilleur équivalent de equivalents() dans la bonne zone, faisable, pas écarté, pas déjà dans la séance ;
 *  - sans origine connue : le meilleur équivalent, dans la bonne zone, d'un des autres exercices de la séance.
 *    Rien de sûr à proposer : l'exercice reste (mieux vaut un exercice à changer qu'un trou).
 * Séries, répétitions, repos, supersets ne bougent pas. Les pratiques « Pull » et « Dos » ne sont pas lues comme haut
 * du corps (un soulevé de terre y a sa place). Aucune séance faite, aucun historique n'est touché : seuls les
 * programmes à venir changent.
 * Données pures, sans stockage : testé dans __tests__/unit/reparerProgrammes.test.ts. Le branchement au démarrage est
 * dans lib/v2/programmes/reparerProgrammesDemarrage.ts.
 */
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { cleDoublon, equivalents } from '@/lib/v2/seances/changerExo';
import type { MachinePerso } from '@/lib/v2/seances/machinesPerso';
import { sansPrise } from '@/lib/v2/seance/prise';
import { faisable } from './materiel';
import type { Equipement, MachinesSalle } from './materiel';
import { musclesDeExo } from './musclesExos';
import type { ExoProgramme, JourProgramme, Programme } from './types';

export type Zone = 'haut' | 'bas' | 'tronc' | 'mixte';
/** Les deux zones qui ne se mélangent pas */
export type ZoneStricte = 'haut' | 'bas';

/** Ce qui a été réparé, pour le message à l'utilisateur et le journal */
export type Reparation = {
  /** où : le programme en cours, un changement daté, un de tes programmes, une version B */
  ou: 'remplacement' | 'date' | 'perso' | 'varianteB';
  /** titre de la séance (français, traduit à l'affichage) */
  seance: string;
  avant: string;
  apres: string;
  /** la zone de la place (celle que l'exercice retiré ne respectait pas) */
  zone: ZoneStricte;
};

export type ContexteReparation = {
  /** ton matériel (null : pas renseigné, tout est faisable) */
  dispo?: readonly Equipement[] | null;
  machines?: MachinesSalle;
  perso?: readonly MachinePerso[];
  /** tes exercices écartés (« Pas dans ma salle », « Ça me fait mal ») */
  ecartes?: ReadonlySet<string>;
};

/* ---------------------------------- les zones ---------------------------------- */

const BAS = ['Quadriceps', 'Fessiers', 'Moyen fessier', 'Ischios', 'Adducteurs', 'Mollets'];
// les fléchisseurs de hanche (relevés de jambes) comptent ici avec le tronc : un relevé de jambes n'est jamais hors zone
const TRONC = ['Abdos', 'Obliques', 'Gainage', 'Lombaires', 'Fléchisseurs de hanche'];
/** presque le découpage de changerExo.ts (zoneMuscle) : le reste (pectoraux, dos, épaules, bras, cou, grip) est le haut */
export const zoneDuMuscle = (m: string): 'haut' | 'bas' | 'tronc' => (BAS.includes(m) ? 'bas' : TRONC.includes(m) ? 'tronc' : 'haut');

const plier = (s: string) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();

const GROUPES_HAUT = ['pectoraux', 'poitrine', 'dos', 'epaules', 'biceps', 'triceps', 'bras', 'avant-bras', 'avant bras', 'trapezes', 'grip', 'cou'];
const GROUPES_BAS = ['jambes', 'quadriceps', 'ischios', 'fessiers', 'mollets', 'adducteurs'];
const GROUPES_TRONC = ['abdos', 'core', 'obliques', 'gainage', 'lombaires'];
/** nom qui dit le bas du corps, quand l'exercice n'a pas de fiche de muscles */
const NOM_BAS = /deadlift|soulev|good ?morning|pull ?through|hip thrust|squat|fente|lunge|presse a cuisses|leg press|leg curl|leg extension|mollet|calf/;

let biblio: Map<string, string> | null = null;
function groupeBiblio(nom: string): string | undefined {
  if (!biblio) {
    biblio = new Map();
    for (const e of EXERCISE_LIBRARY) {
      if (e.category !== 'musculation' || !e.muscle) continue;
      if (!biblio.has(e.name)) biblio.set(e.name, e.muscle);
      const k = `§${cleDoublon(e.name)}`;
      if (!biblio.has(k)) biblio.set(k, e.muscle);
    }
  }
  return biblio.get(nom) ?? biblio.get(`§${cleDoublon(nom)}`);
}

function zoneDuGroupe(g: string | undefined | null): Zone | null {
  const p = plier(g ?? '');
  if (!p) return null;
  if (GROUPES_HAUT.includes(p)) return 'haut';
  if (GROUPES_BAS.includes(p)) return 'bas';
  if (GROUPES_TRONC.includes(p)) return 'tronc';
  return null;
}

/**
 * La zone d'un exercice : ses muscles principaux, sinon son nom, sinon son groupe (bibliothèque, ta machine, celui
 * donné). Haut et bas ensemble : « mixte ». Inconnue : null.
 */
export function zoneExo(nom: string, o: { muscle?: string | null; perso?: readonly MachinePerso[] } = {}): Zone | null {
  if (typeof nom !== 'string' || !nom.trim()) return null;
  const base = sansPrise(nom).base.trim();
  const fiche = musclesDeExo(base) ?? musclesDeExo(nom);
  if (fiche && fiche.principaux.length) {
    const z = new Set(fiche.principaux.map(zoneDuMuscle));
    if (z.has('haut') && z.has('bas')) return 'mixte';
    if (z.has('bas')) return 'bas';
    if (z.has('haut')) return 'haut';
    return 'tronc';
  }
  if (NOM_BAS.test(plier(base))) return 'bas';
  const machine = (o.perso ?? []).find((m) => m.nom === base || m.nom === nom);
  return zoneDuGroupe(groupeBiblio(base)) ?? zoneDuGroupe(machine?.muscle) ?? zoneDuGroupe(o.muscle);
}

/** Vrai si l'exercice de zone `z` n'a rien à faire dans une place de zone `cible` (haut contre bas, seulement) */
export function horsZone(z: Zone | null, cible: ZoneStricte | null): boolean {
  if (!z || !cible) return false;
  return (cible === 'bas' && z === 'haut') || (cible === 'haut' && z === 'bas');
}

// Seul le PREMIER mot du nom compte, quand il annonce un découpage haut / bas (« Lower : bas du corps », « Jambes »,
// « Upper », « Push A »). Un nom de muscle (« Fessiers A » a un tirage poitrine voulu) ou un nom composé (« Rotation
// et haut du corps » a un front squat voulu) ne dit rien : on ne devine pas.
const TITRE_BAS = /^(lower|legs?|leg day|jambes?|bas du corps|bas)\b/;
const TITRE_HAUT = /^(upper|haut du corps|haut|push)\b/;
// « Pull » et « Dos » ne comptent jamais : un soulevé de terre y a sa place
const TITRE_TIRAGE = /\b(pull|dos|back|tirage|deadlift)\b/;

/**
 * La zone que dit le nom d'une séance (« Lower : bas du corps » : bas ; « Corps entier » : null).
 * Une séance de tirage (Pull, Dos) n'a pas de zone.
 */
export function zoneDuTitre(titre: string | null | undefined): ZoneStricte | null {
  const t = plier(titre ?? '').replace(/\bbas du dos\b/g, ' ').trim();
  if (!t || TITRE_TIRAGE.test(t)) return null;
  const bas = TITRE_BAS.test(t);
  const haut = TITRE_HAUT.test(t);
  if (bas === haut) return null;
  return bas ? 'bas' : 'haut';
}

/**
 * La zone d'une séance par son nom, confirmée par ses exercices : au moins deux exercices dans cette zone, et au
 * moins deux tiers des exercices du haut ou du bas dedans. Sinon null (on ne devine pas).
 */
export function zoneSeance(titre: string | null | undefined, exos: readonly { nom: string; muscle?: string }[], perso?: readonly MachinePerso[]): ZoneStricte | null {
  const z = zoneDuTitre(titre);
  if (!z) return null;
  const zones = exos.map((e) => zoneExo(e?.nom, { muscle: e?.muscle, perso })).filter((x): x is 'haut' | 'bas' => x === 'haut' || x === 'bas');
  const dedans = zones.filter((x) => x === z).length;
  return dedans >= 2 && dedans * 3 >= zones.length * 2 ? z : null;
}

/* ---------------------------------- le remplaçant ---------------------------------- */

const faisableIci = (nom: string, ctx: ContexteReparation): boolean => {
  if (ctx.ecartes?.has(nom)) return false;
  if (!ctx.dispo) return true;
  if ((ctx.perso ?? []).some((m) => m.nom === nom)) return true;
  return faisable(nom, ctx.dispo, ctx.machines);
};

/**
 * Le meilleur équivalent de `ref` (equivalents de changerExo.ts, dans leur ordre) qui est dans la zone `zone`,
 * faisable avec ton matériel, pas écarté, et pas déjà dans la séance. null : rien de sûr.
 */
export function meilleurDansZone(ref: { nom: string; muscle?: string }, zone: ZoneStricte, ctx: ContexteReparation, deja: readonly string[] = []): { nom: string; muscle: string } | null {
  try {
    const liste = equivalents(ref.nom, { muscle: ref.muscle, perso: ctx.perso, ecartes: ctx.ecartes, deja, max: 10 });
    const pris = new Set(deja.map(cleDoublon));
    const ok = liste.find((e) => !pris.has(cleDoublon(e.nom)) && zoneExo(e.nom, { muscle: e.muscle, perso: ctx.perso }) === zone && faisableIci(e.nom, ctx));
    return ok ? { nom: ok.nom, muscle: ok.muscle } : null;
  } catch {
    return null;
  }
}

const muscleDe = (nom: string, defaut: string): string => groupeBiblio(sansPrise(nom).base) ?? defaut;

/* ---------------------------------- les remplacements du programme en cours ---------------------------------- */

const CLE_CASE = /^(.{1,200})\|(\d{1,2})$/;
const CLE_DATEE = /^(\d{4}-\d{2}-\d{2})\|(.{1,200})\|(\d{1,2})$/;

/** La zone de la place `index` du jour : celle de l'exercice d'origine, sinon celle du nom de la séance */
export function zoneDeLaPlace(jour: Pick<JourProgramme, 'titre' | 'exos'>, index: number, perso?: readonly MachinePerso[]): ZoneStricte | null {
  const orig = jour.exos?.[index];
  if (!orig) return null;
  const z = zoneExo(orig.nom, { muscle: orig.muscle, perso });
  if (z === 'haut' || z === 'bas') return z;
  // origine du tronc ou mixte : le nom de la séance, confirmé par ses exercices
  return zoneSeance(jour.titre, jour.exos, perso);
}

function reparerTable(
  table: unknown,
  motif: RegExp,
  partie: (m: RegExpExecArray) => { jourId: string; index: number },
  jourDe: (jourId: string) => JourProgramme | null | undefined,
  ou: Reparation['ou'],
  ctx: ContexteReparation,
): { table: Record<string, string> | undefined; reparations: Reparation[]; change: boolean } {
  if (!table || typeof table !== 'object' || Array.isArray(table)) return { table: undefined, reparations: [], change: false };
  const out: Record<string, string> = {};
  const reparations: Reparation[] = [];
  let change = false;
  for (const [cle, nom] of Object.entries(table as Record<string, unknown>)) {
    // une entrée qu'on ne sait pas lire reste telle quelle : la lecture stricte de l'app s'en charge
    const m = motif.exec(cle);
    if (!m || typeof nom !== 'string') {
      out[cle] = nom as string;
      continue;
    }
    const { jourId, index } = partie(m);
    let jour: JourProgramme | null | undefined = null;
    try {
      jour = jourDe(jourId);
    } catch {
      jour = null;
    }
    const orig = jour?.exos?.[index];
    if (!jour || !orig) {
      out[cle] = nom;
      continue;
    }
    const cible = zoneDeLaPlace(jour, index, ctx.perso);
    if (horsZone(zoneExo(nom, { perso: ctx.perso }), cible) && !horsZone(zoneExo(orig.nom, { muscle: orig.muscle, perso: ctx.perso }), cible)) {
      change = true;
      reparations.push({ ou, seance: jour.titre, avant: nom, apres: orig.nom, zone: cible! });
      continue;
    }
    out[cle] = nom;
  }
  return { table: Object.keys(out).length ? out : undefined, reparations, change };
}

/**
 * Le programme en cours, tel qu'il est stocké (objet brut, rien d'autre n'est relu ni réécrit) : ses remplacements et
 * ses changements datés hors zone sont retirés, l'exercice d'origine revient. `jourDe` trouve le jour du programme
 * (semaineLibre.ts, jourDuProgramme). Renvoie null si rien ne change.
 */
export function reparerProgrammeActifBrut(brut: unknown, jourDe: (jourId: string) => JourProgramme | null | undefined, ctx: ContexteReparation = {}): { actif: Record<string, unknown>; reparations: Reparation[] } | null {
  if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return null;
  const a = brut as Record<string, unknown>;
  const r = reparerTable(a.remplacements, CLE_CASE, (m) => ({ jourId: m[1], index: Number(m[2]) }), jourDe, 'remplacement', ctx);
  const d = reparerTable(a.changementsDates, CLE_DATEE, (m) => ({ jourId: m[2], index: Number(m[3]) }), jourDe, 'date', ctx);
  if (!r.change && !d.change) return null;
  const { remplacements: _r, changementsDates: _d, ...reste } = a;
  const actif: Record<string, unknown> = { ...reste };
  // une table vidée disparaît (comme remplacerExercice dans suivi.ts) ; une table sans changement reste telle quelle
  const rem = r.change ? r.table : a.remplacements;
  const dat = d.change ? d.table : a.changementsDates;
  if (rem !== undefined) actif.remplacements = rem;
  if (dat !== undefined) actif.changementsDates = dat;
  return { actif, reparations: [...r.reparations, ...d.reparations] };
}

/* ---------------------------------- tes programmes (monProgramme.ts) ---------------------------------- */

type ExoBrut = Partial<ExoProgramme> & Record<string, unknown>;
type SeanceBrute = { titre?: unknown; exos?: unknown; brique?: unknown } & Record<string, unknown>;

const estExo = (e: unknown): e is ExoBrut => !!e && typeof e === 'object' && typeof (e as ExoBrut).nom === 'string';
const titreDe = (s: SeanceBrute, exos: readonly ExoBrut[]): string => {
  if (typeof s.titre === 'string' && s.titre.trim()) return s.titre.trim();
  // même règle que titreParDefaut (monProgramme.ts), réduite à ce qui sert ici
  const zones = new Set(exos.map((e) => zoneExo(e.nom as string, { muscle: e.muscle as string })));
  if (zones.has('haut') && zones.has('bas')) return 'Corps entier';
  if (zones.has('bas')) return 'Bas du corps';
  if (zones.has('haut')) return 'Haut du corps';
  return 'Ma séance';
};

/**
 * Le jour du catalogue d'où vient une séance recopiée (« Garder comme mon programme », semaine mixte) : même titre,
 * même nombre d'exercices, au moins la moitié des exercices à la même place. Le programme `origine` d'abord.
 */
export function jourDOrigine(seance: { titre?: unknown; exos: readonly { nom: string }[] }, catalogue: readonly Programme[], origine?: unknown): JourProgramme | null {
  const titre = typeof seance.titre === 'string' ? seance.titre.trim() : '';
  if (!titre || !seance.exos.length) return null;
  const ordre = [...catalogue].sort((x, y) => Number(y.id === origine) - Number(x.id === origine));
  let best = null as { j: JourProgramme; n: number } | null;
  for (const p of ordre) {
    for (const j of p.jours ?? []) {
      if (!j.exos || j.exos.length !== seance.exos.length || j.titre.slice(0, 40).trim() !== titre.slice(0, 40)) continue;
      const n = j.exos.filter((e, i) => e.nom === seance.exos[i].nom).length;
      if (n * 2 >= j.exos.length && (!best || n > best.n)) best = { j, n };
    }
    if (best && p.id === origine) return best.j;
  }
  return best?.j ?? null;
}

/**
 * Une séance de ton programme : chaque exercice hors zone est remplacé (ref = les exercices d'origine, place par
 * place, s'ils sont connus). Renvoie null si rien ne change.
 */
export function reparerSeance(
  s: unknown,
  ref: readonly { nom: string; muscle?: string }[] | null,
  ou: Reparation['ou'],
  ctx: ContexteReparation = {},
): { seance: SeanceBrute; reparations: Reparation[] } | null {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const seance = s as SeanceBrute;
  if (!Array.isArray(seance.exos) || !seance.exos.length) return null;
  const exos = seance.exos as unknown[];
  const lisibles = exos.filter(estExo);
  const titre = titreDe(seance, lisibles);
  const zoneTitre = zoneSeance(typeof seance.titre === 'string' ? seance.titre : '', lisibles.map((e) => ({ nom: e.nom as string, muscle: e.muscle as string | undefined })), ctx.perso);
  const reparations: Reparation[] = [];
  const suite = exos.slice();
  for (let i = 0; i < exos.length; i++) {
    const e = exos[i];
    if (!estExo(e) || typeof e.minutes === 'number') continue;
    const nom = e.nom as string;
    const z = zoneExo(nom, { muscle: e.muscle as string | undefined, perso: ctx.perso });
    const r = ref && ref.length === exos.length ? ref[i] : null;
    const zr = r ? zoneExo(r.nom, { muscle: r.muscle, perso: ctx.perso }) : null;
    // 5 décembre 2026 (contrôle indépendant) : sans exercice d'origine connu, on ne devine plus la zone par le titre de
    // la séance : un curl voulu dans « Jambes » ou un farmer walk dans « Lower » étaient remplacés à tort
    const cible: ZoneStricte | null = zr === 'haut' || zr === 'bas' ? zr : null;
    void zoneTitre;
    if (!horsZone(z, cible)) continue;
    // un exercice en secondes (gainage, porté) n'est jamais remplacé par un exercice en répétitions
    if (e.secondes === true && !(r && (r as { secondes?: boolean }).secondes)) continue;
    const deja = suite.filter(estExo).map((x) => x.nom as string);
    let neuf: { nom: string; muscle: string } | null = null;
    // 1. l'exercice d'origine, s'il est dans la bonne zone, faisable, et pas déjà dans la séance (version B : jamais
    //    la copie de la séance A si un autre équivalent existe)
    if (r && (zr === 'haut' || zr === 'bas')) {
      const dejaSansMoi = deja.filter((x, k) => k !== i);
      const dispoOrig = faisableIci(r.nom, ctx) && !dejaSansMoi.some((x) => cleDoublon(x) === cleDoublon(r.nom));
      if (ou === 'varianteB') neuf = meilleurDansZone(r, cible!, ctx, [...deja, r.nom]) ?? (dispoOrig ? { nom: r.nom, muscle: r.muscle ?? muscleDe(r.nom, '') } : null);
      else neuf = dispoOrig ? { nom: r.nom, muscle: r.muscle ?? muscleDe(r.nom, '') } : meilleurDansZone(r, cible!, ctx, deja);
    }
    // 2. sans origine : le meilleur équivalent d'un autre exercice de la séance, dans la bonne zone
    if (!neuf && cible) {
      for (const x of suite) {
        if (!estExo(x) || x === e || zoneExo(x.nom as string, { muscle: x.muscle as string | undefined, perso: ctx.perso }) !== cible) continue;
        neuf = meilleurDansZone({ nom: x.nom as string, muscle: x.muscle as string | undefined }, cible, ctx, deja);
        if (neuf) break;
      }
    }
    if (!neuf || neuf.nom === nom) continue;
    // séries, répétitions, repos, consigne de place et superset restent ; la consigne liée à l'ancien exercice part
    const { conseil: _c, poidsDuCorps: _p, ...garde } = e;
    suite[i] = { ...garde, nom: neuf.nom, muscle: neuf.muscle || muscleDe(neuf.nom, (e.muscle as string) ?? '') };
    reparations.push({ ou, seance: titre, avant: nom, apres: neuf.nom, zone: cible! });
  }
  return reparations.length ? { seance: { ...seance, exos: suite }, reparations } : null;
}

const exosDe = (s: unknown): { nom: string; muscle?: string }[] | null => {
  if (!s || typeof s !== 'object' || !Array.isArray((s as SeanceBrute).exos)) return null;
  const l = (s as SeanceBrute).exos as unknown[];
  return l.every(estExo) ? (l as ExoBrut[]).map((e) => ({ nom: e.nom as string, ...(typeof e.muscle === 'string' ? { muscle: e.muscle } : {}) })) : null;
};

/**
 * Un de tes programmes, tel qu'il est stocké : ses semaines A et B, ses briques gardées, ses versions B.
 * Origine d'une séance : le jour du catalogue d'où elle vient (même titre, mêmes exercices pour la plupart) ;
 * pour une version B : la séance A de la même brique. Renvoie null si rien ne change.
 */
export function reparerProgrammePersoBrut(pp: unknown, catalogue: readonly Programme[], ctx: ContexteReparation = {}): { perso: Record<string, unknown>; reparations: Reparation[] } | null {
  if (!pp || typeof pp !== 'object' || Array.isArray(pp)) return null;
  const p = pp as Record<string, unknown>;
  const reparations: Reparation[] = [];
  const suite: Record<string, unknown> = { ...p };
  let change = false;
  const refCatalogue = (s: unknown) => {
    const exos = exosDe(s);
    if (!exos) return null;
    const j = jourDOrigine({ titre: (s as SeanceBrute).titre, exos }, catalogue, p.origine);
    return j ? j.exos : null;
  };
  for (const champ of ['semaine', 'semaineB', 'briques'] as const) {
    const liste = p[champ];
    if (!Array.isArray(liste)) continue;
    let ici = false;
    const neuve = liste.map((s) => {
      try {
        const r = reparerSeance(s, refCatalogue(s), 'perso', ctx);
        if (!r) return s;
        ici = true;
        reparations.push(...r.reparations);
        return r.seance;
      } catch {
        return s;
      }
    });
    if (ici) {
      suite[champ] = neuve;
      change = true;
    }
  }
  // les versions B : leur séance A est celle de la même brique (déjà réparée ci dessus)
  if (Array.isArray(p.variantesB)) {
    const semaineA = Array.isArray(suite.semaine) ? (suite.semaine as unknown[]) : [];
    let ici = false;
    const neuve = (p.variantesB as unknown[]).map((b) => {
      try {
        const brique = b && typeof b === 'object' ? (b as SeanceBrute).brique : undefined;
        const a = typeof brique === 'string' ? semaineA.find((x) => !!x && typeof x === 'object' && (x as SeanceBrute).brique === brique) : undefined;
        const r = reparerSeance(b, a ? exosDe(a) : refCatalogue(b), 'varianteB', ctx);
        if (!r) return b;
        ici = true;
        reparations.push(...r.reparations);
        return r.seance;
      } catch {
        return b;
      }
    });
    if (ici) {
      suite.variantesB = neuve;
      change = true;
    }
  }
  return change ? { perso: suite, reparations } : null;
}

/** Toute la liste de tes programmes (brute, telle que stockée). Renvoie null si rien ne change. */
export function reparerListePersoBrute(liste: unknown, catalogue: readonly Programme[], ctx: ContexteReparation = {}): { liste: unknown[]; reparations: Reparation[]; parProgramme: Record<string, Reparation[]> } | null {
  if (!Array.isArray(liste)) return null;
  const reparations: Reparation[] = [];
  const parProgramme: Record<string, Reparation[]> = {};
  let change = false;
  const neuve = liste.map((pp) => {
    const r = reparerProgrammePersoBrut(pp, catalogue, ctx);
    if (!r) return pp;
    change = true;
    reparations.push(...r.reparations);
    const id = typeof (pp as { id?: unknown }).id === 'string' ? (pp as { id: string }).id : '';
    if (id) parProgramme[id] = r.reparations;
    return r.perso;
  });
  return change ? { liste: neuve, reparations, parProgramme } : null;
}

/* ---------------------------------- le message ---------------------------------- */

export type AvisReparation = {
  /** nombre d'exercices remplacés */
  n: number;
  /** la séance concernée, si une seule (titre français) */
  seance?: string;
  /** la zone des exercices retirés quand ils sont tous de la même (haut : « du haut du corps ») */
  retires?: ZoneStricte;
};

/**
 * Ce qu'on dit à l'utilisateur : le nombre d'exercices, la séance si une seule, et d'où venaient les exercices retirés
 * (l'inverse de la zone de la place). Les doublons (même séance, même exercice, à plusieurs endroits) comptent une fois.
 */
export function avisDe(reparations: readonly Reparation[]): AvisReparation | null {
  const vues = new Map<string, Reparation>();
  for (const r of reparations) vues.set(`${r.seance}|${r.avant}|${r.apres}`, r);
  const l = Array.from(vues.values());
  if (!l.length) return null;
  const seances = new Set(l.map((r) => r.seance));
  const zones = new Set(l.map((r) => r.zone));
  const z = zones.size === 1 ? l[0].zone : null;
  return { n: l.length, ...(seances.size === 1 ? { seance: l[0].seance } : {}), ...(z ? { retires: z === 'bas' ? 'haut' : 'bas' } : {}) };
}

/** Le texte du message (français dans le code, traduit à l'affichage) */
export function texteAvisReparation(a: AvisReparation): string {
  // « Lower : bas du corps » se dit « ta séance Lower »
  const seance = a.seance ? traduire(a.seance).split(/\s*:\s*/)[0].trim() || null : null;
  if (seance && a.retires === 'haut') {
    return traduirePluriel(a.n, a.n > 1, 'On a corrigé ton programme : {0} exercice du haut du corps a été remplacé dans ta séance {1}.', 'On a corrigé ton programme : {0} exercices du haut du corps ont été remplacés dans ta séance {1}.', a.n, seance);
  }
  if (seance && a.retires === 'bas') {
    return traduirePluriel(a.n, a.n > 1, 'On a corrigé ton programme : {0} exercice du bas du corps a été remplacé dans ta séance {1}.', 'On a corrigé ton programme : {0} exercices du bas du corps ont été remplacés dans ta séance {1}.', a.n, seance);
  }
  return traduirePluriel(a.n, a.n > 1, 'On a corrigé ton programme : {0} exercice qui ne collait pas à sa séance a été remplacé.', 'On a corrigé ton programme : {0} exercices qui ne collaient pas à leur séance ont été remplacés.', a.n);
}
