-- =====================================================================
-- YOROI : sauvegarde en ligne chiffree, les fichiers (photos, videos...)
-- 5 decembre 2026. A coller APRES 20261205130000_sauvegarde_en_ligne.sql.
--
-- Decision de Houari : tout ce qu'il enregistre dans l'app part dans la sauvegarde en ligne, photos comprises.
-- Chaque fichier est chiffre sur le telephone (AES 256 GCM, meme cle que la sauvegarde) et envoye a part,
-- une seule fois : son nom est une empreinte a cle du contenu (32 caracteres hexadecimaux + ".yrph").
--
-- Un espace a part, "sauvegardes_photos", plutot que le dossier {uid}/photos/ de l'espace "sauvegardes" :
--  1. la limite de 10 Mo par fichier est tenue par le serveur lui meme (limite de l'espace) ;
--  2. la regle "6 fichiers au plus" et "3 sauvegardes gardees" de l'espace "sauvegardes" ne change pas.
-- Le chemin reste {uid}/photos/<nom>.yrph.
--
-- Contenu :
--  1. l'espace prive "sauvegardes_photos" (10 Mo par fichier, binaire seulement) ;
--  2. les regles : chacun seulement dans {uid}/photos/, 5 000 fichiers et 250 Mo au plus par compte ;
--  3. my_backup_usage : la place utilisee par le compte (affichee dans l'app) ;
--  4. backup_usage_report : la place utilisee par compte et au total, pour toi (cle service_role seulement) ;
--  5. la suppression du compte : la file de purge connait maintenant les deux espaces.
--
-- Recoller ce fichier une deuxieme fois ne casse rien.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. L'espace des fichiers
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sauvegardes_photos', 'sauvegardes_photos', false, 10485760, array['application/octet-stream'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------
-- 2. Les regles
-- ---------------------------------------------------------------------
-- nombre de fichiers et octets d'un compte dans l'espace des fichiers
create or replace function private.backup_files_usage(p_uid uuid)
returns table (n integer, octets bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer, coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
  from storage.objects o
  where o.bucket_id = 'sauvegardes_photos'
    and (storage.foldername(o.name))[1] = p_uid::text;
$$;

revoke all on function private.backup_files_usage(uuid) from public, anon;
grant execute on function private.backup_files_usage(uuid) to authenticated;

-- les plafonds par compte (a changer ici si besoin) : 5 000 fichiers, 250 Mo
create or replace function private.backup_files_room(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select u.n < 5000 and u.octets < 262144000
  from private.backup_files_usage(p_uid) u;
$$;

revoke all on function private.backup_files_room(uuid) from public, anon;
grant execute on function private.backup_files_room(uuid) to authenticated;

drop policy if exists "sauvegardes photos lecture de son dossier" on storage.objects;
create policy "sauvegardes photos lecture de son dossier" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'sauvegardes_photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- envoi : {uid}/photos/<32 hexadecimaux>.yrph, et de la place dans le compte
drop policy if exists "sauvegardes photos envoi dans son dossier" on storage.objects;
create policy "sauvegardes photos envoi dans son dossier" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'sauvegardes_photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (storage.foldername(name))[2] = 'photos'
    and array_length(storage.foldername(name), 1) = 2
    and storage.filename(name) ~ '^[0-9a-f]{32}\.yrph$'
    and private.backup_files_room((select auth.uid()))
  );

drop policy if exists "sauvegardes photos effacement de son dossier" on storage.objects;
create policy "sauvegardes photos effacement de son dossier" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'sauvegardes_photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Pas de regle "update" : un fichier envoye n'est jamais remplace (son nom depend de son contenu).

-- ---------------------------------------------------------------------
-- 3. La place utilisee par le compte, pour l'ecran de l'app
-- ---------------------------------------------------------------------
create or replace function public.my_backup_usage()
returns table (sauvegardes integer, octets_sauvegardes bigint, fichiers integer, octets_fichiers bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  return query
    select
      (select count(*)::integer from public.backups b where b.user_id = v_uid),
      (select coalesce(sum(b.size_bytes), 0)::bigint from public.backups b where b.user_id = v_uid),
      u.n,
      u.octets
    from private.backup_files_usage(v_uid) u;
end;
$$;

revoke all on function public.my_backup_usage() from public, anon;
grant execute on function public.my_backup_usage() to authenticated;

-- ---------------------------------------------------------------------
-- 4. Pour toi : la place par compte et au total (plan gratuit : 1 Go pour tout le projet)
--    Dans le SQL Editor : select * from public.backup_usage_report();
-- ---------------------------------------------------------------------
create or replace function public.backup_usage_report()
returns table (user_id text, fichiers integer, octets bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((storage.foldername(o.name))[1], 'total') as user_id,
         count(*)::integer,
         coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
  from storage.objects o
  where o.bucket_id in ('sauvegardes', 'sauvegardes_photos')
  group by rollup ((storage.foldername(o.name))[1])
  order by 3 desc;
$$;

revoke all on function public.backup_usage_report() from public, anon, authenticated;
grant execute on function public.backup_usage_report() to service_role;

-- ---------------------------------------------------------------------
-- 5. Suppression du compte : la file de purge connait les deux espaces
-- ---------------------------------------------------------------------
alter table private.sauvegardes_a_purger
  add column if not exists bucket_id text not null default 'sauvegardes';

create or replace function private.noter_sauvegardes_orphelines()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.sauvegardes_a_purger (bucket_id, object_path)
  select o.bucket_id, o.name
  from storage.objects o
  where o.bucket_id in ('sauvegardes', 'sauvegardes_photos')
    and (storage.foldername(o.name))[1] = old.id::text
  on conflict (object_path) do nothing;
  return old;
end;
$$;

revoke all on function private.noter_sauvegardes_orphelines() from public, anon, authenticated;

-- la liste rendue a la fonction Edge porte maintenant l'espace de chaque fichier
drop function if exists public.sauvegardes_a_purger(integer);
create function public.sauvegardes_a_purger(p_limite integer default 200)
returns table (id bigint, bucket_id text, object_path text)
language sql
security definer
set search_path = ''
as $$
  select q.id, q.bucket_id, q.object_path
  from private.sauvegardes_a_purger q
  order by q.id
  limit least(greatest(coalesce(p_limite, 200), 1), 1000);
$$;

revoke all on function public.sauvegardes_a_purger(integer) from public, anon, authenticated;
grant execute on function public.sauvegardes_a_purger(integer) to service_role;
