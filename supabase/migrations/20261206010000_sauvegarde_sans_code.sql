-- =====================================================================
-- YOROI : sauvegarde en ligne SANS code de recuperation a taper
-- 6 decembre 2026 (decision de Houari : « la personne se reconnecte et tout revient »).
-- A coller APRES 20261205130000_sauvegarde_en_ligne.sql et 20261205140000_sauvegarde_photos.sql.
--
-- Principe : le chiffrement sur le telephone ne change pas (AES 256 GCM, fichiers illisibles dans le stockage).
-- Le code de recuperation, qui ouvre la cle de chaque sauvegarde, est maintenant garde ici, dans une table
-- que seul le compte proprietaire peut lire (RLS). Sur un nouveau telephone, une fois connecte avec Apple
-- ou Google, l'app relit ce code et ouvre la sauvegarde toute seule.
-- Le fichier et son code ne sont jamais au meme endroit : le stockage d'un cote, la table de l'autre.
--
-- Suppression du compte : la ligne part avec auth.users (cascade).
-- Recoller ce fichier une deuxieme fois ne casse rien.
-- =====================================================================

create table if not exists public.backup_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- le code de recuperation, 20 octets en base64 (28 caracteres)
  recovery_code text not null check (recovery_code ~ '^[A-Za-z0-9+/]{27}=$'),
  updated_at timestamptz not null default now()
);

alter table public.backup_keys enable row level security;

revoke all on public.backup_keys from anon;
revoke all on public.backup_keys from authenticated;
grant select, insert, update, delete on public.backup_keys to authenticated;

drop policy if exists backup_keys_lecture on public.backup_keys;
create policy backup_keys_lecture on public.backup_keys
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists backup_keys_ajout on public.backup_keys;
create policy backup_keys_ajout on public.backup_keys
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists backup_keys_modif on public.backup_keys;
create policy backup_keys_modif on public.backup_keys
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists backup_keys_effacement on public.backup_keys;
create policy backup_keys_effacement on public.backup_keys
  for delete to authenticated using (user_id = (select auth.uid()));
