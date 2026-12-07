/**
 * Demander à Claude ou ChatGPT (7 décembre 2026) : lib/v2/ia/resumeIA.ts, le résumé texte de ton entraînement.
 */
import type { Training } from '@/lib/database';
import { CHOIX_PAR_DEFAUT, DEMANDES, dateCourte, fabriquerResume, recordsResume, seancesDeLaFenetre, texteAEnvoyer, texteDemande } from '@/lib/v2/ia/resumeIA';
import type { DonneesResume } from '@/lib/v2/ia/resumeIA';
import { lireProgrammeIA } from '@/lib/v2/ia/programmeIA';

const maintenant = new Date(2026, 11, 7, 12);

const seance = (date: string, extra: Partial<Training> = {}): Training => ({
  sport: 'musculation',
  date,
  duration_minutes: 60,
  exercises: [
    { name: 'Développé Couché (Barre)', sets: 0, reps: 0, weight: 0, setsData: [{ weight: 40, reps: 10, type: 'warmup' }, { weight: 80, reps: 8 }, { weight: 80, reps: 8 }, { weight: 82.5, reps: 6 }] },
    { name: 'Tractions', sets: 3, reps: 10, weight: 0 },
  ],
  ...extra,
});

const donnees = (): DonneesResume => ({
  profil: { objectifs: ['Prendre du muscle'], experience: 'Oui, régulièrement', sports: ['Musculation', 'Jiu jitsu brésilien'], jours: [0, 2, 4], tempsSeance: 60 },
  trainings: [
    seance('2026-12-05', { heart_rate: 132, calories: 410, intensity: 7 }),
    seance('2026-12-01'),
    { sport: 'jjb', date: '2026-11-20', duration_minutes: 90 },
    // hors de 4 semaines, dans 8 ; et son record compte quand même
    seance('2026-10-20', { exercises: [{ name: 'Développé Couché (Barre)', sets: 1, reps: 3, weight: 100 }] }),
  ],
  programme: { titre: 'Force 8 semaines', ou: 'Semaine 3 sur 8', seances: [{ titre: 'Haut du corps', exos: [{ nom: 'Développé Couché (Barre)', muscle: 'PECTORAUX', series: 4, repsMin: 6, repsMax: 8, reposSec: 120 }] }] },
  pesees: [{ date: '2026-12-02', weight: 82.4, fat_percent: 15.2 }],
  unite: 'kg',
  maintenant,
  nomSport: (s) => (s === 'jjb' ? 'Jiu jitsu brésilien' : 'Musculation'),
});

