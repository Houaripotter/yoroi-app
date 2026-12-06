import { messageEchecAchat, typeEchecAchat } from '@/lib/v2/premium/erreurAchat';

describe('message d’un achat raté (6 décembre 2026)', () => {
  it('reconnaît les cas courants', () => {
    expect(typeEchecAchat('20')).toBe('attente');
    expect(typeEchecAchat('3')).toBe('bloque');
    expect(typeEchecAchat('6')).toBe('deja');
    expect(typeEchecAchat('10')).toBe('reseau');
    expect(typeEchecAchat(undefined)).toBe('autre');
  });
  it('un paiement en attente n’est pas présenté comme un échec de connexion', () => {
    expect(messageEchecAchat('20', 'Apple')).not.toMatch(/connexion/);
    expect(messageEchecAchat('6', 'Apple')).toMatch(/Restaurer/);
  });
});
