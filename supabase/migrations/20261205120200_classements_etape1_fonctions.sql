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
    insert into public.profiles (id, pseudo, avatar_key, age_15_plus)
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
    from public.profiles p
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
    update public.profiles p set share_weight_pct = true where p.id = v_uid;
  else
    update public.profiles p set share_weight_pct = false, share_weight = false where p.id = v_uid;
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
  if coalesce(p_on, false) and not exists (select 1 from public.profiles p where p.id = v_uid and p.share_weight_pct) then
    raise exception 'consentement_poids';
  end if;
  update public.profiles p set share_weight = coalesce(p_on, false) where p.id = v_uid;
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

  select p.share_weight, p.share_weight_pct into v_share, v_pct from public.profiles p where p.id = v_uid;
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
  if not exists (select 1 from public.profiles p where p.id = v_uid) then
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
  if not exists (select 1 from public.profiles p where p.id = v_uid) then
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
    from public.profiles p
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
  if not exists (select 1 from public.profiles p where p.id = p_other) then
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
  join public.profiles p on p.id = k.blocked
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
  delete from auth.users u where u.id = v_uid;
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
