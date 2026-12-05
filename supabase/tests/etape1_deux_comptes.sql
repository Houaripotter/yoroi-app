-- =====================================================================
-- YOROI : test de l'etape 1 avec deux comptes fictifs (A et B)
--
-- A coller dans le SQL Editor APRES les trois migrations.
-- Tout se passe dans une transaction annulee a la fin (rollback) : rien n'est garde.
-- Chaque verification reussie affiche une ligne "OK ..." dans l'onglet des messages.
-- Une erreur "ECHEC ..." arrete le test et dit ce qui ne va pas.
-- =====================================================================

begin;

-- deux comptes de test (supprimes par le rollback final)
insert into auth.users (id, email)
values
  ('a0000000-0000-4000-8000-00000000000a', 'compte.a@test.invalid'),
  ('b0000000-0000-4000-8000-00000000000b', 'compte.b@test.invalid');

do $test$
declare
  v_a constant uuid := 'a0000000-0000-4000-8000-00000000000a';
  v_b constant uuid := 'b0000000-0000-4000-8000-00000000000b';
  v_lundi date := date_trunc('week', (now() at time zone 'utc'))::date;
  v_code text;
  v_res jsonb;
  v_n int;
  v_kg numeric;
  v_res_pct numeric;
  v_err text;
  v_lignes jsonb := '[
    {"sport":"tous","sessions":3,"minutes":150,"sessions_from_device":1,"rounds":10,"wins":4,"losses":3,"draws":1,"streak_days":3,"weight_change_pct":-1.2,"weight_change_kg":-1.0,"weight_from_scale":true},
    {"sport":"jjb","sessions":2,"minutes":120,"sessions_from_device":0,"rounds":10,"wins":4,"losses":3,"draws":1,"streak_days":2},
    {"sport":"musculation","sessions":1,"minutes":30,"sessions_from_device":1,"rounds":0,"wins":0,"losses":0,"draws":0,"streak_days":1}
  ]';
