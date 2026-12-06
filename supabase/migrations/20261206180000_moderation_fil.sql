-- YOROI : moderation du fil social (6 decembre 2026)
--
-- A coller dans le SQL Editor de Supabase APRES 20261205160000_fil_social.sql,
-- et SEULEMENT apres avoir deploye la fonction Edge "moderer" (sinon plus personne ne peut publier).
--
-- 1. Feu vert du filtre : la fonction Edge "moderer" verifie le texte et la photo (moderation OpenAI),
--    puis note un feu vert. create_post et add_comment refusent tout texte ou photo sans feu vert
--    (erreur 'moderation_requise'). Un feu vert sert une seule fois et vaut 15 minutes.
-- 2. Masquage automatique : 3 personnes differentes signalent le meme contenu, il est masque pour tout
--    le monde en attendant que Houari regarde (colonne hidden_by_admin, a remettre a false s'il est sain).
-- 3. Regles de la communaute : la date d'acceptation est gardee sur le profil.

-- ---------------------------------------------------------------------
-- 1. FEU VERT DU FILTRE
-- ---------------------------------------------------------------------
create table if not exists private.moderation_ok (
  author uuid not null references public.profiles (id) on delete cascade,
  cle text not null check (length(cle) <= 200),
  created_at timestamptz not null default now(),
  primary key (author, cle)
);
revoke all on private.moderation_ok from public, anon, authenticated;

-- appelee seulement par la fonction Edge (cle serveur)
create or replace function public.moderation_feu_vert(p_author uuid, p_cle text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  delete from private.moderation_ok m where m.created_at < now() - interval '1 day';
  insert into private.moderation_ok (author, cle) values (p_author, p_cle)
  on conflict (author, cle) do update set created_at = now();
end;
$$;
revoke all on function public.moderation_feu_vert(uuid, text) from public, anon, authenticated;
grant execute on function public.moderation_feu_vert(uuid, text) to service_role;

-- l'empreinte d'un texte, la meme que dans la fonction Edge (SHA-256 en hexadecimal)
create or replace function private.empreinte(p text)
returns text language sql immutable set search_path = ''
as $$ select encode(sha256(convert_to(coalesce(p, ''), 'UTF8')), 'hex') $$;

-- prend le feu vert (une seule fois). Renvoie son heure, ou null s'il n'y en a pas.
create or replace function private.prendre_feu_vert(p_author uuid, p_cle text)
returns timestamptz language plpgsql security definer set search_path = ''
as $$
declare v_t timestamptz;
begin
  delete from private.moderation_ok m
  where m.author = p_author and m.cle = p_cle and m.created_at > now() - interval '15 minutes'
  returning m.created_at into v_t;
  return v_t;
end;
$$;
revoke all on function private.prendre_feu_vert(uuid, text) from public, anon, authenticated;

create or replace function public.create_post(p_id uuid, p_kind text, p_body text, p_summary jsonb, p_photo_path text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_n int;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
  v_feu timestamptz;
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
    insert into public.posts (id, author, kind, body, summary, photo_path)
    values (coalesce(p_id, gen_random_uuid()), v_uid, p_kind, v_body, p_summary, p_photo_path);
  exception
    when check_violation or not_null_violation or invalid_text_representation then raise exception 'donnees_invalides';
    when unique_violation then raise exception 'deja_publie';
  end;
  return p_id;
end;
$$;

create or replace function public.add_comment(p_post uuid, p_body text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_n int;
  v_body text := btrim(coalesce(p_body, ''));
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  if not private.post_visible(v_uid, p_post) then raise exception 'utilisateur_inconnu'; end if;
  select count(*) into v_n from public.post_comments c where c.author = v_uid and c.created_at > now() - interval '1 day';
  if v_n >= 100 then raise exception 'trop_frequent'; end if;
  if private.prendre_feu_vert(v_uid, 'com:' || private.empreinte(v_body)) is null then
    raise exception 'moderation_requise';
  end if;
  begin
    insert into public.post_comments (post_id, author, body) values (p_post, v_uid, v_body) returning id into v_id;
  exception when check_violation or not_null_violation then raise exception 'donnees_invalides';
  end;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. MASQUAGE AUTOMATIQUE APRES 3 SIGNALEMENTS
-- ---------------------------------------------------------------------
create or replace function private.masquer_si_signale()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_n int;
begin
  select count(distinct r.reporter) into v_n from public.reports r
  where r.target_type = new.target_type and r.target_id = new.target_id;
  if v_n < 3 then return new; end if;
  if new.target_type = 'post' then
    update public.posts set hidden_by_admin = true where id = new.target_id::uuid;
  elsif new.target_type = 'comment' then
    update public.post_comments set hidden_by_admin = true where id = new.target_id::uuid;
  elsif new.target_type in ('profile', 'ranking') then
    update public.profiles set hidden_by_admin = true where id = new.target_id::uuid;
  end if;
  return new;
exception when invalid_text_representation then
  return new;
end;
$$;
revoke all on function private.masquer_si_signale() from public, anon, authenticated;

drop trigger if exists reports_masquage_auto on public.reports;
create trigger reports_masquage_auto after insert on public.reports
for each row execute function private.masquer_si_signale();

-- ---------------------------------------------------------------------
-- 3. REGLES DE LA COMMUNAUTE
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists rules_accepted_at timestamptz;

create or replace function public.accept_community_rules()
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  update public.profiles set rules_accepted_at = now() where id = v_uid;
end;
$$;
revoke all on function public.accept_community_rules() from public, anon;
grant execute on function public.accept_community_rules() to authenticated;
