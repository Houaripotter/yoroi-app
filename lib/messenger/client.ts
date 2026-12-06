/**
 * lib/messenger/client.ts : la connexion au service de la messagerie (13 novembre 2026)
 *
 * Supabase, région Europe, au nom de KABUTO. L'adresse du projet et la clé
 * « anon » viennent des variables d'environnement (EXPO_PUBLIC_SUPABASE_URL,
 * EXPO_PUBLIC_SUPABASE_ANON_KEY), jamais du code. La clé anon est faite pour
 * être dans l'app : ce sont les règles d'accès de la base qui protègent les
 * données. La clé service_role ne doit jamais entrer dans l'app.
 *
 * Tant que ces variables manquent, la messagerie affiche « bientôt » et le
 * reste de YOROI ne voit aucune différence : rien n'est chargé.
 */
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = process.env.EXPO_PUBLIC_YOROI_CHAT_URL ?? '';
const CLE = process.env.EXPO_PUBLIC_YOROI_CHAT_KEY ?? '';

/** La messagerie est branchée sur un vrai projet */
export const messagerieConfiguree = /^https:\/\/.+/.test(URL) && CLE.length > 20;

let client: SupabaseClient | null = null;

export function sb(): SupabaseClient {
  if (!messagerieConfiguree) throw new Error('messagerie_non_configuree');
  if (!client) {
    client = createClient(URL, CLE, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 10 } },
    });
    // La session se rafraîchit seulement quand l'app est au premier plan
    AppState.addEventListener('change', (etat) => {
      if (!client) return;
      if (etat === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    });
  }
  return client;
}
