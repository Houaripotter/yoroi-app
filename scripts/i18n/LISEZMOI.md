# Langues de YOROI

Langues : français (source), puis celles du registre de lib/i18n/tr.ts (anglais, allemand, néerlandais, espagnol, portugais du Brésil, italien).

## Comment ça marche

1. Le texte reste écrit en français dans le code, passé à traduire("...") ou traduirePluriel(...).
2. lib/i18n/tr.ts choisit la langue du téléphone au démarrage (réglage iOS ou Android de l'app).
3. lib/i18n/dict/<langue>.json : clé = phrase française (espaces réduits), valeur = traduction.
4. Phrase absente du dictionnaire : le français s'affiche (rien ne casse), mais le test languesCompletes devient rouge.
5. En français, traduire() rend le texte d'origine à l'identique. Les tests tournent en français.
6. Pour lancer en français seul : FRANCAIS_FORCE = true dans lib/i18n/tr.ts.

## Au quotidien : « mets les langues à jour »

1. python3 scripts/i18n/langues.py etat : ce qui manque, langue par langue (phrases, montre, widgets, Android, réglages).
2. python3 scripts/i18n/langues.py extraire toutes a-traduire : un fichier par langue, avec seulement ce qui manque.
3. Traduire depuis le français (consignes-traducteurs.md, glossaire-decisions.md) : remplir le champ "trad" de chaque entrée.
4. python3 scripts/i18n/langues.py integrer <langue> a-traduire/<langue>-a-traduire.json : range tout au bon endroit,
   refuse une traduction qui perd un {0} ou contient un tiret long.
5. npx jest __tests__/unit/languesCompletes.test.ts doit être vert.

## Ajouter une langue

1. Une ligne dans le registre REGISTRE de lib/i18n/tr.ts (nom, drapeau, locale, code système, séparateurs, lettres des jours).
2. python3 scripts/i18n/langues.py ajouter <code> : dictionnaire, montre, widgets, Siri, Android, app.json, Info.plist, Xcode.
3. npx tsc --noEmit : signale les rares tables qui doivent connaître la langue (dates date-fns de lib/i18n/dateLocale.ts).
4. Puis « Au quotidien », étapes 2 à 5 (la politique de confidentialité fait partie de l'extraction).
5. Avant de faire la promotion dans un pays : relecture par une personne dont c'est la langue maternelle.

## Phrases passées par des constantes

Le problème : langues.py et le test ne lisent que les phrases écrites DANS traduire("..."). Une phrase rangée dans une
constante, un tableau, un objet ou un return, puis passée à traduire(x) plus loin, restait en français sans alerte.

La règle : une phrase française qui voyage par une variable s'écrit aTraduire("...") à l'endroit où elle est écrite.

```ts
import { aTraduire } from '@/lib/i18n/marqueur';
export const REGLE = aTraduire('Finis chaque série avec 1 ou 2 répétitions en réserve.');
const FICHES = { force: { titre: aTraduire('Force') } };
// à l'affichage, comme avant : traduire(REGLE), traduire(FICHES.force.titre)
```

aTraduire() ne change rien à l'exécution (rend le texte tel quel). Il sert seulement de repère : langues.py etat,
extraire et le test languesCompletes lisent ces phrases comme celles de traduire("...").

Aussi lues sans marqueur : les deux branches de traduire(a ? "x" : "y") et de traduire(a ?? "x"), et tr("...") (le traducteur
passé en paramètre, comme dans lib/v2/programmes/prochainesSeances.ts). Rien à faire dans ces cas.

Ce que le test vérifie en plus :
1. Toute phrase marquée aTraduire (ou lue comme ci dessus) doit être dans les dictionnaires de toutes les langues.
2. Toute phrase française écrite dans une propriété ou une constante dont le nom est lu par traduire(x.nom), traduire(CONST[i]),
   traduire(f(...)), sans marqueur et absente du dictionnaire, fait échouer le test : « écris aTraduire("...") autour ».
3. Les phrases déjà dans ce cas avant la règle sont dans scripts/i18n/constantes-a-marquer.json (liste d'attente : fiches des
   programmes, démonstrations, bibliothèque d'exercices). Seule une phrase NOUVELLE fait échouer le test. En marquer une
   (ou la traduire) la fait sortir de la liste : supprime sa ligne du fichier.

Outil : scripts/i18n/constantes.js (lecture TypeScript). node scripts/i18n/constantes.js rapport /tmp/r.json écrit tout :
phrases marquées, appels traduire(x) dont l'argument n'est pas un texte, phrases suspectes avec fichier et ligne.
Pas de marqueur pour : texte d'un utilisateur (nom saisi), clé technique, identifiant, texte qui ne s'affiche jamais.

## Outils

0. langues.py : état, extraction, intégration, ajout d'une langue (voir plus haut).

1. scan.js : texte français en dur, par analyse TypeScript.
2. catalog.js : catalogue des phrases entières (JSX regroupé, variables {0}, pluriels séparés).
3. reach.js : fichiers encore utilisés par l'app.
4. brancher.js : branchement automatique (simulation par défaut, --ecrire pour appliquer).
   N'y touche pas : valeurs comparées par le code, identifiants, recherches, statistiques, types littéraux.
5. nombres.js : locales des dates, locale fr-FR en dur, virgule décimale.
6. contexte.py : branche l'ancien moteur lib/I18nContext.tsx sur traduire().
7. reste-francais.json : textes affichés encore en français après branchement (à reprendre à la main).
