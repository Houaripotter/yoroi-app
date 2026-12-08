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

// La cle serveur : l'ancienne cle service_role, ou la premiere des nouvelles cles secretes (sb_secret_...)
function clesServeur(): string[] {
  const cles: string[] = [];
  const ancienne = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (ancienne) cles.push(ancienne);
  try {
    const nouvelles = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
    for (const v of Object.values(nouvelles)) if (typeof v === 'string' && v) cles.push(v);
  } catch {
    // pas de nouvelles cles
  }
  return cles;
}

Deno.serve(async (req) => {
  // seul l'appel planifie, avec la cle service_role, est accepte
  // la tache planifiee de Supabase (Integrations, Cron) envoie la cle secrete dans l'en-tete apikey
  const candidats = [(req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, ''), req.headers.get('apikey') ?? ''];
  const cles = clesServeur();
  if (!candidats.some((c) => c && cles.includes(c))) return new Response('interdit', { status: 401 });
  const cleService = cles[0];

  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', cleService, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc('sauvegardes_a_purger', { p_limite: 500 });
  if (error) return new Response(error.message, { status: 500 });

  const lignes = (data ?? []) as { id: number; bucket_id?: string; object_path: string }[];
  if (lignes.length === 0) return Response.json({ effaces: 0 });

  // 5 decembre 2026 : trois espaces, la sauvegarde, ses fichiers (photos) et les photos du fil social
  // 8 decembre 2026 : plus l'espace « fil » d'INRO (photo de la copie INRO d'une publication YOROI effacee)
  for (const espace of ['sauvegardes', 'sauvegardes_photos', 'post_photos', 'fil']) {
    const chemins = lignes.filter((l) => (l.bucket_id ?? 'sauvegardes') === espace).map((l) => l.object_path);
    for (let i = 0; i < chemins.length; i += 100) {
      const { error: e2 } = await admin.storage.from(espace).remove(chemins.slice(i, i + 100));
      if (e2) return new Response(e2.message, { status: 500 });
    }
  }

  await admin.rpc('sauvegardes_purgees', { p_ids: lignes.map((l) => l.id) });
  return Response.json({ effaces: lignes.length });
});
