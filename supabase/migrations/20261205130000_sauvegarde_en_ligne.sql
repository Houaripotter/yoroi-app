-- =====================================================================
-- YOROI : sauvegarde en ligne chiffree (facultative)
-- 5 decembre 2026. A coller APRES les trois fichiers de l'etape 1 (classements).
--
-- Principe : l'app chiffre la sauvegarde sur le telephone (AES 256 GCM) AVANT l'envoi.
-- Le serveur ne recoit qu'un fichier illisible, sans la cle. Il ne garde a cote que
-- la date, la taille, la version de l'app et la version du format. Rien sur le contenu.
--
-- Contenu :
--  1. l'espace prive "sauvegardes" (50 Mo par fichier au plus, fichiers binaires seulement) ;
--  2. la table public.backups (les fiches) et sa RLS ;
--  3. les regles du stockage : chacun ne lit, n'envoie et n'efface que dans son dossier {uid}/ ;
--     6 fichiers au plus par dossier ; jamais de remplacement d'un fichier ;
--  4. register_backup (note l'envoi, garde les 3 dernieres fiches, renvoie les anciens noms a effacer),
--     delete_my_backups ;
--  5. la suppression du compte : le stockage ne suit PAS la cascade de auth.users.
--     L'app efface ses fichiers par l'API Storage AVANT delete_my_account (lib/v2/social/compte.ts).
--     Filet de securite ici : un declencheur note les fichiers restants dans une file,
--     videe par la fonction Edge "purger-sauvegardes" (supabase/functions/purger-sauvegardes).
--     Effacer un fichier par SQL (delete from storage.objects) ne l'efface PAS du disque :
--     seul l'API Storage le fait. D'ou la fonction Edge.
--
-- Recoller ce fichier une deuxieme fois ne casse rien.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. L'espace "sauvegardes" : prive, 50 Mo par fichier, binaire seulement
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sauvegardes', 'sauvegardes', false, 52428800, array['application/octet-stream'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------
-- 2. Les fiches : une ligne par fichier envoye. Rien de lisible sur le contenu.
-- ---------------------------------------------------------------------
create table if not exists public.backups (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- nom du fichier dans le dossier {user_id}/ : horodatage UTC, par exemple 20261205T120000123Z.yrsv
  object_name text not null check (object_name ~ '^[0-9]{8}T[0-9]{9}Z\.yrsv$'),
  created_at timestamptz not null default now(),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 52428800),
  app_version text not null check (app_version ~ '^[0-9A-Za-z.+_() ]{1,32}$'),
  format_version smallint not null check (format_version between 1 and 99),
  unique (user_id, object_name)
);

create index if not exists backups_user_created_idx on public.backups (user_id, created_at desc);

alter table public.backups enable row level security;

revoke all on public.backups from anon;
revoke insert, update, delete, truncate, references, trigger on public.backups from authenticated;
grant select on public.backups to authenticated;

drop policy if exists backups_lecture_les_siennes on public.backups;
create policy backups_lecture_les_siennes on public.backups
  for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 3. Les regles du stockage
-- ---------------------------------------------------------------------
-- nombre de fichiers dans le dossier d'un compte (security definer : pas de boucle de regles)
create or replace function private.backup_object_count(p_uid uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from storage.objects o
  where o.bucket_id = 'sauvegardes'
    and (storage.foldername(o.name))[1] = p_uid::text;
$$;

revoke all on function private.backup_object_count(uuid) from public, anon;
grant execute on function private.backup_object_count(uuid) to authenticated;

drop policy if exists "sauvegardes lecture de son dossier" on storage.objects;
create policy "sauvegardes lecture de son dossier" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'sauvegardes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- envoi : dans son dossier, un seul niveau, un nom horodate, 6 fichiers au plus (3 gardes, plus de la marge)
drop policy if exists "sauvegardes envoi dans son dossier" on storage.objects;
create policy "sauvegardes envoi dans son dossier" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'sauvegardes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and array_length(storage.foldername(name), 1) = 1
    and storage.filename(name) ~ '^[0-9]{8}T[0-9]{9}Z\.yrsv$'
    and private.backup_object_count((select auth.uid())) < 6
  );

drop policy if exists "sauvegardes effacement de son dossier" on storage.objects;
create policy "sauvegardes effacement de son dossier" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'sauvegardes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Pas de regle "update" : un fichier envoye ne peut jamais etre remplace (pas d'upsert).
-- Pas de regle "to anon" : un visiteur non connecte ne voit rien.

-- ---------------------------------------------------------------------
-- 4. Les fonctions appelees par l'app
-- ---------------------------------------------------------------------

