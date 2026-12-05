-- =====================================================================
-- YOROI : signalements + classements publics (ETAPE 2)
-- 5 decembre 2026
--
-- A coller dans le SQL Editor de Supabase APRES les fichiers du 5 decembre 12h00 a 14h00.
-- Rejouable : chaque objet est cree "if not exists" ou remplace.
--
-- 1. Signaler : un profil, un classement public, une publication ou un commentaire.
--    Les signalements ne sont lisibles par PERSONNE dans l'app. Houari les lit dans le tableau
--    de bord Supabase (Table Editor, table public.reports).
-- 2. Classements publics par sport et par categorie de poids, en saisons d'un mois.
--    Facultatif : un interrupteur a part (profiles.public_ranking), eteint par defaut.
--    La categorie de poids est choisie dans l'app (proposee a partir du poids local, jamais envoye),
--    puis verrouillee 30 jours.
--    Le classement est recalcule toutes les heures (pg_cron) dans une table de photographies :
--    l'app lit, elle ne recalcule rien.
--    En public, seulement les chiffres les plus durs a truquer : jours d'entrainement,
--    seances, seances venues d'un appareil. Jamais le poids, jamais les victoires.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. SIGNALEMENTS
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references public.profiles (id) on delete cascade,
  -- la personne visee (l'auteur du contenu). Effacee avec son compte.
  reported_user uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'ranking', 'post', 'comment')),
  -- l'identifiant du contenu (publication, commentaire) ou du profil
  target_id text not null check (length(target_id) between 1 and 64),
  reason text not null check (reason in ('triche', 'insulte', 'contenu_choquant', 'spam', 'usurpation', 'mineur', 'autre')),
  details text check (details is null or length(details) <= 500),
  -- suivi par Houari : nouveau, vu, traite
  status text not null default 'nouveau' check (status in ('nouveau', 'vu', 'traite')),
  created_at timestamptz not null default now(),
  check (reporter <> reported_user)
);

-- un seul signalement par personne et par contenu
create unique index if not exists reports_unique_target on public.reports (reporter, target_type, target_id);
create index if not exists reports_status_idx on public.reports (status, created_at desc);

alter table public.reports enable row level security;
-- aucune regle : aucune lecture ni ecriture depuis l'app, seulement par report_content
revoke all on public.reports from anon, authenticated;

-- Masquage par Houari : un profil masque n'apparait plus dans les classements publics
-- ni dans le fil social des autres (a regler a la main dans le Table Editor).
alter table public.profiles add column if not exists hidden_by_admin boolean not null default false;

-- ---------------------------------------------------------------------
-- 2. CLASSEMENTS PUBLICS : la categorie de poids sur le profil
-- Tranches de 10 kg, les memes pour tous les sports (pas de noms de federations).
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists weight_class text
  check (weight_class is null or weight_class in ('m60', '60_70', '70_80', '80_90', '90_100', 'p100'));
alter table public.profiles add column if not exists weight_class_locked_until timestamptz;

-- La photographie du classement public. Une ligne par saison, sport, categorie et personne classee.
-- weight_class = 'toutes' pour le classement du sport toutes categories confondues.
create table if not exists public.public_rankings (
  season text not null check (season ~ '^[0-9]{4}-[0-9]{2}$'),
  sport text not null check (sport ~ '^[a-z0-9_]{2,40}$'),
  weight_class text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rank int not null,
  score int not null,
  days int not null,
  sessions int not null,
  sessions_from_device int not null,
  updated_at timestamptz not null default now(),
  primary key (season, sport, weight_class, user_id)
);

create index if not exists public_rankings_rank_idx on public.public_rankings (season, sport, weight_class, rank);
create index if not exists public_rankings_user_idx on public.public_rankings (user_id);

alter table public.public_rankings enable row level security;
revoke all on public.public_rankings from anon;
revoke insert, update, delete, truncate, references, trigger on public.public_rankings from authenticated;
grant select on public.public_rankings to authenticated;

drop policy if exists "classement public visible des connectes" on public.public_rankings;
create policy "classement public visible des connectes"
on public.public_rankings for select
to authenticated
using (not private.is_blocked((select auth.uid()), user_id));

