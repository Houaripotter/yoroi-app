/**
 * Le bilan du mois à poser sur une photo (7 décembre 2026, Houari, d'après les cartes de Hevy vues sur TikTok :
 * « regarde les idées ou les cartes … on doit s'inspirer »). Cinq calques : le calendrier du mois, quatre chiffres
 * comparés au mois d'avant, les douze derniers mois en barres, les muscles travaillés, les records du mois.
 * Données pures, aucun composant. Dessin : components/yoroi/v2/partage/CartesMois.tsx.
 */
import type { Training } from '@/lib/database';
import { durationOf, tonnage } from '@/lib/v2/trainingWeek';
import { recordsDe, trier } from '@/lib/v2/cartes/exploits';
import { musclesDeSeance } from '@/lib/v2/cartes/donneesEnPlus';
import { traduire } from '@/lib/i18n/tr';

export const NOMS_MOIS = [traduire('janvier'), traduire('février'), traduire('mars'), traduire('avril'), traduire('mai'), traduire('juin'), traduire('juillet'), traduire('août'), traduire('septembre'), traduire('octobre'), traduire('novembre'), traduire('décembre')];

export type ChiffreMois = { valeur: number; avant: number };

export type MoisClassique = {
  /** AAAA-MM */
  mois: string;
  /** « novembre » */
  nom: string;
  annee: number;
  /** cases vides avant le 1er (semaine qui commence le lundi) */
  decalage: number;
  /** un par jour du mois, du 1er au dernier */
  jours: boolean[];
  seances: ChiffreMois;
  volumeKg: ChiffreMois;
  dureeMin: ChiffreMois;
  records: ChiffreMois;
  /** les douze mois qui finissent par ce mois, du plus ancien au plus récent */
  annee12: { lettre: string; volumeKg: number; seances: number }[];
  /** les groupes musculaires du mois, du plus travaillé au moins travaillé */
  groupes: { nom: string; series: number }[];
  /** les records du mois, le plus récent en premier */
  listeRecords: { exercice: string; valeur: string; unite: string }[];
};

const pad = (n: number) => String(n).padStart(2, '0');
const jourDe = (t: Training) => String(t.date ?? '').slice(0, 10);

/** AAAA-MM du mois d'avant */
export function moisAvant(mois: string, n = 1): string {
  const [y, m] = mois.split('-').map(Number);
  const d = new Date(y, m - 1 - n, 1, 12);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** Le bilan d'un mois, null sans aucune séance ce mois-là */
export function bilanDuMois(trainings: Training[], mois: string): MoisClassique | null {
  const tries = trier(trainings);
  const du = (m: string) => tries.filter((t) => jourDe(t).slice(0, 7) === m);
  const ceMois = du(mois);
  if (!ceMois.length) return null;
  const prec = du(moisAvant(mois));
  const [y, m] = mois.split('-').map(Number);
  const nbJours = new Date(y, m, 0).getDate();
  const faits = new Set(ceMois.map(jourDe));
  const jours = Array.from({ length: nbJours }, (_, i) => faits.has(`${mois}-${pad(i + 1)}`));
  const decalage = (new Date(y, m - 1, 1, 12).getDay() + 6) % 7;

  const recordsDuMois = (liste: Training[]) => {
    const out: { exercice: string; valeur: string; unite: string }[] = [];
    for (const t of liste) {
      const avant = tries.slice(0, tries.indexOf(t));
      for (const r of recordsDe(t, avant)) {
        if (r.type === 'record_charge') out.push({ exercice: r.accroche, valeur: r.hero.value, unite: r.hero.unit ?? 'kg' });
      }
    }
    return out;
  };
  const recs = recordsDuMois(ceMois);
  const recsPrec = recordsDuMois(prec);

  const somme = (l: Training[], f: (t: Training) => number) => l.reduce((s, t) => s + f(t), 0);
  const lettres = traduire('J,F,M,A,M,J,J,A,S,O,N,D').split(',');
  const annee12 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => {
    const mm = moisAvant(mois, n);
    const l = du(mm);
    return { lettre: lettres[Number(mm.slice(5, 7)) - 1] ?? '', volumeKg: Math.round(somme(l, tonnage)), seances: l.length };
  });

  const parGroupe = new Map<string, number>();
  for (const t of ceMois) for (const g of musclesDeSeance(t)?.groupes ?? []) parGroupe.set(g.nom, (parGroupe.get(g.nom) ?? 0) + g.series);
  const groupes = [...parGroupe.entries()].map(([nom, series]) => ({ nom, series })).sort((a, b) => b.series - a.series);

  return {
    mois,
    nom: NOMS_MOIS[m - 1] ?? '',
    annee: y,
    decalage,
    jours,
    seances: { valeur: ceMois.length, avant: prec.length },
    volumeKg: { valeur: Math.round(somme(ceMois, tonnage)), avant: Math.round(somme(prec, tonnage)) },
    dureeMin: { valeur: Math.round(somme(ceMois, durationOf)), avant: Math.round(somme(prec, durationOf)) },
    records: { valeur: recs.length, avant: recsPrec.length },
    annee12,
    groupes,
    listeRecords: recs.reverse(),
  };
}

/** « ↑ 3 », « ↓ 12 % », null quand il n'y a rien à comparer ou que rien ne change */
export function ecartTexte(c: ChiffreMois, enPourcent = false): { texte: string; hausse: boolean } | null {
  if (c.avant <= 0 || c.valeur === c.avant) return null;
  const hausse = c.valeur > c.avant;
  const d = enPourcent ? `${Math.round((Math.abs(c.valeur - c.avant) / c.avant) * 100)} %` : String(Math.abs(c.valeur - c.avant));
  return { texte: `${hausse ? '↑' : '↓'} ${d}`, hausse };
}
