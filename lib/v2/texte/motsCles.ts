/**
 * Mots importants d'une consigne de technique, mis en couleur (30 novembre 2026, Houari : « il faut guider les
 * utilisateurs, comment se poster, avec une couleur sur les mots importants »).
 * Repérés automatiquement dans le texte français : parties du corps, angles, respiration, contrôle, et les gestes
 * à éviter. Dans les autres langues le texte reste uni (les traductions ne gardent pas les mêmes mots).
 * Donnees pures, testees dans __tests__/unit/motsCles.test.ts.
 */

const CORPS = [
  'omoplates?', 'coudes?', 'genoux', 'genou', 'poignets?', 'épaules?', 'hanches?', 'bassin', 'talons?', 'pointes? de pieds?',
  'pieds?', 'dos droit', 'dos plat', 'dos', 'buste', 'poitrine', 'pectoraux', 'menton', 'regard', 'abdos', 'abdominaux',
  'fessiers?', 'nombril', 'sternum', 'colonne', 'nuque', 'tête', 'avant bras', 'bras', 'jambes?', 'cuisses?', 'tibias?',
  'mollets?', 'chevilles?', 'trapèzes?', 'dorsaux', 'lombaires', 'ischios', 'quadriceps', 'triceps', 'biceps',
];
const ACTIONS = [
  'expire[sz]?', 'expirant', 'inspire[sz]?', 'inspirant', 'souffle', 'respire[sz]?', 'contrôle', 'lentement', 'gainé(?:e|s|es)?',
  'serré(?:e|s|es)?', 'verrouillé(?:e|s|es)?', 'tendus?', 'tendues?', 'pliés?', 'pliées?', 'droits?', 'droites?', 'neutres?',
  'alignés?', 'alignées?', 'parallèles?', '\\d+ degrés', 'au dessus', 'sous contrôle', 'à plat',
  'rebondir', 'élan', 'cambrer', 'arrondir', 'balancer', 'hausser', 'bloquer', 'décoller', 'verrouiller',
];

const RE = new RegExp(`(^|[^\\p{L}\\d])(${[...CORPS, ...ACTIONS].sort((a, b) => b.length - a.length).join('|')})(?=$|[^\\p{L}\\d])`, 'giu');

export type Morceau = { t: string; cle: boolean };

/** Le texte découpé en morceaux, les mots importants marqués `cle` ; en dehors du français, un seul morceau uni */
export function motsCles(texte: string, langue: string): Morceau[] {
  if (langue !== 'fr' || !texte) return [{ t: texte, cle: false }];
  const out: Morceau[] = [];
  let dernier = 0;
  for (const m of texte.matchAll(RE)) {
    const debut = (m.index ?? 0) + m[1].length;
    if (debut > dernier) out.push({ t: texte.slice(dernier, debut), cle: false });
    out.push({ t: m[2], cle: true });
    dernier = debut + m[2].length;
  }
  if (dernier < texte.length) out.push({ t: texte.slice(dernier), cle: false });
  return out.length ? out : [{ t: texte, cle: false }];
}
