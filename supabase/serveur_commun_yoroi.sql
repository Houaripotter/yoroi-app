-- YOROI sur le serveur commun (serveur d'INRO Chat), 6 decembre 2026.
-- Les 10 fichiers du serveur YOROI, rejoues ici. Seul changement : le profil YOROI s'appelle yoroi_profils
-- (profiles est celui d'INRO), et supprimer son compte YOROI ne supprime le compte commun que s'il n'a pas de profil INRO.
-- N'ajoute que des tables, fonctions et espaces nouveaux : rien d'INRO n'est modifie.

-- ===== 20261205120000_classements_etape1_tables.sql =====
-- =====================================================================
-- YOROI : classements entre amis, ETAPE 1, partie 1 sur 3 : les tables
-- 5 decembre 2026
--
-- A coller dans le SQL Editor de Supabase, AVANT les parties 2 et 3.
-- Les anciens fichiers du prototype Bolt (2025...) ne sont PAS a appliquer.
--
-- Principe : le serveur ne recoit que des resumes de semaine. Jamais de kilos
-- de poids corporel absolu, jamais de detail de seance, jamais de nom reel.
-- Tout lien vers auth.users est en "on delete cascade" : supprimer le compte
-- supprime tout le reste d'un coup.
-- =====================================================================

-- Schema prive : il n'est PAS dans la liste des schemas exposes par l'API.
-- Il contient les fonctions d'aide des regles RLS et le journal des essais de code ami.
create schema if not exists private;

-- ---------------------------------------------------------------------
-- profiles : un pseudo et un avatar choisi dans ceux de l'app. Rien d'autre.
-- ---------------------------------------------------------------------
create table if not exists public.yoroi_profils (
  id uuid primary key references auth.users (id) on delete cascade,
  -- 3 a 20 caracteres : lettres sans accent, chiffres, point, tiret bas
  pseudo text not null check (pseudo ~ '^[A-Za-z0-9_.]{3,20}$'),
  -- cle d'un avatar de l'app (nom de sticker), jamais une photo
  avatar_key text not null check (avatar_key ~ '^[a-z0-9_]{2,40}$'),
  -- consentement expres au partage du poids (donnee de sante, CNIL) : sans lui, aucun chiffre de poids
  -- n'est garde, ni %, ni kilos. Faux par defaut, donne sur un interrupteur a part.
  share_weight_pct boolean not null default false,
  -- decision "mixte" : les kilos ne sont visibles des amis que si c'est vrai. Faux par defaut.
  -- Ne peut etre vrai que si share_weight_pct l'est aussi.
  share_weight boolean not null default false,
  -- etape 2 (classements publics). Reste faux a l'etape 1.
  public_ranking boolean not null default false,
  -- l'utilisateur a declare avoir 15 ans ou plus. On ne garde pas la date de naissance.
  age_15_plus boolean not null check (age_15_plus),
  created_at timestamptz not null default now(),
  check (share_weight_pct or not share_weight)
);

-- pseudo unique sans tenir compte des majuscules
create unique index if not exists profiles_pseudo_unique on public.yoroi_profils (lower(pseudo));

-- ---------------------------------------------------------------------
-- friend_codes : un code a partager, valable 7 jours, un seul actif par personne
-- Alphabet sans 0, O, 1, I pour eviter les confusions a la lecture.
-- ---------------------------------------------------------------------
create table if not exists public.friend_codes (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  owner uuid not null unique references public.yoroi_profils (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- friendships : une amitie entre deux personnes.
-- Avec un code ami, l'amitie est acceptee tout de suite : donner son code vaut accord.
-- 'pending' est garde pour plus tard (demande sans code).
-- ---------------------------------------------------------------------
create table if not exists public.friendships (
  requester uuid not null references public.yoroi_profils (id) on delete cascade,
  addressee uuid not null references public.yoroi_profils (id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);

-- une seule amitie par paire, dans un sens ou dans l'autre
create unique index if not exists friendships_pair_unique
  on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee_idx on public.friendships (addressee);

-- ---------------------------------------------------------------------
-- blocks : qui a bloque qui
-- ---------------------------------------------------------------------
create table if not exists public.blocks (
  blocker uuid not null references public.yoroi_profils (id) on delete cascade,
  blocked uuid not null references public.yoroi_profils (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create index if not exists blocks_blocked_idx on public.blocks (blocked);

-- ---------------------------------------------------------------------
-- weekly_stats : le resume d'une semaine, par sport.
-- week_start = le lundi de la semaine (date locale du telephone).
-- sport = l'identifiant du sport dans l'app ('jjb', 'musculation'...) ou 'tous' pour le total.
-- La ligne 'tous' porte la regularite de la semaine et le poids.
-- Ecriture UNIQUEMENT par la fonction submit_week (partie 3), qui controle les valeurs.
-- ---------------------------------------------------------------------
create table if not exists public.weekly_stats (
  user_id uuid not null references public.yoroi_profils (id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  sport text not null check (sport ~ '^[a-z0-9_]{2,40}$'),
  sessions int not null default 0 check (sessions between 0 and 21),
  minutes int not null default 0 check (minutes between 0 and 3000),
  -- seances venues d'un appareil (Apple Sante, Health Connect, montre) et non saisies a la main
  sessions_from_device int not null default 0 check (sessions_from_device between 0 and 21),
  rounds int not null default 0 check (rounds between 0 and 300),
  wins int not null default 0 check (wins >= 0),
  losses int not null default 0 check (losses >= 0),
  draws int not null default 0 check (draws >= 0),
  -- regularite : nombre de jours entraines dans la semaine
  streak_days int not null default 0 check (streak_days between 0 and 7),
  -- poids : variation en % sur la semaine. Le classement se fait sur ce chiffre.
  weight_change_pct numeric(3,1) check (weight_change_pct between -5 and 5),
  -- kilos facultatifs : variation en kg, ecrite seulement si profiles.share_weight est vrai,
  -- effacee des que l'utilisateur coupe l'interrupteur. Jamais le poids lui meme.
  weight_change_kg numeric(4,1) check (weight_change_kg between -10 and 10),
  -- la pesee vient d'une balance connectee ou d'Apple Sante, pas d'une saisie
  weight_from_scale boolean not null default false,
  submitted_at timestamptz not null default now(),
  primary key (user_id, week_start, sport),
  check (sessions_from_device <= sessions),
  check (wins + losses + draws <= rounds),
  -- le poids n'est porte que par la ligne 'tous'
  check (sport = 'tous' or (weight_change_pct is null and weight_change_kg is null)),
  -- pas de kilos sans pourcentage
  check (weight_change_kg is null or weight_change_pct is not null)
);

create index if not exists weekly_stats_week_idx on public.weekly_stats (week_start);

-- ---------------------------------------------------------------------
-- private.code_attempts : essais de code ami, pour bloquer les essais en rafale
-- ---------------------------------------------------------------------
create table if not exists private.code_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  tried_at timestamptz not null default now()
);

create index if not exists code_attempts_user_idx on private.code_attempts (user_id, tried_at);

-- ---------------------------------------------------------------------
-- Droits de base. Supabase donne par defaut tous les droits sur les tables de "public"
-- aux roles anon et authenticated : on les retire. Les visiteurs non connectes ne voient rien,
-- les connectes peuvent seulement LIRE (et la RLS de la partie 2 filtre les lignes).
-- Toute ecriture passe par les fonctions de la partie 3.
-- ---------------------------------------------------------------------
revoke all on public.yoroi_profils, public.friend_codes, public.friendships, public.blocks, public.weekly_stats from anon;
revoke insert, update, delete, truncate, references, trigger on public.yoroi_profils, public.friend_codes, public.friendships, public.blocks, public.weekly_stats from authenticated;
grant select on public.yoroi_profils, public.friend_codes, public.friendships, public.blocks, public.weekly_stats to authenticated;

revoke all on schema private from public, anon;
revoke all on all tables in schema private from public, anon, authenticated;

-- ===== 20261205120100_classements_etape1_rls.sql =====
-- =====================================================================
-- YOROI : classements entre amis, ETAPE 1, partie 2 sur 3 : la securite par ligne (RLS)
-- 5 decembre 2026
--
-- Principe : chacun lit ses propres lignes et celles de ses amis acceptes, sauf blocage.
-- Personne n'ecrit directement dans les tables : aucune regle insert, update ou delete.
-- Pas de regle "to anon" : un visiteur non connecte ne voit rien.
-- On ecrit (select auth.uid()) et non auth.uid() : Supabase le recommande pour la vitesse.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Fonctions d'aide, dans le schema prive (non expose par l'API).
-- security definer : elles lisent friendships et blocks sans repasser par la RLS
-- (sinon les regles s'appelleraient en boucle). search_path vide : chaque nom est qualifie.
-- ---------------------------------------------------------------------

-- vrai si une amitie ACCEPTEE existe entre a et b, dans un sens ou dans l'autre
create or replace function private.is_friend(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

-- vrai si l'un des deux a bloque l'autre
create or replace function private.is_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.blocks k
    where (k.blocker = a and k.blocked = b) or (k.blocker = b and k.blocked = a)
  );
$$;

-- Les regles RLS s'executent avec le role de l'utilisateur connecte : il doit pouvoir
-- appeler ces deux fonctions. Le schema reste invisible pour l'API.
grant usage on schema private to authenticated;
revoke all on function private.is_friend(uuid, uuid) from public, anon;
revoke all on function private.is_blocked(uuid, uuid) from public, anon;
grant execute on function private.is_friend(uuid, uuid) to authenticated;
grant execute on function private.is_blocked(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- RLS activee sur CHAQUE table, y compris la table privee
-- ---------------------------------------------------------------------
alter table public.yoroi_profils enable row level security;
alter table public.friend_codes enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.weekly_stats enable row level security;
alter table private.code_attempts enable row level security;

-- profiles : son profil, et celui de ses amis non bloques
drop policy if exists "profil visible par soi et ses amis" on public.yoroi_profils;
create policy "profil visible par soi et ses amis"
on public.yoroi_profils for select
to authenticated
using (
  id = (select auth.uid())
  or (
    private.is_friend((select auth.uid()), id)
    and not private.is_blocked((select auth.uid()), id)
  )
);

-- friend_codes : seulement son propre code. Utiliser le code d'un autre passe par use_friend_code.
drop policy if exists "voir son propre code ami" on public.friend_codes;
create policy "voir son propre code ami"
on public.friend_codes for select
to authenticated
using (owner = (select auth.uid()));

-- friendships : les amities ou l'on figure
drop policy if exists "voir ses amities" on public.friendships;
create policy "voir ses amities"
on public.friendships for select
to authenticated
using (
  requester = (select auth.uid())
  or addressee = (select auth.uid())
);

-- blocks : seulement les blocages que l'on a faits (la personne bloquee ne le sait pas)
drop policy if exists "voir ses blocages" on public.blocks;
create policy "voir ses blocages"
on public.blocks for select
to authenticated
using (blocker = (select auth.uid()));

-- weekly_stats : ses stats, et celles de ses amis non bloques.
-- Les kilos (weight_change_kg) ne sont remplis que si l'ami a active share_weight :
-- submit_week ne les ecrit pas sinon, et set_share_weight(false) les efface.
drop policy if exists "lire ses stats et celles de ses amis" on public.weekly_stats;
create policy "lire ses stats et celles de ses amis"
on public.weekly_stats for select
to authenticated
using (
  user_id = (select auth.uid())
  or (
    private.is_friend((select auth.uid()), user_id)
    and not private.is_blocked((select auth.uid()), user_id)
  )
);

-- private.code_attempts : aucune regle, donc aucune lecture ni ecriture hors des fonctions
-- security definer de la partie 3.

-- ===== 20261205120200_classements_etape1_fonctions.sql =====
-- =====================================================================
-- YOROI : classements entre amis, ETAPE 1, partie 3 sur 3 : les fonctions
-- 5 decembre 2026
--
-- L'app n'ecrit JAMAIS directement dans les tables. Elle appelle ces fonctions
-- (supabase.rpc('nom', {...})). Chacune verifie qui appelle (auth.uid()) et les valeurs.
--
-- Toutes sont en security definer avec search_path vide (recommandation Supabase) :
-- chaque table est ecrite avec son schema (public.xxx).
--
-- Les erreurs sont des mots courts que l'app traduit en phrase :
--   non_connecte, profil_absent, age_minimum, pseudo_invalide, pseudo_pris,
--   semaine_invalide, semaine_future, semaine_fermee, trop_frequent, donnees_invalides,
--   code_indisponible, utilisateur_inconnu, action_impossible, consentement_poids
-- use_friend_code renvoie ses erreurs dans sa reponse (ok = false) pour que
-- chaque essai rate soit bien compte dans la limite d'essais.
-- =====================================================================

-- ---------------------------------------------------------------------
-- save_profile : cree ou modifie son profil (pseudo, avatar).
-- p_age_15_plus : l'app a verifie la date de naissance declaree. Le serveur refuse sinon.
-- ---------------------------------------------------------------------
create or replace function public.save_profile(p_pseudo text, p_avatar_key text, p_age_15_plus boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pseudo text := btrim(coalesce(p_pseudo, ''));
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  if p_age_15_plus is distinct from true then
    raise exception 'age_minimum';
  end if;
  if v_pseudo !~ '^[A-Za-z0-9_.]{3,20}$' or coalesce(p_avatar_key, '') !~ '^[a-z0-9_]{2,40}$' then
    raise exception 'pseudo_invalide';
  end if;

  begin
    insert into public.yoroi_profils (id, pseudo, avatar_key, age_15_plus)
    values (v_uid, v_pseudo, p_avatar_key, true)
    on conflict (id) do update
      set pseudo = excluded.pseudo,
          avatar_key = excluded.avatar_key,
          age_15_plus = true;
  exception when unique_violation then
    raise exception 'pseudo_pris';
  end;

  return (
    select jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'avatar_key', p.avatar_key, 'share_weight_pct', p.share_weight_pct, 'share_weight', p.share_weight)
    from public.yoroi_profils p
    where p.id = v_uid
  );
end;
$$;

-- ---------------------------------------------------------------------
-- set_weight_consent : consentement expres au partage du poids (en %), sur un interrupteur a part.
-- En le retirant, tout chiffre de poids deja envoye est efface (% et kilos), et les kilos sont coupes.
-- ---------------------------------------------------------------------
create or replace function public.set_weight_consent(p_on boolean)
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
  if coalesce(p_on, false) then
    update public.yoroi_profils p set share_weight_pct = true where p.id = v_uid;
  else
    update public.yoroi_profils p set share_weight_pct = false, share_weight = false where p.id = v_uid;
  end if;
  if not found then
    raise exception 'profil_absent';
  end if;
  if coalesce(p_on, false) = false then
    update public.weekly_stats w
    set weight_change_pct = null, weight_change_kg = null, weight_from_scale = false
    where w.user_id = v_uid and (w.weight_change_pct is not null or w.weight_change_kg is not null);
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- set_share_weight : interrupteur "Afficher mes kilos a mes amis".
-- Il faut d'abord le consentement au poids (set_weight_consent), sinon erreur consentement_poids.
-- En le coupant, les kilos deja envoyes sont effaces tout de suite. Le % reste.
-- ---------------------------------------------------------------------
create or replace function public.set_share_weight(p_on boolean)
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
  if coalesce(p_on, false) and not exists (select 1 from public.yoroi_profils p where p.id = v_uid and p.share_weight_pct) then
    raise exception 'consentement_poids';
  end if;
  update public.yoroi_profils p set share_weight = coalesce(p_on, false) where p.id = v_uid;
  if not found then
    raise exception 'profil_absent';
  end if;
  if coalesce(p_on, false) = false then
    update public.weekly_stats w set weight_change_kg = null where w.user_id = v_uid and w.weight_change_kg is not null;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- submit_week : envoie le resume d'UNE semaine (toutes les lignes de sport d'un coup).
--
-- p_week_start : le lundi de la semaine (date locale du telephone).
-- p_rows : tableau JSON de lignes, exactement une ligne sport = 'tous' (le total), plus une
--          ligne par sport pratique. Chaque ligne :
--          { sport, sessions, minutes, sessions_from_device, rounds, wins, losses, draws,
--            streak_days, weight_change_pct, weight_change_kg, weight_from_scale }
--
-- Controles :
--  1. connecte, profil existant ;
--  2. un lundi, pas dans le futur ;
--  3. semaine fermee : on ne reecrit pas le passe. La semaine se ferme le lundi suivant,
--     avec un jour de marge pour les fuseaux horaires (fermeture le mardi a 0 h UTC) ;
--  4. une fois par heure au plus pour une meme semaine ;
--  5. plafonds (contraintes de la table) : 21 seances, 3000 minutes, 300 rounds, 7 jours,
--     poids entre moins 5 % et plus 5 %, kilos entre moins 10 et plus 10 ;
--  6. coherence : la ligne 'tous' est la somme des lignes de sport (seances, minutes, rounds,
--     victoires, defaites, nuls) ;
--  7. poids garde seulement avec le consentement (share_weight_pct), kilos seulement si share_weight est vrai.
-- Les anciennes lignes de la semaine sont remplacees (une seance supprimee disparait aussi).
-- ---------------------------------------------------------------------
create or replace function public.submit_week(p_week_start date, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_share boolean;
  v_pct boolean;
  v_last timestamptz;
  v_count int;
  v_tous int;
  v_ok boolean;
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;

  select p.share_weight, p.share_weight_pct into v_share, v_pct from public.yoroi_profils p where p.id = v_uid;
  if not found then
    raise exception 'profil_absent';
  end if;

  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'semaine_invalide';
  end if;
  if p_week_start > (now() at time zone 'utc')::date + 1 then
    raise exception 'semaine_future';
  end if;
  if now() >= ((p_week_start + 8)::timestamp at time zone 'utc') then
    raise exception 'semaine_fermee';
  end if;

  select max(w.submitted_at) into v_last
  from public.weekly_stats w
  where w.user_id = v_uid and w.week_start = p_week_start;
  if v_last is not null and v_last > now() - interval '1 hour' then
    raise exception 'trop_frequent';
  end if;

  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'donnees_invalides';
  end if;
  v_count := jsonb_array_length(p_rows);
  if v_count < 1 or v_count > 13 then
    raise exception 'donnees_invalides';
  end if;

  begin
    -- exactement une ligne 'tous'
    select count(*) into v_tous
    from jsonb_to_recordset(p_rows) as r (sport text)
    where r.sport = 'tous';
    if v_tous <> 1 then
      raise exception 'donnees_invalides';
    end if;

    -- la ligne 'tous' est la somme des sports, et chaque sport a au plus autant de jours que le total
    with r as (
      select *
      from jsonb_to_recordset(p_rows) as x (
        sport text, sessions int, minutes int, rounds int, wins int, losses int, draws int, streak_days int
      )
    ),
    t as (select * from r where r.sport = 'tous'),
    s as (
      select
        coalesce(sum(r.sessions), 0) as sessions,
        coalesce(sum(r.minutes), 0) as minutes,
        coalesce(sum(r.rounds), 0) as rounds,
        coalesce(sum(r.wins), 0) as wins,
        coalesce(sum(r.losses), 0) as losses,
        coalesce(sum(r.draws), 0) as draws,
        coalesce(max(r.streak_days), 0) as jours
      from r
      where r.sport <> 'tous'
    )
    select
      coalesce(t.sessions, 0) = s.sessions
      and coalesce(t.minutes, 0) = s.minutes
      and coalesce(t.rounds, 0) = s.rounds
      and coalesce(t.wins, 0) = s.wins
      and coalesce(t.losses, 0) = s.losses
      and coalesce(t.draws, 0) = s.draws
      and coalesce(t.streak_days, 0) >= s.jours
    into v_ok
    from t cross join s;
    if v_ok is distinct from true then
      raise exception 'donnees_invalides';
    end if;

    delete from public.weekly_stats w where w.user_id = v_uid and w.week_start = p_week_start;

    insert into public.weekly_stats (
      user_id, week_start, sport, sessions, minutes, sessions_from_device, rounds, wins, losses, draws,
      streak_days, weight_change_pct, weight_change_kg, weight_from_scale, submitted_at
    )
    select
      v_uid,
      p_week_start,
      r.sport,
      coalesce(r.sessions, 0),
      coalesce(r.minutes, 0),
      coalesce(r.sessions_from_device, 0),
      coalesce(r.rounds, 0),
      coalesce(r.wins, 0),
      coalesce(r.losses, 0),
      coalesce(r.draws, 0),
      coalesce(r.streak_days, 0),
      case when r.sport = 'tous' and v_pct then r.weight_change_pct end,
      case when r.sport = 'tous' and v_pct and v_share and r.weight_change_pct is not null then r.weight_change_kg end,
      case when r.sport = 'tous' and v_pct then coalesce(r.weight_from_scale, false) else false end,
      now()
    from jsonb_to_recordset(p_rows) as r (
      sport text, sessions int, minutes int, sessions_from_device int, rounds int, wins int, losses int,
      draws int, streak_days int, weight_change_pct numeric, weight_change_kg numeric, weight_from_scale boolean
    );
  exception
    when check_violation or not_null_violation or unique_violation or invalid_text_representation
      or numeric_value_out_of_range or datatype_mismatch or invalid_parameter_value then
      raise exception 'donnees_invalides';
  end;

  return jsonb_build_object('ok', true, 'week_start', p_week_start, 'rows', v_count);
end;
$$;

-- ---------------------------------------------------------------------
-- create_friend_code : cree (ou remplace) son code ami, valable 7 jours.
-- 8 caracteres parmi 32 (sans 0, O, 1, I), tires du hasard de gen_random_uuid.
-- ---------------------------------------------------------------------
create or replace function public.create_friend_code()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text;
  v_try int := 0;
  v_exp timestamptz := now() + interval '7 days';
  i int;
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then
    raise exception 'profil_absent';
  end if;

  delete from public.friend_codes f where f.owner = v_uid;

  loop
    v_try := v_try + 1;
    -- octets 0 a 5 et 10 a 11 d'un uuid v4 : purement aleatoires (6 et 8 portent la version)
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, case when i < 6 then i else i + 4 end) % 32) + 1, 1);
    end loop;
    begin
      insert into public.friend_codes (code, owner, expires_at) values (v_code, v_uid, v_exp);
      exit;
    exception when unique_violation then
      if v_try >= 5 then
        raise exception 'code_indisponible';
      end if;
    end;
  end loop;

  return jsonb_build_object('code', v_code, 'expires_at', v_exp);
end;
$$;

-- ---------------------------------------------------------------------
-- use_friend_code : utiliser le code d'un ami. L'amitie est acceptee tout de suite.
-- 20 essais par heure au plus. Un code d'une personne qui t'a bloque (ou que tu as bloquee)
-- repond "code inconnu" : le blocage n'est jamais revele.
-- Reponse : { ok: true, id, pseudo, avatar_key } ou { ok: false, erreur }
-- ---------------------------------------------------------------------
create or replace function public.use_friend_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_owner uuid;
  v_n int;
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then
    raise exception 'profil_absent';
  end if;

  -- limite d'essais
  select count(*) into v_n
  from private.code_attempts a
  where a.user_id = v_uid and a.tried_at > now() - interval '1 hour';
  if v_n >= 20 then
    return jsonb_build_object('ok', false, 'erreur', 'trop_d_essais');
  end if;
  insert into private.code_attempts (user_id) values (v_uid);
  delete from private.code_attempts a where a.user_id = v_uid and a.tried_at < now() - interval '1 day';

  select f.owner into v_owner
  from public.friend_codes f
  where f.code = v_code and f.expires_at > now();

  if v_owner is null or private.is_blocked(v_uid, v_owner) then
    return jsonb_build_object('ok', false, 'erreur', 'code_inconnu');
  end if;
  if v_owner = v_uid then
    return jsonb_build_object('ok', false, 'erreur', 'code_personnel');
  end if;

  if not private.is_friend(v_uid, v_owner) then
    -- 200 amis au plus, de chaque cote
    select count(*) into v_n from public.friendships f where f.requester = v_uid or f.addressee = v_uid;
    if v_n >= 200 then
      return jsonb_build_object('ok', false, 'erreur', 'trop_d_amis');
    end if;
    select count(*) into v_n from public.friendships f where f.requester = v_owner or f.addressee = v_owner;
    if v_n >= 200 then
      return jsonb_build_object('ok', false, 'erreur', 'trop_d_amis');
    end if;

    -- une eventuelle demande en attente dans l'autre sens est remplacee
    delete from public.friendships f
    where (f.requester = v_uid and f.addressee = v_owner) or (f.requester = v_owner and f.addressee = v_uid);
    insert into public.friendships (requester, addressee, status) values (v_uid, v_owner, 'accepted');
  end if;

  return (
    select jsonb_build_object('ok', true, 'id', p.id, 'pseudo', p.pseudo, 'avatar_key', p.avatar_key)
    from public.yoroi_profils p
    where p.id = v_owner
  );
end;
$$;

-- ---------------------------------------------------------------------
-- remove_friend : retirer un ami (dans les deux sens)
-- ---------------------------------------------------------------------
create or replace function public.remove_friend(p_other uuid)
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
  delete from public.friendships f
  where (f.requester = v_uid and f.addressee = p_other) or (f.requester = p_other and f.addressee = v_uid);
end;
$$;

-- ---------------------------------------------------------------------
-- block_user : bloquer quelqu'un. L'amitie est retiree, ses codes ne marchent plus pour toi,
-- et il ne voit plus rien de toi (et toi rien de lui).
-- ---------------------------------------------------------------------
create or replace function public.block_user(p_other uuid)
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
  if p_other is null or p_other = v_uid then
    raise exception 'action_impossible';
  end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = p_other) then
    raise exception 'utilisateur_inconnu';
  end if;
  delete from public.friendships f
  where (f.requester = v_uid and f.addressee = p_other) or (f.requester = p_other and f.addressee = v_uid);
  insert into public.blocks (blocker, blocked) values (v_uid, p_other) on conflict do nothing;
end;
$$;

-- ---------------------------------------------------------------------
-- unblock_user : debloquer. L'amitie ne revient pas : il faudra un nouveau code.
-- ---------------------------------------------------------------------
create or replace function public.unblock_user(p_other uuid)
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
  delete from public.blocks k where k.blocker = v_uid and k.blocked = p_other;
end;
$$;

-- ---------------------------------------------------------------------
-- my_blocked_users : les personnes que tu as bloquees, avec leur pseudo, pour pouvoir debloquer.
-- (Leur profil n'est plus lisible par la RLS, puisqu'elles ne sont plus amies.)
-- ---------------------------------------------------------------------
create or replace function public.my_blocked_users()
returns table (user_id uuid, pseudo text, avatar_key text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.pseudo, p.avatar_key
  from public.blocks k
  join public.yoroi_profils p on p.id = k.blocked
  where k.blocker = (select auth.uid())
  order by k.created_at desc;
$$;

-- ---------------------------------------------------------------------
-- delete_my_account : supprime le compte et TOUT ce qui en depend, par cascade :
-- profil, code ami, amities, blocages, stats, essais de code.
-- A faire plus tard (fonction Edge) : revoquer le jeton Sign in with Apple aupres d'Apple.
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account()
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
  -- compte commun : on efface tout YOROI ; le compte lui-meme part seulement s'il ne sert pas a INRO
  delete from public.backup_keys k where k.user_id = v_uid;
  delete from public.backups b where b.user_id = v_uid;
  delete from private.code_attempts c where c.user_id = v_uid;
  delete from public.yoroi_profils p where p.id = v_uid;
  if not exists (select 1 from public.profiles i where i.id = v_uid) then
    delete from auth.users u where u.id = v_uid;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Droits : seuls les utilisateurs connectes peuvent appeler ces fonctions.
-- Supabase donne par defaut le droit d'execution a anon : on le retire.
-- ---------------------------------------------------------------------
revoke all on function public.save_profile(text, text, boolean) from public, anon;
revoke all on function public.set_weight_consent(boolean) from public, anon;
revoke all on function public.set_share_weight(boolean) from public, anon;
revoke all on function public.submit_week(date, jsonb) from public, anon;
revoke all on function public.create_friend_code() from public, anon;
revoke all on function public.use_friend_code(text) from public, anon;
revoke all on function public.remove_friend(uuid) from public, anon;
revoke all on function public.block_user(uuid) from public, anon;
revoke all on function public.unblock_user(uuid) from public, anon;
revoke all on function public.my_blocked_users() from public, anon;
revoke all on function public.delete_my_account() from public, anon;

grant execute on function public.save_profile(text, text, boolean) to authenticated;
grant execute on function public.set_weight_consent(boolean) to authenticated;
grant execute on function public.set_share_weight(boolean) to authenticated;
grant execute on function public.submit_week(date, jsonb) to authenticated;
grant execute on function public.create_friend_code() to authenticated;
grant execute on function public.use_friend_code(text) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
grant execute on function public.my_blocked_users() to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ===== 20261205130000_sauvegarde_en_ligne.sql =====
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

-- ===== 20261205140000_sauvegarde_photos.sql =====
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

-- ===== 20261205150000_signalements_et_classements_publics.sql =====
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
  reporter uuid not null references public.yoroi_profils (id) on delete cascade,
  -- la personne visee (l'auteur du contenu). Effacee avec son compte.
  reported_user uuid not null references public.yoroi_profils (id) on delete cascade,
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
alter table public.yoroi_profils add column if not exists hidden_by_admin boolean not null default false;

-- ---------------------------------------------------------------------
-- 2. CLASSEMENTS PUBLICS : la categorie de poids sur le profil
-- Tranches de 10 kg, les memes pour tous les sports (pas de noms de federations).
-- ---------------------------------------------------------------------
alter table public.yoroi_profils add column if not exists weight_class text
  check (weight_class is null or weight_class in ('m60', '60_70', '70_80', '80_90', '90_100', 'p100'));
alter table public.yoroi_profils add column if not exists weight_class_locked_until timestamptz;

-- La photographie du classement public. Une ligne par saison, sport, categorie et personne classee.
-- weight_class = 'toutes' pour le classement du sport toutes categories confondues.
create table if not exists public.public_rankings (
  season text not null check (season ~ '^[0-9]{4}-[0-9]{2}$'),
  sport text not null check (sport ~ '^[a-z0-9_]{2,40}$'),
  weight_class text not null,
  user_id uuid not null references public.yoroi_profils (id) on delete cascade,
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
    join public.yoroi_profils p on p.id = w.user_id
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
  update public.yoroi_profils p set public_ranking = coalesce(p_on, false) where p.id = v_uid;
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
  select p.weight_class_locked_until, p.weight_class into v_lock, v_actuelle from public.yoroi_profils p where p.id = v_uid;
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
  update public.yoroi_profils p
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
    join public.yoroi_profils p on p.id = r.user_id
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
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then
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

  if v_cible is null or not exists (select 1 from public.yoroi_profils p where p.id = v_cible) then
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

-- ===== 20261205160000_fil_social.sql =====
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

alter table public.yoroi_profils add column if not exists private_account boolean not null default true;

-- ---------------------------------------------------------------------
-- follows : qui suit qui. 'pending' tant que le compte prive n'a pas accepte.
-- ---------------------------------------------------------------------
create table if not exists public.follows (
  follower uuid not null references public.yoroi_profils (id) on delete cascade,
  followee uuid not null references public.yoroi_profils (id) on delete cascade,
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
  author uuid not null references public.yoroi_profils (id) on delete cascade,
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
  user_id uuid not null references public.yoroi_profils (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_likes_user_idx on public.post_likes (user_id);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author uuid not null references public.yoroi_profils (id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 300),
  hidden_by_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_idx on public.post_comments (post_id, created_at);
create index if not exists post_comments_author_idx on public.post_comments (author);

-- Masquer : la publication disparait de SON fil seulement
create table if not exists public.hidden_posts (
  user_id uuid not null references public.yoroi_profils (id) on delete cascade,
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
      and exists (select 1 from public.yoroi_profils p where p.id = author and not p.hidden_by_admin)
      and (
        exists (select 1 from public.yoroi_profils p where p.id = author and not p.private_account)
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
  update public.yoroi_profils p set private_account = coalesce(p_on, true) where p.id = v_uid;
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
  from public.yoroi_profils p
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
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  if p_other is null or p_other = v_uid then raise exception 'action_impossible'; end if;
  select p.private_account into v_prive from public.yoroi_profils p where p.id = p_other and not p.hidden_by_admin;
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
  from public.follows f join public.yoroi_profils p on p.id = f.follower
  where f.followee = (select auth.uid()) and not private.is_blocked((select auth.uid()), p.id)
  union all
  select p.id, p.pseudo, p.avatar_key, 'abonnement'::text, f.status, f.created_at
  from public.follows f join public.yoroi_profils p on p.id = f.followee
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
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;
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
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;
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
  join public.yoroi_profils pr on pr.id = p.author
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
  join public.yoroi_profils pr on pr.id = c.author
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

-- ===== 20261206010000_sauvegarde_sans_code.sql =====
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

-- ===== 20261206120000_photo_profil.sql =====
-- 6 décembre 2026 (Houari : « dans Amis, je veux mettre une photo de profil que mes amis voient »)
-- La photo vit dans un espace privé avatar_photos, chemin {toi}/avatar.jpg. Seuls ceux qui ont le droit de te voir
-- (private.can_see, la même règle que les photos du fil : amis, abonnés acceptés) peuvent la lire. Les classements
-- publics et les inconnus voient ton avatar sticker à la place.
-- Le profil garde la photo dans avatar_key sous la forme p_<ton id sans tirets>_<version> : aucune autre fonction ne
-- change. save_profile refuse une clé photo qui ne serait pas la tienne.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatar_photos', 'avatar_photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photo de profil : lecture si visible" on storage.objects;
create policy "photo de profil : lecture si visible" on storage.objects for select to authenticated
using (
  bucket_id = 'avatar_photos'
  and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or private.can_see((select auth.uid()), ((storage.foldername(name))[1])::uuid)
  )
);

drop policy if exists "photo de profil : envoi dans son dossier" on storage.objects;
create policy "photo de profil : envoi dans son dossier" on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatar_photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 1
  and storage.filename(name) = 'avatar.jpg'
);

drop policy if exists "photo de profil : remplacement" on storage.objects;
create policy "photo de profil : remplacement" on storage.objects for update to authenticated
using (bucket_id = 'avatar_photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'avatar_photos' and (storage.foldername(name))[1] = (select auth.uid())::text and storage.filename(name) = 'avatar.jpg');

drop policy if exists "photo de profil : effacement" on storage.objects;
create policy "photo de profil : effacement" on storage.objects for delete to authenticated
using (bucket_id = 'avatar_photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- save_profile : la même qu'avant, plus une seule règle : une clé photo doit porter ton propre id
create or replace function public.save_profile(p_pseudo text, p_avatar_key text, p_age_15_plus boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pseudo text := btrim(coalesce(p_pseudo, ''));
begin
  if v_uid is null then
    raise exception 'non_connecte';
  end if;
  if p_age_15_plus is distinct from true then
    raise exception 'age_minimum';
  end if;
  if v_pseudo !~ '^[A-Za-z0-9_.]{3,20}$' or coalesce(p_avatar_key, '') !~ '^[a-z0-9_]{2,40}$' then
    raise exception 'pseudo_invalide';
  end if;
  if p_avatar_key like 'p\_%' and (
    p_avatar_key !~ '^p_[0-9a-f]{32}(_[0-9]{1,5})?$'
    or substring(p_avatar_key from 3 for 32) <> replace(v_uid::text, '-', '')
  ) then
    raise exception 'pseudo_invalide';
  end if;

  begin
    insert into public.yoroi_profils (id, pseudo, avatar_key, age_15_plus)
    values (v_uid, v_pseudo, p_avatar_key, true)
    on conflict (id) do update
      set pseudo = excluded.pseudo,
          avatar_key = excluded.avatar_key,
          age_15_plus = true;
  exception when unique_violation then
    raise exception 'pseudo_pris';
  end;

  return (
    select jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'avatar_key', p.avatar_key, 'share_weight_pct', p.share_weight_pct, 'share_weight', p.share_weight)
    from public.yoroi_profils p
    where p.id = v_uid
  );
end;
$$;

-- ===== 20261206180000_moderation_fil.sql =====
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
  author uuid not null references public.yoroi_profils (id) on delete cascade,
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
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;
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
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;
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
    update public.yoroi_profils set hidden_by_admin = true where id = new.target_id::uuid;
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
alter table public.yoroi_profils add column if not exists rules_accepted_at timestamptz;

create or replace function public.accept_community_rules()
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  update public.yoroi_profils set rules_accepted_at = now() where id = v_uid;
end;
$$;
revoke all on function public.accept_community_rules() from public, anon;
grant execute on function public.accept_community_rules() to authenticated;

-- ===== 20261207010000_amis_a_valider_et_notifications.sql =====
-- 7 décembre 2026 (Houari) :
-- 1. Ajouter un ami doit être simple : recherche par pseudo, suggestions (contacts INRO, amis d'amis), lien, QR.
-- 2. Un code, un lien ou un QR ne rend plus ami tout de suite : la personne ajoutée accepte ou refuse.
-- 3. Notifications pour tout : demande d'ami, demande acceptée, j'aime, commentaire, abonnement.
--    Une ligne dans yoroi_notifications (liste dans l'app) et une notification sur le téléphone (service Expo).
-- Les amitiés déjà acceptées restent acceptées.

-- ===================================================================== téléphones YOROI
create table if not exists public.yoroi_appareils (
  jeton text primary key,
  membre uuid not null references public.yoroi_profils (id) on delete cascade,
  plateforme text not null check (plateforme in ('ios', 'android')),
  langue text not null default 'fr' check (langue ~ '^[a-z]{2}$'),
  maj_le timestamptz not null default now()
);
create index if not exists yoroi_appareils_membre_idx on public.yoroi_appareils (membre);
alter table public.yoroi_appareils enable row level security;
drop policy if exists "ses appareils" on public.yoroi_appareils;
create policy "ses appareils" on public.yoroi_appareils for select to authenticated using (membre = (select auth.uid()));

create or replace function public.yoroi_enregistrer_appareil(p_jeton text, p_plateforme text, p_langue text default 'fr')
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then return; end if;
  if coalesce(p_jeton, '') !~ '^ExponentPushToken\[.{10,80}\]$' and coalesce(p_jeton, '') !~ '^ExpoPushToken\[.{10,80}\]$' then raise exception 'action_impossible'; end if;
  -- un téléphone passe au compte connecté
  delete from public.yoroi_appareils a where a.jeton = p_jeton and a.membre <> v_uid;
  insert into public.yoroi_appareils (jeton, membre, plateforme, langue, maj_le)
  values (p_jeton, v_uid, case when p_plateforme = 'android' then 'android' else 'ios' end,
          case when lower(left(coalesce(p_langue, 'fr'), 2)) ~ '^[a-z]{2}$' then lower(left(p_langue, 2)) else 'fr' end, now())
  on conflict (jeton) do update set membre = excluded.membre, plateforme = excluded.plateforme, langue = excluded.langue, maj_le = now();
end;
$$;

create or replace function public.yoroi_oublier_appareil(p_jeton text)
returns void language sql security definer set search_path = ''
as $$
  delete from public.yoroi_appareils a where a.jeton = p_jeton and a.membre = (select auth.uid());
$$;

-- réglages : les types dont on ne veut pas de notification sur le téléphone (la liste dans l'app les garde)
alter table public.yoroi_profils add column if not exists notifs_coupees text[] not null default '{}';

create or replace function public.yoroi_regler_notification(p_type text, p_actif boolean)
returns text[] language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_res text[];
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if p_type not in ('demande_ami', 'ami_accepte', 'jaime', 'commentaire', 'abonne', 'demande_abonnement') then raise exception 'action_impossible'; end if;
  update public.yoroi_profils p
     set notifs_coupees = case when coalesce(p_actif, true) then array_remove(p.notifs_coupees, p_type)
                               else array_append(array_remove(p.notifs_coupees, p_type), p_type) end
   where p.id = v_uid
  returning p.notifs_coupees into v_res;
  return coalesce(v_res, '{}');
end;
$$;

create or replace function public.yoroi_mes_reglages_notifications()
returns text[] language sql stable security definer set search_path = ''
as $$
  select coalesce((select p.notifs_coupees from public.yoroi_profils p where p.id = (select auth.uid())), '{}');
$$;

-- ===================================================================== notifications
create table if not exists public.yoroi_notifications (
  id bigint generated always as identity primary key,
  destinataire uuid not null references public.yoroi_profils (id) on delete cascade,
  acteur uuid references public.yoroi_profils (id) on delete cascade,
  type text not null check (type in ('demande_ami', 'ami_accepte', 'jaime', 'commentaire', 'abonne', 'demande_abonnement')),
  post_id uuid references public.posts (id) on delete cascade,
  extrait text check (extrait is null or length(extrait) <= 120),
  lu boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists yoroi_notifications_dest_idx on public.yoroi_notifications (destinataire, cree_le desc);
alter table public.yoroi_notifications enable row level security;
drop policy if exists "ses notifications" on public.yoroi_notifications;
create policy "ses notifications" on public.yoroi_notifications for select to authenticated using (destinataire = (select auth.uid()));

-- le cœur : range la notification, puis prévient le téléphone. Ne bloque jamais l'action qui l'a déclenchée.
create or replace function private.yoroi_notifier(p_dest uuid, p_acteur uuid, p_type text, p_post uuid default null, p_extrait text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_pseudo text;
  v_coupees text[];
  v_envois jsonb;
  v_extrait text := nullif(left(btrim(regexp_replace(coalesce(p_extrait, ''), '\s+', ' ', 'g')), 80), '');
begin
  if p_dest is null or p_dest = p_acteur then return; end if;
  if p_acteur is not null and private.is_blocked(p_dest, p_acteur) then return; end if;

  -- un même j'aime (aimé, retiré, ré-aimé) ne compte qu'une fois
  if p_type = 'jaime' and exists (
    select 1 from public.yoroi_notifications n
     where n.destinataire = p_dest and n.acteur = p_acteur and n.type = 'jaime' and n.post_id = p_post
  ) then return; end if;

  insert into public.yoroi_notifications (destinataire, acteur, type, post_id, extrait)
  values (p_dest, p_acteur, p_type, p_post, v_extrait);
  -- ménage : 60 jours, 200 lignes au plus par personne
  delete from public.yoroi_notifications n where n.destinataire = p_dest and n.cree_le < now() - interval '60 days';
  delete from public.yoroi_notifications n where n.id in (
    select n2.id from public.yoroi_notifications n2 where n2.destinataire = p_dest order by n2.cree_le desc offset 200
  );

  select p.notifs_coupees into v_coupees from public.yoroi_profils p where p.id = p_dest;
  if p_type = any (coalesce(v_coupees, '{}')) then return; end if;

  select p.pseudo into v_pseudo from public.yoroi_profils p where p.id = p_acteur;
  v_pseudo := coalesce(v_pseudo, 'YOROI');

  select jsonb_agg(jsonb_build_object(
           'to', a.jeton,
           'title', 'YOROI',
           'body', case when a.langue = 'fr' then
                      case p_type
                        when 'demande_ami' then v_pseudo || ' veut t''ajouter en ami'
                        when 'ami_accepte' then v_pseudo || ' a accepté ta demande d''ami'
                        when 'jaime' then v_pseudo || ' aime ta publication'
                        when 'commentaire' then v_pseudo || ' a commenté' || coalesce(' : « ' || v_extrait || ' »', '')
                        when 'abonne' then v_pseudo || ' s''est abonné à toi'
                        else v_pseudo || ' demande à te suivre' end
                    else
                      case p_type
                        when 'demande_ami' then v_pseudo || ' wants to be your friend'
                        when 'ami_accepte' then v_pseudo || ' accepted your friend request'
                        when 'jaime' then v_pseudo || ' liked your post'
                        when 'commentaire' then v_pseudo || ' commented' || coalesce(': “' || v_extrait || '”', '')
                        when 'abonne' then v_pseudo || ' started following you'
                        else v_pseudo || ' wants to follow you' end
                    end,
           'sound', 'default',
           'channelId', 'social',
           'data', jsonb_build_object('type', 'yoroi_social', 'quoi', p_type, 'post', p_post, 'acteur', p_acteur)
         ))
    into v_envois
    from public.yoroi_appareils a
   where a.membre = p_dest;

  if v_envois is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_envois,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
  end if;
exception when others then
  return;
end;
$$;
revoke all on function private.yoroi_notifier(uuid, uuid, text, uuid, text) from public, anon, authenticated;

-- ---- déclencheurs
create or replace function private.yoroi_notif_amitie()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'pending' then
      perform private.yoroi_notifier(new.addressee, new.requester, 'demande_ami');
    end if;
    return new;
  elsif tg_op = 'UPDATE' then
    if old.status = 'pending' and new.status = 'accepted' then
      delete from public.yoroi_notifications n where n.type = 'demande_ami' and n.destinataire = new.addressee and n.acteur = new.requester;
      perform private.yoroi_notifier(new.requester, new.addressee, 'ami_accepte');
    end if;
    return new;
  else
    -- demande refusée ou annulée : la notification disparaît
    if old.status = 'pending' then
      delete from public.yoroi_notifications n where n.type = 'demande_ami' and n.destinataire = old.addressee and n.acteur = old.requester;
    end if;
    return old;
  end if;
exception when others then
  return coalesce(new, old);
end;
$$;
drop trigger if exists amities_notifier on public.friendships;
create trigger amities_notifier after insert or update or delete on public.friendships
  for each row execute function private.yoroi_notif_amitie();

create or replace function private.yoroi_notif_jaime()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform private.yoroi_notifier((select p.author from public.posts p where p.id = new.post_id), new.user_id, 'jaime', new.post_id);
  return new;
exception when others then return new;
end;
$$;
drop trigger if exists jaime_notifier on public.post_likes;
create trigger jaime_notifier after insert on public.post_likes
  for each row execute function private.yoroi_notif_jaime();

create or replace function private.yoroi_notif_commentaire()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform private.yoroi_notifier((select p.author from public.posts p where p.id = new.post_id), new.author, 'commentaire', new.post_id, new.body);
  return new;
exception when others then return new;
end;
$$;
drop trigger if exists commentaire_notifier on public.post_comments;
create trigger commentaire_notifier after insert on public.post_comments
  for each row execute function private.yoroi_notif_commentaire();

create or replace function private.yoroi_notif_abonnement()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.yoroi_notifier(new.followee, new.follower, case when new.status = 'pending' then 'demande_abonnement' else 'abonne' end);
  elsif old.status = 'pending' and new.status = 'accepted' then
    delete from public.yoroi_notifications n where n.type = 'demande_abonnement' and n.destinataire = new.followee and n.acteur = new.follower;
  end if;
  return new;
exception when others then return new;
end;
$$;
drop trigger if exists abonnement_notifier on public.follows;
create trigger abonnement_notifier after insert or update on public.follows
  for each row execute function private.yoroi_notif_abonnement();

revoke all on function private.yoroi_notif_amitie() from public, anon, authenticated;
revoke all on function private.yoroi_notif_jaime() from public, anon, authenticated;
revoke all on function private.yoroi_notif_commentaire() from public, anon, authenticated;
revoke all on function private.yoroi_notif_abonnement() from public, anon, authenticated;

-- ---- lecture
create or replace function public.yoroi_mes_notifications(p_limite integer default 60)
returns table (id bigint, type text, acteur uuid, pseudo text, avatar_key text, post_id uuid, extrait text, lu boolean, cree_le timestamptz, demande_en_attente boolean)
language sql stable security definer set search_path = ''
as $$
  select n.id, n.type, n.acteur, p.pseudo, p.avatar_key, n.post_id, n.extrait, n.lu, n.cree_le,
         case when n.type = 'demande_ami' then exists (
           select 1 from public.friendships f where f.requester = n.acteur and f.addressee = n.destinataire and f.status = 'pending')
         else false end
    from public.yoroi_notifications n
    left join public.yoroi_profils p on p.id = n.acteur
   where n.destinataire = (select auth.uid())
     and (n.acteur is null or not private.is_blocked(n.destinataire, n.acteur))
   order by n.cree_le desc
   limit least(greatest(coalesce(p_limite, 60), 1), 200);
$$;

create or replace function public.yoroi_notifications_non_lues()
returns integer language sql stable security definer set search_path = ''
as $$
  select count(*)::int from public.yoroi_notifications n where n.destinataire = (select auth.uid()) and not n.lu;
$$;

create or replace function public.yoroi_marquer_notifications_lues()
returns void language sql security definer set search_path = ''
as $$
  update public.yoroi_notifications n set lu = true where n.destinataire = (select auth.uid()) and not n.lu;
$$;

-- ===================================================================== amis à valider
-- la demande, commune au code, au lien, au QR, à la recherche et aux suggestions
-- réponse : 'envoyee' (en attente de l'autre), 'acceptee' (il t'avait déjà demandé : vous êtes amis), 'deja_amis'
create or replace function private.yoroi_demander_ami(v_uid uuid, v_autre uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare v_n int;
begin
  if v_autre is null or v_autre = v_uid then raise exception 'code_personnel'; end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = v_autre and not coalesce(p.hidden_by_admin, false))
     or private.is_blocked(v_uid, v_autre) then
    raise exception 'utilisateur_inconnu';
  end if;
  if private.is_friend(v_uid, v_autre) then return 'deja_amis'; end if;
  -- il m'avait déjà demandé : on devient amis
  if exists (select 1 from public.friendships f where f.requester = v_autre and f.addressee = v_uid and f.status = 'pending') then
    update public.friendships f set status = 'accepted' where f.requester = v_autre and f.addressee = v_uid;
    return 'acceptee';
  end if;
  if exists (select 1 from public.friendships f where f.requester = v_uid and f.addressee = v_autre) then return 'envoyee'; end if;
  -- 200 amis au plus de chaque côté, 50 demandes envoyées en attente au plus
  select count(*) into v_n from public.friendships f where f.requester = v_uid or f.addressee = v_uid;
  if v_n >= 200 then raise exception 'trop_d_amis'; end if;
  select count(*) into v_n from public.friendships f where f.requester = v_autre or f.addressee = v_autre;
  if v_n >= 200 then raise exception 'trop_d_amis'; end if;
  select count(*) into v_n from public.friendships f where f.requester = v_uid and f.status = 'pending';
  if v_n >= 50 then raise exception 'trop_de_demandes'; end if;
  insert into public.friendships (requester, addressee, status) values (v_uid, v_autre, 'pending');
  return 'envoyee';
end;
$$;
revoke all on function private.yoroi_demander_ami(uuid, uuid) from public, anon, authenticated;

-- use_friend_code : même réponse qu'avant, plus « statut ». L'amitié attend l'accord de l'autre.
create or replace function public.use_friend_code(p_code text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_owner uuid;
  v_n int;
  v_statut text;
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;

  select count(*) into v_n from private.code_attempts a where a.user_id = v_uid and a.tried_at > now() - interval '1 hour';
  if v_n >= 20 then return jsonb_build_object('ok', false, 'erreur', 'trop_d_essais'); end if;
  insert into private.code_attempts (user_id) values (v_uid);
  delete from private.code_attempts a where a.user_id = v_uid and a.tried_at < now() - interval '1 day';

  select f.owner into v_owner from public.friend_codes f where f.code = v_code and f.expires_at > now();
  if v_owner is null or private.is_blocked(v_uid, v_owner) then return jsonb_build_object('ok', false, 'erreur', 'code_inconnu'); end if;
  if v_owner = v_uid then return jsonb_build_object('ok', false, 'erreur', 'code_personnel'); end if;

  begin
    v_statut := private.yoroi_demander_ami(v_uid, v_owner);
  exception when others then
    return jsonb_build_object('ok', false, 'erreur', case when sqlerrm in ('trop_d_amis', 'trop_de_demandes') then sqlerrm else 'code_inconnu' end);
  end;

  return (
    select jsonb_build_object('ok', true, 'id', p.id, 'pseudo', p.pseudo, 'avatar_key', p.avatar_key, 'statut', v_statut)
    from public.yoroi_profils p where p.id = v_owner
  );
end;
$$;

create or replace function public.yoroi_demander_ami(p_autre uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from public.yoroi_profils p where p.id = v_uid) then raise exception 'profil_absent'; end if;
  return private.yoroi_demander_ami(v_uid, p_autre);
end;
$$;

-- accepter ou refuser une demande reçue
create or replace function public.yoroi_repondre_ami(p_autre uuid, p_accepter boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'non_connecte'; end if;
  if coalesce(p_accepter, false) then
    update public.friendships f set status = 'accepted'
     where f.requester = p_autre and f.addressee = v_uid and f.status = 'pending';
  else
    delete from public.friendships f where f.requester = p_autre and f.addressee = v_uid and f.status = 'pending';
  end if;
end;
$$;

-- demandes reçues et envoyées, en attente
create or replace function public.yoroi_mes_demandes_amis()
returns table (user_id uuid, pseudo text, avatar_key text, sens text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.pseudo, p.avatar_key, 'recue'::text, f.created_at
    from public.friendships f join public.yoroi_profils p on p.id = f.requester
   where f.addressee = (select auth.uid()) and f.status = 'pending' and not private.is_blocked((select auth.uid()), p.id)
  union all
  select p.id, p.pseudo, p.avatar_key, 'envoyee'::text, f.created_at
    from public.friendships f join public.yoroi_profils p on p.id = f.addressee
   where f.requester = (select auth.uid()) and f.status = 'pending' and not private.is_blocked((select auth.uid()), p.id)
  order by 5 desc;
$$;

-- recherche par pseudo (début du pseudo, 2 lettres au moins), avec l'état de la relation
create or replace function public.yoroi_chercher_profils(p_texte text)
returns table (user_id uuid, pseudo text, avatar_key text, statut text)
language sql stable security definer set search_path = ''
as $$
  with t as (select lower(regexp_replace(btrim(coalesce(p_texte, '')), '^@', '')) as q)
  select p.id, p.pseudo, p.avatar_key,
         (select case when f.status = 'accepted' then 'ami'
                      when f.requester = (select auth.uid()) then 'envoyee' else 'recue' end
            from public.friendships f
           where (f.requester = (select auth.uid()) and f.addressee = p.id) or (f.requester = p.id and f.addressee = (select auth.uid()))
           limit 1)
    from public.yoroi_profils p, t
   where length(t.q) >= 2 and t.q ~ '^[a-z0-9_.]+$'
     and lower(p.pseudo) like t.q || '%'
     and p.id <> (select auth.uid())
     and not coalesce(p.hidden_by_admin, false)
     and not private.is_blocked((select auth.uid()), p.id)
   order by (lower(p.pseudo) = t.q) desc, length(p.pseudo), lower(p.pseudo)
   limit 15;
$$;

-- suggestions : tes contacts INRO qui ont YOROI, puis les amis de tes amis
create or replace function public.yoroi_suggestions_amis()
returns table (user_id uuid, pseudo text, avatar_key text, raison text, communs integer)
language sql stable security definer set search_path = ''
as $$
  with moi as (select (select auth.uid()) as id),
  amis as (
    select case when f.requester = moi.id then f.addressee else f.requester end as id
      from public.friendships f, moi
     where f.status = 'accepted' and (f.requester = moi.id or f.addressee = moi.id)
  ),
  deja as (
    select case when f.requester = moi.id then f.addressee else f.requester end as id
      from public.friendships f, moi where f.requester = moi.id or f.addressee = moi.id
  ),
  inro as (
    select c.contact as id, 'inro'::text as raison, 0 as communs
      from public.contacts c, moi where c.proprietaire = moi.id
  ),
  communs as (
    select case when f.requester = a.id then f.addressee else f.requester end as id, 'commun'::text as raison, count(*)::int as communs
      from public.friendships f join amis a on f.status = 'accepted' and (f.requester = a.id or f.addressee = a.id)
     group by 1
  ),
  tous as (
    select distinct on (x.id) x.id, x.raison, x.communs
      from (select * from inro union all select * from communs) x
     order by x.id, (x.raison = 'inro') desc, x.communs desc
  )
  select p.id, p.pseudo, p.avatar_key, t.raison, t.communs
    from tous t join public.yoroi_profils p on p.id = t.id, moi
   where t.id <> moi.id
     and t.id not in (select id from deja)
     and not coalesce(p.hidden_by_admin, false)
     and not private.is_blocked(moi.id, p.id)
   order by (t.raison = 'inro') desc, t.communs desc, lower(p.pseudo)
   limit 12;
$$;

revoke all on function public.yoroi_enregistrer_appareil(text, text, text) from public, anon;
revoke all on function public.yoroi_oublier_appareil(text) from public, anon;
revoke all on function public.yoroi_regler_notification(text, boolean) from public, anon;
revoke all on function public.yoroi_mes_reglages_notifications() from public, anon;
revoke all on function public.yoroi_mes_notifications(integer) from public, anon;
revoke all on function public.yoroi_notifications_non_lues() from public, anon;
revoke all on function public.yoroi_marquer_notifications_lues() from public, anon;
revoke all on function public.use_friend_code(text) from public, anon;
revoke all on function public.yoroi_demander_ami(uuid) from public, anon;
revoke all on function public.yoroi_repondre_ami(uuid, boolean) from public, anon;
revoke all on function public.yoroi_mes_demandes_amis() from public, anon;
revoke all on function public.yoroi_chercher_profils(text) from public, anon;
revoke all on function public.yoroi_suggestions_amis() from public, anon;
grant execute on function public.yoroi_enregistrer_appareil(text, text, text) to authenticated;
grant execute on function public.yoroi_oublier_appareil(text) to authenticated;
grant execute on function public.yoroi_regler_notification(text, boolean) to authenticated;
grant execute on function public.yoroi_mes_reglages_notifications() to authenticated;
grant execute on function public.yoroi_mes_notifications(integer) to authenticated;
grant execute on function public.yoroi_notifications_non_lues() to authenticated;
grant execute on function public.yoroi_marquer_notifications_lues() to authenticated;
grant execute on function public.use_friend_code(text) to authenticated;
grant execute on function public.yoroi_demander_ami(uuid) to authenticated;
grant execute on function public.yoroi_repondre_ami(uuid, boolean) to authenticated;
grant execute on function public.yoroi_mes_demandes_amis() to authenticated;
grant execute on function public.yoroi_chercher_profils(text) to authenticated;
grant execute on function public.yoroi_suggestions_amis() to authenticated;
