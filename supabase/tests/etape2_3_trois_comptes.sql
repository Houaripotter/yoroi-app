-- =====================================================================
-- YOROI : test des signalements, du classement public et du fil social (3 comptes fictifs)
-- Tout est annule a la fin (rollback). Le resultat final dit "TOUT OK" ou l'echec.
-- =====================================================================
begin;

insert into auth.users (id, email)
values
  ('a0000000-0000-4000-8000-00000000000a', 'compte.a@test.invalid'),
  ('b0000000-0000-4000-8000-00000000000b', 'compte.b@test.invalid'),
  ('c0000000-0000-4000-8000-00000000000c', 'compte.c@test.invalid');

create temp table resultat (ligne text) on commit drop;
grant all on resultat to authenticated;

do $test$
declare
  v_a constant uuid := 'a0000000-0000-4000-8000-00000000000a';
  v_b constant uuid := 'b0000000-0000-4000-8000-00000000000b';
  v_c constant uuid := 'c0000000-0000-4000-8000-00000000000c';
  v_post uuid := gen_random_uuid();
  v_n int;
  v_s text;
  v_lundi date := date_trunc('week', (now() at time zone 'utc'))::date;
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.save_profile('Test_A', 'kabuto', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  perform public.save_profile('Test_B', 'koi', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_c, 'role', 'authenticated')::text, true);
  perform public.save_profile('Test_C', 'oni', true);

  -- A publie (compte prive par defaut)
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.create_post(v_post, 'texte', 'Premiere seance', null, null);
  select count(*) into v_n from public.feed(null, 20, null);
  if v_n <> 1 then raise exception 'ECHEC 1 : A ne voit pas sa publication (%).', v_n; end if;

  -- B ne voit rien tant qu'il n'est pas accepte
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.posts;
  if v_n <> 0 then raise exception 'ECHEC 2 : B voit un compte prive'; end if;
  v_s := public.follow_user(v_a);
  if v_s <> 'pending' then raise exception 'ECHEC 3 : suivi d''un compte prive pas en attente (%)', v_s; end if;

  -- A accepte
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.respond_follow(v_b, true);

  -- B voit, aime, commente
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.feed(null, 20, null);
  if v_n <> 1 then raise exception 'ECHEC 4 : B ne voit pas apres acceptation (%)', v_n; end if;
  if not public.toggle_like(v_post) then raise exception 'ECHEC 5 : j''aime'; end if;
  perform public.add_comment(v_post, 'Bravo');
  select count(*) into v_n from public.post_comments_list(v_post);
  if v_n <> 1 then raise exception 'ECHEC 6 : commentaire'; end if;

  -- C ne voit toujours rien
  perform set_config('request.jwt.claims', json_build_object('sub', v_c, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.feed(null, 20, v_a);
  if v_n <> 0 then raise exception 'ECHEC 7 : C voit un compte prive'; end if;
  begin
    perform public.add_comment(v_post, 'intrus');
    raise exception 'ECHEC 8 : C commente un compte prive';
  exception when others then
    if sqlerrm <> 'utilisateur_inconnu' then raise; end if;
  end;

  -- C signale A
  perform public.report_content('profile', v_a::text, 'triche', 'test');
  perform public.report_content('post', v_post::text, 'spam', null);

  -- A bloque B : B ne voit plus rien et n'est plus abonne
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.block_user(v_b);
  perform set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.feed(null, 20, null);
  if v_n <> 0 then raise exception 'ECHEC 9 : B voit encore apres blocage'; end if;

  -- A passe public : C voit
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.set_private_account(false);
  perform set_config('request.jwt.claims', json_build_object('sub', v_c, 'role', 'authenticated')::text, true);
  select count(*) into v_n from public.feed(null, 20, v_a);
  if v_n <> 1 then raise exception 'ECHEC 10 : compte public invisible'; end if;

  -- Classement public : A s'inscrit, envoie sa semaine, categorie 70_80
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform public.set_public_ranking(true);
  perform public.set_weight_class('70_80');
  begin
    perform public.set_weight_class('80_90');
    raise exception 'ECHEC 11 : categorie non verrouillee';
  exception when others then
    if sqlerrm <> 'categorie_verrouillee' then raise; end if;
  end;
  perform public.submit_week(v_lundi, '[
    {"sport":"tous","sessions":3,"minutes":150,"sessions_from_device":1,"rounds":0,"wins":0,"losses":0,"draws":0,"streak_days":3},
    {"sport":"jjb","sessions":2,"minutes":120,"sessions_from_device":0,"rounds":0,"wins":0,"losses":0,"draws":0,"streak_days":2},
    {"sport":"musculation","sessions":1,"minutes":30,"sessions_from_device":1,"rounds":0,"wins":0,"losses":0,"draws":0,"streak_days":1}
  ]'::jsonb);

  perform set_config('role', 'postgres', true);
  perform private.refresh_public_rankings();
  perform set_config('role', 'authenticated', true);

  perform set_config('request.jwt.claims', json_build_object('sub', v_c, 'role', 'authenticated')::text, true);
  if v_lundi >= date_trunc('month', (now() at time zone 'Europe/Paris'))::date then
    select count(*) into v_n from public.public_ranking_page('jjb', 'toutes', 100);
    if v_n <> 1 then raise exception 'ECHEC 12 : classement public jjb (%)', v_n; end if;
    select count(*) into v_n from public.public_ranking_page('jjb', '70_80', 100);
    if v_n <> 1 then raise exception 'ECHEC 13 : classement par categorie (%)', v_n; end if;
  end if;

  insert into resultat values ('TOUT OK');
end;
$test$;

select ligne from resultat;
rollback;
