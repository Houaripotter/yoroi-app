/**
 * « Pourquoi ? » sur chaque conseil du coach (5 décembre 2026, assistant). Sans IA en ligne : la raison est calculée
 * sur tes vrais chiffres, en 2 ou 3 phrases simples, avec la source au toucher ou la mention « règle de coach ».
 *  - pourquoiConseilExo : la ligne du coach pendant la séance (conseilExo de coachPartout.ts) ;
 *  - pourquoiConseilBilan : un conseil du bilan de Progrès (bilanForce, avec ses `chiffres`) ;
 *  - pourquoiAvisDuJour : la séance plus légère conseillée par ta forme du jour (formeDuJour.ts).
 * Les sources : seulement lib/v2/programmes/sources.ts. Ce qui n'a pas d'étude est dit « règle de coach ».
 * Chaque phrase passe par traduire(), avec un marquage **mot** pour les mots à colorer (TexteColore). Aucun tiret.
 * Code pur, testé dans __tests__/unit/assistantB.test.ts.
 */
import { traduire } from '@/lib/i18n/tr';
import { chargeDeTravail, type SerieFaite } from '@/lib/v2/programmes/progression';
import type { UnitePoids } from '@/lib/v2/unitePoids';
import type { AvisDuJour } from '@/lib/v2/programmes/formeDuJour';
import { texteCharge, type ConseilBilan, type ConseilExo } from './coachPartout';
import { aTraduire } from '@/lib/i18n/marqueur';

export type RaisonCoach = {
  titre: string;
  /** 2 ou 3 phrases, marquage **mot** */
  phrases: string[];
  /** ids de lib/v2/programmes/sources.ts */
  sources: string[];
  /** une partie de la règle ne vient d'aucune étude */
  regleDeCoach: boolean;
  /** ce qui est règle de coach, dit simplement */
  noteRegle?: string;
};

const PHRASE_PLOTKIN = aTraduire('Ajouter de la charge ou des répétitions donne **autant de muscle** : l’important est de progresser un peu à chaque fois.');

const repsDe = (x: SerieFaite) => Math.round(Number(x.reps) || 0);

/** Les séries de travail d'une séance : celles à la charge de travail, avec des répétitions */
function travailDe(s: SerieFaite[]): SerieFaite[] {
  const w = chargeDeTravail(s);
  return s.filter((x) => (Number(x.weight) || 0) === w && repsDe(x) > 0);
}

/** « 12, 12 et 11 » */
function liste(n: number[]): string {
  if (n.length <= 1) return String(n[0] ?? 0);
  return traduire('{0} et {1}', n.slice(0, -1).join(', '), n[n.length - 1]);
}

/** « 20 kg × 12 », ou « 12 répétitions » au poids du corps */
function niveauTexte(s: SerieFaite[], unite: UnitePoids): string {
  const t = travailDe(s);
  const w = chargeDeTravail(s);
  const best = t.reduce((m, x) => Math.max(m, repsDe(x)), 0);
  return w > 0 ? `${texteCharge(w, unite)} × ${best}` : traduire('{0} répétitions', best);
}

/** Ce que tu as fait la dernière fois, avec tes vrais chiffres */
function phraseFait(s: SerieFaite[], unite: UnitePoids): string {
  const t = travailDe(s);
  const reps = t.map(repsDe);
  const w = chargeDeTravail(s);
  if (!reps.length) return '';
  if (w === 0) return traduire('La dernière fois, au poids du corps : **{0}** répétitions.', liste(reps));
  const kg = texteCharge(w, unite);
  if (reps.length === 1) return traduire('La dernière fois, tu as fait **{0}** répétitions sur ta série à **{1}**.', reps[0], kg);
  if (reps.every((r) => r === reps[0])) return traduire('La dernière fois, tu as fait **{0}** répétitions sur chacune de tes **{1}** séries à **{2}**.', reps[0], reps.length, kg);
  return traduire('La dernière fois, tu as fait **{0}** répétitions sur tes **{1}** séries à **{2}**.', liste(reps), reps.length, kg);
}

