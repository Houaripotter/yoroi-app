# Sortie 3.0.6 (iPhone build 46, Android versionCode 71)

La 3.0.5 iPhone (build 45) est chez Apple : on n'y touche pas dans App Store Connect.
Android part d'abord. L'iPhone 3.0.6 part dès qu'Apple a validé la 3.0.5.
Apple refuse les numéros à 4 parties (3.0.5.1), d'où 3.0.6.

Nouveau dans cette version : les mises à jour en direct (expo-updates). Une correction de code JavaScript pourra arriver sur les téléphones sans repasser par les stores, voir plus bas.

## À faire, dans l'ordre

1. Sur le Mac, dans le dossier de l'app : `npm install`
2. Puis : `cd ios && pod install && cd ..` (surtout pas `expo prebuild`)
3. Android : lancer le build habituel (versionName 3.0.6, versionCode 71), envoyer l'AAB sur Google Play, coller les « Notes de version ».
4. iPhone, quand Apple a validé la 3.0.5 : Xcode, Product > Clean Build Folder (Shift+Cmd+K), Product > Archive, Distribute App > App Store Connect (version 3.0.6, build 46). Coller le texte « Nouveautés ».
5. Pousser le code : `git push origin mesure-firebase-sentry`

## Google Play, « Notes de version » (français)

```
Un coach plus bavard, appuyé sur tes vrais chiffres.
Séance plus lisible : Série 2 sur 4, exercice fini en vert, case dorée quand tu bats ton record.
Le cran de la machine est revenu.
Ton ordre d'exercices gardé.
Partage en un seul écran, nouvelles cartes en 3D, ton nom ou ton @pseudo sur les cartes.
Apps et appareils connectés sur une seule page.
Photos en plein écran, sauvegardes datées, bouton Se déconnecter.
Corrections de bugs et améliorations des performances !
```

## Google Play, « Release notes » (anglais)

```
A chattier coach, based on your real numbers.
Clearer workouts: Set 2 of 4, finished exercises in green, a gold box when you beat your record.
The machine setting is back.
Your exercise order is kept for next sessions.
Share from one screen, new 3D cards, your name or @username on cards.
Connected apps and devices on one page.
Full screen photos, dated backups, an easy Log out button.
Bug fixes and performance improvements!
```

## App Store, « Nouveautés de cette version » (français)

```
Un coach plus bavard, appuyé sur tes vrais chiffres.
Séance plus lisible : Série 2 sur 4, exercice fini en vert, case dorée quand tu bats ton record.
Le cran de la machine est revenu.
Ton ordre d'exercices gardé pour les prochaines séances.
Apple Watch repensée : séance plus lisible au poignet et tes records de l'année.
Marche, course ou vélo lancés dans YOROI reçoivent les données de ta montre.
Partage en un seul écran, nouvelles cartes en 3D, ton nom ou ton @pseudo sur les cartes.
Toucher une notification de commentaire ouvre directement le commentaire.
Apps et appareils connectés sur une seule page.
Photos en plein écran, sauvegardes datées, bouton Se déconnecter.
Corrections de bugs et améliorations des performances !
```

## App Store, « What's New » (anglais)

```
A chattier coach, based on your real numbers.
Clearer workouts: Set 2 of 4, finished exercises in green, a gold box when you beat your record.
The machine setting is back.
Your exercise order is kept for next sessions.
Apple Watch redesigned: clearer workouts on your wrist and your records of the year.
Walks, runs or rides started in YOROI get your watch data.
Share from one screen, new 3D cards, your name or @username on cards.
Tapping a comment notification opens the comment.
Connected apps and devices on one page.
Full screen photos, dated backups, an easy Log out button.
Bug fixes and performance improvements!
```

## Avant d'envoyer, sur le téléphone

Réglages, tout en bas : « Version 3.0.6 », puis « Build 71 · Sans mise à jour en direct » (Android) ou « Build 46 · … » (iPhone).

La fenêtre « Quoi de neuf dans YOROI 3.0.6 » s'ouvre au lancement : 14 rubriques sur iPhone, 12 sur Android (sans la montre).

Rien sur les groupes.

Le test des langues sera rouge tant que les nouvelles phrases ne sont pas traduites : à régler dans la conversation des langues.

iPhone : montre et widgets en 3.0.6 build 46, comme l'app (sinon Apple refuse).

## Mises à jour en direct (après la sortie)

Pour envoyer une correction JavaScript à tous les téléphones en 3.0.6, sans passer par les stores :

```
eas update --channel production --message "Correction ..."
```

Seulement Android (tant que l'iPhone 3.0.6 n'est pas sorti, ça ne change rien, mais c'est plus clair) :

```
eas update --channel production --platform android --message "Correction ..."
```

Le téléphone télécharge la mise à jour en arrière plan et l'applique au lancement suivant. L'app ne redémarre jamais toute seule, donc jamais pendant une séance ou un minuteur de repos.

Règle d'or : une mise à jour en direct ne peut changer que le JavaScript et les images. Dès qu'on ajoute un module natif, une permission ou qu'on touche aux dossiers ios et android, il faut un nouveau build ET une nouvelle runtimeVersion (dans app.json, ios/Yoroi/Supporting/Expo.plist et android/app/src/main/res/values/strings.xml, les trois identiques).

## Liste de contrôle

1. ☐ npm install
2. ☐ pod install
3. ☐ Build Android 3.0.6 (71) envoyé sur Google Play avec les notes
4. ☐ Réglages montre Version 3.0.6 et Build 71
5. ☐ Quoi de neuf 3.0.6 vu une fois, puis plus jamais
6. ☐ Phrases nouvelles traduites (test des langues vert)
7. ☐ Après validation de la 3.0.5 par Apple : archive iPhone 3.0.6 (46), montre et widgets au même numéro
8. ☐ Premier essai de `eas update` sur un téléphone de test : fermer et rouvrir l'app deux fois, Réglages montre « Mise à jour xxxxxxxx »
