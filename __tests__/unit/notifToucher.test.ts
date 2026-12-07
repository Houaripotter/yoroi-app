/**
 * Toucher une notification (18 octobre 2026) : la séance ouvre sa carte, au démarrage à froid aussi,
 * une seule fois, et une séance disparue ouvre la liste de tes séances.
 */
import {
  cibleDeNotification,
  cibleEnAttente,
  cleReponse,
  deposerCible,
  lienCarteSeance,
  prendreCible,
  reinitialiserCibles,
  resoudreSeance,
  surCible,
} from '@/lib/v2/notifications/toucher';
import { navigationPrete } from '@/lib/v2/widgets/liens';
import { contenuPour } from '@/lib/v2/notifications/seanceTerminee';

beforeEach(() => reinitialiserCibles());

const reponse = (data: Record<string, unknown>, identifier = 'notif-1') => ({
  actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
  notification: { date: 1760796000, request: { identifier, content: { data } } },
});

describe('cible du toucher', () => {
  it('« Beau match de foot » ouvre la carte de CETTE séance', () => {
    const data = contenuPour([{ trainingId: 42, titre: 'Beau match de foot', debutIso: new Date().toISOString() }])!.data;
    const cible = cibleDeNotification(data, { workoutId: data.workoutId });
    expect(cible).toEqual({ type: 'seance', ref: '42' });
    expect(lienCarteSeance(42)).toBe('/carte?moment=seance&id=42');
  });

  it('la notification groupée ouvre tes séances', () => {
    expect(cibleDeNotification({ type: 'workouts_complete', workoutIds: '1,2' }, {})).toEqual({ type: 'seances' });
  });

  it('une ancienne notification Health Connect sans id ouvre tes séances (avant : rien)', () => {
    expect(cibleDeNotification({ type: 'workout_complete' }, {})).toEqual({ type: 'seances' });
  });

  it('les autres notifications ouvrent l’écran promis', () => {
    expect(cibleDeNotification({ type: 'weekly_recap', tab: 'stats' }, {})).toEqual({ type: 'route', href: '/bilan-periode' });
    expect(cibleDeNotification({ type: 'pesee_habitude' }, {})).toEqual({ type: 'route', href: '/pesee' });
    expect(cibleDeNotification({ type: 'weighing', screen: 'body-composition' }, { screen: 'body-composition' })).toEqual({ type: 'route', href: '/pesee' });
    expect(cibleDeNotification({ type: 'streak_at_risk' }, {})).toEqual({ type: 'route', href: '/seance' });
    expect(cibleDeNotification({ type: 'coffre_du_jour', screen: 'dojo' }, { screen: 'dojo' })).toEqual({ type: 'route', href: '/(tabs)/dojo' });
    expect(cibleDeNotification({ type: 'briefing', screen: 'home' }, { screen: 'home' })).toEqual({ type: 'route', href: '/(tabs)' });
    expect(cibleDeNotification({ type: 'competition' }, { screen: 'competition-detail', id: '7' })).toEqual({ type: 'route', href: '/competition-detail?id=7' });
    // ancienne route relais : directement sa destination
    expect(cibleDeNotification({ type: 'achievement', screen: 'gamification' }, { screen: 'gamification' })).toEqual({ type: 'route', href: '/(tabs)/dojo' });
  });

  it('une fin de minuteur reste sur place ; les autres sans écran ouvrent la cloche (7 décembre 2026)', () => {
    expect(cibleDeNotification({ type: 'timer_finished' }, {})).toBeNull();
    expect(cibleDeNotification({ type: 'yoroi_social' }, {})).toBeNull();
    expect(cibleDeNotification(undefined, {})).toEqual({ type: 'route', href: '/notification-center' });
  });

  it('chaque rappel ouvre son écran (7 décembre 2026)', () => {
    expect(cibleDeNotification({ type: 'training', screen: 'add-training' }, { screen: 'add-training' })).toEqual({ type: 'route', href: '/seance' });
    expect(cibleDeNotification({ type: 'smart_reminder', kind: 'weight' }, {})).toEqual({ type: 'route', href: '/pesee' });
    expect(cibleDeNotification({ type: 'smart_reminder', kind: 'hydration' }, {})).toEqual({ type: 'route', href: '/hydration' });
    expect(cibleDeNotification({ type: 'trial_reminder' }, {})).toEqual({ type: 'route', href: '/settings' });
    expect(cibleDeNotification({ type: 'sparring' }, {})).toEqual({ type: 'route', href: '/sparring-partners' });
    expect(cibleDeNotification({ type: 'messenger_connexion' }, {})).toBeNull();
  });
});

describe('file d’attente', () => {
  it('le même toucher (listener puis lecture au démarrage) n’ouvre qu’un écran', () => {
    const r = reponse({ type: 'workout_complete', workoutId: '42' });
    expect(deposerCible({ type: 'seance', ref: '42' }, cleReponse(r))).toBe(true);
    expect(prendreCible()).toEqual({ type: 'seance', ref: '42' });
    expect(deposerCible({ type: 'seance', ref: '42' }, cleReponse(r))).toBe(false);
    expect(cibleEnAttente()).toBeNull();
  });

  it('démarrage à froid : la cible attend que la navigation soit prête, puis s’ouvre', () => {
    let reveils = 0;
    surCible(() => {
      reveils++;
    });
    // app fermée : la réponse est lue au lancement, avant que la navigation existe
    deposerCible(cibleDeNotification({ type: 'workout_complete', workoutId: '42' }, { workoutId: '42' }), cleReponse(reponse({})));
    expect(reveils).toBe(1);
    // chargement (route racine), onboarding : on attend
    expect(navigationPrete([], 'nav')).toBe(false);
    expect(navigationPrete(['onboarding'], 'nav')).toBe(false);
    expect(navigationPrete(['(tabs)'], undefined)).toBe(false);
    expect(cibleEnAttente()).toEqual({ type: 'seance', ref: '42' });
    // l'app est prête : la cible est prise une fois
    expect(navigationPrete(['(tabs)'], 'nav')).toBe(true);
    expect(prendreCible()).toEqual({ type: 'seance', ref: '42' });
    expect(prendreCible()).toBeNull();
  });
});

describe('séance à ouvrir', () => {
  const deps = (ids: number[], uuids: Record<string, number> = {}) => ({
    parId: async (id: number) => (ids.includes(id) ? { id } : null),
    parUuid: async (u: string) => uuids[u] ?? null,
  });

  it('id YOROI existant : cette séance', async () => {
    expect(await resoudreSeance('42', deps([42]))).toBe(42);
  });

  it('séance effacée : null (la liste s’ouvre avec un mot doux)', async () => {
    expect(await resoudreSeance('42', deps([]))).toBeNull();
    expect(await resoudreSeance('0', deps([0]))).toBeNull();
  });

  it('ancienne notification avec l’identifiant Apple Santé : retrouvée par cet identifiant', async () => {
    expect(await resoudreSeance('8F2C-ABCD', deps([], { '8F2C-ABCD': 12 }))).toBe(12);
    expect(await resoudreSeance('INCONNU', deps([]))).toBeNull();
  });

  it('une base illisible ne plante pas', async () => {
    const casse = { parId: async () => { throw new Error('db'); }, parUuid: async () => { throw new Error('db'); } };
    expect(await resoudreSeance('42', casse)).toBeNull();
    expect(await resoudreSeance('abc', casse)).toBeNull();
  });
});
