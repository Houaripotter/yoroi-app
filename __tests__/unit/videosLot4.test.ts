/**
 * 18 décembre 2026 : lot 4 Gym visual (520 vidéos, hébergées en ligne). Chaque exercice relié trouve sa vidéo,
 * en ligne et pas rangée dans l'app ; les étirements Child Pose et Biceps Wall Stretch ne sont plus « manquants ».
 */
jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: {} }));
import { idVideoExo } from '@/lib/v2/programmes/videosExo';
import { videoLocale } from '@/lib/v2/programmes/videosArt';
import { vignetteVideo } from '@/lib/v2/programmes/vignettesArt';
import { estManquante } from '@/lib/v2/programmes/videosManquantes';

const LIENS: [string, string][] = [
  ['Child Pose', '505312'],
  ['Biceps Wall Stretch', '824112'],
  ['Hollow Rock', '564912'],
  ['Bayesian Curl', '483812'],
  ['Rowing Penché (Haltère)', '029312'],
  ['Fentes Latérales', '297212'],
  ['Squat (Haltère)', '155512'],
  ['Running Drills (A-Skip)', '309112'],
  ['Tirage de Traîneau', '993912'],
];

describe('vidéos du lot 4', () => {
  it.each(LIENS)('%s a sa vidéo', (nom, id) => {
    expect(idVideoExo(nom)).toBe(id);
    expect(vignetteVideo(id)).not.toBeNull();
  });

  it('les nouvelles vidéos sont en ligne, pas dans l’app', () => {
    expect(videoLocale('505312')).toBeNull();
    expect(videoLocale('029312')).toBeNull();
  });

  it('les deux étirements ne sont plus dans la liste des manquantes', () => {
    expect(estManquante('Child Pose')).toBe(false);
    expect(estManquante('Biceps Wall Stretch')).toBe(false);
  });

  it('le rowing un bras garde sa vidéo, Squat Row et Standing Kickback restent sans vidéo douteuse', () => {
    expect(idVideoExo('Rowing Haltère (One Arm)')).toBe('029212');
    expect(idVideoExo('Squat Row')).toBeNull();
    expect(idVideoExo('Standing Kickback')).toBeNull();
  });
});
