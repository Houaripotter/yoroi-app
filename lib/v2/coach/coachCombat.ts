/**
 * Le coach qui relie ta séance à ton sport de combat (6 décembre 2026, Houari : « s'il pratique des sports de combat,
 * lui dire vas y, continue, n'oublie pas, c'est pour ton grip que tu fais ça »).
 *
 * Deux familles :
 *  - « sol » : JJB, judo, lutte, grappling, sambo (on tire, on tient, on contrôle) ;
 *  - « frappe » : boxe, muay thaï, kickboxing, karaté, taekwondo, savate (on frappe, on garde) ;
 *  - le MMA compte comme les deux (on prend la phrase du sol une fois sur deux).
 *
 * Les phrases disent à quoi sert le muscle dans ton sport, en mots de pratiquant. Ce sont des repères de coach,
 * jamais présentés comme venant d'une étude (aucune source citée). Marquage **mot** pour la couleur (TexteColore).
 * Aussi : le conseil « plus ou moins lourd » après une série, d'après la fourchette de répétitions.
 * Code pur, testé dans __tests__/unit/coachCombat.test.ts.
 */
import { traduire } from '@/lib/i18n/tr';

export type FamilleCombat = 'sol' | 'frappe' | 'mixte';

const SOL = ['jjb', 'bjj', 'jiu', 'judo', 'lutte', 'wrestling', 'grappling', 'sambo', 'sumo', 'luta'];
const FRAPPE = ['boxe', 'boxing', 'muay', 'thai', 'kick', 'karate', 'karaté', 'taekwondo', 'savate', 'k1', 'krav', 'kung', 'sanda'];
const MIXTE = ['mma', 'pancrace', 'pankration', 'combat libre', 'shooto'];

function contient(s: string, l: string[]): boolean {
  return l.some((m) => s.includes(m));
}

/** La famille de combat de tes sports, ou null si tu n'en pratiques aucun */
export function familleCombat(sports: readonly string[]): FamilleCombat | null {
  let sol = false;
  let frappe = false;
  for (const brut of sports) {
    const s = String(brut || '').toLowerCase().normalize('NFKC');
    if (contient(s, MIXTE)) return 'mixte';
    if (contient(s, SOL)) sol = true;
    if (contient(s, FRAPPE)) frappe = true;
  }
  if (sol && frappe) return 'mixte';
  return sol ? 'sol' : frappe ? 'frappe' : null;
}

type Groupe = 'avant-bras' | 'dos' | 'jambes' | 'pecs' | 'epaules' | 'triceps' | 'biceps' | 'cou' | 'abdos' | 'mollets';

function groupeDe(muscle: string): Groupe | null {
  const m = String(muscle || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (m.includes('AVANT')) return 'avant-bras';
  if (m.includes('DOS') || m.includes('TRAPEZE') || m.includes('LOMBAIRE')) return 'dos';
  if (m.includes('JAMBE') || m.includes('QUADRI') || m.includes('ISCHIO') || m.includes('FESSIER')) return 'jambes';
  if (m.includes('PECTO')) return 'pecs';
  if (m.includes('EPAULE')) return 'epaules';
  if (m.includes('TRICEPS')) return 'triceps';
  if (m.includes('BICEPS')) return 'biceps';
  if (m.includes('COU')) return 'cou';
  if (m.includes('ABDO') || m.includes('GAINAGE')) return 'abdos';
  if (m.includes('MOLLET')) return 'mollets';
  return null;
}

function phraseSol(g: Groupe): string | null {
  switch (g) {
    case 'avant-bras': return traduire('Allez, continue. N’oublie pas : c’est pour ton **grip**. Tu tiendras tes prises plus longtemps.');
    case 'dos': return traduire('Ton dos, c’est ce qui **tire** et **contrôle** ton adversaire. Chaque répétition compte.');
    case 'jambes': return traduire('Tes jambes, c’est ta **base** : tes projections et ta garde partent d’ici. Tiens bon.');
    case 'pecs': return traduire('Tu pousses pour **faire de la distance** et sortir des mauvaises positions. Allez.');
    case 'epaules': return traduire('Des épaules solides tiennent mieux les **cadres** et protègent tes articulations.');
    case 'triceps': return traduire('Tes triceps servent à **cadrer** et à repousser. Encore une.');
    case 'biceps': return traduire('Tes bras **tirent** et **verrouillent** tes prises. Continue.');
    case 'cou': return traduire('Un cou fort tient mieux ta **posture** quand on te tire la tête. Doucement et propre.');
    case 'abdos': return traduire('Ton gainage **relie** le haut et le bas : chaque passage de garde en a besoin.');
    case 'mollets': return null;
  }
}

function phraseFrappe(g: Groupe): string | null {
  switch (g) {
    case 'avant-bras': return traduire('Des avant-bras solides, ce sont des **poignets** qui tiennent quand tu frappes.');
    case 'dos': return traduire('Un dos solide, c’est une **garde** qui tient et des épaules qui encaissent les rounds.');
    case 'jambes': return traduire('Tes coups partent du sol : tes jambes, c’est ta **puissance**. Allez.');
    case 'pecs': return traduire('Plus de force ici, c’est plus de **puissance** dans tes directs.');
    case 'epaules': return traduire('Tes épaules gardent ta **garde haute** jusqu’au dernier round. Tiens.');
    case 'triceps': return traduire('Tes triceps **finissent** tes directs. Encore une.');
    case 'biceps': return traduire('Des bras forts au **clinch**, c’est toi qui contrôles. Continue.');
    case 'cou': return traduire('Un cou fort tient mieux ta **tête** dans l’échange. Doucement et propre.');
    case 'abdos': return traduire('Ton gainage transmet la **puissance** de tes jambes à tes poings.');
    case 'mollets': return traduire('Tes mollets te gardent **mobile** sur tes appuis, round après round.');
  }
}

/**
 * La phrase « pour ton sport » de l'exercice en cours. alterner : pour le MMA, le côté sol une fois sur deux.
 * Null si tu ne fais pas de combat ou si le muscle n'a pas de lien clair.
 */
export function phraseSport(muscle: string | null | undefined, famille: FamilleCombat | null, alterner = 0): string | null {
  if (!famille || !muscle) return null;
  const g = groupeDe(muscle);
  if (!g) return null;
  if (famille === 'sol') return phraseSol(g);
  if (famille === 'frappe') return phraseFrappe(g);
  return (alterner % 2 === 0 ? phraseSol(g) : phraseFrappe(g)) ?? phraseSol(g) ?? phraseFrappe(g);
}

/**
 * Après une série : plus lourd, pareil ou plus léger, d'après ta fourchette de répétitions.
 * Au dessus du haut de la fourchette : monte. En dessous du bas : allège. Dedans : garde.
 */
export function conseilApresSerie(reps: number, cible: { repsMin: number; repsMax: number } | null | undefined): 'monte' | 'garde' | 'allege' | null {
  if (!cible || !(reps > 0) || !(cible.repsMax > 0)) return null;
  if (reps > cible.repsMax) return 'monte';
  if (cible.repsMin > 0 && reps < cible.repsMin) return 'allege';
  return 'garde';
}
