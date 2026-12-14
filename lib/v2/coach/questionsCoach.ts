/**
 * « Questions au coach » (5 décembre 2026, assistant). Les questions les plus utiles, avec une réponse courte et ses
 * sources. Règle stricte : chaque phrase reprend ce que dit une étude déjà vérifiée de lib/v2/programmes/sources.ts
 * (son « apport ») ou de SOURCES_ANALYSE (analyseHistorique.ts). Une question sans source vérifiée n'est pas ici
 * (les courbatures, par exemple). Ce qui est un choix de YOROI est dit comme tel.
 * Textes en français, passés à traduire() à l'affichage, marquage **mot** pour les mots en couleur. Aucun tiret.
 * Données pures, testées dans __tests__/unit/assistantB.test.ts (chaque source existe).
 */
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { aTraduire } from '@/lib/i18n/marqueur';

export type QuestionCoach = {
  id: string;
  question: string;
  sticker: NomSticker;
  /** 2 ou 3 phrases */
  reponse: string[];
  /** ids de lib/v2/programmes/sources.ts */
  sources: string[];
  /** une partie de la réponse est un choix de coach */
  noteRegle?: string;
};

export const QUESTIONS_COACH: QuestionCoach[] = [
  {
    id: 'series',
    question: aTraduire('Combien de séries par muscle ?'),
    sticker: 'liste',
    reponse: [
      'Vise **au moins 10 séries** par muscle et par semaine pour le faire grossir.',
      'Chez les pratiquants entraînés : **12 à 20 séries**. Au delà de 20, pas de gain net démontré.',
      'Plus de séries, plus de muscle, mais chaque série en plus rapporte **un peu moins**.',
    ],
    sources: ['acsm2026', 'schoenfeld2017volume', 'bazvalle2022', 'pelland2026'],
  },
  {
    id: 'repos',
    question: aTraduire('Combien de repos entre les séries ?'),
    sticker: 'sablier',
    reponse: [
      'Sur les gros mouvements : **2 à 3 minutes**. Trois minutes ont donné plus de muscle et de force qu’une minute.',
      'Ailleurs : **60 à 90 secondes** au moins. Au delà de 90 secondes, peu de différence.',
    ],
    sources: ['acsm2009', 'schoenfeld2016repos', 'singer2024'],
  },
  {
    id: 'echec',
    question: aTraduire('Aller jusqu’à l’échec, c’est utile ?'),
    sticker: 'flamme',
    reponse: [
      'Non : aller à l’échec ne donne **pas plus de muscle** que s’arrêter juste avant.',
      'Finir **près de l’échec** aide le muscle : garde **1 à 3 répétitions** en réserve.',
      'On se croit souvent plus près de l’échec qu’on ne l’est : en cas de doute, **une de plus**.',
    ],
    sources: ['refalo2023', 'robinson2024', 'halperin2022'],
  },
  {
    id: 'frequence',
    question: aTraduire('Combien de séances par semaine ?'),
    sticker: 'objectif_semaine',
    reponse: [
      'Chaque grand muscle **au moins 2 jours** par semaine : c’est le repère des recommandations.',
      'À séries égales, deux fois par semaine a fait mieux qu’une fois dans une étude, autant dans une autre : le **total de séries** compte le plus.',
      'Pour la force, des séances plus fréquentes aident un peu.',
    ],
    sources: ['acsm2026', 'schoenfeld2016frequence', 'schoenfeld2019frequence', 'pelland2026'],
  },
  {
    id: 'monter',
    question: aTraduire('Quand monter la charge ?'),
    sticker: 'courbe_hausse',
    reponse: [
      'Quand tu fais le **haut de ta fourchette** sur toutes les séries, **deux séances de suite**.',
      'La charge monte alors d’environ **5 %**. Les recommandations disent 2 à 10 %.',
      'Ajouter des répétitions ou de la charge donne **autant de muscle** : l’important est de progresser.',
    ],
    sources: ['acsm2009', 'plotkin2022'],
    noteRegle: aTraduire('Les 5 % sont le choix de YOROI, dans la fourchette des recommandations.'),
  },
  {
    id: 'stagne',
    question: aTraduire('Je stagne, je fais quoi ?'),
    sticker: 'rocher',
    reponse: [
      'Regarde d’abord ta fatigue : une baisse qui dure est souvent le **premier signe** d’une fatigue qui s’accumule.',
      'Puis progresse en **répétitions** avant la charge : ça donne autant de muscle.',
      'Ajouter beaucoup de séries n’aide pas toujours : **30 à 60 %** de séries en plus n’ont pas fait mieux chez des pratiquants entraînés.',
    ],
    sources: ['meeusen2013', 'plotkin2022', 'barsuhn2024'],
    noteRegle: aTraduire('YOROI parle de stagnation après 3 séances sans progrès : c’est une règle de coach.'),
  },
  {
    id: 'legere',
    question: aTraduire('C’est quoi une semaine légère ?'),
    sticker: 'lune_lapin',
    reponse: [
      'Une semaine où tu baisses les séries en **gardant tes charges**. YOROI en enlève la moitié.',
      'Toutes les **4 à 8 semaines**, ou plus tôt si la fatigue s’accumule.',
      'C’est un **consensus d’entraîneurs**, pas encore une preuve par des essais.',
    ],
    sources: ['bell2023', 'bell2025'],
  },
  {
    id: 'perte',
    question: aTraduire('Perdre du poids sans perdre de muscle ?'),
    sticker: 'balance',
    reponse: [
      'Perds **0,5 à 1 %** de ton poids par semaine, pas plus vite.',
      'Chez des athlètes, une perte lente (0,7 % par semaine) a même fait **gagner du muscle**.',
      'Garde la musculation et assez de protéines : elle **protège ton muscle** pendant la perte.',
    ],
    sources: ['helms2014', 'garthe2011', 'bellicha2021', 'longland2016'],
  },
  {
    id: 'proteines',
    question: aTraduire('Combien de protéines ?'),
    sticker: 'nutrition',
    reponse: [
      'Vise **1,6 à 2,2 g** par kilo et par jour : vers 1,6 g, le gain de muscle plafonne.',
      'Répartis les en repas de **20 à 40 g**, toutes les 3 à 4 heures.',
      'En perte de poids, plus aide : **2,4 g** par kilo ont gardé plus de muscle que 1,2 g.',
    ],
    sources: ['morton2018', 'iraki2019', 'jager2017', 'longland2016'],
  },
  {
    id: 'echauffement',
    question: aTraduire('S’échauffer, ça sert ?'),
    sticker: 'energie',
    reponse: [
      'Oui : s’échauffer améliore la performance dans **la plupart des études**.',
      'Juste avant l’effort, évite les étirements tenus **60 secondes ou plus** : ils baissent un peu la performance.',
      'YOROI propose quelques minutes de cardio facile, puis des séries de montée en charge.',
    ],
    sources: ['fradkin2010', 'behm2016'],
    noteRegle: aTraduire('Les pourcentages des séries de montée en charge sont un choix de coach courant, pas un protocole publié.'),
  },
  {
    id: 'sommeil',
    question: aTraduire('J’ai mal dormi, je m’entraîne ?'),
    sticker: 'sommeil',
    reponse: [
      'Après un manque de sommeil, la force baisse d’environ **3 %** en moyenne, surtout après une nuit blanche.',
      'Tu peux t’entraîner, mais une séance **plus légère** est plus juste après une mauvaise nuit.',
      'Pendant un régime, dormir 5 h 30 au lieu de 8 h 30 a fait perdre **moins de gras** et plus de muscle.',
    ],
    sources: ['craven2022', 'knowles2018', 'nedeltcheva2010'],
  },
  {
    id: 'abdos',
    question: aTraduire('Les abdos, ça fait perdre du ventre ?'),
    sticker: 'ventre',
    reponse: [
      'Non : travailler une zone ne fait pas fondre la graisse de **cette zone**.',
      'Le gras part **partout**, avec l’alimentation et la dépense totale.',
      'Les abdos renforcent ton tronc : c’est déjà utile.',
    ],
    sources: ['ramirezcampillo2022', 'vispute2011'],
  },
  {
    id: 'charges',
    question: aTraduire('Léger ou lourd, c’est pareil ?'),
    sticker: 'force',
    reponse: [
      'Pour le muscle, oui : léger ou lourd donne autant si tu finis **près de l’échec**.',
      'Pour la force, le **lourd** gagne.',
    ],
    sources: ['schoenfeld2017charges', 'lopez2021'],
  },
  {
    id: 'temps',
    question: aTraduire('Peu de temps, ça vaut le coup ?'),
    sticker: 'seance_rapide',
    reponse: [
      'Oui : les **premières séries** rapportent le plus, les gains ralentissent ensuite.',
      'Les supersets divisent à peu près **par deux** le temps de séance, pour le même volume.',
      'Au départ de ta séance, choisis **Le temps que j’ai** : YOROI garde les gros mouvements.',
    ],
    sources: ['pelland2026', 'iversen2021'],
  },
];
