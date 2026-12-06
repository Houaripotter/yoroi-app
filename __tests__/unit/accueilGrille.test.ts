/**
 * Grille de l'accueil (16 octobre 2026) : rangement des tuiles sans trou, couleurs de domaine lisibles (AA),
 * conseil du jour qui ne repete pas la tuile Ta semaine.
 */
import { rangees } from '@/lib/v2/accueil/grille';
import type { TuileGrille } from '@/lib/v2/accueil/grille';
import { conseilDuJour } from '@/lib/v2/accueil/conseil';
import { appliquerPalette } from '@/components/yoroi/livePalette';
import { domaineDuLien, teinte } from '@/components/yoroi/v2/accueil/domaines';
import type { Domaine } from '@/components/yoroi/v2/accueil/domaines';

const d = (cle: string, groupe = 'a'): TuileGrille<string> => ({ cle, taille: 'demi', contenu: cle, groupe });
const p = (cle: string, groupe = 'a'): TuileGrille<string> => ({ cle, taille: 'pleine', contenu: cle, groupe });
const forme = (r: ReturnType<typeof rangees<string>>) => r.map((x) => x.tuiles.map((t) => t.cle).join('+'));

describe('rangees', () => {
  it('range les demi tuiles deux par deux, les pleines seules', () => {
    expect(forme(rangees([p('prochaine'), d('semaine'), d('derniere'), d('recup', 'f'), d('sommeil', 'f'), d('eau', 'f'), d('mesures', 'f'), p('mois', 'm')]))).toEqual([
      'prochaine',
      'semaine+derniere',
      'recup+sommeil',
      'eau+mesures',
      'mois',
    ]);
  });
  it('une demi tuile seule prend toute la largeur (aucun trou)', () => {
    expect(forme(rangees([d('semaine'), p('conseil', 'c'), d('a', 'x'), d('b', 'x'), d('c', 'x')]))).toEqual(['semaine', 'conseil', 'a+b', 'c']);
  });
  it('ne colle jamais deux tuiles de blocs differents', () => {
    expect(forme(rangees([d('semaine', 'semaine'), d('recup', 'forme'), d('sommeil', 'forme')]))).toEqual(['semaine', 'recup+sommeil']);
  });
  it('ignore les tuiles absentes et garde des cles uniques', () => {
    const r = rangees([null, d('x'), false, undefined, d('y')]);
    expect(forme(r)).toEqual(['x+y']);
    expect(new Set(r.map((x) => x.cle)).size).toBe(r.length);
    expect(rangees([])).toEqual([]);
  });
});

