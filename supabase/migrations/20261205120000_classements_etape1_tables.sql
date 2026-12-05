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
create table if not exists public.profiles (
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
create unique index if not exists profiles_pseudo_unique on public.profiles (lower(pseudo));

-- ---------------------------------------------------------------------
-- friend_codes : un code a partager, valable 7 jours, un seul actif par personne
-- Alphabet sans 0, O, 1, I pour eviter les confusions a la lecture.
-- ---------------------------------------------------------------------
create table if not exists public.friend_codes (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  owner uuid not null unique references public.profiles (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- friendships : une amitie entre deux personnes.
-- Avec un code ami, l'amitie est acceptee tout de suite : donner son code vaut accord.
-- 'pending' est garde pour plus tard (demande sans code).
-- ---------------------------------------------------------------------
create table if not exists public.friendships (
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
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
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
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
  user_id uuid not null references public.profiles (id) on delete cascade,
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
revoke all on public.profiles, public.friend_codes, public.friendships, public.blocks, public.weekly_stats from anon;
revoke insert, update, delete, truncate, references, trigger on public.profiles, public.friend_codes, public.friendships, public.blocks, public.weekly_stats from authenticated;
grant select on public.profiles, public.friend_codes, public.friendships, public.blocks, public.weekly_stats to authenticated;

revoke all on schema private from public, anon;
revoke all on all tables in schema private from public, anon, authenticated;