/** Pourquoi la ligne du coach pendant la séance. `dernieres` : tes séances sur l'exercice, la plus récente d'abord. */
export function pourquoiConseilExo(c: ConseilExo, o: { dernieres: SerieFaite[][]; haut?: number | null; unite: UnitePoids }): RaisonCoach {
  const r = o.dernieres.filter((s) => s && s.length > 0);
  const der = r[0] ?? [];
  const w = chargeDeTravail(der);
  const reps = travailDe(der).map(repsDe);
  const fait = phraseFait(der, o.unite);
  const ck = texteCharge(c.charge, o.unite);
  const haut = o.haut && o.haut > 0 ? o.haut : null;
  const toutAuHaut = (s: SerieFaite[]) => !!haut && travailDe(s).length > 0 && travailDe(s).every((x) => repsDe(x) >= haut);
  const avec = (titre: string, phrases: string[], sources: string[], noteRegle?: string): RaisonCoach => ({
    titre,
    phrases: phrases.filter(Boolean),
    sources,
    regleDeCoach: !!noteRegle,
    ...(noteRegle ? { noteRegle } : {}),
  });
  switch (c.type) {
    case 'depart':
      return avec(
        traduire('Pourquoi cette fourchette ?'),
        [
          traduire('C’est ta première fois sur cet exercice : pas encore de chiffres à toi.'),
          traduire('La fourchette suit ton objectif. Une charge qui laisse **2 répétitions** en réserve fait progresser sans aller à l’échec.'),
          traduire('La prochaine fois, le coach te dira la charge exacte, d’après ce que tu auras fait aujourd’hui.'),
        ],
        ['refalo2023', 'steele2017rir'],
      );
    case 'monte': {
      const deux = !!r[1] && chargeDeTravail(r[1]) === w && toutAuHaut(r[1]) && toutAuHaut(der);
      const p2 = deux
        ? traduire('Deux séances de suite au **haut de ta fourchette** ({0} répétitions) : on monte d’un cran, à **{1}**.', haut!, ck)
        : haut
          ? traduire('C’est le **haut de ta fourchette** ({0} répétitions) : on monte d’un cran, à **{1}**.', haut, ck)
          : traduire('C’est assez pour monter d’un cran : **{0}**.', ck);
      return avec(traduire('Pourquoi monter la charge ?'), [fait, p2, traduire(PHRASE_PLOTKIN)], ['plotkin2022', 'acsm2009']);
    }
    case 'reps': {
      const p2 = haut && reps.length && reps.every((x) => x >= haut)
        ? traduire('Tu as touché le **haut de ta fourchette** une fois. Encore une séance comme ça à **{0}**, et la charge monte.', ck)
        : haut
          ? traduire('Pour monter, il faut **{0}** répétitions sur chaque série. Pas encore : on garde **{1}** et on vise **{2}**.', haut, ck, c.reps ?? c.derniere.reps)
          : traduire('On garde **{0}** et on vise **{1}** répétitions. La charge montera ensuite.', ck, c.reps ?? c.derniere.reps);
      return avec(traduire('Pourquoi garder la charge ?'), [fait, p2, traduire(PHRASE_PLOTKIN)], ['plotkin2022', 'acsm2009']);
    }
    case 'pdc':
      return avec(
        traduire('Pourquoi une répétition de plus ?'),
        [fait, traduire('Au poids du corps, on progresse en **répétitions** : vise **{0}** aujourd’hui.', c.reps ?? c.derniere.reps + 1), traduire(PHRASE_PLOTKIN)],
        ['plotkin2022'],
      );
    case 'allege':
      return avec(
        traduire('Pourquoi alléger ?'),
        [fait, traduire('Deux séances de suite **sous le bas** de ta fourchette à **{0}** : on redescend à **{1}** pour refaire des séries propres, puis on remonte.', texteCharge(w, o.unite), ck)],
        ['meeusen2013'],
        traduire('Le seuil de deux séances est une règle de coach. L’étude dit qu’une baisse qui dure est un premier signe de fatigue.'),
      );
    case 'doucement':
    default: {
      const p1 = r.length >= 3
        ? traduire('Il y a trois séances : **{0}**. Depuis : **{1}**, puis **{2}**.', niveauTexte(r[2], o.unite), niveauTexte(r[1], o.unite), niveauTexte(r[0], o.unite))
        : fait;
      return avec(
        traduire('Pourquoi y aller doucement ?'),
        [p1, traduire('Une baisse qui dure est souvent de la **fatigue** : on garde la charge, sans chercher de record, et ça revient.')],
        ['meeusen2013'],
        traduire('Le seuil de deux séances est une règle de coach. L’étude dit qu’une baisse qui dure est un premier signe de fatigue.'),
      );
    }
  }
}