function lum(h: string): number {
  const c = [0, 2, 4].map((i) => parseInt(h.replace('#', '').slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('couleurs de domaine', () => {
  const domaines: Domaine[] = ['poids', 'seances', 'forme', 'eau', 'mensurations', 'competition'];
  afterAll(() => appliquerPalette(false));
  it.each([
    ['clair', false, '#1D2029', '#4A4E5A'],
    ['sombre', true, '#ECEAE3', '#B8BBC6'],
  ])('%s : accent, encre et encre secondaire lisibles sur chaque pastel (AA)', (_n, sombre, encre, encre2) => {
    appliquerPalette(sombre as boolean);
    for (const k of domaines) {
      const t = teinte(k);
      expect([k, ratio(t.texte, t.fond) >= 4.5]).toEqual([k, true]);
      expect([k, ratio(encre as string, t.fond) >= 4.5]).toEqual([k, true]);
      expect([k, ratio(encre2 as string, t.fond) >= 4.5]).toEqual([k, true]);
      expect([k, ratio(t.surPlein, t.plein) >= 4.5]).toEqual([k, true]);
    }
  });
  it('aucun domaine n’est rouge (rouge reserve aux records et aux erreurs)', () => {
    appliquerPalette(false);
    const rouges = ['#B0282E', '#EC7A70'];
    for (const k of domaines) expect(rouges).not.toContain(teinte(k).texte);
  });
  it('le conseil prend la couleur de son sujet', () => {
    expect(domaineDuLien('/poids-detail')).toBe('poids');
    expect(domaineDuLien('/pesee')).toBe('poids');
    expect(domaineDuLien('/readiness-detail')).toBe('forme');
    expect(domaineDuLien('/seances')).toBe('seances');
    expect(domaineDuLien(undefined)).toBe('seances');
  });
});

describe('conseil du jour sans doublon avec Ta semaine', () => {
  // vendredi 16 octobre 2026, 1 seance lundi, objectif 3 : le conseil disait « Encore 2 séances »
  const now = new Date('2026-10-16T18:00:00');
  const trainings = [{ id: 1, sport: 'jjb', date: '2026-10-12' }] as any[];
  it('sans la tuile semaine : le conseil d’objectif reste possible', () => {
    expect(conseilDuJour({ trainings, lastWeighIso: '2026-10-15', goal: 3, now }).title).toMatch(/^Encore/);
  });
  it('avec la tuile semaine : il passe au conseil suivant', () => {
    expect(conseilDuJour({ trainings, lastWeighIso: '2026-10-15', goal: 3, now, semaineVisible: true }).title).not.toMatch(/^Encore|Semaine tenue/);
  });
});

describe('competitions : seulement les tiennes', () => {
  const fs = require('fs');
  const path = require('path');
  const lire = (rel: string) => fs.readFileSync(path.resolve(__dirname, '..', '..', rel), 'utf8');

  it('la liste verifiee n’est plus importee nulle part (fichier garde, usages retires)', () => {
    for (const f of ['components/yoroi/v2/accueil/Grille.tsx', 'lib/demoDataService.ts', 'app/(tabs)/index.tsx']) expect([f, /from '@\/lib\/v2\/competition\/verifiees'|require\('@\/lib\/v2\/competition\/verifiees'\)/.test(lire(f))]).toEqual([f, false]);
  });
  it('la demo ne cree aucune competition, et nettoie celles des anciennes versions', () => {
    const demo = lire('lib/demoDataService.ts');
    const grille = lire('components/yoroi/v2/accueil/Grille.tsx');
    const cle = /CLE_DEMO_ACTIVE = '([^']+)'/.exec(grille)?.[1];
    expect(demo).toContain(`DEMO_ACTIVE_KEY = '${cle}'`);
    // 17 octobre nuit (Houari : « enlève les compétitions par défaut ») : ni a venir, ni passee
    expect(demo).not.toMatch(/addCompetition\(/);
    expect(demo).not.toMatch(/statut: 'a_venir'/);
    expect(demo).toMatch(/stats\.competitions = 0;/);
    const { COMPETITIONS_INVENTEES_DEMO } = require('@/lib/v2/competition/verifiees');
    for (const ancien of COMPETITIONS_INVENTEES_DEMO as string[]) expect(demo).not.toContain(`nom: '${ancien}'`);
    // le nettoyage retire les competitions inventees quelle que soit leur date, et detache les combats de Heny
    expect(demo).toMatch(/DELETE FROM competitions WHERE nom IN \(\$\{marques\}\)`/);
    expect(demo).toMatch(/UPDATE combats SET competition_id = NULL WHERE competition_id IN/);
    const liste = demo.slice(demo.indexOf('export const COMPETITIONS_INVENTEES_DEMO'), demo.indexOf('const DEMO_PAST_ONLY_TABLES'));
    for (const n of ['Championnat Regional PACA', 'Open de Toulouse', 'Open des Lavandes', 'Open des Garrigues', 'Tournoi des Collines']) expect(liste).toContain(`'${n}',`);
    // les combats de la demo restent, sans competition liee
    expect(demo).toMatch(/const c1 = null;/);
    expect(demo).toMatch(/await addCombat\(c as never\)/);
  });
  it('sans competition a venir, rien sur l’accueil ; libelle de source seulement pour tes saisies', () => {
    const src = lire('app/(tabs)/index.tsx');
    expect(src).toMatch(/return data\.competition && !competitionProche \? \[\{ cle: 'competition'/);
    const grille = lire('components/yoroi/v2/accueil/Grille.tsx');
    expect(grille).toMatch(/if \(!c\) return null;/);
    expect(grille).toMatch(/const origine = demo === false \? (traduire\()?'Ajoutée par toi'\)? : null;/);
    expect(grille).not.toMatch(/Exemple de la démo/);
  });
});

describe('cloche : point rouge des notifications non lues', () => {
  it('le point prend la couleur d’alerte du theme', () => {
    const fs = require('fs');
    const path = require('path');
    const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/NotifBell.tsx'), 'utf8');
    expect(src).toMatch(/backgroundColor: theme\.colors\.record/);
    expect(src).not.toMatch(/#E3C47B|: accent/);
  });
});

describe('blocs en plus', () => {
  const e = require('@/lib/v2/accueil/enPlus');
  const d = require('@/lib/v2/accueil/disposition');
  it('17 octobre : affiches par defaut', () => {
    expect(d.DISPOSITION_DEFAUT.caches).toEqual([]);
    expect(d.BLOCS_EN_PLUS.length).toBeGreaterThanOrEqual(3);
    for (const b of d.BLOCS_EN_PLUS) expect(d.BLOCS_ACCUEIL.some((x: any) => x.id === b)).toBe(true);
    expect(d.MIGRATION_17).toEqual(expect.arrayContaining(['activite', 'progres', 'pesee', 'photos']));
  });
  it('17 octobre : une disposition memorisee avant les recoit visibles, une seule fois', () => {
    const avant = { ordre: ['semaine', 'forme', 'mois', 'sante', 'progres', 'pesee', 'photos'], caches: ['sante', 'progres', 'pesee', 'photos', 'mois'] };
    const r = d.propreDisposition(avant);
    expect(r.v).toBe(d.VERSION_DISPOSITION);
    expect(r.caches).toEqual(['mois']);
    // 17 octobre midi : l'ancien bloc Coeur au repos est fondu dans Ta sante aujourd'hui
    expect(r.ordre).not.toContain('sante');
    expect(r.ordre).toContain('activite');
    // apres la migration, un bloc que tu decoches reste cache (lecture suivante comme choix fait dans Tes blocs)
    const decoche = { ...r, caches: [...r.caches, 'progres'] };
    expect(d.propreDisposition(decoche).caches).toContain('progres');
    expect(d.propreDisposition({ ordre: decoche.ordre, caches: decoche.caches }, true).caches).toContain('progres');
  });
  it('pas du jour : rien sans pas aujourd’hui', () => {
    expect(e.pasDuJour([{ date: '2026-10-15', value: 9000 }], [], '2026-10-16')).toBeNull();
    expect(e.pasDuJour([{ date: '2026-10-16', value: 6421.4 }], [{ date: '2026-10-16', value: 312.6 }], '2026-10-16')).toEqual({ pas: 6421, kcal: 313 });
    expect(e.pasDuJour([{ date: '2026-10-16', value: 6421 }], null, '2026-10-16')).toEqual({ pas: 6421, kcal: null });
  });
  it('coeur au repos : une mesure de 7 jours au plus, moyenne avec 5 mesures', () => {
    expect(e.coeurAuRepos([{ date: '2026-10-01', value: 55 }], '2026-10-16')).toBeNull();
    const fc = [10, 11, 12, 13, 14].map((j) => ({ date: `2026-10-${j}`, value: 50 + (j % 3) }));
    expect(e.coeurAuRepos(fc, '2026-10-16')).toEqual({ bpm: 52, date: '2026-10-14', moyenne: 51 });
    expect(e.coeurAuRepos(fc.slice(0, 2), '2026-10-16')?.moyenne).toBeNull();
  });
  it('semaines tenues : la semaine en cours compte une fois l’objectif tenu', () => {
    const t = (d: string) => ({ sport: 'jjb', date: d }) as any;
    const seances = [t('2026-09-29'), t('2026-10-01'), t('2026-10-06'), t('2026-10-08'), t('2026-10-12')];
    expect(e.semainesTenues(seances, 2, '2026-10-16')).toBe(2);
    expect(e.semainesTenues([...seances, t('2026-10-14')], 2, '2026-10-16')).toBe(3);
    expect(e.semainesTenues(seances, 0, '2026-10-16')).toBeNull();
    expect(e.semainesTenues([t('2026-09-01')], 1, '2026-10-16')).toBeNull();
  });
  it('prochaine pesee : seulement avec des jours choisis', () => {
    const ven = new Date('2026-10-16T08:00:00');
    expect(e.prochainePesee([], [7, 0], false, ven)).toBeNull();
    expect(e.prochainePesee([5], [7, 0], false, ven)).toEqual({ quand: 'Aujourd’hui', dans: 0, heure: '7 h 00' });
    expect(e.prochainePesee([5, 6], null, true, ven)).toEqual({ quand: 'Demain', dans: 1, heure: null });
    expect(e.prochainePesee([1], null, false, ven)?.quand).toBe('Lundi');
  });
  it('avant, apres : deux photos de jours differents', () => {
    expect(e.avantApres([{ date: '2026-10-01', uri: 'a' }])).toBeNull();
    expect(e.avantApres([{ date: '2026-10-01', uri: 'a' }, { date: '2026-10-01T18:00', uri: 'b' }])).toBeNull();
    const r = e.avantApres([{ date: '2026-10-10', uri: 'b' }, { date: '2026-01-01', uri: 'a' }, { date: '2026-05-01', uri: 'c' }]);
    expect([r.avant.uri, r.apres.uri]).toEqual(['a', 'b']);
  });
  it('dernier record : rien sans seance', () => {
    expect(e.dernierRecord([], '2026-10-16')).toBeNull();
  });
});

describe('accueil : conseil en une ligne sous les outils', () => {
  const fs = require('fs');
  const path = require('path');
  const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'app/(tabs)/index.tsx'), 'utf8');
  it('la ligne du conseil est une ligne de texte legere : ni carte, ni fond, ni bordure', () => {
    const grille = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Grille.tsx'), 'utf8');
    const ligne = grille.slice(grille.indexOf('export function LigneConseil'), grille.indexOf('<Modal visible={ouvert}'));
    expect(ligne).not.toMatch(/backgroundColor|borderWidth|height: '100%'/);
    expect(ligne).toMatch(/<CitationDuJour texte=\{citation\} style=\{style\} \/>/);
    expect(grille).toMatch(/HAUTEUR_LIGNE_CONSEIL = 20;/);
  });
  it('28 octobre : Ton poids garde son ancre et son identifiant dans tous ses etats (sans pesee, sans cap)', () => {
    const carte = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/CartePoids.tsx'), 'utf8');
    expect(src).toContain('<TourAnchor id="accueil.poids" rayon={28}>');
    // la carte sans pesee, la carte d'exemple et la carte normale portent toutes nativeID carte-poids
    expect(carte.match(/nativeID="carte-poids"/g)?.length).toBeGreaterThanOrEqual(3);
    // l'ancre de l'objectif : sur la pastille Objectif avec un cap, sur le bouton principal sans cap
    expect(carte.match(/<TourAnchor id="accueil.objectif">/g)?.length).toBeGreaterThanOrEqual(2);
  });
  it('24 octobre : plus de citation entre les outils et Ton poids, ni dans la grille', () => {
    const outils = src.indexOf('<RaccourcisDuJour');
    const poids = src.indexOf('<CartePoids');
    expect(outils).toBeGreaterThan(0);
    // 27 octobre 2026 (maquette Pastel) : Ton poids passe au dessus de tes outils
    expect(poids).toBeGreaterThan(0);
    expect(outils).toBeGreaterThan(poids);
    expect(src).not.toContain('<LigneConseil');
    expect(src).not.toMatch(/TuileConseil/);
  });
});

describe('citation du jour (16 octobre) : une ligne qui ne se coupe pas', () => {
  const { CITATIONS, LONGUEUR_MAX_CITATION, citationDuJour } = require('@/lib/v2/accueil/citations');
  it('soixante citations courtes, sans doublon, sans tiret long, sans emoji ni kanji', () => {
    expect(CITATIONS.length).toBe(60);
    expect(new Set(CITATIONS).size).toBe(60);
    for (const c of CITATIONS) {
      expect([c, c.length <= LONGUEUR_MAX_CITATION]).toEqual([c, true]);
      expect(c).not.toMatch(/[—–·]|[\u{1F300}-\u{1FAFF}☀-➿]|[぀-ヿ一-鿿]/u);
    }
  });
  it('la meme toute la journee, une autre le lendemain', () => {
    const matin = citationDuJour(new Date('2026-10-16T06:00:00'));
    expect(citationDuJour(new Date('2026-10-16T23:59:00'))).toBe(matin);
    expect(citationDuJour(new Date('2026-10-17T06:00:00'))).not.toBe(matin);
  });
  it('la ligne de l’accueil montre la citation, le toucher ouvre le conseil complet', () => {
    const fs = require('fs');
    const path = require('path');
    const grille = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Grille.tsx'), 'utf8');
    const ligne = grille.slice(grille.indexOf('export function LigneConseil'), grille.indexOf('<Modal visible={ouvert}'));
    expect(ligne).toMatch(/citationDuJour\(devNow\(\)\)/);
    expect(ligne).toMatch(/onPress=\{\(\) => setOuvert\(true\)\}/);
    expect(ligne).toMatch(/\{citation\}/);
  });
  it('17 octobre : filets or, losange de Takeda, police de titre, fondu au chargement', () => {
    const fs = require('fs');
    const path = require('path');
    const cit = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Citation.tsx'), 'utf8');
    expect(cit).toMatch(/fontFamilies\.kanji/);
    expect(cit).toMatch(/function Hishi/);
    expect(cit).toMatch(/FadeIn\.duration\(700\)/);
    expect(cit).toMatch(/ReduceMotion\.System/);
    expect(cit).toMatch(/numberOfLines=\{1\}/);
  });
});

describe('tuile Activite (16 octobre) : affichee par defaut, rien sans donnee Sante', () => {
  const e = require('@/lib/v2/accueil/enPlus');
  const d = require('@/lib/v2/accueil/disposition');
  it('visible par defaut, juste avant Ta forme du jour, et pas un bloc en plus', () => {
    expect(d.DISPOSITION_DEFAUT.caches).not.toContain('activite');
    expect(d.BLOCS_EN_PLUS).not.toContain('activite');
    const o = d.DISPOSITION_DEFAUT.ordre;
    // 17 octobre midi : un seul rectangle Ta sante aujourd'hui, juste avant Ta forme du jour
    expect(o.indexOf('activite')).toBe(o.indexOf('forme') - 1);
    expect(o).not.toContain('sante');
  });
  it('une disposition deja memorisee la recoit visible, sans toucher au reste', async () => {
    let lire: any;
    let AsyncStorage: any;
    jest.isolateModules(() => {
      const m = require('@react-native-async-storage/async-storage');
      AsyncStorage = m.default ?? m;
      lire = require('@/lib/v2/accueil/disposition').lireDisposition;
    });
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify({ ordre: ['mois', 'forme', 'semaine'], caches: ['semaine'] }));
    const r = await lire();
    expect(r.ordre.slice(0, 4)).toEqual(['mois', 'activite', 'forme', 'mange']);
    expect(r.caches).toContain('semaine');
    expect(r.caches).not.toContain('activite');
  });
  it('pas en grand, calories et minutes du jour seulement', () => {
    const j = '2026-10-16';
    expect(e.activiteDuJour([], [], [], j)).toBeNull();
    expect(e.activiteDuJour([{ date: '2026-10-15', value: 9000 }], null, undefined, j)).toBeNull();
    expect(e.activiteDuJour([{ date: j, value: 6421.4 }], [{ date: j, value: 312.6 }], [{ date: j, value: 34 }], j)).toEqual({ pas: 6421, kcal: 313, minutes: 34 });
    expect(e.activiteDuJour(null, [{ date: j, value: 120 }], [], j)).toEqual({ pas: null, kcal: 120, minutes: null });
  });
});

describe('17 octobre midi : style de la citation, feuille du conseil, Ta sante aujourd’hui', () => {
  const fs = require('fs');
  const path = require('path');
  const lire = (f: string) => fs.readFileSync(path.resolve(__dirname, '..', '..', f), 'utf8');
  it('le pinceau par defaut, trois styles, une valeur inconnue revient au pinceau', () => {
    const st = require('@/lib/v2/accueil/styleCitation');
    expect(st.STYLE_CITATION_DEFAUT).toBe('pinceau');
    expect(st.STYLES_CITATION.map((x: any) => x.id).sort()).toEqual(['pinceau', 'sceau', 'takeda']);
    expect(st.styleCitationPropre(null)).toBe('pinceau');
    expect(st.styleCitationPropre('takeda')).toBe('takeda');
    expect(st.styleCitationPropre('autre')).toBe('pinceau');
  });
  it('Personnaliser propose les trois apercus reels et Masquer la citation', () => {
    const src = lire('app/settings/style.tsx');
    expect(src).toMatch(/Ta citation/);
    expect(src).toMatch(/<CitationDuJour texte=\{citation\} style=\{s\.id\} \/>/);
    expect(src).toMatch(/Masquer la citation/);
  });
  it('la ligne monte sans deplacer Ton poids : meme somme de marges qu’avant (- 16)', () => {
    const g = lire('components/yoroi/v2/accueil/Grille.tsx');
    const haut = Number(g.match(/const MARGE_HAUT_CONSEIL = (-?\d+);/)[1]);
    const bas = Number(g.match(/const MARGE_BAS_CONSEIL = (-?\d+);/)[1]);
    expect(haut + bas).toBe(-16);
  });
  it('la feuille : citation en grand, vrai bouton qui ouvre le +, Masquer en lien, plus de OK', () => {
    const f = lire('components/yoroi/v2/accueil/FeuilleConseil.tsx');
    expect(f).toMatch(/<CitationGrande texte=\{citation\} style=\{style\} \/>/);
    expect(f).toMatch(/'Lancer une séance'\)?, href: '\/ajouter'/);
    expect(f).toMatch(/Masquer aujourd’hui/);
    expect(f).not.toMatch(/>\s*OK\s*</);
    expect(f).toMatch(/PanResponder/);
    expect(f).toMatch(/useReducedMotion/);
    // un blason dessine (mon), plus l'icone generique dans un carre
    expect(f).toMatch(/function BlasonConseil/);
    expect(f).not.toMatch(/IconSeance/);
  });
  it('les chiffres cles du conseil sont isoles avec leur unite', () => {
    const { morceauxConseil } = require('@/lib/v2/accueil/conseil');
    const m = morceauxConseil('Ta dernière pesée date de 9\u00a0jours. Dix secondes.');
    expect(m.filter((x: any) => x.chiffre).map((x: any) => x.t)).toEqual(['9\u00a0jours']);
    expect(m.map((x: any) => x.t).join('')).toBe('Ta dernière pesée date de 9\u00a0jours. Dix secondes.');
    expect(morceauxConseil('Sans chiffre.')).toEqual([{ t: 'Sans chiffre.', chiffre: false }]);
  });
  it('Ta sante aujourd’hui : seulement les mesures notees, cumuls du jour, nuit d’hier pour FC repos, SpO2, respiration', () => {
    const e = require('@/lib/v2/accueil/enPlus');
    const j = '2026-10-17';
    expect(e.santeDuJour(null, j)).toEqual([]);
    expect(e.santeDuJour({ pas: [{ date: '2026-10-16', value: 9000 }] }, j)).toEqual([]);
    const r = e.santeDuJour(
      {
        pas: [{ date: j, value: 6421.4 }],
        distance: [{ date: j, value: 4870 }],
        'fc-repos': [{ date: '2026-10-16', value: 52 }],
        oxygene: [{ date: j, value: 0.97 }],
        sommeil: [{ date: j, value: 452 }],
        respiration: [{ date: j, value: 99 }],
      },
      j,
    );
    expect(r.map((x: any) => x.cle)).toEqual(['pas', 'distance', 'fc-repos', 'oxygene', 'sommeil']);
    expect(r.find((x: any) => x.cle === 'fc-repos').hier).toBe(true);
    const t = (cle: string, valeur: number) => e.texteMesureSante({ cle, valeur, hier: false });
    expect(t('distance', 4.87)).toEqual({ valeur: '4,9', unite: 'km' });
    expect(t('oxygene', 97)).toEqual({ valeur: '97', unite: '%' });
    expect(t('sommeil', 452)).toEqual({ valeur: '7 h 32', unite: '' });
    expect(t('respiration', 14)).toEqual({ valeur: '14', unite: 'resp/min' });
    expect(t('pas', 6421)).toEqual({ valeur: '6 421', unite: 'pas' });
  });
  it('Coeur au repos affiche avant : Ta sante aujourd’hui reste affichee, une seule fois', () => {
    const d = require('@/lib/v2/accueil/disposition');
    const r = d.propreDisposition({ ordre: ['semaine', 'activite', 'sante', 'forme'], caches: ['activite'], v: 2 });
    expect(r.caches).not.toContain('activite');
    expect(r.ordre).not.toContain('sante');
    expect(r.v).toBe(3);
    // ensuite, decocher Ta sante aujourd'hui tient
    expect(d.propreDisposition({ ...r, caches: ['activite'] }).caches).toContain('activite');
  });
  it('l’accueil montre un seul rectangle Sante, plus les demi tuiles Activite et Coeur au repos', () => {
    const src = lire('app/(tabs)/index.tsx');
    expect(src).toMatch(/<TuileSanteJour mesures=\{santeJour\} objectifs=\{objectifsSante\} \/>/);
    expect(src).not.toMatch(/<TuileActivite |<TuileCoeur /);
  });
});

describe('17 octobre soir : tuile Sante, trois traitements et anneaux sans chiffre invente', () => {
  const fs = require('fs');
  const path = require('path');
  it('le clair par defaut, quatre styles, une valeur inconnue revient au clair', () => {
    const st = require('@/lib/v2/accueil/styleSante');
    // 17 octobre nuit : les Anneaux deviennent le defaut ; Clair, Cadran, Nuit et Mosaique restent au choix
    expect(st.STYLE_SANTE_DEFAUT).toBe('anneaux');
    expect(st.STYLES_SANTE.map((x: any) => x.id).sort()).toEqual(['anneaux', 'cadran', 'clair', 'mosaique', 'nuit']);
    expect(st.styleSantePropre('x')).toBe('anneaux');
    expect(st.styleSantePropre(null)).toBe('anneaux');
    expect(st.styleSantePropre('cadran')).toBe('cadran');
  });
  it('objectifs : tes reglages, 8 000 pas dit comme un repere, rien sans reglage', () => {
    const e = require('@/lib/v2/accueil/enPlus');
    const o = { kcal: 500, exercice: 30, debout: 12, sommeilMin: 480 };
    expect(e.objectifMesure('pas', o)).toEqual({ cible: 8000, repere: true, texte: 'repère 8 000' });
    expect(e.objectifMesure('exercice', o)).toEqual({ cible: 30, repere: false, texte: 'sur 30 min' });
    expect(e.objectifMesure('sommeil', o)?.texte).toBe('sur 8 h');
    expect(e.objectifMesure('sommeil', { sommeilMin: 450 })?.texte).toBe('sur 7 h 30');
    expect(e.objectifMesure('exercice', null)).toBeNull();
    expect(e.objectifMesure('frequence-cardiaque', o)).toBeNull();
    expect(e.partObjectif(45, 30)).toBe(1);
    expect(e.partObjectif(15, 30)).toBe(0.5);
    expect(e.partObjectif(10, 0)).toBe(0);
  });
  it('la tuile ne prend plus le fond vert d’eau : cadran nuit, nuit, mosaique', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/SanteJour.tsx'), 'utf8');
    expect(src).toMatch(/function Cadran/);
    expect(src).toMatch(/function Nuit/);
    expect(src).toMatch(/function Mosaique/);
    expect(src).toMatch(/Pas : repère de 8 000 par jour\./);
  });
});

describe('17 octobre soir : style Clair, cellules carrees et centrees', () => {
  const fs = require('fs');
  const path = require('path');
  const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/SanteJour.tsx'), 'utf8');
  it('cellules carrees identiques, derniere rangee centree, ligne d’objectif reservee', () => {
    const clair = src.slice(src.indexOf('function Clair'), src.indexOf('export function TuileSanteJour('));
    expect(clair).toMatch(/width: cote,\s*height: cote,/);
    expect(clair).toMatch(/justifyContent: 'center', gap: ESPACE_CELLULE/);
    expect(clair).toMatch(/obj \? obj\.texte : ' '/);
    expect(clair).not.toMatch(/NoteObjectifs/);
  });
});

describe('17 octobre soir : couleurs placees strategiquement', () => {
  const fs = require('fs');
  const path = require('path');
  const lire = (f: string) => fs.readFileSync(path.resolve(__dirname, '..', '..', f), 'utf8');
  it('toutes les tuiles sur la meme carte neutre, plus aucun fond pastel de domaine', () => {
    const g = lire('components/yoroi/v2/accueil/Grille.tsx');
    expect(g).toMatch(/plein \? \{ backgroundColor: t\.plein \} : carteNeutre\(\)/);
    expect(g).not.toMatch(/backgroundColor: (plein \? t\.plein : )?t\.fond/);
    const clair = lire('components/yoroi/v2/accueil/SanteJour.tsx');
    const c = clair.slice(clair.indexOf('function Clair'), clair.indexOf('export function TuileSanteJour('));
    expect(c).not.toMatch(/t\.fond/);
    expect(c).toMatch(/carteNeutre\(\)/);
  });
  it('Ajouter en contour, plus en aplat', () => {
    const g = lire('components/yoroi/v2/accueil/Grille.tsx');
    const a = g.slice(g.indexOf('function Ajouter'), g.indexOf('function Bas'));
    expect(a).toMatch(/borderWidth: 1\.5, borderColor: t\.texte/);
    expect(a).not.toMatch(/backgroundColor: t\.plein/);
  });
  it('Ta semaine : anneau vert et coche ou « +n » une fois l’objectif tenu', () => {
    const g = lire('components/yoroi/v2/accueil/Grille.tsx');
    expect(g).toMatch(/couleur=\{reached \? P\.mossText : P\.ink\}/);
    expect(g).toMatch(/`\+\$\{n - goal\}`/);
  });
});

describe('17 octobre nuit : micro visualisations, sans donnee inventee', () => {
  const e = require('@/lib/v2/accueil/enPlus');
  it('semaines recentes : de la plus ancienne a la semaine en cours', () => {
    const t = (d: string) => ({ sport: 'jjb', date: d }) as any;
    const r = e.semainesRecentes([t('2026-10-06'), t('2026-10-08'), t('2026-10-13')], 2, '2026-10-16', 3);
    expect(r.map((x: any) => [x.lundi, x.seances, x.tenue, x.enCours])).toEqual([
      ['2026-09-28', 0, false, false],
      ['2026-10-05', 2, true, false],
      ['2026-10-12', 1, false, true],
    ]);
    expect(e.semainesRecentes([], 0, '2026-10-16')).toEqual([]);
  });
  it('sept nuits : null les nuits non notees, ordre chronologique', () => {
    const r = e.septNuits([{ date: '2026-10-17', duration: 450 }, { date: '2026-10-15', duration: 400 }], '2026-10-17');
    expect(r).toEqual([null, null, null, null, 400, null, 450]);
  });
  it('jours de la semaine : lundi a dimanche, seances du jour', () => {
    const j = e.joursDeLaSemaine([{ date: '2026-10-14' }], '2026-10-16');
    expect(j.map((x: any) => x.iso)).toEqual(['2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17', '2026-10-18']);
    expect(j[2].seances.length).toBe(1);
    expect(j[4].aujourdhui).toBe(true);
    expect(j[5].futur).toBe(true);
  });
  it('animations une seule fois, coupees par reduire les animations, transform et opacity seulement', () => {
    const fs = require('fs');
    const path = require('path');
    const v = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Visus.tsx'), 'utf8');
    expect(v).toMatch(/useReducedMotion/);
    expect(v).toMatch(/const dejaVu = new Set/);
    expect(v).toMatch(/ReduceMotion\.System/);
    expect(v).not.toMatch(/withRepeat/);
    expect(v).not.toMatch(/height: \(1 - v\.value\)|width: `\$\{v\.value/);
  });
});

describe('17 octobre nuit : proposition C, anneaux d’activite', () => {
  const fs = require('fs');
  const path = require('path');
  it('C par defaut, A et B restent basculables', () => {
    const p = require('@/lib/v2/accueil/proposition');
    expect(p.PROPOSITION_DEFAUT).toBe('C');
    expect(p.propositionPropre('A')).toBe('A');
    expect(p.propositionPropre('x')).toBe('C');
  });
  it('anneaux aux couleurs de l’activite, valeurs lisibles (AA) en clair et en sombre', () => {
    const v = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Visus.tsx'), 'utf8');
    const L = (h: string) => {
      const c = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const cr = (a: string, b: string) => (Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05);
    // 17 octobre nuit (C5) : anneaux aux couleurs de l'activite sur le disque noir ; valeurs sur la carte claire dans
    // une teinte assombrie lisible (AA sur blanc), vive en sombre (AA sur la carte sombre)
    // 6 décembre 2026 (Houari) : les pistes vides des anneaux sont claires, plus sombres
    for (const t of ['#FA114F', '#92E82A', '#1EEAEF', '#FFD9E3', '#E4F7CC', '#D2F6F7']) expect(v).toContain(t);
    // 17 octobre nuit (C6, Houari : « les mêmes couleurs que les anneaux ») : valeurs dans les couleurs exactes ;
    // en clair, un fin liseré plus sombre pour le vert et le cyan ; en sombre, toutes lisibles (AA sur la carte sombre)
    expect(v).not.toMatch(/#D9003E|#427A00|#007C8F/);
    expect(v).toMatch(/ombre: s \? null : '#4F8A0E'/);
    expect(v).toMatch(/ombre: s \? null : '#0A8C92'/);
    for (const t of ['#FA114F', '#92E82A', '#1EEAEF']) expect(cr(t, '#1A1E29')).toBeGreaterThanOrEqual(4);
    expect(v).toMatch(/function AnneauActivite/);
    expect(v).toMatch(/second tour/);
  });
});

describe('17 octobre nuit : l’anneau Exercice relie a tes seances', () => {
  const e = require('@/lib/v2/accueil/enPlus');
  const j = '2026-10-17';
  it('sans minutes Sante : la duree de ta course du jour (52 min)', () => {
    const r = e.activiteAvecSeances([{ cle: 'pas', valeur: 7945, hier: false }], [{ id: 1, sport: 'running', date: j, duration_minutes: 52 }], j);
    expect(r.find((m: any) => m.cle === 'exercice')).toEqual({ cle: 'exercice', valeur: 52, hier: false });
    expect(r.map((m: any) => m.cle)).toEqual(['pas', 'exercice']);
  });
  it('la plus grande valeur entre Sante et tes seances, jamais la somme des deux', () => {
    const s = [{ cle: 'exercice', valeur: 70, hier: false }];
    expect(e.activiteAvecSeances(s, [{ id: 1, sport: 'running', date: j, duration_minutes: 52 }], j)[0].valeur).toBe(70);
    expect(e.activiteAvecSeances([{ cle: 'exercice', valeur: 30, hier: false }], [{ id: 1, sport: 'running', date: j, duration_minutes: 52 }], j)[0].valeur).toBe(52);
  });
  it('une seance importee de Sante en double ne compte qu’une fois', () => {
    const t = [
      { id: 1, sport: 'running', date: j, start_time: '07:00', duration_minutes: 52 },
      { id: 2, sport: 'running', date: j, start_time: '07:02', duration_minutes: 52, healthkit_uuid: 'x', source: 'YOROI' },
    ];
    expect(e.activiteAvecSeances([], t, j).find((m: any) => m.cle === 'exercice').valeur).toBe(52);
  });
  it('calories de tes seances seulement si Sante n’en a pas ; rien sans seance du jour', () => {
    const t = [{ id: 1, sport: 'running', date: j, duration_minutes: 52, calories: 480 }];
    expect(e.activiteAvecSeances([], t, j).find((m: any) => m.cle === 'energie-active').valeur).toBe(480);
    expect(e.activiteAvecSeances([{ cle: 'energie-active', valeur: 300, hier: false }], t, j).find((m: any) => m.cle === 'energie-active').valeur).toBe(300);
    expect(e.activiteAvecSeances([], [{ id: 1, sport: 'running', date: '2026-10-16', duration_minutes: 52 }], j)).toEqual([]);
  });
});

describe('17 octobre nuit : jauge de recuperation dans la palette des anneaux', () => {
  it('bas rose, moyen rose vers vert, bon vert vers cyan', () => {
    const fs = require('fs');
    const path = require('path');
    const v = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Visus.tsx'), 'utf8');
    const j = v.slice(v.indexOf('export function couleursRecup'), v.indexOf('/* ============ Eau'));
    expect(j).toMatch(/score >= 70\) return \['#92E82A', '#1EEAEF'\]/);
    expect(j).toMatch(/score >= 40\) return \['#FA114F', '#92E82A'\]/);
    expect(j).toMatch(/return \['#FA114F', '#FA114F'\]/);
    expect(j).not.toMatch(/#D9542B|#D9A21B|#2E9E5B/);
  });
});

describe('17 octobre nuit : lisibilite des valeurs des anneaux', () => {
  it('pastille noire et barre restent basculables ; autres mesures dans la palette des anneaux', () => {
    const fs = require('fs');
    const path = require('path');
    const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Propositions.tsx'), 'utf8');
    expect(src).toMatch(/backgroundColor: '#0B0D12', borderRadius: rayon/);
    expect(src).toMatch(/'frequence-cardiaque': '#FA114F'/);
    expect(src).toMatch(/oxygene: '#1EEAEF'/);
    expect(src).toMatch(/distance: '#92E82A'/);
  });
});

describe('17 octobre nuit : ligne du bas, libelles courts et feuille des noms complets', () => {
  it('FR et /min pour la respiration, FC pour la FC du jour, et la feuille explique chacun', () => {
    const fs = require('fs');
    const path = require('path');
    const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Propositions.tsx'), 'utf8');
    expect(src).toMatch(/respiration: \{ nom: 'FR', unite: '\/min' \}/);
    expect(src).toMatch(/'frequence-cardiaque': \{ nom: 'FC', unite: 'bpm' \}/);
    expect(src).toMatch(/fréquence respiratoire, respirations par minute/);
    expect(src).toMatch(/saturation en oxygène du sang/);
    expect(src).toMatch(/function FeuilleMesures/);
    expect(src).toMatch(/distance: \{ nom: 'Dist\.', unite: 'km' \}/);
    expect(src).not.toMatch(/flexWrap: 'wrap', rowGap: 10, borderTopWidth/);
  });
});

describe('17 octobre nuit : Tes mensurations qui defilent', () => {
  it('le tour de nombril existe deja (navel) et la carte le montre, avec Ajouter une mesure', () => {
    const m = require('@/lib/v2/progres/measures');
    expect(m.VIEW_FIELDS.map((f: any) => f.key)).toContain('navel');
    expect(m.viewSeries([{ date: '2026-10-01', navel: 88.2 }, { date: '2026-10-10', navel: 87.6 }], 'navel')).toEqual([
      { date: '2026-10-01', value: 88.2 },
      { date: '2026-10-10', value: 87.6 },
    ]);
    const fs = require('fs');
    const path = require('path');
    const g = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Grille.tsx'), 'utf8');
    expect(g).toMatch(/const ORDRE_MENSURATIONS: ViewKey\[\] = \['waist', 'navel'/);
    expect(g).toMatch(/navel: (traduire\()?'Tour de nombril'/);
    expect(g).toMatch(/Ajouter une mesure/);
    expect(g).toMatch(/params: \{ field: m\.cle \}/);
  });
});

describe('17 octobre nuit : un anneau sous 100 % ne se ferme jamais visuellement (echelle lineaire)', () => {
  const a = require('@/lib/v2/accueil/anneau');
  const ep = 14;
  const r = (138 - ep) / 2;
  const ps = [0.9, 0.95, 0.99, 0.999];
  it('chaque pourcent reste visible : monotonie stricte entre 90, 95, 99 et 99,9 %', () => {
    const angles = ps.map((p) => a.angleDessine(p, ep, r));
    for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1]);
    const vides = ps.map((p) => a.videVisible(p, ep, r));
    for (let i = 1; i < vides.length; i++) expect(vides[i]).toBeLessThan(vides[i - 1]);
    for (const v of vides) expect(v).toBeGreaterThan(0);
  });
  it('angle = p x (360 - capuchon) sous 100 %, fermeture seulement a 100 % et au-dela', () => {
    const cap = a.partCapuchon(ep, r) * 360;
    expect(a.angleDessine(0.5, ep, r)).toBeCloseTo(0.5 * (360 - cap), 6);
    expect(a.angleDessine(0.999, ep, r)).toBeLessThan(360);
    expect(a.angleDessine(1, ep, r)).toBe(360);
    expect(a.angleDessine(1.3, ep, r)).toBe(360);
    expect(a.videVisible(1, ep, r)).toBe(0);
    expect(a.angleDessine(0, ep, r)).toBe(0);
  });
});

describe('17 octobre : contour de l anneau rose et traitements legers des valeurs, a l essai', () => {
  it('le choix de Houari par defaut : anneaux sans contour, valeurs en surlignage', () => {
    const p = require('@/lib/v2/accueil/proposition');
    expect(p.STYLE_VALEURS_DEFAUT).toBe('surlignage');
    expect(p.STYLE_CONTOUR_DEFAUT).toBe('sans');
    expect(p.CLE_STYLE_CONTOUR).toBe('yoroi.accueil.anneaux.contour');
  });
  it('sans contour, le disque noir s arrete au bord interieur de l anneau exterieur', () => {
    const fs = require('fs');
    const path = require('path');
    const v = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Visus.tsx'), 'utf8');
    expect(v).toMatch(/const disque = cadran && !contour \? taille - 2 \* epaisseur \+ 1 : 0;/);
    const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/Propositions.tsx'), 'utf8');
    expect(src).toMatch(/contour=\{styleContour === 'avec'\}/);
    expect(src).toMatch(/rgba\(couleur, sombre \? 0\.18 : 0\.17\)/);
    expect(src).toMatch(/!sombre && fluo \? assombrir\(couleur, 0\.15\) : couleur/);
    expect(src).toMatch(/textShadowOffset: \{ width: 0, height: 1 \}, textShadowRadius: 2/);
  });
});

describe('17 octobre soir : carte Ton poids, maquette B', () => {
  it('barre du chemin avec la date unique du torii, legende au toucher, Où tu en seras dans le detail', () => {
    const fs = require('fs');
    const path = require('path');
    const carte = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/accueil/CartePoids.tsx'), 'utf8');
    expect(carte).toMatch(/arriveePrevueTexte\(\{ torii: plan\.torii, atteint \}, today\)/);
    expect(carte).toMatch(/onPress=\{\(\) => setLegende\(\(v\) => !v\)\}/);
    expect(carte).toMatch(/<BoutonStyle/);
    expect(carte).not.toMatch(/<SentierTorii/);
    expect(carte).not.toMatch(/resumeCarte\(/);
    // 27 octobre 2026 soir : aucun texte coupe sur la page objectif (« 86 % du chemin », « arrivée prévue le 9 novembre »)
    const une = carte.slice(carte.indexOf('const pageUne = ('), carte.indexOf('const pageDeLaCourbe'));
    // 2 novembre 2026 (proposition A) : la date d'arrivee quitte la page 1 (elle reste dans le detail du poids) mais
    // VoiceOver la lit avec les paliers ; la phrase du palier tient sur deux lignes au plus, jamais coupee
    expect(une).toContain("arrivee ? `${plan.choisie ? traduire('ta date du cap') : traduire('arrivée prévue')} ${arrivee}` : null");
    expect(carte).toMatch(/<Ink size=\{12\.5\} weight="extraBold" color=\{fg\} numberOfLines=\{2\}>/);
    expect(une).not.toMatch(/adjustsFontSizeToFit/);
    // les points de pagination sur leur rangee, hors de toute position absolue
    expect(carte).toMatch(/<\/PagesScroll>\n\s*\{\/\*[^\n]*\*\/\}\n\s*<PointsPages /);
    expect(carte).not.toMatch(/position: 'absolute', right: 16, bottom: 0/);
    // la courbe du carrousel ne suit le doigt qu'apres un appui maintenu : le glisse horizontal part au carrousel
    expect(carte).toMatch(/\n\s*suiviApresAppui\n/);
    const courbe = fs.readFileSync(path.resolve(__dirname, '..', '..', 'components/yoroi/v2/charts/CourbePoids.tsx'), 'utf8');
    expect(courbe).toContain('activateAfterLongPress(APPUI_SUIVI)');
    const detail = fs.readFileSync(path.resolve(__dirname, '..', '..', 'app/poids-detail.tsx'), 'utf8');
    expect(detail).toMatch(/Où tu en seras/);
    expect(detail).toMatch(/\{blocOuTuEnSeras\}/);
  });
});
