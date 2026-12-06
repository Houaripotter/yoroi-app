# Supabase de YOROI : comment appliquer les classements entre amis (étape 1)

Tout se fait dans le tableau de bord de Supabase, avec la souris. Aucun terminal.

---

## Avant de commencer

1. Crée le projet Supabase dans la région **Paris (eu-west-3)**.

2. Signe l'accord de traitement des données (DPA) de Supabase.

3. Ne touche pas aux deux vieux fichiers datés de 2025 dans `migrations`. Ce sont des restes du prototype Bolt. Ils ne servent pas.

---

## Appliquer les 3 fichiers, dans l'ordre

Les fichiers à coller sont dans `supabase/migrations` :

1. `20261205120000_classements_etape1_tables.sql`
2. `20261205120100_classements_etape1_rls.sql`
3. `20261205120200_classements_etape1_fonctions.sql`

Pour chacun, dans l'ordre :

1. Ouvre ton projet sur supabase.com.

2. Dans le menu de gauche, clique sur **SQL Editor**.

3. Clique sur **New query**.

4. Ouvre le fichier sur ton Mac, sélectionne tout (Cmd A), copie (Cmd C).

5. Colle dans l'éditeur (Cmd V).

6. Clique sur **Run** en bas à droite.

7. Attends le message **Success. No rows returned**.

8. Passe au fichier suivant.

Si un message rouge apparaît : arrête tout et envoie moi une capture. Ne colle pas le fichier suivant.

Tu peux recoller un fichier une deuxième fois sans risque : il ne casse rien.

---

## Tester avec deux comptes fictifs

1. Toujours dans **SQL Editor**, clique sur **New query**.

2. Colle le fichier `supabase/tests/etape1_deux_comptes.sql`.

3. Clique sur **Run**.

4. Regarde l'onglet des messages en bas. Tu dois voir 15 lignes « OK », puis **TOUT EST BON**.

Le test crée deux comptes, les fait devenir amis, envoie des semaines, bloque, supprime. Puis il annule tout : rien n'est gardé dans la base.

Si une ligne commence par « ECHEC », envoie moi une capture.

---

## Vérifier la sécurité

1. Dans le menu de gauche, ouvre **Advisors**, puis **Security Advisor**.

2. Il ne doit y avoir aucune alerte rouge sur les tables `profiles`, `friend_codes`, `friendships`, `blocks`, `weekly_stats`.

3. Va dans **Project Settings**, puis **Data API**. Dans **Exposed schemas**, il doit y avoir `public`, mais **pas** `private`.

---

## Récupérer les 2 valeurs pour l'app

1. Va dans **Project Settings**, puis **API Keys** (ou **API**).

2. Copie l'**URL du projet** (elle commence par `https://` et finit par `.supabase.co`).

3. Copie la clé **anon** ou **publishable**. Jamais la clé `service_role` ni une clé qui commence par `sb_secret_`.

