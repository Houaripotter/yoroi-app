/**
 * « Demander à Claude ou ChatGPT » (7 décembre 2026, Houari : « Hevy se connecte à ChatGPT et Claude, YOROI doit
 * l'avoir aussi »). Hevy passe par un connecteur en ligne qui lit le compte. YOROI n'envoie rien : il prépare ici un
 * résumé texte de ton entraînement, que TU copies ou partages toi même dans l'IA de ton choix. Rien ne sort du
 * téléphone sans ton geste.
 *
 * Ce module est pur (aucune lecture de stockage) : l'écran (app/demander-ia.tsx) lui passe tes données, il rend le
 * texte. Tu choisis ce qui est inclus (ChoixResume) ; ce qui touche à ta santé (pesées, fréquence cardiaque,
 * calories) n'est jamais coché par défaut. Ton nom n'est jamais écrit dans le texte.
 * Testé dans __tests__/unit/resumeIA.test.ts.
 */
import type { Training } from '@/lib/database';
import type { ExoProgramme } from '@/lib/v2/programmes/types';
import { versUnitePoids } from '@/lib/v2/unitePoids';
import type { UnitePoids } from '@/lib/v2/unitePoids';
import { DECIMAL, traduire } from '@/lib/i18n/tr';
import { aTraduire } from '@/lib/i18n/marqueur';

export type SemainesResume = 4 | 8;

export type ChoixResume = {
  /** objectif, expérience, sports, jours, temps par séance */
  profil: boolean;
  /** les séances des N dernières semaines, avec exercices, charges et répétitions */
  seances: boolean;
  /** meilleure série par exercice, sur tout ton historique */
  records: boolean;
  /** le programme que tu suis */
  programme: boolean;
  /** santé : tes pesées (poids, masse grasse) */
  pesees: boolean;
  /** santé : fréquence cardiaque et calories des séances */
  cardio: boolean;
  semaines: SemainesResume;
};

/** Par défaut : rien qui touche à la santé */
export const CHOIX_PAR_DEFAUT: ChoixResume = { profil: true, seances: true, records: true, programme: true, pesees: false, cardio: false, semaines: 4 };

export type ProfilResume = {
  /** libellés déjà lisibles (« Prendre du muscle ») */
  objectifs: string[];
  experience?: string | null;
  sports: string[];
  /** 0 = lundi */
  jours?: number[];
  tempsSeance?: number | null;
};

export type ProgrammeResume = {
  titre: string;
  /** « Semaine 3 sur 8 », facultatif */
  ou?: string | null;
  seances: { titre: string; exos: ExoProgramme[] }[];
};

export type PeseeResume = { date: string; weight: number; fat_percent?: number | null };

export type DonneesResume = {
  profil?: ProfilResume | null;
  /** tout l'historique : les séances sont filtrées sur la fenêtre, les records le parcourent en entier */
  trainings: Training[];
  programme?: ProgrammeResume | null;
  pesees?: PeseeResume[];
  unite: UnitePoids;
  maintenant: Date;
  /** nom affiché d'un sport (getSportName) */
  nomSport?: (id: string) => string;
  /** nom affiché d'un exercice (nomFr) */
  nomExo?: (nom: string) => string;
};

/** Au plus : un texte qui tient dans une conversation, même pour qui s'entraîne deux fois par jour */
export const MAX_SEANCES_RESUME = 60;
export const MAX_RECORDS_RESUME = 15;
export const MAX_PESEES_RESUME = 12;

// 7 décembre 2026 (relecture) : chaque libellé est écrit en toutes lettres dans son appel à traduire, la seule forme
// que l'outil des langues (scripts/i18n/langues.py) sait trouver ; un libellé passé en variable n'était jamais
// proposé à la traduction.
/** Les jours, 0 = lundi, dans la langue de l'app */
const nomsJours = () => [traduire('lundi'), traduire('mardi'), traduire('mercredi'), traduire('jeudi'), traduire('vendredi'), traduire('samedi'), traduire('dimanche')];