/** Pourquoi un conseil du bilan de Progrès (section Force) */
export function pourquoiConseilBilan(cb: ConseilBilan, unite: UnitePoids): RaisonCoach {
  const x = cb.chiffres;
  if (!x) {
    return { titre: traduire('Pourquoi ce conseil ?'), phrases: [cb.texte], sources: cb.sources, regleDeCoach: !!cb.regleDeCoach, ...(cb.regleDeCoach ? { noteRegle: traduire('Ce seuil est une règle de coach, pas une étude.') } : {}) };
  }
  const niveau = x.poidsDuCorps || x.kg === 0 ? traduire('{0} répétitions', x.reps) : `${texteCharge(x.kg, unite)} × ${x.reps}`;
  if (x.type === 'baisse') {
    return {
      titre: traduire('Pourquoi ne pas monter ?'),
      phrases: [
        traduire('**{0}** : tes **2** dernières séances sont sous ton niveau d’avant. La dernière : **{1}**.', x.nom, niveau),
        traduire('Une baisse qui dure est souvent de la **fatigue** : sommeil, semaine chargée. On ne monte pas tant qu’elle est là.'),
      ],
      sources: ['meeusen2013'],
      regleDeCoach: true,
      noteRegle: traduire('Deux séances en dessous : c’est une règle de coach. L’étude dit qu’une baisse qui dure est un premier signe de fatigue.'),
    };
  }
  const p1 = traduire('Ton dernier niveau sur **{0}** : **{1}**, sans faire mieux depuis **{2}** séances.', x.nom, niveau, x.seances);
  const p2 =
    x.objectif === 'perte'
      ? traduire('En perte de poids, garder ta charge est **déjà une réussite** : le but est de garder ton muscle.')
      : x.poidsDuCorps || x.kg === 0
        ? traduire('Au poids du corps, la marche suivante est **une répétition de plus**, ou une version plus dure.')
        : x.suivante
          ? traduire('Tu tiens **{0}** séries à cette charge : tu es prêt pour la marche suivante, **{1}**.', x.seriesALaCharge, texteCharge(x.suivante, unite))
          : traduire('Une seule série à cette charge : on la **consolide** en répétitions avant de monter.');
  return {
    titre: traduire('Pourquoi ce conseil ?'),
    phrases: [p1, p2],
    sources: cb.sources,
    regleDeCoach: true,
    noteRegle: traduire('Le seuil de 3 séances sans progrès est une règle de coach. La consigne, elle, suit l’étude.'),
  };
}

/** « 5 h 40 » */
export function texteNuit(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return traduire('{0} h {1}', Math.floor(m / 60), String(m % 60).padStart(2, '0'));
}

/** Pourquoi la séance plus légère conseillée par ta forme du jour */
export function pourquoiAvisDuJour(avis: AvisDuJour): RaisonCoach | null {
  if (avis.niveau === 'normale') return null;
  const ch = avis.chiffres ?? {};
  const raisons: string[] = [];
  for (const r of avis.raisons) {
    if (r === 'nuit' && typeof ch.nuitMinutes === 'number') raisons.push(traduire('Cette nuit : **{0}** de sommeil. Après un manque de sommeil, la force baisse d’environ **3 %** en moyenne.', texteNuit(ch.nuitMinutes)));
    else if (r === 'forme' && typeof ch.scoreForme === 'number') raisons.push(traduire('Ta forme du matin : **{0}** sur 100.', ch.scoreForme));
    else if (r === 'recup' && typeof ch.recup === 'number') raisons.push(traduire('Ta récupération : **{0}** sur 100.', ch.recup));
    else if (r === 'baisse' && ch.exosEnBaisse?.length) raisons.push(traduire('**{0}** exercices de cette séance sont en dessous depuis 2 séances.', ch.exosEnBaisse.length));
    else {
      const i = avis.raisons.indexOf(r);
      if (avis.phrases[i]) raisons.push(traduire(avis.phrases[i]));
    }
  }
  const conseil = avis.phrases[avis.phrases.length - 1];
  return {
    titre: traduire('Pourquoi une séance plus légère ?'),
    phrases: [...raisons.slice(0, 2), traduire(conseil)],
    sources: avis.sources,
    regleDeCoach: true,
    noteRegle: traduire('Les seuils (moins de 6 h de sommeil, forme sous 40, 2 exercices en baisse) sont des choix de coach. Tu restes libre de faire la séance complète.'),
  };
}
