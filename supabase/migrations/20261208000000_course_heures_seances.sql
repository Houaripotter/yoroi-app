-- Course entre amis (7 decembre 2026, soir) : l'heure de debut des seances, pour la course du jour
-- et pour rejouer la course avec les vrais depassements. PAS ENCORE LANCEE : Houari la colle dans Supabase quand il veut.
-- Ajout seulement. Ce qui est garde : l'heure de debut de chaque seance des 9 derniers jours, rien d'autre
-- (ni sport, ni duree, ni note). Lisible par soi et ses amis non bloques, comme weekly_stats.

create table if not exists public.session_times (
  user_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null,
  primary key (user_id, started_at)
);
create index if not exists session_times_started_idx on public.session_times (started_at);

-- qui envoie ses heures (une app a jour) : sans cette ligne, on ne sait pas, et l'app n'invente rien
create table if not exists public.session_times_sync (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

alter table public.session_times enable row level security;
alter table public.session_times_sync enable row level security;
-- aucune regle : lecture et ecriture seulement par les deux fonctions ci dessous
revoke all on public.session_times from anon, authenticated;
revoke all on public.session_times_sync from anon, authenticated;

-- Envoyer ses heures : remplace celles des 9 derniers jours. 80 au plus, entre il y a 9 jours et dans 1 heure.
create or replace function public.submit_session_times(p_times timestamptz[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_n int;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  if p_times is null or coalesce(array_length(p_times, 1), 0) > 80 then raise exception 'donnees_invalides'; end if;

  delete from public.session_times s
  where s.user_id = v_uid and (s.started_at >= now() - interval '9 days' or s.started_at < now() - interval '15 days');

  insert into public.session_times (user_id, started_at)
  select distinct v_uid, date_trunc('minute', t)
  from unnest(p_times) as t
  where t is not null and t >= now() - interval '9 days' and t <= now() + interval '1 hour'
  on conflict do nothing;
  get diagnostics v_n = row_count;

  insert into public.session_times_sync (user_id, updated_at) values (v_uid, now())
  on conflict (user_id) do update set updated_at = excluded.updated_at;

  return v_n;
end;
$$;

-- Lire les heures de soi et de ses amis non bloques entre deux instants (9 jours au plus).
-- Une ligne sans heure (started_at vide) pour chaque personne qui a envoye ses heures ces 2 derniers jours.
create or replace function public.race_session_times(p_since timestamptz, p_until timestamptz)
returns table (user_id uuid, started_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with qui as (
    select (select auth.uid()) as moi
  ),
  visibles as (
    select y.user_id, y.updated_at
    from public.session_times_sync y, qui
    where qui.moi is not null
      and (y.user_id = qui.moi
        or (private.is_friend(qui.moi, y.user_id) and not private.is_blocked(qui.moi, y.user_id)))
  )
  select v.user_id, null::timestamptz
  from visibles v
  where v.updated_at >= now() - interval '2 days'
  union all
  select s.user_id, s.started_at
  from public.session_times s
  join visibles v on v.user_id = s.user_id
  where p_since is not null and p_until is not null
    and p_until > p_since and p_until - p_since <= interval '9 days'
    and s.started_at >= p_since and s.started_at < p_until
  order by 2 nulls first;
$$;

revoke all on function public.submit_session_times(timestamptz[]) from public, anon;
grant execute on function public.submit_session_times(timestamptz[]) to authenticated;
revoke all on function public.race_session_times(timestamptz, timestamptz) from public, anon;
grant execute on function public.race_session_times(timestamptz, timestamptz) to authenticated;

-- pour que l'API voie tout de suite les nouvelles fonctions
notify pgrst, 'reload schema';