const p2 = (n: number) => String(n).padStart(2, '0');

/** « 05/12/2026 » : sans tiret, lisible par toutes les IA */
export function dateCourte(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso ?? '');
}

function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

/** « 82,5 » : une décimale au plus, virgule de la langue */
export function nombre(n: number): string {
  const r = Math.round(n * 10) / 10;
  return String(r).replace('.', DECIMAL);
}

function charge(kg: number, u: UnitePoids): string {
  return `${nombre(versUnitePoids(kg, u))} ${u}`;
}

type SerieR = { poids: number; reps: number; echauffement: boolean };

function seriesDe(e: NonNullable<Training['exercises']>[number]): SerieR[] {
  if (Array.isArray(e.setsData) && e.setsData.length) {
    return e.setsData
      .map((s) => ({ poids: Number(s?.weight) || 0, reps: Number(s?.reps) || 0, echauffement: s?.type === 'warmup' }))
      .filter((s) => s.poids > 0 || s.reps > 0);
  }
  const n = Math.max(0, Math.min(Number(e.sets) || 0, 20));
  const poids = Number(e.weight) || 0;
  const reps = Number(e.reps) || 0;
  if (!n || (!poids && !reps)) return [];
  return Array.from({ length: n }, () => ({ poids, reps, echauffement: false }));
}

/** « 80 kg × 8 », « × 12 » au poids du corps */
function texteSerie(s: SerieR, u: UnitePoids): string {
  const base = s.poids > 0 ? `${charge(s.poids, u)} × ${s.reps}` : `× ${s.reps}`;
  return s.echauffement ? `${base} (${traduire('échauffement')})` : base;
}

/** Séries identiques à la suite regroupées : « 80 kg × 8 (3 fois) » */
function texteSeries(series: SerieR[], u: UnitePoids): string {
  const out: string[] = [];
  let i = 0;
  while (i < series.length) {
    let j = i + 1;
    while (j < series.length && series[j].poids === series[i].poids && series[j].reps === series[i].reps && series[j].echauffement === series[i].echauffement) j++;
    const t = texteSerie(series[i], u);
    out.push(j - i > 1 ? `${t} (${traduire('{0} fois', j - i)})` : t);
    i = j;
  }
  return out.join(', ');
}

const cleSeance = (t: Training) => `${(t.date ?? '').slice(0, 10)} ${t.start_time ?? '00:00'}`;

/** Les séances de la fenêtre, la plus récente d'abord */
export function seancesDeLaFenetre(trainings: readonly Training[], semaines: number, maintenant: Date): Training[] {
  const debut = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - semaines * 7 + 1);
  const de = isoLocal(debut);
  const a = isoLocal(maintenant);
  return trainings
    .filter((t) => typeof t?.date === 'string' && t.date.slice(0, 10) >= de && t.date.slice(0, 10) <= a)
    .sort((x, y) => (cleSeance(x) < cleSeance(y) ? 1 : -1));
}

/** Formule d'Epley, comme Records (au delà de 12 répétitions, pas de max estimé) */
function maxEstime(poids: number, reps: number): number {
  if (!(poids > 0) || !(reps > 0) || reps > 12) return 0;
  return reps === 1 ? poids : poids * (1 + reps / 30);
}

export type RecordResume = { nom: string; poids: number; reps: number; date: string; maxEstime: number; fois: number };

