/**
 * 8 décembre 2026 (Houari : « le coach dit trop peu, je veux 5 à 7 lignes avec du vrai contenu ») :
 * la bulle du coach en tête de Séances, onglet Coach. Calculs purs, testés dans __tests__/unit/bulleCoach.test.ts.
 *
 * Chaque phrase s'appuie sur une donnée réelle de l'app et n'apparaît que si cette donnée existe :
 *  1. bonjour, puis ta journée (la séance prévue, ou TOUTES les séances faites aujourd'hui, ou le repos) ;
 *  2. un temps fort : un record battu aujourd'hui, sinon ta plus forte progression des 12 dernières semaines,
 *     sinon un exercice qui stagne (analyse du coach, lib/v2/coach/analyseHistorique.ts) ;
 *  3. ta semaine : séances faites sur ton objectif, et ta série de semaines tenues ;
 *  4. ta récupération : ta nuit si elle est notée, ton score de récupération s'il existe (lib/v2/accueil/forme.ts) ;
 *  5. la suite : la prochaine séance, avec la charge déjà préparée par ton programme pour son premier exercice.
 * Au plus 2 de ces temps (2, 3, 4) en plus de la base, dans cet ordre de priorité : 5 à 7 lignes à l'écran.
 *
 * Marquage : **mot** en bleu gras, !!mot!! en doré pour un record (lib/v2/texte/segmentsColores.ts).
 * Les tournures changent selon la date, toujours la même pour un jour donné (pas de hasard à chaque affichage).
 * Rien d'inventé, pas de flatterie vide, pas de conseil médical.
 */
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { formatDuration } from '@/lib/v2/trainingWeek';
import { joursEntre, passagesParExo, JOURS_FENETRE_PROGRES } from '@/lib/v2/coach/analyseHistorique';
import type { SeanceLue } from '@/lib/v2/coach/analyseHistorique';

export type EntreeBulle = {
  prenom?: string | null;
  /** jour local, AAAA-MM-JJ : choisit la tournure du jour */
  jour: string;
  /** la séance du programme prévue aujourd'hui, pas encore faite */
  seance: { nom: string; minutes: number } | null;
  /** séances faites aujourd'hui (toutes), null si aucune */
  aujourdhui: { n: number; minutes: number; nom: string | null } | null;
  /** records battus aujourd'hui, déjà mis en forme (« Squat », « 100 kg × 5 ») */
  records: { nom: string; valeur: string }[];
  /** la plus forte progression récente (« Presse à cuisses », « 39 kg », « octobre ») */
  progression: { nom: string; gain: string; depuis: string } | null;
  /** un exercice sans progrès depuis plusieurs séances */
  stagnation: { nom: string; seances: number } | null;
  /** ta semaine : séances faites, objectif (0 sans objectif), semaines d'affilée tenues */
  semaine: { faites: number; objectif: number; serie: number } | null;
  /** séances du programme qui restent cette semaine (aujourd'hui compris) */
  restantes: number;
  /** la nuit dernière, en minutes, si elle est notée */
  nuitMin: number | null;
  /** le score de récupération du jour et son niveau (« En forme ») */
  forme: { score: number; niveau: string } | null;
  /** la prochaine séance (un autre jour), avec la charge préparée pour son premier exercice */
  prochaine: { nom: string; quand: string; vise?: { nom: string; charge: string } | null } | null;
};

