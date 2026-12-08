# Sortie 3.0.5 (iPhone build 45, Android versionCode 70)

La 3.0.4 (iPhone 44, Android 69) est déjà sortie. Rien n'est soumis ni compilé : ce fichier prépare la sortie de ce soir.

## À faire ce soir, dans l'ordre

1. Vérifier le téléphone (voir « Avant d'envoyer » plus bas).
2. Pousser le code : `git push origin mesure-firebase-sentry`
3. iPhone : dans Xcode, Product > Clean Build Folder (Shift+Cmd+K), puis Product > Archive, puis Distribute App > App Store Connect. Coller le texte « Nouveautés » ci-dessous.
4. Android : lancer le build que tu utilises d'habitude (versionCode 70, versionName 3.0.5), puis envoyer l'AAB sur Google Play. Coller les « Notes de version ».
5. Après la sortie : prévenir Claude pour lancer les migrations des failles du Chat et des groupes, dans l'ordre.

## App Store, « Nouveautés de cette version » (français)

```
Les stories arrivent : touche le + sur ta photo dans Amis, partage un texte ou une photo pendant 24 h et vois qui l'a vue.
Le fil change : Découvrir, Abonnements ou Amis. Double toucher pour aimer, appui long pour Respect, Record ou Courage.
Séance : le coach annonce une de plus, te félicite ou s'adapte. Les boutons plus et moins du poids montent de 1 en 1, avec les petits pas de 0,1. Entre deux exercices, +30 s pour changer les poids.
Un vrai minuteur dans la Dynamic Island, rouge à la fin du repos.
Signaler, masquer et bloquer sont faciles à trouver.
La mesure d'usage ne part que si tu l'acceptes.
```

## App Store, « What's New » (anglais)

```
Stories are here: tap the + on your photo in Friends, share text or a photo for 24 h and see who viewed it.
The feed changes: Discover, Following or Friends. Double tap to like, long press for Respect, Record or Courage.
Workout: the coach calls one more rep, cheers you on or adapts. The weight buttons go up by 1, with small 0.1 steps. Between exercises, +30 s to change plates.
A real timer in the Dynamic Island, red when rest ends.
Report, hide and block are easy to find.
Usage stats are only sent if you agree.
```

## Google Play, « Notes de version » (français, 422 caractères sur 500)

```
Les stories arrivent : touche le + sur ta photo dans Amis, partage un texte ou une photo pendant 24 h.
Un fil à ta façon : Découvrir, Abonnements ou Amis, avec les réactions Respect, Record et Courage.
Séance : le coach annonce une de plus et te félicite. Poids de 1 en 1, petits pas de 0,1, +30 s pour changer les poids.
Signaler, masquer et bloquer sont faciles à trouver.
La mesure d'usage ne part que si tu l'acceptes.
```

## Google Play, « Release notes » (anglais, 370 caractères sur 500)

```
Stories are here: tap the + on your photo in Friends, share text or a photo for 24 h.
A feed your way: Discover, Following or Friends, with Respect, Record and Courage reactions.
Workout: the coach calls one more rep and cheers you on. Weight by 1, small 0.1 steps, +30 s to change plates.
Report, hide and block are easy to find.
Usage stats are only sent if you agree.
```

## Avant d'envoyer, sur le téléphone

- Réglages affiche bien la version 3.0.5.
- La fenêtre « Quoi de neuf dans YOROI 3.0.5 » s'ouvre au lancement et montre 8 rubriques (7 sur Android, sans la Dynamic Island).
- Les badges « Nouveau » sont là : le + de ta photo dans Amis, la bulle du Chat, l'onglet Découvrir, « Temps pour changer les poids » dans Réglages, Séances, et « Statistiques d'usage » dans Réglages, Confidentialité. Chacun disparaît quand tu touches l'endroit.
- Aucun badge sur les écrans des groupes.
- La Dynamic Island compile et montre le minuteur, rouge à la fin du repos.
- Une story texte et une story photo se publient, « Vue par » s'affiche.
- Le test des langues sera rouge tant que les nouvelles phrases ne sont pas traduites : à régler dans la conversation des langues.

## Après la sortie

Prévenir Claude : lancer les migrations des failles du Chat, puis celles des groupes, dans l'ordre. Les groupes ne sont pas annoncés dans cette version.
