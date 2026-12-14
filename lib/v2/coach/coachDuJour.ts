/**
 * 6 décembre 2026 (maquettes 21A et 21B, Houari : « un endroit où le coach te dit chaque jour quoi faire ») :
 * le coach du jour, en tête de Séances. Calculs purs, testés dans __tests__/unit/coachDuJour.test.ts.
 *  - un jour de séance : ce qu'il te dit (ta nuit si elle est notée, la séance et sa durée, ta semaine) et ton plan
 *    (l'échauffement, les premiers exercices avec la charge et les répétitions déjà préparées par le programme,
 *    le cardio prévu) ;
 *  - un jour de repos, ou une fois la séance faite : la récupération en quelques gestes, et la prochaine séance.
 * Rien n'est inventé : les charges viennent du programme (vueDuJour), la nuit de ce que tu as noté.
 * Les conseils de récupération sont des règles de coach (marcher, s'étirer, boire, dormir), sans chiffre d'étude.
 */
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { formatDuration } from '@/lib/v2/trainingWeek';
import { aTraduire } from '@/lib/i18n/marqueur';

export type LignePlan = { cle: string; texte: string; droite?: string; teinte: 'peche' | 'bleu' | 'menthe' };
export type ExoPlan = { nom: string; kg: number | null; vise: number; secondes?: boolean; cardio?: boolean };

export type EntreeCoachJour = {
  prenom?: string | null;
  /** la séance du jour, null si repos ou pas de programme */
  seance: { nom: string; minutes: number } | null;
  /** séance déjà faite aujourd'hui */
  faite: boolean;
  /** la prochaine séance prévue (un autre jour) */
  prochaine: { nom: string; quand: string } | null;
  /** la nuit dernière, en minutes, si elle est notée */
  nuitMin: number | null;
  /** séances du programme qui restent cette semaine */
  restantes: number;
};

const heures = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? traduire('{0} h {1}', h, String(m).padStart(2, '0')) : traduire('{0} h', h);
};

/** 8 décembre 2026 : « jeu. 10 déc. » finit déjà par un point, la phrase ne doit pas en ajouter un second */
export const sansPointFinal = (t: string) => t.replace(/[.\s]+$/, '');

/** Ce que le coach te dit ce matin, avec **mots** à colorer */
export function messageCoach(e: EntreeCoachJour): string {
  const salut = e.prenom ? traduire('Bonjour {0}.', e.prenom) : traduire('Bonjour.');
  const nuit = e.nuitMin && e.nuitMin > 0 ? (e.nuitMin < 6 * 60 ? traduire('Nuit courte : **{0}**. Garde une marge aujourd’hui.', heures(e.nuitMin)) : traduire('Tu as dormi **{0}**.', heures(e.nuitMin))) : '';
  if (e.seance && !e.faite) {
    const s = e.seance.minutes > 0 ? traduire('Aujourd’hui c’est **{0}**, environ **{1}**.', e.seance.nom, formatDuration(e.seance.minutes)) : traduire('Aujourd’hui c’est **{0}**.', e.seance.nom);
    const sem = e.restantes > 1 ? traduirePluriel(e.restantes - 1, e.restantes - 1 > 1, 'Après, il en restera **{0}** cette semaine.', 'Après, il en restera **{0}** cette semaine.', e.restantes - 1) : e.restantes === 1 ? traduire('C’est la **dernière** de ta semaine.') : '';
    return [salut, nuit, s, sem].filter(Boolean).join(' ');
  }
  const debut = e.faite ? traduire('Séance faite, **bravo**. Place à la récupération.') : traduire('Jour de **repos**. Ton corps progresse pendant la récupération.');
  const suite = e.prochaine ? traduire('Prochaine séance : **{0}**, {1}.', e.prochaine.nom, sansPointFinal(e.prochaine.quand)) : '';
  return [salut, nuit, debut, suite].filter(Boolean).join(' ');
}

/** Le plan du jour : l'échauffement, 3 exercices au plus avec leur cible, le reste en une ligne, puis le cardio */
export function planDuJour(o: { echauffementMin: number | null; exos: readonly ExoPlan[]; cardio: string | null; nomExo: (n: string) => string; charge: (kg: number) => string }): LignePlan[] {
  const out: LignePlan[] = [];
  if (o.echauffementMin) out.push({ cle: 'echauffement', texte: traduire('Échauffement'), droite: traduire('{0} min', o.echauffementMin), teinte: 'peche' });
  const muscu = o.exos.filter((e) => !e.cardio);
  muscu.slice(0, 3).forEach((e, i) => {
    const cible = e.secondes ? traduire('**{0} s**', e.vise) : e.kg && e.kg > 0 ? traduire('**{0} × {1}**', o.charge(e.kg), e.vise) : traduire('**{0}** répétitions', e.vise);
    out.push({ cle: `exo${i}`, texte: traduire('{0} : {1}', o.nomExo(e.nom), cible), teinte: 'bleu' });
  });
  if (muscu.length > 3) out.push({ cle: 'reste', texte: traduirePluriel(muscu.length - 3, muscu.length - 3 > 1, aTraduire('Puis {0} autre exercice'), aTraduire('Puis {0} autres exercices'), muscu.length - 3), teinte: 'bleu' });
  if (o.cardio) out.push({ cle: 'cardio', texte: o.cardio, teinte: 'menthe' });
  return out;
}

/** Les gestes de récupération d'un jour de repos (règles de coach) */
export const GESTES_RECUP = [
  { cle: 'marche', texte: aTraduire('Marcher 30 minutes, tranquillement') },
  { cle: 'etirements', texte: aTraduire('10 minutes d’étirements') },
  { cle: 'eau', texte: aTraduire('Boire de l’eau tout au long de la journée') },
  { cle: 'sommeil', texte: aTraduire('Te coucher à heure fixe') },
] as const;
