-- Compte commun INRO + YOROI (6 decembre 2026, soir) : le meme pseudo et la meme photo dans les deux apps.
-- Serveur commun (inro-messenger-eu). Ajout seulement : rien d'INRO n'est retire.
--
-- 1. Pseudo : changer ton pseudo dans YOROI le change dans INRO. Le changer dans INRO le change dans YOROI
--    quand il respecte les regles de YOROI (3 a 20 lettres, chiffres, point ou tiret bas) et qu'il est libre.
-- 2. Photo : la cle d'avatar YOROI « i_<ton id sans tirets> » veut dire « ma photo d'INRO ». public.photo_inro la
--    donne seulement a qui a le droit de te voir dans YOROI (meme regle que ta photo YOROI : private.can_see).
-- 3. public.mon_profil_inro : ton pseudo et ta photo d'INRO, pour preremplir ton profil YOROI.

create or replace function public.photo_inro(p_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when p.image_perso ~ '^https://' then p.image_perso end
  from public.profiles p
  where p.id = p_id
    and private.can_see((select auth.uid()), p_id);
$$;
revoke all on function public.photo_inro(uuid) from public, anon;
grant execute on function public.photo_inro(uuid) to authenticated;

create or replace function public.mon_profil_inro()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'pseudo', p.pseudo,
    'photo', case when p.image_perso ~ '^https://' then p.image_perso end
  )
  from public.profiles p
  where p.id = (select auth.uid());
$$;
revoke all on function public.mon_profil_inro() from public, anon;
grant execute on function public.mon_profil_inro() to authenticated;

-- YOROI vers INRO : toujours valable (le pseudo YOROI respecte deja les regles d'INRO, 2 a 40 caracteres)
create or replace function private.pseudo_yoroi_vers_inro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  if new.pseudo is distinct from old.pseudo then
    update public.profiles set pseudo = new.pseudo where id = new.id and pseudo is distinct from new.pseudo;
  end if;
  return new;
end;
$$;

drop trigger if exists yoroi_pseudo_vers_inro on public.yoroi_profils;
create trigger yoroi_pseudo_vers_inro
after update of pseudo on public.yoroi_profils
for each row execute function private.pseudo_yoroi_vers_inro();

-- INRO vers YOROI : seulement si le pseudo respecte les regles de YOROI et n'est pris par personne d'autre
create or replace function private.pseudo_inro_vers_yoroi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text := btrim(coalesce(new.pseudo, ''));
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  if new.pseudo is distinct from old.pseudo
     and v ~ '^[A-Za-z0-9_.]{3,20}$'
     and not exists (select 1 from public.yoroi_profils y where lower(y.pseudo) = lower(v) and y.id <> new.id) then
    update public.yoroi_profils set pseudo = v where id = new.id and pseudo is distinct from v;
  end if;
  return new;
end;
$$;

drop trigger if exists inro_pseudo_vers_yoroi on public.profiles;
create trigger inro_pseudo_vers_yoroi
after update of pseudo on public.profiles
for each row execute function private.pseudo_inro_vers_yoroi();
