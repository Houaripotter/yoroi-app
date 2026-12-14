/**
 * 8 décembre 2026 (passe premium, « contenu vrai ») : ce qui vient vraiment de l'entraînement passe devant.
 * L'en-tête d'une publication de séance : le sport, le titre, trois grands chiffres (durée, tonnage ou distance,
 * puis séries, rounds ou exercices), et les records battus (badge « Record »).
 * Jamais de donnée de santé : ni fréquence cardiaque, ni calories, ni poids du corps (le résumé n'en contient pas).
 * Calcul pur : testé dans __tests__/unit/enTeteSeance.test.ts.
 */
import { DECIMAL, traduire, traduirePluriel } from '@/lib/i18n/tr';
import type { ResumePublication } from './fil';
import { aTraduire } from '@/lib/i18n/marqueur';

export interface ChiffreSeance {
  valeur: string;
  libelle: string;
}

export interface EnTeteSeance {
  /** le nom du sport, au dessus du titre (vide si le titre est déjà « Séance de … ») */
  sport: string;
  titre: string;
  chiffres: ChiffreSeance[];
  records: number;
  /** le premier record, en clair (« Développé couché, 100 kg ») */
  record: string | null;
  /** tout dit en une phrase, pour le lecteur d'écran */
  phrase: string;
}

function decimal(n: number, chiffres = 1): string {
  const r = Math.round(n * 10 ** chiffres) / 10 ** chiffres;
  return String(r).replace('.', DECIMAL);
}

/** « 50 min », « 1 h 05 » */
export function dureeCourte(min: number): string {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return traduire('{0} min', m);
  return traduire('{0} h {1}', Math.floor(m / 60), String(m % 60).padStart(2, '0'));
}

/** « 850 kg », « 6,8 t » */
export function tonnageCourt(kg: number): string {
  if (kg >= 1000) return traduire('{0} t', decimal(kg / 1000));
  return traduire('{0} kg', Math.round(kg));
}

export function enTeteSeance(r: ResumePublication, nomSport: (id: string) => string): EnTeteSeance {
  const sport = r.sport ? nomSport(r.sport) : '';
  const titre = r.titre || (sport ? traduire('Séance de {0}', sport) : traduire('Séance du jour'));
  const chiffres: ChiffreSeance[] = [];
  if (r.minutes) chiffres.push({ valeur: dureeCourte(r.minutes), libelle: traduire('Durée') });
  if (r.tonnage_kg) chiffres.push({ valeur: tonnageCourt(r.tonnage_kg), libelle: traduire('Soulevés') });
  else if (r.distance_km) chiffres.push({ valeur: traduire('{0} km', decimal(r.distance_km, 2)), libelle: traduire('Distance') });
  if (r.rounds) chiffres.push({ valeur: String(r.rounds), libelle: traduirePluriel(r.rounds, r.rounds > 1, 'Round', 'Rounds') });
  else if (r.series) chiffres.push({ valeur: String(r.series), libelle: traduirePluriel(r.series, r.series > 1, aTraduire('Série'), aTraduire('Séries')) });
  else if (r.exercices) chiffres.push({ valeur: String(r.exercices), libelle: traduirePluriel(r.exercices, r.exercices > 1, 'Exercice', 'Exercices') });
  const records = Math.max(0, Math.round(Number(r.records ?? 0)) || 0);
  const record = records > 0 && r.record ? r.record : null;
  const morceaux = [titre, ...(r.titre && sport ? [sport] : []), ...chiffres.slice(0, 3).map((c) => `${c.libelle} ${c.valeur}`)];
  if (records) morceaux.push(traduirePluriel(records, records > 1, '{0} record battu', '{0} records battus', records));
  return { sport: r.titre ? sport : '', titre, chiffres: chiffres.slice(0, 3), records, record, phrase: morceaux.join(', ') };
}

/** Le résumé enrichi des records battus pendant la séance (le premier en clair, 80 caractères au plus) */
export function avecRecords(r: ResumePublication, records: { valeur: string; unite: string; exercice: string }[]): ResumePublication {
  if (!records.length) return r;
  const premier = records[0];
  const texte = `${premier.exercice}, ${premier.valeur} ${premier.unite}`.trim().slice(0, 80);
  return { ...r, records: Math.min(records.length, 99), record: texte };
}
