/**
 * Fiches technique de la bibliothèque (30 novembre 2026, Houari : « il faut guider les utilisateurs, comment se poster »).
 * Les exercices hors programmes, même format que fiches.ts : 3 consignes, 2 erreurs, et un point de sécurité quand il y a
 * un risque précis. Repères de technique courants (NSCA, ACSM), pas un avis médical. Données pures.
 */
import type { FicheExo } from './fiches';
import { aTraduire } from '@/lib/i18n/marqueur';

export const FICHES_BIBLIO: Record<string, FicheExo> = {
  'Développé Décliné (Barre)': {
    consignes: ['Allongé sur le banc décliné, pieds bloqués sous les rouleaux.', 'Mains un peu plus larges que les épaules, poignets droits.', 'Descends la barre sur le bas de la poitrine, puis pousse en expirant.'],
    erreurs: ['Faire rebondir la barre sur la poitrine.', 'Décoller les fesses du banc.'],
    securite: 'Travaille avec un pareur : tête en bas, la barre est difficile à reposer seul.',
  },
  'Développé Décliné (Haltères)': {
    consignes: ['Allongé sur le banc décliné, pieds bloqués, omoplates serrées.', 'Coudes à environ 45 degrés du buste, avant bras verticaux.', 'Descends sous contrôle sur les côtés de la poitrine, puis pousse.'],
    erreurs: ['Écarter les coudes à hauteur des épaules.', 'Laisser tomber les haltères en bas.'],
    securite: 'Pour te relever, ramène les haltères sur la poitrine avant de t’asseoir.',
  },
  'Écartés à la Poulie Basse': {
    consignes: ['Debout entre les poulies basses, une poignée dans chaque main, buste légèrement penché.', 'Coudes un peu pliés et fixes pendant tout le mouvement.', 'Monte les mains en arc de cercle devant la poitrine, puis redescends lentement.'],
    erreurs: ['Plier et tendre les coudes, ce qui transforme l’écarté en développé.', 'Hausser les épaules en montant.'],
  },
  'Landmine Press': {
    consignes: ['Debout, l’extrémité de la barre à hauteur d’épaule, pieds largeur de hanches.', 'Abdos gainés, le buste reste fixe.', 'Pousse la barre vers l’avant et le haut, bras presque tendu, puis redescends sous contrôle.'],
    erreurs: ['Cambrer le bas du dos pour pousser.', 'Laisser l’épaule monter vers l’oreille.'],
  },
  'Bench Press Pause': {
    consignes: ['Même placement qu’au développé couché : pieds à plat, omoplates serrées.', 'Descends la barre sur la poitrine et marque un vrai arrêt d’une seconde.', 'Pousse fort après la pause, sans prendre d’élan.'],
    erreurs: ['Faire une pause trop courte ou rebondir.', 'Relâcher le gainage pendant la pause.'],
    securite: 'Pareur ou barres de sécurité obligatoires : la pause rend la remontée plus dure.',
  },
  'Spoto Press': {
    consignes: ['Placement du développé couché, omoplates serrées.', 'Descends la barre et arrête la à un ou deux doigts de la poitrine, sans la toucher.', 'Tiens une seconde, puis pousse.'],
    erreurs: ['Poser la barre sur la poitrine.', 'Perdre la trajectoire pendant l’arrêt.'],
    securite: 'Pareur ou barres de sécurité réglées juste sous la poitrine.',
  },
  'Larsen Press': {
    consignes: ['Allongé sur le banc, jambes tendues en l’air ou posées sans appui.', 'Omoplates serrées, abdos gainés pour rester stable.', 'Descends la barre sur la poitrine, puis pousse sans aide des jambes.'],
    erreurs: ['Cambrer le dos pour compenser.', 'Prendre une charge trop lourde : l’équilibre est plus dur.'],
    securite: 'Pareur ou barres de sécurité obligatoires.',
  },
  'Guillotine Press': {
    consignes: ['Allongé, prise un peu plus large que d’habitude, coudes ouverts.', 'Descends la barre lentement vers le haut de la poitrine, près du cou.', 'Pousse vers le haut en gardant le contrôle.'],
    erreurs: ['Prendre une charge lourde : les épaules sont très exposées.', 'Laisser la barre tomber vers le cou.'],
    securite: 'Charge légère et pareur toujours, la barre passe près du cou.',
  },
  'Svend Press': {
    consignes: ['Debout, un disque serré entre les paumes, devant la poitrine.', 'Écrase le disque entre les mains pendant tout le mouvement.', 'Pousse le disque droit devant toi, puis ramène le à la poitrine.'],
    erreurs: ['Relâcher la pression des mains.', 'Hausser les épaules.'],
  },
  'Hex Press': {
    consignes: ['Allongé, deux haltères collés l’un contre l’autre au dessus de la poitrine.', 'Serre les haltères l’un contre l’autre pendant toute la série.', 'Descends les haltères sur la poitrine, puis pousse.'],
    erreurs: ['Laisser les haltères s’écarter.', 'Descendre sans contrôle.'],
  },
  'Cable Crossover': {
    consignes: ['Debout au centre, une poignée haute dans chaque main, un pied en avant.', 'Coudes légèrement pliés et fixes, buste un peu penché vers l’avant.', 'Ramène les mains l’une vers l’autre devant le bas de la poitrine, puis remonte lentement.'],
    erreurs: ['Pousser avec les bras comme un développé.', 'Se laisser tirer vers l’arrière en fin de mouvement.'],
  },
  'Incline Cable Fly': {
    consignes: ['Banc incliné à environ 30 degrés entre deux poulies basses.', 'Coudes légèrement pliés, omoplates serrées contre le banc.', 'Monte les mains en arc de cercle au dessus du haut de la poitrine, puis redescends lentement.'],
    erreurs: ['Plier les coudes en cours de route.', 'Descendre trop bas en forçant sur les épaules.'],
  },
  'Deficit Push-ups': {
    consignes: ['Mains sur deux supports, pieds au sol, corps gainé de la tête aux talons.', 'Descends la poitrine plus bas que les mains, sous contrôle.', 'Pousse pour remonter, bras presque tendus.'],
    erreurs: ['Laisser le bassin s’affaisser.', 'Descendre trop bas si l’épaule tire.'],
  },
  'Archer Push-ups': {
    consignes: ['Mains très écartées, corps gainé.', 'Descends vers une main en pliant ce bras, l’autre reste tendu.', 'Pousse pour remonter, puis change de côté.'],
    erreurs: ['Laisser les hanches tourner.', 'Plier le bras qui doit rester tendu.'],
  },
  'Développé Couché (Smith)': {
    consignes: ['Banc sous la barre guidée, la barre arrive au bas de la poitrine.', 'Pieds à plat, omoplates serrées, poignets droits.', 'Descends la barre sur la poitrine, puis pousse en expirant.'],
    erreurs: ['Placer le banc trop haut ou trop bas, la barre tombe sur le cou ou le ventre.', 'Décoller les fesses du banc.'],
    securite: 'Règle les butées de sécurité juste sous la poitrine.',
  },
  'Développé Incliné (Smith)': {
    consignes: ['Banc incliné à environ 30 degrés, la barre arrive au haut de la poitrine.', 'Omoplates serrées, pieds au sol.', 'Descends la barre sur le haut de la poitrine, puis pousse.'],
    erreurs: ['Incliner le banc trop fort, ce sont alors les épaules qui travaillent.', 'Décoller les fesses.'],
    securite: 'Règle les butées de sécurité.',
  },
  'Pompes (Sangles TRX)': {
    consignes: ['Mains dans les poignées, corps penché, gainé de la tête aux talons.', 'Plus tes pieds sont près de l’ancrage, plus c’est dur.', 'Descends la poitrine entre les mains, puis pousse en gardant les poignées stables.'],
    erreurs: ['Laisser les sangles s’écarter.', 'Casser le bassin.'],
  },
  'Développé Poitrine (Élastique)': {
    consignes: ['Élastique accroché derrière toi à hauteur de poitrine, un pied en avant.', 'Coudes à environ 45 degrés du buste.', 'Pousse les mains devant toi jusqu’aux bras tendus, puis reviens lentement.'],
    erreurs: ['Laisser l’élastique ramener les bras d’un coup.', 'Cambrer le dos.'],
  },
  'Tractions Larges': {
    consignes: ['Suspendu, mains bien plus larges que les épaules, paumes vers l’avant.', 'Épaules basses, abdos gainés.', 'Tire la poitrine vers la barre, coudes vers le bas, puis redescends bras tendus.'],
    erreurs: ['Balancer les jambes pour monter.', 'Descendre à moitié.'],
  },
  'Tirage Nuque': {
    consignes: ['Assis à la poulie haute, prise large, buste bien droit.', 'Descends la barre derrière la tête seulement si tes épaules sont souples.', 'Tire les coudes vers le bas, puis remonte lentement.'],
    erreurs: ['Pencher la tête en avant pour faire passer la barre.', 'Forcer si l’épaule pince.'],
    securite: 'En cas de douleur à l’épaule, tire plutôt devant la poitrine.',
  },
  'Rowing Pendlay': {
    consignes: ['Barre au sol, buste penché presque parallèle au sol, dos plat.', 'Prise un peu plus large que les épaules, genoux légèrement pliés.', 'Tire la barre d’un coup vers le bas de la poitrine, puis repose la au sol à chaque répétition.'],
    erreurs: ['Redresser le buste en tirant.', 'Arrondir le dos.'],
  },
  'Deadlift Sumo': {
    consignes: ['Pieds très écartés, pointes vers l’extérieur, barre contre les tibias.', 'Mains entre les jambes, dos plat, poitrine sortie.', 'Pousse le sol avec les jambes et monte les hanches et les épaules ensemble.'],
    erreurs: ['Laisser les genoux rentrer vers l’intérieur.', 'Arrondir le dos au départ.'],
  },
  'Banc à Lombaires': {
    consignes: ['Hanches calées sur le coussin, pieds bloqués.', 'Mains sur la poitrine, dos plat.', 'Descends le buste, puis remonte jusqu’à l’alignement avec les jambes, sans plus.'],
    erreurs: ['Monter plus haut en cambrant fort.', 'Remonter avec un à coup.'],
  },
  'Seal Row': {
    consignes: ['Allongé à plat ventre sur un banc haut, bras pendants.', 'Prends la barre ou les haltères, menton neutre.', 'Tire vers le banc en serrant les omoplates, puis redescends lentement.'],
    erreurs: ['Décoller la poitrine du banc.', 'Tirer avec un élan.'],
  },
  'Meadows Row': {
    consignes: ['Debout à côté d’une barre calée dans un coin, buste penché, dos plat.', 'Prends le bout de la barre d’une main, l’autre main en appui sur la cuisse.', 'Tire le coude vers l’arrière et le haut, puis redescends lentement.'],
    erreurs: ['Tourner le buste pour monter.', 'Arrondir le dos.'],
  },
  'Meadows Row (Landmine)': {
    consignes: ['Debout à côté du landmine, buste penché, dos plat.', 'Prends le bout de la barre d’une main, prise par dessus.', 'Tire le coude vers l’arrière et le haut, puis redescends sous contrôle.'],
    erreurs: ['Tourner le buste pour aider.', 'Arrondir le dos.'],
  },
  'Snatch Grip Deadlift': {
    consignes: ['Prise très large, comme à l’arraché, barre contre les tibias.', 'Hanches un peu plus basses qu’au soulevé de terre classique, dos plat.', 'Pousse le sol avec les jambes, barre collée au corps, jusqu’à être debout.'],
    erreurs: ['Arrondir le haut du dos.', 'Laisser la barre s’éloigner des jambes.'],
  },
  'Jefferson Deadlift': {
    consignes: ['Debout à cheval sur la barre, un pied devant, un pied derrière.', 'Une main devant, une main derrière, dos plat.', 'Pousse le sol avec les deux jambes pour te redresser.'],
    erreurs: ['Tourner le buste pendant la montée.', 'Arrondir le dos.'],
    securite: 'Commence léger : la position est inhabituelle.',
  },
  'Deficit Deadlift': {
    consignes: ['Debout sur une plateforme de quelques centimètres, barre contre les tibias.', 'Hanches plus basses qu’au soulevé de terre classique, dos plat.', 'Pousse le sol, barre collée aux jambes, jusqu’à être debout.'],
    erreurs: ['Arrondir le dos au départ, plus bas que d’habitude.', 'Monter les hanches avant les épaules.'],
  },
  'Block Pull': {
    consignes: ['Barre posée sur des blocs, à hauteur des genoux ou juste dessous.', 'Dos plat, épaules au dessus de la barre.', 'Tire en poussant les hanches vers l’avant jusqu’à être debout.'],
    erreurs: ['Arrondir le dos.', 'Finir en cambrant fort.'],
  },
  'Rack Pull': {
    consignes: ['Barre posée sur les sécurités du rack, à hauteur des genoux.', 'Dos plat, poitrine sortie, épaules au dessus de la barre.', 'Pousse les hanches vers l’avant jusqu’à être debout, puis repose la barre sous contrôle.'],
    erreurs: ['Arrondir le dos.', 'Finir en cambrant fort.'],
  },
  'Kroc Row': {
    consignes: ['Une main et un genou en appui sur le banc, ou un pied devant.', 'Haltère lourd, dos plat.', 'Tire l’haltère vers la hanche avec un peu d’élan, contrôle bien la descente.'],
    erreurs: ['Tourner tout le buste.', 'Arrondir le dos.'],
  },
  'Helms Row': {
    consignes: ['Debout, buste appuyé contre un banc incliné.', 'Un haltère dans chaque main, bras tendus.', 'Tire les coudes vers l’arrière, puis redescends lentement.'],
    erreurs: ['Décoller la poitrine du banc.', 'Hausser les épaules.'],
  },
  'Ring Row': {
    consignes: ['Suspendu sous les anneaux, corps gainé, talons au sol.', 'Plus ton corps est horizontal, plus c’est dur.', 'Tire la poitrine vers les anneaux, puis redescends bras tendus.'],
    erreurs: ['Laisser le bassin tomber.', 'Tirer avec les épaules haussées.'],
  },
  'Single Arm Lat Pulldown': {
    consignes: ['Assis à la poulie haute, une poignée dans une main.', 'Buste droit, épaule basse.', 'Tire le coude vers la hanche, puis remonte bras tendu.'],
    erreurs: ['Tourner le buste pour tirer.', 'Tirer avec le biceps plutôt qu’avec le dos.'],
  },
  'Rowing (Kettlebell)': {
    consignes: ['Une main en appui sur un banc ou la cuisse, buste penché, dos plat.', 'Kettlebell dans l’autre main, bras tendu.', 'Tire le coude vers la hanche, puis redescends lentement.'],
    erreurs: ['Tourner le buste.', 'Arrondir le dos.'],
  },
  'Rowing (Élastique)': {
    consignes: ['Assis jambes tendues, élastique autour des pieds, ou accroché devant toi.', 'Buste droit, épaules basses.', 'Tire les coudes vers l’arrière en serrant les omoplates, puis reviens lentement.'],
    erreurs: ['Basculer le buste vers l’arrière.', 'Hausser les épaules.'],
  },
  'Tirage Vertical (Élastique)': {
    consignes: ['Élastique accroché en hauteur, à genoux ou assis.', 'Buste droit, bras tendus vers le haut.', 'Tire les coudes vers les côtes, puis remonte lentement.'],
    erreurs: ['Pencher le buste en arrière.', 'Laisser l’élastique ramener les bras d’un coup.'],
  },
  'Rowing (Sangles TRX)': {
    consignes: ['Poignées en mains, corps penché en arrière, gainé, talons au sol.', 'Plus tes pieds avancent sous l’ancrage, plus c’est dur.', 'Tire la poitrine vers les mains, coudes près du corps, puis redescends.'],
    erreurs: ['Laisser le bassin tomber.', 'Tirer avec un élan des hanches.'],
  },
  'Rowing (Smith)': {
    consignes: ['Debout sous la barre guidée, buste penché, dos plat.', 'Prise un peu plus large que les épaules.', 'Tire la barre vers le bas de la poitrine, puis redescends lentement.'],
    erreurs: ['Redresser le buste en tirant.', 'Arrondir le dos.'],
  },
  'Élévations Frontales (Barre)': {
    consignes: ['Debout, pieds largeur de hanches, barre en prise par dessus.', 'Bras presque tendus, abdos gainés.', 'Monte la barre devant toi jusqu’à hauteur des épaules, puis redescends lentement.'],
    erreurs: ['Donner de l’élan avec le buste.', 'Monter au dessus de la tête.'],
  },
  'Oiseau Poulie Basse': {
    consignes: ['Buste penché vers l’avant, dos plat, câble croisé devant toi.', 'Coudes légèrement pliés et fixes.', 'Écarte les bras sur les côtés jusqu’à hauteur des épaules, puis reviens lentement.'],
    erreurs: ['Tirer avec le dos en serrant fort les omoplates.', 'Redresser le buste.'],
  },
  'Facepull Poulie': {
    consignes: ['Poulie à hauteur du visage, corde en main, pouces vers l’arrière.', 'Recule d’un pas, abdos gainés.', 'Tire la corde vers ton front en écartant les mains, coudes hauts, puis reviens lentement.'],
    erreurs: ['Tirer vers le cou, coudes bas.', 'Pencher le buste en arrière.'],
  },
  'Lu Raises': {
    consignes: ['Debout, un disque léger ou deux haltères légers, bras tendus devant les cuisses.', 'Pouces vers le haut, abdos gainés.', 'Monte les bras sur les côtés jusqu’au dessus de la tête, puis redescends lentement.'],
    erreurs: ['Prendre trop lourd.', 'Cambrer pour monter les bras.'],
  },
  'Cuban Press': {
    consignes: ['Debout, haltères légers, coudes à hauteur des épaules.', 'Tourne les avant bras vers le haut en gardant les coudes fixes.', 'Pousse ensuite au dessus de la tête, puis refais le chemin inverse.'],
    erreurs: ['Laisser les coudes tomber pendant la rotation.', 'Prendre trop lourd : c’est un exercice de contrôle.'],
  },
  'Bradford Press': {
    consignes: ['Debout, barre devant les épaules, prise largeur d’épaules.', 'Monte la barre juste au dessus de la tête, sans tendre les bras.', 'Fais la passer derrière la tête, puis ramène la devant, en alternant.'],
    erreurs: ['Descendre trop bas derrière la nuque.', 'Pencher la tête en avant.'],
    securite: 'Charge légère : l’épaule travaille en position haute.',
  },
  'Z-Press': {
    consignes: ['Assis au sol, jambes tendues devant toi, dos droit sans appui.', 'Barre ou haltères à hauteur des épaules, abdos gainés.', 'Pousse au dessus de la tête, puis redescends sous contrôle.'],
    erreurs: ['Pencher le buste en arrière.', 'Arrondir le bas du dos.'],
  },
  'Viking Press': {
    consignes: ['Debout face à la machine, poignées à hauteur des épaules.', 'Abdos gainés, pieds largeur de hanches.', 'Pousse vers le haut jusqu’aux bras tendus, puis redescends lentement.'],
    erreurs: ['Cambrer le bas du dos.', 'Laisser les coudes partir vers l’arrière.'],
  },
  'Landmine Press (Épaules)': {
    consignes: ['Debout ou à genoux, l’extrémité de la barre à hauteur d’épaule.', 'Abdos gainés, buste fixe.', 'Pousse la barre vers le haut et l’avant, puis redescends sous contrôle.'],
    erreurs: ['Cambrer pour pousser.', 'Hausser l’épaule.'],
  },
  'Cable Lateral Raise': {
    consignes: ['Debout à côté de la poulie basse, câble passé devant toi.', 'Coude légèrement plié, buste droit.', 'Monte le bras sur le côté jusqu’à hauteur de l’épaule, puis redescends lentement.'],
    erreurs: ['Donner de l’élan avec le buste.', 'Hausser l’épaule.'],
  },
  'Leaning Lateral Raise': {
    consignes: ['Une main tient un poteau, le corps penché sur le côté.', 'Haltère dans l’autre main, coude légèrement plié.', 'Monte le bras sur le côté jusqu’à hauteur de l’épaule, puis redescends lentement.'],
    erreurs: ['Se redresser pendant le mouvement.', 'Hausser l’épaule.'],
  },
  'Prone Y Raise': {
    consignes: ['Allongé à plat ventre sur un banc incliné, poids légers.', 'Pouces vers le haut, bras tendus.', 'Monte les bras en forme de Y, puis redescends lentement.'],
    erreurs: ['Prendre trop lourd.', 'Décoller la poitrine du banc.'],
  },
  'Prone T Raise': {
    consignes: ['Allongé à plat ventre sur un banc incliné, poids légers.', 'Bras tendus sur les côtés, pouces vers le haut.', 'Monte les bras en forme de T en serrant les omoplates, puis redescends.'],
    erreurs: ['Prendre trop lourd.', 'Hausser les épaules.'],
  },
  'Prone W Raise': {
    consignes: ['Allongé à plat ventre sur un banc incliné, coudes pliés.', 'Mains à hauteur des épaules.', 'Monte les coudes en forme de W en serrant les omoplates, puis redescends.'],
    erreurs: ['Laisser les coudes passer devant les mains.', 'Hausser les épaules.'],
  },
  'Behind Neck Press': {
    consignes: ['Assis, barre derrière la nuque, prise un peu plus large que les épaules.', 'Dos droit, tête droite.', 'Pousse au dessus de la tête, puis redescends juste derrière la nuque.'],
    erreurs: ['Pencher la tête en avant.', 'Descendre trop bas.'],
    securite: 'Seulement si tes épaules sont souples et sans douleur, et toujours léger.',
  },
  'Machine Lateral Raise': {
    consignes: ['Assis, coussins contre l’extérieur des bras.', 'Dos calé, épaules basses.', 'Monte les bras jusqu’à hauteur des épaules, puis redescends lentement.'],
    erreurs: ['Hausser les épaules.', 'Laisser retomber d’un coup.'],
  },
  'Scott Press': {
    consignes: ['Assis, haltères à hauteur des épaules, paumes vers toi.', 'Tourne les paumes vers l’avant en écartant les coudes.', 'Pousse au dessus de la tête, puis refais le chemin inverse.'],
    erreurs: ['Cambrer le dos.', 'Aller trop vite.'],
  },
  'Bus Driver': {
    consignes: ['Debout, un disque tenu bras tendus devant toi.', 'Abdos gainés, épaules basses.', 'Tourne le disque à gauche puis à droite, comme un volant.'],
    erreurs: ['Laisser les bras descendre.', 'Tourner tout le buste.'],
  },
  'Développé Épaules (Kettlebell)': {
    consignes: ['Debout, kettlebell en position haute, contre l’avant bras.', 'Abdos et fessiers gainés.', 'Pousse au dessus de la tête, bras tendu, puis redescends sous contrôle.'],
    erreurs: ['Pencher le buste sur le côté.', 'Cambrer le dos.'],
  },
  'Halo (Kettlebell)': {
    consignes: ['Debout, kettlebell tenue à l’envers par les côtés de la poignée.', 'Abdos gainés, buste immobile.', 'Fais tourner la kettlebell autour de la tête, près du visage, dans un sens puis l’autre.'],
    erreurs: ['Bouger le buste avec la kettlebell.', 'Écarter la kettlebell de la tête.'],
  },
  'Sumo High Pull (Kettlebell)': {
    consignes: ['Pieds très écartés, kettlebell au sol entre les pieds.', 'Dos plat, poitrine sortie.', 'Pousse avec les jambes et tire la kettlebell jusqu’au menton, coudes hauts.'],
    erreurs: ['Arrondir le dos.', 'Tirer seulement avec les bras.'],
  },
  'Bottoms Up Press (Kettlebell)': {
    consignes: ['Kettlebell tenue à l’envers, fond vers le haut, à hauteur d’épaule.', 'Serre fort la poignée, poignet droit.', 'Pousse lentement au dessus de la tête en gardant la kettlebell droite.'],
    erreurs: ['Prendre trop lourd.', 'Laisser le poignet se plier.'],
  },
  'Face Pull (Élastique)': {
    consignes: ['Élastique accroché à hauteur du visage.', 'Mains en prise par dessus, coudes hauts.', 'Tire vers ton front en écartant les mains, puis reviens lentement.'],
    erreurs: ['Tirer vers le cou.', 'Pencher le buste en arrière.'],
  },
  'Élévations Latérales (Élastique)': {
    consignes: ['Debout sur l’élastique, une extrémité dans chaque main.', 'Coudes légèrement pliés, buste droit.', 'Monte les bras sur les côtés jusqu’aux épaules, puis redescends lentement.'],
    erreurs: ['Hausser les épaules.', 'Donner de l’élan.'],
  },
  'Développé Épaules (Élastique)': {
    consignes: ['Debout sur l’élastique, mains à hauteur des épaules.', 'Abdos gainés.', 'Pousse au dessus de la tête, puis redescends lentement.'],
    erreurs: ['Cambrer le dos.', 'Laisser l’élastique ramener les bras d’un coup.'],
  },
  'Face Pull (Sangles TRX)': {
    consignes: ['Poignées en mains, corps penché en arrière, gainé.', 'Bras tendus devant toi.', 'Tire les mains vers le front en écartant les coudes, puis reviens.'],
    erreurs: ['Laisser le bassin tomber.', 'Tirer vers le cou.'],
  },
  'Y Raise (Sangles TRX)': {
    consignes: ['Poignées en mains, corps penché en arrière, gainé.', 'Bras tendus devant toi.', 'Monte les bras en forme de Y en te redressant, puis reviens lentement.'],
    erreurs: ['Plier les coudes.', 'Cambrer le dos.'],
  },
  'Développé Épaules (Smith)': {
    consignes: ['Assis sous la barre guidée, la barre devant le visage.', 'Dos calé, abdos gainés.', 'Pousse au dessus de la tête, puis redescends au niveau du menton.'],
    erreurs: ['Cambrer fort le dos.', 'Descendre derrière la nuque.'],
  },
  'Shrugs (Smith)': {
    consignes: ['Debout face à la barre guidée, bras tendus.', 'Épaules relâchées en bas.', 'Monte les épaules vers les oreilles, tiens une seconde, puis redescends.'],
    erreurs: ['Rouler les épaules.', 'Plier les coudes.'],
  },
  'Tirage Menton (Smith)': {
    consignes: ['Debout, barre guidée devant les cuisses, prise largeur d’épaules.', 'Buste droit, abdos gainés.', 'Monte la barre jusqu’au bas de la poitrine, coudes plus hauts que les mains, puis redescends.'],
    erreurs: ['Monter trop haut si l’épaule pince.', 'Prendre trop lourd.'],
  },
  'Band Pull Apart': {
    consignes: ['Debout, un élastique tenu bras tendus devant toi.', 'Épaules basses.', 'Écarte les mains jusqu’à toucher la poitrine avec l’élastique, puis reviens lentement.'],
    erreurs: ['Plier les coudes.', 'Hausser les épaules.'],
  },
  'Scapula Push-up': {
    consignes: ['Position de pompe, bras tendus.', 'Les bras restent tendus pendant tout l’exercice.', 'Rapproche les omoplates en laissant la poitrine descendre un peu, puis écarte les en poussant le sol.'],
    erreurs: ['Plier les coudes.', 'Laisser le bassin s’affaisser.'],
  },
  'Curl Poulie Haute (Spider)': {
    consignes: ['Debout entre deux poulies hautes, bras tendus sur les côtés.', 'Coudes fixes à hauteur des épaules.', 'Ramène les mains vers les oreilles, puis tends les bras lentement.'],
    erreurs: ['Baisser les coudes.', 'Tirer avec le buste.'],
  },
  'Curl 21s': {
    consignes: ['Barre ou haltères, coudes collés au corps.', '7 répétitions de la moitié basse, 7 de la moitié haute, puis 7 complètes.', 'Garde le même rythme contrôlé sur les 21 répétitions.'],
    erreurs: ['Prendre trop lourd.', 'Donner de l’élan avec le dos.'],
  },
  'Drag Curl': {
    consignes: ['Debout, barre en main, prise largeur d’épaules.', 'Coudes qui partent vers l’arrière.', 'Fais glisser la barre le long du corps jusqu’à la poitrine, puis redescends.'],
    erreurs: ['Avancer les coudes.', 'Donner de l’élan.'],
  },
  'Reverse Curl (Avant-bras)': {
    consignes: ['Debout, barre en prise par dessus, coudes contre le corps.', 'Poignets droits.', 'Monte la barre en pliant les coudes, puis redescends lentement.'],
    erreurs: ['Laisser les poignets se plier.', 'Donner de l’élan.'],
  },
  'Curl Zottman': {
    consignes: ['Debout, haltères, paumes vers l’avant.', 'Monte en curl classique.', 'En haut, tourne les paumes vers le bas et redescends lentement.'],
    erreurs: ['Aller vite à la descente.', 'Bouger les coudes.'],
  },
  'Spider Curl': {
    consignes: ['Allongé à plat ventre sur un banc incliné, bras pendants.', 'Coudes fixes.', 'Monte la charge en pliant les coudes, puis redescends lentement.'],
    erreurs: ['Avancer les coudes.', 'Décoller la poitrine du banc.'],
  },
  'Cable Curl': {
    consignes: ['Debout face à la poulie basse, barre en main.', 'Coudes collés au corps.', 'Monte la barre en pliant les coudes, puis redescends lentement.'],
    erreurs: ['Avancer les coudes.', 'Pencher le buste en arrière.'],
  },
  'Bayesian Curl': {
    consignes: ['Dos à la poulie basse, une poignée en main, bras tendu en arrière.', 'Coude fixe, un peu derrière le buste.', 'Plie le coude jusqu’à l’épaule, puis tends lentement le bras.'],
    erreurs: ['Avancer le coude.', 'Tourner le buste.'],
  },
  'Cross Body Curl': {
    consignes: ['Debout, haltères, paumes face à toi.', 'Coude collé au corps.', 'Monte l’haltère en travers vers l’épaule opposée, puis redescends.'],
    erreurs: ['Bouger le coude.', 'Donner de l’élan.'],
  },
  'Waiter Curl': {
    consignes: ['Un haltère tenu à deux mains par le disque du haut, paumes vers le haut.', 'Coudes collés au corps.', 'Monte l’haltère en pliant les coudes, en le gardant à plat, puis redescends.'],
    erreurs: ['Laisser l’haltère basculer.', 'Avancer les coudes.'],
  },
  'Prone Incline Curl': {
    consignes: ['Allongé à plat ventre sur un banc incliné.', 'Bras pendants, coudes fixes.', 'Monte les haltères en pliant les coudes, puis redescends lentement.'],
    erreurs: ['Avancer les coudes.', 'Décoller la poitrine.'],
  },
  'Curl Biceps (Élastique)': {
    consignes: ['Debout sur l’élastique, coudes contre le corps.', 'Poignets droits.', 'Monte les mains vers les épaules, puis redescends lentement.'],
    erreurs: ['Avancer les coudes.', 'Laisser l’élastique ramener les mains d’un coup.'],
  },
  'Curl Biceps (Sangles TRX)': {
    consignes: ['Poignées en mains, corps penché en arrière, gainé, bras tendus.', 'Coudes à hauteur des épaules.', 'Ramène les mains vers le front en pliant les coudes, puis tends lentement.'],
    erreurs: ['Laisser les coudes descendre.', 'Casser le bassin.'],
  },
  'Extension Triceps Poulie (V-Bar)': {
    consignes: ['Debout face à la poulie haute, barre en V en main.', 'Coudes collés au corps.', 'Tends les bras vers le bas, puis remonte jusqu’aux coudes pliés à angle droit.'],
    erreurs: ['Décoller les coudes.', 'Pencher le buste sur la barre.'],
  },
  'Extension Haltère Nuque': {
    consignes: ['Assis ou debout, un haltère tenu à une main au dessus de la tête.', 'Coude pointé vers le haut.', 'Descends l’haltère derrière la tête, puis tends le bras.'],
    erreurs: ['Écarter le coude.', 'Cambrer le dos.'],
  },
  'Kickback Triceps (Poulie)': {
    consignes: ['Buste penché, poignée de la poulie basse en main.', 'Coude collé au corps, à hauteur du buste.', 'Tends le bras vers l’arrière, puis reviens lentement.'],
    erreurs: ['Bouger le coude.', 'Donner de l’élan.'],
  },
  'JM Press': {
    consignes: ['Allongé, barre en prise serrée.', 'Coudes vers l’avant.', 'Descends la barre vers le haut de la poitrine en pliant les coudes, puis pousse.'],
    erreurs: ['Ouvrir les coudes.', 'Prendre trop lourd.'],
    securite: 'Pareur ou barres de sécurité : la barre passe près du visage.',
  },
  'Triceps Machine': {
    consignes: ['Assis, dos calé, coudes sur le coussin.', 'Poignées en main.', 'Tends les bras vers le bas, puis remonte lentement.'],
    erreurs: ['Décoller les coudes.', 'Laisser retomber la charge.'],
  },
  'Diamond Push-ups': {
    consignes: ['Mains rapprochées sous la poitrine, pouces et index qui se touchent.', 'Corps gainé de la tête aux talons.', 'Descends la poitrine sur les mains, coudes près du corps, puis pousse.'],
    erreurs: ['Ouvrir les coudes.', 'Laisser le bassin s’affaisser.'],
  },
  'Overhead Triceps Extension': {
    consignes: ['Haltère tenu à deux mains au dessus de la tête.', 'Coudes pointés vers le haut.', 'Descends l’haltère derrière la tête, puis tends les bras.'],
    erreurs: ['Écarter les coudes.', 'Cambrer le dos.'],
  },
  'Cable Overhead Extension': {
    consignes: ['Dos à la poulie, corde au dessus de la tête, un pied en avant.', 'Coudes près de la tête.', 'Tends les bras vers l’avant et le haut, puis reviens lentement.'],
    erreurs: ['Écarter les coudes.', 'Cambrer le dos.'],
  },
  'Single Arm Pushdown': {
    consignes: ['Face à la poulie haute, une poignée en main.', 'Coude collé au corps.', 'Tends le bras vers le bas, puis remonte lentement.'],
    erreurs: ['Décoller le coude.', 'Pencher le buste.'],
  },
  'Reverse Grip Pushdown': {
    consignes: ['Face à la poulie haute, barre en prise par dessous.', 'Coudes collés au corps.', 'Tends les bras vers le bas, puis remonte lentement.'],
    erreurs: ['Décoller les coudes.', 'Laisser les poignets se plier.'],
  },
  'Tate Press': {
    consignes: ['Allongé, haltères au dessus de la poitrine, paumes vers les pieds.', 'Coudes vers l’extérieur.', 'Descends les haltères vers la poitrine en pliant les coudes, puis tends.'],
    erreurs: ['Prendre trop lourd.', 'Laisser les haltères tomber.'],
  },
  'Rolling Triceps Extension': {
    consignes: ['Allongé, haltères au dessus de la poitrine.', 'Descends les haltères à côté de la tête en laissant les coudes reculer.', 'Ramène les coudes vers l’avant puis tends les bras.'],
    erreurs: ['Aller trop vite.', 'Prendre trop lourd.'],
  },
  'French Press': {
    consignes: ['Assis ou allongé, barre ou haltère au dessus de la tête.', 'Coudes pointés vers le haut.', 'Descends derrière la tête en pliant les coudes, puis tends.'],
    erreurs: ['Écarter les coudes.', 'Cambrer le dos.'],
  },
  'Extension Triceps (Élastique)': {
    consignes: ['Élastique sous le pied ou accroché en bas, mains au dessus de la tête.', 'Coudes près de la tête.', 'Tends les bras vers le haut, puis reviens lentement.'],
    erreurs: ['Écarter les coudes.', 'Cambrer le dos.'],
  },
  'Extension Triceps (Sangles TRX)': {
    consignes: ['Poignées en mains, corps penché en avant, gainé.', 'Coudes à hauteur du front.', 'Plie les coudes pour amener le front aux mains, puis tends les bras.'],
    erreurs: ['Laisser le bassin tomber.', 'Écarter les coudes.'],
  },
  'Développé Serré (Smith)': {
    consignes: ['Allongé sous la barre guidée, prise largeur d’épaules.', 'Coudes près du corps.', 'Descends la barre sur le bas de la poitrine, puis pousse.'],
    erreurs: ['Ouvrir les coudes.', 'Décoller les fesses.'],
    securite: 'Règle les butées de sécurité.',
  },
  'Curl Poignets (Flexion)': {
    consignes: ['Assis, avant bras posés sur les cuisses, paumes vers le haut.', 'Seuls les poignets bougent.', 'Monte la charge en pliant les poignets, puis redescends lentement.'],
    erreurs: ['Soulever les avant bras.', 'Prendre trop lourd.'],
  },
  'Squat Barre Haute': {
    consignes: ['Barre posée sur le haut des trapèzes, pieds largeur d’épaules.', 'Dos droit, poitrine sortie, abdos gainés.', 'Descends en poussant les genoux dans l’axe des pieds, cuisses au moins parallèles, puis remonte.'],
    erreurs: ['Laisser les genoux rentrer vers l’intérieur.', 'Décoller les talons.'],
    securite: 'Règle les barres de sécurité du rack juste sous la position basse.',
  },
  'Squat Barre Basse': {
    consignes: ['Barre posée plus bas, sur l’arrière des épaules, prise plus large.', 'Buste plus penché qu’au squat classique, dos plat.', 'Descends en reculant les hanches, cuisses parallèles, puis remonte en poussant le sol.'],
    erreurs: ['Arrondir le dos en bas.', 'Laisser la barre glisser vers le cou.'],
    securite: 'Règle les barres de sécurité du rack.',
  },
  'Squat Sissy': {
    consignes: ['Debout, talons levés, une main sur un support.', 'Hanches, genoux et épaules restent alignés.', 'Penche le corps en arrière en avançant les genoux, puis remonte.'],
    erreurs: ['Plier les hanches.', 'Descendre trop bas au début.'],
    securite: 'Arrête si le genou fait mal.',
  },
  'Squat Zercher': {
    consignes: ['Barre posée dans le creux des coudes, contre le corps.', 'Buste droit, abdos gainés.', 'Descends en squat, cuisses parallèles, puis remonte.'],
    erreurs: ['Arrondir le haut du dos.', 'Laisser les coudes tomber.'],
  },
  'Presse à Cuisses (Pieds Bas)': {
    consignes: ['Assis dos calé, pieds bas sur la plateforme, largeur de hanches.', 'Genoux dans l’axe des pieds.', 'Descends sous contrôle, puis pousse avec tout le pied.'],
    erreurs: ['Décoller les talons.', 'Verrouiller les genoux en haut.'],
  },
  'Presse Unilatérale': {
    consignes: ['Un seul pied au centre de la plateforme, dos calé.', 'Genou dans l’axe du pied.', 'Descends sous contrôle, puis pousse, puis change de jambe.'],
    erreurs: ['Laisser le bassin décoller.', 'Verrouiller le genou en haut.'],
  },
  'Hack Squat Inversé': {
    consignes: ['Face à la machine, poitrine contre le coussin, épaules sous les appuis.', 'Pieds largeur de hanches au milieu de la plateforme.', 'Descends en pliant les genoux, puis pousse pour remonter.'],
    erreurs: ['Décoller les talons.', 'Verrouiller les genoux en haut.'],
  },
  'Pendulum Squat': {
    consignes: ['Dos calé contre le coussin, épaules sous les appuis.', 'Pieds au milieu de la plateforme, largeur de hanches.', 'Descends le plus bas possible sous contrôle, puis pousse.'],
    erreurs: ['Décoller les talons.', 'Rebondir en bas.'],
  },
  'Wall Sit': {
    consignes: ['Dos contre le mur, pieds en avant, largeur de hanches.', 'Descends jusqu’aux cuisses parallèles au sol, genoux au dessus des chevilles.', 'Tiens la position en respirant normalement.'],
    erreurs: ['Poser les mains sur les cuisses.', 'Laisser les genoux dépasser les pointes de pieds.'],
  },
  'Split Squat (Smith)': {
    consignes: ['Barre guidée sur les épaules, un pied devant, un pied derrière.', 'Buste droit, abdos gainés.', 'Descends le genou arrière vers le sol, puis remonte avec la jambe avant.'],
    erreurs: ['Avancer trop le genou avant.', 'Pencher le buste.'],
  },
  'Goblet Squat (Kettlebell)': {
    consignes: ['Kettlebell tenue contre la poitrine, pieds largeur d’épaules.', 'Coudes près du corps, poitrine sortie.', 'Descends entre les jambes, cuisses parallèles, puis remonte.'],
    erreurs: ['Arrondir le dos.', 'Laisser les genoux rentrer.'],
  },
  'Front Squat (Kettlebell)': {
    consignes: ['Deux kettlebells en position haute, contre les avant bras.', 'Coudes vers l’avant, buste droit.', 'Descends en squat, puis remonte en poussant le sol.'],
    erreurs: ['Laisser les coudes tomber.', 'Arrondir le dos.'],
  },
  'Fentes Avant (Kettlebell)': {
    consignes: ['Une kettlebell dans chaque main, bras le long du corps.', 'Grand pas en avant, buste droit.', 'Descends le genou arrière vers le sol, puis pousse pour revenir.'],
    erreurs: ['Laisser le genou avant rentrer.', 'Pencher le buste.'],
  },
  'Safety Bar Squat': {
    consignes: ['Barre de sécurité sur les épaules, mains sur les poignées devant.', 'Buste droit, abdos gainés.', 'Descends en squat, cuisses parallèles, puis remonte.'],
    erreurs: ['Laisser la barre te pencher en avant.', 'Décoller les talons.'],
    securite: 'Règle les barres de sécurité du rack.',
  },
  'Belt Squat': {
    consignes: ['Ceinture accrochée à la charge, debout sur les plateformes.', 'Mains sur les poignées pour l’équilibre.', 'Descends en squat, puis remonte en poussant le sol.'],
    erreurs: ['Laisser les genoux rentrer.', 'Remonter avec les bras.'],
  },
  'Anderson Squat': {
    consignes: ['Barre posée sur les sécurités du rack, à hauteur de la position basse.', 'Place toi sous la barre, dos plat, abdos gainés.', 'Pousse pour te lever, puis repose la barre sur les sécurités.'],
    erreurs: ['Arrondir le dos au départ.', 'Démarrer avec un à coup.'],
  },
  'Pause Squat': {
    consignes: ['Même placement qu’au squat classique.', 'Descends et marque un vrai arrêt de deux secondes en bas.', 'Remonte fort, sans rebond.'],
    erreurs: ['Relâcher le gainage pendant la pause.', 'Rebondir en bas.'],
    securite: 'Règle les barres de sécurité du rack.',
  },
  'Pin Squat': {
    consignes: ['Sécurités du rack réglées à la hauteur basse du squat.', 'Descends jusqu’à poser la barre sur les sécurités.', 'Repars de l’arrêt complet en poussant le sol.'],
    erreurs: ['Relâcher le dos sur les sécurités.', 'Rebondir sur les sécurités.'],
  },
  'Single Leg Press': {
    consignes: ['Un seul pied au centre de la plateforme, dos calé.', 'Genou dans l’axe du pied.', 'Descends sous contrôle, puis pousse, puis change de jambe.'],
    erreurs: ['Laisser le bassin décoller.', 'Verrouiller le genou en haut.'],
  },
  'Leg Press (Narrow)': {
    consignes: ['Dos calé, pieds rapprochés au milieu de la plateforme.', 'Genoux dans l’axe des pieds.', 'Descends sous contrôle, puis pousse avec tout le pied.'],
    erreurs: ['Décoller les talons.', 'Verrouiller les genoux en haut.'],
  },
  'Leg Press (Wide)': {
    consignes: ['Dos calé, pieds écartés, pointes légèrement vers l’extérieur.', 'Genoux dans l’axe des pieds.', 'Descends sous contrôle, puis pousse avec les talons.'],
    erreurs: ['Laisser les genoux rentrer.', 'Décoller le bassin.'],
  },
  'Cyclist Squat': {
    consignes: ['Talons surélevés sur une cale, pieds rapprochés.', 'Buste droit, charge devant la poitrine.', 'Descends le plus bas possible, genoux vers l’avant, puis remonte.'],
    erreurs: ['Décoller les talons de la cale.', 'Pencher le buste.'],
  },
  'Spanish Squat': {
    consignes: ['Élastique épais derrière les genoux, accroché devant toi.', 'Recule jusqu’à ce que l’élastique tire les genoux.', 'Descends en gardant le buste droit et les tibias verticaux, puis remonte.'],
    erreurs: ['Avancer les genoux.', 'Pencher le buste en avant.'],
  },
  'Reverse Nordic': {
    consignes: ['À genoux, buste droit, pieds bloqués ou libres.', 'Hanches tendues, abdos et fessiers serrés.', 'Penche le corps en arrière d’un bloc, puis reviens.'],
    erreurs: ['Plier les hanches.', 'Descendre trop loin au début.'],
    securite: 'Arrête si le genou fait mal.',
  },
  'Leg Extension (Single)': {
    consignes: ['Assis, dos calé, un seul tibia sous le coussin.', 'Genou aligné avec l’axe de la machine.', 'Tends la jambe, tiens une seconde, puis redescends lentement.'],
    erreurs: ['Donner un coup de pied.', 'Décoller les fesses.'],
  },
  'Squat Sac Lesté (Bear Hug)': {
    consignes: ['Sac lesté serré contre la poitrine, à deux bras.', 'Pieds largeur d’épaules, buste droit.', 'Descends en squat, puis remonte en serrant le sac.'],
    erreurs: ['Arrondir le dos.', 'Laisser le sac glisser.'],
  },
  'Air Squat': {
    consignes: ['Debout, pieds largeur d’épaules, bras devant toi.', 'Poitrine sortie, abdos gainés.', 'Descends sous les genoux en gardant les talons au sol, puis remonte.'],
    erreurs: ['Laisser les genoux rentrer.', 'Arrondir le dos.'],
  },
  'Pistol Squat': {
    consignes: ['Debout sur une jambe, l’autre tendue devant toi.', 'Bras devant pour l’équilibre.', 'Descends le plus bas possible sur une jambe, puis remonte.'],
    erreurs: ['Laisser le genou rentrer.', 'Décoller le talon.'],
  },
  'Shrimp Squat': {
    consignes: ['Debout sur une jambe, l’autre pied tenu derrière toi.', 'Buste légèrement penché.', 'Descends jusqu’à poser le genou arrière au sol, puis remonte.'],
    erreurs: ['Laisser le genou rentrer.', 'Tomber en bas.'],
  },
  'Pistols': {
    consignes: ['Debout sur une jambe, l’autre tendue devant toi.', 'Bras devant pour l’équilibre.', 'Descends le plus bas possible sur une jambe, puis remonte.'],
    erreurs: ['Laisser le genou rentrer.', 'Décoller le talon.'],
  },
  'Front Rack Lunge': {
    consignes: ['Barre en position haute sur les épaules, coudes hauts.', 'Grand pas en avant, buste droit.', 'Descends le genou arrière vers le sol, puis pousse pour revenir.'],
    erreurs: ['Laisser les coudes tomber.', 'Laisser le genou avant rentrer.'],
  },
  'Overhead Walking Lunge': {
    consignes: ['Charge tenue bras tendus au dessus de la tête.', 'Abdos gainés, bras verrouillés.', 'Avance en fentes, genou arrière vers le sol à chaque pas.'],
    erreurs: ['Laisser les bras partir vers l’avant.', 'Cambrer le dos.'],
  },
  'Barbell Step-ups': {
    consignes: ['Barre sur les épaules, face à un banc solide.', 'Pose tout le pied sur le banc.', 'Monte en poussant avec la jambe du haut, puis redescends sous contrôle.'],
    erreurs: ['Pousser avec la jambe du bas.', 'Prendre un banc trop haut.'],
  },
  'Front Squat (CrossFit)': {
    consignes: ['Barre en position haute sur les épaules, coudes hauts.', 'Buste droit, abdos gainés.', 'Descends en squat complet, puis remonte coudes hauts.'],
    erreurs: ['Laisser les coudes tomber.', 'Arrondir le haut du dos.'],
  },
  'Overhead Squat': {
    consignes: ['Barre tenue bras tendus au dessus de la tête, prise large.', 'Épaules actives, abdos gainés.', 'Descends en squat en gardant la barre au dessus des pieds, puis remonte.'],
    erreurs: ['Laisser la barre partir vers l’avant.', 'Plier les coudes.'],
  },
  'SDT Jambes Tendues': {
    consignes: ['Debout, barre en main, genoux à peine fléchis.', 'Dos plat, barre près des jambes.', 'Penche le buste en reculant les hanches, puis remonte en serrant les fessiers.'],
    erreurs: ['Arrondir le dos.', 'Plier les genoux comme un squat.'],
  },
  'Stiff Leg Deadlift': {
    consignes: ['Debout, barre en main, genoux à peine fléchis.', 'Dos plat, barre près des jambes.', 'Descends le buste en reculant les hanches, puis remonte en serrant les fessiers.'],
    erreurs: ['Arrondir le dos.', 'Descendre plus bas que ta souplesse.'],
  },
  'B-Stance RDL': {
    consignes: ['Pied avant en appui, pied arrière posé sur la pointe, un peu en retrait.', 'Dos plat, charge près de la jambe.', 'Recule les hanches et descends, puis remonte en poussant avec la jambe avant.'],
    erreurs: ['Pousser avec la jambe arrière.', 'Arrondir le dos.'],
  },
  'Glute Ham Raise': {
    consignes: ['Genoux sur le coussin, pieds bloqués.', 'Corps droit des genoux à la tête.', 'Descends le buste vers l’avant sous contrôle, puis remonte en tirant avec les ischios.'],
    erreurs: ['Plier les hanches pour tricher.', 'Descendre sans contrôle.'],
  },
  'Swiss Ball Leg Curl': {
    consignes: ['Allongé sur le dos, talons sur un gros ballon.', 'Monte les hanches, corps droit.', 'Ramène le ballon vers les fesses en pliant les genoux, puis repousse.'],
    erreurs: ['Laisser les hanches tomber.', 'Aller trop vite.'],
  },
  'Slider Leg Curl': {
    consignes: ['Allongé sur le dos, talons sur des patins ou une serviette.', 'Monte les hanches, corps droit.', 'Ramène les talons vers les fesses, puis tends les jambes lentement.'],
    erreurs: ['Laisser les hanches tomber.', 'Aller trop vite à l’aller.'],
  },
  'Seated Leg Curl': {
    consignes: ['Assis, dos calé, coussin au dessus des genoux.', 'Genoux alignés avec l’axe de la machine.', 'Plie les genoux en tirant les talons vers toi, puis reviens lentement.'],
    erreurs: ['Décoller les cuisses.', 'Laisser remonter d’un coup.'],
  },
  'Lying Leg Curl (Single)': {
    consignes: ['Allongé à plat ventre, une seule cheville sous le coussin.', 'Hanches plaquées sur le banc.', 'Ramène le talon vers la fesse, puis redescends lentement.'],
    erreurs: ['Décoller les hanches.', 'Donner un coup.'],
  },
  'Hip Hinge Machine': {
    consignes: ['Placé dans la machine, appuis aux bonnes hauteurs.', 'Dos plat, abdos gainés.', 'Pousse les hanches vers l’avant jusqu’à être droit, puis reviens.'],
    erreurs: ['Cambrer en fin de mouvement.', 'Arrondir le dos.'],
  },
  'Single Leg Deadlift (Kettlebell)': {
    consignes: ['Debout sur une jambe, kettlebell dans la main opposée.', 'Dos plat, hanches de face.', 'Penche le buste en tendant la jambe libre derrière toi, puis remonte.'],
    erreurs: ['Ouvrir la hanche sur le côté.', 'Arrondir le dos.'],
  },
  'Soulevé de Terre (Kettlebell)': {
    consignes: ['Kettlebell au sol entre les pieds.', 'Dos plat, poitrine sortie.', 'Pousse le sol avec les jambes et monte les hanches jusqu’à être debout.'],
    erreurs: ['Arrondir le dos.', 'Tirer avec les bras.'],
  },
  'Good Morning (Élastique)': {
    consignes: ['Debout sur l’élastique, l’autre bout derrière la nuque.', 'Genoux légèrement pliés, dos plat.', 'Penche le buste en reculant les hanches, puis remonte en serrant les fessiers.'],
    erreurs: ['Arrondir le dos.', 'Plier les genoux comme un squat.'],
  },
  'Kick-back Machine': {
    consignes: ['Placé dans la machine, pied contre l’appui.', 'Buste et bassin fixes.', 'Pousse la jambe vers l’arrière en serrant le fessier, puis reviens lentement.'],
    erreurs: ['Cambrer le dos.', 'Donner un coup.'],
  },
  'Fire Hydrants': {
    consignes: ['À quatre pattes, mains sous les épaules, genoux sous les hanches.', 'Dos plat, abdos gainés.', 'Monte le genou sur le côté sans bouger le buste, puis redescends.'],
    erreurs: ['Pencher le buste.', 'Aller trop vite.'],
  },
  'Cable Pull Through': {
    consignes: ['Dos à la poulie basse, corde entre les jambes.', 'Dos plat, genoux légèrement pliés.', 'Recule les hanches, puis pousse les hanches vers l’avant en serrant les fessiers.'],
    erreurs: ['Tirer avec les bras.', 'Arrondir le dos.'],
  },
  'Curtsy Lunges': {
    consignes: ['Debout, pieds largeur de hanches.', 'Croise une jambe derrière l’autre, en diagonale.', 'Descends le genou arrière vers le sol, puis remonte.'],
    erreurs: ['Laisser le genou avant rentrer.', 'Pencher le buste.'],
  },
  'Frog Pump': {
    consignes: ['Allongé sur le dos, plantes de pieds collées, genoux ouverts.', 'Talons près des fesses.', 'Monte les hanches en serrant les fessiers, puis redescends.'],
    erreurs: ['Cambrer le dos en haut.', 'Pousser avec les pieds en pointe.'],
  },
  'B-Stance Hip Thrust': {
    consignes: ['Haut du dos sur le banc, un pied en appui, l’autre posé sur le talon un peu plus loin.', 'Barre sur les hanches.', 'Monte les hanches en poussant avec la jambe d’appui, puis redescends.'],
    erreurs: ['Pousser avec l’autre jambe.', 'Cambrer en haut.'],
  },
  'Kas Glute Bridge': {
    consignes: ['Haut du dos sur le banc, barre sur les hanches.', 'Menton rentré, regard vers l’avant.', 'Monte juste en dessous de l’horizontale en serrant les fessiers, puis redescends un peu.'],
    erreurs: ['Descendre jusqu’au sol.', 'Cambrer en haut.'],
  },
  'Standing Kickback': {
    consignes: ['Debout face à la poulie basse, sangle à la cheville.', 'Mains sur la machine, buste légèrement penché.', 'Pousse la jambe vers l’arrière en serrant le fessier, puis reviens lentement.'],
    erreurs: ['Cambrer le dos.', 'Balancer la jambe.'],
  },
  'Monster Walk': {
    consignes: ['Élastique autour des chevilles ou des genoux, légère flexion.', 'Pieds largeur de hanches, buste droit.', 'Avance en diagonale à petits pas, en gardant l’élastique tendu.'],
    erreurs: ['Laisser les genoux rentrer.', 'Se redresser.'],
  },
  'Lateral Band Walk': {
    consignes: ['Élastique autour des chevilles ou des genoux, légère flexion.', 'Pieds largeur de hanches.', 'Avance de côté à petits pas, sans rapprocher les pieds.'],
    erreurs: ['Laisser les genoux rentrer.', 'Pencher le buste.'],
  },
  'Smith Machine Hip Thrust': {
    consignes: ['Haut du dos contre un banc, barre guidée sur les hanches.', 'Pieds à plat, tibias verticaux en haut.', 'Monte les hanches en serrant les fessiers, puis redescends.'],
    erreurs: ['Cambrer en haut.', 'Pousser avec les pointes de pieds.'],
  },
  'Kickback Fessier (Élastique)': {
    consignes: ['À quatre pattes, élastique sous le pied.', 'Dos plat, abdos gainés.', 'Pousse la jambe vers l’arrière et le haut, puis reviens lentement.'],
    erreurs: ['Cambrer le dos.', 'Balancer la jambe.'],
  },
  'Abduction Hanche (Élastique)': {
    consignes: ['Élastique autour des genoux, assis ou allongé sur le côté.', 'Bassin fixe.', 'Écarte les genoux contre l’élastique, puis reviens lentement.'],
    erreurs: ['Bouger le bassin.', 'Laisser l’élastique ramener les genoux d’un coup.'],
  },
  'Mollets à la Presse': {
    consignes: ['Assis à la presse, pointes de pieds en bas de la plateforme.', 'Jambes tendues sans verrouiller les genoux.', 'Pousse avec les pointes, tiens une seconde en haut, puis descends en étirant.'],
    erreurs: ['Plier les genoux.', 'Aller trop vite.'],
  },
  'Donkey Calf Raise': {
    consignes: ['Buste penché, pointes de pieds sur une marche.', 'Jambes presque tendues.', 'Monte sur les pointes, tiens une seconde, puis descends en étirant.'],
    erreurs: ['Rebondir en bas.', 'Plier les genoux.'],
  },
  'Tibialis Raise': {
    consignes: ['Dos contre un mur, pieds en avant.', 'Talons au sol, jambes tendues.', 'Monte les pointes de pieds vers toi, puis redescends lentement.'],
    erreurs: ['Décoller les talons.', 'Aller trop vite.'],
  },
  'Mollets (Smith)': {
    consignes: ['Barre guidée sur les épaules, pointes de pieds sur une cale.', 'Jambes presque tendues.', 'Monte sur les pointes, tiens une seconde, puis descends en étirant.'],
    erreurs: ['Rebondir en bas.', 'Plier les genoux.'],
  },
  'Standing Calf Raise': {
    consignes: ['Debout dans la machine, épaules sous les appuis, pointes sur la marche.', 'Jambes presque tendues.', 'Monte sur les pointes, tiens une seconde, puis descends en étirant.'],
    erreurs: ['Rebondir en bas.', 'Plier les genoux.'],
  },
  'Single Leg Calf Raise': {
    consignes: ['Debout sur une jambe, pointe du pied sur une marche.', 'Main sur un support pour l’équilibre.', 'Monte sur la pointe, puis descends en étirant le mollet.'],
    erreurs: ['Rebondir en bas.', 'Plier le genou.'],
  },
  'Leg Press Calf Raise': {
    consignes: ['Assis à la presse, pointes de pieds en bas de la plateforme.', 'Jambes tendues sans verrouiller.', 'Pousse avec les pointes, puis descends en étirant.'],
    erreurs: ['Plier les genoux.', 'Aller trop vite.'],
  },
  'Seated Calf Raise': {
    consignes: ['Assis, coussin sur le bas des cuisses, pointes sur la marche.', 'Dos droit.', 'Monte sur les pointes, tiens une seconde, puis descends en étirant.'],
    erreurs: ['Rebondir en bas.', 'Aller trop vite.'],
  },
  'Crunch Machine': {
    consignes: ['Assis, dos calé, poignées ou coussins en main.', 'Pieds bloqués, bassin fixe.', 'Enroule le buste vers les genoux en contractant les abdos, puis reviens lentement.'],
    erreurs: ['Tirer avec les bras.', 'Laisser la charge remonter d’un coup.'],
  },
  'Relevé de jambes (Banc)': {
    consignes: ['Allongé sur le banc, mains derrière la tête sur le banc.', 'Bas du dos plaqué.', 'Monte les jambes tendues à la verticale, puis redescends sans toucher le banc.'],
    erreurs: ['Cambrer le dos en descendant.', 'Donner de l’élan.'],
  },
  'Gainage Dynamique': {
    consignes: ['Position de planche sur les avant bras, corps droit.', 'Abdos et fessiers serrés.', 'Passe sur les mains l’une après l’autre, puis redescends sur les avant bras.'],
    erreurs: ['Laisser le bassin tourner.', 'Laisser le bassin s’affaisser.'],
  },
  'Russian Twist (Lesté)': {
    consignes: ['Assis, buste penché en arrière, charge contre la poitrine.', 'Dos droit, pieds au sol ou décollés.', 'Tourne le buste d’un côté puis de l’autre.'],
    erreurs: ['Arrondir le dos.', 'Bouger seulement les bras.'],
  },
  'V-ups': {
    consignes: ['Allongé sur le dos, bras tendus derrière la tête.', 'Jambes tendues.', 'Monte en même temps les jambes et le buste pour toucher les pieds, puis redescends.'],
    erreurs: ['Donner de l’élan.', 'Cambrer en redescendant.'],
  },
  'Bicycle Crunches': {
    consignes: ['Allongé, mains derrière la tête, jambes levées.', 'Bas du dos plaqué au sol.', 'Amène un coude vers le genou opposé en tendant l’autre jambe, puis change.'],
    erreurs: ['Tirer sur la nuque.', 'Aller trop vite.'],
  },
  'L-Sit': {
    consignes: ['Mains sur des barres parallèles ou au sol.', 'Bras tendus, épaules basses.', 'Monte les jambes tendues à l’horizontale et tiens.'],
    erreurs: ['Plier les genoux.', 'Hausser les épaules.'],
  },
  'Toes to Bar': {
    consignes: ['Suspendu à la barre, prise largeur d’épaules.', 'Épaules actives, abdos gainés.', 'Monte les pieds jusqu’à toucher la barre, puis redescends sous contrôle.'],
    erreurs: ['Balancer sans contrôle.', 'Plier les bras.'],
  },
  'Windshield Wipers': {
    consignes: ['Allongé sur le dos, bras en croix, jambes levées à la verticale.', 'Épaules au sol.', 'Descends les jambes d’un côté puis de l’autre, sans toucher le sol.'],
    erreurs: ['Décoller les épaules.', 'Aller trop vite.'],
  },
  'Dragon Flag': {
    consignes: ['Allongé sur un banc, mains agrippées derrière la tête.', 'Corps droit des épaules aux pieds.', 'Monte le corps, puis redescends lentement d’un bloc.'],
    erreurs: ['Plier les hanches.', 'Cambrer le dos.'],
    securite: 'Exercice avancé : commence par la descente seule.',
  },
  'Woodchop Poulie': {
    consignes: ['Debout de côté à la poulie haute, poignée à deux mains.', 'Bras presque tendus, abdos gainés.', 'Tire en diagonale vers la hanche opposée en tournant le buste, puis reviens lentement.'],
    erreurs: ['Tirer seulement avec les bras.', 'Arrondir le dos.'],
  },
  'Chop Poulie à Genoux': {
    consignes: ['À genoux de côté à la poulie haute, corde ou poignée à deux mains.', 'Buste droit, hanches fixes.', 'Tire en diagonale vers la hanche opposée, puis reviens lentement.'],
    erreurs: ['Bouger les hanches.', 'Tirer avec les bras.'],
  },
  'Decline Crunch': {
    consignes: ['Allongé sur le banc décliné, pieds bloqués.', 'Mains contre la poitrine.', 'Enroule le buste vers le haut, puis redescends lentement.'],
    erreurs: ['Tirer sur la nuque.', 'Redescendre d’un coup.'],
  },
  'Captain Chair': {
    consignes: ['Dos calé, avant bras sur les appuis.', 'Épaules basses.', 'Monte les genoux vers la poitrine en enroulant le bassin, puis redescends.'],
    erreurs: ['Balancer les jambes.', 'Hausser les épaules.'],
  },
  'Ab Rollout': {
    consignes: ['À genoux, roulette tenue sous les épaules.', 'Abdos et fessiers serrés.', 'Fais rouler vers l’avant aussi loin que tu tiens sans cambrer, puis reviens.'],
    erreurs: ['Cambrer le dos.', 'Aller trop loin trop tôt.'],
  },
  'Ab Machine': {
    consignes: ['Assis, dos calé, mains sur les poignées.', 'Pieds bloqués.', 'Enroule le buste vers l’avant, puis reviens lentement.'],
    erreurs: ['Tirer avec les bras.', 'Laisser remonter d’un coup.'],
  },
  'Side Bend': {
    consignes: ['Debout, un haltère dans une main.', 'Hanches fixes, buste droit.', 'Penche le buste sur le côté, puis remonte avec les abdos du côté opposé.'],
    erreurs: ['Pencher vers l’avant.', 'Prendre un haltère dans chaque main.'],
  },
  'Weighted Plank': {
    consignes: ['Planche sur les avant bras, un disque posé sur le haut du dos.', 'Corps droit de la tête aux talons.', 'Tiens en respirant, abdos et fessiers serrés.'],
    erreurs: ['Laisser le bassin s’affaisser.', 'Monter les fesses.'],
    securite: 'Demande à quelqu’un de poser et retirer le disque.',
  },
  'Long Lever Plank': {
    consignes: ['Planche sur les avant bras, coudes avancés devant les épaules.', 'Corps droit, fessiers serrés.', 'Tiens en respirant.'],
    erreurs: ['Laisser le bassin s’affaisser.', 'Bloquer la respiration.'],
  },
  'RKC Plank': {
    consignes: ['Planche sur les avant bras, poings serrés.', 'Contracte fort les fessiers, les cuisses et les abdos.', 'Tire les coudes vers les pieds sans bouger, et tiens peu de temps.'],
    erreurs: ['Relâcher les fessiers.', 'Laisser le bassin tomber.'],
  },
  'Windmill (Kettlebell)': {
    consignes: ['Kettlebell tenue bras tendu au dessus de la tête.', 'Pieds tournés vers le côté opposé.', 'Descends l’autre main vers le pied en reculant la hanche, regard sur la kettlebell, puis remonte.'],
    erreurs: ['Plier le bras du haut.', 'Arrondir le dos.'],
  },
  'Figure 8 (Kettlebell)': {
    consignes: ['Pieds écartés, buste penché, dos plat.', 'Kettlebell dans une main.', 'Passe la kettlebell entre les jambes d’une main à l’autre, en dessinant un 8.'],
    erreurs: ['Arrondir le dos.', 'Aller trop vite.'],
  },
  'Pallof Press (Élastique)': {
    consignes: ['Debout de côté, élastique accroché à hauteur de poitrine.', 'Mains sur la poitrine, abdos gainés.', 'Tends les bras devant toi sans laisser le buste tourner, puis ramène.'],
    erreurs: ['Laisser le buste tourner.', 'Hausser les épaules.'],
  },
  'Pike (Sangles TRX)': {
    consignes: ['Pieds dans les sangles, position de pompe.', 'Abdos gainés, bras tendus.', 'Monte les hanches en gardant les jambes tendues, puis reviens en planche.'],
    erreurs: ['Plier les bras.', 'Laisser le bassin s’affaisser.'],
  },
  'Fallout (Sangles TRX)': {
    consignes: ['Poignées en mains, corps penché en avant, gainé.', 'Bras tendus devant toi.', 'Avance les bras au dessus de la tête en gardant le corps droit, puis reviens.'],
    erreurs: ['Cambrer le dos.', 'Aller trop loin.'],
  },
  'GHD Sit-ups': {
    consignes: ['Assis sur la machine, pieds bloqués.', 'Abdos gainés.', 'Descends le buste en arrière jusqu’à l’horizontale, puis remonte.'],
    erreurs: ['Descendre trop bas au début.', 'Donner un coup de reins.'],
    securite: 'Commence par peu de répétitions : les abdos courbaturent fort.',
  },
  'GHD Hip Extensions': {
    consignes: ['Hanches sur le coussin, pieds bloqués.', 'Dos plat, mains sur la poitrine.', 'Descends le buste, puis remonte en serrant les fessiers.'],
    erreurs: ['Cambrer en haut.', 'Arrondir le dos.'],
  },
  'Strict Toes to Bar': {
    consignes: ['Suspendu, épaules actives.', 'Pas de balancement.', 'Monte les pieds jusqu’à la barre avec les abdos, puis redescends lentement.'],
    erreurs: ['Balancer.', 'Plier les bras.'],
  },
  'Kipping Toes to Bar': {
    consignes: ['Suspendu, épaules actives.', 'Fais un petit balancement contrôlé.', 'Profite du balancement pour monter les pieds à la barre.'],
    erreurs: ['Balancer trop fort.', 'Lâcher le gainage.'],
  },
  'Planche (Hold)': {
    consignes: ['Mains au sol, bras tendus, doigts légèrement tournés.', 'Épaules penchées devant les mains.', 'Décolle les pieds et tiens le corps à l’horizontale.'],
    erreurs: ['Plier les bras.', 'Laisser le bassin tomber.'],
    securite: 'Prépare tes poignets avant.',
  },
  'Straddle Planche': {
    consignes: ['Mains au sol, bras tendus, jambes écartées.', 'Épaules en avant des mains.', 'Décolle les pieds et tiens à l’horizontale.'],
    erreurs: ['Plier les bras.', 'Laisser le bassin tomber.'],
  },
  'Tuck Planche': {
    consignes: ['Mains au sol, bras tendus, genoux serrés contre la poitrine.', 'Épaules en avant des mains.', 'Décolle les pieds et tiens.'],
    erreurs: ['Plier les bras.', 'Laisser les épaules reculer.'],
  },
  'Front Lever (Hold)': {
    consignes: ['Suspendu à la barre, bras tendus.', 'Tire les épaules vers le bas.', 'Monte le corps à l’horizontale, face vers le haut, et tiens.'],
    erreurs: ['Plier les bras.', 'Laisser les hanches tomber.'],
  },
  'Tuck Front Lever': {
    consignes: ['Suspendu, bras tendus, genoux contre la poitrine.', 'Tire les épaules vers le bas.', 'Monte le dos à l’horizontale et tiens.'],
    erreurs: ['Plier les bras.', 'Arrondir le dos.'],
  },
  'Back Lever (Hold)': {
    consignes: ['Suspendu, passe le corps en arrière.', 'Bras tendus, corps droit.', 'Tiens le corps à l’horizontale, face vers le sol.'],
    erreurs: ['Plier les bras.', 'Cambrer le dos.'],
    securite: 'Monte en douceur : l’épaule est très étirée.',
  },
  'Human Flag (Drapeau)': {
    consignes: ['Mains sur une barre verticale, bras du haut tiré, bras du bas poussé.', 'Corps gainé.', 'Monte le corps sur le côté et tiens à l’horizontale.'],
    erreurs: ['Plier le bras du bas.', 'Laisser les jambes tomber.'],
  },
  'V-Sit': {
    consignes: ['Mains au sol ou sur des barres, bras tendus.', 'Épaules basses.', 'Monte les jambes tendues en V et tiens.'],
    erreurs: ['Plier les genoux.', 'Arrondir le dos.'],
  },
  'Manna': {
    consignes: ['Mains au sol derrière les fesses, bras tendus.', 'Épaules tirées vers l’arrière.', 'Monte les jambes tendues le plus haut possible et tiens.'],
    erreurs: ['Plier les bras.', 'Plier les genoux.'],
  },
  'Handstand (ATR)': {
    consignes: ['Mains au sol largeur d’épaules, doigts écartés.', 'Corps droit, abdos serrés.', 'Monte en équilibre sur les mains et tiens.'],
    erreurs: ['Cambrer le dos.', 'Regarder trop loin devant.'],
    securite: 'Apprends d’abord contre un mur.',
  },
  'Muscle Up': {
    consignes: ['Suspendu à la barre, prise un peu serrée.', 'Tire fort vers le bas de la poitrine.', 'Passe les coudes au dessus de la barre, puis pousse jusqu’aux bras tendus.'],
    erreurs: ['Passer un bras après l’autre.', 'Balancer sans contrôle.'],
  },
  'Bar Muscle Up': {
    consignes: ['Suspendu, petit balancement contrôlé.', 'Tire la barre vers les hanches.', 'Bascule le buste au dessus de la barre et pousse.'],
    erreurs: ['Passer un bras après l’autre.', 'Lâcher le gainage.'],
  },
  'Ring Muscle Up': {
    consignes: ['Suspendu aux anneaux, prise en fausse prise.', 'Tire les anneaux vers la poitrine.', 'Passe le buste au dessus des anneaux, puis pousse.'],
    erreurs: ['Laisser les anneaux s’écarter.', 'Passer sans la fausse prise.'],
  },
  'Tractions Lestées': {
    consignes: ['Ceinture ou haltère entre les pieds, suspendu.', 'Épaules basses, abdos gainés.', 'Tire la poitrine vers la barre, puis redescends bras tendus.'],
    erreurs: ['Balancer.', 'Descendre à moitié.'],
  },
  'Dips Lestés': {
    consignes: ['Ceinture lestée, bras tendus sur les barres.', 'Épaules basses.', 'Descends en pliant les coudes, puis pousse.'],
    erreurs: ['Descendre trop bas.', 'Hausser les épaules.'],
  },
  'Handstand Push-ups': {
    consignes: ['En équilibre contre un mur, mains largeur d’épaules.', 'Corps droit.', 'Descends la tête vers le sol, puis pousse.'],
    erreurs: ['Cambrer fort.', 'Écarter les coudes.'],
  },
  'HSPU Wall': {
    consignes: ['En équilibre contre un mur, mains largeur d’épaules.', 'Corps droit, abdos gainés.', 'Descends la tête vers le sol sous contrôle, puis pousse.'],
    erreurs: ['Cambrer.', 'Laisser la tête taper le sol.'],
  },
  'One Arm Pull-up': {
    consignes: ['Suspendu d’une main, l’autre libre.', 'Épaule basse, corps gainé.', 'Tire jusqu’à passer le menton, puis redescends.'],
    erreurs: ['Tourner tout le corps.', 'Descendre sans contrôle.'],
  },
  'One Arm Push-up': {
    consignes: ['Pieds écartés, une main au sol sous l’épaule.', 'Corps gainé, l’autre main dans le dos.', 'Descends la poitrine, puis pousse.'],
    erreurs: ['Tourner le buste.', 'Laisser le bassin tomber.'],
  },
  'Skin the Cat': {
    consignes: ['Suspendu aux anneaux ou à la barre.', 'Bras tendus.', 'Passe les jambes entre les bras et descends en arrière, puis reviens.'],
    erreurs: ['Aller trop loin.', 'Lâcher le gainage.'],
    securite: 'Monte en douceur : l’épaule est très étirée.',
  },
  '360 Pull': {
    consignes: ['Suspendu, prise largeur d’épaules.', 'Tire fort et lâche la barre en haut.', 'Fais un tour sur toi même et rattrape la barre.'],
    erreurs: ['Lâcher trop bas.', 'Mal rattraper la barre.'],
    securite: 'Mouvement avancé, avec une bonne marge au sol.',
  },
  'Hefesto': {
    consignes: ['Suspendu à la barre, dos à la barre.', 'Prise derrière, bras tendus.', 'Tire pour monter le corps au dessus de la barre.'],
    erreurs: ['Forcer sur les épaules.', 'Aller sans échauffement.'],
    securite: 'Mouvement avancé pour épaules très solides.',
  },
  'Impossible Dips': {
    consignes: ['Sur les barres, avant bras posés.', 'Corps gainé.', 'Pousse pour monter en tendant les bras, puis redescends.'],
    erreurs: ['Hausser les épaules.', 'Aller trop vite.'],
  },
  'Clean & Jerk': {
    consignes: ['Barre au sol, pieds largeur de hanches, dos plat.', 'Tire la barre près du corps et reçois la sur les épaules.', 'Pousse la barre au dessus de la tête en fente ou pieds parallèles.'],
    erreurs: ['Tirer avec les bras.', 'Laisser la barre s’éloigner du corps.'],
    securite: 'Apprends la technique à vide avec un coach.',
  },
  'Snatch': {
    consignes: ['Prise large, barre au sol, dos plat.', 'Tire la barre près du corps d’un mouvement.', 'Passe dessous et reçois la bras tendus au dessus de la tête, en squat.'],
    erreurs: ['Tirer avec les bras.', 'Laisser la barre partir vers l’avant.'],
    securite: 'Apprends à vide avec un coach.',
  },
  'Power Clean': {
    consignes: ['Barre au sol, dos plat.', 'Tire près du corps en poussant le sol.', 'Reçois la barre sur les épaules, cuisses au dessus de l’horizontale.'],
    erreurs: ['Tirer avec les bras.', 'Reculer en recevant.'],
  },
  'Hang Clean': {
    consignes: ['Barre en mains, debout.', 'Descends la barre juste au dessus des genoux, dos plat.', 'Pousse avec les hanches et reçois la barre sur les épaules.'],
    erreurs: ['Tirer avec les bras.', 'Laisser les coudes bas.'],
  },
  'Power Snatch': {
    consignes: ['Prise large, barre au sol, dos plat.', 'Tire près du corps.', 'Reçois la barre bras tendus au dessus de la tête, cuisses au dessus de l’horizontale.'],
    erreurs: ['Tirer avec les bras.', 'Plier les coudes en réception.'],
  },
  'Hang Snatch': {
    consignes: ['Prise large, barre en mains debout.', 'Descends juste au dessus des genoux, dos plat.', 'Pousse avec les hanches et reçois la barre au dessus de la tête.'],
    erreurs: ['Tirer avec les bras.', 'Laisser la barre partir devant.'],
  },
  'Thruster': {
    consignes: ['Barre en position haute sur les épaules.', 'Descends en squat.', 'Remonte et pousse la barre au dessus de la tête d’un seul mouvement.'],
    erreurs: ['Faire deux mouvements séparés.', 'Laisser les coudes tomber.'],
  },
  'Push Jerk': {
    consignes: ['Barre sur les épaules.', 'Petite flexion des jambes, buste droit.', 'Pousse la barre avec les jambes et passe dessous, bras tendus.'],
    erreurs: ['Pencher le buste.', 'Pousser seulement avec les bras.'],
  },
  'Split Jerk': {
    consignes: ['Barre sur les épaules.', 'Petite flexion des jambes.', 'Pousse et reçois la barre en fente, bras tendus.'],
    erreurs: ['Fente trop courte.', 'Pencher le buste.'],
  },
  'Squat Clean': {
    consignes: ['Barre au sol, dos plat.', 'Tire près du corps.', 'Reçois la barre sur les épaules en squat complet, puis remonte.'],
    erreurs: ['Tirer avec les bras.', 'Laisser les coudes tomber.'],
  },
  'Squat Snatch': {
    consignes: ['Prise large, barre au sol, dos plat.', 'Tire près du corps.', 'Reçois la barre bras tendus en squat complet, puis remonte.'],
    erreurs: ['Tirer avec les bras.', 'Laisser la barre partir devant.'],
  },
  'Hang Squat Clean': {
    consignes: ['Barre en mains, juste au dessus des genoux.', 'Dos plat.', 'Pousse avec les hanches et reçois la barre en squat complet.'],
    erreurs: ['Tirer avec les bras.', 'Laisser les coudes bas.'],
  },
  'Hang Squat Snatch': {
    consignes: ['Prise large, barre juste au dessus des genoux.', 'Dos plat.', 'Pousse avec les hanches et reçois la barre en squat, bras tendus.'],
    erreurs: ['Tirer avec les bras.', 'Laisser la barre partir devant.'],
  },
  'Clean Pull': {
    consignes: ['Barre au sol, prise d’épaulé, dos plat.', 'Pousse le sol, barre près du corps.', 'Finis en extension complète, épaules haussées.'],
    erreurs: ['Plier les bras.', 'Laisser la barre s’éloigner.'],
  },
  'Snatch Pull': {
    consignes: ['Prise large, barre au sol, dos plat.', 'Pousse le sol, barre près du corps.', 'Finis en extension complète, épaules haussées.'],
    erreurs: ['Plier les bras.', 'Laisser la barre s’éloigner.'],
  },
  'Clean High Pull': {
    consignes: ['Barre au sol, prise d’épaulé.', 'Tire près du corps.', 'Finis en tirant les coudes hauts, barre vers la poitrine.'],
    erreurs: ['Tirer avant l’extension des hanches.', 'Laisser la barre s’éloigner.'],
  },
  'Snatch High Pull': {
    consignes: ['Prise large, barre au sol.', 'Tire près du corps.', 'Finis en tirant les coudes hauts, barre vers la poitrine.'],
    erreurs: ['Tirer avant l’extension des hanches.', 'Laisser la barre s’éloigner.'],
  },
  'Snatch Balance': {
    consignes: ['Barre sur les épaules, prise large.', 'Petite flexion des jambes.', 'Passe vite sous la barre et reçois la en squat, bras tendus.'],
    erreurs: ['Pousser lentement.', 'Laisser la barre partir devant.'],
    securite: 'Commence à vide.',
  },
  'Snatch Grip Push Press': {
    consignes: ['Barre derrière la nuque, prise large.', 'Petite flexion des jambes.', 'Pousse avec les jambes et tends les bras au dessus de la tête.'],
    erreurs: ['Cambrer.', 'Pousser seulement avec les bras.'],
  },
  'Barbell Muscle Clean': {
    consignes: ['Barre au sol, dos plat.', 'Tire près du corps.', 'Retourne les coudes et pose la barre sur les épaules, sans repasser dessous.'],
    erreurs: ['Plier les genoux en réception.', 'Laisser la barre s’éloigner.'],
  },
  'Barbell Muscle Snatch': {
    consignes: ['Prise large, barre au sol.', 'Tire près du corps.', 'Retourne les bras et monte la barre au dessus de la tête, sans repasser dessous.'],
    erreurs: ['Plier les genoux en réception.', 'Laisser la barre s’éloigner.'],
  },
  'Cluster (Clean + Thruster)': {
    consignes: ['Barre au sol.', 'Épaulé en squat complet.', 'Remonte et pousse la barre au dessus de la tête d’un seul mouvement.'],
    erreurs: ['Couper le mouvement en deux.', 'Laisser les coudes tomber.'],
  },
  'Bear Complex': {
    consignes: ['Barre au sol.', 'Enchaîne épaulé, front squat, développé, back squat, développé.', 'Garde la barre en mains pendant tout le tour.'],
    erreurs: ['Prendre trop lourd.', 'Perdre la technique avec la fatigue.'],
  },
  'DT Complex': {
    consignes: ['Barre au sol.', 'Enchaîne soulevé de terre, épaulé suspendu, jeté.', 'Garde un dos plat à chaque répétition.'],
    erreurs: ['Arrondir le dos avec la fatigue.', 'Prendre trop lourd.'],
  },
  'Sumo Deadlift High Pull': {
    consignes: ['Pieds écartés, prise serrée, barre au sol.', 'Dos plat.', 'Pousse le sol et tire la barre jusqu’au menton, coudes hauts.'],
    erreurs: ['Arrondir le dos.', 'Tirer seulement avec les bras.'],
  },
  'Med Ball Clean': {
    consignes: ['Ballon au sol entre les pieds.', 'Dos plat.', 'Monte le ballon en poussant avec les hanches et reçois le en squat contre la poitrine.'],
    erreurs: ['Arrondir le dos.', 'Tirer avec les bras.'],
  },
  'KB Snatch': {
    consignes: ['Kettlebell au sol entre les pieds.', 'Dos plat.', 'Balance entre les jambes, puis monte la kettlebell d’un trait au dessus de la tête.'],
    erreurs: ['Laisser la kettlebell taper l’avant bras.', 'Arrondir le dos.'],
  },
  'KB Clean': {
    consignes: ['Kettlebell entre les jambes.', 'Dos plat.', 'Pousse avec les hanches et reçois la kettlebell contre l’avant bras.'],
    erreurs: ['Laisser la kettlebell taper.', 'Tirer avec le bras.'],
  },
  'Hang Clean (Kettlebell)': {
    consignes: ['Kettlebell en main, debout.', 'Descends entre les jambes, dos plat.', 'Pousse avec les hanches et reçois la kettlebell contre l’avant bras.'],
    erreurs: ['Laisser la kettlebell taper l’avant bras.', 'Tirer avec le bras.'],
  },
  'Thruster (Kettlebell)': {
    consignes: ['Kettlebells en position haute.', 'Descends en squat.', 'Remonte et pousse au dessus de la tête d’un seul mouvement.'],
    erreurs: ['Couper en deux mouvements.', 'Laisser les coudes tomber.'],
  },
  'Devil Press': {
    consignes: ['Deux haltères au sol, position de burpee.', 'Poitrine au sol, puis saute les pieds vers les mains.', 'Monte les haltères au dessus de la tête d’un seul mouvement.'],
    erreurs: ['Arrondir le dos.', 'Tirer avec les bras.'],
  },
  'Dumbbell Snatch': {
    consignes: ['Haltère au sol entre les pieds.', 'Dos plat.', 'Monte l’haltère d’un trait au dessus de la tête, bras tendu.'],
    erreurs: ['Tirer avec le bras.', 'Arrondir le dos.'],
  },
  'Dumbbell Clean & Jerk': {
    consignes: ['Haltère au sol.', 'Monte l’haltère sur l’épaule.', 'Pousse au dessus de la tête avec les jambes.'],
    erreurs: ['Arrondir le dos.', 'Pousser seulement avec le bras.'],
  },
  'Turkish Get-up': {
    consignes: ['Allongé, kettlebell tenue bras tendu au dessus de toi.', 'Regard sur la kettlebell pendant tout le mouvement.', 'Relève toi étape par étape jusqu’à debout, puis refais le chemin inverse.'],
    erreurs: ['Plier le bras qui tient la kettlebell.', 'Aller trop vite.'],
    securite: 'Apprends d’abord sans charge.',
  },
  'Burpee Box Jumps': {
    consignes: ['Face à une box.', 'Fais un burpee.', 'Saute sur la box, redresse toi, puis redescends.'],
    erreurs: ['Atterrir jambes tendues.', 'Arrondir le dos au sol.'],
  },
  'Burpee Pull-ups': {
    consignes: ['Sous une barre.', 'Fais un burpee.', 'Saute à la barre et fais une traction.'],
    erreurs: ['Atterrir lourdement.', 'Balancer sans contrôle.'],
  },
  'Double Unders': {
    consignes: ['Corde réglée à ta taille, coudes près du corps.', 'Petits sauts, sur l’avant des pieds.', 'La corde passe deux fois sous les pieds à chaque saut.'],
    erreurs: ['Sauter trop haut en pliant les genoux.', 'Tourner avec les bras.'],
  },
  'Muscle-ups (Ring)': {
    consignes: ['Suspendu aux anneaux, fausse prise.', 'Tire les anneaux vers la poitrine.', 'Passe au dessus des anneaux et pousse.'],
    erreurs: ['Écarter les anneaux.', 'Lâcher la fausse prise.'],
  },
  'Muscle-ups (Bar)': {
    consignes: ['Suspendu, petit balancement.', 'Tire la barre vers les hanches.', 'Bascule au dessus et pousse.'],
    erreurs: ['Passer un bras après l’autre.', 'Balancer trop fort.'],
  },
  'Pull-ups (Kipping)': {
    consignes: ['Suspendu, balancement contrôlé.', 'Profite du balancement des hanches.', 'Monte le menton au dessus de la barre.'],
    erreurs: ['Balancer sans gainage.', 'Tirer seulement avec les bras.'],
  },
  'Chest to Bar': {
    consignes: ['Suspendu, prise largeur d’épaules.', 'Épaules actives.', 'Tire jusqu’à toucher la barre avec la poitrine.'],
    erreurs: ['Monter seulement le menton.', 'Balancer sans contrôle.'],
  },
  'Handstand Walk': {
    consignes: ['En équilibre sur les mains.', 'Corps gainé, regard entre les mains.', 'Avance main après main.'],
    erreurs: ['Cambrer.', 'Faire de trop grands pas.'],
  },
  'Handstand Push-ups (Strict)': {
    consignes: ['En équilibre contre un mur.', 'Pas d’élan des jambes.', 'Descends la tête au sol, puis pousse.'],
    erreurs: ['Cambrer.', 'Écarter les coudes.'],
  },
  'Handstand Push-ups (Kipping)': {
    consignes: ['En équilibre contre un mur.', 'Descends la tête au sol, genoux pliés.', 'Tends les jambes d’un coup en poussant avec les bras.'],
    erreurs: ['Laisser la tête taper.', 'Perdre l’alignement.'],
  },
  'Deficit HSPU': {
    consignes: ['Mains sur des supports, en équilibre contre un mur.', 'Corps droit.', 'Descends la tête plus bas que les mains, puis pousse.'],
    erreurs: ['Cambrer.', 'Descendre sans contrôle.'],
  },
  'Ring Dips': {
    consignes: ['Sur les anneaux, bras tendus.', 'Anneaux près du corps.', 'Descends en pliant les coudes, puis pousse.'],
    erreurs: ['Laisser les anneaux s’écarter.', 'Descendre trop bas.'],
  },
  'Strict Ring Dip': {
    consignes: ['Sur les anneaux, bras tendus, sans balancement.', 'Anneaux près du corps.', 'Descends en pliant les coudes, puis pousse.'],
    erreurs: ['Laisser les anneaux s’écarter.', 'Donner de l’élan.'],
  },
  'Rope Climb': {
    consignes: ['Accroché à la corde, pieds autour de la corde.', 'Bloque la corde entre les pieds.', 'Monte en poussant avec les jambes, puis redescends main après main.'],
    erreurs: ['Glisser en descendant.', 'Monter seulement avec les bras.'],
    securite: 'Ne te laisse jamais glisser : brûlure des mains.',
  },
  'Rope Climb (Legless)': {
    consignes: ['Accroché à la corde, sans les jambes.', 'Corps gainé.', 'Monte main après main, puis redescends sous contrôle.'],
    erreurs: ['Glisser.', 'Balancer.'],
    securite: 'Ne te laisse jamais glisser.',
  },
  'Legless Rope Climb': {
    consignes: ['Accroché à la corde, sans les jambes.', 'Corps gainé.', 'Monte main après main, puis redescends sous contrôle.'],
    erreurs: ['Glisser.', 'Balancer.'],
    securite: 'Ne te laisse jamais glisser.',
  },
  'Pegboard': {
    consignes: ['Suspendu à la planche, une cheville dans chaque main.', 'Épaules actives.', 'Monte en déplaçant les chevilles trou par trou.'],
    erreurs: ['Lâcher une cheville sans appui.', 'Monter trop vite.'],
  },
  'Strict Muscle Up': {
    consignes: ['Suspendu, sans balancement.', 'Tire fort jusqu’à la poitrine.', 'Passe au dessus de la barre et pousse.'],
    erreurs: ['Balancer.', 'Passer un bras après l’autre.'],
  },
  'L Pull-up': {
    consignes: ['Suspendu, jambes tendues à l’horizontale.', 'Abdos gainés.', 'Tire jusqu’au menton en gardant les jambes en L.'],
    erreurs: ['Laisser tomber les jambes.', 'Balancer.'],
  },
  'Box Jumps HIIT': {
    consignes: ['Face à la box, pieds largeur de hanches.', 'Saute en balançant les bras.', 'Atterris en douceur, genoux souples, puis redescends.'],
    erreurs: ['Atterrir jambes tendues.', 'Redescendre en sautant à chaque fois.'],
  },
  'Assault Bike (Cal)': {
    consignes: ['Selle réglée, jambe presque tendue en bas.', 'Pousse et tire avec les bras et les jambes.', 'Garde un rythme régulier.'],
    erreurs: ['Partir trop fort.', 'Hausser les épaules.'],
  },
  'Row (Cal)': {
    consignes: ['Pieds attachés, poignée en main.', 'Pousse avec les jambes, puis tire avec les bras.', 'Reviens dans l’ordre inverse.'],
    erreurs: ['Tirer avec les bras en premier.', 'Arrondir le dos.'],
  },
  'SkiErg (Cal)': {
    consignes: ['Debout face à la machine, poignées en haut.', 'Tire vers le bas en pliant les hanches.', 'Remonte bras tendus.'],
    erreurs: ['Tirer seulement avec les bras.', 'Arrondir le dos.'],
  },
  'Running (CrossFit)': {
    consignes: ['Buste droit, regard devant.', 'Petits pas rapides.', 'Garde un rythme que tu peux tenir.'],
    erreurs: ['Partir trop vite.', 'Taper fort sur les talons.'],
  },
  '1000m SkiErg': {
    consignes: ['Debout face à la machine, poignées en haut.', 'Tire vers le bas en pliant les hanches.', 'Garde un rythme régulier sur toute la distance.'],
    erreurs: ['Partir trop vite.', 'Tirer seulement avec les bras.'],
  },
  '50m Sled Push': {
    consignes: ['Mains sur les poignées, bras tendus.', 'Corps penché, dos plat.', 'Pousse avec les jambes, à petits pas.'],
    erreurs: ['Se redresser.', 'Faire de grands pas.'],
  },
  '50m Sled Pull': {
    consignes: ['Corde en mains, dos plat.', 'Assis en arrière, pieds bien ancrés.', 'Tire la corde main après main.'],
    erreurs: ['Arrondir le dos.', 'Tirer seulement avec les bras.'],
  },
  '80m Burpee Broad Jumps': {
    consignes: ['Fais un burpee.', 'Saute en longueur.', 'Enchaîne sans t’arrêter.'],
    erreurs: ['Atterrir jambes tendues.', 'Arrondir le dos au sol.'],
  },
  '1000m Rameur': {
    consignes: ['Pieds attachés.', 'Pousse avec les jambes, puis tire avec les bras.', 'Garde un rythme régulier.'],
    erreurs: ['Tirer avec les bras en premier.', 'Partir trop vite.'],
  },
  '200m Farmers Carry': {
    consignes: ['Une charge dans chaque main.', 'Épaules basses, buste droit.', 'Marche à petits pas rapides.'],
    erreurs: ['Se pencher.', 'Laisser les épaules tomber vers l’avant.'],
  },
  '100m Sandbag Lunges': {
    consignes: ['Sac posé sur les épaules.', 'Buste droit.', 'Avance en fentes, genou arrière vers le sol.'],
    erreurs: ['Pencher le buste.', 'Laisser le genou avant rentrer.'],
  },
  '100 Wall Balls': {
    consignes: ['Face au mur, ballon contre la poitrine.', 'Descends en squat.', 'Remonte et lance le ballon sur la cible.'],
    erreurs: ['Lancer avec les bras.', 'Descendre à moitié.'],
  },
  '1km Run (Hyrox)': {
    consignes: ['Buste droit, regard devant.', 'Petits pas rapides.', 'Garde une allure que tu peux tenir sur les 8 courses.'],
    erreurs: ['Partir trop vite.', 'Ralentir aux stations.'],
  },
  'Cou Flexion Couché (Disque)': {
    consignes: ['Allongé sur le dos sur un banc, tête dans le vide.', 'Disque léger sur le front, tenu par les mains.', 'Monte le menton vers la poitrine, puis redescends lentement.'],
    erreurs: ['Prendre trop lourd.', 'Faire des à coups.'],
    securite: 'Commence très léger.',
  },
  'Cou Extension Couché (Disque)': {
    consignes: ['Allongé à plat ventre sur un banc, tête dans le vide.', 'Disque léger derrière la tête, tenu par les mains.', 'Monte la tête vers l’arrière, puis redescends lentement.'],
    erreurs: ['Prendre trop lourd.', 'Faire des à coups.'],
    securite: 'Commence très léger.',
  },
  'Standing Broad Jump': {
    consignes: ['Pieds largeur de hanches, bras en arrière.', 'Plie les jambes et balance les bras.', 'Saute le plus loin possible et atterris genoux souples.'],
    erreurs: ['Atterrir jambes tendues.', 'Laisser les genoux rentrer.'],
  },
  'Pogo Jumps': {
    consignes: ['Debout, jambes presque tendues.', 'Rebondis sur l’avant des pieds.', 'Petits sauts rapides, contact court avec le sol.'],
    erreurs: ['Plier les genoux.', 'Atterrir sur les talons.'],
  },
  'Skater Jump': {
    consignes: ['Debout sur une jambe.', 'Saute sur le côté vers l’autre jambe.', 'Atterris en douceur, genou plié, et repars.'],
    erreurs: ['Laisser le genou rentrer.', 'Atterrir jambe tendue.'],
  },
  'Bear Crawl': {
    consignes: ['À quatre pattes, genoux décollés de quelques centimètres.', 'Dos plat, abdos gainés.', 'Avance main et pied opposés ensemble.'],
    erreurs: ['Monter les fesses.', 'Laisser le dos s’arrondir.'],
  },
  // 15 décembre 2026 : exercices ajoutés avec une vidéo Gym visual déjà achetée
  'Pallof Press Isométrique': {
    consignes: [aTraduire('De profil à la poulie ou à l’élastique, poignée contre la poitrine, pieds largeur d’épaules.'), aTraduire('Tends les bras devant toi et garde les tendus.'), aTraduire('Tiens la position sans laisser le buste tourner, en respirant.')],
    erreurs: [aTraduire('Laisser la charge te faire pivoter.'), aTraduire('Cambrer le bas du dos.')],
  },
  'Pont Fessier Pieds sur Banc': {
    consignes: [aTraduire('Allongé sur le dos, talons posés sur un banc, genoux pliés.'), aTraduire('Bras au sol le long du corps, abdos gainés.'), aTraduire('Monte le bassin en serrant les fessiers jusqu’à aligner épaules, hanches et genoux, puis redescends.')],
    erreurs: [aTraduire('Pousser avec la pointe des pieds au lieu des talons.'), aTraduire('Cambrer le bas du dos en haut.')],
  },
  'Floor Press Alterné (Haltères)': {
    consignes: [aTraduire('Allongé au sol, genoux pliés, un haltère dans chaque main au dessus de la poitrine.'), aTraduire('Descends un bras jusqu’à poser le coude au sol, l’autre reste tendu.'), aTraduire('Pousse, puis change de bras à chaque répétition.')],
    erreurs: [aTraduire('Laisser tomber le coude au sol sans contrôle.'), aTraduire('Laisser redescendre le bras qui reste tendu.')],
  },
  'Triple Broad Jump': {
    consignes: [aTraduire('Pieds largeur de hanches, bras en arrière, hanches fléchies.'), aTraduire('Saute le plus loin possible en lançant les bras vers l’avant.'), aTraduire('Enchaîne trois sauts sans t’arrêter, en atterrissant genoux fléchis.')],
    erreurs: [aTraduire('Atterrir jambes tendues.'), aTraduire('Laisser les genoux rentrer à la réception.')],
  },
  'Écartés à la Poulie Mi-hauteur': {
    consignes: [aTraduire('Debout entre les deux poulies réglées à hauteur de poitrine, une poignée dans chaque main.'), aTraduire('Coudes un peu pliés et fixes, un pied devant pour la stabilité.'), aTraduire('Ramène les mains l’une vers l’autre devant la poitrine en arc de cercle, puis ouvre lentement.')],
    erreurs: [aTraduire('Plier et tendre les coudes, ce qui transforme l’écarté en développé.'), aTraduire('Hausser les épaules.')],
  },
  'Extension Poignets (Élastique)': {
    consignes: [aTraduire('Assis, l’avant bras posé sur la cuisse, paume vers le bas, l’élastique bloqué sous le pied.'), aTraduire('L’avant bras reste immobile, seul le poignet bouge.'), aTraduire('Relève le dos de la main vers le haut, puis redescends lentement.')],
    erreurs: [aTraduire('Bouger le coude ou l’avant bras.'), aTraduire('Laisser l’élastique ramener la main d’un coup.')],
  },
  'Étirement Pectoral dans un Coin': {
    consignes: [aTraduire('Debout dans un coin de mur, avant bras posé contre le mur, coude à hauteur d’épaule.'), aTraduire('Avance doucement le buste jusqu’à sentir l’étirement dans le pectoral.'), aTraduire('Tiens 20 à 30 secondes en respirant, puis change de côté.')],
    erreurs: [aTraduire('Monter le coude au dessus de l’épaule.'), aTraduire('Forcer jusqu’à la douleur.')],
  },
  'Curl Alterné (Élastique)': {
    consignes: [aTraduire('Debout sur l’élastique, une poignée dans chaque main, paumes vers l’avant.'), aTraduire('Coudes collés au corps.'), aTraduire('Monte une main vers l’épaule, redescends lentement, puis l’autre.')],
    erreurs: [aTraduire('Balancer le buste.'), aTraduire('Décoller les coudes du corps.')],
  },
  'Pushdown Triceps (Élastique)': {
    consignes: [aTraduire('Élastique accroché en hauteur, face à l’attache, une extrémité dans chaque main.'), aTraduire('Coudes collés au corps, ils ne bougent pas.'), aTraduire('Tends les bras vers le bas, puis remonte lentement jusqu’à 90 degrés.')],
    erreurs: [aTraduire('Écarter les coudes.'), aTraduire('Pencher le buste pour pousser.')],
  },
  'Kickback Fessier Debout (Élastique)': {
    consignes: [aTraduire('Debout, l’élastique autour des chevilles, mains sur les hanches ou sur un appui.'), aTraduire('En équilibre sur une jambe, buste droit, abdos gainés.'), aTraduire('Pousse l’autre jambe tendue vers l’arrière en serrant le fessier, puis reviens lentement.')],
    erreurs: [aTraduire('Cambrer le bas du dos pour monter plus haut.'), aTraduire('Pencher le buste vers l’avant.')],
  },
  'Curl Biceps Un Bras (Sangles TRX)': {
    consignes: [aTraduire('Face à l’ancrage, une poignée dans une main, bras tendu, corps penché en arrière.'), aTraduire('Corps droit et gainé, coude à hauteur d’épaule.'), aTraduire('Plie le coude pour ramener la main vers le front, puis redescends lentement.')],
    erreurs: [aTraduire('Laisser le bassin tomber.'), aTraduire('Tourner le buste pour aider.')],
  },
  'Développé Épaules Assis (Smith)': {
    consignes: [aTraduire('Assis sur un banc à dossier droit sous la barre guidée, la barre à hauteur du menton.'), aTraduire('Mains un peu plus larges que les épaules, dos collé au dossier.'), aTraduire('Pousse la barre au dessus de la tête, puis redescends sous contrôle à hauteur du menton.')],
    erreurs: [aTraduire('Cambrer le dos en décollant du dossier.'), aTraduire('Descendre la barre derrière la nuque.')],
  },
  'Tractions à la Corde': {
    consignes: [aTraduire('Deux cordes ou sangles accrochées à la barre, une dans chaque main.'), aTraduire('Serre fort les cordes, épaules basses, abdos gainés.'), aTraduire('Tire jusqu’à amener le menton au niveau des mains, puis redescends lentement bras tendus.')],
    erreurs: [aTraduire('Prendre de l’élan avec les jambes.'), aTraduire('Lâcher la descente.')],
  },
  'Développé Alterné (Kettlebell)': {
    consignes: [aTraduire('Debout, une kettlebell dans chaque main en position rack, contre les épaules.'), aTraduire('Abdos et fessiers serrés, le buste ne penche pas.'), aTraduire('Pousse une kettlebell au dessus de la tête, redescends la, puis pousse l’autre.')],
    erreurs: [aTraduire('Pencher le buste sur le côté.'), aTraduire('Cambrer le bas du dos.')],
  },
  'Z Press Un Bras (Haltère)': {
    consignes: [aTraduire('Assis au sol, jambes tendues devant toi, un haltère à hauteur d’épaule.'), aTraduire('Dos droit sans appui, abdos gainés.'), aTraduire('Pousse l’haltère au dessus de la tête, redescends sous contrôle, puis change de bras.')],
    erreurs: [aTraduire('Arrondir le dos.'), aTraduire('Pencher le buste pour pousser.')],
  },
  'Développé Épaules Assis (Élastique)': {
    consignes: [aTraduire('Assis, l’élastique bloqué sous le banc, une poignée dans chaque main à hauteur d’épaules.'), aTraduire('Dos droit, abdos gainés.'), aTraduire('Pousse les mains au dessus de la tête, puis redescends lentement.')],
    erreurs: [aTraduire('Cambrer le dos.'), aTraduire('Laisser l’élastique redescendre d’un coup.')],
  },
  'Foam Roller Pectoraux': {
    consignes: [aTraduire('Allongé sur le ventre, le rouleau sous le pectoral, bras écarté sur le côté.'), aTraduire('Garde l’autre main au sol pour doser la pression.'), aTraduire('Roule doucement de l’épaule vers le sternum pendant 30 à 60 secondes, puis change de côté.')],
    erreurs: [aTraduire('Rouler sur l’articulation de l’épaule.'), aTraduire('Appuyer jusqu’à la douleur.')],
  },
  'Foam Roller Grand Dorsal': {
    consignes: [aTraduire('Allongé sur le côté, le rouleau sous l’aisselle, bras tendu au dessus de la tête.'), aTraduire('Jambes au sol pour doser la pression.'), aTraduire('Roule doucement de l’aisselle jusqu’au milieu des côtes pendant 30 à 60 secondes, puis change de côté.')],
    erreurs: [aTraduire('Rouler sur le bas du dos.'), aTraduire('Bloquer la respiration.')],
  },
  'Foam Roller Extension Thoracique': {
    consignes: [aTraduire('Assis au sol, le rouleau en travers sous le haut du dos, mains derrière la tête.'), aTraduire('Fesses au sol, coudes serrés vers l’avant.'), aTraduire('Laisse le haut du dos s’étendre en arrière sur le rouleau, reviens, puis avance le rouleau d’un cran.')],
    erreurs: [aTraduire('Placer le rouleau sous le bas du dos.'), aTraduire('Tirer sur la nuque avec les mains.')],
  },
  'Kick-back Poulie à Genoux': {
    consignes: [aTraduire('À quatre pattes sur un banc face à la poulie basse, la sangle à la cheville.'), aTraduire('Dos plat, abdos gainés, le bassin reste fixe.'), aTraduire('Pousse la jambe vers l’arrière et le haut en serrant le fessier, puis reviens lentement.')],
    erreurs: [aTraduire('Cambrer le bas du dos.'), aTraduire('Tourner le bassin pour monter plus haut.')],
  },
  'Étirement Papillon Penché en Avant': {
    consignes: [aTraduire('Assis au sol, plantes de pieds l’une contre l’autre, mains sur les pieds.'), aTraduire('Dos long, genoux qui descendent vers le sol.'), aTraduire('Penche le buste vers l’avant depuis les hanches et tiens 20 à 30 secondes en respirant.')],
    erreurs: [aTraduire('Arrondir le dos pour descendre plus bas.'), aTraduire('Appuyer fort sur les genoux.')],
  },
};
