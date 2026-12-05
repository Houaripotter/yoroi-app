-- =====================================================================
-- YOROI : test de la sauvegarde en ligne chiffree avec deux comptes fictifs (A et B)
--
-- A coller dans le SQL Editor APRES le fichier 20261205130000_sauvegarde_en_ligne.sql.
-- Tout se passe dans une transaction annulee a la fin (rollback) : rien n'est garde.
-- Les "fichiers" sont de simples lignes de storage.objects : rien n'est ecrit sur le disque.
-- Chaque verification reussie affiche une ligne "OK ..." dans l'onglet des messages.
-- Une erreur "ECHEC ..." arrete le test et dit ce qui ne va pas.
-- =====================================================================

begin;

insert into auth.users (id, email)
values
  ('a1000000-0000-4000-8000-00000000000a', 'sauvegarde.a@test.invalid'),
  ('b1000000-0000-4000-8000-00000000000b', 'sauvegarde.b@test.invalid');

do $test$
declare
  v_a constant uuid := 'a1000000-0000-4000-8000-00000000000a';
  v_b constant uuid := 'b1000000-0000-4000-8000-00000000000b';
  v_noms text[] := array[
    '20261201T080000000Z.yrsv', '20261202T080000000Z.yrsv', '20261203T080000000Z.yrsv',
    '20261204T080000000Z.yrsv', '20261205T080000000Z.yrsv', '20261206T080000000Z.yrsv'
  ];
  v_anciens text[];
  v_n int;
  i int;
begin
  -- ---------- en tant que A ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  insert into storage.objects (bucket_id, name, owner_id, metadata)
  values ('sauvegardes', v_a::text || '/' || v_noms[1], v_a::text, '{"size": 1200}'::jsonb);
  raise notice 'OK 1 : A envoie dans son dossier';

  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes', v_b::text || '/' || v_noms[1], v_a::text, '{"size": 1200}'::jsonb);
    raise exception 'ECHEC : A a pu ecrire dans le dossier de B';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 2 : A ne peut pas ecrire chez B';

  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes', v_a::text || '/sauvegarde.json', v_a::text, '{"size": 1200}'::jsonb);
    raise exception 'ECHEC : un nom de fichier libre a ete accepte';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes', v_a::text || '/sous/' || v_noms[2], v_a::text, '{"size": 1200}'::jsonb);
    raise exception 'ECHEC : un sous dossier a ete accepte';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 3 : nom horodate obligatoire, pas de sous dossier';

  v_anciens := public.register_backup(v_noms[1], 1, '3.0.0 (24)', 1::smallint);
  if cardinality(v_anciens) <> 0 then raise exception 'ECHEC : premiere sauvegarde, rien ne devait etre a effacer'; end if;
  select size_bytes into v_n from public.backups where user_id = v_a and object_name = v_noms[1];
  if v_n <> 1200 then raise exception 'ECHEC : la taille doit venir du stockage (1200), pas de l''app (%)', v_n; end if;
  raise notice 'OK 4 : fiche notee, taille lue dans le stockage';

  begin
    perform public.register_backup(v_noms[2], 1200, '3.0.0', 1::smallint);
    raise exception 'ECHEC : fiche acceptee sans fichier';
  exception when others then
    if sqlerrm <> 'fichier_absent' then raise; end if;
  end;
  raise notice 'OK 5 : pas de fiche sans fichier';

  -- quatre sauvegardes de plus : seules les 3 dernieres fiches restent
  for i in 2..5 loop
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes', v_a::text || '/' || v_noms[i], v_a::text, '{"size": 1300}'::jsonb);
    -- created_at differents pour un ordre net
    perform set_config('role', 'postgres', true);
    update public.backups set created_at = created_at - interval '1 hour' where user_id = v_a;
    perform set_config('role', 'authenticated', true);
    v_anciens := public.register_backup(v_noms[i], 1300, '3.0.0', 1::smallint);
  end loop;
  select count(*) into v_n from public.backups where user_id = v_a;
  if v_n <> 3 then raise exception 'ECHEC : % fiches au lieu de 3', v_n; end if;
  if v_anciens <> array[v_noms[2]] then raise exception 'ECHEC : mauvais fichier a effacer %', v_anciens; end if;
  raise notice 'OK 6 : 3 sauvegardes gardees, la plus ancienne est rendue pour effacement';

  -- 6 fichiers au plus dans le dossier
  insert into storage.objects (bucket_id, name, owner_id, metadata)
  values ('sauvegardes', v_a::text || '/' || v_noms[6], v_a::text, '{"size": 1300}'::jsonb);
  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes', v_a::text || '/20261207T080000000Z.yrsv', v_a::text, '{"size": 1300}'::jsonb);
    raise exception 'ECHEC : un 7e fichier a ete accepte';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 7 : 6 fichiers au plus par dossier';

  -- pas d'ecriture directe dans les fiches
  begin
    insert into public.backups (user_id, object_name, size_bytes, app_version, format_version)
    values (v_a, '20261208T080000000Z.yrsv', 10, '3.0.0', 1);
    raise exception 'ECHEC : ecriture directe acceptee';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 8 : ecriture directe interdite';

  -- ---------- en tant que B ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.backups;
  if v_n <> 0 then raise exception 'ECHEC : B voit les fiches de A'; end if;
  select count(*) into v_n from storage.objects where bucket_id = 'sauvegardes';
  if v_n <> 0 then raise exception 'ECHEC : B voit les fichiers de A'; end if;
  raise notice 'OK 9 : B ne voit ni les fiches ni les fichiers de A';

  -- ---------- visiteur non connecte ----------
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  begin
    perform public.register_backup(v_noms[1], 1, '3.0.0', 1::smallint);
    raise exception 'ECHEC : un visiteur peut appeler register_backup';
  exception when insufficient_privilege then null;
  end;
  begin
    select count(*) into v_n from public.backups;
    raise exception 'ECHEC : un visiteur lit les fiches';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 10 : un visiteur ne peut rien faire';

  -- ---------- A efface tout ----------
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.delete_my_backups();
  select count(*) into v_n from public.backups where user_id = v_a;
  if v_n <> 0 then raise exception 'ECHEC : fiches restantes apres delete_my_backups'; end if;
  raise notice 'OK 11 : delete_my_backups retire toutes les fiches';

  -- ---------- suppression du compte avec des fichiers restants ----------
  perform public.delete_my_account();
  perform set_config('role', 'postgres', true);
  select count(*) into v_n from private.sauvegardes_a_purger where object_path like v_a::text || '/%';
  if v_n <> 6 then raise exception 'ECHEC : % fichiers en file de purge au lieu de 6', v_n; end if;
  raise notice 'OK 12 : compte supprime, ses fichiers restants attendent la fonction Edge';

  raise notice 'TOUT EST BON';
end;
$test$;

rollback;
