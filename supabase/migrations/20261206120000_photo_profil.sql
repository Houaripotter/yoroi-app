-- 6 décembre 2026 (Houari : « dans Amis, je veux mettre une photo de profil que mes amis voient »)
-- La photo vit dans un espace privé avatar_photos, chemin {toi}/avatar.jpg. Seuls ceux qui ont le droit de te voir
-- (private.can_see, la même règle que les photos du fil : amis, abonnés acceptés) peuvent la lire. Les classements
-- publics et les inconnus voient ton avatar sticker à la place.
-- Le profil garde la photo dans avatar_key sous la forme p_<ton id sans tirets>_<version> : aucune autre fonction ne
-- change. save_profile refuse une clé photo qui ne serait pas la tienne.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatar_photos', 'avatar_photos', false, 1048576, array['image/jpeg'])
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