describe('fabriquerResume', () => {
  it('par défaut : profil, programme, séances et records, rien de santé', () => {
    const t = fabriquerResume(donnees(), CHOIX_PAR_DEFAUT);
    expect(t).toContain('Objectif : Prendre du muscle');
    expect(t).toContain('Sports pratiqués : Musculation, Jiu jitsu brésilien');
    expect(t).toContain('lundi, mercredi, vendredi');
    expect(t).toContain('MON PROGRAMME ACTUEL : Force 8 semaines');
    expect(t).toContain('Développé Couché (Barre) : 4 × 6 à 8, repos 120 s');
    expect(t).toContain('MES SÉANCES DES 4 DERNIÈRES SEMAINES (3)');
    expect(t).toContain('05/12/2026, Musculation, 60 min, effort 7 sur 10');
    expect(t).toContain('40 kg × 10 (échauffement), 80 kg × 8 (2 fois), 82,5 kg × 6');
    expect(t).toContain('Tractions : × 10 (3 fois)');
    expect(t).toContain('Développé Couché (Barre) : 100 kg × 3 le 20/10/2026');
    // santé : jamais sans le choisir
    expect(t).not.toContain('FC');
    expect(t).not.toContain('kcal');
    expect(t).not.toContain('PESÉES');
    expect(t).not.toContain('82,4');
    // pas de date à tirets
    expect(t).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('la santé seulement si elle est cochée', () => {
    const t = fabriquerResume(donnees(), { ...CHOIX_PAR_DEFAUT, pesees: true, cardio: true });
    expect(t).toContain('FC moyenne 132');
    expect(t).toContain('410 kcal');
    expect(t).toContain('02/12/2026 : 82,4 kg, masse grasse 15,2 %');
  });

  it('8 semaines inclut la séance d’octobre ; rien de coché sauf les séances', () => {
    const t = fabriquerResume(donnees(), { profil: false, seances: true, records: false, programme: false, pesees: false, cardio: false, semaines: 8 });
    expect(t).toContain('(4)');
    expect(t).toContain('20/10/2026');
    expect(t).not.toContain('MON PROFIL');
    expect(t).not.toContain('MEILLEURES');
  });

  it('en livres', () => {
    const t = fabriquerResume({ ...donnees(), unite: 'lb' }, CHOIX_PAR_DEFAUT);
    expect(t).toContain('176,4 lb × 8');
  });

  it('sans aucune séance', () => {
    const t = fabriquerResume({ ...donnees(), trainings: [], profil: null, programme: null }, CHOIX_PAR_DEFAUT);
    expect(t).toContain('Aucune séance notée');
  });
});

describe('outils', () => {
  it('dateCourte', () => {
    expect(dateCourte('2026-12-05T10:00:00')).toBe('05/12/2026');
  });
  it('fenêtre de semaines', () => {
    expect(seancesDeLaFenetre(donnees().trainings, 4, maintenant).map((t) => t.date)).toEqual(['2026-12-05', '2026-12-01', '2026-11-20']);
  });
  it('records : la charge la plus lourde, les échauffements exclus', () => {
    const r = recordsResume(donnees().trainings);
    expect(r[0]).toMatchObject({ nom: 'Développé Couché (Barre)', poids: 100, reps: 3, fois: 3 });
  });
});

describe('demandes', () => {
  it('chaque demande a un texte, sauf « Juste mes données »', () => {
    for (const d of DEMANDES) expect(texteDemande(d.id, 4).length > 0).toBe(d.id !== 'aucune');
  });
  it('la demande de programme contient un modèle que l’import sait relire', () => {
    const t = texteDemande('programme', 4);
    expect(t).toContain('"yoroi_programme"');
    expect(lireProgrammeIA(t).ok).toBe(true);
  });
  it('le texte final : demande puis données', () => {
    const t = texteAEnvoyer('analyse', 'RESUME', 8);
    expect(t.indexOf('8 dernières semaines')).toBeLessThan(t.indexOf('RESUME'));
    expect(texteAEnvoyer('aucune', 'RESUME', 4)).toBe('RESUME');
  });
});

describe('ouvrir Claude ou ChatGPT', () => {
  it('les adresses passent la liste blanche de safeOpenURL, sans aucune donnée dedans', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { validateLinkingURL } = require('@/lib/security/validators');
    const { LIENS_IA } = require('@/lib/v2/ia/resumeIA');
    for (const url of Object.values(LIENS_IA) as string[]) {
      expect(validateLinkingURL(url).valid).toBe(true);
      expect(url).not.toMatch(/[?#]/);
    }
  });
});

describe('libellés en toutes lettres pour l’outil des langues (relecture du 7 décembre 2026)', () => {
  const { libelleDemande } = require('@/lib/v2/ia/resumeIA');
  it('chaque demande a son libellé traduit, le même texte qu’avant', () => {
    for (const d of DEMANDES) expect(libelleDemande(d.id)).toBe(d.libelle);
  });
  it('plus aucun libellé de liste passé en variable à traduire', () => {
    const fs = require('fs');
    const path = require('path');
    const racine = path.join(__dirname, '..', '..');
    for (const f of ['app/demander-ia.tsx', 'lib/v2/ia/resumeIA.ts', 'components/yoroi/v2/seance/CreerExercice.tsx']) {
      const src: string = fs.readFileSync(path.join(racine, f), 'utf8');
      expect(src).not.toMatch(/traduire\((k|d|e|t)\.(libelle|sous|exemple)\)/);
      expect(src).not.toMatch(/traduire\(JOURS\[/);
    }
  });
});
