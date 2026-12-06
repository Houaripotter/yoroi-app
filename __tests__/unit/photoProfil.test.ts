jest.mock('@/lib/v2/social/supabase', () => ({ idConnecte: async () => null, obtenirClient: async () => null }));
import { clePhoto, estClePhoto, idDeClePhoto } from '@/lib/v2/social/photoProfil';

describe('photo de profil dans Amis', () => {
  const uid = '3f2a9c1e-7b4d-4e8a-9c21-0d5e6f7a8b9c';
  it('la clé porte ton id et reste dans le format des avatars (40 caractères au plus)', () => {
    const k = clePhoto(uid, 12345);
    expect(k).toBe('p_3f2a9c1e7b4d4e8a9c210d5e6f7a8b9c_12345');
    expect(/^[a-z0-9_]{2,40}$/.test(k)).toBe(true);
    expect(estClePhoto(k)).toBe(true);
    expect(idDeClePhoto(k)).toBe(uid);
  });
  it('un sticker n’est pas une photo', () => {
    expect(estClePhoto('kabuto')).toBe(false);
    expect(idDeClePhoto('kabuto')).toBeNull();
  });
});
