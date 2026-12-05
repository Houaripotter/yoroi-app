// YOROI : fonction Edge "purger-sauvegardes" (5 decembre 2026). FACULTATIVE, filet de securite.
//
// Efface du disque les fichiers de sauvegarde en ligne d'un compte supprime, que l'app n'a pas pu effacer elle meme
// (compte supprime depuis le tableau de bord, reseau coupe pendant la suppression...).
// La liste vient de la file private.sauvegardes_a_purger, remplie par le declencheur sur auth.users
// (supabase/migrations/20261205130000_sauvegarde_en_ligne.sql).
//
// La cle service_role est fournie par Supabase a la fonction (SUPABASE_SERVICE_ROLE_KEY) : elle n'est JAMAIS dans l'app.
// A lancer une fois par jour (Supabase Cron), voir supabase/LISEZMOI.md.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  // seul l'appel planifie, avec la cle service_role, est accepte
  const jeton = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const cleService = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!cleService || jeton !== cleService) return new Response('interdit', { status: 401 });

  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', cleService, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc('sauvegardes_a_purger', { p_limite: 500 });
  if (error) return new Response(error.message, { status: 500 });

  const lignes = (data ?? []) as { id: number; object_path: string }[];
  if (lignes.length === 0) return Response.json({ effaces: 0 });

  const { error: e2 } = await admin.storage.from('sauvegardes').remove(lignes.map((l) => l.object_path));
  if (e2) return new Response(e2.message, { status: 500 });

  await admin.rpc('sauvegardes_purgees', { p_ids: lignes.map((l) => l.id) });
  return Response.json({ effaces: lignes.length });
});
