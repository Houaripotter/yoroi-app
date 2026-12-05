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
alter table public.profiles enable row level security;
alter table public.friend_codes enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.weekly_stats enable row level security;
alter table private.code_attempts enable row level security;

-- profiles : son profil, et celui de ses amis non bloques
drop policy if exists "profil visible par soi et ses amis" on public.profiles;
create policy "profil visible par soi et ses amis"
on public.profiles for select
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
