-- =====================================================================
-- YOROI : test des fichiers de la sauvegarde en ligne (photos, videos) avec deux comptes fictifs
--
-- A coller dans le SQL Editor APRES 20261205140000_sauvegarde_photos.sql.
-- Transaction annulee a la fin : rien n'est garde. Les "fichiers" sont de simples lignes de storage.objects.
-- 9 lignes "OK", puis "TOUT EST BON".
-- =====================================================================

begin;

insert into auth.users (id, email)
values
  ('a2000000-0000-4000-8000-00000000000a', 'photos.a@test.invalid'),
  ('b2000000-0000-4000-8000-00000000000b', 'photos.b@test.invalid');

do $test$
declare
  v_a constant uuid := 'a2000000-0000-4000-8000-00000000000a';
  v_b constant uuid := 'b2000000-0000-4000-8000-00000000000b';
  v_nom constant text := '0123456789abcdef0123456789abcdef.yrph';
  v_n int;
  v_o bigint;
  i int;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  insert into storage.objects (bucket_id, name, owner_id, metadata)
  values ('sauvegardes_photos', v_a::text || '/photos/' || v_nom, v_a::text, '{"size": 2000000}'::jsonb);
  raise notice 'OK 1 : A envoie une photo dans son dossier photos';

  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes_photos', v_b::text || '/photos/' || v_nom, v_a::text, '{"size": 10}'::jsonb);
    raise exception 'ECHEC : A a pu ecrire chez B';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 2 : A ne peut pas ecrire chez B';

  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes_photos', v_a::text || '/photos/IMG_0001.JPG', v_a::text, '{"size": 10}'::jsonb);
    raise exception 'ECHEC : un nom en clair a ete accepte';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes_photos', v_a::text || '/' || v_nom, v_a::text, '{"size": 10}'::jsonb);
    raise exception 'ECHEC : une photo hors du dossier photos a ete acceptee';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 3 : nom chiffre obligatoire, dossier photos obligatoire';

  -- la place du compte
  select fichiers, octets_fichiers into v_n, v_o from public.my_backup_usage();
  if v_n <> 1 or v_o <> 2000000 then raise exception 'ECHEC : place utilisee fausse % %', v_n, v_o; end if;
  raise notice 'OK 4 : my_backup_usage donne la place utilisee';

  -- plafond de 250 Mo : 25 fichiers de 10 Mo, puis plus rien
  for i in 1..25 loop
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes_photos', v_a::text || '/photos/' || lpad(to_hex(i), 32, '0') || '.yrph', v_a::text, '{"size": 10485760}'::jsonb);
  end loop;
  begin
    insert into storage.objects (bucket_id, name, owner_id, metadata)
    values ('sauvegardes_photos', v_a::text || '/photos/ffffffffffffffffffffffffffffffff.yrph', v_a::text, '{"size": 10}'::jsonb);
    raise exception 'ECHEC : le plafond de 250 Mo n''a pas arrete l''envoi';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 5 : plafond de 250 Mo par compte';

  -- ---------- B ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select count(*) into v_n from storage.objects where bucket_id = 'sauvegardes_photos';
  if v_n <> 0 then raise exception 'ECHEC : B voit les photos de A'; end if;
  select fichiers into v_n from public.my_backup_usage();
  if v_n <> 0 then raise exception 'ECHEC : la place de B compte les photos de A'; end if;
  raise notice 'OK 6 : B ne voit rien de A';

  begin
    perform * from public.backup_usage_report();
    raise exception 'ECHEC : un compte peut lire le rapport de place';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 7 : le rapport de place est reserve a la cle service_role';

  -- ---------- visiteur ----------
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  begin
    perform * from public.my_backup_usage();
    raise exception 'ECHEC : un visiteur lit la place';
  exception when insufficient_privilege then null;
  end;
  raise notice 'OK 8 : un visiteur ne peut rien faire';

  -- ---------- suppression du compte de A ----------
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.delete_my_account();
  perform set_config('role', 'postgres', true);
  select count(*) into v_n from private.sauvegardes_a_purger
  where bucket_id = 'sauvegardes_photos' and object_path like v_a::text || '/photos/%';
  if v_n <> 26 then raise exception 'ECHEC : % photos en file de purge au lieu de 26', v_n; end if;
  raise notice 'OK 9 : compte supprime, ses photos attendent la fonction Edge';

  raise notice 'TOUT EST BON';
end;
$test$;

rollback;