-- Les sports ouverts au classement public (identifiants de l'app)
create or replace function private.public_sports()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['musculation', 'jjb', 'boxe', 'mma', 'running']::text[];
$$;

-- ---------------------------------------------------------------------
-- Recalcul du classement de la saison (le mois en cours, heure de Paris).
-- Score = jours d'entrainement x 10 + seances + seances venues d'un appareil.
-- Une seance venue d'Apple Sante ou de Health Connect compte donc double.
-- Les semaines comptees sont celles qui COMMENCENT dans le mois.
-- ---------------------------------------------------------------------
create or replace function private.refresh_public_rankings()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_debut date := date_trunc('month', (now() at time zone 'Europe/Paris'))::date;
  v_fin date := (date_trunc('month', (now() at time zone 'Europe/Paris')) + interval '1 month')::date;
  v_saison text := to_char((now() at time zone 'Europe/Paris'), 'YYYY-MM');
begin
  delete from public.public_rankings r where r.season = v_saison;

  with base as (
    select
      w.user_id,
      w.sport,
      p.weight_class,
      sum(w.streak_days)::int as days,
      sum(w.sessions)::int as sessions,
      sum(w.sessions_from_device)::int as dev
    from public.weekly_stats w
    join public.profiles p on p.id = w.user_id
    where p.public_ranking
      and not p.hidden_by_admin
      and w.week_start >= v_debut
      and w.week_start < v_fin
      and w.sport = any (private.public_sports())
      and w.sessions > 0
    group by w.user_id, w.sport, p.weight_class
  ),
  lignes as (
    select b.*, (b.days * 10 + b.sessions + b.dev) as score, 'toutes'::text as categorie from base b
    union all
    select b.*, (b.days * 10 + b.sessions + b.dev) as score, b.weight_class as categorie from base b where b.weight_class is not null
  )
  insert into public.public_rankings (season, sport, weight_class, user_id, rank, score, days, sessions, sessions_from_device, updated_at)
  select
    v_saison,
    l.sport,
    l.categorie,
    l.user_id,
    rank() over (partition by l.sport, l.categorie order by l.score desc, l.days desc, l.dev desc)::int,
    l.score,
    l.days,
    l.sessions,
    l.dev,
    now()
  from lignes l;

  -- les saisons de plus de 13 mois s'effacent
  delete from public.public_rankings r where r.season < to_char((now() at time zone 'Europe/Paris') - interval '13 months', 'YYYY-MM');
end;
$$;

revoke all on function private.refresh_public_rankings() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- set_public_ranking : apparaitre ou non dans les classements publics.
-- En coupant, ses lignes publiques disparaissent tout de suite.
-- ---------------------------------------------------------------------
create or replace function public.set_public_ranking(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  update public.profiles p set public_ranking = coalesce(p_on, false) where p.id = v_uid;
  if not found then
    raise exception 'profil_absent';
  end if;
  if not coalesce(p_on, false) then
    delete from public.public_rankings r where r.user_id = v_uid;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- set_weight_class : choisir sa categorie de poids. Verrouillee 30 jours ensuite.
-- Le poids lui meme n'est jamais envoye.
-- ---------------------------------------------------------------------
create or replace function public.set_weight_class(p_class text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_lock timestamptz;
  v_actuelle text;
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  select p.weight_class_locked_until, p.weight_class into v_lock, v_actuelle from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'profil_absent';
  end if;
  if p_class is null or p_class not in ('m60', '60_70', '70_80', '80_90', '90_100', 'p100') then
    raise exception 'donnees_invalides';
  end if;
  if v_actuelle is not distinct from p_class then
    return jsonb_build_object('weight_class', v_actuelle, 'locked_until', v_lock);
  end if;
  if v_lock is not null and v_lock > now() then
    raise exception 'categorie_verrouillee';
  end if;
  update public.profiles p
  set weight_class = p_class, weight_class_locked_until = now() + interval '30 days'
  where p.id = v_uid;
  -- les anciennes lignes publiques de l'autre categorie disparaissent
  delete from public.public_rankings r where r.user_id = v_uid and r.weight_class not in ('toutes', p_class);
  return jsonb_build_object('weight_class', p_class, 'locked_until', now() + interval '30 days');
end;
$$;

-- ---------------------------------------------------------------------
-- public_ranking_page : une page du classement public, avec pseudo et avatar
-- (les profils ne sont pas lisibles en direct hors amis), plus sa propre ligne.
-- ---------------------------------------------------------------------
create or replace function public.public_ranking_page(p_sport text, p_weight_class text, p_limit integer default 100)
returns table (user_id uuid, pseudo text, avatar_key text, rank int, score int, days int, sessions int, sessions_from_device int, is_me boolean, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with saison as (select to_char((now() at time zone 'Europe/Paris'), 'YYYY-MM') as s),
  lignes as (
    select r.*, p.pseudo, p.avatar_key
    from public.public_rankings r
    join public.profiles p on p.id = r.user_id
    cross join saison
    where r.season = saison.s
      and r.sport = p_sport
      and r.weight_class = coalesce(p_weight_class, 'toutes')
      and not p.hidden_by_admin
      and not private.is_blocked((select auth.uid()), r.user_id)
  )
  select * from (
    (select l.user_id, l.pseudo, l.avatar_key, l.rank, l.score, l.days, l.sessions, l.sessions_from_device,
            l.user_id = (select auth.uid()), l.updated_at
     from lignes l order by l.rank, l.pseudo limit least(greatest(coalesce(p_limit, 100), 1), 200))
    union
    (select l.user_id, l.pseudo, l.avatar_key, l.rank, l.score, l.days, l.sessions, l.sessions_from_device,
            true, l.updated_at
     from lignes l where l.user_id = (select auth.uid()))
  ) t
  order by t.rank, t.pseudo;
$$;

-- ---------------------------------------------------------------------
-- report_content : signaler. 20 signalements par jour au plus.
-- target_type 'profile' ou 'ranking' : target_id = l'id du profil.
-- 'post' et 'comment' : l'id du contenu (fil social, fichier suivant).
-- ---------------------------------------------------------------------
create or replace function public.report_content(p_target_type text, p_target_id text, p_reason text, p_details text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cible uuid;
  v_n int;
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid) then
    raise exception 'profil_absent';
  end if;

  select count(*) into v_n from public.reports r where r.reporter = v_uid and r.created_at > now() - interval '1 day';
  if v_n >= 20 then
    raise exception 'trop_d_essais';
  end if;

  begin
    if p_target_type in ('profile', 'ranking') then
      v_cible := p_target_id::uuid;
    elsif p_target_type = 'post' then
      execute 'select author from public.posts where id = $1' into v_cible using p_target_id::uuid;
    elsif p_target_type = 'comment' then
      execute 'select author from public.post_comments where id = $1' into v_cible using p_target_id::uuid;
    else
      raise exception 'donnees_invalides';
    end if;
  exception
    when invalid_text_representation or undefined_table then
      raise exception 'donnees_invalides';
  end;

  if v_cible is null or not exists (select 1 from public.profiles p where p.id = v_cible) then
    raise exception 'utilisateur_inconnu';
  end if;
  if v_cible = v_uid then
    raise exception 'action_impossible';
  end if;

  begin
    insert into public.reports (reporter, reported_user, target_type, target_id, reason, details)
    values (v_uid, v_cible, p_target_type, p_target_id, p_reason, nullif(btrim(coalesce(p_details, '')), ''))
    on conflict (reporter, target_type, target_id) do nothing;
  exception when check_violation then
    raise exception 'donnees_invalides';
  end;
end;
$$;

revoke all on function public.set_public_ranking(boolean) from public, anon;
revoke all on function public.set_weight_class(text) from public, anon;
revoke all on function public.public_ranking_page(text, text, integer) from public, anon;
revoke all on function public.report_content(text, text, text, text) from public, anon;
revoke all on function private.public_sports() from public, anon;
grant execute on function private.public_sports() to authenticated;
grant execute on function public.set_public_ranking(boolean) to authenticated;
grant execute on function public.set_weight_class(text) to authenticated;
grant execute on function public.public_ranking_page(text, text, integer) to authenticated;
grant execute on function public.report_content(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- Recalcul automatique toutes les heures (pg_cron, fourni par Supabase).
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;

do $$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'yoroi_classements_publics';
  perform cron.schedule('yoroi_classements_publics', '7 * * * *', 'select private.refresh_public_rankings()');
end;
$$;

-- premier calcul tout de suite
select private.refresh_public_rankings();

-- ---------------------------------------------------------------------
-- Un signalement s'efface apres 12 mois (promis dans la politique de confidentialite).
-- ---------------------------------------------------------------------
create or replace function private.purger_signalements()
returns void language sql security definer set search_path = ''
as $$
  delete from public.reports r where r.created_at < now() - interval '12 months';
$$;
revoke all on function private.purger_signalements() from public, anon, authenticated;

do $do$
begin
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'yoroi_purge_signalements';
  perform cron.schedule('yoroi_purge_signalements', '41 2 * * *', 'select private.purger_signalements()');
end;
$do$;
