/**
 * 7 décembre 2026 (Houari : « vérifie que chaque vidéo est reliée à un exercice ») : l'audit des vidéos Gym visual.
 * Chaque vidéo déclarée a son image fixe, chaque fichier rangé dans l'app est déclaré, et chaque vidéo est
 * atteinte par au moins un nom d'exercice (bibliothèque, noms français, programmes, échauffement, étirements, cardio).
 * La présence en ligne (Cloudflare R2) a été vérifiée à la main ce jour : 320 sur 320.
 */
jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: {} }));
import * as fs from 'fs';
import * as path from 'path';
import { mouvementsEchauffement } from '@/lib/v2/programmes/echauffementGeneral';
import { exosAFilmer } from '@/lib/v2/programmes/etapesSeance';
import { PROGRAMMES } from '@/lib/v2/programmes/catalogue';
import { idVideoExo } from '@/lib/v2/programmes/videosExo';
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { NOMS_FR } from '@/lib/v2/seance/rechercheExo';

const RACINE = path.resolve(__dirname, '../..');
const lire = (f: string) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const ids = (txt: string) => new Set([...txt.matchAll(/'(\d{6,7})':\s*require/g)].map((m) => m[1]));
const fichiers = (dossier: string, ext: string) =>
  new Set(fs.readdirSync(path.join(RACINE, dossier)).filter((f) => f.endsWith(ext)).map((f) => f.replace(/^gv_/, '').replace(ext, '')));

function noms(o: unknown, out: Set<string>) {
  if (Array.isArray(o)) o.forEach((x) => noms(x, out));
  else if (o && typeof o === 'object') {
    const r = o as Record<string, unknown>;
    if (typeof r.nom === 'string' && ('series' in r || 'minutes' in r)) out.add(r.nom);
    Object.values(r).forEach((x) => noms(x, out));
  }
}

describe('audit des vidéos', () => {
  const art = lire('lib/v2/programmes/videosArt.ts');
  const exoBloc = art.slice(art.indexOf('const EXO'), art.indexOf('export function idVideoDeCle'));
  const exo: Record<string, string> = {};
  for (const m of exoBloc.matchAll(/'([^']+)':\s*'(\d{6,7})'/g)) exo[m[1]] = m[2];
  const toutes = new Set(Object.values(exo));
  const locales = ids(art.slice(0, art.indexOf('const EXO')));
  const vignettes = ids(lire('lib/v2/programmes/vignettesArt.ts'));

  it('chaque vidéo a son image fixe, chaque fichier est déclaré', () => {
    expect([...toutes].filter((i) => !vignettes.has(i))).toEqual([]);
    // 18 décembre 2026 : une vidéo femme (EXO_FEMME) peut garder l’image fixe qu’elle avait (Power Clean, avant le lot 4)
    const femmes = new Set([...art.slice(art.indexOf('export const EXO_FEMME')).matchAll(/'([^']+)':\s*'(\d{6,7})'/g)].map((m) => m[2]));
    expect([...vignettes].filter((i) => !toutes.has(i) && !femmes.has(i))).toEqual([]);
    expect([...locales].filter((i) => !toutes.has(i))).toEqual([]);
    const mp4 = fichiers('assets/exercices/videos', '.mp4');
    const jpg = fichiers('assets/exercices/vignettes', '.jpg');
    expect([...locales].filter((i) => !mp4.has(i))).toEqual([]);
    expect([...mp4].filter((i) => !locales.has(i))).toEqual([]);
    expect([...vignettes].filter((i) => !jpg.has(i))).toEqual([]);
    expect([...jpg].filter((i) => !vignettes.has(i))).toEqual([]);
  });

  it('chaque vidéo est reliée à au moins un exercice', () => {
    const tous = new Set<string>([...EXERCISE_LIBRARY.map((e) => e.name), ...Object.values(NOMS_FR), ...exosAFilmer()]);
    noms(PROGRAMMES, tous);
    mouvementsEchauffement().forEach((m) => m.exo && tous.add(m.exo));
    const atteintes = new Set([...tous].map((n) => idVideoExo(n)).filter(Boolean));
    // le cardio de fin de séance et les appareils : noms de lib/exercises.ts
    ['Marche inclinée sur tapis', 'Tapis de course', 'Rameur', 'SkiErg', 'Assault Bike', 'Corde à sauter'].forEach((n) => atteintes.add(idVideoExo(n)));
    expect([...toutes].filter((i) => !atteintes.has(i))).toEqual([]);
  });

  it('les deux vidéos déjà achetées sont reliées', () => {
    expect(idVideoExo('Rowing Debout (Poulie)')).toBe('024612');
    expect(idVideoExo('Rowing Penché (Élastique)')).toBe('389912');
    // 029212 montre le rowing un bras sur banc, pas le rowing penché à deux mains : il reste au rowing un bras
    expect(idVideoExo('Rowing Haltère (One Arm)')).toBe('029212');
    expect(idVideoExo('Développé Debout Disque')).toBe('122512');
  });
});