4. Colle les dans le fichier `.env` à la racine du projet (voir le rapport de l'étape 1).

---

## Ce qui est dans la base après l'étape 1

| Table | Ce qu'elle garde |
|---|---|
| profiles | le pseudo, l'avatar choisi, « kilos partagés : oui ou non », « 15 ans ou plus : oui » |
| friend_codes | ton code ami, valable 7 jours |
| friendships | qui est ami avec qui |
| blocks | qui a bloqué qui |
| weekly_stats | par semaine et par sport : séances, minutes, rounds, victoires, jours entraînés, variation de poids en %, kilos seulement si partagés |

Chaque ligne est protégée : on ne voit que ses propres données et celles de ses amis non bloqués.

L'app n'écrit jamais directement dans les tables. Elle passe par des fonctions qui vérifient tout : `save_profile`, `submit_week`, `create_friend_code`, `use_friend_code`, `remove_friend`, `block_user`, `unblock_user`, `my_blocked_users`, `set_share_weight`, `delete_my_account`.

---

# Sauvegarde en ligne chiffrée (5 décembre 2026)

Facultative, éteinte par défaut. Elle s'ajoute aux sauvegardes locales, elle ne les remplace pas.

L'app chiffre la sauvegarde sur le téléphone avant l'envoi. Le serveur ne reçoit qu'un fichier illisible.

---

## Appliquer le fichier

À faire **après** les trois fichiers de l'étape 1.

1. **SQL Editor**, puis **New query**.

2. Colle `supabase/migrations/20261205130000_sauvegarde_en_ligne.sql`.

3. **Run**. Attends **Success. No rows returned**.

Tu peux le recoller une deuxième fois sans risque.

---

## Tester avec deux comptes fictifs

1. **SQL Editor**, puis **New query**.

2. Colle `supabase/tests/sauvegarde_deux_comptes.sql`.

3. **Run**.

4. Tu dois voir 12 lignes « OK », puis **TOUT EST BON**.

Rien n'est gardé : le test annule tout à la fin.

Si une ligne commence par « ECHEC », envoie moi une capture.

---

## Vérifier l'espace de stockage

1. Menu de gauche, **Storage**.

2. Tu dois voir l'espace **sauvegardes**, marqué **Private**.

3. Ne le passe jamais en Public.

4. Dans ses réglages : taille maximale 50 MB, type `application/octet-stream`.

Attention : sur le plan gratuit, la limite d'envoi globale du projet est aussi de 50 MB par fichier. Ne la baisse pas.

---

## Ce qui est sur le serveur

| Où | Ce qu'il y a |
|---|---|
| Espace `sauvegardes`, dossier de chaque compte | 3 fichiers chiffrés au plus (6 pendant un envoi). Illisibles sans le code de récupération. |
| Table `backups` | Pour chaque fichier : la date, la taille, la version de l'app, la version du format. Rien sur le contenu. |

Chacun ne voit, n'envoie et n'efface que dans son dossier. Un fichier envoyé ne peut pas être remplacé.

---

## Suppression du compte

Les fichiers du stockage ne suivent pas la cascade de `auth.users`.

1. L'app les efface elle même, juste avant `delete_my_account`. C'est le cas normal.

2. Filet de sécurité : si un compte disparaît avec des fichiers (supprimé depuis le tableau de bord, réseau coupé...), ses fichiers sont notés dans une file.

3. La fonction Edge `purger-sauvegardes` vide cette file. Elle n'est pas obligatoire pour la bêta.

Pour la mettre en place plus tard :

1. Installe la Supabase CLI sur ton Mac, puis `supabase functions deploy purger-sauvegardes`.

2. Menu **Integrations**, puis **Cron**. Crée une tâche une fois par jour qui appelle cette fonction, avec la clé `service_role` dans l'en tête Authorization.

La clé `service_role` reste dans Supabase. Jamais dans l'app, jamais dans `.env`.

Ne supprime jamais un fichier de sauvegarde avec du SQL (`delete from storage.objects`) : la ligne part, mais le fichier reste sur le disque. Passe toujours par l'écran Storage ou l'API.

---

## Modération du fil (6 décembre 2026)

Déjà en place sur le serveur : la fonction Edge `moderer` et le SQL `20261206180000_moderation_fil.sql`.

1. Avant chaque publication ou commentaire, l'app demande l'avis de `moderer`. Elle vérifie le texte et la photo avec la modération gratuite d'OpenAI. Un contenu choquant est refusé, la photo est effacée.

2. Trois personnes différentes signalent le même contenu : il est masqué pour tout le monde (`hidden_by_admin = true`). Si c'est sain, remets la case à `false` dans le Table Editor.

3. Avant sa première publication, chacun accepte les règles de la communauté (date dans `profiles.rules_accepted_at`).

Pour que le filtre marche vraiment, il faut le secret `OPENAI_API_KEY` dans **Edge Functions**, puis **Secrets**. Sans lui, tout passe (le fil marche, mais sans filtre).

Pour lire les signalements : Table Editor, table `reports`, colonne `status` (nouveau, vu, traite).
