-- =====================================================================
-- YOROI : fil social (ETAPE 3)
-- 5 decembre 2026
--
-- A coller dans le SQL Editor de Supabase APRES 20261205150000_signalements_et_classements_publics.sql.
-- Rejouable.
--
-- Principe :
--  - compte PRIVE par defaut : on voit tes publications si tu as accepte qu'on te suive,
--    ou si on est amis (code ami de l'etape 1) ;
--  - un compte public est visible de tous les connectes ;
--  - un blocage coupe tout, dans les deux sens ;
--  - personne n'ecrit directement dans les tables : tout passe par des fonctions qui verifient ;
--  - photos dans un espace PRIVE (post_photos), lues par liens signes de courte duree,
--    1 photo par publication, JPEG seulement, 2 Mo au plus. L'app la recompresse avant envoi,
--    ce qui retire les donnees EXIF (position GPS).
--  - pas encore de moderation automatique des photos : Signaler + masquage par Houari.
-- =====================================================================

alter table public.profiles add column if not exists private_account boolean not null default true;

-- ---------------------------------------------------------------------
-- follows : qui suit qui. 'pending' tant que le compte prive n'a pas accepte.
-- ---------------------------------------------------------------------
create table if not exists public.follows (
  follower uuid not null references public.profiles (id) on delete cascade,
  followee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists follows_followee_idx on public.follows (followee, status);

-- ---------------------------------------------------------------------
-- posts : une publication. Un resume de seance (jsonb court) et/ou un texte, et au plus une photo.
-- ---------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('seance', 'texte')),
  body text check (body is null or length(body) <= 500),
  -- resume de seance prepare par l'app : sport, duree, exercices... jamais de donnees de sante
  summary jsonb check (summary is null or (jsonb_typeof(summary) = 'object' and length(summary::text) <= 4000)),
  photo_path text check (photo_path is null or photo_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  hidden_by_admin boolean not null default false,
  created_at timestamptz not null default now(),
  check (body is not null or summary is not null or photo_path is not null)
);
create index if not exists posts_author_idx on public.posts (author, created_at desc);
create index if not exists posts_created_idx on public.posts (created_at desc);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_likes_user_idx on public.post_likes (user_id);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author uuid not null references public.profiles (id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 300),
  hidden_by_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_idx on public.post_comments (post_id, created_at);
create index if not exists post_comments_author_idx on public.post_comments (author);

-- Masquer : la publication disparait de SON fil seulement
create table if not exists public.hidden_posts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- ---------------------------------------------------------------------
-- Droits de base : lecture seule depuis l'app, filtree par la RLS. Ecriture par les fonctions.
-- ---------------------------------------------------------------------
revoke all on public.follows, public.posts, public.post_likes, public.post_comments, public.hidden_posts from anon;
revoke insert, update, delete, truncate, references, trigger on public.follows, public.posts, public.post_likes, public.post_comments, public.hidden_posts from authenticated;
grant select on public.follows, public.posts, public.post_likes, public.post_comments, public.hidden_posts to authenticated;

alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.hidden_posts enable row level security;

-- ---------------------------------------------------------------------
-- can_see(viewer, author) : le viewer peut il voir les publications de l'auteur ?
-- ---------------------------------------------------------------------
create or replace function private.can_see(viewer uuid, author uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select viewer is not null and (
    viewer = author
    or (
      not private.is_blocked(viewer, author)
      and exists (select 1 from public.profiles p where p.id = author and not p.hidden_by_admin)
      and (
        exists (select 1 from public.profiles p where p.id = author and not p.private_account)
        or private.is_friend(viewer, author)
        or exists (select 1 from public.follows f where f.follower = viewer and f.followee = author and f.status = 'accepted')
      )
    )
  );
$$;
revoke all on function private.can_see(uuid, uuid) from public, anon;
grant execute on function private.can_see(uuid, uuid) to authenticated;

-- vrai si la publication est visible du viewer
create or replace function private.post_visible(viewer uuid, p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.posts p
    where p.id = p_post
      and (p.author = viewer or not p.hidden_by_admin)
      and private.can_see(viewer, p.author)
  );
$$;
revoke all on function private.post_visible(uuid, uuid) from public, anon;
grant execute on function private.post_visible(uuid, uuid) to authenticated;

drop policy if exists "suivis ou l'on figure" on public.follows;
create policy "suivis ou l'on figure" on public.follows for select to authenticated
using (follower = (select auth.uid()) or followee = (select auth.uid()));

drop policy if exists "publications visibles" on public.posts;
create policy "publications visibles" on public.posts for select to authenticated
using ((author = (select auth.uid())) or (not hidden_by_admin and private.can_see((select auth.uid()), author)));

drop policy if exists "j'aime des publications visibles" on public.post_likes;
create policy "j'aime des publications visibles" on public.post_likes for select to authenticated
using (private.post_visible((select auth.uid()), post_id) and not private.is_blocked((select auth.uid()), user_id));

drop policy if exists "commentaires des publications visibles" on public.post_comments;
create policy "commentaires des publications visibles" on public.post_comments for select to authenticated
using (
  (author = (select auth.uid()) or not hidden_by_admin)
  and private.post_visible((select auth.uid()), post_id)
  and not private.is_blocked((select auth.uid()), author)
);

drop policy if exists "ses masquages" on public.hidden_posts;
create policy "ses masquages" on public.hidden_posts for select to authenticated
using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Les photos : espace prive post_photos, chemin {auteur}/{publication}.jpg
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post_photos', 'post_photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- vrai si la photo appartient a une publication masquee par Houari (lu sans passer par la RLS)
create or replace function private.photo_masquee(p_path text, viewer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.posts p where p.photo_path = p_path and p.hidden_by_admin and p.author <> viewer);
$$;
revoke all on function private.photo_masquee(text, uuid) from public, anon;
grant execute on function private.photo_masquee(text, uuid) to authenticated;

drop policy if exists "photos du fil : lecture si visible" on storage.objects;
create policy "photos du fil : lecture si visible" on storage.objects for select to authenticated
using (
  bucket_id = 'post_photos'
  and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
  and private.can_see((select auth.uid()), ((storage.foldername(name))[1])::uuid)
  and not private.photo_masquee(name, (select auth.uid()))
);

drop policy if exists "photos du fil : envoi dans son dossier" on storage.objects;
create policy "photos du fil : envoi dans son dossier" on storage.objects for insert to authenticated
with check (
  bucket_id = 'post_photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 1
  and storage.filename(name) ~ '^[0-9a-f-]{36}\.jpg$'
);

drop policy if exists "photos du fil : effacement de son dossier" on storage.objects;
create policy "photos du fil : effacement de son dossier" on storage.objects for delete to authenticated
using (bucket_id = 'post_photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- un compte supprime : ses photos du fil partent aussi dans la file de purge
create or replace function private.noter_sauvegardes_orphelines()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into private.sauvegardes_a_purger (bucket_id, object_path)
  select o.bucket_id, o.name from storage.objects o
  where o.bucket_id in ('sauvegardes', 'sauvegardes_photos', 'post_photos') and (storage.foldername(o.name))[1] = old.id::text
  on conflict (object_path) do nothing;
  return old;
end;
$$;
revoke all on function private.noter_sauvegardes_orphelines() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Les fonctions
-- ---------------------------------------------------------------------

-- set_private_account : compte prive ou public. Passer en public accepte les demandes en attente.
create or replace function public.set_private_account(p_on boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  update public.profiles p set private_account = coalesce(p_on, true) where p.id = v_uid;
  if not found then raise exception 'profil_absent'; end if;
  if not coalesce(p_on, true) then
    update public.follows f set status = 'accepted' where f.followee = v_uid and f.status = 'pending';
  end if;
end;
$$;

-- find_profile : trouver quelqu'un par son pseudo exact (pas de recherche partielle : pas d'annuaire)
create or replace function public.find_profile(p_pseudo text)
returns table (user_id uuid, pseudo text, avatar_key text, private_account boolean, follow_status text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.pseudo, p.avatar_key, p.private_account,
         (select f.status from public.follows f where f.follower = (select auth.uid()) and f.followee = p.id)
  from public.profiles p
  where lower(p.pseudo) = lower(btrim(coalesce(p_pseudo, '')))
    and p.id <> (select auth.uid())
    and not p.hidden_by_admin
    and not private.is_blocked((select auth.uid()), p.id)
  limit 1;
$$;

-- follow_user : suivre. Accepte tout de suite si le compte est public, sinon en attente.
create or replace function public.follow_user(p_other uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_prive boolean;
  v_n int;
  v_statut text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  if p_other is null or p_other = v_uid then raise exception 'action_impossible'; end if;
  select p.private_account into v_prive from public.profiles p where p.id = p_other and not p.hidden_by_admin;
  if not found or private.is_blocked(v_uid, p_other) then raise exception 'utilisateur_inconnu'; end if;
  select count(*) into v_n from public.follows f where f.follower = v_uid;
  if v_n >= 1000 then raise exception 'trop_d_amis'; end if;
  v_statut := case when v_prive then 'pending' else 'accepted' end;
  insert into public.follows (follower, followee, status) values (v_uid, p_other, v_statut)
  on conflict (follower, followee) do nothing;
  select f.status into v_statut from public.follows f where f.follower = v_uid and f.followee = p_other;
  return v_statut;
end;
$$;

-- unfollow_user : ne plus suivre (ou retirer sa demande)
create or replace function public.unfollow_user(p_other uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  delete from public.follows f where f.follower = v_uid and f.followee = p_other;
end;
$$;

-- respond_follow : accepter ou refuser une demande ; avec p_accept = false sur un abonne accepte, on le retire
create or replace function public.respond_follow(p_follower uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if coalesce(p_accept, false) then
    update public.follows f set status = 'accepted' where f.follower = p_follower and f.followee = v_uid;
  else
    delete from public.follows f where f.follower = p_follower and f.followee = v_uid;
  end if;
end;
$$;

-- my_follow_requests : les demandes recues en attente, et mes abonnes, avec pseudo et avatar
create or replace function public.my_follows()
returns table (user_id uuid, pseudo text, avatar_key text, direction text, status text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.pseudo, p.avatar_key, 'abonne'::text, f.status, f.created_at
  from public.follows f join public.profiles p on p.id = f.follower
  where f.followee = (select auth.uid()) and not private.is_blocked((select auth.uid()), p.id)
  union all
  select p.id, p.pseudo, p.avatar_key, 'abonnement'::text, f.status, f.created_at
  from public.follows f join public.profiles p on p.id = f.followee
  where f.follower = (select auth.uid()) and not private.is_blocked((select auth.uid()), p.id)
  order by 6 desc;
$$;

-- create_post : publier. 20 publications par jour au plus. La photo doit deja etre envoyee.
create or replace function public.create_post(p_id uuid, p_kind text, p_body text, p_summary jsonb, p_photo_path text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_n int;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  select count(*) into v_n from public.posts p where p.author = v_uid and p.created_at > now() - interval '1 day';
  if v_n >= 20 then raise exception 'trop_frequent'; end if;
  if p_photo_path is not null then
    if p_photo_path <> v_uid::text || '/' || p_id::text || '.jpg' then raise exception 'donnees_invalides'; end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'post_photos' and o.name = p_photo_path) then
      raise exception 'photo_absente';
    end if;
  end if;
  begin
    insert into public.posts (id, author, kind, body, summary, photo_path)
    values (coalesce(p_id, gen_random_uuid()), v_uid, p_kind, v_body, p_summary, p_photo_path);
  exception
    when check_violation or not_null_violation or invalid_text_representation then raise exception 'donnees_invalides';
    when unique_violation then raise exception 'deja_publie';
  end;
  return p_id;
end;
$$;

-- delete_post : effacer sa publication. La photo part dans la file de purge (l'app l'efface aussi).
create or replace function public.delete_post(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_photo text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  delete from public.posts p where p.id = p_id and p.author = v_uid returning p.photo_path into v_photo;
  if v_photo is not null then
    insert into private.sauvegardes_a_purger (bucket_id, object_path) values ('post_photos', v_photo)
    on conflict (object_path) do nothing;
  end if;
end;
$$;

-- toggle_like : aimer / ne plus aimer. Renvoie vrai si c'est aime apres l'appel.
create or replace function public.toggle_like(p_post uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not private.post_visible(v_uid, p_post) then raise exception 'utilisateur_inconnu'; end if;
  if exists (select 1 from public.post_likes l where l.post_id = p_post and l.user_id = v_uid) then
    delete from public.post_likes l where l.post_id = p_post and l.user_id = v_uid;
    return false;
  end if;
  insert into public.post_likes (post_id, user_id) values (p_post, v_uid) on conflict do nothing;
  return true;
end;
$$;

-- add_comment : commenter. 100 commentaires par jour au plus.
create or replace function public.add_comment(p_post uuid, p_body text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_n int;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  if not private.post_visible(v_uid, p_post) then raise exception 'utilisateur_inconnu'; end if;
  select count(*) into v_n from public.post_comments c where c.author = v_uid and c.created_at > now() - interval '1 day';
  if v_n >= 100 then raise exception 'trop_frequent'; end if;
  begin
    insert into public.post_comments (post_id, author, body) values (p_post, v_uid, btrim(coalesce(p_body, ''))) returning id into v_id;
  exception when check_violation or not_null_violation then raise exception 'donnees_invalides';
  end;
  return v_id;
end;
$$;

-- delete_comment : l'auteur du commentaire ou l'auteur de la publication
create or replace function public.delete_comment(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  delete from public.post_comments c
  where c.id = p_id
    and (c.author = v_uid or exists (select 1 from public.posts p where p.id = c.post_id and p.author = v_uid));
end;
$$;

-- hide_post : masquer une publication de son fil
create or replace function public.hide_post(p_post uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  insert into public.hidden_posts (user_id, post_id) values (v_uid, p_post) on conflict do nothing;
end;
$$;

-- feed : le fil. Ses publications et celles des gens qu'on peut voir et qu'on suit (ou amis).
-- p_author : le fil d'une seule personne (sa page). p_before : pour charger la suite.
create or replace function public.feed(p_before timestamptz default null, p_limit integer default 20, p_author uuid default null)
returns table (
  id uuid, author uuid, pseudo text, avatar_key text, kind text, body text, summary jsonb, photo_path text,
  created_at timestamptz, likes int, comments int, liked_by_me boolean, is_mine boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    p.id, p.author, pr.pseudo, pr.avatar_key, p.kind, p.body, p.summary, p.photo_path, p.created_at,
    (select count(*)::int from public.post_likes l where l.post_id = p.id and not private.is_blocked((select auth.uid()), l.user_id)),
    (select count(*)::int from public.post_comments c where c.post_id = p.id and not c.hidden_by_admin and not private.is_blocked((select auth.uid()), c.author)),
    exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = (select auth.uid())),
    p.author = (select auth.uid())
  from public.posts p
  join public.profiles pr on pr.id = p.author
  where (p.author = (select auth.uid()) or not p.hidden_by_admin)
    and private.can_see((select auth.uid()), p.author)
    and (p_before is null or p.created_at < p_before)
    and not exists (select 1 from public.hidden_posts h where h.user_id = (select auth.uid()) and h.post_id = p.id)
    and (
      (p_author is not null and p.author = p_author)
      or (p_author is null and (
        p.author = (select auth.uid())
        or private.is_friend((select auth.uid()), p.author)
        or exists (select 1 from public.follows f where f.follower = (select auth.uid()) and f.followee = p.author and f.status = 'accepted')
      ))
    )
  order by p.created_at desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

-- post_comments_list : les commentaires d'une publication, avec pseudo et avatar
create or replace function public.post_comments_list(p_post uuid)
returns table (id uuid, author uuid, pseudo text, avatar_key text, body text, created_at timestamptz, is_mine boolean, can_delete boolean)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.author, pr.pseudo, pr.avatar_key, c.body, c.created_at,
         c.author = (select auth.uid()),
         c.author = (select auth.uid()) or exists (select 1 from public.posts p where p.id = c.post_id and p.author = (select auth.uid()))
  from public.post_comments c
  join public.profiles pr on pr.id = c.author
  where c.post_id = p_post
    and private.post_visible((select auth.uid()), p_post)
    and (c.author = (select auth.uid()) or not c.hidden_by_admin)
    and not private.is_blocked((select auth.uid()), c.author)
  order by c.created_at
  limit 300;
$$;

-- Droits
do $$
declare f text;
begin
  foreach f in array array[
    'public.set_private_account(boolean)', 'public.find_profile(text)', 'public.follow_user(uuid)',
    'public.unfollow_user(uuid)', 'public.respond_follow(uuid, boolean)', 'public.my_follows()',
    'public.create_post(uuid, text, text, jsonb, text)', 'public.delete_post(uuid)', 'public.toggle_like(uuid)',
    'public.add_comment(uuid, text)', 'public.delete_comment(uuid)', 'public.hide_post(uuid)',
    'public.feed(timestamptz, integer, uuid)', 'public.post_comments_list(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;

-- Le blocage retire aussi les abonnements dans les deux sens
create or replace function private.block_retire_suivis()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.follows f
  where (f.follower = new.blocker and f.followee = new.blocked) or (f.follower = new.blocked and f.followee = new.blocker);
  return new;
end;
$$;
revoke all on function private.block_retire_suivis() from public, anon, authenticated;
drop trigger if exists blocage_retire_suivis on public.blocks;
create trigger blocage_retire_suivis after insert on public.blocks
  for each row execute function private.block_retire_suivis();