/** Meilleure série chargée de chaque exercice (charge la plus lourde, puis le plus de répétitions), les plus faits d'abord */
export function recordsResume(trainings: readonly Training[], nomExo: (n: string) => string = (n) => n): RecordResume[] {
  const par = new Map<string, RecordResume>();
  for (const t of trainings) {
    for (const e of t?.exercises ?? []) {
      if (!e?.name) continue;
      const nom = nomExo(e.name);
      const cle = nom.toLowerCase().trim();
      const series = seriesDe(e).filter((s) => !s.echauffement && s.poids > 0 && s.reps > 0);
      const r = par.get(cle);
      if (r) r.fois += 1;
      if (!series.length) continue;
      const best = series.reduce((a, b) => (b.poids > a.poids || (b.poids === a.poids && b.reps > a.reps) ? b : a));
      const est = Math.max(...series.map((s) => maxEstime(s.poids, s.reps)));
      if (!r) {
        par.set(cle, { nom, poids: best.poids, reps: best.reps, date: (t.date ?? '').slice(0, 10), maxEstime: est, fois: 1 });
      } else {
        if (best.poids > r.poids || (best.poids === r.poids && best.reps > r.reps)) Object.assign(r, { poids: best.poids, reps: best.reps, date: (t.date ?? '').slice(0, 10) });
        r.maxEstime = Math.max(r.maxEstime, est);
      }
    }
  }
  return [...par.values()].sort((a, b) => b.fois - a.fois || b.poids - a.poids).slice(0, MAX_RECORDS_RESUME);
}

/** « 4 × 6 à 8, repos 120 s » */
function texteExoProgramme(e: ExoProgramme, nomExo: (n: string) => string): string {
  const reps = e.minutes ? traduire('{0} min', e.minutes) : e.repsMin === e.repsMax ? `${e.repsMin}` : traduire('{0} à {1}', e.repsMin, e.repsMax);
  const unite = e.secondes ? ' s' : '';
  return traduire('{0} : {1} × {2}, repos {3} s', nomExo(e.nom), e.series, `${reps}${unite}`, e.reposSec);
}

