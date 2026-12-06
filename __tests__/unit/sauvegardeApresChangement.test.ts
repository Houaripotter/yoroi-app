jest.mock('@/lib/v2/sauvegarde/enLigne', () => jest.requireActual('@/lib/v2/sauvegarde/enLigne'));
import { apresChangementDue } from '@/lib/v2/sauvegarde/enLigne';

const H = 3600 * 1000;
const t0 = Date.parse('2026-12-06T12:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();

describe('sauvegarde automatique après un changement', () => {
  it('rien de changé : rien ne part', () => {
    expect(apresChangementDue(t0, iso(t0 - 5 * H), null, null)).toBe(false);
    expect(apresChangementDue(t0, iso(t0 - 5 * H), null, iso(t0 - 6 * H))).toBe(false);
  });
  it('un changement depuis la dernière sauvegarde, plus d’une heure après : elle part', () => {
    expect(apresChangementDue(t0, iso(t0 - 2 * H), null, iso(t0 - 10 * 60000))).toBe(true);
    expect(apresChangementDue(t0, null, null, iso(t0 - 60000))).toBe(true);
  });
  it('au plus une fois par heure, et une heure d’attente après un échec', () => {
    expect(apresChangementDue(t0, iso(t0 - 30 * 60000), null, iso(t0 - 60000))).toBe(false);
    expect(apresChangementDue(t0, iso(t0 - 3 * H), iso(t0 - 20 * 60000), iso(t0 - 60000))).toBe(false);
  });
});
