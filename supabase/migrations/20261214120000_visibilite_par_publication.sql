-- 14 décembre 2026 (Houari a validé) : chaque publication YOROI a sa propre visibilité.
-- Serveur commun inro-messenger-eu. Ajout seulement, rejouable, rien n'est effacé.
--
-- Avant : cocher « Tout YOROI » dans « Où publier ? » passait TOUT le compte en public.
-- Maintenant : public.posts.visibilite, choisie à chaque publication :
--  - 'public' : tout YOROI la voit (aussi dans Découvrir), sauf les personnes bloquées ;
--  - 'amis'   : tes amis et les abonnés que tu as acceptés, même si ton compte est public ;
--  - NULL     : comme avant, le réglage du compte décide (private.can_see). Les anciennes publications
--               et les anciennes versions de l'app (create_post à 5 paramètres) restent donc pareilles.
-- Découvrir (feed_v2 'decouvrir') ne montre plus que les publications effectivement publiques :
-- 'public', ou NULL d'un compte public.
-- La photo d'une publication suit la même règle que la publication.
-- Compatible avec ou sans les groupes (étape 5) : la branche des groupes n'est écrite que si posts.groupe_id existe.
-- ATTENTION : si 20261208171000_groupes_etape5.sql est lancé APRÈS celle ci, il remet l'ancienne règle
-- (post_visible, la règle de lecture, feed, feed_v2, photo_fil_lisible) : relancer alors celle ci juste après.

create schema if not exists private;

-- ------------------------------------------------------------------ la colonne
alter table public.posts add column if not exists visibilite text;
alter table public.posts drop constraint if exists posts_visibilite_check;
alter table public.posts add constraint posts_visibilite_check check (visibilite is null or visibilite in ('amis', 'public'));

-- Découvrir : les publications publiques, les plus récentes d'abord
create index if not exists posts_public_idx on public.posts (created_at desc) where visibilite = 'public';
-- la photo d'une publication retrouve sa publication (règle de lecture des photos)
create index if not exists posts_photo_path_idx on public.posts (photo_path) where photo_path is not null;

-- ------------------------------------------------------------------ la règle
-- Le viewer peut il voir une publication de cet auteur avec cette visibilité ?
create or replace function private.post_vis_ok(viewer uuid, author uuid, vis text)
returns boolean language sql stable security definer set search_path = '' as $$
  select viewer is not null and (
    viewer = author
    or case
      when vis = 'public' then
        not private.is_blocked(viewer, author)
        and exists (select 1 from public.yoroi_profils p where p.id = author and not p.hidden_by_admin)
      when vis = 'amis' then
        not private.is_blocked(viewer, author)
        and exists (select 1 from public.yoroi_profils p where p.id = author and not p.hidden_by_admin)
        and (
          private.is_friend(viewer, author)
          or exists (select 1 from public.follows f where f.follower = viewer and f.followee = author and f.status = 'accepted')
        )
      else private.can_see(viewer, author)
    end
  );
$$;
revoke all on function private.post_vis_ok(uuid, uuid, text) from public, anon;
grant execute on function private.post_vis_ok(uuid, uuid, text) to authenticated;

do $do$
declare
  g boolean := exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'posts' and column_name = 'groupe_id'
  );
  sans_groupe text := case when g then 'p.groupe_id is null and ' else '' end;
  q text;