/** Le résumé complet, prêt à coller. Chaque bloc n'apparaît que s'il est choisi et qu'il a quelque chose à dire. */
export function fabriquerResume(d: DonneesResume, choix: ChoixResume): string {
  const nomSport = d.nomSport ?? ((s: string) => s);
  const nomExo = d.nomExo ?? ((s: string) => s);
  const u = d.unite;
  const blocs: string[] = [];
  const debut = new Date(d.maintenant.getFullYear(), d.maintenant.getMonth(), d.maintenant.getDate() - choix.semaines * 7 + 1);

  blocs.push(
    [
      traduire('Mon entraînement, noté dans l’app YOROI, du {0} au {1}.', dateCourte(isoLocal(debut)), dateCourte(isoLocal(d.maintenant))),
      traduire('Charges en {0}. Une série s’écrit « charge × répétitions ».', u),
    ].join('\n'),
  );

  if (choix.profil && d.profil) {
    const p = d.profil;
    const l: string[] = [];
    if (p.objectifs.length) l.push(traduire('Objectif : {0}', p.objectifs.join(', ')));
    if (p.experience) l.push(traduire('Expérience : {0}', p.experience));
    if (p.sports.length) l.push(traduire('Sports pratiqués : {0}', p.sports.join(', ')));
    const jours = (p.jours ?? []).filter((j) => j >= 0 && j <= 6);
    const noms = nomsJours();
    if (jours.length) l.push(traduire('Jours d’entraînement : {0}', jours.map((j) => noms[j]).join(', ')));
    if (p.tempsSeance) l.push(traduire('Temps par séance : {0} min', p.tempsSeance));
    if (l.length) blocs.push([traduire('MON PROFIL'), ...l].join('\n'));
  }

  if (choix.programme && d.programme && d.programme.seances.length) {
    const pr = d.programme;
    const l = [traduire('MON PROGRAMME ACTUEL : {0}', pr.titre)];
    if (pr.ou) l.push(pr.ou);
    pr.seances.forEach((s, i) => {
      if (!s.exos.length) return;
      l.push(traduire('Séance {0}, {1}', i + 1, s.titre));
      for (const e of s.exos) l.push(`  ${texteExoProgramme(e, nomExo)}`);
    });
    blocs.push(l.join('\n'));
  }

  if (choix.seances) {
    const fen = seancesDeLaFenetre(d.trainings, choix.semaines, d.maintenant);
    const l = [traduire('MES SÉANCES DES {0} DERNIÈRES SEMAINES ({1})', choix.semaines, fen.length)];
    if (!fen.length) l.push(traduire('Aucune séance notée sur cette période.'));
    for (const t of fen.slice(0, MAX_SEANCES_RESUME)) {
      const tete: string[] = [dateCourte(t.date), nomSport(t.sport)];
      const duree = Number(t.duration_minutes ?? t.duration) || 0;
      if (duree > 0) tete.push(traduire('{0} min', Math.round(duree)));
      if (Number(t.intensity) > 0) tete.push(traduire('effort {0} sur 10', t.intensity));
      if (Number(t.distance) > 0) tete.push(`${nombre(Number(t.distance))} km`);
      if (Number(t.rounds) > 0) tete.push(traduire('{0} rounds', t.rounds));
      if (choix.cardio) {
        if (Number(t.heart_rate) > 0) tete.push(traduire('FC moyenne {0}', Math.round(Number(t.heart_rate))));
        if (Number(t.max_heart_rate) > 0) tete.push(traduire('FC max {0}', Math.round(Number(t.max_heart_rate))));
        if (Number(t.calories) > 0) tete.push(traduire('{0} kcal', Math.round(Number(t.calories))));
      }
      l.push(tete.join(', '));
      for (const e of t.exercises ?? []) {
        if (!e?.name) continue;
        const series = seriesDe(e);
        if (series.length) l.push(`  ${nomExo(e.name)} : ${texteSeries(series, u)}`);
        else if (Number(e.duration) > 0 || Number(e.distance) > 0) {
          const bouts = [Number(e.duration) > 0 ? traduire('{0} min', nombre(Number(e.duration))) : '', Number(e.distance) > 0 ? `${nombre(Number(e.distance))} km` : ''].filter(Boolean);
          l.push(`  ${nomExo(e.name)} : ${bouts.join(', ')}`);
        }
      }
    }
    if (fen.length > MAX_SEANCES_RESUME) l.push(traduire('(et {0} séances plus anciennes)', fen.length - MAX_SEANCES_RESUME));
    blocs.push(l.join('\n'));
  }

  if (choix.records) {
    const rec = recordsResume(d.trainings, nomExo);
    if (rec.length) {
      const l = [traduire('MES MEILLEURES SÉRIES (tout mon historique)')];
      for (const r of rec) {
        const est = r.maxEstime > 0 && r.reps > 1 ? traduire(', max estimé {0}', charge(r.maxEstime, u)) : '';
        l.push(traduire('{0} : {1} × {2} le {3}{4}', r.nom, charge(r.poids, u), r.reps, dateCourte(r.date), est));
      }
      blocs.push(l.join('\n'));
    }
  }

  if (choix.pesees && d.pesees && d.pesees.length) {
    const p = [...d.pesees].filter((x) => Number(x.weight) > 0).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, MAX_PESEES_RESUME);
    if (p.length) {
      const l = [traduire('MES PESÉES')];
      for (const x of p) {
        const mg = Number(x.fat_percent) > 0 ? traduire(', masse grasse {0} %', nombre(Number(x.fat_percent))) : '';
        l.push(`${dateCourte(x.date)} : ${charge(x.weight, u)}${mg}`);
      }
      blocs.push(l.join('\n'));
    }
  }

  return blocs.join('\n\n');
}

/* ---------------------------------- les demandes toutes prêtes ---------------------------------- */

export type IdDemande = 'analyse' | 'programme' | 'stagne' | 'aucune';

export const DEMANDES: { id: IdDemande; libelle: string }[] = [
  { id: 'analyse', libelle: aTraduire('Analyse mes dernières semaines') },
  { id: 'programme', libelle: aTraduire('Crée moi un programme de 8 semaines') },
  { id: 'stagne', libelle: aTraduire('Pourquoi je stagne au développé couché') },
  { id: 'aucune', libelle: aTraduire('Juste mes données') },
];

