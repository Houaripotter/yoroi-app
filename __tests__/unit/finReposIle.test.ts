// Fin du repos dans la Dynamic Island : rouge « À toi ! » et alerte (lib/v2/widgets/finReposIle.ts)
import { cleAvancement, etatFinRepos, reposArriveAuBout, reposEnCours, texteAlerte } from '@/lib/v2/widgets/finReposIle';
import type { SeanceFinRepos } from '@/lib/v2/widgets/finReposIle';
import type { PlanIle } from '@/lib/v2/seance/actionsIle';

const t = { serie: 's', ensuite: 'e', ensuiteExo: 'x', fini: 'f', bouton: 'b', plus15: '+15 s', reposFini: 'Repos terminé' };
const plan = (faites: number): PlanIle => ({ exos: [{ id: 'a', nom: 'Squat', faites, total: 4, repos: 90 }], cur: 0, debutMs: 0, t });
const base = (finReposMs: number | null, faites = 2): SeanceFinRepos => ({
  titre: 'Jambes',
  libelle: `Squat, série ${faites + 1} sur 4`,
  finReposMs,
  reposTotalS: 90,
  ensuite: 'Ensuite : Squat, série 3',
  plan: plan(faites),
});

describe('finReposIle', () => {
  const T = 1_000_000;

  it('retient le repos en cours, rien sans repos ou repos passé', () => {
    expect(reposEnCours(base(T + 90_000), T)).toEqual({ finMs: T + 90_000, totalS: 90, cle: cleAvancement(base(null)) });
    expect(reposEnCours(base(null), T)).toBeNull();
    expect(reposEnCours(base(T - 1), T)).toBeNull();
  });

  it('repos arrivé au bout : reste sur le rouge', () => {
    const r = reposEnCours(base(T + 90_000), T);
    expect(reposArriveAuBout(r, base(null), T + 90_050)).toBe(true);
    // effacé un peu avant zéro par l'écran : toujours le bout
    expect(reposArriveAuBout(r, base(null), T + 89_000)).toBe(true);
  });

  it('« Passer » avant la fin, une nouvelle série ou un nouveau repos : pas de rouge', () => {
    const r = reposEnCours(base(T + 90_000), T);
    expect(reposArriveAuBout(r, base(null), T + 30_000)).toBe(false);
    expect(reposArriveAuBout(r, base(null, 3), T + 95_000)).toBe(false);
    expect(reposArriveAuBout(r, base(T + 200_000, 3), T + 95_000)).toBe(false);
    expect(reposArriveAuBout(null, base(null), T)).toBe(false);
  });

  it('état de fin : repos, fin passée, 0 s, alerte seulement si demandée', () => {
    const avec = JSON.parse(etatFinRepos(base(null), { finMs: T, totalS: 90 }, { titre: 'Repos terminé', corps: 'Ensuite' }));
    expect(avec).toMatchObject({ phase: 'repos', finMs: T, debutMs: T - 90_000, figeS: 0, monte: false, enPause: false, libelle: 'Ensuite : Squat, série 3' });
    expect(avec.alerte).toEqual({ titre: 'Repos terminé', corps: 'Ensuite' });
    expect(typeof avec.plan).toBe('string');
    const sans = JSON.parse(etatFinRepos({ ...base(null), plan: null }, { finMs: T, totalS: 0 }, null));
    expect(sans.alerte).toBeUndefined();
    expect(sans.plan).toBeUndefined();
    expect(sans.debutMs).toBe(T - 1000);
  });

  it("texte de l'alerte : titre du plan, sinon par défaut ; corps : ce qui vient", () => {
    expect(texteAlerte(base(null), 'X')).toEqual({ titre: 'Repos terminé', corps: 'Ensuite : Squat, série 3' });
    expect(texteAlerte({ ...base(null), plan: null, ensuite: '' }, 'Défaut')).toEqual({ titre: 'Défaut', corps: 'Squat, série 3 sur 4' });
  });
});
