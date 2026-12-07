/**
 * « Rapport mensuel » (7 décembre 2026, d'après Hevy) : interrupteur de la notification du 1er du mois
 * (lib/v2/notifications/rapportMensuel.ts) et écran ouvert par son toucher (lib/v2/notifications/toucher.ts).
 */
import { rapportMensuelActif } from '../../lib/v2/notifications/rapportMensuel';
import { cibleDeNotification, donneesSures } from '../../lib/v2/notifications/toucher';

describe('interrupteur du rapport mensuel', () => {
  it('réglages d\'avant : suit la carte à partager, comme avant', () => {
    expect(rapportMensuelActif({ enabled: true })).toBe(true);
    expect(rapportMensuelActif({ enabled: false })).toBe(false);
    expect(rapportMensuelActif(undefined)).toBe(false);
  });
  it('son propre interrupteur gagne', () => {
    expect(rapportMensuelActif({ enabled: true, monthly: false })).toBe(false);
    expect(rapportMensuelActif({ enabled: false, monthly: true })).toBe(true);
  });
});

describe('toucher la notification', () => {
  it('ouvre le bilan du mois', () => {
    const data = { type: 'social_card_monthly', screen: 'bilan-periode' };
    expect(cibleDeNotification(data, donneesSures(data))).toEqual({ type: 'route', href: '/bilan-periode?type=mois' });
  });
  it('même une ancienne notification déjà programmée', () => {
    const data = { type: 'social_card_monthly', screen: 'social-share/monthly-recap-v2', autoShare: true };
    expect(cibleDeNotification(data, donneesSures(data))).toEqual({ type: 'route', href: '/bilan-periode?type=mois' });
  });
});
