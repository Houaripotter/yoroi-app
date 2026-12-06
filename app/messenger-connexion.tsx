/**
 * app/messenger-connexion.tsx : le retour de la page de Google (14 novembre 2026)
 *
 * Sur Android, le retour de la connexion Google peut ouvrir ce lien dans l'app.
 * La session est déjà enregistrée par lib/messenger/api.ts : on renvoie vers
 * la messagerie.
 */
import { Redirect } from 'expo-router';

export default function RetourConnexion() {
  return <Redirect href="/messenger" />;
}
