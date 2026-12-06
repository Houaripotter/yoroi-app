/** Adaptateur Yoroi Chat : la photo de profil INRO n'existe pas ici (Yoroi Chat a sa propre image de profil). */
export function useUserProfile(): { profile: { photoUri?: string } | null } {
  return { profile: null };
}
