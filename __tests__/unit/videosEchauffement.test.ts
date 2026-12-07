/**
 * 7 décembre 2026 : chaque mouvement de l'échauffement, des étirements et des programmes a sa vidéo Gym visual,
 * ou figure dans la liste à demander (lib/v2/programmes/videosManquantes.ts).
 */
jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: {} }));
import { mouvementsEchauffement } from '@/lib/v2/programmes/echauffementGeneral';
import { exosAFilmer } from '@/lib/v2/programmes/etapesSeance';
import { PROGRAMMES } from '@/lib/v2/programmes/catalogue';
import { idVideoExo } from '@/lib/v2/programmes/videosExo';
import { estManquante, VIDEOS_MANQUANTES } from '@/lib/v2/programmes/videosManquantes';

function noms(o: unknown, out: Set<string>) {
  if (Array.isArray(o)) o.forEach((x) => noms(x, out));
  else if (o && typeof o === 'object') {
    const r = o as Record<string, unknown>;
    if (typeof r.nom === 'string' && ('series' in r || 'minutes' in r)) out.add(r.nom);
    Object.values(r).forEach((x) => noms(x, out));
  }
}

describe('vidéos de la séance', () => {
  it('chaque mouvement de l’échauffement a sa vidéo', () => {
    const sans = mouvementsEchauffement().filter((m) => !m.exo || !idVideoExo(m.exo)).map((m) => m.nom);
    expect(sans).toEqual([]);
  });

  it('chaque étirement a sa vidéo, ou il est dans la liste à demander', () => {
    expect(exosAFilmer().filter((n) => !idVideoExo(n) && !estManquante(n))).toEqual([]);
  });

  it('chaque exercice des programmes a sa vidéo, ou il est dans la liste', () => {
    const prog = new Set<string>();
    noms(PROGRAMMES, prog);
    expect([...prog].filter((n) => !idVideoExo(n) && !estManquante(n))).toEqual([]);
  });

  it('la liste ne garde pas un mouvement qui a déjà sa vidéo', () => {
    expect(VIDEOS_MANQUANTES.filter((v) => idVideoExo(v.nom)).map((v) => v.nom)).toEqual([]);
  });
});
