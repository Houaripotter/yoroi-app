import { uniteDe } from '@/lib/v2/seances/uniteMachine';
import { cleExo } from '@/lib/v2/seances/reglagesMachine';

describe('KG ou LB par machine', () => {
  it('une machine réglée en livres garde les livres, les autres suivent l’app', () => {
    const u = { [cleExo('Presse à Cuisses')]: 'lb' as const };
    expect(uniteDe(u, 'Presse à Cuisses', 'kg')).toBe('lb');
    expect(uniteDe(u, 'Tirage Poitrine', 'kg')).toBe('kg');
    expect(uniteDe(u, null, 'lb')).toBe('lb');
  });
});
