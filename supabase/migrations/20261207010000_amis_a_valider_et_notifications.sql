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