-- register_backup : note le fichier qui vient d'etre envoye, garde les 3 fiches les plus recentes,
-- et renvoie les noms des fichiers plus anciens, que l'app efface ensuite par l'API Storage.
create or replace function public.register_backup(
  p_name text,
  p_size integer,
  p_app_version text,
  p_format_version smallint
)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_taille bigint;
  v_anciens text[];
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  if p_name is null or p_name !~ '^[0-9]{8}T[0-9]{9}Z\.yrsv$' then
    raise exception 'nom_invalide';
  end if;
  if p_app_version is null or p_app_version !~ '^[0-9A-Za-z.+_() ]{1,32}$' then
    raise exception 'version_invalide';
  end if;
  if p_format_version is null or p_format_version not between 1 and 99 then
    raise exception 'format_invalide';
  end if;

  -- le fichier doit etre la, dans le dossier du compte ; sa taille vient du stockage, pas de l'app
  select (o.metadata ->> 'size')::bigint
    into v_taille
  from storage.objects o
  where o.bucket_id = 'sauvegardes'
    and o.name = v_uid::text || '/' || p_name;
  if not found then
    raise exception 'fichier_absent';
  end if;
  v_taille := coalesce(v_taille, p_size);
  if v_taille is null or v_taille <= 0 or v_taille > 52428800 then
    raise exception 'taille_invalide';
  end if;

  insert into public.backups (user_id, object_name, size_bytes, app_version, format_version)
  values (v_uid, p_name, v_taille::integer, p_app_version, p_format_version)
  on conflict (user_id, object_name) do nothing;

  with a_garder as (
    select b.id
    from public.backups b
    where b.user_id = v_uid
    order by b.created_at desc, b.id desc
    limit 3
  ),
  retirees as (
    delete from public.backups b
    where b.user_id = v_uid
      and b.id not in (select id from a_garder)
    returning b.object_name
  )
  select coalesce(array_agg(object_name), '{}'::text[]) into v_anciens from retirees;

  return v_anciens;
end;
$$;

-- delete_my_backups : retire toutes les fiches du compte (l'app a deja efface les fichiers par l'API Storage)
create or replace function public.delete_my_backups()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_n integer;
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  delete from public.backups b where b.user_id = v_uid;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke all on function public.register_backup(text, integer, text, smallint) from public, anon;
revoke all on function public.delete_my_backups() from public, anon;
grant execute on function public.register_backup(text, integer, text, smallint) to authenticated;
grant execute on function public.delete_my_backups() to authenticated;

-- ---------------------------------------------------------------------
-- 5. Suppression du compte : le filet de securite
-- ---------------------------------------------------------------------
-- La file des fichiers a effacer du disque (dans le schema prive, non expose par l'API)
create table if not exists private.sauvegardes_a_purger (
  id bigint generated always as identity primary key,
  object_path text not null unique,
  queued_at timestamptz not null default now()
);
revoke all on private.sauvegardes_a_purger from public, anon, authenticated;

-- Quand un compte disparait (delete_my_account, ou supprime depuis le tableau de bord),
-- ses fichiers encore presents sont notes dans la file.
create or replace function private.noter_sauvegardes_orphelines()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.sauvegardes_a_purger (object_path)
  select o.name
  from storage.objects o
  where o.bucket_id = 'sauvegardes'
    and (storage.foldername(o.name))[1] = old.id::text
  on conflict (object_path) do nothing;
  return old;
end;
$$;

revoke all on function private.noter_sauvegardes_orphelines() from public, anon, authenticated;

drop trigger if exists sauvegardes_orphelines on auth.users;
create trigger sauvegardes_orphelines
  after delete on auth.users
  for each row execute function private.noter_sauvegardes_orphelines();

-- Lues et videes par la fonction Edge "purger-sauvegardes", avec la cle service_role (jamais dans l'app).
-- (drop d'abord : le fichier 20261205140000 change la forme de la reponse ; recolle les deux fichiers dans l'ordre)
drop function if exists public.sauvegardes_a_purger(integer);
create function public.sauvegardes_a_purger(p_limite integer default 200)
returns table (id bigint, object_path text)
language sql
security definer
set search_path = ''
as $$
  select q.id, q.object_path
  from private.sauvegardes_a_purger q
  order by q.id
  limit least(greatest(coalesce(p_limite, 200), 1), 1000);
$$;

create or replace function public.sauvegardes_purgees(p_ids bigint[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  delete from private.sauvegardes_a_purger q where q.id = any (p_ids);
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke all on function public.sauvegardes_a_purger(integer) from public, anon, authenticated;
revoke all on function public.sauvegardes_purgees(bigint[]) from public, anon, authenticated;
grant execute on function public.sauvegardes_a_purger(integer) to service_role;
grant execute on function public.sauvegardes_purgees(bigint[]) to service_role;