/** Le libellé affiché d'une demande, traduit (appels littéraux : voir nomsJours) */
export function libelleDemande(id: IdDemande): string {
  switch (id) {
    case 'analyse': return traduire('Analyse mes dernières semaines');
    case 'programme': return traduire('Crée moi un programme de 8 semaines');
    case 'stagne': return traduire('Pourquoi je stagne au développé couché');
    default: return traduire('Juste mes données');
  }
}

/** Version du format d'import : le bloc que l'IA renvoie porte « yoroi_programme »: 1 */
export const VERSION_FORMAT_IA = 1;

/** Les groupes que l'IA peut donner comme muscle (constants/exerciseLibrary.ts) */
export const MUSCLES_FORMAT = ['PECTORAUX', 'DOS', 'ÉPAULES', 'BICEPS', 'TRICEPS', 'JAMBES', 'ISCHIOS', 'FESSIERS', 'MOLLETS', 'ABDOS', 'AVANT-BRAS', 'CARDIO'];

/** Le modèle du bloc à renvoyer : des clés fixes (jamais traduites), lu par lib/v2/ia/programmeIA.ts */
export function modeleFormat(): string {
  return [
    '```json',
    '{',
    `  "yoroi_programme": ${VERSION_FORMAT_IA},`,
    '  "nom": "Force et volume",',
    '  "semaines": 8,',
    '  "jours": [',
    '    {',
    '      "jour": "lundi",',
    '      "titre": "Haut du corps",',
    '      "exercices": [',
    '        { "nom": "Développé couché", "muscle": "PECTORAUX", "series": 4, "reps": "6 à 8", "repos": 120, "note": "2 répétitions en réserve" },',
    '        { "nom": "Gainage", "muscle": "ABDOS", "series": 3, "reps": "45 s", "repos": 60 }',
    '      ]',
    '    }',
    '  ]',
    '}',
    '```',
  ].join('\n');
}

/** La demande choisie, placée avant le résumé */
export function texteDemande(id: IdDemande, semaines: SemainesResume): string {
  switch (id) {
    case 'analyse':
      return traduire('Analyse mes {0} dernières semaines d’entraînement ci dessous : régularité, progression des charges, volume par muscle, points faibles. Donne moi 3 conseils concrets pour les prochaines semaines.', semaines);
    case 'stagne':
      return traduire('Je stagne au développé couché. À partir de mes séances ci dessous, explique moi les causes probables et propose un plan précis sur 4 à 6 semaines pour repartir.');
    case 'programme':
      return [
        traduire('Crée moi un programme de musculation de 8 semaines adapté à mon profil et à mes séances ci dessous.'),
        traduire('Explique tes choix, puis termine ta réponse par UN SEUL bloc de code json qui suit exactement ce modèle, pour que je l’importe dans mon app YOROI :'),
        modeleFormat(),
        traduire('Règles du bloc : « jour » de lundi à dimanche ; « reps » est un nombre, une fourchette comme « 8 à 12 », ou une durée comme « 45 s » pour un exercice tenu ; « repos » en secondes ; « muscle » parmi {0} ; 15 exercices au plus par jour et 10 séries au plus par exercice. Une seule semaine type : je la répète chaque semaine.', MUSCLES_FORMAT.join(', ')),
      ].join('\n\n');
    default:
      return '';
  }
}

/** Le texte final : la demande, puis le résumé */
export function texteAEnvoyer(id: IdDemande, resume: string, semaines: SemainesResume): string {
  const dem = texteDemande(id, semaines);
  return dem ? `${dem}\n\n${traduire('MES DONNÉES')}\n\n${resume}` : resume;
}

/**
 * Les adresses ouvertes par « Ouvrir Claude » et « Ouvrir ChatGPT » (safeOpenURL, https accepté). Ce sont des liens
 * universels : avec l'app installée, iOS et Android ouvrent l'app ; sans elle, le site. Aucune donnée dans l'adresse :
 * le texte est copié avant, tu le colles toi même dans la conversation.
 */
export const LIENS_IA = {
  claude: 'https://claude.ai/new',
  chatgpt: 'https://chatgpt.com/',
} as const;
export type IdIA = keyof typeof LIENS_IA;