begin
  -- post_visible
  if g then
    execute $f$
      create or replace function private.post_visible(viewer uuid, p_post uuid)
      returns boolean language sql stable security definer set search_path = '' as $b$
        select exists (
          select 1 from public.posts p
          where p.id = p_post
            and (p.author = viewer or not p.hidden_by_admin)
            and case
              when p.groupe_id is null then private.post_vis_ok(viewer, p.author, p.visibilite)
              else viewer is not null and (
                p.author = viewer
                or (private.est_membre_groupe_de(p.groupe_id, viewer) and not private.groupe_bloque(viewer, p.author))
              )
            end
        );
      $b$;
    $f$;
    drop policy if exists "publications visibles" on public.posts;
    create policy "publications visibles" on public.posts for select to authenticated
    using (
      case
        when groupe_id is null then (author = (select auth.uid())) or (not hidden_by_admin and private.post_vis_ok((select auth.uid()), author, visibilite))
        else private.post_visible((select auth.uid()), id)
      end
    );
  else
    execute $f$
      create or replace function private.post_visible(viewer uuid, p_post uuid)
      returns boolean language sql stable security definer set search_path = '' as $b$
        select exists (
          select 1 from public.posts p
          where p.id = p_post
            and (p.author = viewer or not p.hidden_by_admin)
            and private.post_vis_ok(viewer, p.author, p.visibilite)
        );
      $b$;
    $f$;
    drop policy if exists "publications visibles" on public.posts;
    create policy "publications visibles" on public.posts for select to authenticated
    using ((author = (select auth.uid())) or (not hidden_by_admin and private.post_vis_ok((select auth.uid()), author, visibilite)));
  end if;
  revoke all on function private.post_visible(uuid, uuid) from public, anon;
  grant execute on function private.post_visible(uuid, uuid) to authenticated;

  -- feed : l'ancien fil (anciennes versions de l'app), avec la règle par publication
  q := $f$
    create or replace function public.feed(p_before timestamptz default null, p_limit integer default 20, p_author uuid default null)
    returns table (
      id uuid, author uuid, pseudo text, avatar_key text, kind text, body text, summary jsonb, photo_path text,
      created_at timestamptz, likes int, comments int, liked_by_me boolean, is_mine boolean
    )
    language sql stable security definer set search_path = ''
    as $b$
      select
        p.id, p.author, pr.pseudo, pr.avatar_key, p.kind, p.body, p.summary, p.photo_path, p.created_at,
        (select count(*)::int from public.post_likes l where l.post_id = p.id and not private.is_blocked((select auth.uid()), l.user_id)),
        (select count(*)::int from public.post_comments c where c.post_id = p.id and not c.hidden_by_admin and not private.is_blocked((select auth.uid()), c.author)),
        exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = (select auth.uid())),
        p.author = (select auth.uid())
      from public.posts p
      join public.yoroi_profils pr on pr.id = p.author
      where /*G*/ (p.author = (select auth.uid()) or not p.hidden_by_admin)
        and private.post_vis_ok((select auth.uid()), p.author, p.visibilite)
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
    $b$;
  $f$;
  execute replace(q, '/*G*/', sans_groupe);

  -- feed_v2 : Découvrir ne montre que les publications effectivement publiques
  q := $f$
    create or replace function public.feed_v2(p_source text default 'abonnements', p_before timestamptz default null, p_limit integer default 20)
    returns table (
      id uuid, author uuid, pseudo text, avatar_key text, kind text, body text, summary jsonb, photo_path text,
      created_at timestamptz, likes int, comments int, liked_by_me boolean, is_mine boolean,
      is_friend boolean, followed_by_me boolean
    )
    language sql stable security definer set search_path = ''
    as $b$
      select
        p.id, p.author, pr.pseudo, pr.avatar_key, p.kind, p.body, p.summary, p.photo_path, p.created_at,
        (select count(*)::int from public.post_likes l where l.post_id = p.id and not private.is_blocked((select auth.uid()), l.user_id)),
        (select count(*)::int from public.post_comments c where c.post_id = p.id and not c.hidden_by_admin and not private.is_blocked((select auth.uid()), c.author)),
        exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = (select auth.uid())),
        p.author = (select auth.uid()),
        private.is_friend((select auth.uid()), p.author),
        exists (select 1 from public.follows f where f.follower = (select auth.uid()) and f.followee = p.author and f.status in ('accepted', 'pending'))
      from public.posts p
      join public.yoroi_profils pr on pr.id = p.author
      where /*G*/ (p.author = (select auth.uid()) or not p.hidden_by_admin)
        and private.post_vis_ok((select auth.uid()), p.author, p.visibilite)
        and (p_before is null or p.created_at < p_before)
        and not exists (select 1 from public.hidden_posts h where h.user_id = (select auth.uid()) and h.post_id = p.id)
        and case
          when coalesce(p_source, 'abonnements') = 'decouvrir' then
            p.visibilite = 'public' or (p.visibilite is null and not coalesce(pr.private_account, true))
          else
            p.author = (select auth.uid())
            or private.is_friend((select auth.uid()), p.author)
            or (coalesce(p_source, 'abonnements') = 'abonnements'
                and exists (select 1 from public.follows f where f.follower = (select auth.uid()) and f.followee = p.author and f.status = 'accepted'))
        end
      order by p.created_at desc
      limit least(greatest(coalesce(p_limit, 20), 1), 50);
    $b$;
  $f$;
  execute replace(q, '/*G*/', sans_groupe);