/** Une tournure parmi n, la même toute la journée */
export function tournure(jour: string, sel: string, n: number): number {
  if (n <= 1) return 0;
  let h = 0;
  const s = `${jour}|${sel}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % n;
}

const heures = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? traduire('{0} h {1}', h, String(m).padStart(2, '0')) : traduire('{0} h', h);
};

/** « jeu. 10 déc. » finit déjà par un point : la phrase n'en ajoute pas un second */
const sansPoint = (t: string) => t.replace(/[.\s]+$/, '');
const plein = (s: string | null | undefined): s is string => typeof s === 'string' && s.trim().length > 0 && !/undefined|null|NaN/.test(s);

function phraseJour(e: EntreeBulle): string {
  const j = e.jour;
  if (e.seance && !e.aujourdhui) {
    const nom = e.seance.nom;
    if (e.seance.minutes > 0) {
      const d = formatDuration(e.seance.minutes);
      return [
        () => traduire('Aujourd’hui c’est **{0}**, environ **{1}**.', nom, d),
        () => traduire('Au programme : **{0}**, compte **{1}**.', nom, d),
        () => traduire('Ta séance du jour : **{0}**, environ **{1}**.', nom, d),
      ][tournure(j, 'seance', 3)]();
    }
    return traduire('Aujourd’hui c’est **{0}**.', nom);
  }
  const a = e.aujourdhui;
  if (a && a.n > 1) {
    const d = a.minutes > 0 ? formatDuration(a.minutes) : null;
    if (d) {
      return [
        () => traduire('Tu as fait **{0} séances** aujourd’hui, **{1}** au total.', a.n, d),
        () => traduire('**{0} séances** aujourd’hui, **{1}** en tout.', a.n, d),
      ][tournure(j, 'plusieurs', 2)]();
    }
    return traduire('Tu as fait **{0} séances** aujourd’hui.', a.n);
  }
  if (a) {
    const d = a.minutes > 0 ? formatDuration(a.minutes) : null;
    if (plein(a.nom) && d) {
      return [
        () => traduire('Séance faite : **{0}**, **{1}**.', a.nom, d),
        () => traduire('**{0}** bouclée en **{1}**.', a.nom, d),
        () => traduire('C’est fait : **{0}**, **{1}** de travail.', a.nom, d),
      ][tournure(j, 'faite', 3)]();
    }
    if (plein(a.nom)) return traduire('Séance faite : **{0}**.', a.nom);
    return traduire('Séance faite, **bravo**.');
  }
  return [
    () => traduire('Aujourd’hui, jour de **repos**.'),
    () => traduire('Pas de séance aujourd’hui : **repos**.'),
    () => traduire('Jour de **repos** : tes muscles se reconstruisent.'),
  ][tournure(j, 'repos', 3)]();
}

function phraseTempsFort(e: EntreeBulle): string {
  const j = e.jour;
  const rec = e.records.filter((r) => plein(r.nom) && plein(r.valeur));
  if (rec.length === 1) {
    const r = rec[0];
    return [
      () => traduire('Record battu : !!{0}, {1}!!.', r.nom, r.valeur),
      () => traduire('Nouveau record sur **{0}** : !!{1}!!.', r.nom, r.valeur),
    ][tournure(j, 'record', 2)]();
  }
  if (rec.length > 1) {
    const r = rec[0];
    return traduire('!!{0} records!! aujourd’hui, dont **{1}** à !!{2}!!.', rec.length, r.nom, r.valeur);
  }
  const p = e.progression;
  if (p && plein(p.nom) && plein(p.gain) && plein(p.depuis)) {
    return [
      () => traduire('Ta plus belle progression : **+{0}** sur **{1}** depuis **{2}**.', p.gain, p.nom, p.depuis),
      () => traduire('Sur **{0}**, tu as pris **+{1}** depuis **{2}**.', p.nom, p.gain, p.depuis),
      () => traduire('**{0}** : **+{1}** depuis **{2}**.', p.nom, p.gain, p.depuis),
    ][tournure(j, 'progression', 3)]();
  }
  const s = e.stagnation;
  if (s && plein(s.nom) && s.seances > 0) {
    return [
      () => traduirePluriel(s.seances, s.seances > 1, '**{0}** ne bouge plus depuis **{1} séance**.', '**{0}** ne bouge plus depuis **{1} séances**.', s.nom, s.seances),
      () => traduirePluriel(s.seances, s.seances > 1, 'À surveiller : **{0}**, sans progrès depuis **{1} séance**.', 'À surveiller : **{0}**, sans progrès depuis **{1} séances**.', s.nom, s.seances),
    ][tournure(j, 'stagnation', 2)]();
  }
  return '';
}

function phraseSemaine(e: EntreeBulle): string {
  const s = e.semaine;
  const j = e.jour;
  if (s && s.objectif > 0) {
    let t: string;
    if (s.faites >= s.objectif) {
      t = [
        () => traduirePluriel(s.objectif, s.objectif > 1, 'Objectif de la semaine **tenu** : **{0}** sur **{1}** séance.', 'Objectif de la semaine **tenu** : **{0}** sur **{1}** séances.', s.faites, s.objectif),
        () => traduire('Ta semaine est **bouclée** : **{0}** sur **{1}**.', s.faites, s.objectif),
      ][tournure(j, 'semaineTenue', 2)]();
    } else {
      t = [
        () => traduirePluriel(s.objectif, s.objectif > 1, 'Cette semaine : **{0}** sur **{1}** séance.', 'Cette semaine : **{0}** sur **{1}** séances.', s.faites, s.objectif),
        () => traduire('Tu en es à **{0}** sur **{1}** cette semaine.', s.faites, s.objectif),
      ][tournure(j, 'semaine', 2)]();
    }
    if (s.serie >= 2) t += ` ${traduire('**{0} semaines** d’affilée.', s.serie)}`;
    return t;
  }
  // sans objectif : ce qui reste du programme, un jour de séance
  if (e.seance && !e.aujourdhui) {
    if (e.restantes > 1) return traduirePluriel(e.restantes - 1, e.restantes - 1 > 1, 'Après, il en restera **{0}** cette semaine.', 'Après, il en restera **{0}** cette semaine.', e.restantes - 1);
    if (e.restantes === 1) return traduire('C’est la **dernière** de ta semaine.');
  }
  return '';
}

function phraseRecup(e: EntreeBulle): string {
  const nuit = e.nuitMin && e.nuitMin > 0 ? e.nuitMin : null;
  const f = e.forme && e.forme.score > 0 && plein(e.forme.niveau) ? e.forme : null;
  if (nuit && nuit < 6 * 60) {
    return f
      ? traduire('Nuit courte : **{0}**, récupération à **{1}**. Garde une marge.', heures(nuit), f.score)
      : traduire('Nuit courte : **{0}**. Garde une marge aujourd’hui.', heures(nuit));
  }
  if (nuit && f) {
    return [
      () => traduire('Tu as dormi **{0}**, récupération à **{1}** : **{2}**.', heures(nuit), f.score, f.niveau.toLocaleLowerCase()),
      () => traduire('Nuit de **{0}**, récupération **{1}** sur 100.', heures(nuit), f.score),
    ][tournure(e.jour, 'recup', 2)]();
  }
  if (nuit) return traduire('Tu as dormi **{0}**.', heures(nuit));
  if (f) return traduire('Récupération à **{0}** sur 100 : **{1}**.', f.score, f.niveau.toLocaleLowerCase());
  return '';
}

function phraseSuite(e: EntreeBulle): string {
  const p = e.prochaine;
  if (!p || !plein(p.nom)) return '';
  const quand = plein(p.quand) ? sansPoint(p.quand) : '';
  const base = quand ? traduire('Prochaine séance : **{0}**, {1}.', p.nom, quand) : traduire('Prochaine séance : **{0}**.', p.nom);
  const v = p.vise;
  if (v && plein(v.nom) && plein(v.charge)) {
    return `${base} ${[
      () => traduire('Vise **{0}** sur **{1}**.', v.charge, v.nom),
      () => traduire('Premier objectif : **{0}** sur **{1}**.', v.charge, v.nom),
    ][tournure(e.jour, 'vise', 2)]()}`;
  }
  return base;
}

/** Le message de la bulle, avec **mots** en bleu et !!records!! en doré */
export function messageBulle(e: EntreeBulle): string {
  const salut = plein(e.prenom) ? traduire('Bonjour {0}.', e.prenom.trim()) : traduire('Bonjour.');
  const extras = [phraseTempsFort(e), phraseSemaine(e), phraseRecup(e)].filter(plein).slice(0, 2);
  const suite = e.seance && !e.aujourdhui ? '' : phraseSuite(e);
  return [salut, phraseJour(e), ...extras, suite].filter(plein).join(' ');
}

/**
 * La plus forte hausse de charge des 12 dernières semaines (JOURS_FENETRE_PROGRES) : charge la plus lourde
 * de la fenêtre moins celle du premier passage de la fenêtre. Au moins 3 passages, un passage dans les
 * 14 derniers jours, au moins 2,5 kg de mieux. Au poids du corps, rien. null sinon.
 */
export function progressionRecente(seances: readonly SeanceLue[], aujourdhui: string): { nom: string; kg: number; depuis: string } | null {
  let best: { nom: string; kg: number; depuis: string } | null = null;
  passagesParExo(seances).forEach((v) => {
    const f = v.passages.filter((p) => joursEntre(p.date, aujourdhui) <= JOURS_FENETRE_PROGRES && joursEntre(p.date, aujourdhui) >= 0);
    if (f.length < 3) return;
    if (joursEntre(f[f.length - 1].date, aujourdhui) > 14) return;
    const premier = f[0].niveau.kg;
    if (!(premier > 0)) return;
    const haut = f.reduce((m, p) => Math.max(m, p.niveau.kg), 0);
    const gain = Math.round((haut - premier) * 10) / 10;
    if (gain >= 2.5 && (!best || gain > best.kg)) best = { nom: v.nom, kg: gain, depuis: f[0].date };
  });
  return best;
}