begin
  -- ---------- en tant que A ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  perform public.save_profile('Compte_A', 'kabuto', true);

  -- ---------- en tant que B ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  perform public.save_profile('Compte_B', 'koi', true);

  select count(*) into v_n from public.profiles where id = v_a;
  if v_n <> 0 then raise exception 'ECHEC : B voit le profil de A sans etre ami'; end if;
  raise notice 'OK 1 : sans amitie, B ne voit pas A';

  -- age minimum
  begin
    perform public.save_profile('Compte_B', 'koi', false);
    raise exception 'ECHEC : profil accepte sans 15 ans';
  exception when others then
    if sqlerrm <> 'age_minimum' then raise; end if;
  end;
  raise notice 'OK 2 : moins de 15 ans refuse';

  -- ---------- A cree un code, B l'utilise ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  v_code := public.create_friend_code() ->> 'code';
  if v_code !~ '^[A-HJ-NP-Z2-9]{8}$' then raise exception 'ECHEC : code mal forme %', v_code; end if;

  v_res := public.use_friend_code(v_code);
  if v_res ->> 'erreur' <> 'code_personnel' then raise exception 'ECHEC : A a pu utiliser son propre code'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  v_res := public.use_friend_code('ZZZZ2222');
  if (v_res ->> 'ok')::boolean then raise exception 'ECHEC : un code inconnu a marche'; end if;
  v_res := public.use_friend_code(lower(v_code));
  if not (v_res ->> 'ok')::boolean then raise exception 'ECHEC : le code ami ne marche pas %', v_res; end if;

  select count(*) into v_n from public.profiles where id = v_a;
  if v_n <> 1 then raise exception 'ECHEC : B ne voit pas A apres le code'; end if;
  raise notice 'OK 3 : code ami, B voit maintenant A';

  -- ---------- A envoie sa semaine sans consentement au poids ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  begin
    perform public.set_share_weight(true);
    raise exception 'ECHEC : kilos partages sans consentement au poids';
  exception when others then
    if sqlerrm <> 'consentement_poids' then raise; end if;
  end;
  perform public.submit_week(v_lundi, v_lignes);

  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select count(*), max(weight_change_pct) into v_n, v_kg from public.weekly_stats where user_id = v_a and week_start = v_lundi;
  if v_n <> 3 then raise exception 'ECHEC : B voit % lignes de A au lieu de 3', v_n; end if;
  if v_kg is not null then raise exception 'ECHEC : poids garde sans consentement'; end if;
  raise notice 'OK 4 : B voit la semaine de A, sans aucun chiffre de poids (pas de consentement)';

  -- ---------- consentement au poids : le % part, pas les kilos ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.set_weight_consent(true);
  perform set_config('role', 'postgres', true);
  update public.weekly_stats set submitted_at = now() - interval '2 hours' where user_id = v_a;
  perform set_config('role', 'authenticated', true);
  perform public.submit_week(v_lundi, v_lignes);
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select weight_change_pct, weight_change_kg into v_res_pct, v_kg from public.weekly_stats where user_id = v_a and week_start = v_lundi and sport = 'tous';
  if v_res_pct is distinct from -1.2 then raise exception 'ECHEC : %% de poids absent avec consentement (%)', v_res_pct; end if;
  if v_kg is not null then raise exception 'ECHEC : kilos visibles alors que share_weight est faux'; end if;
  raise notice 'OK 4 bis : avec consentement, le %% part, sans les kilos';

  -- ---------- une fois par heure ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  begin
    perform public.submit_week(v_lundi, v_lignes);
    raise exception 'ECHEC : deux envois dans la meme heure';
  exception when others then
    if sqlerrm <> 'trop_frequent' then raise; end if;
  end;
  raise notice 'OK 5 : deuxieme envoi dans l''heure refuse';

  -- ---------- kilos partages ----------
  perform public.set_share_weight(true);
  perform set_config('role', 'postgres', true);
  update public.weekly_stats set submitted_at = now() - interval '2 hours' where user_id = v_a;
  perform set_config('role', 'authenticated', true);
  perform public.submit_week(v_lundi, v_lignes);

  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select weight_change_kg into v_kg from public.weekly_stats where user_id = v_a and week_start = v_lundi and sport = 'tous';
  if v_kg is distinct from -1.0 then raise exception 'ECHEC : kilos partages non visibles (%)', v_kg; end if;
  raise notice 'OK 6 : kilos visibles quand A les partage';

  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.set_share_weight(false);
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select weight_change_kg into v_kg from public.weekly_stats where user_id = v_a and week_start = v_lundi and sport = 'tous';
  if v_kg is not null then raise exception 'ECHEC : kilos restes apres avoir coupe le partage'; end if;
  raise notice 'OK 7 : couper le partage efface les kilos';

  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.set_share_weight(true);
  perform public.set_weight_consent(false);
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.weekly_stats where user_id = v_a and (weight_change_pct is not null or weight_change_kg is not null);
  if v_n <> 0 then raise exception 'ECHEC : poids reste apres retrait du consentement'; end if;
  raise notice 'OK 7 bis : retirer le consentement efface tout chiffre de poids';

  -- ---------- controles des valeurs ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  begin
    perform public.submit_week(v_lundi - 14, v_lignes);
    raise exception 'ECHEC : semaine fermee reecrite';
  exception when others then
    if sqlerrm <> 'semaine_fermee' then raise; end if;
  end;
  raise notice 'OK 8 : semaine fermee refusee';

  begin
    perform public.submit_week(v_lundi + 7, '[{"sport":"tous","sessions":50,"minutes":0}]'::jsonb);
    raise exception 'ECHEC : valeurs hors limites acceptees';
  exception when others then
    if sqlerrm not in ('donnees_invalides', 'semaine_future') then raise; end if;
  end;
  -- on efface la semaine de A (en administrateur) pour passer la limite d'une fois par heure
  perform set_config('role', 'postgres', true);
  delete from public.weekly_stats where user_id = v_a;
  perform set_config('role', 'authenticated', true);
  begin
    perform public.submit_week(v_lundi, '[{"sport":"tous","sessions":50,"minutes":0}]'::jsonb);
    raise exception 'ECHEC : 50 seances acceptees';
  exception when others then
    if sqlerrm <> 'donnees_invalides' then raise; end if;
  end;
  begin
    perform public.submit_week(v_lundi, '[{"sport":"tous","sessions":2,"minutes":60},{"sport":"jjb","sessions":1,"minutes":60}]'::jsonb);
    raise exception 'ECHEC : total incoherent accepte';
  exception when others then
    if sqlerrm <> 'donnees_invalides' then raise; end if;
  end;
  raise notice 'OK 9 : valeurs hors limites et totaux incoherents refuses';

  -- ---------- pas d'ecriture directe ----------
  begin
    insert into public.weekly_stats (user_id, week_start, sport, sessions) values (v_a, v_lundi, 'tous', 21);
    raise exception 'ECHEC : ecriture directe acceptee';
  exception when insufficient_privilege then
    null;
  end;
  raise notice 'OK 10 : ecriture directe interdite';

  -- ---------- B bloque A ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  perform public.block_user(v_a);
  select count(*) into v_n from public.profiles where id = v_a;
  if v_n <> 0 then raise exception 'ECHEC : B voit encore A apres blocage'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.profiles where id = v_b;
  if v_n <> 0 then raise exception 'ECHEC : A voit encore B apres blocage'; end if;
  v_code := public.create_friend_code() ->> 'code';
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  v_res := public.use_friend_code(v_code);
  if v_res ->> 'erreur' <> 'code_inconnu' then raise exception 'ECHEC : code d''un bloque accepte'; end if;
  raise notice 'OK 11 : blocage dans les deux sens';

  -- ---------- visiteur non connecte ----------
  perform set_config('role', 'anon', true);
  begin
    select count(*) into v_n from public.profiles;
    raise exception 'ECHEC : un visiteur lit les profils';
  exception when insufficient_privilege then
    null;
  end;
  raise notice 'OK 12 : un visiteur non connecte ne voit rien';

  -- ---------- suppression du compte ----------
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.delete_my_account();
  perform set_config('role', 'postgres', true);
  select count(*) into v_n from public.profiles where id = v_a;
  if v_n <> 0 then raise exception 'ECHEC : profil de A encore la'; end if;
  select count(*) into v_n from public.weekly_stats where user_id = v_a;
  if v_n <> 0 then raise exception 'ECHEC : stats de A encore la'; end if;
  select count(*) into v_n from public.blocks where blocked = v_a;
  if v_n <> 0 then raise exception 'ECHEC : blocage vers A encore la'; end if;
  raise notice 'OK 13 : supprimer son compte efface tout';

  raise notice 'TOUT EST BON';
end;
$test$;

rollback;