end $do$;

revoke all on function public.feed(timestamptz, integer, uuid) from public, anon;
grant execute on function public.feed(timestamptz, integer, uuid) to authenticated;
revoke all on function public.feed_v2(text, timestamptz, integer) from public, anon;
grant execute on function public.feed_v2(text, timestamptz, integer) to authenticated;

-- ------------------------------------------------------------------ les photos (espace post_photos)
-- La photo d'une publication suit la publication (post_visible). Une photo sans publication (une story)
-- garde la règle d'avant : can_see sur le dossier de l'auteur, sauf photo masquée par Houari.
create or replace function private.photo_fil_lisible(p_name text, viewer uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare v_post uuid;
begin
  if viewer is null or coalesce(p_name, '') !~ '^[0-9a-f-]{36}/' then return false; end if;
  select p.id into v_post from public.posts p where p.photo_path = p_name limit 1;
  if v_post is not null then return private.post_visible(viewer, v_post); end if;
  return private.can_see(viewer, split_part(p_name, '/', 1)::uuid) and not private.photo_masquee(p_name, viewer);
exception when invalid_text_representation then
  return false;
end $$;
revoke all on function private.photo_fil_lisible(text, uuid) from public, anon;
grant execute on function private.photo_fil_lisible(text, uuid) to authenticated;

do $do$
begin
  if to_regclass('storage.objects') is null then
    raise notice 'pas de stockage ici (base de test) : règle des photos non changée';
    return;
  end if;
  drop policy if exists "photos du fil : lecture si visible" on storage.objects;
  create policy "photos du fil : lecture si visible" on storage.objects for select to authenticated
  using (
    bucket_id = 'post_photos'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and private.photo_fil_lisible(name, (select auth.uid()))
  );
end $do$;

-- ------------------------------------------------------------------ publier
-- create_post : comme avant (feu vert du filtre, 20 par jour), plus p_visibilite facultatif (NULL : le compte décide).
-- L'ancienne version à 5 paramètres est remplacée : un appel sans p_visibilite tombe sur le défaut NULL.
drop function if exists public.create_post(uuid, text, text, jsonb, text);
create or replace function public.create_post(p_id uuid, p_kind text, p_body text, p_summary jsonb, p_photo_path text, p_visibilite text default null)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_n int;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
  v_vis text := nullif(btrim(coalesce(p_visibilite, '')), '');
  v_feu timestamptz;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  if v_vis is not null and v_vis not in ('amis', 'public') then raise exception 'donnees_invalides'; end if;
  select count(*) into v_n from public.posts p where p.author = v_uid and p.created_at > now() - interval '1 day';
  if v_n >= 20 then raise exception 'trop_frequent'; end if;
  if p_photo_path is not null then
    if p_photo_path <> v_uid::text || '/' || p_id::text || '.jpg' then raise exception 'donnees_invalides'; end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'post_photos' and o.name = p_photo_path) then
      raise exception 'photo_absente';
    end if;
  end if;
  -- un texte ou une photo : il faut le feu vert du filtre, pour CE texte et CETTE photo
  if v_body is not null or p_photo_path is not null then
    v_feu := private.prendre_feu_vert(v_uid, 'post:' || p_id::text || ':' || private.empreinte(coalesce(v_body, '')));
    if v_feu is null then raise exception 'moderation_requise'; end if;
    -- la photo verifiee est bien celle-ci : elle n'a pas ete remplacee apres le feu vert
    if p_photo_path is not null and exists (
      select 1 from storage.objects o where o.bucket_id = 'post_photos' and o.name = p_photo_path
        and greatest(o.created_at, coalesce(o.updated_at, o.created_at)) > v_feu
    ) then raise exception 'moderation_requise'; end if;
  end if;
  begin
    insert into public.posts (id, author, kind, body, summary, photo_path, visibilite)
    values (coalesce(p_id, gen_random_uuid()), v_uid, p_kind, v_body, p_summary, p_photo_path, v_vis);
  exception
    when check_violation or not_null_violation or invalid_text_representation then raise exception 'donnees_invalides';
    when unique_violation then raise exception 'deja_publie';
  end;
  return p_id;
end;
$$;
revoke all on function public.create_post(uuid, text, text, jsonb, text, text) from public, anon;
grant execute on function public.create_post(uuid, text, text, jsonb, text, text) to authenticated;

notify pgrst, 'reload schema';
